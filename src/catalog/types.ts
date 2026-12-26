import type { Names, Region } from "@/db/schema";
import type { VariantAttributes } from "./variant";

/** Forma común a la que cada fuente convierte sus datos antes de guardarlos. */
export type CatalogCard = {
  region: Region;
  series: { code: string; names: Names };
  set: { code: string; names: Names; releaseDate: string | null };
  number: string;
  illustrator?: string | null;
  /** true: cameo. Ausente o false no quita una marca existente. */
  cameo?: boolean;
  editions: { language: string; name: string | null; imageUrl: string | null }[];
  variants: {
    attributes: VariantAttributes;
    languages: string[];
    misprint: boolean;
    /** undefined: la fuente no opina sobre si cuenta. */
    counts?: boolean;
  }[];
};
