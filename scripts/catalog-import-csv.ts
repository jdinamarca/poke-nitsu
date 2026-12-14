import { readFileSync } from "node:fs";
import { parseCatalogCsv } from "../src/catalog/csv";
import { writeCatalog } from "../src/catalog/write";
import { run } from "./run";

run(async (db) => {
  const path = process.argv[2];
  if (!path) throw new Error("Uso: pnpm catalog:import-csv <archivo.csv>");
  const cards = parseCatalogCsv(readFileSync(path, "utf8"));
  const result = await writeCatalog(db, cards, "csv");
  console.log(`Cartas en el CSV: ${cards.length}`);
  console.log(`Nuevas: ${result.cards} cartas, ${result.variants} variantes`);
  console.log("Impresiones nuevas por idioma:");
  console.table(result.printings);
});
