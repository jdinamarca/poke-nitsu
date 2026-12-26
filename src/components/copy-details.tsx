"use client";

import { useState } from "react";
import { deleteCopy, saveCopy, setWish } from "@/app/actions";
import { languageLabel } from "@/catalog/labels";
import type { CardDetail } from "@/collection/load";
import { type Condition, CONDITIONS, type Currency, CURRENCIES } from "@/db/schema";
import { ActionButton } from "./action-button";
import { EditForm } from "./edit-form";
import { formatMoney } from "./money";
import { Button } from "./ui/button";
import { Field } from "./variant-fields";
import { PRIORITY_LABELS } from "./wish-button";

type Printing = CardDetail["variants"][number]["printings"][number];
type Copy = Printing["copies"][number];
type Wish = NonNullable<Printing["wish"]>;

export const CONDITION_LABELS: Record<Condition, string> = {
  nm: "Near Mint (NM)",
  lp: "Lightly Played (LP)",
  mp: "Moderately Played (MP)",
  hp: "Heavily Played (HP)",
  dmg: "Dañada (DMG)",
};
const GRADERS = ["PSA", "BGS", "CGC", "TAG", "ARS"];

/** "Near Mint (NM), PSA 10, $25.000, comprada el 1 dic 2026, Carpeta 1" */
function copySummary(copy: Copy) {
  return [
    copy.condition && CONDITION_LABELS[copy.condition],
    copy.grader && [copy.grader, copy.grade].filter(Boolean).join(" "),
    copy.price !== null && formatMoney(copy.price, copy.currency),
    copy.purchasedOn &&
      `comprada el ${new Date(`${copy.purchasedOn}T12:00:00`).toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" })}`,
    copy.location,
  ]
    .filter(Boolean)
    .join(", ");
}

const text = (data: FormData, name: string) => String(data.get(name) ?? "");
function price(data: FormData, name: string) {
  const value = text(data, name).trim().replace(",", ".");
  return value === "" ? null : Number(value);
}

