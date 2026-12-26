import { LANGUAGES } from "@/catalog/tcgdex/languages";
import type { Region } from "@/db/schema";
import type { CatalogVariant } from "./load";

export type MasterSet = "distinct" | "all";
/** Sin elegir: sin cameos. */
export type CameoMode = "with" | "only";
export type Status = "owned" | "missing" | "repeated" | "wished";
export type Filters = {
  masterSet: MasterSet;
  region: Region | null;
  series: string | null;
  set: string | null;
  language: string | null;
  status: Status | null;
  cameos: CameoMode | null;
};

export type FilterOptions = {
  regions: Region[];
  series: { key: string; name: string; region: Region }[];
  sets: { key: string; name: string; region: Region; series: string }[];
  languages: { code: string; region: Region }[];
};

const PARAMS = {
  masterSet: "ms",
  region: "region",
  series: "serie",
  set: "set",
  language: "lang",
  status: "estado",
  cameos: "cameos",
} as const satisfies Record<keyof Filters, string>;
/** La búsqueda por texto se filtra en el navegador; aquí solo viaja en la dirección. */
export const SEARCH_PARAM = "q";
/** Como el master set, no es un filtro que "Quitar filtros" limpie. */
const CAMEOS = { con: "with", solo: "only" } as const;
const STATUS = { tengo: "owned", faltan: "missing", repetidas: "repeated", deseos: "wished" } as const;

export const NO_FILTERS = {
  region: null,
  series: null,
  set: null,
  language: null,
  status: null,
} satisfies Omit<Filters, "masterSet" | "cameos">;

/** Las tengo, me faltan, tengo más de una copia (para cambiar) o están en mi lista de deseos. */
export function hasStatus(
  item: { owned: boolean; copies: number; wished: boolean },
  status: Status | null,
) {
  if (status === "repeated") return item.copies > 1;
  if (status === "wished") return item.wished;
  return !status || item.owned === (status === "owned");
}

export function filterOptions(catalog: CatalogVariant[]): FilterOptions {
  const series = new Map<string, FilterOptions["series"][number]>();
  const sets = new Map<string, FilterOptions["sets"][number]>();
  const languages = new Set<string>();
  for (const v of catalog) {
    series.set(v.series.key, { ...v.series, region: v.region });
    sets.set(v.set.key, {
      key: v.set.key,
      name: v.set.name,
      region: v.region,
      series: v.series.key,
    });
    for (const p of v.printings) languages.add(p.language);
  }
  const all = [...series.values()];
  return {
    regions: (["international", "japan", "china"] as const).filter((region) =>
      all.some((item) => item.region === region),
    ),
    series: all,
    sets: [...sets.values()],
    languages: LANGUAGES.filter((l) => languages.has(l.code)).map(({ code, region }) => ({
      code,
      region,
    })),
  };
}

/** Quita lo que no exista o no corresponda a un filtro más general. */
function consistent(filters: Filters, options: FilterOptions): Filters {
  const region = options.regions.find((r) => r === filters.region) ?? null;
  const inRegion = (item: { region: Region }) => !region || item.region === region;
  const series = options.series.find((s) => s.key === filters.series && inRegion(s))?.key ?? null;
  const set =
    options.sets.find(
      (s) => s.key === filters.set && inRegion(s) && (!series || s.series === series),
    )?.key ?? null;
  const language =
    options.languages.find((l) => l.code === filters.language && inRegion(l))?.code ?? null;
  return { ...filters, region, series, set, language };
}

/** Opciones que tienen sentido con los filtros ya elegidos. */
export function availableOptions(filters: Filters, options: FilterOptions): FilterOptions {
  const inRegion = (item: { region: Region }) => !filters.region || item.region === filters.region;
  return {
    regions: options.regions,
    series: options.series.filter(inRegion),
    sets: options.sets.filter(
      (s) => inRegion(s) && (!filters.series || s.series === filters.series),
    ),
    languages: options.languages.filter(inRegion),
  };
}

function wordToValue<T extends Record<string, string>>(words: T, word: string | null) {
  return word && Object.hasOwn(words, word) ? (words[word] as T[keyof T]) : null;
}

/** Si un elemento entra según el control "Cameos". */
export const inCameoMode = (cameo: boolean, mode: CameoMode | null) =>
  mode === "only" ? cameo : mode === "with" || !cameo;

export function parseFilters(
  params: Record<string, string | string[] | undefined>,
  options: FilterOptions,
): Filters {
  const read = (key: keyof Filters) => {
    const value = params[PARAMS[key]];
    return typeof value === "string" ? value : null;
  };
  const status = read("status");
  return consistent(
    {
      masterSet: read("masterSet") === "all" ? "all" : "distinct",
      region: read("region") as Region | null,
      series: read("series"),
      set: read("set"),
      language: read("language"),
      status: status && Object.hasOwn(STATUS, status) ? STATUS[status as keyof typeof STATUS] : null,
      cameos: wordToValue(CAMEOS, read("cameos")),
    },
    options,
  );
}

/** Aplica un cambio y limpia los filtros que dejan de corresponder. */
export function changeFilters(filters: Filters, change: Partial<Filters>, options: FilterOptions) {
  return consistent({ ...filters, ...change }, options);
}

export function filtersToQuery(filters: Filters, search?: string | null) {
  const params = new URLSearchParams();
  if (filters.masterSet === "all") params.set(PARAMS.masterSet, "all");
  for (const key of ["region", "series", "set", "language"] as const) {
    const value = filters[key];
    if (value) params.set(PARAMS[key], value);
  }
  if (filters.status) {
    const [word] = Object.entries(STATUS).find(([, status]) => status === filters.status)!;
    params.set(PARAMS.status, word);
  }
  if (filters.cameos) params.set(PARAMS.cameos, filters.cameos === "with" ? "con" : "solo");
  if (search?.trim()) params.set(SEARCH_PARAM, search);
  const query = params.toString();
  return query ? `?${query}` : "";
}
