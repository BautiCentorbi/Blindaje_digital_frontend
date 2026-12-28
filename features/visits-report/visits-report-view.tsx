"use client";

import { useEffect, useState } from "react";
import {
  fetchVisitsReport,
  REPORT_PERIODS,
  type FrequentVisitor,
  type ReportPeriod,
  type VisitsReport,
} from "@/lib/api/admin";
import { getErrorMessage } from "@/lib/api/client";
import { PanelCard } from "@/shared/ui/panel-card";
import { FrequentVisitors } from "./frequent-visitors";
import { ReportSummary } from "./report-summary";
import { VisitorVisitsDialog } from "./visitor-visits-dialog";

/** Cuánta gente entró en un período y quiénes vienen seguido. Solo consulta. */
export function VisitsReportView() {
  const [days, setDays] = useState<ReportPeriod>(30);
  const [result, setResult] = useState<{
    days: ReportPeriod;
    report?: VisitsReport;
    error?: string;
  } | null>(null);
  const [selected, setSelected] = useState<FrequentVisitor | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchVisitsReport(days)
      .then((report) => {
        if (active) setResult({ days, report });
      })
      .catch((cause) => {
        if (active) setResult({ days, error: getErrorMessage(cause) });
      });
    return () => {
      active = false;
    };
  }, [days, attempt]);

  // Lo de otro período no se muestra con el nombre del elegido.
  const current = result?.days === days ? result : null;

  return (
    <>
      <section className="space-y-4 lg:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
            Reporte de visitas
          </h2>
          <div role="group" aria-label="Período" className="flex flex-wrap gap-2">
            {REPORT_PERIODS.map((period) => (
              <button
                key={period}
                type="button"
                aria-pressed={days === period}
                onClick={() => setDays(period)}
                className={[
                  "min-h-11 rounded-2xl border px-4 text-sm font-medium transition",
                  days === period
                    ? "border-violet-200 bg-violet-50 text-[#6D28D9]"
                    : "border-[#e4e4ea] bg-white text-[#4f4f59] hover:border-violet-200 hover:text-[#6D28D9]",
                ].join(" ")}
              >
                {period} días
              </button>
            ))}
          </div>
        </div>

        {current?.error ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm font-medium text-red-700">
              {current.error}
            </p>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setAttempt((value) => value + 1);
              }}
              className="min-h-11 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
            >
              Reintentar
            </button>
          </div>
        ) : current?.report ? (
          <>
            <PanelCard eyebrow="Movimiento" title={`Últimos ${days} días`}>
              <ReportSummary report={current.report} />
            </PanelCard>
            <PanelCard eyebrow="Frecuentes" title="Quiénes vienen seguido">
              <FrequentVisitors
                visitors={current.report.frequent}
                hasMore={current.report.hasMoreFrequent}
                onSelect={setSelected}
              />
            </PanelCard>
          </>
        ) : (
          <p role="status" className="text-sm text-[#666670]">
            Cargando el reporte...
          </p>
        )}
      </section>

      {selected ? (
        <VisitorVisitsDialog
          visitor={selected}
          days={days}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </>
  );
}
