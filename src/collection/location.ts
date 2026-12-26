/** "Carpeta 1, página 3, bolsillo 5"; null si no se indicó la carpeta. */
export function formatLocation(copy: { binder: string | null; page: number | null; pocket: number | null }) {
  if (!copy.binder) return null;
  return [
    copy.binder,
    copy.page !== null && `página ${copy.page}`,
    copy.pocket !== null && `bolsillo ${copy.pocket}`,
  ]
    .filter(Boolean)
    .join(", ");
}
