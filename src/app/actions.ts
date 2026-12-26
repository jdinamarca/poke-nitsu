"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { UserError } from "@/collection/errors";
import * as details from "@/collection/details";
import * as manual from "@/collection/manual";
import * as record from "@/collection/record";
import { getDb } from "@/db/app";

export type ActionResult<T = unknown> = { ok: true; value: T } | { ok: false; error: string };

/** Los argumentos llegan por la red: se validan aquí aunque TypeScript los declare. */
async function run<T>(task: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const value = await task();
    refresh();
    return { ok: true, value };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message };
    if (error instanceof z.ZodError) return { ok: false, error: error.issues[0].message };
    console.error(error);
    return {
      ok: false,
      error: "No se guardó. Comprueba que la base de datos esté encendida y reintenta.",
    };
  }
}

const id = z.number().int().positive();

export async function setQuantity(printingId: number, quantity: number) {
  return run(() => record.setQuantity(getDb(), id.parse(printingId), quantity));
}

export async function setCardExcluded(cardId: number, excluded: boolean) {
  return run(() => record.setCardExcluded(getDb(), id.parse(cardId), z.boolean().parse(excluded)));
}

export async function setVariantExcluded(variantId: number, excluded: boolean) {
  return run(() =>
    record.setVariantExcluded(getDb(), id.parse(variantId), z.boolean().parse(excluded)),
  );
}

export async function addCard(input: manual.CardInput) {
  return run(() => manual.addCard(getDb(), manual.cardInputSchema.parse(input)));
}

export async function updateCard(
  cardId: number,
  input: { number: string; illustrator?: string; names: Record<string, string> },
) {
  return run(() =>
    manual.updateCard(
      getDb(),
      id.parse(cardId),
      z
        .object({
          number: z.string().max(50),
          illustrator: z.string().max(200).optional(),
          names: z.record(z.string(), z.string().max(200)),
        })
        .parse(input),
    ),
  );
}

export async function addVariant(cardId: number, input: manual.VariantInput) {
  return run(() =>
    manual.addVariant(getDb(), id.parse(cardId), manual.variantInputSchema.parse(input)),
  );
}

export async function updateVariant(variantId: number, input: manual.VariantInput) {
  return run(() =>
    manual.updateVariant(getDb(), id.parse(variantId), manual.variantInputSchema.parse(input)),
  );
}

export async function deleteVariant(variantId: number) {
  return run(() => manual.deleteVariant(getDb(), id.parse(variantId)));
}

export async function saveCopy(printingId: number, copyId: number | null, input: details.CopyInput) {
  return run(() =>
    details.saveCopy(getDb(), id.parse(printingId), id.nullable().parse(copyId), input),
  );
}

export async function deleteCopy(copyId: number) {
  return run(() => details.deleteCopy(getDb(), id.parse(copyId)));
}

/** null quita la carta de la lista de deseos. */
export async function setWish(printingId: number, input: details.WishInput | null) {
  return run(() => details.setWish(getDb(), id.parse(printingId), input));
}
