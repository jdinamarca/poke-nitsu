"use client";

import { StarIcon } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { setWish } from "@/app/actions";
import type { Wish } from "@/master-set/load";
import { ErrorText } from "./quantity-control";

export const PRIORITY_LABELS: Record<number, string> = { 1: "alta", 2: "media", 3: "baja" };

/** Agrega o quita de la lista de deseos al instante; vuelve atrás si no se guardó. */
export function useWish(printingId: number, saved: Wish | null) {
  const [wish, setOptimistic] = useOptimistic(saved);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const toggle = () =>
    startTransition(async () => {
      setError(null);
      const next = wish ? null : { priority: 2, maxPrice: null, currency: "CLP" as const };
      setOptimistic(next);
      let failure: string | null = null;
      try {
        const result = await setWish(printingId, next && { ...next, note: null });
        if (!result.ok) failure = result.error;
      } catch {
        failure = "No se guardó. Comprueba que la aplicación siga abierta y reintenta.";
      }
      if (failure) startTransition(() => setError(failure));
    });
  return { wish, toggle, error };
}

export function WishToggle({
  wished,
  label,
  onToggle,
}: {
  wished: boolean;
  /** Para lectores de pantalla: "Eevee 125, Normal, inglés". */
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={wished}
      aria-label={`${label}: en la lista de deseos`}
      title={wished ? "Quitar de la lista de deseos" : "Agregar a la lista de deseos"}
      onClick={onToggle}
      className="flex size-10 shrink-0 items-center justify-center rounded-md border border-input bg-card text-muted-foreground hover:border-primary hover:text-primary aria-pressed:border-primary aria-pressed:text-primary"
    >
      <StarIcon className={wished ? "size-4 fill-current" : "size-4"} />
    </button>
  );
}

export function SavedWish({ printingId, wish: saved, label }: { printingId: number; wish: Wish | null; label: string }) {
  const { wish, toggle, error } = useWish(printingId, saved);
  return (
    <>
      <WishToggle wished={wish !== null} label={label} onToggle={toggle} />
      {error && <ErrorText>{error}</ErrorText>}
    </>
  );
}
