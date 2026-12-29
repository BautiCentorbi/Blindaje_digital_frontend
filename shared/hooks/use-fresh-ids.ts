"use client";

import { useState } from "react";

/** Los que aparecieron después de la primera carga, para resaltarlos al entrar. */
export function useFreshIds(ids: (string | number)[], isLoaded: boolean) {
  const [known, setKnown] = useState<Set<string | number> | null>(null);
  if (isLoaded && known === null) setKnown(new Set(ids));
  return new Set(known ? ids.filter((id) => !known.has(id)) : []);
}
