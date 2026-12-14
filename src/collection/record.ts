import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import * as s from "@/db/schema";
import { UserError } from "./errors";

const quantitySchema = z.number().int().min(0).max(9999);

/** Fija cuántas copias tengo de una impresión; 0 borra el registro. */
export async function setQuantity(db: Db, printingId: number, quantity: number) {
  if (!quantitySchema.safeParse(quantity).success) {
    throw new UserError("La cantidad debe ser un número entero entre 0 y 9999.");
  }
  if (quantity === 0) {
    await db.delete(s.collectionEntries).where(eq(s.collectionEntries.printingId, printingId));
    return;
  }
  const exists = await db.$count(s.printings, eq(s.printings.id, printingId));
  if (!exists) throw new UserError("Esta versión de la carta ya no existe. Recarga la página.");
  await db
    .insert(s.collectionEntries)
    .values({ printingId, quantity })
    .onConflictDoUpdate({
      target: s.collectionEntries.printingId,
      set: { quantity, updatedAt: new Date() },
    });
}

export async function setCardExcluded(db: Db, cardId: number, excluded: boolean) {
  await db.update(s.cards).set({ excluded }).where(eq(s.cards.id, cardId));
}

export async function setVariantExcluded(db: Db, variantId: number, excluded: boolean) {
  await db
    .update(s.variants)
    .set({ excluded, excludedBy: "manual" })
    .where(eq(s.variants.id, variantId));
}
