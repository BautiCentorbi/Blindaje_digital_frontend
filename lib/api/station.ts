import type { ScannedDocument } from "@/lib/documents/parse";
import { apiFetch, PHOTO_TIMEOUT_MS } from "./client";
import { JPEG_PREFIX } from "./visits";

/** Un DNI que alguien acercó al puesto de la entrada. */
export type StationReading = {
  id: string;
  stationId: number;
  /** Nombre del puesto. */
  station: string;
  readAt: string;
  document: string;
  firstName: string;
  lastName: string;
};

export type StationLicense = {
  requestId: string;
  /** JPEG en base64, sin el prefijo de data URL. */
  photo: string;
};

/** Manda solo los datos, nunca la imagen del DNI. `delivered` es falso si no hay ningún guardia conectado. */
export const sendReading = ({
  documentId,
  firstName,
  lastName,
}: ScannedDocument) =>
  apiFetch<{ delivered: boolean }>(
    "/api/station/readings",
    {
      method: "POST",
      body: JSON.stringify({ document: documentId, firstName, lastName }),
    },
    { changesNothing: true },
  );

/** El puesto le pide el carnet a quien está en la entrada; la foto llega después, en vivo. */
export const requestLicense = (stationId: number) =>
  apiFetch<{ requestId: string }>(
    `/api/station/${stationId}/license-requests`,
    { method: "POST" },
    { changesNothing: true },
  );

export const sendLicense = (requestId: string, photo: string) =>
  apiFetch<{ delivered: boolean }>(
    "/api/station/licenses",
    {
      method: "POST",
      body: JSON.stringify({
        requestId,
        photo: photo.replace(JPEG_PREFIX, ""),
      }),
    },
    { changesNothing: true, timeoutMs: PHOTO_TIMEOUT_MS },
  );
