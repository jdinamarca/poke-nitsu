import type { Currency } from "@/db/schema";

const formats = new Map<string, Intl.NumberFormat>();

/** "$25.000", "US$12,50": en formato chileno, sin decimales si no los tiene. */
export function formatMoney(amount: number, currency: Currency) {
  const key = `${currency}${Number.isInteger(amount)}`;
  let format = formats.get(key);
  if (!format) {
    format = new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      minimumFractionDigits: 0,
    });
    formats.set(key, format);
  }
  return format.format(amount);
}
