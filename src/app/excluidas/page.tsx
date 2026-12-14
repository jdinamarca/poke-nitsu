import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { REGION_LABELS } from "@/catalog/labels";
import { type ExcludedItem, listExcluded } from "@/collection/load";
import { IncludeButton } from "@/components/include-button";
import { getDb } from "@/db/app";

export const metadata: Metadata = { title: "Excluidas" };

export default function ExcludedPage() {
  return (
    <>
      <h1 className="pt-4 text-3xl font-bold">Excluidas</h1>
      <p className="mt-2 max-w-prose">
        No cuentan en ningún master set. Sus copias se conservan y vuelven a contar al incluirlas.
      </p>
      <Suspense fallback={<p className="py-8">Buscando las excluidas…</p>}>
        <Excluded />
      </Suspense>
    </>
  );
}

async function Excluded() {
  await connection();
  const items = await listExcluded(getDb());
  if (items.length === 0) {
    return <p className="mt-6">No hay nada excluido. Puedes excluir una carta desde su detalle.</p>;
  }
  // Primero lo que decidió el usuario.
  const sorted = items.toSorted((a, b) => Number(b.byUser) - Number(a.byUser));
  return (
    <ul className="mt-6 divide-y divide-border border-y border-border">
      {sorted.map((item) => (
        <li key={item.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <Link href={`/carta/${item.cardId}`} className="font-semibold hover:underline">
              {item.setName} {item.number}
            </Link>
            <p className="text-sm">{item.title}</p>
            <p className="text-sm text-muted-foreground">
              {REGION_LABELS[item.region]}. {reason(item)}
              {item.copies > 0 && ` ${item.copies === 1 ? "Tienes 1 copia." : `Tienes ${item.copies} copias.`}`}
            </p>
          </div>
          <IncludeButton kind={item.kind} id={item.id} />
        </li>
      ))}
    </ul>
  );
}

function reason(item: ExcludedItem) {
  if (item.misprint) return "Error de impresión.";
  return item.byUser ? "La excluiste tú." : "Excluida por tu CSV.";
}
