import { createTcgdexClient } from "../src/catalog/tcgdex/client";
import { importFromTcgdex } from "../src/catalog/tcgdex/import";
import { run } from "./run";

run(async (db) => {
  console.log("Descargando las cartas de Eevee desde TCGdex…");
  const result = await importFromTcgdex(db, createTcgdexClient());
  console.log(`Cartas en la fuente: ${result.found}`);
  console.log(`Nuevas: ${result.cards} cartas, ${result.variants} variantes`);
  console.log("Impresiones nuevas por idioma:");
  console.table(result.printings);
  if (result.missing.length) {
    console.log("Ya no están en TCGdex (se conservan):");
    for (const variant of result.missing) console.log(`  ${variant}`);
  }
});
