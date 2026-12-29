import type { VisitItem, VisitStatus } from "@/entities/visit/visit";
import { formatUnit } from "@/lib/units";
import { apiFetch, PHOTO_TIMEOUT_MS } from "./client";

export type BackendVisit = {
  id: number;
  residentId: number;
  createdAt: string;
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
  licensePhoto: { createdAt: string } | null;
  note: string | null;
  decisionNote: string | null;
};

export type VehicleEntry = {
  plate: string;
  /** Foto del carnet, como data URL. */
  licensePhoto: string;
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
  note: string;
};

export type ManualVisitInput = {
  visitorName: string;
  visitorDocument: string;
  residentId: number;
  vehicle: VehicleEntry | null;
  companions: { name: string; document: string }[];
  note: string;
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
    residentId: raw.residentId,
    createdAt: raw.createdAt,
    visitorName: raw.visitorName,
    documentId: raw.visitorDocument,
    residentName: raw.resident.fullName,
    destination: raw.resident.unit
      ? formatUnit(raw.resident.unit)
      : "Sin número",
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
    hasLicensePhoto: raw.licensePhoto !== null,
    note: raw.note ?? undefined,
    decisionNote: raw.decisionNote ?? undefined,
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

async function postVisit(
  path: string,
  body?: unknown,
  timeoutMs?: number,
): Promise<VisitItem> {
  const data = await apiFetch<BackendVisit>(
    path,
    {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    { timeoutMs },
  );
  return mapBackendVisit(data);
}

/** Cerradas por página, y tope de una búsqueda; si llegan menos, no hay más. */
export const VISITS_PAGE_SIZE = 50;

const fetchPage = (path: string, before?: string) =>
  fetchList(before ? `${path}?before=${before}` : path);

/** Todas las abiertas y las últimas cerradas; con `before`, las cerradas anteriores a esa. */
export const fetchVisits = (before?: string) =>
  fetchPage("/api/visits", before);
export const fetchOwnVisits = (before?: string) =>
  fetchPage("/api/visits/mis-visitas", before);

export async function searchVisits(text: string): Promise<VisitItem[]> {
  const data = await apiFetch<BackendVisit[]>(
    "/api/visits/search",
    { method: "POST", body: JSON.stringify({ text }) },
    { changesNothing: true },
  );
  return data.map(mapBackendVisit);
}

export type VisitorHistory = {
  /** Cómo se lo anotó antes, del más nuevo al más viejo. */
  knownNames: string[];
  entryCount: number;
  lastEntry: { entryTime: string; residence: string; unit: string | null } | null;
};

export const fetchVisitorHistory = (document: string) =>
  apiFetch<VisitorHistory>(
    "/api/visits/history",
    { method: "POST", body: JSON.stringify({ document }) },
    { changesNothing: true },
  );
export const fetchResidents = () =>
  apiFetch<ResidentOption[]>("/api/residents");

export const JPEG_PREFIX = "data:image/jpeg;base64,";
const toPayload = ({ plate, licensePhoto }: VehicleEntry) => ({
  plate,
  licensePhoto: licensePhoto.replace(JPEG_PREFIX, ""),
});

export const registerManualVisit = (input: ManualVisitInput) =>
  postVisit(
    "/api/visits/manual",
    { ...input, vehicle: input.vehicle && toPayload(input.vehicle) },
    input.vehicle ? PHOTO_TIMEOUT_MS : undefined,
  );
export const announceVisit = (input: AnnouncedVisitInput) =>
  postVisit("/api/visits", input);
export const cancelVisit = (id: string) =>
  postVisit(`/api/visits/${id}/cancel`);
export const approveVisit = (id: string, note: string) =>
  postVisit(`/api/visits/${id}/approve`, { note });
export const rejectVisit = (id: string, note: string) =>
  postVisit(`/api/visits/${id}/reject`, { note });
/** null es a pie; si no se indica, entra con lo que se registró al pedir la autorización. */
export const registerEntry = (id: string, vehicle?: VehicleEntry | null) =>
  postVisit(
    `/api/visits/${id}/entry`,
    { vehicle: vehicle && toPayload(vehicle) },
    vehicle ? PHOTO_TIMEOUT_MS : undefined,
  );
export async function fetchLicensePhoto(id: string) {
  const { image } = await apiFetch<{ image: string }>(
    `/api/visits/${id}/license-photo`,
    undefined,
    { timeoutMs: PHOTO_TIMEOUT_MS },
  );
  return JPEG_PREFIX + image;
}
export const registerExit = (id: string) => postVisit(`/api/visits/${id}/exit`);
