import { and, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { displayName, languageLabel, variantTitle } from "@/catalog/labels";
import { LANGUAGES } from "@/catalog/tcgdex/languages";
import {
  normalizeNumber,
  VARIANT_SIZES,
  VARIANT_TYPES,
  variantAttributes,
  variantKey,
} from "@/catalog/variant";
import type { Db, Tx } from "@/db/client";
import * as s from "@/db/schema";
import type { Region } from "@/db/schema";
import { UserError } from "./errors";

const text = z.string().trim().max(200);

export const variantInputSchema = z.object({
  type: z.enum(VARIANT_TYPES, "Elige un acabado."),
  size: z.enum(VARIANT_SIZES, "Elige un tamaño."),
  subtype: text,
  foil: text,
  stamps: z.array(text),
  stickers: z.array(text),
  ereaderCode: text,
  detail: text,
  misprint: z.boolean(),
  languages: z.array(z.string()).min(1, "Elige al menos un idioma."),
});
export type VariantInput = z.infer<typeof variantInputSchema>;

export const cardInputSchema = z.object({
  set: z.union([
    z.object({ id: z.number().int() }),
    z.object({
      name: text.min(1, "Escribe el nombre de la expansión."),
      releaseDate: z.union([z.iso.date(), z.null()], "La fecha no es válida."),
      seriesId: z.number("Elige una serie.").int(),
    }),
  ]),
  number: text.min(1, "Escribe el número de la carta."),
  name: text.min(1, "Escribe el nombre de la carta."),
  cameo: z.boolean().default(false),
  variant: variantInputSchema,
});
export type CardInput = z.input<typeof cardInputSchema>;

/** Agrega una carta con su primera variante. Devuelve su id. */
export function addCard(db: Db, input: CardInput) {
  return db.transaction(async (tx) => {
    const set = "id" in input.set ? await getSet(tx, input.set.id) : await createSet(tx, input.set);
    const number = parseNumber(input.number);
    const [existing] = await tx
      .select()
      .from(s.cards)
      .where(and(eq(s.cards.setId, set.id), eq(s.cards.number, number)));
    if (existing) throw duplicateCard(set, number, existing.excluded);
    const [card] = await tx
      .insert(s.cards)
      .values({ setId: set.id, number, cameo: input.cameo ?? false, origin: "manual" })
      .returning();
    await insertVariant(tx, card.id, set.region, input.variant);
    await tx
      .update(s.cardEditions)
      .set({ name: input.name })
      .where(eq(s.cardEditions.cardId, card.id));
    return card.id;
  });
}

/** Corrige el número, el ilustrador y los nombres por idioma. */
export function updateCard(
  db: Db,
  cardId: number,
  input: { number: string; illustrator?: string; names: Record<string, string> },
) {
  return db.transaction(async (tx) => {
    const { card, set } = await getCard(tx, cardId);
    const number = parseNumber(input.number);
    if (number !== card.number) await renumber(tx, card, set, number);
    const illustrator = input.illustrator?.trim();
    if (illustrator !== undefined && illustrator !== (card.illustrator ?? "")) {
      await tx
        .update(s.cards)
        .set({ illustrator: illustrator || null, illustratorBy: "manual" })
        .where(eq(s.cards.id, cardId));
    }

    const editions = await tx
      .select()
      .from(s.cardEditions)
      .where(eq(s.cardEditions.cardId, cardId));
    for (const edition of editions) {
      const name = input.names[edition.language]?.trim();
      if (!name || name === edition.name) continue;
      await tx
        .update(s.cardEditions)
        .set({ name, origin: "manual" })
        .where(eq(s.cardEditions.id, edition.id));
    }
  });
}

export function addVariant(db: Db, cardId: number, input: VariantInput) {
  return db.transaction(async (tx) => {
    const { set } = await getCard(tx, cardId);
    return insertVariant(tx, cardId, set.region, input);
  });
}

/** Corrige los atributos y los idiomas de una variante, conservando sus copias. */
export function updateVariant(db: Db, variantId: number, input: VariantInput) {
  return db.transaction(async (tx) => {
    const variant = await getVariant(tx, variantId);
    const { set } = await getCard(tx, variant.cardId);
    const attributes = variantAttributes(input);
    const key = variantKey(attributes);
    let id = variant.id;

    if (key !== variant.key) {
      await releaseVariantKey(tx, variant.cardId, key);
      if (isManual(variant)) {
        await tx.update(s.variants).set({ key, ...attributes }).where(eq(s.variants.id, id));
      } else {
        // La original queda excluida: si se borrara, la próxima importación la devolvería.
        const [corrected] = await tx
          .insert(s.variants)
          .values({
            cardId: variant.cardId,
            key,
            ...attributes,
            excluded: variant.excluded,
            excludedBy: variant.excludedBy && "manual",
            origin: "manual",
            sources: ["manual"],
          })
          .returning();
        id = corrected.id;
        await tx.update(s.printings).set({ variantId: id }).where(eq(s.printings.variantId, variant.id));
        await tx
          .update(s.variants)
          .set({ excluded: true, excludedBy: "manual" })
          .where(eq(s.variants.id, variant.id));
      }
    }
    await tx
      .update(s.variants)
      .set({
        misprint: input.misprint,
        origin: "manual",
        // Igual que al importar: marcarla como error de impresión la deja sin contar.
        ...(input.misprint && !variant.misprint && { excluded: true, excludedBy: "manual" as const }),
      })
      .where(eq(s.variants.id, id));
    await setLanguages(tx, variant.cardId, id, set.region, input.languages);
    return id;
  });
}

/** Solo borra lo agregado a mano; lo importado volvería en la siguiente importación. */
export function deleteVariant(db: Db, variantId: number) {
  return db.transaction(async (tx) => {
    const variant = await getVariant(tx, variantId);
    if (!isManual(variant)) {
      throw new UserError("Esta variante viene de una importación. Exclúyela para que no cuente.");
    }
    if (await hasCopies(tx, variantId)) {
      throw new UserError("Tienes copias de esta variante. Exclúyela, o deja sus copias en 0 para eliminarla.");
    }
    await removeVariant(tx, variantId);

    const { card } = await getCard(tx, variant.cardId);
    const left = await tx.$count(s.variants, eq(s.variants.cardId, card.id));
    if (left > 0 || card.origin !== "manual") return { cardDeleted: false };
    await removeCard(tx, card.id);
    return { cardDeleted: true };
  });
}

// --- Piezas compartidas ---

type SetRow = typeof s.sets.$inferSelect;
type CardRow = typeof s.cards.$inferSelect;
const isManual = (variant: typeof s.variants.$inferSelect) =>
  variant.sources.every((source) => source === "manual");

async function insertVariant(tx: Tx, cardId: number, region: Region, input: VariantInput) {
  const attributes = variantAttributes(input);
  const key = variantKey(attributes);
  await releaseVariantKey(tx, cardId, key, { onlyReplaced: true });
  const [variant] = await tx
    .insert(s.variants)
    .values({
      cardId,
      key,
      ...attributes,
      misprint: input.misprint,
      excluded: input.misprint,
      excludedBy: input.misprint ? "manual" : null,
      origin: "manual",
      sources: ["manual"],
    })
    .returning();
  await setLanguages(tx, cardId, variant.id, region, input.languages);
  return variant.id;
}

/**
 * Falla si otra variante de la carta ya usa la clave. Si la usa una original que se había
 * reemplazado al corregirla, la quita para poder volver a ella.
 */
async function releaseVariantKey(
  tx: Tx,
  cardId: number,
  key: string,
  { onlyReplaced = false } = {},
) {
  const [existing] = await tx
    .select()
    .from(s.variants)
    .where(and(eq(s.variants.cardId, cardId), eq(s.variants.key, key)));
  if (!existing) return;
  const printings = await tx.$count(s.printings, eq(s.printings.variantId, existing.id));
  const replaced = existing.excluded && existing.excludedBy === "manual" && !(await hasCopies(tx, existing.id));
  if (!replaced || (onlyReplaced && printings > 0)) {
    const state = existing.excluded ? " y está excluida" : "";
    throw new UserError(`Esta carta ya tiene la variante "${variantTitle(existing)}"${state}.`);
  }
  await removeVariant(tx, existing.id);
}

async function setLanguages(
  tx: Tx,
  cardId: number,
  variantId: number,
  region: Region,
  languages: string[],
) {
  const wanted = new Set(languages);
  for (const code of wanted) {
    if (!LANGUAGES.some((l) => l.code === code && l.region === region)) {
      throw new UserError(`${languageLabel(code)} no corresponde a la región de la carta.`);
    }
  }
  const current = await tx
    .select({ printing: s.printings, language: s.cardEditions.language, copies: s.collectionEntries.quantity })
    .from(s.printings)
    .innerJoin(s.cardEditions, eq(s.cardEditions.id, s.printings.editionId))
    .leftJoin(s.collectionEntries, eq(s.collectionEntries.printingId, s.printings.id))
    .where(eq(s.printings.variantId, variantId));

  for (const { printing, language, copies } of current) {
    if (wanted.delete(language)) {
      await tx.update(s.printings).set({ excluded: false }).where(eq(s.printings.id, printing.id));
    } else if (copies) {
      throw new UserError(`Tienes copias en ${languageLabel(language).toLowerCase()}. Déjalas en 0 antes de quitar ese idioma.`);
    } else if (printing.origin === "manual") {
      await tx.delete(s.printings).where(eq(s.printings.id, printing.id));
    } else {
      await tx.update(s.printings).set({ excluded: true }).where(eq(s.printings.id, printing.id));
    }
  }
  for (const language of wanted) {
    await tx
      .insert(s.cardEditions)
      .values({ cardId, language, origin: "manual" })
      .onConflictDoNothing();
    const [edition] = await tx
      .select({ id: s.cardEditions.id })
      .from(s.cardEditions)
      .where(and(eq(s.cardEditions.cardId, cardId), eq(s.cardEditions.language, language)));
    await tx.insert(s.printings).values({ cardId, editionId: edition.id, variantId, origin: "manual" });
  }
}

async function renumber(tx: Tx, card: CardRow, set: SetRow, number: string) {
  const [existing] = await tx
    .select()
    .from(s.cards)
    .where(and(eq(s.cards.setId, set.id), eq(s.cards.number, number), ne(s.cards.id, card.id)));
  if (existing) {
    if (!existing.excluded || (await cardHasCopies(tx, existing.id))) {
      throw duplicateCard(set, number, existing.excluded);
    }
    await removeCard(tx, existing.id);
  }
  await tx.update(s.cards).set({ number, origin: "manual" }).where(eq(s.cards.id, card.id));
  if (card.origin !== "manual") {
    // Reserva el número original, excluido, para que una importación no duplique la carta.
    await tx
      .insert(s.cards)
      .values({ setId: set.id, number: card.number, excluded: true, origin: card.origin });
  }
}

async function removeVariant(tx: Tx, variantId: number) {
  await tx.delete(s.printings).where(eq(s.printings.variantId, variantId));
  await tx.delete(s.variants).where(eq(s.variants.id, variantId));
}

async function removeCard(tx: Tx, cardId: number) {
  await tx.delete(s.printings).where(eq(s.printings.cardId, cardId));
  await tx.delete(s.variants).where(eq(s.variants.cardId, cardId));
  await tx.delete(s.cardEditions).where(eq(s.cardEditions.cardId, cardId));
  await tx.delete(s.cards).where(eq(s.cards.id, cardId));
}

const copiesIn = (tx: Tx, where: ReturnType<typeof eq>) =>
  tx.$count(
    s.collectionEntries,
    inArray(s.collectionEntries.printingId, tx.select({ id: s.printings.id }).from(s.printings).where(where)),
  );
const hasCopies = async (tx: Tx, variantId: number) =>
  (await copiesIn(tx, eq(s.printings.variantId, variantId))) > 0;
const cardHasCopies = async (tx: Tx, cardId: number) =>
  (await copiesIn(tx, eq(s.printings.cardId, cardId))) > 0;

function parseNumber(value: string) {
  const number = normalizeNumber(value);
  if (!number) throw new UserError("Escribe el número de la carta.");
  return number;
}

function duplicateCard(set: SetRow, number: string, excluded: boolean) {
  const state = excluded ? ", pero está excluida" : "";
  return new UserError(`La carta ${number} de ${displayName(set.names)} ya existe${state}.`);
}

async function getSet(tx: Tx, id: number) {
  const [set] = await tx.select().from(s.sets).where(eq(s.sets.id, id));
  if (!set) throw new UserError("La expansión ya no existe.");
  return set;
}

async function createSet(tx: Tx, input: Exclude<CardInput["set"], { id: number }>) {
  const [series] = await tx.select().from(s.series).where(eq(s.series.id, input.seriesId));
  if (!series) throw new UserError("La serie ya no existe.");
  const inRegion = await tx.select().from(s.sets).where(eq(s.sets.region, series.region));
  const same = inRegion.find((set) =>
    Object.values(set.names).some((name) => name.toLowerCase() === input.name.toLowerCase()),
  );
  if (same) throw new UserError(`La expansión "${input.name}" ya existe. Elígela en la lista.`);
  const [set] = await tx
    .insert(s.sets)
    .values({
      region: series.region,
      seriesId: series.id,
      // Prefijo propio para no chocar con un código de las fuentes.
      code: `manual-${crypto.randomUUID().slice(0, 8)}`,
      names: { en: input.name },
      releaseDate: input.releaseDate,
      origin: "manual",
    })
    .returning();
  return set;
}

async function getCard(tx: Tx, id: number) {
  const [row] = await tx
    .select({ card: s.cards, set: s.sets })
    .from(s.cards)
    .innerJoin(s.sets, eq(s.sets.id, s.cards.setId))
    .where(eq(s.cards.id, id));
  if (!row) throw new UserError("La carta ya no existe.");
  return row;
}

async function getVariant(tx: Tx, id: number) {
  const [variant] = await tx.select().from(s.variants).where(eq(s.variants.id, id));
  if (!variant) throw new UserError("La variante ya no existe.");
  return variant;
}
