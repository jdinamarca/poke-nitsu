import { parse } from "csv-parse/sync";
import { z } from "zod";
import { region } from "@/db/schema";
import { LANGUAGES } from "./tcgdex/languages";
import type { CatalogCard } from "./types";
import {
  normalizeNumber,
  VARIANT_SIZES,
  VARIANT_TYPES,
  variantAttributes,
  variantKey,
} from "./variant";

const required = z.string().min(1, "es obligatorio");
const list = z.string().transform((value) =>
  value.split("|").map((item) => item.trim()).filter(Boolean),
);
const yesNo = z.enum(["yes", "no", ""], "debe ser yes, no o vacío");

const rowSchema = z
  .object({
    region: z.enum(region.enumValues),
    series_code: required,
    series_name: required,
    set_code: required,
    set_name: required,
    release_date: z.union([z.iso.date(), z.literal("")], "debe tener el formato AAAA-MM-DD"),
    number: required,
    card_name: z.string(),
    languages: list.pipe(z.array(z.string()).min(1, "indica al menos un idioma")),
    type: z.enum(VARIANT_TYPES),
    size: z.union([z.enum(VARIANT_SIZES), z.literal("").transform(() => "standard" as const)]),
    subtype: z.string(),
    foil: z.string(),
    stamps: list,
    stickers: list,
    ereader_code: z.string(),
    detail: z.string(),
    misprint: yesNo,
    counts: yesNo,
    illustrator: z.string().default(""),
    cameo: z.enum(["yes", ""], "debe ser yes o vacío").default(""),
  })
  .superRefine((row, context) => {
    for (const code of row.languages) {
      const language = LANGUAGES.find((l) => l.code === code);
      if (language?.region !== row.region) {
        context.addIssue({
          code: "custom",
          path: ["languages"],
          message: `"${code}" no es un idioma de la región ${row.region}`,
        });
      }
    }
  });

type Row = z.infer<typeof rowSchema>;
export const CSV_COLUMNS = Object.keys(rowSchema.shape) as (keyof Row)[];
/** Columnas que un CSV puede omitir: se agregaron después del formato original. */
const OPTIONAL_COLUMNS: (keyof Row)[] = ["illustrator", "cameo"];

export class CsvError extends Error {
  constructor(readonly problems: { line: number; message: string }[]) {
    super(
      ["El CSV tiene errores y no se aplicó ninguna fila:"]
        .concat(problems.map((p) => `  Fila ${p.line}: ${p.message}`))
        .join("\n"),
    );
  }
}

/** Lee y valida el archivo completo. Las filas se numeran como en una planilla: la 1 es el encabezado. */
export function parseCatalogCsv(text: string): CatalogCard[] {
  const [header, ...records] = readRecords(text);
  const missing = CSV_COLUMNS.filter(
    (column) => !header?.includes(column) && !OPTIONAL_COLUMNS.includes(column),
  );
  if (missing.length) {
    throw new CsvError([{ line: 1, message: `faltan las columnas ${missing.join(", ")}` }]);
  }

  const problems: { line: number; message: string }[] = [];
  const cards = new Map<string, CatalogCard>();
  const firstUse = new Map<string, { line: number; value: string }>();

  /** La misma clave debe tener siempre el mismo valor en todo el archivo. */
  const consistent = (line: number, what: string, key: string, value: string) => {
    const first = firstUse.get(`${what} ${key}`);
    if (!first) firstUse.set(`${what} ${key}`, { line, value });
    else if (first.value !== value) {
      problems.push({ line, message: `${what} ${key} no coincide con la fila ${first.line}` });
    }
  };

  records.forEach((cells, index) => {
    const line = index + 2;
    const parsed = rowSchema.safeParse(
      Object.fromEntries(header.map((column, i) => [column, cells[i] ?? ""])),
    );
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        problems.push({ line, message: `${issue.path.join(".")}: ${issue.message}` });
      }
      return;
    }
    const row = parsed.data;
    const setKey = `${row.region}/${row.set_code}`;
    consistent(line, "La serie", `${row.region}/${row.series_code}`, row.series_name);
    consistent(line, "La expansión", setKey, [row.series_code, row.set_name, row.release_date].join());

    const card = toCard(row);
    const cardKey = `${setKey}/${card.number}`;
    const [variant] = card.variants;
    const variantId = `${cardKey} ${variantKey(variant.attributes)}`;
    const duplicate = firstUse.get(variantId);
    if (duplicate) {
      problems.push({ line, message: `repite la variante de la fila ${duplicate.line}` });
      return;
    }
    firstUse.set(variantId, { line, value: "" });

    const existing = cards.get(cardKey);
    if (!existing) {
      cards.set(cardKey, card);
      return;
    }
    existing.variants.push(variant);
    if (card.cameo) existing.cameo = true;
    if (card.illustrator) {
      if (existing.illustrator && existing.illustrator !== card.illustrator) {
        problems.push({ line, message: `el ilustrador no coincide con otra fila de ${cardKey}` });
      }
      existing.illustrator ??= card.illustrator;
    }
    for (const edition of card.editions) {
      const same = existing.editions.find((e) => e.language === edition.language);
      if (!same) existing.editions.push(edition);
      else same.name ??= edition.name;
    }
  });

  if (problems.length) throw new CsvError(problems);
  return [...cards.values()];
}

function readRecords(text: string): string[][] {
  try {
    return parse(text, { bom: true, trim: true, skip_empty_lines: true, relax_column_count: true });
  } catch (error) {
    throw new CsvError([
      {
        line: (error as { lines?: number }).lines ?? 1,
        message: error instanceof Error ? error.message : String(error),
      },
    ]);
  }
}

function toCard(row: Row): CatalogCard {
  const misprint = row.misprint === "yes";
  return {
    region: row.region,
    series: { code: row.series_code, names: { en: row.series_name } },
    set: {
      code: row.set_code,
      names: { en: row.set_name },
      releaseDate: row.release_date || null,
    },
    number: normalizeNumber(row.number),
    illustrator: row.illustrator.trim() || null,
    cameo: row.cameo === "yes",
    editions: row.languages.map((language) => ({
      language,
      name: row.card_name || null,
      imageUrl: null,
    })),
    variants: [
      {
        attributes: variantAttributes({
          type: row.type,
          size: row.size,
          subtype: row.subtype,
          foil: row.foil,
          stamps: row.stamps,
          stickers: row.stickers,
          ereaderCode: row.ereader_code,
          detail: row.detail,
        }),
        languages: row.languages,
        misprint,
        counts: row.counts ? row.counts === "yes" : !misprint,
      },
    ],
  };
}
