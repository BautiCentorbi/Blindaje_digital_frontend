"use client";

import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { fetchResidents, type ResidentOption } from "@/lib/api/visits";
import { formatUnit } from "@/lib/units";
import { buttonClass } from "@/shared/ui/button-class";

export const residenceName = ({ fullName, unit }: ResidentOption) =>
  unit ? `${formatUnit(unit)} · ${fullName}` : fullName;

/** Las residencias del barrio, para elegir a una; se piden recién cuando hacen falta. */
export function useResidents(isNeeded = true) {
  const [residents, setResidents] = useState<ResidentOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isNeeded) return;
    let active = true;
    fetchResidents()
      .then((list) => {
        if (!active) return;
        setResidents(list);
        setError(null);
      })
      // Sin la lista se puede escribir igual a todas.
      .catch((cause) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isNeeded, attempt]);

  function retry() {
    setError(null);
    setIsLoading(true);
    setAttempt((current) => current + 1);
  }

  return { residents, isLoading, error, retry };
}

type ResidenceSelectProps = Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  "children"
> &
  ReturnType<typeof useResidents> & {
    /** Qué dice la opción sin residencia. */
    emptyLabel: string;
  };

export function ResidenceSelect({
  residents,
  isLoading,
  error,
  retry,
  emptyLabel,
  ...props
}: ResidenceSelectProps) {
  return (
    <>
      <select {...props}>
        <option value="">{emptyLabel}</option>
        {residents.map((resident) => (
          <option key={resident.id} value={resident.id}>
            {residenceName(resident)}
          </option>
        ))}
      </select>
      {isLoading ? (
        <p role="status" className="text-sm text-muted">
          Cargando residencias...
        </p>
      ) : null}
      {error ? (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm font-semibold text-no">
            No se pudieron cargar las residencias. {error}
          </p>
          <button
            type="button"
            onClick={retry}
            className={buttonClass("secondary", "", "sm")}
          >
            Reintentar
          </button>
        </div>
      ) : null}
    </>
  );
}
