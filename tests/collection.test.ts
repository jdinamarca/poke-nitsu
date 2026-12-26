import { describe, expect, it } from "vitest";
import type { TcgdexCard } from "@/catalog/tcgdex/client";
import { importFromTcgdex } from "@/catalog/tcgdex/import";
import { listExcluded, loadCard } from "@/collection/load";
import {
  addCard,
  addVariant,
  deleteVariant,
  updateCard,
  updateVariant,
  type VariantInput,
} from "@/collection/manual";
import { setCardExcluded, setQuantity, setVariantExcluded } from "@/collection/record";
import * as s from "@/db/schema";
import { loadCatalog } from "@/master-set/load";
import { NO_FILTERS } from "@/master-set/filters";
import { selectMasterSet } from "@/master-set/select";
import { setupTestDb } from "./db";
import { fakeTcgdex } from "./fake-tcgdex";

const db = setupTestDb();
const reimport = () => importFromTcgdex(db, fakeTcgdex());

const input = (change: Partial<VariantInput> = {}): VariantInput => ({
  type: "normal", size: "standard", subtype: "", foil: "", stamps: [], stickers: [],
  ereaderCode: "", detail: "", misprint: false, languages: ["en"], ...change,
});

async function findCard(setCode: string, number: string) {
  const variant = (await loadCatalog(db)).find(
    (v) => v.set.key === `international.${setCode}` && v.number === number,
  );
  return (await loadCard(db, variant!.cardId))!;
}
const reload = async (id: number) => (await loadCard(db, id))!;
const titles = async (id: number) =>
  (await reload(id)).variants.filter((v) => !v.excluded).map((v) => v.title);
const overall = async () =>
  selectMasterSet(await loadCatalog(db), { masterSet: "distinct", cameos: null, ...NO_FILTERS }).overall;

describe("cantidades", () => {
  it("marca, cambia y quita copias", async () => {
    await reimport();
    const [printing] = (await findCard("swsh7", "125")).variants[0].printings;
    await setQuantity(db, printing.id, 1);
    expect((await overall()).owned).toBe(1);
    await setQuantity(db, printing.id, 3);
    expect((await findCard("swsh7", "125")).variants[0].printings[0].quantity).toBe(3);
    await setQuantity(db, printing.id, 0);
    expect(await db.$count(s.collectionEntries)).toBe(0);
    expect((await overall()).owned).toBe(0);
  });

  it("rechaza cantidades inválidas y conserva la anterior", async () => {
    await reimport();
    const [printing] = (await findCard("swsh7", "125")).variants[0].printings;
    await setQuantity(db, printing.id, 2);
    for (const quantity of [-1, 1.5, Number.NaN, 10_000]) {
      await expect(setQuantity(db, printing.id, quantity)).rejects.toThrow(/número entero/);
    }
    expect((await findCard("swsh7", "125")).variants[0].printings[0].quantity).toBe(2);
    await expect(setQuantity(db, 999_999, 1)).rejects.toThrow(/ya no existe/);
  });
});

describe("exclusiones", () => {
  it("excluir y volver a incluir una carta o una variante conserva las copias", async () => {
    await reimport();
    const card = await findCard("swsh7", "125");
    const [normal, reverse] = card.variants;
    await setQuantity(db, normal.printings[0].id, 2);
    const before = await overall();

    await setVariantExcluded(db, normal.id, true);
    expect(await overall()).toEqual({ owned: 0, total: before.total - 1 });
    expect(await listExcluded(db)).toMatchObject([
      { kind: "variant", id: normal.id, title: "Normal", copies: 2, byUser: true },
    ]);
    await setVariantExcluded(db, normal.id, false);
    expect(await overall()).toEqual(before);

    await setCardExcluded(db, card.id, true);
    expect(await overall()).toEqual({ owned: 0, total: before.total - 2 });
    expect(await listExcluded(db)).toMatchObject([{ kind: "card", id: card.id, copies: 2 }]);
    await setCardExcluded(db, card.id, false);
    expect(await overall()).toEqual(before);
    expect(reverse.excluded).toBe(false);
  });
});

