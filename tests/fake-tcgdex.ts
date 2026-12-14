import type { TcgdexCard, TcgdexClient, TcgdexSet } from "@/catalog/tcgdex/client";
import fixture from "./fixtures/tcgdex.json";

type Resources = Record<string, TcgdexCard | TcgdexSet>;

/** Cliente que responde con respuestas reales de TCGdex, recortadas. */
export function fakeTcgdex(edit: (resources: Resources) => void = () => {}): TcgdexClient {
  const resources = structuredClone(fixture) as unknown as Resources;
  edit(resources);
  const cardsIn = (language: string) =>
    Object.entries(resources)
      .filter(([path]) => path.startsWith(`${language}/cards/`))
      .map(([, card]) => card as TcgdexCard);
  return {
    searchByDexId: async (language, dexId) =>
      cardsIn(language).filter((c) => c.dexId?.includes(dexId)).map((c) => c.id),
    searchByName: async (language, name) =>
      cardsIn(language).filter((c) => c.name.includes(name)).map((c) => c.id),
    card: async (language, id) => (resources[`${language}/cards/${id}`] as TcgdexCard) ?? null,
    set: async (language, id) => (resources[`${language}/sets/${id}`] as TcgdexSet) ?? null,
  };
}
