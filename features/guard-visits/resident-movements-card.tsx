"use client";

import { useEffect, useState } from "react";
import { fetchResidentMovements, type ResidentMovement } from "@/lib/api/access";
import { getErrorMessage } from "@/lib/api/client";
import { connectRealtime } from "@/lib/api/realtime";
import { formatUnit } from "@/lib/units";
import { formatMoment } from "@/lib/visits";

/** Últimos ingresos y egresos de quienes viven en el barrio, al día con los avisos en vivo. */
export function ResidentMovementsCard() {
  const [movements, setMovements] = useState<ResidentMovement[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function reload() {
      fetchResidentMovements()
        .then((next) => {
          setMovements(next);
          setError(null);
        })
        .catch((cause) => setError(getErrorMessage(cause)));
    }

    reload();
    return connectRealtime({
      onLog: ({ type }) => {
        if (type === "RESIDENT_ENTERED" || type === "RESIDENT_EXITED") reload();
      },
      onReady: reload,
      onDisconnect: () => {},
    });
  }, []);

  return (
    <div className="rounded-[28px] border border-[#e7e7ee] bg-white p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
      <h3 className="text-lg font-semibold tracking-[-0.02em] text-[#18181b]">
        Movimientos de residentes
      </h3>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {movements?.length === 0 ? (
        <p className="mt-2 text-sm leading-6 text-[#666670]">
          Todavía no hay. Se registran al leer el DNI de un residente.
        </p>
      ) : null}
      <ul className="mt-2 max-h-80 divide-y divide-[#efeff4] overflow-y-auto">
        {movements?.map((movement) => (
          <li key={movement.id} className="py-3 text-sm">
            <p className="font-medium text-[#1f1f24]">
              {movement.fullName}
              {movement.unit ? `, ${formatUnit(movement.unit)}` : null}
            </p>
            <p className="mt-0.5 text-[#666670]">
              {movement.direction === "ENTRY" ? "Ingresó" : "Salió"}{" "}
              {formatMoment(movement.occurredAt)}, registró{" "}
              {movement.registeredBy}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