describe("edición manual", () => {
  it("agrega una variante, que aparece como faltante", async () => {
    await reimport();
    const card = await findCard("swsh7", "125");
    const before = await overall();
    await addVariant(db, card.id, input({ stickers: ["Walmart"], languages: ["en", "es"] }));
    expect(await titles(card.id)).toEqual(["Normal", "Reverse", "Normal, sticker Walmart"]);
    expect(await overall()).toEqual({ owned: 0, total: before.total + 1 });
  });

  it("rechaza una variante repetida e indica cuál es", async () => {
    await reimport();
    const card = await findCard("swsh7", "125");
    await expect(addVariant(db, card.id, input())).rejects.toThrow(/ya tiene la variante "Normal"/);
    await setVariantExcluded(db, card.variants[0].id, true);
    await expect(addVariant(db, card.id, input())).rejects.toThrow(/"Normal" y está excluida/);
  });

  it("agrega un error de impresión sin contarlo", async () => {
    await reimport();
    const before = await overall();
    await addVariant(db, (await findCard("swsh7", "125")).id, input({ detail: "d", misprint: true }));
    expect(await overall()).toEqual(before);
  });

  it("rechaza un idioma de otra región", async () => {
    await reimport();
    const { id } = await findCard("swsh7", "125");
    await expect(
      addVariant(db, id, input({ type: "holo", languages: ["ja"] })),
    ).rejects.toThrow(/Japonés no corresponde/);
  });

  it("agrega una carta en una expansión existente o nueva y rechaza repetirla", async () => {
    await reimport();
    const [set] = await db.select().from(s.sets);
    const card = { set: { id: set.id }, number: "999/100", name: "Eevee", variant: input() };
    const languages = set.region === "international" ? ["en"] : ["ja"];
    const id = await addCard(db, { ...card, variant: input({ languages }) });
    expect(await reload(id)).toMatchObject({ number: "999", name: "Eevee", origin: "manual" });
    await expect(addCard(db, { ...card, number: "0999" })).rejects.toThrow(/999 de .* ya existe/);

    const [series] = await db.select().from(s.series);
    const created = { name: "Promos 2026", releaseDate: null, seriesId: series.id };
    const other = await addCard(db, { ...card, set: created, variant: input({ languages }) });
    expect((await reload(other)).setName).toBe("Promos 2026");
    await expect(addCard(db, { ...card, set: created })).rejects.toThrow(/"Promos 2026" ya existe/);
  });

  it("elimina lo agregado a mano solo si no tiene copias", async () => {
    await reimport();
    const card = await findCard("swsh7", "125");
    const id = await addVariant(db, card.id, input({ type: "holo" }));
    const printing = (await reload(card.id)).variants.find((v) => v.id === id)!.printings[0];
    await setQuantity(db, printing.id, 1);
    await expect(deleteVariant(db, id)).rejects.toThrow(/Exclúyela/);
    await setQuantity(db, printing.id, 0);
    expect(await deleteVariant(db, id)).toEqual({ cardDeleted: false });
    expect(await titles(card.id)).toEqual(["Normal", "Reverse"]);
    await expect(deleteVariant(db, card.variants[0].id)).rejects.toThrow(/viene de una importación/);
  });

  it("al eliminar la última variante de una carta manual, elimina la carta", async () => {
    await reimport();
    const { setId } = await findCard("swsh7", "125");
    const id = await addCard(db, { set: { id: setId }, number: "900", name: "Eevee", variant: input() });
    expect(await deleteVariant(db, (await reload(id)).variants[0].id)).toEqual({ cardDeleted: true });
    expect(await loadCard(db, id)).toBeNull();
  });
});

