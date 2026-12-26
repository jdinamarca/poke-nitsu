import { and, asc, eq, isNotNull } from "drizzle-orm";
import { displayName, REGION_LABELS, variantTitle } from "@/catalog/labels";
import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import type { Region } from "@/db/schema";
import { formatLocation } from "@/collection/location";
import { type CardImageSource, imageCandidates } from "@/images/candidates";
import { listLocalImages, localImageUrl } from "@/images/local";
import { numberForms, searchText } from "./search";

export type Printing = {
  id: number;
  language: string;
  name: string | null;
  /** La de este idioma y, por si falta o no carga, la de otro. */
  images: CardImageSource[];
  quantity: number;
  wish: Wish | null;
  /** Dónde están sus copias: "Binder 1, página 3, bolsillo 5". */
  locations: string[];
};
export type Wish = { priority: number; maxPrice: number | null; currency: s.Currency };

/** Una carta con una variante: la unidad que se cuenta en "Cartas distintas". */
export type CatalogVariant = {
  id: number;
  cardId: number;
  title: string;
  number: string;
  region: Region;
  /** Los códigos se repiten entre regiones, así que la clave las incluye. */
  series: { key: string; name: string };
  set: { key: string; name: string; releaseDate: string | null };
  printings: Printing[];
  /** Eevee aparece en la ilustración sin ser el Pokémon de la carta. */
  cameo: boolean;
  /** Expansión, serie, número, año, región y variante, para el buscador. */
  searchText: string;
};

/** Todo lo que cuenta en los master sets, con las copias registradas. */
export async function loadCatalog(db: Db): Promise<CatalogVariant[]> {
  const rows = await db
    .select({
      printingId: s.printings.id,
      edition: s.cardEditions,
      quantity: s.collectionEntries.quantity,
      wish: { priority: s.wishes.priority, maxPrice: s.wishes.maxPrice, currency: s.wishes.currency },
      variant: s.variants,
      number: s.cards.number,
      illustrator: s.cards.illustrator,
      cameo: s.cards.cameo,
      set: s.sets,
      series: s.series,
    })
    .from(s.printings)
    .innerJoin(s.cardEditions, eq(s.cardEditions.id, s.printings.editionId))
    .innerJoin(s.variants, eq(s.variants.id, s.printings.variantId))
    .innerJoin(s.cards, eq(s.cards.id, s.printings.cardId))
    .innerJoin(s.sets, eq(s.sets.id, s.cards.setId))
    .innerJoin(s.series, eq(s.series.id, s.sets.seriesId))
    .leftJoin(s.collectionEntries, eq(s.collectionEntries.printingId, s.printings.id))
    .leftJoin(s.wishes, eq(s.wishes.printingId, s.printings.id))
    .where(
      and(
        eq(s.cards.excluded, false),
        eq(s.variants.excluded, false),
        eq(s.printings.excluded, false),
      ),
    )
    .orderBy(asc(s.sets.releaseDate), asc(s.sets.id), asc(s.cards.id), asc(s.variants.id));

  const placed = await db
    .select({
      printingId: s.copies.printingId,
      binder: s.copies.binder,
      page: s.copies.page,
      pocket: s.copies.pocket,
    })
    .from(s.copies)
    .where(isNotNull(s.copies.binder))
    .orderBy(asc(s.copies.binder), asc(s.copies.page), asc(s.copies.pocket));
  const locations = Map.groupBy(placed, (copy) => copy.printingId);

  const images = await listLocalImages();
  const imagesByCard = new Map<number, Map<string, string | null>>();
  for (const { edition, set, number } of rows) {
    const { cardId, language } = edition;
    const byLanguage = imagesByCard.get(cardId) ?? new Map<string, string | null>();
    const own = localImageUrl(images, { region: set.region, setCode: set.code, number, language });
    imagesByCard.set(cardId, byLanguage.set(language, own ?? edition.imageUrl));
  }

  const variants = new Map<number, CatalogVariant>();
  for (const row of rows) {
    let variant = variants.get(row.variant.id);
    if (!variant) {
      const { region } = row.set;
      const title = variantTitle(row.variant);
      variant = {
        id: row.variant.id,
        cardId: row.variant.cardId,
        title,
        number: row.number,
        region,
        series: { key: `${region}.${row.series.code}`, name: displayName(row.series.names) },
        set: {
          key: `${region}.${row.set.code}`,
          name: displayName(row.set.names),
          releaseDate: row.set.releaseDate,
        },
        printings: [],
        cameo: row.cameo,
        searchText: searchText([
          ...Object.values(row.set.names),
          row.set.code,
          ...Object.values(row.series.names),
          row.series.code,
          ...numberForms(row.number),
          row.illustrator,
          row.cameo ? "cameo" : null,
          row.set.releaseDate?.slice(0, 4),
          REGION_LABELS[region],
          region,
          title,
        ]),
      };
      variants.set(row.variant.id, variant);
    }
    variant.printings.push({
      id: row.printingId,
      language: row.edition.language,
      name: row.edition.name,
      images: imageCandidates(
        Array.from(imagesByCard.get(row.variant.cardId)!, ([language, imageUrl]) => ({
          language,
          imageUrl,
        })),
        row.edition.language,
      ),
      quantity: row.quantity ?? 0,
      wish: row.wish,
      locations: (locations.get(row.printingId) ?? []).map((copy) => formatLocation(copy)!),
    });
  }
  const byNumber = new Intl.Collator("en", { numeric: true });
  return [...variants.values()].sort((a, b) =>
    a.set.key === b.set.key ? byNumber.compare(a.number, b.number) || a.id - b.id : 0,
  );
}
