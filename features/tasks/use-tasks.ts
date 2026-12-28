"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { connectRealtime } from "@/lib/api/realtime";
import { DONE_PAGE_SIZE, fetchTasks, type Task } from "@/lib/api/tasks";

const byOldest = (left: Task, right: Task) => left.id - right.id;
const byNewest = (left: Task, right: Task) => right.id - left.id;

/**
 * Tareas que puede ver esta cuenta, con las nuevas y las terminadas a medida que pasan. Las
 * pendientes, de la más vieja a la más nueva; las hechas, al revés.
 */
export function useTasks({ withDone = true } = {}) {
  const done = useRef<Task[]>([]);
  const [open, setOpen] = useState<Task[]>([]);
  const [doneTasks, setDoneTasks] = useState<Task[]>([]);
  const [hasMoreDone, setHasMoreDone] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLive, setIsLive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const setDone = useCallback((items: Task[]) => {
    done.current = items.sort(byNewest);
    setDoneTasks(done.current);
  }, []);

  /** Una tarea solo cambia una vez, de pendiente a hecha: la última versión manda. */
  const save = useCallback(
    (task: Task) => {
      setOpen((current) => {
        const others = current.filter(({ id }) => id !== task.id);
        return task.status === "OPEN"
          ? [...others, task].sort(byOldest)
          : others;
      });
      if (task.status === "DONE") {
        setDone([task, ...done.current.filter(({ id }) => id !== task.id)]);
      }
    },
    [setDone],
  );

  const addDonePage = useCallback(
    (page: Task[]) => {
      const isFull = page.length === DONE_PAGE_SIZE;
      const oldest = page.at(-1)?.id ?? 0;
      // Tras una desconexión larga pueden faltar algunas en el medio: se empieza de nuevo.
      const kept =
        isFull && done.current.every(({ id }) => id < oldest)
          ? []
          : done.current;
      const known = new Set(page.map(({ id }) => id));
      setDone([...page, ...kept.filter(({ id }) => !known.has(id))]);
      if (!isFull || done.current.at(-1)?.id === oldest) setHasMoreDone(isFull);
    },
    [setDone],
  );

  useEffect(() => {
    let active = true;

    function reload() {
      Promise.all([
        fetchTasks("OPEN"),
        withDone ? fetchTasks("DONE") : Promise.resolve(null),
      ])
        .then(([openPage, donePage]) => {
          if (!active) return;
          setOpen(openPage);
          if (donePage) addDonePage(donePage);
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
      onTask: save,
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
  }, [withDone, save, addDonePage]);

  async function loadMoreDone() {
    setIsLoading(true);
    setError(null);
    try {
      addDonePage(await fetchTasks("DONE", done.current.at(-1)?.id));
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsLoading(false);
    }
  }

  return {
    open,
    done: doneTasks,
    hasMoreDone,
    isLoading,
    isLive,
    error,
    save,
    loadMoreDone,
  };
}
