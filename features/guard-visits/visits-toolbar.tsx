"use client";

import { Search } from "lucide-react";
import { fieldClass } from "@/shared/ui/field-class";
import { FilterChips } from "@/shared/ui/filter-chips";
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
    <div className="space-y-3 rounded-card bg-surface p-3 shadow-card sm:p-4">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          aria-label="Buscar visitas"
          value={searchTerm}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder="Nombre, DNI, patente o residencia"
          className={`${fieldClass} pl-11`}
        />
      </div>

      <FilterChips
        label="Filtrar visitas"
        options={visitFilters}
        active={activeFilter}
        onChange={onChangeFilter}
        counts={counts}
      />
    </div>
  );
}
