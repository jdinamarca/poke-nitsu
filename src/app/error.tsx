"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="max-w-prose py-12">
      <h1 className="text-2xl font-semibold">No se pudo leer tu colección</h1>
      <p className="mt-2">
        Lo más probable es que la base de datos esté apagada. Enciéndela con{" "}
        <code className="rounded bg-muted px-1.5 py-0.5">docker compose up -d</code> y reintenta.
      </p>
      <Button className="mt-5 h-10 px-4" onClick={retry}>
        Reintentar
      </Button>
    </div>
  );
}
