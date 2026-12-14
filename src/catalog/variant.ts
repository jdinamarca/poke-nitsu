export const VARIANT_TYPES = ["normal", "reverse", "holo"] as const;
export const VARIANT_SIZES = ["standard", "jumbo"] as const;

export type VariantAttributes = {
  type: (typeof VARIANT_TYPES)[number];
  size: (typeof VARIANT_SIZES)[number];
  subtype: string | null;
  /** Patrón del acabado: pokeball, masterball, cosmos… */
  foil: string | null;
  stamps: string[];
  stickers: string[];
  ereaderCode: string | null;
  /** Solo para distinguir lo que ningún otro atributo cubre. */
  detail: string | null;
};

/** "1st edition" y "1st-edition" son el mismo valor. */
export function slug(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

const optional = (value?: string | null) => (value && slug(value)) || null;
const list = (values?: string[] | null) =>
  [...new Set((values ?? []).map(slug).filter(Boolean))].sort();

export function variantAttributes(
  input: Pick<VariantAttributes, "type" | "size"> & Partial<VariantAttributes>,
): VariantAttributes {
  return {
    type: input.type,
    size: input.size,
    subtype: optional(input.subtype),
    foil: optional(input.foil),
    stamps: list(input.stamps),
    stickers: list(input.stickers),
    ereaderCode: input.ereaderCode?.trim().toUpperCase() || null,
    detail: optional(input.detail),
  };
}

/** Identidad de la variante dentro de su carta. */
export function variantKey(v: VariantAttributes) {
  return [
    v.type,
    v.size,
    v.subtype ?? "",
    v.foil ?? "",
    v.stamps.join("+"),
    v.stickers.join("+"),
    v.ereaderCode ?? "",
    v.detail ?? "",
  ].join("|");
}

export function variantLabel(v: VariantAttributes) {
  return [
    v.type,
    v.size === "standard" ? null : v.size,
    v.subtype,
    v.foil && `patrón ${v.foil}`,
    ...v.stamps.map((s) => `sello ${s}`),
    ...v.stickers.map((s) => `sticker ${s}`),
    v.ereaderCode && `e-Reader ${v.ereaderCode}`,
    v.detail,
  ]
    .filter(Boolean)
    .join(", ");
}

/** "037/048" → "37"; "SWSH042" se conserva. */
export function normalizeNumber(value: string) {
  return value
    .split("/")[0]
    .trim()
    .toUpperCase()
    .replace(/^0+(?=\d)/, "");
}
