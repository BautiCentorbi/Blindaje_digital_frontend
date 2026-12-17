import type { ScannedDocument } from "@/lib/documents/parse";
import { apiFetch } from "./client";

/** Un DNI que alguien acercó al puesto de la entrada. */
export type StationReading = {
  id: string;
  /** Nombre del puesto. */
  station: string;
  readAt: string;
  document: string;
  firstName: string;
  lastName: string;
};

/** Manda solo los datos, nunca la imagen. `delivered` es falso si no hay ningún guardia conectado. */
export const sendReading = ({
  documentId,
  firstName,
  lastName,
}: ScannedDocument) =>
  apiFetch<{ delivered: boolean }>("/api/station/readings", {
    method: "POST",
    body: JSON.stringify({ document: documentId, firstName, lastName }),
  });
