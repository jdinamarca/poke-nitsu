import type { Region } from "@/db/schema";
import type { CatalogCard } from "../types";
import {
  normalizeNumber,
  slug,
  VARIANT_SIZES,
  VARIANT_TYPES,
  variantAttributes,
  variantKey,
} from "../variant";
import type { TcgdexCard } from "./client";
import type { FetchedCatalog } from "./fetch";
import { isCameo } from "./cameos";
import { isNamedEevee, LANGUAGES } from "./languages";

const POCKET_SERIES = "tcgp";

/** Convierte lo descargado en cartas del catálogo, descartando lo que queda fuera de alcance. */
export function normalizeCatalog({ cards, sets }: FetchedCatalog): CatalogCard[] {
  return cards.flatMap((card) => {
    const cameo = isCameo(card.id);
    const editions = LANGUAGES.flatMap((language) => {
      const data = card.editions.get(language.code);
      if (!data || !(cameo || isEeveeEdition(language.code, data))) return [];
      const set = sets.get(`${language.code}/${data.set.id}`)!;
      return set.serie.id === POCKET_SERIES ? [] : [{ language, data, set }];
    });
    if (editions.length === 0) return [];

    const variants = readVariants(card.id, editions.map((e) => e.data));
    const regions = [...new Set(editions.map((e) => e.language.region))];
    return regions.map((region: Region): CatalogCard => {
      const own = editions.filter((e) => e.language.region === region);
      const namesOf = (pick: (e: (typeof own)[number]) => string) =>
        Object.fromEntries(own.map((e) => [e.language.code, pick(e)]));
      const [reference] = own;
      return {
        region,
        series: { code: reference.set.serie.id, names: namesOf((e) => e.set.serie.name) },
        set: {
          code: reference.set.id,
          names: namesOf((e) => e.set.name),
          releaseDate: reference.set.releaseDate ?? null,
        },
        number: normalizeNumber(reference.data.localId),
        cameo,
        illustrator: own.map((e) => e.data.illustrator?.trim()).find(Boolean) ?? null,
        editions: own.map(({ language, data }) => ({
          language: language.code,
          name: data.name,
          imageUrl: data.image ?? null,
        })),
        variants: variants.flatMap(({ variantId, attributes }) => {
          const languages = own
            .filter((e) => e.data.variants_detailed.some((v) => v.variantId === variantId))
            .map((e) => e.language.code);
          return languages.length ? [{ attributes, languages, misprint: false }] : [];
        }),
      };
    });
  });
}

/** Se decide por edición: Taiwán numera sus promos aparte y repite IDs japoneses. */
function isEeveeEdition(language: string, data: TcgdexCard) {
  // "Pokemon" o "Pokémon" según el idioma.
  return slug(data.category) === "pokemon" && isNamedEevee(language, data.name);
}

/**
 * TCGdex traduce los atributos ("reverse" es "reversa" en español), pero `variantId`
 * es igual en todos los idiomas. Cada variante se lee del primer idioma que la tenga,
 * con inglés y japonés delante; `variantId` solo se usa aquí y no se guarda.
 */
function readVariants(cardId: string, editions: TcgdexCard[]) {
  const byId = new Map<string, TcgdexCard["variants_detailed"][number]>();
  for (const edition of editions) {
    for (const variant of edition.variants_detailed) {
      if (!byId.has(variant.variantId)) byId.set(variant.variantId, variant);
    }
  }

  const seen = new Map<string, string>();
  return [...byId].map(([variantId, raw]) => {
    const attributes = variantAttributes({
      type: oneOf(VARIANT_TYPES, raw.type, cardId),
      size: oneOf(VARIANT_SIZES, raw.size, cardId),
      subtype: raw.subtype,
      foil: raw.foil,
      stamps: raw.stamp ?? [],
    });
    const key = variantKey(attributes);
    if (seen.has(key)) {
      throw new Error(`TCGdex: ${cardId} tiene dos variantes con la misma clave (${key})`);
    }
    seen.set(key, variantId);
    return { variantId, attributes };
  });
}

function oneOf<T extends string>(allowed: readonly T[], value: string, cardId: string): T {
  const match = allowed.find((option) => option === slug(value));
  if (!match) throw new Error(`TCGdex: ${cardId} usa un valor de variante desconocido: "${value}"`);
  return match;
}
