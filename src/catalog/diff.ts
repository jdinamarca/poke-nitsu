import { asc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { variantLabel } from "./variant";

export type CardDiff = {
  card: string;
  /** Solo TCGdex las lista y nadie ha decidido sobre ellas: pueden sobrar. */
  onlyTcgdex: string[];
  onlyCsv: string[];
  both: string[];
};

/** Cartas presentes en ambas fuentes cuyas variantes no coinciden. */
export async function diffSources(db: Db) {
  const rows = await db
    .select({
      region: s.sets.region,
      set: s.sets.code,
      setNames: s.sets.names,
      number: s.cards.number,
      variant: s.variants,
    })
    .from(s.variants)
    .innerJoin(s.cards, eq(s.cards.id, s.variants.cardId))
    .innerJoin(s.sets, eq(s.sets.id, s.cards.setId))
    .orderBy(asc(s.sets.region), asc(s.sets.releaseDate), asc(s.sets.code), asc(s.cards.number), asc(s.variants.id));

  const cards = new Map<string, CardDiff>();
  for (const { region, set, setNames, number, variant } of rows) {
    const id = `${region}/${set} ${number} (${setNames.en ?? Object.values(setNames)[0]})`;
    const card = cards.get(id) ?? { card: id, onlyTcgdex: [], onlyCsv: [], both: [] };
    cards.set(id, card);
    const tcgdex = variant.sources.includes("tcgdex");
    const csv = variant.sources.includes("csv");
    const label = variantLabel(variant) + (variant.excluded ? " [no cuenta]" : "");
    if (tcgdex && csv) card.both.push(label);
    else if (csv) card.onlyCsv.push(label);
    else if (tcgdex && variant.excludedBy === null) card.onlyTcgdex.push(label);
  }

  const inBoth = [...cards.values()].filter(
    (c) => c.both.length > 0 || (c.onlyTcgdex.length > 0 && c.onlyCsv.length > 0),
  );
  return {
    /** Requieren una decisión. */
    pending: inBoth.filter((c) => c.onlyTcgdex.length > 0),
    /** El CSV solo agrega variantes a lo que dice TCGdex. */
    extended: inBoth.filter((c) => c.onlyTcgdex.length === 0 && c.onlyCsv.length > 0),
  };
}
