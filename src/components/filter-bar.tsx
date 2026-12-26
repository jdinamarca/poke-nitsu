"use client";

import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useTransition } from "react";
import { languageLabel, REGION_LABELS } from "@/catalog/labels";
import {
  availableOptions,
  changeFilters,
  type FilterOptions,
  type Filters,
  filtersToQuery,
  NO_FILTERS,
  SEARCH_PARAM,
} from "@/master-set/filters";
import type { Region } from "@/db/schema";
import { rememberCollectionView } from "./collection-link";

const MASTER_SETS = [
  { value: "distinct", label: "Cartas distintas" },
  { value: "all", label: "Todos los idiomas" },
] as const;

export function FilterBar({ filters: saved, options }: { filters: Filters; options: FilterOptions }) {
  const router = useRouter();
  const [filters, setFilters] = useOptimistic(saved);
  const [pending, startTransition] = useTransition();
  // Con la búsqueda incluida: el buscador la cambia sin pasar por el servidor.
  useEffect(() => rememberCollectionView(window.location.search), [saved]);

  const apply = (change: Partial<Filters>) =>
    startTransition(() => {
      const next = changeFilters(filters, change, options);
      setFilters(next);
      const search = new URLSearchParams(window.location.search).get(SEARCH_PARAM);
      router.replace(`/${filtersToQuery(next, search)}`, { scroll: false });
    });

  const available = availableOptions(filters, options);
  const hasFilters = Object.keys(NO_FILTERS).some((key) => filters[key as keyof Filters]);

  return (
    <div aria-busy={pending}>
      <fieldset className="inline-flex rounded-lg bg-secondary p-1">
        <legend className="sr-only">Master set</legend>
        {MASTER_SETS.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-10 cursor-pointer items-center rounded-md px-3.5 text-sm font-semibold has-checked:bg-card has-focus-visible:outline-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name="master-set"
              className="sr-only"
              checked={filters.masterSet === value}
              onChange={() => apply({ masterSet: value })}
            />
            {label}
          </label>
        ))}
      </fieldset>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Select
          label="Región"
          all="Todas"
          value={filters.region}
          options={available.regions.map((r) => [r, REGION_LABELS[r]])}
          onChange={(region) => apply({ region: region as Filters["region"] })}
        />
        <Select
          label="Serie"
          all="Todas"
          value={filters.series}
          options={available.series.map((s) => [s.key, s.name, s.region])}
          onChange={(series) => apply({ series })}
        />
        <Select
          label="Expansión"
          all="Todas"
          value={filters.set}
          options={available.sets.map((s) => [s.key, s.name, s.region])}
          onChange={(set) => apply({ set })}
        />
        <Select
          label="Idioma"
          all="Todos"
          value={filters.language}
          options={available.languages.map((l) => [l.code, languageLabel(l.code)])}
          onChange={(language) => apply({ language })}
        />
        <Select
          label="Estado"
          all="Todas"
          value={filters.status}
          options={[
            ["owned", "Las tengo"],
            ["missing", "Me faltan"],
            ["repeated", "Repetidas"],
            ["wished", "En deseos"],
          ]}
          onChange={(status) => apply({ status: status as Filters["status"] })}
        />
        <Select
          label="Cameos"
          all="Sin cameos"
          value={filters.cameos}
          options={[
            ["with", "Con cameos"],
            ["only", "Solo cameos"],
          ]}
          onChange={(cameos) => apply({ cameos: cameos as Filters["cameos"] })}
        />
        {hasFilters && (
          <button
            type="button"
            onClick={() => apply(NO_FILTERS)}
            className="min-h-10 self-end justify-self-start text-sm font-medium underline underline-offset-4 lg:col-span-6"
          >
            Quitar filtros
          </button>
        )}
      </div>
    </div>
  );
}

function Select(props: {
  label: string;
  all: string;
  value: string | null;
  /** Con región, las opciones se agrupan por ella: hay nombres repetidos entre regiones. */
  options: [value: string, label: string, region?: Region][];
  onChange: (value: string | null) => void;
}) {
  return (
    <label className="block min-w-0 text-sm font-medium">
      {props.label}
      <select
        className="mt-1 font-normal"
        value={props.value ?? ""}
        onChange={(event) => props.onChange(event.target.value || null)}
      >
        <option value="">{props.all}</option>
        {[...Map.groupBy(props.options, ([, , region]) => region)].map(([region, group]) => {
          const items = group.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ));
          return region ? (
            <optgroup key={region} label={REGION_LABELS[region]}>
              {items}
            </optgroup>
          ) : (
            items
          );
        })}
      </select>
    </label>
  );
}
