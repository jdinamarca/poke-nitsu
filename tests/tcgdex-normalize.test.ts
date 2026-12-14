import { describe, expect, it } from "vitest";
import type { TcgdexCard } from "@/catalog/tcgdex/client";
import { discoverCardIds, fetchCatalog } from "@/catalog/tcgdex/fetch";
import { normalizeCatalog } from "@/catalog/tcgdex/normalize";
import { isNamedEevee } from "@/catalog/tcgdex/languages";
import { variantLabel } from "@/catalog/variant";
import { fakeTcgdex } from "./fake-tcgdex";

const load = async (...args: Parameters<typeof fakeTcgdex>) =>
  normalizeCatalog(await fetchCatalog(fakeTcgdex(...args)));
const languages = (card?: { editions: { language: string }[] }) =>
  card?.editions.map((e) => e.language);

describe("descubrimiento", () => {
  it("incluye cartas sin dexId y cartas sin edición en inglés", async () => {
    const ids = await discoverCardIds(fakeTcgdex());
    expect(ids.western).toContain("me06-078");
    expect(ids.western).toContain("2018sm-fr-37");
    expect(ids.asian).toContain("SV-P-031");
    expect(ids.western).not.toContain("SV-P-031");
  });
});

describe("normalización", () => {
  it("descarta las cartas digitales de Pocket", async () => {
    const cards = await load();
    expect(cards.map((c) => c.series.code)).not.toContain("tcgp");
    expect(cards.find((c) => c.set.code === "A1")).toBeUndefined();
  });

  it("descarta las cartas de Entrenador", async () => {
    const cards = await load((r) => {
      const card = r["en/cards/me06-078"] as TcgdexCard;
      for (const path of Object.keys(r)) {
        if (path.endsWith("/cards/me06-078")) r[path] = { ...card, name: "Eevee Bag", category: "Trainer" };
      }
    });
    expect(cards.filter((c) => c.set.code === "me06").map((c) => c.number)).toEqual(["114"]);
  });

  it("distingue a Eevee de sus evoluciones en chino", () => {
    const named = (names: string[]) => names.filter((name) => isNamedEevee("zh-tw", name));
    expect(named(["伊布", "伊布ex", "光輝伊布", "伊布VMAX"])).toHaveLength(4);
    expect(
      named(["太陽伊布", "月亮伊布ex", "葉伊布V", "冰伊布", "火伊布", "水伊布", "雷伊布", "仙子伊布"]),
    ).toEqual([]);
    expect(isNamedEevee("zh-cn", "叶伊布GX")).toBe(false);
    expect(isNamedEevee("zh-cn", "太阳伊布GX")).toBe(false);
  });

  it("descarta una evolución encontrada por nombre", async () => {
    const cards = await load((r) => {
      for (const path of Object.keys(r)) {
        if (!path.endsWith("/cards/SV-P-031")) continue;
        r[path] = { ...(r[path] as TcgdexCard), name: "太陽伊布", dexId: undefined };
      }
    });
    expect(cards.find((c) => c.set.code === "SV-P")).toBeUndefined();
  });

  it("descarta solo la edición que es otro Pokémon con el mismo ID", async () => {
    const card = (
      await load((r) => {
        const path = "zh-tw/cards/SV-P-031";
        r[path] = { ...(r[path] as TcgdexCard), name: "巨鍛匠", dexId: [133] };
      })
    ).find((c) => c.set.code === "SV-P");
    expect(languages(card)).toEqual(["ja"]);
  });

  it("conserva Eevee & Snorlax GX", async () => {
    const card = (await load()).find((c) => c.set.code === "sm9");
    expect(card?.editions[0].name).toBe("Eevee & Snorlax GX");
  });

  it("no crea variantes distintas por la traducción de sus atributos", async () => {
    const card = (await load()).find((c) => c.set.code === "sv03.5")!;
    expect(card.variants.map((v) => variantLabel(v.attributes)).sort()).toEqual([
      "normal",
      "normal, sello pokemon-together",
      "normal, sello snowflake",
      "reverse",
    ]);
    for (const variant of card.variants) expect(variant.languages).toEqual(languages(card));
    expect(languages(card)).toEqual(expect.arrayContaining(["en", "es", "fr", "de", "it", "pt"]));
  });

  it("separa el chino simplificado en su propia región", async () => {
    const cards = (await load()).filter((c) => c.set.code === "SV8a");
    expect(cards.map((c) => c.region).sort()).toEqual(["china", "japan"]);
    expect(languages(cards.find((c) => c.region === "china"))).toEqual(["zh-cn"]);
    expect(languages(cards.find((c) => c.region === "japan"))).toEqual(["ja", "zh-tw", "th", "id"]);
  });

  it("usa la expansión de otro idioma cuando falta la del propio", async () => {
    const card = (await load((r) => delete r["de/sets/swsh7"])).find((c) => c.set.code === "swsh7")!;
    expect(languages(card)).toContain("de");
    expect(card.set.names).toMatchObject({ en: "Evolving Skies", de: "Drachenwandel" });
  });

  it("falla si la expansión no existe en ningún idioma", async () => {
    await expect(
      load((r) => {
        for (const path of Object.keys(r)) if (path.endsWith("/sets/swsh7")) delete r[path];
      }),
    ).rejects.toThrow(/swsh7 en ningún idioma/);
  });

  it("falla si dos variantes producen la misma clave", async () => {
    await expect(
      load((r) => {
        const card = r["en/cards/swsh7-125"] as TcgdexCard;
        card.variants_detailed.push({ ...card.variants_detailed[0], variantId: "otro" });
      }),
    ).rejects.toThrow(/swsh7-125 tiene dos variantes con la misma clave/);
  });

  it("falla ante un tipo de variante desconocido", async () => {
    await expect(
      load((r) => {
        (r["en/cards/swsh7-125"] as TcgdexCard).variants_detailed[0].type = "lenticular";
      }),
    ).rejects.toThrow(/"lenticular"/);
  });
});
