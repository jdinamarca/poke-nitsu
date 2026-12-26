import { readFileSync } from "node:fs";
import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { CSV_COLUMNS, CsvError, parseCatalogCsv } from "@/catalog/csv";
import { diffSources } from "@/catalog/diff";
import type { TcgdexCard } from "@/catalog/tcgdex/client";
import { importFromTcgdex } from "@/catalog/tcgdex/import";
import { variantLabel } from "@/catalog/variant";
import { writeCatalog } from "@/catalog/write";
import * as s from "@/db/schema";
import { setupTestDb } from "./db";
import { fakeTcgdex } from "./fake-tcgdex";

const db = setupTestDb();

type Row = Partial<Record<(typeof CSV_COLUMNS)[number], string>>;
const skies: Row = {
  region: "international",
  series_code: "swsh",
  series_name: "Sword & Shield",
  set_code: "swsh7",
  set_name: "Evolving Skies",
  release_date: "2021-08-27",
  number: "125",
  languages: "en",
  type: "normal",
};
const csv = (...rows: Row[]) =>
  [CSV_COLUMNS.join(), ...rows.map((row) => CSV_COLUMNS.map((c) => row[c] ?? "").join())].join("\n");
const importCsv = async (...rows: Row[]) => writeCatalog(db, parseCatalogCsv(csv(...rows)), "csv");
const problems = (text: string) => {
  try {
    parseCatalogCsv(text);
  } catch (error) {
    if (error instanceof CsvError) return error.problems;
    throw error;
  }
  return [];
};

/** Todo el catálogo sin IDs, para comparar resultados entre órdenes de importación. */
async function catalog() {
  const rows = await db
    .select({
      region: s.sets.region,
      series: s.series.names,
      set: s.sets.names,
      setCode: s.sets.code,
      date: s.sets.releaseDate,
      number: s.cards.number,
      language: s.cardEditions.language,
      name: s.cardEditions.name,
      image: s.cardEditions.imageUrl,
      key: s.variants.key,
      misprint: s.variants.misprint,
      excluded: s.variants.excluded,
    })
    .from(s.printings)
    .innerJoin(s.cardEditions, eq(s.cardEditions.id, s.printings.editionId))
    .innerJoin(s.variants, eq(s.variants.id, s.printings.variantId))
    .innerJoin(s.cards, eq(s.cards.id, s.printings.cardId))
    .innerJoin(s.sets, eq(s.sets.id, s.cards.setId))
    .innerJoin(s.series, eq(s.series.id, s.sets.seriesId));
  const id = (r: (typeof rows)[number]) => [r.region, r.setCode, r.number, r.language, r.key].join();
  return rows.sort((a, b) => (id(a) < id(b) ? -1 : 1));
}
const ofCard = async (setCode: string, number: string) =>
  (await catalog()).filter((r) => r.setCode === setCode && r.number === number);

describe("validación del CSV", () => {
  it("acepta la plantilla del repositorio", () => {
    const cards = parseCatalogCsv(readFileSync("data/catalog-template.csv", "utf8"));
    expect(cards.map((c) => [c.number, c.variants.map((v) => v.counts)])).toEqual([
      ["1", [true, true]],
      ["2", [false, true, false]],
      ["3", [true]],
    ]);
  });

  it("informa cada fila inválida con su número y su problema", () => {
    const found = problems(
      csv(skies, { ...skies, type: "lenticular" }, { ...skies, number: "", release_date: "27/08/2021" }),
    );
    expect(found.map((p) => [p.line, p.message.split(":")[0]])).toEqual([
      [3, "type"],
      [4, "release_date"],
      [4, "number"],
    ]);
  });

  it.each([
    ["idioma de otra región", csv({ ...skies, languages: "en|ja" }), /"ja" no es un idioma/],
    ["variante repetida", csv(skies, { ...skies, number: "0125/203" }), /repite la variante de la fila 2/],
    [
      "expansión contradictoria",
      csv(skies, { ...skies, number: "1", set_name: "Otro" }),
      /no coincide con la fila 2/,
    ],
    ["columnas faltantes", "region,type\nchina,holo", /faltan las columnas/],
    ["comillas sin cerrar", `${CSV_COLUMNS.join()}\n"abc`, /Quote Not Closed/],
  ])("rechaza: %s", (_, text, message) => {
    expect(problems(text)).toEqual([expect.objectContaining({ message: expect.stringMatching(message) })]);
  });
});

