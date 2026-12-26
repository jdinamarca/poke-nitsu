import { and, eq } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import * as s from "@/db/schema";
import type { Names, Origin } from "@/db/schema";
import type { CatalogCard } from "./types";
import { variantKey } from "./variant";

const RANK: Record<Origin, number> = { tcgdex: 0, csv: 1, manual: 2 };

export type WriteSummary = {
  cards: number;
  variants: number;
  /** Impresiones nuevas por idioma. */
  printings: Record<string, number>;
};

/** Guarda las cartas en una sola transacción. Nunca borra filas ni toca la colección. */
export function writeCatalog(db: Db, cards: CatalogCard[], origin: Origin) {
  return db.transaction(async (tx) => {
    const summary: WriteSummary = { cards: 0, variants: 0, printings: {} };
    for (const card of cards) await writeCard(tx, card, origin, summary);
    return summary;
  });
}

async function writeCard(tx: Tx, card: CatalogCard, origin: Origin, summary: WriteSummary) {
  const seriesId = await upsertSeries(tx, card, origin);
  const setId = await upsertSet(tx, card, seriesId, origin);

  const illustrator = card.illustrator || null;
  let [row] = await tx
    .select({ id: s.cards.id, illustratorBy: s.cards.illustratorBy, cameo: s.cards.cameo })
    .from(s.cards)
    .where(and(eq(s.cards.setId, setId), eq(s.cards.number, card.number)));
  if (!row) {
    [row] = await tx
      .insert(s.cards)
      .values({
        setId,
        number: card.number,
        illustrator,
        illustratorBy: illustrator ? origin : null,
        cameo: card.cameo ?? false,
        origin,
      })
      .returning({ id: s.cards.id, illustratorBy: s.cards.illustratorBy, cameo: s.cards.cameo });
    summary.cards++;
  } else if (illustrator && (!row.illustratorBy || outranks(origin, row.illustratorBy))) {
    await tx
      .update(s.cards)
      .set({ illustrator, illustratorBy: origin })
      .where(eq(s.cards.id, row.id));
  }
  const cardId = row.id;
  // La marca de cameo solo se agrega: ninguna fuente la quita.
  if (card.cameo && !row.cameo) {
    await tx.update(s.cards).set({ cameo: true }).where(eq(s.cards.id, cardId));
  }

  const editionIds = new Map<string, number>();
  for (const edition of card.editions) {
    editionIds.set(edition.language, await upsertEdition(tx, cardId, edition, origin));
  }

  for (const variant of card.variants) {
    const { id: variantId, created } = await upsertVariant(tx, cardId, variant, origin);
    if (created) summary.variants++;
    for (const language of variant.languages) {
      const inserted = await tx
        .insert(s.printings)
        .values({ cardId, editionId: editionIds.get(language)!, variantId, origin })
        .onConflictDoNothing()
        .returning({ id: s.printings.id });
      if (inserted.length) {
        summary.printings[language] = (summary.printings[language] ?? 0) + 1;
      }
    }
  }
}

/**
 * Combina una fila con los datos de una fuente: manda la de mayor prioridad y la otra
 * solo completa lo que falte. El resultado no depende del orden de importación.
 */
const outranks = (incoming: Origin, current: Origin) => RANK[incoming] >= RANK[current];
const mergeNames = (current: Names, incoming: Names, wins: boolean) =>
  wins ? { ...current, ...incoming } : { ...incoming, ...current };
const mergeValue = <T>(current: T | null, incoming: T | null, wins: boolean) =>
  wins ? (incoming ?? current) : (current ?? incoming);

async function upsertSeries(tx: Tx, { region, series }: CatalogCard, origin: Origin) {
  const [current] = await tx
    .select()
    .from(s.series)
    .where(and(eq(s.series.region, region), eq(s.series.code, series.code)));
  if (!current) {
    const [created] = await tx
      .insert(s.series)
      .values({ region, ...series, origin })
      .returning({ id: s.series.id });
    return created.id;
  }
  const wins = outranks(origin, current.origin);
  await tx
    .update(s.series)
    .set({
      names: mergeNames(current.names, series.names, wins),
      origin: wins ? origin : current.origin,
    })
    .where(eq(s.series.id, current.id));
  return current.id;
}

async function upsertSet(
  tx: Tx,
  { region, set }: CatalogCard,
  seriesId: number,
  origin: Origin,
) {
  const [current] = await tx
    .select()
    .from(s.sets)
    .where(and(eq(s.sets.region, region), eq(s.sets.code, set.code)));
  if (!current) {
    const [created] = await tx
      .insert(s.sets)
      .values({ region, seriesId, ...set, origin })
      .returning({ id: s.sets.id });
    return created.id;
  }
  const wins = outranks(origin, current.origin);
  await tx
    .update(s.sets)
    .set({
      seriesId: wins ? seriesId : current.seriesId,
      names: mergeNames(current.names, set.names, wins),
      releaseDate: mergeValue(current.releaseDate, set.releaseDate, wins),
      origin: wins ? origin : current.origin,
    })
    .where(eq(s.sets.id, current.id));
  return current.id;
}

async function upsertEdition(
  tx: Tx,
  cardId: number,
  edition: CatalogCard["editions"][number],
  origin: Origin,
) {
  const [current] = await tx
    .select()
    .from(s.cardEditions)
    .where(and(eq(s.cardEditions.cardId, cardId), eq(s.cardEditions.language, edition.language)));
  if (!current) {
    const [created] = await tx
      .insert(s.cardEditions)
      .values({ cardId, ...edition, origin })
      .returning({ id: s.cardEditions.id });
    return created.id;
  }
  const wins = outranks(origin, current.origin);
  await tx
    .update(s.cardEditions)
    .set({
      name: mergeValue(current.name, edition.name, wins),
      imageUrl: mergeValue(current.imageUrl, edition.imageUrl, wins),
      origin: wins ? origin : current.origin,
    })
    .where(eq(s.cardEditions.id, current.id));
  return current.id;
}

async function upsertVariant(
  tx: Tx,
  cardId: number,
  { attributes, misprint, counts }: CatalogCard["variants"][number],
  origin: Origin,
) {
  const key = variantKey(attributes);
  // Un error de impresión no cuenta, salvo que la fuente o el usuario digan lo contrario.
  const excluded = counts === undefined ? (misprint ? true : undefined) : !counts;
  const [current] = await tx
    .select()
    .from(s.variants)
    .where(and(eq(s.variants.cardId, cardId), eq(s.variants.key, key)));
  if (!current) {
    const [created] = await tx
      .insert(s.variants)
      .values({
        cardId,
        key,
        ...attributes,
        misprint,
        excluded: excluded ?? false,
        excludedBy: excluded === undefined ? null : origin,
        origin,
        sources: [origin],
      })
      .returning({ id: s.variants.id });
    return { id: created.id, created: true };
  }
  const wins = outranks(origin, current.origin);
  const decides =
    excluded !== undefined &&
    (current.excludedBy === null || outranks(origin, current.excludedBy));
  await tx
    .update(s.variants)
    .set({
      misprint: wins ? misprint : current.misprint,
      ...(decides && { excluded, excludedBy: origin }),
      origin: wins ? origin : current.origin,
      sources: [...new Set([...current.sources, origin])],
    })
    .where(eq(s.variants.id, current.id));
  return { id: current.id, created: false };
}
