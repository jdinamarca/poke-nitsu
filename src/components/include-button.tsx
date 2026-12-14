"use client";

import { setCardExcluded, setVariantExcluded } from "@/app/actions";
import type { ExcludedItem } from "@/collection/load";
import { ActionButton } from "./action-button";

export function IncludeButton({ kind, id }: Pick<ExcludedItem, "kind" | "id">) {
  return (
    <ActionButton
      action={() => (kind === "card" ? setCardExcluded(id, false) : setVariantExcluded(id, false))}
    >
      {kind === "card" ? "Incluir carta" : "Incluir variante"}
    </ActionButton>
  );
}