describe("importación del CSV", () => {
  it("agrega una variante a una carta existente, solo en los idiomas indicados", async () => {
    await importFromTcgdex(db, fakeTcgdex());
    const cards = await db.$count(s.cards);
    const result = await importCsv({ ...skies, type: "reverse", foil: "pokeball" });
    expect(result).toEqual({ cards: 0, variants: 1, printings: { en: 1 } });
    expect(await db.$count(s.cards)).toBe(cards);
  });

  it("no duplica una variante que ya existe", async () => {
    await importFromTcgdex(db, fakeTcgdex());
    expect(await importCsv(skies)).toEqual({ cards: 0, variants: 0, printings: {} });
  });

  it("crea la carta, la expansión y la serie que falten", async () => {
    await importCsv({ ...skies, region: "china", series_code: "gem", set_code: "gem2", languages: "zh-cn" });
    expect(await ofCard("gem2", "125")).toMatchObject([{ region: "china", language: "zh-cn" }]);
  });

  it("reemplaza la variante genérica por los códigos e-Reader", async () => {
    await importFromTcgdex(db, fakeTcgdex());
    await importCsv(
      { ...skies, counts: "no" },
      ...["A", "B", "C"].map((ereader_code) => ({ ...skies, ereader_code })),
    );
    const counted = (await ofCard("swsh7", "125")).filter((r) => r.language === "en" && !r.excluded);
    expect(counted.map((r) => r.key)).toEqual([
      "normal|standard|||||A|",
      "normal|standard|||||B|",
      "normal|standard|||||C|",
      "reverse|standard||||||",
    ]);
  });

  it("da el mismo resultado en cualquier orden y manda sobre TCGdex", async () => {
    const corrected = { ...skies, set_name: "Cielos corregidos" };
    const rows: Row[] = [
      { ...corrected, card_name: "Eevee corregido", counts: "no" },
      { ...corrected, type: "holo", languages: "en|es" },
    ];
    await importFromTcgdex(db, fakeTcgdex());
    await importCsv(...rows);
    const tcgdexFirst = await catalog();
    await db.delete(s.printings);
    await db.delete(s.variants);
    await db.delete(s.cardEditions);
    await db.delete(s.cards);
    await db.delete(s.sets);
    await db.delete(s.series);
    await importCsv(...rows);
    await importFromTcgdex(db, fakeTcgdex());
    expect(await catalog()).toEqual(tcgdexFirst);

    const english = tcgdexFirst.find((r) => r.setCode === "swsh7" && r.language === "en")!;
    expect(english).toMatchObject({ name: "Eevee corregido", set: { en: "Cielos corregidos" } });
    // El CSV no trae imágenes ni nombres traducidos: se conservan los de TCGdex.
    expect(english.image).toMatch(/^https:/);
    expect(english.set.fr).toBeTruthy();
  });

  it("conserva las correcciones manuales al repetir ambas importaciones", async () => {
    await importFromTcgdex(db, fakeTcgdex());
    const edition = and(eq(s.cardEditions.language, "en"), eq(s.cardEditions.name, "Eevee & Snorlax GX"));
    await db.update(s.cardEditions).set({ name: "Mi nombre", origin: "manual" }).where(edition);
    await importCsv({
      ...skies, series_code: "sm", series_name: "Sun & Moon", set_code: "sm9", set_name: "Team Up",
      release_date: "2019-02-01", number: "120", card_name: "Otro nombre", type: "holo",
    });
    await importFromTcgdex(db, fakeTcgdex());
    const names = (await ofCard("sm9", "120")).filter((r) => r.language === "en").map((r) => r.name);
    expect(new Set(names)).toEqual(new Set(["Mi nombre"]));
  });
});

describe("errores de impresión", () => {
  const misprint: Row = { ...skies, detail: "d-misprint", misprint: "yes" };
  const excluded = async () =>
    (await db.select().from(s.variants).where(eq(s.variants.misprint, true))).map((v) => v.excluded);

  it("se agregan sin contar", async () => {
    await importCsv(misprint);
    expect(await excluded()).toEqual([true]);
  });

  it("siguen contando si el usuario los incluyó antes de reimportar", async () => {
    await importCsv(misprint);
    await db.update(s.variants).set({ excluded: false, excludedBy: "manual" });
    await importCsv(misprint);
    expect(await excluded()).toEqual([false]);
  });
});

describe("conciliación", () => {
  it("informa el acabado contradictorio y deja de hacerlo al resolverlo", async () => {
    await importFromTcgdex(
      db,
      fakeTcgdex((r) => {
        for (const [path, value] of Object.entries(r)) {
          if (!path.endsWith("/cards/swsh7-125")) continue;
          const card = value as TcgdexCard;
          card.variants_detailed = card.variants_detailed.slice(0, 1);
        }
      }),
    );
    await importCsv({ ...skies, type: "holo" });
    const [variant] = await db.select().from(s.variants).where(eq(s.variants.type, "holo")).limit(1);
    expect(variantLabel(variant)).toBe("holo");
    expect((await diffSources(db)).pending).toEqual([
      {
        card: "international/swsh7 125 (Evolving Skies)",
        onlyTcgdex: ["normal"],
        onlyCsv: ["holo"],
        both: [],
      },
    ]);

    await importCsv({ ...skies, type: "holo" }, { ...skies, counts: "no" });
    expect((await diffSources(db)).pending).toEqual([]);
  });
});

describe("ilustrador en el CSV", () => {
  it("es opcional, se lee por carta y manda sobre TCGdex", async () => {
    const [card] = parseCatalogCsv(csv({ ...skies, illustrator: "Kagemaru Himeno" }, { ...skies, type: "reverse" }));
    expect(card.illustrator).toBe("Kagemaru Himeno");
    await writeCatalog(db, [card], "csv");
    await writeCatalog(db, [{ ...card, illustrator: "Otra persona" }], "tcgdex");
    await writeCatalog(db, [{ ...card, illustrator: null }], "csv");
    const [row] = await db.select().from(s.cards);
    expect(row).toMatchObject({ illustrator: "Kagemaru Himeno", illustratorBy: "csv" });
  });

  it("rechaza dos ilustradores distintos para la misma carta", () => {
    expect(
      problems(csv({ ...skies, illustrator: "A" }, { ...skies, type: "reverse", illustrator: "B" })),
    ).toEqual([{ line: 3, message: expect.stringMatching(/ilustrador no coincide/) }]);
  });
});
