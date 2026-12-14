"use client";

import type { ActionResult } from "@/app/actions";
import { useAction } from "./action-button";
import { ErrorText } from "./quantity-control";
import { Button } from "./ui/button";

/** Formulario que conserva lo escrito si el servidor lo rechaza. */
export function EditForm<T>({
  action,
  onDone,
  onCancel,
  submitLabel,
  children,
}: {
  action: (data: FormData) => Promise<ActionResult<T>>;
  onDone: (value: T) => void;
  onCancel?: () => void;
  submitLabel: string;
  children: React.ReactNode;
}) {
  const { pending, error, submit } = useAction();
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        submit(() => action(data), onDone);
      }}
    >
      {children}
      {error && <ErrorText>{error}</ErrorText>}
      <div className="flex gap-3">
        <Button type="submit" className="h-10 px-4" disabled={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" className="h-10 px-3" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
