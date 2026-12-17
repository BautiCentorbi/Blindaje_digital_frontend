"use client";

import { useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api/client";
import { searchVisits } from "@/lib/api/visits";
import type { VisitItem } from "@/lib/mocks/visits.mock";

const MIN_LENGTH = 2;
const TYPING_PAUSE_MS = 300;

type Result = { query: string; visits: VisitItem[]; error: string | null };

/** Busca en el servidor, que tiene todas las visitas; la lista trae solo las recientes. */
export function useVisitSearch(text: string) {
  const query = text.trim();
  const isActive = query.length >= MIN_LENGTH;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!isActive) return;
    let active = true;
    const timer = setTimeout(() => {
      searchVisits(query)
        .then((visits) => {
          if (active) setResult({ query, visits, error: null });
        })
        .catch((cause) => {
          if (active) {
            setResult({ query, visits: [], error: getErrorMessage(cause) });
          }
        });
    }, TYPING_PAUSE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, isActive]);

  // Lo de una búsqueda anterior no se muestra como si fuera de esta.
  const current = isActive && result?.query === query ? result : null;
  return {
    isActive,
    isSearching: isActive && current === null,
    found: current?.visits ?? [],
    error: current?.error ?? null,
  };
}
