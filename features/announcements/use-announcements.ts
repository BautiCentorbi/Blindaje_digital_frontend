"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ANNOUNCEMENTS_PAGE_SIZE,
  fetchAnnouncements,
  type Announcement,
} from "@/lib/api/announcements";
import { getErrorMessage } from "@/lib/api/client";
import { connectRealtime } from "@/lib/api/realtime";

/** Comunicados del barrio, con los nuevos a medida que se envían. */
export function useAnnouncements() {
  const list = useRef<Announcement[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLive, setIsLive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /** Un comunicado no cambia nunca: alcanza con juntarlos sin repetir. */
  const add = useCallback((items: Announcement[]) => {
    const byId = new Map(
      [...list.current, ...items].map((item) => [item.id, item]),
    );
    list.current = [...byId.values()].sort((left, right) => right.id - left.id);
    setAnnouncements(list.current);
  }, []);

  const addPage = useCallback(
    (page: Announcement[]) => {
      const isFull = page.length === ANNOUNCEMENTS_PAGE_SIZE;
      const oldest = page.at(-1)?.id ?? 0;
      // Tras una desconexión larga pueden faltar algunos en el medio: se empieza de nuevo.
      if (isFull && list.current.every(({ id }) => id < oldest)) {
        list.current = [];
      }
      add(page);
      if (!isFull || list.current.at(-1)?.id === oldest) setHasMore(isFull);
    },
    [add],
  );

  useEffect(() => {
    let active = true;

    function reload() {
      fetchAnnouncements()
        .then((page) => {
          if (!active) return;
          addPage(page);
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
      onAnnouncement: (announcement) => add([announcement]),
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
  }, [add, addPage]);

  async function loadMore() {
    setIsLoading(true);
    setError(null);
    try {
      addPage(await fetchAnnouncements(list.current.at(-1)?.id));
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsLoading(false);
    }
  }

  return { announcements, add, hasMore, isLoading, isLive, error, loadMore };
}
