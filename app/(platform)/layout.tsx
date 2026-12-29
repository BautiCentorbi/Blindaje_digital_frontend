import { AppShell } from "@/components/layout/app-shell";
import { StaffAlerts } from "@/features/staff-alerts/staff-alerts";
import { AnswerAlerts } from "@/features/guard-visits/answer-alerts";
import {
  GuardVisitsProvider,
  VisitError,
} from "@/features/guard-visits/guard-visits-provider";
import { StationReadings } from "@/features/guard-visits/station-readings";
import { ProtectedRoute } from "@/lib/auth/protected-route";

export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <GuardVisitsProvider>
        <AppShell>{children}</AppShell>
        {/* Todos los avisos comparten este lugar para no taparse entre sí ni tapar, en el
            teléfono, la barra de acciones. Sus ventanas van por encima de todo. Quien está
            en la puerta va primero: su aviso tiene que verse sin desplazar. */}
        <div className="pointer-events-none fixed inset-0 z-[60] flex flex-col gap-2 overflow-y-auto p-4 max-md:[body:has([data-thumb-bar])_&]:bottom-[calc(5.25rem+env(safe-area-inset-bottom))]">
          <StationReadings />
          <VisitError />
          <AnswerAlerts />
          <div className="flex-1" />
          <StaffAlerts />
        </div>
      </GuardVisitsProvider>
    </ProtectedRoute>
  );
}
