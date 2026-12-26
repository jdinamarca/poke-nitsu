import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { parseCatalogCsv, CSV_COLUMNS } from "@/catalog/csv";
import { writeCatalog } from "@/catalog/write";
import * as s from "@/db/schema";
import {
  availableOptions,
  changeFilters,
  type Filters,
  filterOptions,
  filtersToQuery,
  NO_FILTERS,
  parseFilters,
} from "@/master-set/filters";
import { loadCatalog } from "@/master-set/load";
import { percentage, selectMasterSet } from "@/master-set/select";
import { setupTestDb } from "./db";

const db = setupTestDb();
type Row = Partial<Record<(typeof CSV_COLUMNS)[number], string>>;

const skies: Row = {
  region: "international", series_code: "swsh", series_name: "Sword & Shield",
  set_code: "swsh7", set_name: "Evolving Skies", release_date: "2021-08-27", number: "125",
};
const jungle: Row = {
  region: "international", series_code: "base", series_name: "Base",
  set_code: "base2", set_name: "Jungle", release_date: "1999-06-16", number: "51",
};
const japanese: Row = {
  region: "japan", series_code: "S", series_name: "Sword & Shield", set_code: "S6a",
  set_name: "Eevee Heroes", release_date: "2021-05-28", number: "58", languages: "zh-tw|ja", type: "normal",
};
const chinese: Row = {
  region: "china", series_code: "S", series_name: "Sword & Shield", set_code: "CS4aC",
  set_name: "Friend", release_date: "2024-03-01", number: "111", languages: "zh-cn", type: "normal",
};

const seed = (...rows: Row[]) =>
  writeCatalog(
    db,
    parseCatalogCsv(
      [CSV_COLUMNS.join(), ...rows.map((r) => CSV_COLUMNS.map((c) => r[c] ?? "").join())].join("\n"),
    ),
    "csv",
  );
/** Expansiones 1999–2024: 4 variantes occidentales, 1 japonesa y 1 china. */
const seedAll = () =>
  seed(
    { ...skies, type: "normal", languages: "fr|es|en" },
    { ...skies, type: "reverse", languages: "fr|es|en" },
    { ...jungle, type: "normal", languages: "en|fr" },
    { ...jungle, type: "normal", stamps: "1st-edition", languages: "fr" },
    japanese,
    chinese,
  );

async function own(setCode: string, language: string, type = "normal", quantity = 1) {
  const catalog = await loadCatalog(db);
  const printing = catalog
    .find((v) => v.set.key.endsWith(`.${setCode}`) && v.title.toLowerCase() === type)!
    .printings.find((p) => p.language === language)!;
  await db.insert(s.collectionEntries).values({ printingId: printing.id, quantity });
}
const view = async (filters: Partial<Filters> = {}) =>
  selectMasterSet(await loadCatalog(db), { masterSet: "distinct", cameos: null, ...NO_FILTERS, ...filters });
const summary = (items: Awaited<ReturnType<typeof view>>["items"]) =>
  items.map((i) => `${i.variant.set.name} ${i.variant.title} ${i.printing.language}`);

describe("todos los idiomas", () => {
  it("cuenta cada carta, variante e idioma por separado", async () => {
    await seedAll();
    expect((await view({ masterSet: "all" })).overall).toEqual({ owned: 0, total: 12 });
  });

  it("una copia completa solo su idioma", async () => {
    await seedAll();
    await own("swsh7", "en");
    const { items } = await view({ masterSet: "all", set: "international.swsh7" });
    expect(items.filter((i) => i.owned).map((i) => i.printing.language)).toEqual(["en"]);
  });
});

