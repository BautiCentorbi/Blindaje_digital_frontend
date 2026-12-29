"use client";

import { useGuardVisits } from "@/features/guard-visits/guard-visits-provider";
import { Notice } from "@/shared/ui/notice";

export function ConnectionNotice() {
  const { isLive } = useGuardVisits();
  if (isLive) return null;

  return (
    <Notice tone="offline">
      Sin conexión en vivo. Reintentando: los datos pueden estar
      desactualizados.
    </Notice>
  );
}
