import Link from "next/link";
import { Suspense } from "react";
import { CollectionView, type Tile } from "@/components/collection-view";
import { FilterBar } from "@/components/filter-bar";
import { ProgressStrip, ProgressText } from "@/components/progress";
import { getDb } from "@/db/app";
import {
  filterOptions,
  filtersToQuery,
  NO_FILTERS,
  parseFilters,
  SEARCH_PARAM,
} from "@/master-set/filters";
import { loadCatalog } from "@/master-set/load";
import { type Item, selectMasterSet } from "@/master-set/select";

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

      <CollectionView
        tiles={view.selected.map(toTile)}
        status={filters.status}
        narrowed={narrowed}
        initialQuery={typeof params[SEARCH_PARAM] === "string" ? params[SEARCH_PARAM] : ""}
        resetHref={`/${filtersToQuery({ ...filters, ...NO_FILTERS })}`}
        filterBar={<FilterBar filters={filters} options={options} />}
      />
    </>
  );
}

function toTile({ key, variant, printing, owned, copies, ownedLanguages, searchText }: Item): Tile {
  return {
    key,
    owned,
    copies,
    region: variant.region,
    series: variant.series,
    searchText,
    card: {
      cardId: variant.cardId,
      printingId: printing.id,
      quantity: printing.quantity,
      name: printing.name ?? variant.printings.find((p) => p.name)?.name ?? "Eevee",
      setName: variant.set.name,
      number: variant.number,
      title: variant.title,
      language: printing.language,
      images: printing.images,
      otherLanguages: ownedLanguages.filter((l) => l !== printing.language),
    },
  };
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
