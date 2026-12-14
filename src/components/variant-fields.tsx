import { languageLabel, SIZE_LABELS, TYPE_LABELS } from "@/catalog/labels";
import { LANGUAGES } from "@/catalog/tcgdex/languages";
import { VARIANT_SIZES, VARIANT_TYPES, type VariantAttributes } from "@/catalog/variant";
import type { VariantInput } from "@/collection/manual";
import type { Region } from "@/db/schema";

const readable = (slug: string | null) => slug?.replaceAll("-", " ") ?? "";
const splitList = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <span className="mt-1 block font-normal">{children}</span>
      {hint && <span className="mt-1 block font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function VariantFields({
  region,
  defaults,
  languages,
}: {
  region: Region;
  defaults?: VariantAttributes & { misprint: boolean };
  languages: string[];
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Acabado">
          <select name="type" defaultValue={defaults?.type}>
            {VARIANT_TYPES.map((type) => (
              <option key={type} value={type}>
                {TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tamaño">
          <select name="size" defaultValue={defaults?.size}>
            {VARIANT_SIZES.map((size) => (
              <option key={size} value={size}>
                {SIZE_LABELS[size]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Patrón" hint="Por ejemplo, pokeball, masterball o cosmos.">
          <input name="foil" defaultValue={readable(defaults?.foil ?? null)} />
        </Field>
        <Field label="Sellos" hint="Separados por comas. La 1.ª edición se escribe 1st edition.">
          <input name="stamps" defaultValue={defaults?.stamps.map(readable).join(", ")} />
        </Field>
        <Field label="Stickers" hint="Separados por comas.">
          <input name="stickers" defaultValue={defaults?.stickers.map(readable).join(", ")} />
        </Field>
        <Field label="Código e-Reader">
          <input name="ereaderCode" defaultValue={defaults?.ereaderCode ?? ""} />
        </Field>
        <Field label="Tirada" hint="Por ejemplo, unlimited.">
          <input name="subtype" defaultValue={readable(defaults?.subtype ?? null)} />
        </Field>
        <Field label="Otro detalle" hint="Solo si nada de lo anterior la distingue.">
          <input name="detail" defaultValue={readable(defaults?.detail ?? null)} />
        </Field>
      </div>
      <fieldset>
        <legend className="text-sm font-medium">Idiomas en que existe</legend>
        <div className="mt-1 flex flex-wrap gap-x-5">
          {LANGUAGES.filter((l) => l.region === region).map(({ code }) => (
            <label key={code} className="inline-flex min-h-10 items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="languages"
                value={code}
                defaultChecked={languages.includes(code)}
              />
              {languageLabel(code)}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="inline-flex min-h-10 items-center gap-2 text-sm">
        <input type="checkbox" name="misprint" defaultChecked={defaults?.misprint} />
        Es un error de impresión (no cuenta hasta que la incluyas)
      </label>
    </>
  );
}

export function readVariant(data: FormData): VariantInput {
  const read = (name: string) => String(data.get(name) ?? "");
  return {
    type: read("type") as VariantInput["type"],
    size: read("size") as VariantInput["size"],
    subtype: read("subtype"),
    foil: read("foil"),
    stamps: splitList(read("stamps")),
    stickers: splitList(read("stickers")),
    ereaderCode: read("ereaderCode"),
    detail: read("detail"),
    misprint: data.has("misprint"),
    languages: data.getAll("languages").map(String),
  };
}