describe("cartas distintas", () => {
  it("cuenta una vez cada carta y variante, y aparte cada región", async () => {
    await seedAll();
    expect((await view()).overall.total).toBe(6);
  });

  it("muestra inglés; si no existe, japonés; si no, otro idioma", async () => {
    await seedAll();
    expect(summary((await view()).items)).toEqual([
      "Jungle Normal en",
      "Jungle Normal, 1.ª edición fr",
      "Eevee Heroes Normal ja",
      "Evolving Skies Normal en",
      "Evolving Skies Reverse en",
      "Friend Normal zh-cn",
    ]);
  });

  it("se completa con una copia en cualquier idioma e indica cuál", async () => {
    await seedAll();
    await own("swsh7", "es");
    const { items, overall } = await view({ set: "international.swsh7" });
    expect(overall.owned).toBe(1);
    expect(items[0]).toMatchObject({ owned: true, ownedLanguages: ["es"], printing: { language: "en" } });
  });

  it("al filtrar por idioma muestra ese idioma y respeta las copias en otros", async () => {
    await seedAll();
    await own("swsh7", "en");
    const { items, selection } = await view({ language: "es" });
    expect(summary(items)).toEqual(["Evolving Skies Normal es", "Evolving Skies Reverse es"]);
    expect(selection).toEqual({ owned: 1, total: 2 });
  });
});

describe("filtros y progreso", () => {
  it("combina expansión y estado", async () => {
    await seedAll();
    await own("swsh7", "en");
    expect(summary((await view({ set: "international.swsh7", status: "missing" })).items)).toEqual([
      "Evolving Skies Reverse en",
    ]);
    expect(summary((await view({ status: "owned" })).items)).toEqual(["Evolving Skies Normal en"]);
  });

  it("filtra por región y serie sin confundir códigos iguales de otra región", async () => {
    await seedAll();
    expect(summary((await view({ region: "china" })).items)).toEqual(["Friend Normal zh-cn"]);
    expect(summary((await view({ series: "japan.S" })).items)).toEqual(["Eevee Heroes Normal ja"]);
  });

  it("el progreso de la selección ignora el estado y el general ignora los filtros", async () => {
    await seedAll();
    await own("swsh7", "en");
    const result = await view({ set: "international.swsh7", status: "missing" });
    expect(result.selection).toEqual({ owned: 1, total: 2 });
    expect(result.overall).toEqual({ owned: 1, total: 6 });
  });

  it("las copias repetidas cuentan una vez", async () => {
    await seedAll();
    await own("swsh7", "en", "normal", 3);
    await own("swsh7", "es");
    expect((await view()).overall.owned).toBe(1);
  });

  it("no cuenta cartas, variantes ni idiomas excluidos, pero conserva las copias", async () => {
    await seedAll();
    await own("swsh7", "en");
    await own("base2", "en");
    const catalog = await loadCatalog(db);
    const skiesVariants = catalog.filter((v) => v.set.name === "Evolving Skies");
    const jungleNormal = catalog.find((v) => v.set.name === "Jungle" && v.title === "Normal")!;

    await db.update(s.variants).set({ excluded: true }).where(eq(s.variants.id, skiesVariants[1].id));
    expect((await view()).overall).toEqual({ owned: 2, total: 5 });
    await db.update(s.cards).set({ excluded: true }).where(eq(s.cards.id, skiesVariants[0].cardId));
    expect((await view()).overall).toEqual({ owned: 1, total: 4 });
    const french = jungleNormal.printings.find((p) => p.language === "fr")!;
    await db.update(s.printings).set({ excluded: true }).where(eq(s.printings.id, french.id));
    expect((await view({ masterSet: "all" })).overall.total).toBe(5);
    expect(await db.$count(s.collectionEntries)).toBe(2);
  });

  it("soporta un catálogo vacío y no redondea hacia el 100 %", async () => {
    expect((await view()).overall).toEqual({ owned: 0, total: 0 });
    expect(percentage({ owned: 0, total: 0 })).toBe(0);
    expect(percentage({ owned: 1, total: 4 })).toBe(25);
    expect(percentage({ owned: 458, total: 459 })).toBe(99);
  });
});

