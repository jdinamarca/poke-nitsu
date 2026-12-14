import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import type { TcgdexCard } from "@/catalog/tcgdex/client";
import { importFromTcgdex } from "@/catalog/tcgdex/import";
import * as s from "@/db/schema";
import { setupTestDb } from "./db";
import { fakeTcgdex } from "./fake-tcgdex";

const db = setupTestDb();

async function snapshot() {
  return {
    series: await db.select().from(s.series).orderBy(s.series.id),
    sets: await db.select().from(s.sets).orderBy(s.sets.id),
    cards: await db.select().from(s.cards).orderBy(s.cards.id),
    editions: await db.select().from(s.cardEditions).orderBy(s.cardEditions.id),
    variants: await db.select().from(s.variants).orderBy(s.variants.id),
    printings: await db.select().from(s.printings).orderBy(s.printings.id),
    collection: await db.select().from(s.collectionEntries),
  };
}

describe("importación de TCGdex", () => {
  it("guarda cartas, idiomas y variantes, e informa lo agregado por idioma", async () => {
    const result = await importFromTcgdex(db, fakeTcgdex());
    expect(result.cards).toBe(await db.$count(s.cards));
    expect(Object.values(result.printings).reduce((a, b) => a + b)).toBe(await db.$count(s.printings));
    expect(result.printings).toMatchObject({ "zh-cn": 3 });
    expect(result.missing).toEqual([]);

    const [set] = await db
      .select()
      .from(s.sets)
      .where(and(eq(s.sets.code, "swsh7"), eq(s.sets.region, "international")));
    expect(set).toMatchObject({ releaseDate: "2021-08-27", names: { en: "Evolving Skies" } });
  });

  it("repetirla no cambia nada, ni siquiera copias y exclusiones", async () => {
    await importFromTcgdex(db, fakeTcgdex());
    const [printing] = await db.select().from(s.printings).limit(1);
    const [card] = await db.select().from(s.cards).limit(1);
    const [variant] = await db.select().from(s.variants).limit(1);
    await db.insert(s.collectionEntries).values({ printingId: printing.id, quantity: 2 });
    await db.update(s.cards).set({ excluded: true }).where(eq(s.cards.id, card.id));
    await db
      .update(s.variants)
      .set({ excluded: true, excludedBy: "manual" })
      .where(eq(s.variants.id, variant.id));

    const before = await snapshot();
    const result = await importFromTcgdex(db, fakeTcgdex());
    expect(result).toMatchObject({ cards: 0, variants: 0, printings: {} });
    expect(await snapshot()).toEqual(before);
  });

  it("conserva e informa lo que desaparece de la fuente", async () => {
    await importFromTcgdex(db, fakeTcgdex());
    const cards = await db.$count(s.cards);
    const result = await importFromTcgdex(
      db,
      fakeTcgdex((r) => {
        for (const path of Object.keys(r)) if (path.endsWith("/cards/me06-114")) delete r[path];
      }),
    );
    expect(result.missing).toEqual(["international me06 114 holo|standard||||||"]);
    expect(await db.$count(s.cards)).toBe(cards);
  });

  it("no modifica nada si falla la descarga", async () => {
    await importFromTcgdex(db, fakeTcgdex());
    const before = await snapshot();
    const client = fakeTcgdex();
    client.set = async () => {
      throw new Error("sin conexión");
    };
    await expect(importFromTcgdex(db, client)).rejects.toThrow("sin conexión");
    expect(await snapshot()).toEqual(before);
  });

  it("deshace todo si falla la escritura a mitad de camino", async () => {
    const client = fakeTcgdex((r) => {
      // Pasa la validación, pero Postgres no acepta el carácter nulo en la última carta.
      (r["ja/cards/SV8a-125"] as TcgdexCard).name = "イーブイ\u0000";
    });
    await expect(importFromTcgdex(db, client)).rejects.toThrow();
    expect(await db.$count(s.series)).toBe(0);
    expect(await db.$count(s.cards)).toBe(0);
  });
});
