import type { VisitItem, VisitStatus } from "@/lib/mocks/visits.mock";
import { apiFetch } from "./client";

export type BackendVisit = {
  id: number;
  visitorName: string;
  visitorDocument: string;
  vehiclePlate: string | null;
  scheduledAt: string;
  status: string;
  entryTime: string | null;
  exitTime: string | null;
  companions: { id: number; name: string; document: string }[];
  resident: { fullName: string; unit: string | null };
  registeredBy: { fullName: string; role: string };
  entryBy: { fullName: string; role: string } | null;
  exitBy: { fullName: string; role: string } | null;
  decidedByMember: { fullName: string; relationship: string | null } | null;
  expiresAt: string | null;
};

export type ResidentOption = {
  id: number;
  fullName: string;
  unit: string | null;
};

export type AnnouncedVisitInput = {
  visitorName: string;
  visitorDocument: string;
  /** ISO 8601 con zona horaria. */
  scheduledAt: string;
  vehiclePlate?: string;
  companions: { name: string; document: string }[];
};

export type ManualVisitInput = {
  visitorName: string;
  visitorDocument: string;
  residentId: number;
  vehiclePlate?: string;
  driverLicense?: string;
  companions: { name: string; document: string }[];
};

function formatTime(iso: string | null): string | undefined {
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
    case "EXPIRED":     return "expired";
    case "CANCELLED":   return "cancelled";
    default:            return "pending";
  }
}

function formatDecidedBy(raw: BackendVisit): string | undefined {
  const person = raw.decidedByMember;
  if (!person) return raw.status === "REJECTED" ? "La guardia" : undefined;
  return person.relationship
    ? `${person.fullName} (${person.relationship.toLowerCase()})`
    : person.fullName;
}

export function mapBackendVisit(raw: BackendVisit): VisitItem {
  return {
    id: String(raw.id),
    visitorName: raw.visitorName,
    documentId: raw.visitorDocument,
    residentName: raw.resident.fullName,
    destination: raw.resident.unit ?? "Sin unidad",
    expectedTime: formatTime(raw.scheduledAt) ?? "–",
    horaIngreso: formatTime(raw.entryTime),
    horaSalida: formatTime(raw.exitTime),
    entryTime: raw.entryTime ?? undefined,
    exitTime: raw.exitTime ?? undefined,
    entryBy: raw.entryBy?.fullName,
    exitBy: raw.exitBy?.fullName,
    vehiclePlate: raw.vehiclePlate ?? undefined,
    scheduledAt: raw.scheduledAt,
    registeredByGuard:
      raw.registeredBy.role === "RESIDENT"
        ? undefined
        : raw.registeredBy.fullName,
    decidedBy: formatDecidedBy(raw),
    expiresAt: raw.expiresAt ?? undefined,
    companions: raw.companions.map(({ name, document }) => ({
      name,
      document,
    })),
    status: mapStatus(raw.status),
  };
}

async function fetchList(path: string): Promise<VisitItem[]> {
  const data = await apiFetch<BackendVisit[]>(path);
  return data.map(mapBackendVisit);
}

async function postVisit(path: string, body?: unknown): Promise<VisitItem> {
  const data = await apiFetch<BackendVisit>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return mapBackendVisit(data);
}

export const fetchVisits = () => fetchList("/api/visits");
export const fetchOwnVisits = () => fetchList("/api/visits/mis-visitas");
export const fetchResidents = () =>
  apiFetch<ResidentOption[]>("/api/residents");

export const registerManualVisit = (input: ManualVisitInput) =>
  postVisit("/api/visits/manual", input);
export const announceVisit = (input: AnnouncedVisitInput) =>
  postVisit("/api/visits", input);
export const cancelVisit = (id: string) =>
  postVisit(`/api/visits/${id}/cancel`);
export const approveVisit = (id: string) =>
  postVisit(`/api/visits/${id}/approve`);
export const rejectVisit = (id: string) =>
  postVisit(`/api/visits/${id}/reject`);
export const registerEntry = (id: string) =>
  postVisit(`/api/visits/${id}/entry`);
export const registerExit = (id: string) => postVisit(`/api/visits/${id}/exit`);
