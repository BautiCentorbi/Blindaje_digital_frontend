import { EntryStationView } from "@/features/entry-station/entry-station-view";
import { ProtectedRoute } from "@/lib/auth/protected-route";

// Fuera de (platform): es una pantalla completa, sin menú ni datos del barrio.
export default function PuestoPage() {
  return (
    <ProtectedRoute>
      <EntryStationView />
    </ProtectedRoute>
  );
}
