import type { VisitItem } from "@/entities/visit/visit";
import { apiFetch } from "./client";
import { mapBackendVisit, type BackendVisit } from "./visits";

export type AdminSummary = {
  /** Los últimos 7 días, hasta hoy; la fecha es AAAA-MM-DD. */
  week: { date: string; entries: number }[];
  today: {
    entries: number;
    exits: number;
    rejected: number;
    unanswered: number;
    notes: number;
  };
  accounts: {
    residences: number;
    residencesWithoutPeople: number;
    guards: number;
    supervisors: number;
  };
};

export const fetchAdminSummary = () =>
  apiFetch<AdminSummary>("/api/admin/summary");

export const REPORT_PERIODS = [7, 30, 90] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export type ReportTotals = {
  visits: number;
  /** Las visitas más sus acompañantes. */
  people: number;
  rejected: number;
  unanswered: number;
  cancelled: number;
  /** null si ninguna casa respondió un pedido de la guardia. */
  responseSeconds: number | null;
};

export type FrequentVisitor = {
  document: string;
  name: string;
  entries: number;
  lastEntry: string;
  residences: { residence: string; unit: string | null }[];
};

export type VisitsReport = {
  days: ReportPeriod;
  current: ReportTotals;
  previous: ReportTotals;
  frequent: FrequentVisitor[];
  hasMoreFrequent: boolean;
};

export const fetchVisitsReport = (days: ReportPeriod) =>
  apiFetch<VisitsReport>(`/api/admin/visits-report?days=${days}`);

export async function fetchVisitorVisits(
  document: string,
  days: ReportPeriod,
): Promise<{ visits: VisitItem[]; hasMore: boolean }> {
  const { visits, hasMore } = await apiFetch<{
    visits: BackendVisit[];
    hasMore: boolean;
  }>(
    "/api/admin/visits-report/visitor",
    { method: "POST", body: JSON.stringify({ document, days }) },
    { changesNothing: true },
  );
  return { visits: visits.map(mapBackendVisit), hasMore };
}
