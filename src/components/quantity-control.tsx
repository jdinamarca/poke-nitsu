"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { setQuantity } from "@/app/actions";

/** Cantidad que cambia al instante y vuelve a su valor si no se pudo guardar. */
export function useQuantity(printingId: number, saved: number) {
  const [quantity, setOptimistic] = useOptimistic(saved);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const change = (next: number) =>
    startTransition(async () => {
      setError(null);
      setOptimistic(next);
      let failure: string | null = null;
      try {
        const result = await setQuantity(printingId, next);
        if (!result.ok) failure = result.error;
      } catch {
        failure = "No se guardó. Comprueba que la aplicación siga abierta y reintenta.";
      }
      if (failure) startTransition(() => setError(failure));
    });
  return { quantity, change, error };
}

type Props = {
  quantity: number;
  /** Para lectores de pantalla: "Eevee 125, Normal, inglés". */
  label: string;
  onChange: (quantity: number) => void;
};

export function QuantityControl({ quantity, label, onChange }: Props) {
  if (quantity === 0) {
    return (
      <button
        type="button"
        aria-label={`Marcar ${label}`}
        onClick={() => onChange(1)}
        className="h-10 w-full rounded-md border border-input bg-card text-sm font-medium hover:border-primary hover:text-primary"
      >
        La tengo
      </button>
    );
  }
  const step =
    "flex h-full w-10 shrink-0 items-center justify-center rounded-md hover:bg-primary hover:text-primary-foreground";
  return (
    <div
      role="group"
      aria-label={`Copias de ${label}`}
      className="flex h-10 w-full items-center justify-between rounded-md bg-accent text-accent-foreground"
    >
      <button
        type="button"
        className={step}
        aria-label={quantity === 1 ? "Quitar la copia" : "Quitar una copia"}
        onClick={() => onChange(quantity - 1)}
      >
        <MinusIcon className="size-4" />
      </button>
      <span aria-live="polite" className="text-sm font-semibold tabular-nums">
        {quantity}
        <span className="sr-only"> {quantity === 1 ? "copia" : "copias"}</span>
      </span>
      <button
        type="button"
        className={step}
        aria-label="Agregar una copia"
        onClick={() => onChange(quantity + 1)}
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  );
}

export function SavedQuantity({
  printingId,
  quantity: saved,
  label,
}: {
  printingId: number;
  quantity: number;
  label: string;
}) {
  const { quantity, change, error } = useQuantity(printingId, saved);
  return (
    <div>
      <QuantityControl quantity={quantity} label={label} onChange={change} />
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-1.5 text-sm leading-snug font-medium text-destructive">
      {children}
    </p>
  );
}
