import { LANGUAGES } from "@/catalog/tcgdex/languages";
import { type Filters, hasStatus, inCameoMode, type MasterSet } from "./filters";
import { languageLabel } from "@/catalog/labels";
import type { CatalogVariant, Printing } from "./load";
import { searchText } from "./search";

/** Un elemento del master set, con la impresión que lo representa. */
export type Item = {
  key: string;
  variant: CatalogVariant;
  printing: Printing;
  owned: boolean;
  /** Idiomas de las copias que lo completan. */
  ownedLanguages: string[];
  /** En "Cartas distintas", la suma de todos los idiomas. */
  copies: number;
  /** Si la impresión mostrada está en la lista de deseos. */
  wished: boolean;
  /** Lo de la variante más idioma y nombre de las impresiones que representa. */
  searchText: string;
};
export type Progress = { owned: number; total: number };

/** Inglés, japonés y luego el resto, siempre en el mismo orden. */
const DISPLAY_ORDER = ["en", "ja", ...LANGUAGES.map((l) => l.code)];
const displayRank = (language: string) => {
  const rank = DISPLAY_ORDER.indexOf(language);
  return rank === -1 ? DISPLAY_ORDER.length : rank;
};

function itemsOf(
  catalog: CatalogVariant[],
  masterSet: MasterSet,
  language: string | null,
): Item[] {
  return catalog.flatMap((variant): Item[] => {
    const shown = variant.printings
      .filter((p) => !language || p.language === language)
      // La deseada primero: en "Cartas distintas" representa a la variante.
      .sort(
        (a, b) =>
          Number(!a.wish) - Number(!b.wish) || displayRank(a.language) - displayRank(b.language),
      );
    if (masterSet === "all") {
      return shown.map((printing) => ({
        key: `p${printing.id}`,
        variant,
        printing,
        owned: printing.quantity > 0,
        ownedLanguages: printing.quantity > 0 ? [printing.language] : [],
        copies: printing.quantity,
        wished: printing.wish !== null,
        searchText: itemSearchText(variant, [printing]),
      }));
    }
    if (shown.length === 0) return [];
    // Una copia en cualquier idioma completa la carta, aunque se esté filtrando por otro.
    const ownedLanguages = variant.printings.filter((p) => p.quantity > 0).map((p) => p.language);
    return [
      {
        key: `v${variant.id}`,
        variant,
        printing: shown[0],
        owned: ownedLanguages.length > 0,
        ownedLanguages,
        copies: variant.printings.reduce((sum, p) => sum + p.quantity, 0),
        wished: shown[0].wish !== null,
        searchText: itemSearchText(variant, shown),
      },
    ];
  });
}

const itemSearchText = (variant: CatalogVariant, printings: Printing[]) =>
  searchText([
    variant.searchText,
    ...printings.flatMap((p) => [p.language, languageLabel(p.language), p.name, ...p.locations]),
  ]);

export const progressOf = (items: { owned: boolean }[]): Progress => ({
  owned: items.filter((item) => item.owned).length,
  total: items.length,
});

/** Sin mostrar 100 % hasta completarlo. */
export const percentage = ({ owned, total }: Progress) =>
  total === 0 ? 0 : Math.floor((owned / total) * 100);

export function selectMasterSet(all: CatalogVariant[], filters: Filters) {
  const catalog = all.filter((v) => inCameoMode(v.cameo, filters.cameos));
  const everything = itemsOf(catalog, filters.masterSet, null);
  const selected = itemsOf(
    catalog.filter(
      (v) =>
        (!filters.region || v.region === filters.region) &&
        (!filters.series || v.series.key === filters.series) &&
        (!filters.set || v.set.key === filters.set),
    ),
    filters.masterSet,
    filters.language,
  );
  return {
    everything,
    overall: progressOf(everything),
    /** El filtro de estado no cuenta: si no, siempre daría 0 o 100 %. */
    selection: progressOf(selected),
    selected,
    items: selected.filter((item) => hasStatus(item, filters.status)),
  };
}
