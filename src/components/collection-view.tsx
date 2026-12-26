"use client";

import { SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { REGION_LABELS } from "@/catalog/labels";
import type { Region } from "@/db/schema";
import { type Filters, hasStatus, SEARCH_PARAM } from "@/master-set/filters";
import { matchesQuery, parseQuery } from "@/master-set/search";
import { progressOf } from "@/master-set/select";
import { CardTile, type CardTileProps } from "./card-tile";
import { rememberCollectionView } from "./collection-link";
import { ProgressText } from "./progress";

export type Tile = {
  key: string;
  card: CardTileProps;
  owned: boolean;
  copies: number;
  wished: boolean;
  region: Region;
  series: { key: string; name: string };
  searchText: string;
};

type Props = {
  /** Lo que cumple los filtros, sin aplicar el de estado ni la búsqueda. */
  tiles: Tile[];
  status: Filters["status"];
  /** Si algún filtro, además de la búsqueda, acota la selección. */
  narrowed: boolean;
  initialQuery: string;
  /** Dirección para ver todo, sin filtros ni búsqueda. */
  resetHref: string;
  filterBar: ReactNode;
};

/** La búsqueda se filtra aquí, sin volver al servidor, y queda en la dirección (?q=). */
export function CollectionView({ tiles, status, narrowed, initialQuery, resetHref, filterBar }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const deferredQuery = useDeferredValue(query);
  const terms = useMemo(() => parseQuery(deferredQuery), [deferredQuery]);
  const input = useRef<HTMLInputElement>(null);

  const found = useMemo(
    () => tiles.filter((tile) => matchesQuery(tile.searchText, terms)),
    [tiles, terms],
  );
  const shown = found.filter((tile) => hasStatus(tile, status));

  const search = (value: string) => {
    setQuery(value);
    const params = new URLSearchParams(window.location.search);
    if (value.trim()) params.set(SEARCH_PARAM, value);
    else params.delete(SEARCH_PARAM);
    const search = params.size ? `?${params}` : "";
    window.history.replaceState(null, "", `${window.location.pathname}${search}`);
    rememberCollectionView(search);
  };

  // "/" lleva al buscador; escribir fuera de un campo, por ejemplo tras marcar una carta, también.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const box = input.current;
      if (!box || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "/") event.preventDefault();
      else if (event.key.length !== 1 || event.key === " ") return;
      box.focus();
      box.select();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <section aria-label="Filtros" className="mt-6">
        <div role="search" className="relative mb-4 max-w-xl">
          <label htmlFor="buscar" className="text-sm font-medium">
            Buscar
            <span className="ml-2 hidden font-normal text-muted-foreground sm:inline">
              atajo <kbd className="rounded border border-border px-1 font-sans">/</kbd>
            </span>
          </label>
          <div className="relative mt-1">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              ref={input}
              id="buscar"
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Expansión, código, número, ilustrador…"
              aria-describedby="buscar-ayuda"
              value={query}
              onChange={(event) => search(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && query) {
                  event.preventDefault();
                  search("");
                } else if (event.key === "Escape" || event.key === "Enter") {
                  event.currentTarget.blur();
                }
              }}
              className="pr-10 pl-8"
            />
            {query && (
              <button
                type="button"
                aria-label="Borrar búsqueda"
                onClick={() => {
                  search("");
                  input.current?.focus();
                }}
                className="absolute top-0 right-0 flex size-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-4" />
              </button>
            )}
          </div>
          <p id="buscar-ayuda" className="mt-1 text-sm text-muted-foreground">
            Por ejemplo: <span className="font-medium">neo 49</span>,{" "}
            <span className="font-medium">mcdonalds 2024 es</span>,{" "}
            <span className="font-medium">japon promo</span>.
          </p>
        </div>

        {filterBar}

        <p aria-live="polite" className="mt-4 text-lg font-medium empty:hidden">
          {(narrowed || terms.length > 0) && (
            <>
              De esta selección tienes <ProgressText progress={progressOf(found)} />
            </>
          )}
        </p>
      </section>

      {shown.length === 0 ? (
        <NoResults status={status} searching={terms.length > 0} onClear={() => search("")} resetHref={resetHref} />
      ) : (
        <Binder tiles={shown} counted={found} />
      )}
    </>
  );
}

/** Agrupa por serie: casi todas las expansiones tienen un solo Eevee. */
function Binder({ tiles, counted }: { tiles: Tile[]; counted: Tile[] }) {
  const totals = Map.groupBy(counted, (tile) => tile.series.key);
  return [...Map.groupBy(tiles, (tile) => tile.series.key)].map(([key, group]) => (
    <section key={key} aria-labelledby={key} className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-border pb-2">
        <h2 id={key} className="text-xl font-semibold">
          {group[0].series.name}
        </h2>
        <p className="text-sm text-muted-foreground">
          {REGION_LABELS[group[0].region]}. <ProgressText progress={progressOf(totals.get(key)!)} />
        </p>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
        {group.map((tile) => (
          <CardTile key={tile.key} {...tile.card} />
        ))}
      </ul>
    </section>
  ));
}

function NoResults(props: {
  status: Filters["status"];
  searching: boolean;
  onClear: () => void;
  resetHref: string;
}) {
  return (
    <div className="mt-10 max-w-prose">
      <h2 className="text-xl font-semibold">
        {props.searching ? "Ninguna carta coincide con la búsqueda" : "Ninguna carta cumple estos filtros"}
      </h2>
      <p className="mt-1">
        {props.status === "owned"
          ? "Todavía no tienes cartas de esta selección."
          : props.status === "missing"
            ? "Tienes todas las cartas de esta selección."
            : props.status === "repeated"
              ? "No tienes más de una copia de ninguna carta de esta selección."
              : props.status === "wished"
                ? "Tu lista de deseos no tiene cartas de esta selección. Usa la estrella de cada carta."
            : props.searching
              ? "Revisa lo escrito o prueba con menos palabras."
              : "Prueba con otra combinación."}
      </p>
      <div className="mt-3 flex flex-wrap gap-x-6">
        {props.searching && (
          <button
            type="button"
            onClick={props.onClear}
            className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            Borrar búsqueda
          </button>
        )}
        <Link
          href={props.resetHref}
          onClick={props.onClear}
          className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          Ver todas las cartas
        </Link>
      </div>
    </div>
  );
}
