import { readdir } from "node:fs/promises";
import path from "node:path";
import type { Region } from "@/db/schema";

/** Imágenes propias, fuera de git. Nombre: `region.expansión_número.idioma.ext`. */
export const IMAGES_DIR = path.join(process.cwd(), "data", "private", "images");

export const IMAGE_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

type Edition = { region: Region; setCode: string; number: string; language: string };

/** Archivos por edición. Se lee en cada carga para que una foto nueva aparezca al recargar. */
export async function listLocalImages(dir = IMAGES_DIR): Promise<Map<string, string>> {
  let files: string[];
  try {
    files = await readdir(/*turbopackIgnore: true*/ dir);
  } catch (error) {
    // La carpeta es opcional.
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Map();
    throw error;
  }
  return new Map(
    files
      .filter((file) => path.extname(file).toLowerCase() in IMAGE_TYPES)
      .map((file) => [path.parse(file).name, file]),
  );
}

/** Dirección de la imagen propia de una edición, o null si no hay. */
export function localImageUrl(
  images: Map<string, string>,
  { region, setCode, number, language }: Edition,
) {
  const file = images.get(`${region}.${setCode}_${number}.${language}`);
  return file ? `/imagenes/${encodeURIComponent(file)}` : null;
}
