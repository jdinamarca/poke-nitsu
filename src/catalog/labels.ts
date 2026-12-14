import type { Names, Region } from "@/db/schema";
import type { VariantAttributes } from "./variant";

export const REGION_LABELS: Record<Region, string> = {
  international: "Internacional",
  japan: "Japón",
  china: "China",
};

const LANGUAGE_LABELS: Record<string, string> = {
  en: "Inglés",
  es: "Español",
  "es-mx": "Español (Latinoamérica)",
  fr: "Francés",
  de: "Alemán",
  it: "Italiano",
  pt: "Portugués",
  "pt-br": "Portugués (Brasil)",
  nl: "Neerlandés",
  pl: "Polaco",
  ru: "Ruso",
  ja: "Japonés",
  "zh-tw": "Chino tradicional",
  ko: "Coreano",
  th: "Tailandés",
  id: "Indonesio",
  "zh-cn": "Chino simplificado",
};
export const languageLabel = (code: string) => LANGUAGE_LABELS[code] ?? code;

export const TYPE_LABELS: Record<VariantAttributes["type"], string> = {
  normal: "Normal",
  reverse: "Reverse",
  holo: "Holo",
};
export const SIZE_LABELS: Record<VariantAttributes["size"], string> = {
  standard: "Estándar",
  jumbo: "Jumbo",
};

const VALUE_LABELS: Record<string, string> = {
  pokeball: "Poké Ball",
  masterball: "Master Ball",
  hd: "HD",
  "1st-edition": "1.ª edición",
  unlimited: "ilimitada",
  "no-e-reader": "sin logo e-Reader",
  "set-logo": "de la expansión",
  "play-pokemon": "Play! Pokémon",
  "pokemon-center": "Pokémon Center",
  "pokemon-tcg-gym": "Pokémon TCG Gym",
  "build-a-bear-workshop": "Build-A-Bear Workshop",
  "jr-stamp-rally": "JR Stamp Rally",
  "d-misprint": "error de impresión en la d",
};
const valueLabel = (value: string) =>
  VALUE_LABELS[value] ??
  value.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");

/** "Reverse, patrón Poké Ball" */
export function variantTitle(v: VariantAttributes) {
  return [
    TYPE_LABELS[v.type],
    v.size === "standard" ? null : SIZE_LABELS[v.size].toLowerCase(),
    v.subtype && valueLabel(v.subtype),
    v.foil && `patrón ${valueLabel(v.foil)}`,
    ...v.stamps.map((s) => (s === "1st-edition" ? valueLabel(s) : `sello ${valueLabel(s)}`)),
    ...v.stickers.map((s) => `sticker ${valueLabel(s)}`),
    v.ereaderCode && `código ${v.ereaderCode}`,
    v.detail && valueLabel(v.detail),
  ]
    .filter(Boolean)
    .join(", ");
}

/** Nombre de una serie o expansión: en inglés si existe, o en el primer idioma que tenga. */
export const displayName = (names: Names) => names.en ?? Object.values(names)[0] ?? "Sin nombre";
