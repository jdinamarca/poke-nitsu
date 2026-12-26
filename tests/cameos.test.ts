import { describe, expect, it } from "vitest";
import { parseCatalogCsv, CSV_COLUMNS } from "@/catalog/csv";
import type { TcgdexCard, TcgdexSet } from "@/catalog/tcgdex/client";
import { importFromTcgdex } from "@/catalog/tcgdex/import";
import { writeCatalog } from "@/catalog/write";
import { addCard } from "@/collection/manual";
import * as s from "@/db/schema";
import { type CameoMode, filtersToQuery, NO_FILTERS, parseFilters, filterOptions } from "@/master-set/filters";
import { loadCatalog } from "@/master-set/load";
import { selectMasterSet } from "@/master-set/select";
import { setupTestDb } from "./db";
import { fakeTcgdex } from "./fake-tcgdex";

const db = setupTestDb();

/** TCGdex con Munna de Unified Minds (cameo curado) y otra carta ajena del mismo set. */
const withMunna = () =>
  fakeTcgdex((r) => {
    const base = r["en/cards/swsh7-125"] as TcgdexCard;
    const set = { id: "sm11", name: "Unified Minds" };
    r["en/sets/sm11"] = {
      ...(r["en/sets/swsh7"] as TcgdexSet),
      id: "sm11",
      name: "Unified Minds",
      releaseDate: "2019-08-02",
      serie: { id: "sm", name: "Sun & Moon" },
    };
    r["en/cards/sm11-88"] = { ...base, id: "sm11-88", localId: "88", name: "Munna", dexId: [517], set };
    r["en/cards/sm11-89"] = { ...base, id: "sm11-89", localId: "89", name: "Musharna", dexId: [518], set };
  });
const cardsOf = async () =>
  (await loadCatalog(db)).map((v) => `${v.set.key} ${v.number}${v.cameo ? " cameo" : ""}`);
const view = async (cameos: CameoMode | null) =>
  selectMasterSet(await loadCatalog(db), { masterSet: "distinct", cameos, ...NO_FILTERS });

describe("cameos", () => {
  it("importa los cameos curados, marcados, y deja fuera lo ajeno", async () => {
    await importFromTcgdex(db, withMunna());
    const cards = await cardsOf();
    expect(cards).toContain("international.sm11 88 cameo");
    expect(cards.some((c) => c.startsWith("international.sm11 89"))).toBe(false);
    // Dos variantes (normal y reverse) de la misma carta.
    expect(new Set(cards.filter((c) => c.endsWith("cameo")))).toEqual(new Set(["international.sm11 88 cameo"]));
  });

  it("la marca no se pierde con otra importación que no la indica", async () => {
    await importFromTcgdex(db, withMunna());
    const [munna] = (await loadCatalog(db)).filter((v) => v.cameo);
    const csv = [CSV_COLUMNS.filter((c) => c !== "cameo").join(), `international,sm,Sun & Moon,sm11,Unified Minds,2019-08-02,88,,en,normal,,,,,,,,,,`].join("\n");
    await writeCatalog(db, parseCatalogCsv(csv), "csv");
    await importFromTcgdex(db, withMunna());
    expect((await loadCatalog(db)).find((v) => v.id === munna.id)?.cameo).toBe(true);
  });

  it("se marca desde el CSV y al agregar una carta a mano", async () => {
    const row = `international,swsh,Sword & Shield,swsh7,Evolving Skies,2021-08-27,212,Sylveon VMAX,en,holo,,,,,,,,,,,yes`;
    await writeCatalog(db, parseCatalogCsv([CSV_COLUMNS.join(), row].join("\n")), "csv");
    const [set] = await db.select().from(s.sets);
    await addCard(db, {
      set: { id: set.id },
      number: "209",
      name: "Glaceon VMAX",
      cameo: true,
      variant: {
        type: "holo", size: "standard", subtype: "", foil: "", stamps: [], stickers: [],
        ereaderCode: "", detail: "", misprint: false, languages: ["en"],
      },
    });
    expect(await cardsOf()).toEqual(["international.swsh7 209 cameo", "international.swsh7 212 cameo"]);
  });

  it("por defecto no cuentan; con o solo cameos, sí", async () => {
    await importFromTcgdex(db, withMunna());
    const without = await view(null);
    const withCameos = await view("with");
    const only = await view("only");
    expect(without.items.some((i) => i.variant.cameo)).toBe(false);
    expect(withCameos.overall.total).toBe(without.overall.total + only.overall.total);
    expect(only.items.every((i) => i.variant.cameo)).toBe(true);
    expect(only.overall.total).toBe(2);
  });

  it("la búsqueda encuentra los cameos por la palabra cameo", async () => {
    await importFromTcgdex(db, withMunna());
    const found = (await loadCatalog(db)).filter((v) => v.searchText.split(" ").includes("cameo"));
    expect(new Set(found.map((v) => v.number))).toEqual(new Set(["88"]));
  });

  it("el modo viaja en la dirección", () => {
    const options = filterOptions([]);
    expect(filtersToQuery({ ...parseFilters({}, options), cameos: "only" })).toBe("?cameos=solo");
    expect(parseFilters({ cameos: "con" }, options).cameos).toBe("with");
    expect(parseFilters({ cameos: "otra" }, options).cameos).toBeNull();
  });
});
