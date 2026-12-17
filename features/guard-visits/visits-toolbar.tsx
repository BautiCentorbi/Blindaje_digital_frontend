"use client";

import { visitFilters, type VisitFilter } from "./visit-filters";

type VisitsToolbarProps = {
  activeFilter: VisitFilter;
  searchTerm: string;
  onChangeFilter: (filter: VisitFilter) => void;
  onChangeSearch: (value: string) => void;
  /** Solo de las abiertas: de las cerradas se cargan las recientes. */
  counts: Partial<Record<VisitFilter, number>>;
};

export function VisitsToolbar({
  activeFilter,
  searchTerm,
  onChangeFilter,
  onChangeSearch,
  counts,
}: VisitsToolbarProps) {
  return (
    <div className="rounded-[28px] border border-[#e7e7ee] bg-white p-4 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
      <div className="flex flex-col gap-3">
        <input
          type="search"
          aria-label="Buscar visitas"
          value={searchTerm}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder="Nombre, DNI, patente o residencia"
          className="h-12 w-full rounded-2xl border border-[#dddde6] bg-white px-4 text-base text-[#1f1f24] outline-none transition placeholder:text-[#75757f] focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
        />

        <div role="group" aria-label="Filtrar visitas" className="flex flex-wrap gap-2">
          {visitFilters.map((filter) => {
            const isActive = activeFilter === filter.value;

            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => onChangeFilter(filter.value)}
                className={[
                  "inline-flex min-h-11 items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-medium transition",
                  isActive
                    ? "border-violet-200 bg-violet-50 text-[#6D28D9]"
                    : "border-[#e4e4ea] bg-white text-[#4f4f59] hover:border-violet-200 hover:text-[#6D28D9]",
                ].join(" ")}
              >
                <span>{filter.label}</span>
                {counts[filter.value] === undefined ? null : (
                <span
                  className={[
                    "rounded-full px-2 py-0.5 text-xs",
                    isActive
                      ? "bg-white text-[#6D28D9]"
                      : "bg-[#f4f4f8] text-[#6d6d77]",
                  ].join(" ")}
                >
                  {counts[filter.value]}
                </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}