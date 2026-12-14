import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { loadSetChoices } from "@/collection/load";
import { AddCardForm } from "@/components/add-card-form";
import { getDb } from "@/db/app";

export const metadata: Metadata = { title: "Agregar carta" };

export default function AddCardPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="pt-4 text-3xl font-bold">Agregar carta</h1>
      <p className="mt-2 mb-6">
        Para una carta que no está en el catálogo. Si solo falta una variante, agrégala desde el
        detalle de la carta.
      </p>
      <Suspense fallback={<p>Cargando las expansiones…</p>}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  await connection();
  return <AddCardForm {...await loadSetChoices(getDb())} />;
}