describe("filtros en la dirección", () => {
  const options = async () => {
    await seedAll();
    return filterOptions(await loadCatalog(db));
  };

  it("leer lo que escribe devuelve los mismos filtros", async () => {
    const all = await options();
    const filters: Filters = {
      masterSet: "all", region: "international", series: "international.swsh",
      set: "international.swsh7", language: "es", status: "missing", cameos: "only",
    };
    const query = filtersToQuery(filters);
    expect(parseFilters(Object.fromEntries(new URLSearchParams(query)), all)).toEqual(filters);
    expect(filtersToQuery({ masterSet: "distinct", cameos: null, ...NO_FILTERS })).toBe("");
  });

  it("ignora valores desconocidos, repetidos o contradictorios", async () => {
    const all = await options();
    const empty = { masterSet: "distinct", cameos: null, ...NO_FILTERS };
    expect(
      parseFilters(
        { ms: "x", region: "luna", serie: "x", set: ["a", "b"], lang: "xx", estado: "toString" },
        all,
      ),
    ).toEqual(empty);
    expect(parseFilters({ region: "china", set: "international.swsh7", lang: "en" }, all)).toEqual({
      ...empty,
      region: "china",
    });
  });

  it("al cambiar de región o serie limpia lo que no corresponde y conserva lo demás", async () => {
    const all = await options();
    const start = parseFilters(
      { serie: "international.swsh", set: "international.swsh7", lang: "en", estado: "faltan" },
      all,
    );
    expect(changeFilters(start, { series: "international.base" }, all)).toMatchObject({
      series: "international.base", set: null, language: "en", status: "missing",
    });
    expect(changeFilters(start, { region: "japan" }, all)).toMatchObject({
      region: "japan", series: null, set: null, language: null, status: "missing",
    });
    expect(changeFilters(start, { region: "international" }, all).set).toBe("international.swsh7");
  });

  it("solo ofrece opciones de la región y la serie elegidas", async () => {
    const all = await options();
    const filters = changeFilters(parseFilters({}, all), { series: "international.base" }, all);
    expect(availableOptions(filters, all).sets.map((o) => o.name)).toEqual(["Jungle"]);
    const china = changeFilters(parseFilters({}, all), { region: "china" }, all);
    expect(availableOptions(china, all)).toMatchObject({
      series: [{ key: "china.S" }],
      sets: [{ name: "Friend" }],
      languages: [{ code: "zh-cn" }],
    });
  });
});

describe("texto de búsqueda", () => {
  it("incluye expansión, código, número, año, región, variante e idiomas", async () => {
    await seedAll();
    const { items } = await view({ set: "international.swsh7" });
    const normal = items.find((i) => i.variant.title === "Normal")!;
    for (const word of ["evolving", "skies", "swsh7", "125", "2021", "internacional", "normal", "es", "espanol", "frances"])
      expect(normal.searchText.split(" ")).toContain(word);
  });

  it("en todos los idiomas, cada impresión lleva solo su idioma", async () => {
    await seedAll();
    const { items } = await view({ masterSet: "all", set: "international.swsh7" });
    const french = items.find((i) => i.printing.language === "fr")!;
    expect(french.searchText).toContain("frances");
    expect(french.searchText).not.toContain("espanol");
  });
});

describe("repetidas", () => {
  it("en cartas distintas suma los idiomas; en todos los idiomas, cada impresión por separado", async () => {
    await seedAll();
    await own("swsh7", "en", "normal", 1);
    await own("swsh7", "es", "normal", 1);
    await own("base2", "en", "normal", 3);
    expect(summary((await view({ status: "repeated" })).items)).toEqual([
      "Jungle Normal en",
      "Evolving Skies Normal en",
    ]);
    expect(summary((await view({ masterSet: "all", status: "repeated" })).items)).toEqual([
      "Jungle Normal en",
    ]);
  });

  it("viaja en la dirección", () => {
    const all = filterOptions([]);
    const filters = { ...parseFilters({}, all), status: "repeated" as const };
    expect(filtersToQuery(filters)).toBe("?estado=repetidas");
    expect(parseFilters({ estado: "repetidas" }, all).status).toBe("repeated");
  });
});
