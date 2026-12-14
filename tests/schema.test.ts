import { describe, expect, it } from "vitest";
import { normalizeNumber, variantAttributes, variantKey } from "@/catalog/variant";
import * as s from "@/db/schema";
import { setupTestDb } from "./db";

const db = setupTestDb();
const base = { type: "normal", size: "standard" } as const;

async function seedCard(number = "1") {
  const [serie] = await db
    .insert(s.series)
    .values({ region: "international", code: "x", names: { en: "X" }, origin: "manual" })
    .onConflictDoUpdate({ target: [s.series.region, s.series.code], set: { code: "x" } })
    .returning();
  const [set] = await db
    .insert(s.sets)
    .values({ region: "international", seriesId: serie.id, code: "x1", names: { en: "X1" }, origin: "manual" })
    .onConflictDoUpdate({ target: [s.sets.region, s.sets.code], set: { code: "x1" } })
    .returning();
  const [card] = await db.insert(s.cards).values({ setId: set.id, number, origin: "manual" }).returning();
  const [edition] = await db
    .insert(s.cardEditions)
    .values({ cardId: card.id, language: "en", origin: "manual" })
    .returning();
  return { serie, set, card, edition };
}

const addVariant = async (cardId: number, input: Parameters<typeof variantAttributes>[0]) => {
  const attrs = variantAttributes(input);
  const [row] = await db
    .insert(s.variants)
    .values({ cardId, key: variantKey(attrs), ...attrs, origin: "manual", sources: ["manual"] })
    .returning();
  return row;
};

const violates = (constraint: string) =>
  expect.objectContaining({ cause: expect.objectContaining({ constraint_name: constraint }) });

describe("restricciones", () => {
  it("rechaza repetir número dentro de una expansión", async () => {
    await seedCard();
    await expect(seedCard()).rejects.toEqual(violates("cards_set_number"));
  });

  it("rechaza repetir variante dentro de una carta", async () => {
    const { card } = await seedCard();
    await addVariant(card.id, base);
    await expect(addVariant(card.id, base)).rejects.toEqual(violates("variants_card_key"));
  });

  it("rechaza cantidades menores que 1", async () => {
    const { card, edition } = await seedCard();
    const variant = await addVariant(card.id, base);
    const [printing] = await db
      .insert(s.printings)
      .values({ cardId: card.id, editionId: edition.id, variantId: variant.id, origin: "manual" })
      .returning();
    for (const quantity of [0, -1]) {
      await expect(
        db.insert(s.collectionEntries).values({ printingId: printing.id, quantity }),
      ).rejects.toEqual(violates("quantity_positive"));
    }
    await db.insert(s.collectionEntries).values({ printingId: printing.id, quantity: 1 });
  });

  it("impide unir una edición con la variante de otra carta", async () => {
    const a = await seedCard("1");
    const b = await seedCard("2");
    const variant = await addVariant(b.card.id, base);
    await expect(
      db.insert(s.printings).values({
        cardId: a.card.id,
        editionId: a.edition.id,
        variantId: variant.id,
        origin: "manual",
      }),
    ).rejects.toEqual(violates("printings_variant_same_card"));
  });
});

describe("identidad de las variantes", () => {
  it("separa patrones, sellos, stickers y tiradas de un mismo código e-Reader", async () => {
    const { card } = await seedCard();
    const all = [
      base,
      { ...base, type: "reverse" as const },
      { ...base, type: "reverse" as const, foil: "pokeball" },
      { ...base, type: "reverse" as const, foil: "masterball" },
      { ...base, stamps: ["set-logo"] },
      { ...base, stickers: ["set-logo"] },
      { ...base, ereaderCode: "8B2-AZA-C66" },
      { ...base, ereaderCode: "8B2-AZA-C66", stamps: ["1st-edition"] },
    ];
    for (const v of all) await addVariant(card.id, v);
    expect(await db.$count(s.variants)).toBe(all.length);
  });

  it("no depende del orden ni de la escritura de los sellos", () => {
    const key = (stamps: string[]) => variantKey(variantAttributes({ ...base, stamps }));
    expect(key(["1st edition", "Set-Logo"])).toBe(key(["set-logo", "1st-edition"]));
  });

  it("normaliza el número de carta", () => {
    expect(["037/048", "050", "SWSH042", "101a"].map(normalizeNumber)).toEqual([
      "37", "50", "SWSH042", "101A",
    ]);
  });
});
