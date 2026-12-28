import { AppShell } from "@/components/layout/app-shell";
import { StaffAlerts } from "@/features/staff-alerts/staff-alerts";
import { AnswerAlerts } from "@/features/guard-visits/answer-alerts";
import { GuardVisitsProvider } from "@/features/guard-visits/guard-visits-provider";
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
        <AnswerAlerts />
        <StationReadings />
        <StaffAlerts />
      </GuardVisitsProvider>
    </ProtectedRoute>
  );
}
