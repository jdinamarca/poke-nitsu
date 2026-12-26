"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addCard } from "@/app/actions";
import { REGION_LABELS } from "@/catalog/labels";
import type { SetChoices } from "@/collection/load";
import type { CardInput } from "@/collection/manual";
import type { Region } from "@/db/schema";
import { EditForm } from "./edit-form";
import { Field, readVariant, VariantFields } from "./variant-fields";

const NEW_SET = "new";
const DEFAULT_LANGUAGE: Record<Region, string> = { international: "en", japan: "ja", china: "zh-cn" };

export function AddCardForm({ sets, series }: SetChoices) {
  const router = useRouter();
  const [region, setRegion] = useState<Region>("international");
  const [setId, setSetId] = useState("");
  const read = (data: FormData): CardInput => {
    const text = (name: string) => String(data.get(name) ?? "");
    return {
      set:
        setId === NEW_SET
          ? {
              name: text("setName"),
              releaseDate: text("releaseDate") || null,
              seriesId: Number(text("seriesId")),
            }
          : { id: Number(setId) },
      number: text("number"),
      name: text("name"),
      cameo: data.has("cameo"),
      variant: readVariant(data),
    };
  };
  return (
    <EditForm
      submitLabel="Agregar carta"
      action={(data) => addCard(read(data))}
      onDone={(id) => router.push(`/carta/${id}`)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Región">
          <select
            value={region}
            onChange={(event) => {
              setRegion(event.target.value as Region);
              setSetId("");
            }}
          >
            {Object.entries(REGION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Expansión">
          <select required value={setId} onChange={(event) => setSetId(event.target.value)}>
            <option value="" disabled>
              Elige una
            </option>
            <option value={NEW_SET}>Crear una expansión nueva</option>
            {sets
              .filter((set) => set.region === region)
              .map((set) => (
                <option key={set.id} value={set.id}>
                  {set.name}
                  {set.year && ` (${set.year})`}
                </option>
              ))}
          </select>
        </Field>
        {setId === NEW_SET && (
          <>
            <Field label="Nombre de la expansión">
              <input name="setName" required />
            </Field>
            <Field label="Serie">
              <select name="seriesId" required>
                {series
                  .filter((item) => item.region === region)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Fecha de lanzamiento" hint="Opcional. Ordena la expansión en tu carpeta.">
              <input name="releaseDate" type="date" />
            </Field>
          </>
        )}
        <Field label="Número">
          <input name="number" required />
        </Field>
        <Field label="Nombre">
          <input name="name" required defaultValue="Eevee" />
        </Field>
      </div>
      <label className="flex min-h-10 items-center gap-2 text-sm font-medium">
        <input type="checkbox" name="cameo" />
        Cameo: Eevee aparece en la ilustración, pero no es el Pokémon de la carta
      </label>
      <h2 className="pt-2 text-lg font-semibold">Su primera variante</h2>
      <VariantFields key={region} region={region} languages={[DEFAULT_LANGUAGE[region]]} />
    </EditForm>
  );
}
