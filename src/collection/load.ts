import { asc, eq, inArray, or } from "drizzle-orm";
import { displayName, variantTitle } from "@/catalog/labels";
import { LANGUAGES } from "@/catalog/tcgdex/languages";
import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { imageCandidates } from "@/images/candidates";
import { loadBinders } from "./details";
import { listLocalImages, localImageUrl } from "@/images/local";

const languageRank = (code: string) => LANGUAGES.findIndex((l) => l.code === code);

/** La carta completa, incluido lo excluido. */
export async function loadCard(db: Db, cardId: number) {
  const [row] = await db
    .select({ card: s.cards, set: s.sets, series: s.series })
    .from(s.cards)
    .innerJoin(s.sets, eq(s.sets.id, s.cards.setId))
    .innerJoin(s.series, eq(s.series.id, s.sets.seriesId))
    .where(eq(s.cards.id, cardId));
  if (!row) return null;

  const images = await listLocalImages();
  const editions = (
    await db.select().from(s.cardEditions).where(eq(s.cardEditions.cardId, cardId))
  )
    .map((edition) => ({
      ...edition,
      imageUrl:
        localImageUrl(images, {
          region: row.set.region,
          setCode: row.set.code,
          number: row.card.number,
          language: edition.language,
        }) ?? edition.imageUrl,
    }))
    .sort((a, b) => languageRank(a.language) - languageRank(b.language));
  const variants = await db
    .select()
    .from(s.variants)
    .where(eq(s.variants.cardId, cardId))
    .orderBy(asc(s.variants.id));
  const printings = await db
    .select({ printing: s.printings, quantity: s.collectionEntries.quantity, wish: s.wishes })
    .from(s.printings)
    .leftJoin(s.collectionEntries, eq(s.collectionEntries.printingId, s.printings.id))
    .leftJoin(s.wishes, eq(s.wishes.printingId, s.printings.id))
    .where(eq(s.printings.cardId, cardId));
  const copies = printings.length
    ? await db
        .select()
        .from(s.copies)
        .where(inArray(s.copies.printingId, printings.map((p) => p.printing.id)))
        .orderBy(asc(s.copies.id))
    : [];

  return {
    ...row.card,
    binders: await loadBinders(db),
    region: row.set.region,
    setName: displayName(row.set.names),
    seriesName: displayName(row.series.names),
    releaseDate: row.set.releaseDate,
    name: editions.find((e) => e.name)?.name ?? "Eevee",
    images: imageCandidates(editions),
    editions: editions.map(({ language, name, imageUrl }) => ({ language, name, imageUrl })),
    variants: variants.flatMap((variant) => {
      const own = editions.flatMap((edition) => {
        const match = printings.find(
          ({ printing }) =>
            printing.variantId === variant.id &&
            printing.editionId === edition.id &&
            !printing.excluded,
        );
        return match
          ? [
              {
                id: match.printing.id,
                language: edition.language,
                quantity: match.quantity ?? 0,
                wish: match.wish,
                copies: copies.filter((copy) => copy.printingId === match.printing.id),
              },
            ]
          : [];
      });
      // Sin impresiones es una original ya reemplazada por su corrección.
      if (own.length === 0) return [];
      return [
        {
          ...variant,
          title: variantTitle(variant),
          manual: variant.sources.every((source) => source === "manual"),
          printings: own,
        },
      ];
    }),
  };
}
export type CardDetail = NonNullable<Awaited<ReturnType<typeof loadCard>>>;

/** Cartas y variantes fuera de los master sets. */
export async function listExcluded(db: Db) {
  const rows = await db
    .select({
      card: s.cards,
      set: s.sets,
      variant: s.variants,
      copies: s.collectionEntries.quantity,
    })
    .from(s.printings)
    .innerJoin(s.variants, eq(s.variants.id, s.printings.variantId))
    .innerJoin(s.cards, eq(s.cards.id, s.printings.cardId))
    .innerJoin(s.sets, eq(s.sets.id, s.cards.setId))
    .leftJoin(s.collectionEntries, eq(s.collectionEntries.printingId, s.printings.id))
    .where(or(eq(s.cards.excluded, true), eq(s.variants.excluded, true)))
    .orderBy(asc(s.sets.releaseDate), asc(s.cards.id), asc(s.variants.id));

  const items = new Map<string, ExcludedItem>();
  for (const { card, set, variant, copies } of rows) {
    const key = card.excluded ? `c${card.id}` : `v${variant.id}`;
    const item = items.get(key) ?? {
      key,
      kind: card.excluded ? "card" : "variant",
      id: card.excluded ? card.id : variant.id,
      cardId: card.id,
      region: set.region,
      setName: displayName(set.names),
      number: card.number,
      title: card.excluded ? "Carta completa" : variantTitle(variant),
      misprint: !card.excluded && variant.misprint,
      byUser: card.excluded || variant.excludedBy === "manual",
      copies: 0,
    };
    item.copies += copies ?? 0;
    items.set(key, item);
  }
  return [...items.values()];
}
export type ExcludedItem = {
  key: string;
  kind: "card" | "variant";
  id: number;
  cardId: number;
  region: s.Region;
  setName: string;
  number: string;
  title: string;
  misprint: boolean;
  /** false: lo decidió una fuente. */
  byUser: boolean;
  copies: number;
};

/** Expansiones y series para elegir al agregar una carta. */
export async function loadSetChoices(db: Db) {
  const [sets, series] = await Promise.all([
    db.select().from(s.sets).orderBy(asc(s.sets.releaseDate)),
    db.select().from(s.series).orderBy(asc(s.series.id)),
  ]);
  return {
    sets: sets.map((set) => ({
      id: set.id,
      region: set.region,
      name: displayName(set.names),
      year: set.releaseDate?.slice(0, 4) ?? null,
    })),
    series: series.map((item) => ({
      id: item.id,
      region: item.region,
      name: displayName(item.names),
    })),
  };
}
export type SetChoices = Awaited<ReturnType<typeof loadSetChoices>>;
