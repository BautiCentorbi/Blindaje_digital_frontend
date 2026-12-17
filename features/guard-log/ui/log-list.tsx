"use client";

import type { LogEntry, LogGroup } from "@/lib/api/log";
import { useLiveLog } from "../use-live-log";
import { LogRow } from "./log-row";

const DAY_MS = 24 * 60 * 60_000;

function getDayLabel(iso: string) {
  const day = new Date(iso).toDateString();
  if (day === new Date().toDateString()) return "Hoy";
  if (day === new Date(Date.now() - DAY_MS).toDateString()) return "Ayer";
  return new Date(iso).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function groupByDay(entries: LogEntry[]) {
  const days: { label: string; entries: LogEntry[] }[] = [];
  for (const entry of entries) {
    const label = getDayLabel(entry.occurredAt);
    const current = days.at(-1);
    if (current?.label === label) current.entries.push(entry);
    else days.push({ label, entries: [entry] });
  }
  return days;
}

export function LogList({ group }: { group?: LogGroup }) {
  const { entries, hasMore, isLoading, isLive, error, loadMore } =
    useLiveLog(group);

  return (
    <div className="space-y-6">
      {!isLive ? (
        <p
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          Sin conexión en vivo. Reintentando: puede haber registros que todavía
          no ves.
        </p>
      ) : null}

      {groupByDay(entries).map((day) => (
        <div key={day.label}>
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b] first-letter:uppercase">
            {day.label}
          </h2>
          <ul className="mt-3 divide-y divide-[#efeff4] rounded-[24px] border border-[#e7e7ee] bg-white px-4">
            {day.entries.map((entry) => (
              <LogRow key={entry.id} entry={entry} />
            ))}
          </ul>
        </div>
      ))}

      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </p>
      ) : null}

      {entries.length === 0 && !error ? (
        <p className="rounded-[24px] border border-dashed border-[#dcdce5] bg-white p-6 text-sm text-[#666670]">
          {isLoading
            ? "Cargando registros..."
            : group === "notes"
              ? "Todavía no hay novedades."
              : "Todavía no hay registros. Cada pedido, respuesta, ingreso y egreso aparece acá solo."}
        </p>
      ) : null}

      {hasMore ? (
        <button
          type="button"
          onClick={loadMore}
          disabled={isLoading}
          className="min-h-12 w-full rounded-2xl border border-[#e4e4ea] bg-white px-5 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9] disabled:opacity-60"
        >
          {isLoading ? "Cargando..." : "Ver anteriores"}
        </button>
      ) : null}
    </div>
  );
}
