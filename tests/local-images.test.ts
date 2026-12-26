import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { imageCandidates } from "@/images/candidates";
import { listLocalImages, localImageUrl } from "@/images/local";

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "poke-"));
  for (const file of ["china.CS2.5C_40.zh-cn.png", "japan.S6a_58.ja.JPG", "estado.csv"]) {
    await writeFile(path.join(dir, file), "");
  }
});
afterAll(() => rm(dir, { recursive: true }));

it("asocia cada archivo con su región, expansión, número e idioma", async () => {
  const images = await listLocalImages(dir);
  expect(images.size).toBe(2);
  const chinese = { region: "china", setCode: "CS2.5C", number: "40", language: "zh-cn" } as const;
  expect(localImageUrl(images, chinese)).toBe("/imagenes/china.CS2.5C_40.zh-cn.png");
  const japanese = { region: "japan", setCode: "S6a", number: "58", language: "ja" } as const;
  expect(localImageUrl(images, japanese)).toBe("/imagenes/japan.S6a_58.ja.JPG");
  expect(localImageUrl(images, { ...japanese, language: "ko" })).toBeNull();
});

it("funciona sin la carpeta", async () => {
  expect((await listLocalImages(path.join(dir, "no-existe"))).size).toBe(0);
});

it("propone la imagen del idioma pedido y después la de otro", () => {
  const editions = [
    { language: "it", imageUrl: "it" },
    { language: "de", imageUrl: null },
    { language: "en", imageUrl: "en" },
    { language: "fr", imageUrl: "fr" },
  ];
  const languages = (code: string) => imageCandidates(editions, code).map((i) => i.language);
  expect(languages("it")).toEqual(["it", "en"]);
  expect(languages("de")).toEqual(["en", "fr"]);
});
