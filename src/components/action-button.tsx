"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/app/actions";
import { ErrorText } from "./quantity-control";
import { Button } from "./ui/button";

const CONNECTION_ERROR = "No se guardó. Comprueba que la aplicación siga abierta y reintenta.";

/** Ejecuta una acción del servidor y guarda su error para mostrarlo. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const submit = <T,>(action: () => Promise<ActionResult<T>>, onDone?: (value: T) => void) =>
    startTransition(async () => {
      setError(null);
      let result: ActionResult<T>;
      try {
        result = await action();
      } catch {
        result = { ok: false, error: CONNECTION_ERROR };
      }
      startTransition(() => {
        if (result.ok) onDone?.(result.value);
        else setError(result.error);
      });
    });
  return { pending, error, submit };
}

export function ActionButton<T>({
  action,
  onDone,
  children,
  variant = "outline",
}: {
  action: () => Promise<ActionResult<T>>;
  onDone?: (value: T) => void;
  children: React.ReactNode;
  variant?: "outline" | "destructive";
}) {
  const { pending, error, submit } = useAction();
  return (
    <div>
      <Button
        type="button"
        variant={variant}
        className="h-10 px-3"
        disabled={pending}
        onClick={() => submit(action, onDone)}
      >
        {children}
      </Button>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}
