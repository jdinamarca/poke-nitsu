import type { Region } from "@/db/schema";

/** Los idiomas de un grupo comparten los IDs de carta en TCGdex. */
export type LanguageGroup = "western" | "asian";

type Language = { code: string; group: LanguageGroup; region: Region; eevee: string };

const western = (code: string, eevee = "Eevee"): Language => ({
  code, group: "western", region: "international", eevee,
});
const asian = (code: string, eevee: string, region: Region = "japan"): Language => ({
  code, group: "asian", region, eevee,
});

/** En chino, las evoluciones se llaman "<algo>伊布": 太陽伊布 es Espeon. */
const CHINESE_EVOLUTION = /(?:水|雷|火|太陽|太阳|月亮|葉|叶|冰|仙子)伊布/gu;

/** Algunas fichas usan el nombre latino sin tilde o fuera de su idioma: "Evoli δ", "Eevee". */
const LATIN_NAME = /eevee|[eé]voli/i;

/**
 * El nombre decide si una edición es Eevee. El dexId no sirve para confirmarlo: falta en
 * cartas reales y TCGdex se lo copia a promos de Taiwán que son otro Pokémon.
 */
export function isNamedEevee(languageCode: string, name: string) {
  const local = LANGUAGES.find((language) => language.code === languageCode)?.eevee;
  return (
    LATIN_NAME.test(name) || (!!local && name.replace(CHINESE_EVOLUTION, "").includes(local))
  );
}

/** El orden define el idioma de referencia: primero inglés y japonés. */
export const LANGUAGES: Language[] = [
  western("en"),
  western("es"),
  western("es-mx"),
  western("fr", "Évoli"),
  western("de", "Evoli"),
  western("it"),
  western("pt"),
  western("pt-br"),
  western("nl"),
  western("pl"),
  western("ru", "Иви"),
  asian("ja", "イーブイ"),
  asian("zh-tw", "伊布"),
  asian("ko", "이브이"),
  asian("th", "อีวุย"),
  asian("id", "Eevee"),
  asian("zh-cn", "伊布", "china"),
];
