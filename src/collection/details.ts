import { and, count, eq, isNotNull, sum } from "drizzle-orm";
import { z } from "zod";
import type { Db, Tx } from "@/db/client";
import * as s from "@/db/schema";
import { ACQUISITIONS, CONDITIONS, CURRENCIES } from "@/db/schema";
import { UserError } from "./errors";

/** Vacío se guarda como null. */
const optionalText = (max: number) =>
  z
    .string()
    .max(max, `Usa como máximo ${max} caracteres.`)
    .nullable()
    .transform((value) => value?.trim() || null);
const money = z
  .number("El precio debe ser un número.")
  .min(0, "El precio no puede ser negativo.")
  .max(9_999_999_999, "El precio es demasiado alto.")
  .nullable();

const position = (what: string) =>
  z
    .number(`${what} debe ser un número.`)
    .int(`${what} debe ser un número entero.`)
    .min(1, `${what} empieza en 1.`)
    .max(999, `${what} es demasiado alto.`)
    .nullable();

/** El precio solo vale para una compra, y "a cambio de" solo para un intercambio. */
export const copyInputSchema = z
  .object({
    condition: z.enum(CONDITIONS).nullable(),
    grader: optionalText(50),
    grade: optionalText(20),
    acquisition: z.enum(ACQUISITIONS).nullable(),
    price: money,
    currency: z.enum(CURRENCIES),
    tradedFor: optionalText(300),
    purchasedOn: z.union([z.iso.date(), z.null()], "La fecha no es válida."),
    binder: optionalText(100),
    page: position("La página"),
    pocket: position("El bolsillo"),
    notes: optionalText(1000),
  })
  .transform((copy) => ({
    ...copy,
    price: copy.acquisition === null || copy.acquisition === "purchase" ? copy.price : null,
    tradedFor: copy.acquisition === "trade" ? copy.tradedFor : null,
  }));
export type CopyInput = z.input<typeof copyInputSchema>;

export const wishInputSchema = z.object({
  priority: z.number().int().min(1).max(3),
  maxPrice: money,
  currency: z.enum(CURRENCIES),
  note: optionalText(500),
});
export type WishInput = z.input<typeof wishInputSchema>;

async function quantityOf(tx: Tx, printingId: number) {
  const [entry] = await tx
    .select({ quantity: s.collectionEntries.quantity })
    .from(s.collectionEntries)
    .where(eq(s.collectionEntries.printingId, printingId));
  return entry?.quantity ?? 0;
}

const describedCopies = (tx: Tx, printingId: number) =>
  tx.$count(s.copies, eq(s.copies.printingId, printingId));

export async function writeQuantity(tx: Tx, printingId: number, quantity: number) {
  if (quantity === 0) {
    await tx.delete(s.collectionEntries).where(eq(s.collectionEntries.printingId, printingId));
    return;
  }
  await tx
    .insert(s.collectionEntries)
    .values({ printingId, quantity })
    .onConflictDoUpdate({
      target: s.collectionEntries.printingId,
      set: { quantity, updatedAt: new Date() },
    });
}

/** Una copia con detalles no se pierde por bajar la cantidad: se elimina desde su ficha. */
export async function checkQuantity(tx: Tx, printingId: number, quantity: number) {
  const described = await describedCopies(tx, printingId);
  if (quantity < described) {
    throw new UserError(
      described === 1
        ? "Esa copia tiene detalles: quítala con «Eliminar copia», en la ficha de la carta."
        : `Tienes ${described} copias con detalles: quita la que sobra con «Eliminar copia», en la ficha de la carta.`,
    );
  }
}

/**
 * Guarda los detalles de una copia. Sin id, describe una copia que aún no los tenía
 * o, si todas los tienen, agrega una copia nueva.
 */
export async function saveCopy(db: Db, printingId: number, copyId: number | null, input: CopyInput) {
  const values = copyInputSchema.parse(input);
  return db.transaction(async (tx) => {
    const exists = await tx.$count(s.printings, eq(s.printings.id, printingId));
    if (!exists) throw new UserError("Esta versión de la carta ya no existe. Recarga la página.");
    if (copyId !== null) {
      const updated = await tx
        .update(s.copies)
        .set(values)
        .where(and(eq(s.copies.id, copyId), eq(s.copies.printingId, printingId)))
        .returning({ id: s.copies.id });
      if (!updated.length) throw new UserError("Esa copia ya no existe. Recarga la página.");
      return copyId;
    }
    const quantity = await quantityOf(tx, printingId);
    if ((await describedCopies(tx, printingId)) >= quantity) {
      await writeQuantity(tx, printingId, quantity + 1);
    }
    const [created] = await tx
      .insert(s.copies)
      .values({ printingId, ...values })
      .returning({ id: s.copies.id });
    return created.id;
  });
}

/** Elimina una copia con sus detalles: la cantidad baja en uno. */
export function deleteCopy(db: Db, copyId: number) {
  return db.transaction(async (tx) => {
    const [copy] = await tx.delete(s.copies).where(eq(s.copies.id, copyId)).returning();
    if (!copy) throw new UserError("Esa copia ya no existe. Recarga la página.");
    const quantity = await quantityOf(tx, copy.printingId);
    await writeQuantity(tx, copy.printingId, Math.max(quantity - 1, 0));
  });
}

/** Agrega o actualiza un deseo; null lo quita. */
export async function setWish(db: Db, printingId: number, input: WishInput | null) {
  if (input === null) {
    await db.delete(s.wishes).where(eq(s.wishes.printingId, printingId));
    return;
  }
  const values = wishInputSchema.parse(input);
  const exists = await db.$count(s.printings, eq(s.printings.id, printingId));
  if (!exists) throw new UserError("Esta versión de la carta ya no existe. Recarga la página.");
  await db
    .insert(s.wishes)
    .values({ printingId, ...values })
    .onConflictDoUpdate({ target: s.wishes.printingId, set: values });
}

/** Lo gastado en las copias con precio, por moneda. */
export async function loadInvestment(db: Db) {
  const rows = await db
    .select({ currency: s.copies.currency, total: sum(s.copies.price).mapWith(Number), copies: count() })
    .from(s.copies)
    .where(isNotNull(s.copies.price))
    .groupBy(s.copies.currency)
    .orderBy(s.copies.currency);
  return rows;
}

/** Carpetas ya usadas, para sugerirlas al describir otra copia. */
export async function loadBinders(db: Db) {
  const rows = await db
    .selectDistinct({ binder: s.copies.binder })
    .from(s.copies)
    .where(isNotNull(s.copies.binder))
    .orderBy(s.copies.binder);
  return rows.map((row) => row.binder!);
}
