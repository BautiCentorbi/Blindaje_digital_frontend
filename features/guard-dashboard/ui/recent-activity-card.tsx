"use client";

import Link from "next/link";
import { LogRow } from "@/features/guard-log/ui/log-row";
import { useLiveLog } from "@/features/guard-log/use-live-log";

const MAX_ENTRIES = 5;

export function RecentActivityCard() {
  const { entries, isLoading, error } = useLiveLog();

  return (
    <article className="rounded-[28px] border border-[#e7e7ee] bg-white p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)] xl:col-span-2">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#6D28D9]">Bitácora</p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[#18181b]">
            Últimos movimientos
          </h3>
        </div>

        <Link
          href="/guardia/bitacora"
          className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-[#6D28D9] transition hover:text-violet-800"
        >
          Ver bitácora
        </Link>
      </div>

      {entries.length > 0 ? (
        <ul className="mt-2 divide-y divide-[#efeff4]">
          {entries.slice(0, MAX_ENTRIES).map((entry) => (
            <LogRow key={entry.id} entry={entry} />
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-[#666670]">
          {error ??
            (isLoading ? "Cargando registros..." : "Todavía no hay registros.")}
        </p>
      )}
    </article>
  );
}
