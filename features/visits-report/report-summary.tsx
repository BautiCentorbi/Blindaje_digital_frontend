import type { ReportTotals, VisitsReport } from "@/lib/api/admin";

const COUNTS: [key: Exclude<keyof ReportTotals, "responseSeconds">, label: string][] = [
  ["visits", "Visitas que entraron"],
  ["people", "Personas, con acompañantes"],
  ["rejected", "Pedidos y visitas rechazados"],
  ["unanswered", "Pedidos sin respuesta"],
  ["cancelled", "Visitas canceladas"],
];

const toMinutes = (seconds: number) => Math.round(seconds / 60);

const formatResponse = (seconds: number) =>
  toMinutes(seconds) === 0 ? "menos de 1 min" : `${toMinutes(seconds)} min`;

function compare(difference: number, days: number, unit = "") {
  const period = `en los ${days} días anteriores`;
  if (difference === 0) return `Igual que ${period}`;
  return `${Math.abs(difference)}${unit} ${difference > 0 ? "más" : "menos"} que ${period}`;
}

function compareResponse({ current, previous, days }: VisitsReport) {
  if (current.responseSeconds === null) {
    return "Sin pedidos de la guardia respondidos por las casas";
  }
  if (previous.responseSeconds === null) {
    return `Sin respuestas para comparar en los ${days} días anteriores`;
  }
  return compare(
    toMinutes(current.responseSeconds) - toMinutes(previous.responseSeconds),
    days,
    " min",
  );
}

/** Cada número con su comparación en palabras: más visitas no es ni bueno ni malo. */
export function ReportSummary({ report }: { report: VisitsReport }) {
  const { current, previous, days } = report;
  const facts = [
    ...COUNTS.map(([key, label]) => ({
      label,
      value: String(current[key]),
      comparison: compare(current[key] - previous[key], days),
    })),
    {
      label: "Tiempo promedio de respuesta de las casas",
      value:
        current.responseSeconds === null
          ? "—"
          : formatResponse(current.responseSeconds),
      comparison: compareResponse(report),
    },
  ];

  return (
    <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {facts.map(({ label, value, comparison }) => (
        <div key={label} className="rounded-2xl border border-[#efeff4] bg-[#fafafe] p-4">
          <dt className="text-sm text-[#4f4f59]">{label}</dt>
          <dd className="mt-2">
            <span className="block text-3xl font-semibold tabular-nums tracking-[-0.03em] text-[#18181b]">
              {value}
            </span>
            <span className="mt-1 block text-sm text-[#666670]">{comparison}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
