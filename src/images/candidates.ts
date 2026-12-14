import { LANGUAGES } from "@/catalog/tcgdex/languages";

export type CardImageSource = { url: string; language: string };

const rank = (code: string) => LANGUAGES.findIndex((l) => l.code === code);

/** Imágenes por probar en orden: la del idioma pedido y luego la de otro, para no dejar un hueco. */
export function imageCandidates(
  editions: Iterable<{ language: string; imageUrl: string | null }>,
  language?: string,
): CardImageSource[] {
  return [...editions]
    .flatMap(({ language, imageUrl }) => (imageUrl ? [{ url: imageUrl, language }] : []))
    .sort(
      (a, b) =>
        Number(b.language === language) - Number(a.language === language) ||
        rank(a.language) - rank(b.language),
    )
    .slice(0, 2);
}
