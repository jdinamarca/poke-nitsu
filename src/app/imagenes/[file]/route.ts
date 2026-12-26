import { readFile } from "node:fs/promises";
import path from "node:path";
import { IMAGE_TYPES, IMAGES_DIR, listLocalImages } from "@/images/local";

export async function GET(_request: Request, { params }: RouteContext<"/imagenes/[file]">) {
  const { file } = await params;
  // Solo se entrega lo que está en la lista: así la dirección no puede salir de la carpeta.
  if (![...(await listLocalImages()).values()].includes(file)) {
    return new Response(null, { status: 404 });
  }
  return new Response(new Uint8Array(await readFile(/*turbopackIgnore: true*/ path.join(IMAGES_DIR, file))), {
    headers: {
      "Content-Type": IMAGE_TYPES[path.extname(file).toLowerCase()],
      // Una foto puede reemplazarse conservando el nombre.
      "Cache-Control": "no-cache",
    },
  });
}
