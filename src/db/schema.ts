import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  integer,
  jsonb,
  numeric,
  pgEnum,
  smallint,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import type { VariantAttributes } from "../catalog/variant";

export const region = pgEnum("region", ["international", "japan", "china"]);
export const origin = pgEnum("origin", ["tcgdex", "csv", "manual"]);

export type Region = (typeof region.enumValues)[number];
export type Origin = (typeof origin.enumValues)[number];
/** Nombre por idioma, p. ej. { en: "Evolving Skies", fr: "Évolution Céleste" }. */
export type Names = Record<string, string>;

const id = () => integer("id").primaryKey().generatedAlwaysAsIdentity();

export const series = pgTable(
  "series",
  {
    id: id(),
    region: region("region").notNull(),
    code: text("code").notNull(),
    names: jsonb("names").$type<Names>().notNull(),
    origin: origin("origin").notNull(),
  },
  (t) => [
    unique("series_region_code").on(t.region, t.code),
    unique("series_id_region").on(t.id, t.region),
  ],
);

export const sets = pgTable(
  "sets",
  {
    id: id(),
    region: region("region").notNull(),
    seriesId: integer("series_id").notNull(),
    code: text("code").notNull(),
    names: jsonb("names").$type<Names>().notNull(),
    releaseDate: date("release_date"),
    origin: origin("origin").notNull(),
  },
  (t) => [
    unique("sets_region_code").on(t.region, t.code),
    // Una expansión no puede pertenecer a una serie de otra región.
    foreignKey({
      name: "sets_series_same_region",
      columns: [t.seriesId, t.region],
      foreignColumns: [series.id, series.region],
    }),
  ],
);

export const cards = pgTable(
  "cards",
  {
    id: id(),
    setId: integer("set_id")
      .notNull()
      .references(() => sets.id),
    /** Normalizado: sin ceros a la izquierda ni total. */
    number: text("number").notNull(),
    /** Null si ninguna fuente lo da. */
    illustrator: text("illustrator"),
    /** Quién lo puso: una corrección manual no la pisa una importación. */
    illustratorBy: origin("illustrator_by"),
    /** Eevee aparece en la ilustración sin ser el Pokémon de la carta. */
    cameo: boolean("cameo").notNull().default(false),
    excluded: boolean("excluded").notNull().default(false),
    origin: origin("origin").notNull(),
  },
  (t) => [unique("cards_set_number").on(t.setId, t.number)],
);

export const cardEditions = pgTable(
  "card_editions",
  {
    id: id(),
    cardId: integer("card_id")
      .notNull()
      .references(() => cards.id),
    language: text("language").notNull(),
    /** Null si ninguna fuente da el nombre en este idioma. */
    name: text("name"),
    imageUrl: text("image_url"),
    origin: origin("origin").notNull(),
  },
  (t) => [
    unique("card_editions_card_language").on(t.cardId, t.language),
    unique("card_editions_id_card").on(t.id, t.cardId),
  ],
);

export const variants = pgTable(
  "variants",
  {
    id: id(),
    cardId: integer("card_id")
      .notNull()
      .references(() => cards.id),
    /** Derivada de los atributos; ver variantKey(). */
    key: text("key").notNull(),
    type: text("type").$type<VariantAttributes["type"]>().notNull(),
    size: text("size").$type<VariantAttributes["size"]>().notNull(),
    subtype: text("subtype"),
    foil: text("foil"),
    stamps: text("stamps").array().notNull(),
    stickers: text("stickers").array().notNull(),
    ereaderCode: text("ereader_code"),
    detail: text("detail"),
    misprint: boolean("misprint").notNull().default(false),
    excluded: boolean("excluded").notNull().default(false),
    /** Quién decidió `excluded`; "manual" nunca lo cambia una importación. */
    excludedBy: origin("excluded_by"),
    origin: origin("origin").notNull(),
    /** Todas las fuentes que han listado esta variante, para conciliarlas. */
    sources: origin("sources").array().notNull(),
  },
  (t) => [
    unique("variants_card_key").on(t.cardId, t.key),
    unique("variants_id_card").on(t.id, t.cardId),
  ],
);

export const printings = pgTable(
  "printings",
  {
    id: id(),
    cardId: integer("card_id").notNull(),
    editionId: integer("edition_id").notNull(),
    variantId: integer("variant_id").notNull(),
    /** El usuario quitó este idioma: se conserva para que una importación no lo devuelva. */
    excluded: boolean("excluded").notNull().default(false),
    origin: origin("origin").notNull(),
  },
  (t) => [
    unique("printings_edition_variant").on(t.editionId, t.variantId),
    // Edición y variante deben ser de la misma carta.
    foreignKey({
      name: "printings_edition_same_card",
      columns: [t.editionId, t.cardId],
      foreignColumns: [cardEditions.id, cardEditions.cardId],
    }),
    foreignKey({
      name: "printings_variant_same_card",
      columns: [t.variantId, t.cardId],
      foreignColumns: [variants.id, variants.cardId],
    }),
  ],
);

export const collectionEntries = pgTable(
  "collection_entries",
  {
    printingId: integer("printing_id")
      .primaryKey()
      .references(() => printings.id),
    quantity: integer("quantity").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [check("quantity_positive", sql`${t.quantity} > 0`)],
);

export const CONDITIONS = ["nm", "lp", "mp", "hp", "dmg"] as const;
export const CURRENCIES = ["CLP", "USD", "EUR", "JPY"] as const;
export type Condition = (typeof CONDITIONS)[number];
export const ACQUISITIONS = ["purchase", "trade", "gift", "pull"] as const;
export type Acquisition = (typeof ACQUISITIONS)[number];
export type Currency = (typeof CURRENCIES)[number];
const money = (name: string) => numeric(name, { precision: 12, scale: 2, mode: "number" });

/**
 * Detalles de una copia. La cantidad sigue en collection_entries: no todas las copias
 * tienen detalles, pero nunca hay más detalles que copias.
 */
export const copies = pgTable(
  "copies",
  {
    id: id(),
    printingId: integer("printing_id")
      .notNull()
      .references(() => printings.id, { onDelete: "cascade" }),
    condition: text("condition").$type<Condition>(),
    /** PSA, BGS, CGC…; null si no está gradeada. */
    grader: text("grader"),
    grade: text("grade"),
    price: money("price"),
    currency: text("currency").$type<Currency>().notNull().default("CLP"),
    purchasedOn: date("purchased_on"),
    /** Dónde está guardada: carpeta, página y bolsillo. */
    binder: text("binder"),
    page: smallint("page"),
    pocket: smallint("pocket"),
    acquisition: text("acquisition").$type<Acquisition>(),
    /** Qué di a cambio, si fue un intercambio. */
    tradedFor: text("traded_for"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("copies_price_positive", sql`${t.price} >= 0`),
    check("copies_page_positive", sql`${t.page} > 0`),
    check("copies_pocket_positive", sql`${t.pocket} > 0`),
  ],
);

/** Lista de deseos: una impresión (variante e idioma) que quiero conseguir. */
export const wishes = pgTable(
  "wishes",
  {
    printingId: integer("printing_id")
      .primaryKey()
      .references(() => printings.id, { onDelete: "cascade" }),
    /** 1 alta, 2 media, 3 baja. */
    priority: smallint("priority").notNull().default(2),
    maxPrice: money("max_price"),
    currency: text("currency").$type<Currency>().notNull().default("CLP"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("wishes_priority", sql`${t.priority} between 1 and 3`),
    check("wishes_max_price_positive", sql`${t.maxPrice} >= 0`),
  ],
);
