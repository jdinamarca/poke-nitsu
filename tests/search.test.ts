import { describe, expect, it } from "vitest";
import { matchesQuery, normalize, numberForms, parseQuery, searchText } from "@/master-set/search";

const text = searchText([
  "McDonald's Collection 2024",
  "2024sv",
  ...numberForms("013"),
  "2024",
  "Internacional",
  "Español",
  "es",
  "Normal",
]);
const find = (query: string) => matchesQuery(text, parseQuery(query));

describe("buscador", () => {
  it("ignora tildes, mayúsculas, apóstrofos y signos", () => {
    expect(normalize("  Japón — McDonald’s  ")).toBe("japon mcdonalds");
    expect(find("MCDONALDS espanol")).toBe(true);
  });

  it("exige todas las palabras, en cualquier orden", () => {
    expect(find("2024 mcdonalds es")).toBe(true);
    expect(find("mcdonalds japon")).toBe(false);
  });

  it("las palabras valen como comienzo y los números deben ser enteros", () => {
    expect(find("mcd col")).toBe(true);
    expect(find("donalds")).toBe(false);
    expect(find("13")).toBe(true);
    expect(find("013")).toBe(true);
    expect(find("1")).toBe(false);
    expect(find("202")).toBe(false);
  });

  it("los códigos con letras y números valen como comienzo", () => {
    expect(find("2024sv")).toBe(true);
    expect(find("2024s")).toBe(true);
  });

  it("sin texto muestra todo", () => {
    expect(matchesQuery(text, parseQuery("  "))).toBe(true);
  });

  it("separa los dígitos de números con letras", () => {
    expect(numberForms("SWSH230")).toContain("230");
  });
});
