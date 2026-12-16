import { apiFetch } from "./client";
import type { VisitItem, VisitStatus } from "@/lib/mocks/visits.mock";

type BackendVisit = {
  id: number;
  visitorName: string;
  visitorDocument: string;
  vehiclePlate?: string | null;
  scheduledAt: string;
  status: string;
  entryTime?: string | null;
  exitTime?: string | null;
  residentId: number;
};

function formatTime(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined;
  return new Date(iso).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function mapStatus(s: string): VisitStatus {
  switch (s) {
    case "APPROVED":    return "approved";
    case "IN_PROGRESS": return "checked_in";
    case "COMPLETED":   return "checked_out";
    case "REJECTED":    return "rejected";
    default:            return "pending";
  }
}

export function mapBackendVisit(raw: BackendVisit): VisitItem {
  return {
    id: String(raw.id),
    visitorName: raw.visitorName,
    documentId: raw.visitorDocument,
    residentName: `Residente #${raw.residentId}`,
    destination: `Residente #${raw.residentId}`,
    expectedTime: formatTime(raw.scheduledAt) ?? "–",
    horaIngreso: formatTime(raw.entryTime),
    horaSalida: formatTime(raw.exitTime),
    vehiclePlate: raw.vehiclePlate ?? undefined,
    status: mapStatus(raw.status),
  };
}

export async function fetchVisits(): Promise<VisitItem[]> {
  const data = await apiFetch<BackendVisit[]>("/api/visits");
  return data.map(mapBackendVisit);
}

export async function registerEntry(visitId: string): Promise<VisitItem> {
  const data = await apiFetch<BackendVisit>(`/api/visits/${visitId}/entry`, {
    method: "POST",
  });
  return mapBackendVisit(data);
}

export async function registerExit(visitId: string): Promise<VisitItem> {
  const data = await apiFetch<BackendVisit>(`/api/visits/${visitId}/exit`, {
    method: "POST",
  });
  return mapBackendVisit(data);
}
