"use client";

import { LogPreview } from "@/features/guard-log/ui/log-preview";
import { useLiveLog } from "@/features/guard-log/use-live-log";
import { PanelCard } from "@/shared/ui/panel-card";

export function RecentActivityCard() {
  const { entries, isLoading, error } = useLiveLog();

  return (
    <PanelCard
      eyebrow="Bitácora"
      title="Últimos movimientos"
      link={{ href: "/guardia/bitacora", label: "Ver bitácora" }}
      className="xl:col-span-2"
    >
      <LogPreview entries={entries} isLoading={isLoading} error={error} />
    </PanelCard>
  );
}
