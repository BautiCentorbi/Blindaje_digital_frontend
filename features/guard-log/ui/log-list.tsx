"use client";

import type { LogEntry, LogGroup } from "@/lib/api/log";
import { NotebookPen } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadMoreButton } from "@/shared/ui/load-more-button";
import { Notice } from "@/shared/ui/notice";
import { SkeletonRows } from "@/shared/ui/skeleton";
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
        <Notice tone="offline">
          Sin conexión en vivo. Reintentando: puede haber registros que todavía
          no ves.
        </Notice>
      ) : null}

      {groupByDay(entries).map((day) => (
        <div key={day.label}>
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink first-letter:uppercase">
            {day.label}
          </h2>
          <ul className="mt-2 divide-y divide-line rounded-card bg-surface px-4 shadow-card">
            {day.entries.map((entry) => (
              <LogRow key={entry.id} entry={entry} />
            ))}
          </ul>
        </div>
      ))}

      {error ? <Notice tone="error">{error}</Notice> : null}

      {entries.length === 0 && !error ? (
        <div className="flow-root rounded-card bg-surface px-4 pb-4 shadow-card">
          {isLoading ? (
            <SkeletonRows label="Cargando registros..." rows={4} />
          ) : (
            <EmptyState
              icon={NotebookPen}
              title={
                group === "notes"
                  ? "Todavía no hay novedades."
                  : group === "accounts"
                    ? "Todavía no hay cambios de cuentas. Cada alta, suspensión, eliminación y clave nueva aparece acá."
                    : "Todavía no hay registros. Cada pedido, respuesta, ingreso y egreso aparece acá solo."
              }
            />
          )}
        </div>
      ) : null}

      {hasMore ? (
        <LoadMoreButton isLoading={isLoading} onClick={loadMore} />
      ) : null}
    </div>
  );
}
