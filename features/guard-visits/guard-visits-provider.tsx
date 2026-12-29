"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { VisitItem } from "@/entities/visit/visit";
import {
  fetchVisits,
  registerEntry,
  registerExit,
  registerManualVisit,
  rejectVisit,
  type ManualVisitInput,
  type VehicleEntry,
} from "@/lib/api/visits";
import { isUnconfirmed } from "@/lib/api/client";
import { playChime } from "@/lib/chime";
import { useAuth } from "@/lib/auth/auth-context";
import { useLiveVisits } from "@/shared/hooks/use-live-visits";
import { buttonClass } from "@/shared/ui/button-class";

/** Al volver de una desconexión larga no se avisa lo que ya es viejo. */
const RECENT_MS = 60 * 60_000;

type GuardVisitsContextValue = {
  /** Todas las abiertas y las cerradas recientes; para las demás está la búsqueda. */
  visits: VisitItem[];
  /** Pide la lista al servidor: la de pantalla puede no haber cargado todavía. */
  getLatest: () => Promise<VisitItem[]>;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMore: () => void;
  isLive: boolean;
  /** Ya llegó la lista al menos una vez; hasta entonces no se sabe si hay alguien. */
  isLoaded: boolean;
  isLoading: boolean;
  /** Pedidos que la casa respondió, o que vencieron, y la guardia todavía no vio. */
  answeredIds: string[];
  dismissAnswer: (visitId: string) => void;
  /** Rechazos de los que no llegó respuesta: pueden haber quedado igual. */
  unconfirmedRejectionIds: string[];
  rejectVisit: (visitId: string, note: string) => Promise<boolean>;
  checkInVisit: (
    visitId: string,
    vehicle?: VehicleEntry | null,
  ) => Promise<boolean>;
  checkOutVisit: (visitId: string) => Promise<boolean>;
  addManualVisit: (input: ManualVisitInput) => Promise<boolean>;
  /** Por qué falló la última acción; una ventana abierta tapa el aviso general. */
  error: string | null;
  clearError: () => void;
};

const GuardVisitsContext = createContext<GuardVisitsContextValue | undefined>(
  undefined,
);

export function GuardVisitsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isStaff = user !== null && user.role !== "resident" && user.role !== "station";
  const isGuard = user?.role === "guard";
  const [answeredIds, setAnsweredIds] = useState<string[]>([]);
  const rejectedHere = useRef(new Set<string>());
  const [unconfirmedRejectionIds, setUnconfirmedRejectionIds] = useState<string[]>([]);

  const handleAnswered = useCallback(
    (visit: VisitItem) => {
      // Si rechazó la casa hay que avisar, aunque desde acá también se haya intentado.
      const isOwn =
        visit.status === "rejected" &&
        visit.decidedBy === "La guardia" &&
        rejectedHere.current.has(visit.id);
      const isOld =
        visit.scheduledAt !== undefined &&
        Date.now() - new Date(visit.scheduledAt).getTime() > RECENT_MS;
      if (!isGuard || isOwn || isOld) return;
      setAnsweredIds((ids) => [visit.id, ...ids]);
      playChime(visit.status === "approved");
    },
    [isGuard],
  );
  const dismissAnswer = useCallback(
    (visitId: string) =>
      setAnsweredIds((ids) => ids.filter((id) => id !== visitId)),
    [],
  );

  const {
    visits,
    isLive,
    isLoaded,
    isLoading,
    error,
    clearError,
    getLatest,
    runAction,
    hasMore,
    isLoadingMore,
    loadMore,
  } = useLiveVisits(fetchVisits, isStaff, handleAnswered);
  const value = useMemo(
    () => ({
      visits,
      getLatest,
      hasMore,
      isLoadingMore,
      loadMore,
      isLive,
      isLoaded,
      isLoading,
      answeredIds,
      dismissAnswer,
      unconfirmedRejectionIds,
      rejectVisit: async (visitId: string, note: string) => {
        rejectedHere.current.add(visitId);
        /** Un intento anterior sin respuesta pudo haber llegado: sigue siendo propio. */
        const mayBeDone = unconfirmedRejectionIds.includes(visitId);
        const name = visits.find(({ id }) => id === visitId)?.visitorName;
        return runAction(
          () =>
            rejectVisit(visitId, note).catch((cause) => {
              if (isUnconfirmed(cause)) {
                setUnconfirmedRejectionIds((ids) => [...ids, visitId]);
              } else if (!mayBeDone) {
                // El servidor lo negó: un rechazo que se vea después es de otra persona.
                rejectedHere.current.delete(visitId);
              }
              throw cause;
            }),
          name && `Rechazo de ${name}`,
        );
      },
      checkInVisit: (visitId: string, vehicle?: VehicleEntry | null) =>
        runAction(() => registerEntry(visitId, vehicle)),
      checkOutVisit: (visitId: string) =>
        runAction(() => registerExit(visitId)),
      addManualVisit: (input: ManualVisitInput) =>
        runAction(() => registerManualVisit(input)),
      error,
      clearError,
    }),
    [
      error,
      clearError,
      visits,
      getLatest,
      hasMore,
      isLoadingMore,
      loadMore,
      isLive,
      isLoaded,
      isLoading,
      answeredIds,
      dismissAnswer,
      unconfirmedRejectionIds,
      runAction,
    ],
  );

  return (
    <GuardVisitsContext.Provider value={value}>
      {children}
    </GuardVisitsContext.Provider>
  );
}

/** Por qué falló la última acción. Va con los demás avisos, para no tapar ninguno. */
export function VisitError() {
  const { error, clearError } = useGuardVisits();
  if (!error) return null;

  return (
    <div
      role="alert"
      className="pointer-events-auto flow-root w-full max-w-lg shrink-0 self-center rounded-card border border-no-line bg-no-soft px-4 py-3 text-sm font-semibold text-no shadow-raised"
    >
      {/* Primero y flotando: queda arriba a la vista por largo que sea el texto. */}
      <button
        type="button"
        onClick={clearError}
        className={buttonClass("secondary", "float-right ml-3", "sm")}
      >
        Cerrar
      </button>
      <p className="wrap-anywhere">{error}</p>
    </div>
  );
}

export function useGuardVisits() {
  const context = useContext(GuardVisitsContext);

  if (!context) {
    throw new Error("useGuardVisits debe usarse dentro de GuardVisitsProvider");
  }

  return context;
}
