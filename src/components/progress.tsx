import { percentage, type Item, type Progress } from "@/master-set/select";

const number = new Intl.NumberFormat("es-CL");

export function ProgressText({ progress }: { progress: Progress }) {
  return (
    <span className="tabular-nums">
      {number.format(progress.owned)} de {number.format(progress.total)} ({percentage(progress)} %)
    </span>
  );
}

/** Una marca por elemento del master set, en orden de aparición. */
export function ProgressStrip({ items }: { items: Item[] }) {
  if (items.length === 0) return null;
  const owned = items
    .map((item, index) => (item.owned ? `M${index} 0h1v1h-1z` : ""))
    .join("");
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${items.length} 1`}
      preserveAspectRatio="none"
      className="h-7 w-full rounded-sm bg-border"
    >
      <path d={owned} className="fill-primary" />
    </svg>
  );
}
