"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  addVariant,
  deleteVariant,
  setCardExcluded,
  setVariantExcluded,
  updateCard,
  updateVariant,
} from "@/app/actions";
import { languageLabel } from "@/catalog/labels";
import type { CardDetail } from "@/collection/load";
import { ActionButton } from "./action-button";
import { PrintingDetails } from "./copy-details";
import { EditForm } from "./edit-form";
import { SavedQuantity } from "./quantity-control";
import { Button } from "./ui/button";
import { Field, readVariant, VariantFields } from "./variant-fields";
import { SavedWish } from "./wish-button";

type Variant = CardDetail["variants"][number];

export function VariantSection({ card, variant }: { card: CardDetail; variant: Variant }) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  return (
    <section aria-label={variant.title} className="border-t border-border py-5">
      <h2 className="text-lg font-semibold">{variant.title}</h2>
      {variant.excluded && (
        <p className="text-sm text-muted-foreground">
          {variant.misprint ? "Error de impresión. No cuenta" : "Excluida. No cuenta"} en el master
          set.
        </p>
      )}
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {variant.printings.map((printing) => {
          const label = `${card.name} ${card.number}, ${variant.title}, ${languageLabel(printing.language)}`;
          return (
            <li key={printing.id} className="flex flex-col justify-end">
              <p className="mb-1 text-sm">{languageLabel(printing.language)}</p>
              <div className="flex items-start gap-1.5">
                <div className="min-w-0 flex-1">
                  <SavedQuantity printingId={printing.id} quantity={printing.quantity} label={label} />
                </div>
                <SavedWish printingId={printing.id} wish={printing.wish} label={label} />
              </div>
            </li>
          );
        })}
      </ul>
      {variant.printings.map((printing) => (
        <PrintingDetails key={printing.id} printing={printing} binders={card.binders} />
      ))}
      {editing ? (
        <div className="mt-5 rounded-lg bg-card p-4">
          <EditForm
            submitLabel="Guardar cambios"
            action={(data) => updateVariant(variant.id, readVariant(data))}
            onDone={() => setEditing(false)}
            onCancel={() => setEditing(false)}
          >
            <VariantFields
              region={card.region}
              defaults={variant}
              languages={variant.printings.map((p) => p.language)}
            />
          </EditForm>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" className="h-10 px-3" onClick={() => setEditing(true)}>
            Corregir variante
          </Button>
          <ActionButton action={() => setVariantExcluded(variant.id, !variant.excluded)}>
            {variant.excluded ? "Incluir variante" : "Excluir variante"}
          </ActionButton>
          {variant.manual && (
            <ActionButton
              variant="destructive"
              action={() => deleteVariant(variant.id)}
              onDone={({ cardDeleted }) => cardDeleted && router.push("/")}
            >
              Eliminar variante
            </ActionButton>
          )}
        </div>
      )}
    </section>
  );
}

export function CardActions({ card }: { card: CardDetail }) {
  const [open, setOpen] = useState<"variant" | "card" | null>(null);
  const close = () => setOpen(null);
  return (
    <section aria-label="Editar la carta" className="border-t border-border pt-5">
      {open === null && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-10 px-3" onClick={() => setOpen("variant")}>
            Agregar variante
          </Button>
          <Button variant="outline" className="h-10 px-3" onClick={() => setOpen("card")}>
            Corregir carta
          </Button>
          <ActionButton action={() => setCardExcluded(card.id, !card.excluded)}>
            {card.excluded ? "Incluir carta" : "Excluir carta"}
          </ActionButton>
        </div>
      )}
      {open === "variant" && (
        <div className="rounded-lg bg-card p-4">
          <h2 className="mb-3 text-lg font-semibold">Agregar variante</h2>
          <EditForm
            submitLabel="Agregar variante"
            action={(data) => addVariant(card.id, readVariant(data))}
            onDone={close}
            onCancel={close}
          >
            <VariantFields region={card.region} languages={card.editions.map((e) => e.language)} />
          </EditForm>
        </div>
      )}
      {open === "card" && (
        <div className="rounded-lg bg-card p-4">
          <h2 className="mb-3 text-lg font-semibold">Corregir carta</h2>
          <EditForm
            submitLabel="Guardar cambios"
            action={(data) =>
              updateCard(card.id, {
                number: String(data.get("number")),
                illustrator: String(data.get("illustrator")),
                names: Object.fromEntries(
                  card.editions.map((e) => [e.language, String(data.get(`name-${e.language}`))]),
                ),
              })
            }
            onDone={close}
            onCancel={close}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Número">
                <input name="number" required defaultValue={card.number} />
              </Field>
              <Field label="Ilustrador">
                <input name="illustrator" defaultValue={card.illustrator ?? ""} />
              </Field>
              {card.editions.map((e) => (
                <Field key={e.language} label={`Nombre en ${languageLabel(e.language).toLowerCase()}`}>
                  <input name={`name-${e.language}`} defaultValue={e.name ?? ""} />
                </Field>
              ))}
            </div>
          </EditForm>
        </div>
      )}
    </section>
  );
}
