"use client";

import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import {
  fetchLog,
  isInGroup,
  LOG_PAGE_SIZE,
  type LogEntry,
  type LogGroup,
} from "@/lib/api/log";
import { connectRealtime } from "@/lib/api/realtime";

/** Registros de la bitácora, con los nuevos a medida que ocurren. */
export function useLiveLog(group?: LogGroup) {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLive, setIsLive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    function reload() {
      fetchLog(group)
        .then((page) => {
          if (!active) return;
          setEntries(page);
          setHasMore(page.length === LOG_PAGE_SIZE);
          setError(null);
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
      onLog: (entry) => {
        if (!isInGroup(entry, group)) return;
        setEntries((current) =>
          current.some(({ id }) => id === entry.id)
            ? current
            : [entry, ...current],
        );
      },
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
  }, [group]);

  async function loadMore() {
    setIsLoading(true);
    setError(null);
    try {
      const page = await fetchLog(group, entries.at(-1)?.id);
      setEntries((current) => {
        const known = new Set(current.map(({ id }) => id));
        return [...current, ...page.filter(({ id }) => !known.has(id))];
      });
      setHasMore(page.length === LOG_PAGE_SIZE);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsLoading(false);
    }
  }

  return { entries, hasMore, isLoading, isLive, error, loadMore };
}
