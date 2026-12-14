import Link from "next/link";
import { Suspense } from "react";
import { REGION_LABELS } from "@/catalog/labels";
import { CardTile } from "@/components/card-tile";
import { FilterBar } from "@/components/filter-bar";
import { ProgressStrip, ProgressText } from "@/components/progress";
import { getDb } from "@/db/app";
import { type Filters, filterOptions, filtersToQuery, NO_FILTERS, parseFilters } from "@/master-set/filters";
import { loadCatalog } from "@/master-set/load";
import { type Item, progressOf, selectMasterSet } from "@/master-set/select";

export default function CollectionPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <h1 className="pt-4 text-3xl font-bold sm:text-4xl">Master set de Eevee</h1>
      <Suspense fallback={<p className="py-8">Abriendo tu carpeta…</p>}>
        <Collection searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Collection({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  const catalog = await loadCatalog(getDb());
  if (catalog.length === 0) return <EmptyCatalog />;

  const options = filterOptions(catalog);
  const filters = parseFilters(params, options);
  const view = selectMasterSet(catalog, filters);
  const narrowed = filtersToQuery({ ...filters, status: null, masterSet: "distinct" }) !== "";

  return (
    <>
      <section aria-label="Progreso" className="mt-3">
        <p className="mb-2 text-lg font-medium">
          Tienes <ProgressText progress={view.overall} />
        </p>
        <ProgressStrip items={view.everything} />
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          El total corresponde a tu catálogo. Si falta una carta,{" "}
          <Link href="/agregar" className="underline underline-offset-4">
            agrégala
          </Link>
          .
        </p>
      </section>

      <section aria-label="Filtros" className="mt-6">
        <FilterBar filters={filters} options={options} />
        {narrowed && (
          <p className="mt-4 text-lg font-medium">
            De esta selección tienes <ProgressText progress={view.selection} />
          </p>
        )}
      </section>

      {view.items.length === 0 ? (
        <NoResults filters={filters} />
      ) : (
        <Binder items={view.items} selected={view.selected} />
      )}
    </>
  );
}

/** Agrupa por serie: casi todas las expansiones tienen un solo Eevee. */
function Binder({ items, selected }: { items: Item[]; selected: Item[] }) {
  const bySeries = Map.groupBy(items, (item) => item.variant.series.key);
  const totals = Map.groupBy(selected, (item) => item.variant.series.key);
  return [...bySeries].map(([key, seriesItems]) => {
    const { series, region } = seriesItems[0].variant;
    return (
      <section key={key} aria-labelledby={key} className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-border pb-2">
          <h2 id={key} className="text-xl font-semibold">
            {series.name}
          </h2>
          <p className="text-sm text-muted-foreground">
            {REGION_LABELS[region]}.{" "}
            <ProgressText progress={progressOf(totals.get(key)!)} />
          </p>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
          {seriesItems.map(({ key, variant, printing, ownedLanguages }) => (
            <CardTile
              key={key}
              cardId={variant.cardId}
              printingId={printing.id}
              quantity={printing.quantity}
              name={printing.name ?? variant.printings.find((p) => p.name)?.name ?? "Eevee"}
              setName={variant.set.name}
              number={variant.number}
              title={variant.title}
              language={printing.language}
              imageUrl={printing.imageUrl}
              otherLanguages={ownedLanguages.filter((l) => l !== printing.language)}
            />
          ))}
        </ul>
      </section>
    );
  });
}

function NoResults({ filters }: { filters: Filters }) {
  return (
    <div className="mt-10 max-w-prose">
      <h2 className="text-xl font-semibold">Ninguna carta cumple estos filtros</h2>
      <p className="mt-1">
        {filters.status === "owned"
          ? "Todavía no tienes cartas de esta selección."
          : filters.status === "missing"
            ? "Tienes todas las cartas de esta selección."
            : "Prueba con otra combinación."}
      </p>
      <Link
        href={`/${filtersToQuery({ ...filters, ...NO_FILTERS })}`}
        className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4"
      >
        Ver todas las cartas
      </Link>
    </div>
  );
}

function EmptyCatalog() {
  return (
    <div className="mt-8 max-w-prose">
      <h2 className="text-xl font-semibold">Tu catálogo está vacío</h2>
      <p className="mt-1">
        Importa las cartas de Eevee con{" "}
        <code className="rounded bg-muted px-1.5 py-0.5">pnpm catalog:import</code> y recarga esta
        página.
      </p>
    </div>
  );
}
