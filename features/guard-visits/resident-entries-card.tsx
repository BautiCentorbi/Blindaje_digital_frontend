"use client";

import { useEffect, useState } from "react";
import { fetchResidentEntries, type ResidentEntry } from "@/lib/api/access";
import { getErrorMessage } from "@/lib/api/client";
import { formatMoment } from "@/lib/visits";

/** Últimos ingresos de quienes viven en el barrio. Para recargar, cambiarle la key. */
export function ResidentEntriesCard() {
  const [entries, setEntries] = useState<ResidentEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchResidentEntries()
      .then(setEntries)
      .catch((cause) => setError(getErrorMessage(cause)));
  }, []);

  return (
    <div className="rounded-[28px] border border-[#e7e7ee] bg-white p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
      <h3 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
        Ingresos de residentes
      </h3>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {entries?.length === 0 ? (
        <p className="mt-2 text-sm leading-6 text-[#666670]">
          Todavía no hay. Se registran al leer el DNI de un residente.
        </p>
      ) : null}
      <ul className="mt-2 max-h-80 divide-y divide-[#efeff4] overflow-y-auto">
        {entries?.map((entry) => (
          <li key={entry.id} className="py-3 text-sm">
            <p className="font-medium text-[#1f1f24]">
              {entry.fullName}
              {entry.unit ? `, ${entry.unit}` : null}
            </p>
            <p className="mt-0.5 text-[#666670]">
              {formatMoment(entry.enteredAt)}, registró {entry.registeredBy}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