describe("las correcciones sobreviven a una importación", () => {
  it("atributos de una variante, con sus copias", async () => {
    await reimport();
    const card = await findCard("swsh7", "125");
    const normal = card.variants[0];
    const languages = normal.printings.map((p) => p.language);
    await setQuantity(db, normal.printings[0].id, 2);
    const before = await overall();

    const id = await updateVariant(db, normal.id, input({ type: "holo", languages }));
    await reimport();
    expect((await titles(card.id)).sort()).toEqual(["Holo", "Reverse"]);
    expect(await overall()).toEqual(before);
    expect((await reload(card.id)).variants.find((v) => v.id === id)!.printings[0].quantity).toBe(2);

    // También se puede volver atrás.
    await updateVariant(db, id, input({ languages }));
    await reimport();
    expect((await titles(card.id)).sort()).toEqual(["Normal", "Reverse"]);
    expect(await overall()).toEqual(before);
  });

  it("idiomas quitados y agregados", async () => {
    await reimport();
    const card = await findCard("swsh7", "125");
    const [normal] = card.variants;
    const without = normal.printings.map((p) => p.language).filter((l) => l !== "es");
    await updateVariant(db, normal.id, input({ languages: [...without, "pl"] }));
    await reimport();
    const languages = (await reload(card.id)).variants[0].printings.map((p) => p.language);
    expect(languages).toContain("pl");
    expect(languages).not.toContain("es");

    const spanish = card.variants[1].printings.find((p) => p.language === "es")!;
    await setQuantity(db, spanish.id, 1);
    await expect(
      updateVariant(db, card.variants[1].id, input({ type: "reverse", languages: ["en"] })),
    ).rejects.toThrow(/copias en español/);
  });

  it("número y nombres de una carta", async () => {
    await reimport();
    const card = await findCard("swsh7", "125");
    const before = await overall();
    await updateCard(db, card.id, { number: "126", names: { en: "Eevee corregido" } });
    await reimport();
    expect(await reload(card.id)).toMatchObject({ number: "126", name: "Eevee corregido" });
    expect(await overall()).toEqual(before);

    await updateCard(db, card.id, { number: "125", names: {} });
    await reimport();
    expect(await overall()).toEqual(before);
    expect((await findCard("swsh7", "125")).id).toBe(card.id);
  });

  it("rechaza un número ocupado por otra carta", async () => {
    await reimport();
    const card = await findCard("me06", "78");
    await expect(updateCard(db, card.id, { number: "114", names: {} })).rejects.toThrow(/114 .* ya existe/);
  });

  it("no confunde una corrección con un cambio real de la fuente", async () => {
    await reimport();
    const card = await findCard("swsh7", "125");
    await updateVariant(
      db,
      card.variants[0].id,
      input({ foil: "cosmos", languages: card.variants[0].printings.map((p) => p.language) }),
    );
    await importFromTcgdex(
      db,
      fakeTcgdex((r) => {
        for (const [path, value] of Object.entries(r)) {
          if (!path.endsWith("/cards/swsh7-125")) continue;
          (value as TcgdexCard).variants_detailed.push({ variantId: "nueva", type: "holo", size: "standard" });
        }
      }),
    );
    expect((await titles(card.id)).sort()).toEqual(["Holo", "Normal, patrón Cosmos", "Reverse"]);
  });
});

describe("ilustrador", () => {
  const withIllustrator = (name: string) =>
    fakeTcgdex((r) => {
      const card = r["fr/cards/swsh7-125"] as TcgdexCard;
      r["fr/cards/swsh7-125"] = { ...card, illustrator: name };
    });
  const illustrator = async () => (await reload((await findCard("swsh7", "125")).id)).illustrator;

  it("lo toma de TCGdex, de cualquier idioma, y lo actualiza al reimportar", async () => {
    await importFromTcgdex(db, withIllustrator("Kagemaru Himeno"));
    expect(await illustrator()).toBe("Kagemaru Himeno");
    await importFromTcgdex(db, withIllustrator("Otra persona"));
    expect(await illustrator()).toBe("Otra persona");
  });

  it("una corrección manual sobrevive a la importación; vacía lo quita", async () => {
    await importFromTcgdex(db, withIllustrator("Kagemaru Himeno"));
    const card = await findCard("swsh7", "125");
    await updateCard(db, card.id, { number: "125", illustrator: " Aya Kusube ", names: {} });
    await importFromTcgdex(db, withIllustrator("Kagemaru Himeno"));
    expect(await illustrator()).toBe("Aya Kusube");
    await updateCard(db, card.id, { number: "125", illustrator: "", names: {} });
    expect(await illustrator()).toBeNull();
  });

  it("se puede buscar por él", async () => {
    await importFromTcgdex(db, withIllustrator("Kagemaru Himeno"));
    const catalog = await loadCatalog(db);
    const found = catalog.filter((v) => v.searchText.split(" ").includes("himeno"));
    expect(found.map((v) => `${v.set.key} ${v.number}`)).toContain("international.swsh7 125");
  });
});
