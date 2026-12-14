import { arrayContains, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import type { CatalogCard } from "../types";
import { variantKey } from "../variant";
import { writeCatalog } from "../write";
import type { TcgdexClient } from "./client";
import { fetchCatalog } from "./fetch";
import { normalizeCatalog } from "./normalize";

export async function importFromTcgdex(db: Db, client: TcgdexClient) {
  const cards = normalizeCatalog(await fetchCatalog(client));
  if (cards.length === 0) throw new Error("TCGdex no devolvió ninguna carta de Eevee");
  const summary = await writeCatalog(db, cards, "tcgdex");
  return { ...summary, found: cards.length, missing: await findMissing(db, cards) };
}

/** Variantes que TCGdex listó alguna vez y ya no lista. Se conservan; solo se informan. */
async function findMissing(db: Db, cards: CatalogCard[]) {
  const id = (region: string, set: string, number: string, key: string) =>
    [region, set, number, key].join(" ");
  const current = new Set(
    cards.flatMap((card) =>
      card.variants.map((v) => id(card.region, card.set.code, card.number, variantKey(v.attributes))),
    ),
  );
  const known = await db
    .select({ region: s.sets.region, set: s.sets.code, number: s.cards.number, key: s.variants.key })
    .from(s.variants)
    .innerJoin(s.cards, eq(s.cards.id, s.variants.cardId))
    .innerJoin(s.sets, eq(s.sets.id, s.cards.setId))
    .where(arrayContains(s.variants.sources, ["tcgdex"]));
  return known.map((v) => id(v.region, v.set, v.number, v.key)).filter((v) => !current.has(v));
}
