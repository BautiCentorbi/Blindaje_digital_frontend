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
import type { VisitItem } from "@/lib/mocks/visits.mock";
import {
  fetchVisits,
  registerEntry,
  registerExit,
  registerManualVisit,
  rejectVisit,
  type ManualVisitInput,
  type VehicleEntry,
} from "@/lib/api/visits";
import { playChime } from "@/lib/chime";
import { useAuth } from "@/lib/auth/auth-context";
import { useLiveVisits } from "@/shared/hooks/use-live-visits";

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
  /** Pedidos que la casa respondió, o que vencieron, y la guardia todavía no vio. */
  answeredIds: string[];
  dismissAnswer: (visitId: string) => void;
  rejectVisit: (visitId: string, note: string) => Promise<boolean>;
  checkInVisit: (
    visitId: string,
    vehicle?: VehicleEntry | null,
  ) => Promise<boolean>;
  checkOutVisit: (visitId: string) => Promise<boolean>;
  addManualVisit: (input: ManualVisitInput) => Promise<boolean>;
  /** Por qué falló la última acción; una ventana abierta tapa el aviso general. */
  error: string | null;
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

  const handleAnswered = useCallback(
    (visit: VisitItem) => {
      const isOwn =
        visit.status === "rejected" && rejectedHere.current.has(visit.id);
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
      answeredIds,
      dismissAnswer,
      rejectVisit: async (visitId: string, note: string) => {
        rejectedHere.current.add(visitId);
        const done = await runAction(() => rejectVisit(visitId, note));
        // Si falló, todavía puede rechazarla la casa: de eso sí hay que avisar.
        if (!done) rejectedHere.current.delete(visitId);
        return done;
      },
      checkInVisit: (visitId: string, vehicle?: VehicleEntry | null) =>
        runAction(() => registerEntry(visitId, vehicle)),
      checkOutVisit: (visitId: string) =>
        runAction(() => registerExit(visitId)),
      addManualVisit: (input: ManualVisitInput) =>
        runAction(() => registerManualVisit(input)),
      error,
    }),
    [
      error,
      visits,
      getLatest,
      hasMore,
      isLoadingMore,
      loadMore,
      isLive,
      answeredIds,
      dismissAnswer,
      runAction,
    ],
  );

  return (
    <GuardVisitsContext.Provider value={value}>
      {children}

      {error ? (
        <div
          role="alert"
          className="fixed left-1/2 top-4 z-[70] flex w-[min(520px,calc(100vw-2rem))] -translate-x-1/2 items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 shadow-lg"
        >
          <span>{error}</span>
          <button type="button" onClick={clearError} className="underline">
            Cerrar
          </button>
        </div>
      ) : null}

    </GuardVisitsContext.Provider>
  );
}

export function useGuardVisits() {
  const context = useContext(GuardVisitsContext);

  if (!context) {
    throw new Error("useGuardVisits debe usarse dentro de GuardVisitsProvider");
  }

  return context;
}
