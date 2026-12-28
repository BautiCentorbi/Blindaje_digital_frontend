import type { FrequentVisitor } from "@/lib/api/admin";
import { formatUnit } from "@/lib/units";
import { formatMoment } from "@/lib/visits";

/** Casas que se nombran por persona; el resto se cuenta. */
const SHOWN_RESIDENCES = 3;

function describeResidences(residences: FrequentVisitor["residences"]) {
  const names = residences.map(({ residence, unit }) =>
    unit ? `${formatUnit(unit)} (${residence})` : residence,
  );
  const rest = names.length - SHOWN_RESIDENCES;
  const shown = names.slice(0, SHOWN_RESIDENCES).join(", ");
  return rest > 0 ? `${shown} y ${rest} más` : shown;
}

type FrequentVisitorsProps = {
  visitors: FrequentVisitor[];
  hasMore: boolean;
  onSelect: (visitor: FrequentVisitor) => void;
};

export function FrequentVisitors({ visitors, hasMore, onSelect }: FrequentVisitorsProps) {
  return (
    <>
      <p className="mt-3 text-sm leading-6 text-[#666670]">
        Entraron 3 veces o más, como visitantes o acompañantes. Es solo informativo: cada
        visita sigue necesitando la aceptación de la casa.
      </p>

      {visitors.length === 0 ? (
        <p className="mt-4 text-sm font-medium text-[#1f1f24]">
          Nadie entró 3 veces o más en este período.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {visitors.map((visitor) => (
            <li key={visitor.document}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => onSelect(visitor)}
                className="block w-full wrap-anywhere rounded-2xl border border-[#e7e7ee] bg-white p-4 text-left transition hover:border-violet-300"
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="min-w-0 text-[15px] font-semibold text-[#18181b]">
                    {visitor.name}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-[#6D28D9]">
                    {visitor.entries} entradas
                  </span>
                </span>
                <span className="mt-1 block text-sm text-[#666670]">
                  DNI terminado en {visitor.document.slice(-3)} · Última:{" "}
                  {formatMoment(visitor.lastEntry)}
                </span>
                <span className="mt-1 block text-sm text-[#4f4f59]">
                  {describeResidences(visitor.residences)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {hasMore ? (
        <p className="mt-3 text-sm text-[#666670]">
          Hay más personas frecuentes: estas son las {visitors.length} con más entradas.
        </p>
      ) : null}
    </>
  );
}
