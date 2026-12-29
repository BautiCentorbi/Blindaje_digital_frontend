"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getErrorMessage, isUnconfirmed } from "@/lib/api/client";
import { connectRealtime } from "@/lib/api/realtime";
import { VISITS_PAGE_SIZE } from "@/lib/api/visits";
import { isClosed } from "@/lib/visits";
import type { VisitItem, VisitStatus } from "@/entities/visit/visit";

/** La última cerrada de la página, para pedir las anteriores; vacío si no hay más. */
function getCursor(page: VisitItem[]) {
  const closed = page.filter(isClosed);
  return closed.length === VISITS_PAGE_SIZE ? closed[closed.length - 1].id : null;
}

const upsert = (list: VisitItem[], visit: VisitItem) =>
  list.some(({ id }) => id === visit.id)
    ? list.map((item) => (item.id === visit.id ? visit : item))
    : [visit, ...list];

/** Lista de visitas que se mantiene al día con los avisos en vivo del servidor. */
export function useLiveVisits(
  fetchPage: (before?: string) => Promise<VisitItem[]>,
  enabled = true,
  /** Un pedido que estaba esperando ya no espera. Tiene que ser estable. */
  onAnswered?: (visit: VisitItem) => void,
) {
  const lastStatus = useRef(new Map<string, VisitStatus>());
  /** Lo mismo que `visits`, para leerlo apenas cambia sin esperar a que se dibuje. */
  const list = useRef<VisitItem[]>([]);
  /** Cambios recibidos mientras hay listas en camino: son más nuevos que lo que ellas traen. */
  const updates = useRef<{ visit: VisitItem; order: number }[]>([]);
  const updateCount = useRef(0);
  const requests = useRef({ last: 0, applied: 0, pending: 0 });
  /** Cambia cuando la lista empieza de nuevo y lo pedido para continuarla ya no sirve. */
  const generation = useRef(0);
  const [visits, setVisits] = useState<VisitItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isLive, setIsLive] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  /** Se van solos cuando una recarga sale bien; los de las acciones, no. */
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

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

  const changeList = useCallback(
    (change: (current: VisitItem[]) => VisitItem[]) => {
      list.current = change(list.current);
      setVisits(list.current);
    },
    [],
  );

  const upsertVisit = useCallback(
    (visit: VisitItem) => {
      trackStatus(visit);
      if (requests.current.pending > 0) {
        updates.current.push({ visit, order: ++updateCount.current });
      }
      changeList((current) => upsert(current, visit));
    },
    [trackStatus, changeList],
  );

  const applyPage = useCallback(
    (page: VisitItem[], newer: VisitItem[]) => {
      const merged = newer.reduce(upsert, page);
      merged.forEach(trackStatus);

      const cursorOfPage = getCursor(page);
      const isContinuous =
        cursorOfPage !== null &&
        list.current.some(({ id }) => id === cursorOfPage);
      if (!isContinuous) {
        generation.current++;
        setCursor(cursorOfPage);
        return changeList(() => merged);
      }
      // Lo más viejo que ya se había cargado sigue a continuación de esta página.
      const known = new Set(merged.map(({ id }) => id));
      changeList((current) => [
        ...merged,
        ...current.filter((visit) => isClosed(visit) && !known.has(visit.id)),
      ]);
    },
    [trackStatus, changeList],
  );

  /** Trae la lista de nuevo, sin perder lo que cambie mientras tanto. */
  const refresh = useCallback(async () => {
    const state = requests.current;
    const request = ++state.last;
    const start = updateCount.current;
    state.pending++;
    try {
      const page = await fetchPage();
      // Una respuesta que llega después de otra más nueva no se usa.
      if (request < state.applied) return;
      state.applied = request;
      applyPage(
        page,
        updates.current
          .filter(({ order }) => order > start)
          .map(({ visit }) => visit),
      );
      setIsLoading(false);
      setIsLoaded(true);
      setLoadError(null);
    } catch (cause) {
      if (request === state.last) setIsLoading(false);
      throw cause;
    } finally {
      state.pending--;
      if (state.pending === 0) updates.current = [];
    }
  }, [fetchPage, applyPage]);

  /** La lista más nueva que se pueda conseguir; solo falla si nunca se cargó. */
  const getLatest = useCallback(async () => {
    try {
      await refresh();
    } catch (cause) {
      if (requests.current.applied === 0) throw cause;
    }
    return list.current;
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    function reload() {
      const request = requests.current.last + 1;
      refresh().catch((cause) => {
        // Si una más nueva ya trajo la lista, esta falla no dice nada.
        if (active && request > requests.current.applied) {
          setLoadError(getErrorMessage(cause));
        }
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
  }, [refresh, enabled, upsertVisit]);

  /** Ejecuta una acción en el servidor; la lista solo cambia si salió bien. */
  const runAction = useCallback(
    async (
      action: () => Promise<VisitItem>,
      /** A quién o a qué se refiere, para decirlo si falla. */
      subject?: string,
    ) => {
      setActionError(null);
      try {
        upsertVisit(await action());
        return true;
      } catch (cause) {
        const message = getErrorMessage(cause);
        setActionError(subject ? `${subject}: ${message}` : message);
        // Pudo haberse hecho igual, o (409) la visita ya cambió: la lista muestra cómo quedó.
        const isOutdated = cause instanceof ApiError && cause.status === 409;
        if (isOutdated || isUnconfirmed(cause)) refresh().catch(() => {});
        return false;
      }
    },
    [upsertVisit, refresh],
  );

  const loadMore = useCallback(async () => {
    if (!cursor) return;
    const started = generation.current;
    setIsLoadingMore(true);
    setActionError(null);
    try {
      const page = await fetchPage(cursor);
      if (started !== generation.current) return;
      changeList((current) => {
        const known = new Set(current.map(({ id }) => id));
        return [...current, ...page.filter(({ id }) => !known.has(id))];
      });
      setCursor(getCursor(page));
    } catch (cause) {
      setActionError(getErrorMessage(cause));
    } finally {
      setIsLoadingMore(false);
    }
  }, [cursor, fetchPage, changeList]);

  const clearError = useCallback(() => {
    setActionError(null);
    setLoadError(null);
  }, []);

  return {
    visits,
    isLoading,
    isLoaded,
    isLive,
    error: actionError ?? loadError,
    clearError,
    getLatest,
    runAction,
    hasMore: cursor !== null,
    isLoadingMore,
    loadMore,
  };
}
