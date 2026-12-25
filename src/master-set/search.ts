/**
 * Búsqueda por texto libre: sin tildes ni mayúsculas, en cualquier orden.
 * Cada palabra escrita debe aparecer; las de letras bastan como comienzo de
 * una palabra ("cro" encuentra "Crossing") y los números deben coincidir
 * enteros ("49" no encuentra "149").
 */

/** "McDonald's Collection 2024" → "mcdonalds collection 2024" */
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Une las piezas en un texto normalizado, sin repetir palabras. */
export function searchText(pieces: (string | null | undefined)[]) {
  const words = new Set(pieces.flatMap((piece) => (piece ? normalize(piece).split(" ") : [])));
  words.delete("");
  return [...words].join(" ");
}

/** Número de carta en las formas que alguien escribiría: "049" y "49", "SWSH230" y "230". */
export function numberForms(number: string) {
  const digits = number.match(/\d+/g) ?? [];
  return [number, ...digits, ...digits.map((d) => String(Number(d)))];
}

export const parseQuery = (query: string) => normalize(query).split(" ").filter(Boolean);

export function matchesQuery(text: string, terms: string[]) {
  if (terms.length === 0) return true;
  const words = text.split(" ");
  return terms.every((term) =>
    /^\d+$/.test(term)
      ? words.some((word) => word === term)
      : words.some((word) => word.startsWith(term)),
  );
}
