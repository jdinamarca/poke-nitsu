import { diffSources, type CardDiff } from "../src/catalog/diff";
import { run } from "./run";

run(async (db) => {
  const { pending, extended } = await diffSources(db);
  print(`Por decidir: ${pending.length}`, pending);
  print(`Ampliadas por el CSV: ${extended.length}`, extended);
});

function print(title: string, cards: CardDiff[]) {
  console.log(`\n${title}`);
  for (const { card, onlyTcgdex, onlyCsv, both } of cards) {
    console.log(`\n  ${card}`);
    if (both.length) console.log(`    ambas:       ${both.join(" · ")}`);
    if (onlyTcgdex.length) console.log(`    solo TCGdex: ${onlyTcgdex.join(" · ")}`);
    if (onlyCsv.length) console.log(`    solo CSV:    ${onlyCsv.join(" · ")}`);
  }
}
