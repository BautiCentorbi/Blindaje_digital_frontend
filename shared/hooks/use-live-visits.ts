"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { connectRealtime } from "@/lib/api/realtime";
import type { VisitItem } from "@/lib/mocks/visits.mock";

/** Lista de visitas que se mantiene al día con los avisos en vivo del servidor. */
export function useLiveVisits(
  fetchAll: () => Promise<VisitItem[]>,
  enabled = true,
) {
  const [visits, setVisits] = useState<VisitItem[]>([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isLive, setIsLive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const upsertVisit = useCallback((visit: VisitItem) => {
    setVisits((current) =>
      current.some((item) => item.id === visit.id)
        ? current.map((item) => (item.id === visit.id ? visit : item))
        : [visit, ...current],
    );
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    function reload() {
      fetchAll()
        .then((items) => {
          if (active) setVisits(items);
        })
        .catch((cause) => {
          if (active) setError(getErrorMessage(cause));
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    }

    reload();
    const disconnect = connectRealtime({
      onVisit: upsertVisit,
      onReady: () => {
        setIsLive(true);
        reload();
      },
      onDisconnect: () => setIsLive(false),
    });

    return () => {
      active = false;
      disconnect();
    };
  }, [fetchAll, enabled, upsertVisit]);

  /** Ejecuta una acción en el servidor; la lista solo cambia si salió bien. */
  const runAction = useCallback(
    async (action: () => Promise<VisitItem>) => {
      setError(null);
      try {
        upsertVisit(await action());
        return true;
      } catch (cause) {
        setError(getErrorMessage(cause));
        return false;
      }
    },
    [upsertVisit],
  );

  const clearError = useCallback(() => setError(null), []);

  return { visits, isLoading, isLive, error, clearError, runAction };
}
