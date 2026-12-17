"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { connectRealtime } from "@/lib/api/realtime";
import { VISITS_PAGE_SIZE } from "@/lib/api/visits";
import { isClosed } from "@/lib/visits";
import type { VisitItem, VisitStatus } from "@/lib/mocks/visits.mock";

/** La última cerrada de la página, para pedir las anteriores; vacío si no hay más. */
function getCursor(page: VisitItem[]) {
  const closed = page.filter(isClosed);
  return closed.length === VISITS_PAGE_SIZE ? closed[closed.length - 1].id : null;
}

/** Lista de visitas que se mantiene al día con los avisos en vivo del servidor. */
export function useLiveVisits(
  fetchPage: (before?: string) => Promise<VisitItem[]>,
  enabled = true,
  /** Un pedido que estaba esperando ya no espera. Tiene que ser estable. */
  onAnswered?: (visit: VisitItem) => void,
) {
  const lastStatus = useRef(new Map<string, VisitStatus>());
  const [visits, setVisits] = useState<VisitItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isLive, setIsLive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const trackStatus = useCallback(
    (visit: VisitItem) => {
      const previous = lastStatus.current.get(visit.id);
      lastStatus.current.set(visit.id, visit.status);
      if (previous === "pending" && visit.status !== "pending") {
        onAnswered?.(visit);
      }
    },
    [onAnswered],
  );

  const upsertVisit = useCallback((visit: VisitItem) => {
    trackStatus(visit);
    setVisits((current) =>
      current.some((item) => item.id === visit.id)
        ? current.map((item) => (item.id === visit.id ? visit : item))
        : [visit, ...current],
    );
  }, [trackStatus]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    function reload() {
      fetchPage()
        .then((items) => {
          if (!active) return;
          items.forEach(trackStatus);
          setVisits(items);
          setCursor(getCursor(items));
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
  }, [fetchPage, enabled, upsertVisit, trackStatus]);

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

  const loadMore = useCallback(async () => {
    if (!cursor) return;
    setIsLoadingMore(true);
    setError(null);
    try {
      const page = await fetchPage(cursor);
      setVisits((current) => {
        const known = new Set(current.map(({ id }) => id));
        return [...current, ...page.filter(({ id }) => !known.has(id))];
      });
      setCursor(getCursor(page));
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsLoadingMore(false);
    }
  }, [cursor, fetchPage]);

  const clearError = useCallback(() => setError(null), []);

  return {
    visits,
    isLoading,
    isLive,
    error,
    clearError,
    runAction,
    hasMore: cursor !== null,
    isLoadingMore,
    loadMore,
  };
}
