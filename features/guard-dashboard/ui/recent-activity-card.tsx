"use client";

import { LogPreview } from "@/features/guard-log/ui/log-preview";
import { useLiveLog } from "@/features/guard-log/use-live-log";
import { PanelCard } from "@/shared/ui/panel-card";

export function RecentActivityCard() {
  const { entries, isLoading, error } = useLiveLog();

  return (
    <PanelCard
      title="Últimos movimientos"
      link={{ href: "/guardia/bitacora", label: "Ver bitácora" }}
    >
      <LogPreview
        entries={entries}
        isLoading={isLoading}
        error={error}
        max={3}
      />
    </PanelCard>
  );
}
