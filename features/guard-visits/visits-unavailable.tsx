"use client";

import { useState } from "react";
import { WifiOff } from "lucide-react";
import { buttonClass } from "@/shared/ui/button-class";
import { EmptyState } from "@/shared/ui/empty-state";
import { useGuardVisits } from "./guard-visits-provider";

/** La lista nunca llegó: no es lo mismo que no haber nadie. */
export function VisitsUnavailable() {
  const { getLatest, clearError } = useGuardVisits();
  return <RetryVisits getLatest={getLatest} clearError={clearError} />;
}

/** Lo mismo para quien tiene su propia lista, como la residencia. */
export function RetryVisits({
  getLatest,
  clearError,
}: {
  getLatest: () => Promise<unknown>;
  clearError: () => void;
}) {
  const [isBusy, setIsBusy] = useState(false);

  return (
    <div>
      <EmptyState icon={WifiOff} title="No pudimos cargar las visitas">
        Se vuelve a intentar sola cuando vuelva la conexión.
      </EmptyState>
      <button
        type="button"
        disabled={isBusy}
        onClick={async () => {
          setIsBusy(true);
          // Si esta vez llegó, el error de la primera carga ya no vale.
          await getLatest().then(clearError, () => {});
          setIsBusy(false);
        }}
        className={buttonClass("secondary", "mt-3 w-full sm:w-auto")}
      >
        {isBusy ? "Cargando..." : "Reintentar"}
      </button>
    </div>
  );
}
