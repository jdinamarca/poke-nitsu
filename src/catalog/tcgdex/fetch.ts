import type { TcgdexCard, TcgdexClient, TcgdexSet } from "./client";
import { CAMEOS } from "./cameos";
import { LANGUAGES, type LanguageGroup } from "./languages";

export const EEVEE_DEX_ID = 133;

export type FetchedCard = { id: string; editions: Map<string, TcgdexCard> };
export type FetchedCatalog = {
  cards: FetchedCard[];
  /** Clave: `${idioma}/${set}`. */
  sets: Map<string, TcgdexSet>;
};

/** IDs por grupo. Se busca también por nombre porque a algunas cartas les falta el dexId. */
export async function discoverCardIds(client: TcgdexClient) {
  const ids: Record<LanguageGroup, Set<string>> = { western: new Set(), asian: new Set() };
  await Promise.all(
    LANGUAGES.map(async ({ code, group, eevee }) => {
      const found = await Promise.all([
        client.searchByDexId(code, EEVEE_DEX_ID),
        client.searchByName(code, eevee),
      ]);
      for (const id of found.flat()) ids[group].add(id);
    }),
  );
  for (const group of ["western", "asian"] as const) {
    for (const id of CAMEOS[group]) ids[group].add(id);
  }
  return ids;
}

/** Descarga todo antes de devolver nada: cualquier fallo aborta la importación. */
export async function fetchCatalog(client: TcgdexClient): Promise<FetchedCatalog> {
  const ids = await discoverCardIds(client);
  const cards = await Promise.all(
    (["western", "asian"] as const).flatMap((group) =>
      [...ids[group]].sort().map(async (id): Promise<FetchedCard> => {
        const languages = LANGUAGES.filter((language) => language.group === group);
        const found = await Promise.all(
          languages.map(async ({ code }) => [code, await client.card(code, id)] as const),
        );
        return { id, editions: new Map(found.filter((e): e is [string, TcgdexCard] => e[1] !== null)) };
      }),
    ),
  );

  const setKeys = new Set(
    cards.flatMap((card) =>
      [...card.editions].map(([language, edition]) => `${language}/${edition.set.id}`),
    ),
  );
  const sets = new Map<string, TcgdexSet>();
  await Promise.all(
    [...setKeys].map(async (key) => {
      const separator = key.indexOf("/");
      const set = await client.set(key.slice(0, separator), key.slice(separator + 1));
      if (set) sets.set(key, set);
    }),
  );

  // A veces existe la carta en un idioma, pero no su expansión (p. ej. pop3 en alemán).
  for (const card of cards) {
    for (const [language, { set }] of card.editions) {
      const key = `${language}/${set.id}`;
      if (sets.has(key)) continue;
      const other = [...card.editions.keys()].map((l) => sets.get(`${l}/${set.id}`)).find(Boolean);
      if (!other) throw new Error(`TCGdex: no existe la expansión ${set.id} en ningún idioma`);
      sets.set(key, { ...other, name: set.name });
    }
  }
  return { cards, sets };
}
