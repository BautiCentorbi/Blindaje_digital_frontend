"use client";

import { useEffect, useState } from "react";
import { fetchResidentMovements, type ResidentMovement } from "@/lib/api/access";
import { getErrorMessage } from "@/lib/api/client";
import { connectRealtime } from "@/lib/api/realtime";
import { Users } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
import { PanelCard } from "@/shared/ui/panel-card";
import { SkeletonRows } from "@/shared/ui/skeleton";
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
    <PanelCard title="Movimientos de residentes">
      {error ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-no">
          {error}
        </p>
      ) : null}
      {movements === null && !error ? (
        <SkeletonRows label="Cargando movimientos..." />
      ) : null}
      {movements?.length === 0 ? (
        <EmptyState icon={Users} title="Todavía no hay">
          Se registran al leer el DNI de un residente.
        </EmptyState>
      ) : null}
      <ul className="mt-2 max-h-80 divide-y divide-line overflow-y-auto">
        {movements?.map((movement) => (
          <li key={movement.id} className="py-3 text-sm">
            <p className="wrap-anywhere font-semibold text-ink">
              {movement.fullName}
              {movement.unit ? `, ${formatUnit(movement.unit)}` : null}
            </p>
            <p className="mt-0.5 text-muted">
              {movement.direction === "ENTRY" ? "Ingresó" : "Salió"}{" "}
              {formatMoment(movement.occurredAt)}, registró{" "}
              {movement.registeredBy}
            </p>
          </li>
        ))}
      </ul>
    </PanelCard>
  );
}
