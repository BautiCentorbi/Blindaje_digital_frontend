"use client";

import { useState } from "react";
import type { LogGroup } from "@/lib/api/log";
import { GuardNoteButton } from "./guard-note-button";
import { LogList } from "./log-list";

const filters: { label: string; group?: LogGroup }[] = [
  { label: "Todo" },
  { label: "Ingresos y egresos", group: "access" },
  { label: "Pedidos y respuestas", group: "requests" },
  { label: "Novedades", group: "notes" },
];

export function GuardLogView() {
  const [group, setGroup] = useState<LogGroup>();

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div>
        <GuardNoteButton className="w-full sm:w-auto" />
      </div>

      <div role="group" aria-label="Filtrar registros" className="flex flex-wrap gap-2">
        {filters.map((filter) => {
          const isActive = filter.group === group;
          return (
            <button
              key={filter.label}
              type="button"
              aria-pressed={isActive}
              onClick={() => setGroup(filter.group)}
              className={[
                "min-h-11 rounded-2xl border px-4 text-sm font-medium transition",
                isActive
                  ? "border-[#6D28D9] bg-[#6D28D9] text-white"
                  : "border-[#e4e4ea] bg-white text-[#4f4f59] hover:border-violet-200 hover:text-[#6D28D9]",
              ].join(" ")}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Con otra clave empieza de cero: no mezcla registros de dos filtros. */}
      <LogList key={group ?? "all"} group={group} />
    </section>
  );
}