/** Copias con sus detalles y el deseo de una impresión (variante e idioma). */
export function PrintingDetails({ printing }: { printing: Printing }) {
  const [editing, setEditing] = useState<number | "new" | "wish" | null>(null);
  const close = () => setEditing(null);
  const undescribed = Math.max(printing.quantity - printing.copies.length, 0);
  if (printing.quantity === 0 && !printing.wish) return null;

  return (
    <div className="mt-4 rounded-lg bg-card p-4">
      <h3 className="font-semibold">{languageLabel(printing.language)}</h3>

      {printing.quantity > 0 && (
        <ol className="mt-2 space-y-2">
          {printing.copies.map((copy, index) => (
            <li key={copy.id}>
              {editing === copy.id ? (
                <CopyForm printing={printing} copy={copy} onDone={close} />
              ) : (
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <p className="text-sm">
                    <span className="font-medium">Copia {index + 1}:</span>{" "}
                    {copySummary(copy) || "sin datos"}
                    {copy.notes && <span className="block text-muted-foreground">{copy.notes}</span>}
                  </p>
                  <Button variant="link" className="h-10 px-0" onClick={() => setEditing(copy.id)}>
                    Editar
                  </Button>
                  <ActionButton variant="destructive" action={() => deleteCopy(copy.id)}>
                    Eliminar copia
                  </ActionButton>
                </div>
              )}
            </li>
          ))}
          {undescribed > 0 && editing !== "new" && (
            <li className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <span>
                {undescribed === 1
                  ? `Copia ${printing.copies.length + 1}: sin detalles.`
                  : `${undescribed} copias sin detalles.`}
              </span>
              <Button variant="link" className="h-10 px-0" onClick={() => setEditing("new")}>
                Agregar detalles
              </Button>
            </li>
          )}
        </ol>
      )}
      {editing === "new" && <CopyForm printing={printing} onDone={close} />}
      {printing.quantity > 0 && undescribed === 0 && editing !== "new" && (
        <Button variant="outline" className="mt-2 h-10 px-3" onClick={() => setEditing("new")}>
          Agregar otra copia con detalles
        </Button>
      )}

      {printing.wish && (
        <div className="mt-3 border-t border-border pt-3">
          {editing === "wish" ? (
            <WishForm printing={printing} wish={printing.wish} onDone={close} />
          ) : (
            <div className="flex flex-wrap items-baseline gap-x-3">
              <p className="text-sm">
                <span className="font-medium">En tu lista de deseos:</span> prioridad{" "}
                {PRIORITY_LABELS[printing.wish.priority]}
                {printing.wish.maxPrice !== null &&
                  `, hasta ${formatMoney(printing.wish.maxPrice, printing.wish.currency)}`}
                {printing.wish.note && <span className="block text-muted-foreground">{printing.wish.note}</span>}
              </p>
              <Button variant="link" className="h-10 px-0" onClick={() => setEditing("wish")}>
                Editar deseo
              </Button>
              <ActionButton action={() => setWish(printing.id, null)}>Quitar de deseos</ActionButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CurrencySelect({ name, value }: { name: string; value: Currency }) {
  return (
    <select name={name} defaultValue={value} aria-label="Moneda" className="w-24 shrink-0">
      {CURRENCIES.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </select>
  );
}

function CopyForm({ printing, copy, onDone }: { printing: Printing; copy?: Copy; onDone: () => void }) {
  return (
    <div className="mt-2 rounded-md border border-border p-3">
      <EditForm
        submitLabel={copy ? "Guardar copia" : "Agregar detalles"}
        action={(data) =>
          saveCopy(printing.id, copy?.id ?? null, {
            condition: (text(data, "condition") || null) as Condition | null,
            grader: text(data, "grader"),
            grade: text(data, "grade"),
            price: price(data, "price"),
            currency: text(data, "currency") as Currency,
            purchasedOn: text(data, "purchasedOn") || null,
            location: text(data, "location"),
            notes: text(data, "notes"),
          })
        }
        onDone={onDone}
        onCancel={onDone}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Condición">
            <select name="condition" defaultValue={copy?.condition ?? ""}>
              <option value="">Sin indicar</option>
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {CONDITION_LABELS[c]}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Gradeo">
              <input name="grader" list="graders" placeholder="PSA, BGS…" defaultValue={copy?.grader ?? ""} />
              <datalist id="graders">
                {GRADERS.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </Field>
            <Field label="Nota del gradeo">
              <input name="grade" placeholder="10" defaultValue={copy?.grade ?? ""} />
            </Field>
          </div>
          <Field label="Precio de compra">
            <span className="flex gap-2">
              <input name="price" inputMode="decimal" defaultValue={copy?.price ?? ""} />
              <CurrencySelect name="currency" value={copy?.currency ?? "CLP"} />
            </span>
          </Field>
          <Field label="Fecha de compra">
            <input name="purchasedOn" type="date" defaultValue={copy?.purchasedOn ?? ""} />
          </Field>
          <Field label="Dónde está" hint="Por ejemplo: Carpeta 1, página 3">
            <input name="location" defaultValue={copy?.location ?? ""} />
          </Field>
          <Field label="Notas">
            <input name="notes" defaultValue={copy?.notes ?? ""} />
          </Field>
        </div>
      </EditForm>
    </div>
  );
}

function WishForm({ printing, wish, onDone }: { printing: Printing; wish: Wish; onDone: () => void }) {
  return (
    <EditForm
      submitLabel="Guardar deseo"
      action={(data) =>
        setWish(printing.id, {
          priority: Number(text(data, "priority")),
          maxPrice: price(data, "maxPrice"),
          currency: text(data, "currency") as Currency,
          note: text(data, "note"),
        })
      }
      onDone={onDone}
      onCancel={onDone}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Prioridad">
          <select name="priority" defaultValue={wish.priority}>
            {[1, 2, 3].map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p][0].toUpperCase() + PRIORITY_LABELS[p].slice(1)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Precio máximo">
          <span className="flex gap-2">
            <input name="maxPrice" inputMode="decimal" defaultValue={wish.maxPrice ?? ""} />
            <CurrencySelect name="currency" value={wish.currency} />
          </span>
        </Field>
        <Field label="Nota">
          <input name="note" defaultValue={wish.note ?? ""} />
        </Field>
      </div>
    </EditForm>
  );
}
