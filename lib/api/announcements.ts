import { apiFetch } from "./client";

export type Announcement = {
  id: number;
  title: string;
  body: string;
  authorName: string;
  createdAt: string;
  /** Solo para esta residencia; vacío si es para todas. */
  residentId: number | null;
  residence: string | null;
  unit: string | null;
};

/** Comunicados por página; si llegan menos, no hay más. */
export const ANNOUNCEMENTS_PAGE_SIZE = 20;

/** De lo más nuevo a lo más viejo, a partir del comunicado `before`. */
export const fetchAnnouncements = (before?: number) =>
  apiFetch<Announcement[]>(
    `/api/announcements${before ? `?before=${before}` : ""}`,
  );

/** Con el mismo `requestId`, el servidor no lo envía dos veces. */
export const sendAnnouncement = (input: {
  requestId: string;
  /** Sin esto, a todas las residencias. */
  residentId: number | null;
  title: string;
  body: string;
}) =>
  apiFetch<Announcement>("/api/announcements", {
    method: "POST",
    body: JSON.stringify(input),
  });
