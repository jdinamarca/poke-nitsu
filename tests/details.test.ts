import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { importFromTcgdex } from "@/catalog/tcgdex/import";
import { deleteCopy, loadInvestment, saveCopy, setWish } from "@/collection/details";
import { loadCard } from "@/collection/load";
import { setQuantity } from "@/collection/record";
import * as s from "@/db/schema";
import { NO_FILTERS } from "@/master-set/filters";
import { loadCatalog } from "@/master-set/load";
import { selectMasterSet } from "@/master-set/select";
import { setupTestDb } from "./db";
import { fakeTcgdex } from "./fake-tcgdex";

const db = setupTestDb();
const blank = {
  condition: null,
  grader: null,
  grade: null,
  price: null,
  currency: "CLP" as const,
  purchasedOn: null,
  location: null,
  notes: null,
};

async function printing(language = "en") {
  await importFromTcgdex(db, fakeTcgdex());
  const catalog = await loadCatalog(db);
  const variant = catalog.find((v) => v.set.key === "international.swsh7" && v.title === "Normal")!;
  return variant.printings.find((p) => p.language === language)!;
}
const quantity = async (printingId: number) =>
  (await db.select().from(s.collectionEntries).where(eq(s.collectionEntries.printingId, printingId)))[0]
    ?.quantity ?? 0;

describe("detalles de las copias", () => {
  it("describe una copia existente y, si todas tienen detalles, agrega otra", async () => {
    const { id } = await printing();
    await setQuantity(db, id, 1);
    await saveCopy(db, id, null, { ...blank, condition: "nm", price: 25000, location: " Carpeta 1 " });
    expect(await quantity(id)).toBe(1);
    await saveCopy(db, id, null, { ...blank, grader: "PSA", grade: "10" });
    expect(await quantity(id)).toBe(2);
    const [first] = await db.select().from(s.copies).orderBy(s.copies.id);
    expect(first).toMatchObject({ condition: "nm", price: 25000, location: "Carpeta 1", grader: null });
  });

  it("no deja bajar la cantidad por debajo de las copias con detalles", async () => {
    const { id } = await printing();
    await setQuantity(db, id, 2);
    await saveCopy(db, id, null, { ...blank, condition: "lp" });
    await setQuantity(db, id, 1);
    await expect(setQuantity(db, id, 0)).rejects.toThrow(/tiene detalles/);
    expect(await quantity(id)).toBe(1);
  });

  it("eliminar una copia baja la cantidad", async () => {
    const { id } = await printing();
    const copyId = await saveCopy(db, id, null, blank);
    expect(await quantity(id)).toBe(1);
    await deleteCopy(db, copyId);
    expect(await quantity(id)).toBe(0);
    expect(await db.$count(s.copies)).toBe(0);
  });

  it("edita una copia y rechaza datos inválidos", async () => {
    const { id } = await printing();
    const copyId = await saveCopy(db, id, null, blank);
    await saveCopy(db, id, copyId, { ...blank, purchasedOn: "2026-12-01", price: 12.5, currency: "USD" });
    const card = (await loadCard(db, (await db.select().from(s.printings).where(eq(s.printings.id, id)))[0].cardId))!;
    const copy = card.variants.flatMap((v) => v.printings).find((p) => p.id === id)!.copies[0];
    expect(copy).toMatchObject({ purchasedOn: "2026-12-01", price: 12.5, currency: "USD" });
    await expect(saveCopy(db, id, copyId, { ...blank, price: -1 })).rejects.toThrow();
    await expect(saveCopy(db, id, copyId, { ...blank, purchasedOn: "ayer" })).rejects.toThrow();
  });

  it("suma lo invertido por moneda", async () => {
    const { id } = await printing();
    await saveCopy(db, id, null, { ...blank, price: 10000 });
    await saveCopy(db, id, null, { ...blank, price: 5000 });
    await saveCopy(db, id, null, { ...blank, price: 12.5, currency: "USD" });
    await saveCopy(db, id, null, blank);
    expect(await loadInvestment(db)).toEqual([
      { currency: "CLP", total: 15000, copies: 2 },
      { currency: "USD", total: 12.5, copies: 1 },
    ]);
  });
});

describe("lista de deseos", () => {
  const view = async (filters = {}) =>
    selectMasterSet(await loadCatalog(db), { masterSet: "distinct", cameos: null, ...NO_FILTERS, ...filters });

  it("agrega, actualiza y quita; el filtro muestra la impresión deseada", async () => {
    const { id } = await printing("es");
    await setWish(db, id, { priority: 1, maxPrice: 20000, currency: "CLP", note: " foil " });
    await setWish(db, id, { priority: 3, maxPrice: null, currency: "CLP", note: "" });
    const [wish] = await db.select().from(s.wishes);
    expect(wish).toMatchObject({ priority: 3, maxPrice: null, note: null });

    const { items } = await view({ status: "wished" });
    expect(items.map((i) => `${i.variant.set.key} ${i.printing.language}`)).toEqual(["international.swsh7 es"]);

    await setWish(db, id, null);
    expect((await view({ status: "wished" })).items).toEqual([]);
  });

  it("rechaza una prioridad fuera de rango", async () => {
    const { id } = await printing();
    await expect(setWish(db, id, { priority: 4, maxPrice: null, currency: "CLP", note: null })).rejects.toThrow();
  });
});
