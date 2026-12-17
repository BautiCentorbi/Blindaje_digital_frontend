import { apiFetch } from "./client";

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
