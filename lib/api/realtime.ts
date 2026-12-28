import type { VisitItem } from "@/entities/visit/visit";
import { getToken } from "@/lib/auth/auth-storage";
import type { Announcement } from "./announcements";
import type { LogEntry } from "./log";
import type { Task } from "./tasks";
import { API_BASE, renewSession } from "./client";
import type { StationLicense, StationReading } from "./station";
import { mapBackendVisit, type BackendVisit } from "./visits";

type Handlers = {
  onVisit?: (visit: VisitItem) => void;
  /** Registro nuevo de la bitácora; solo lo recibe el personal. */
  onLog?: (entry: LogEntry) => void;
  /** Comunicado nuevo; lo reciben las residencias y la administración. */
  onAnnouncement?: (announcement: Announcement) => void;
  /** Tarea nueva o terminada; la reciben quien la tiene y la administración. */
  onTask?: (task: Task) => void;
  /** DNI leído en el puesto de la entrada; solo lo reciben los guardias. */
  onReading?: (reading: StationReading) => void;
  /** Foto del carnet que pidió este guardia. */
  onLicense?: (license: StationLicense) => void;
  /** Un guardia pide el carnet; solo lo recibe el puesto. */
  onLicenseRequest?: (requestId: string) => void;
  /** Se llama en cada conexión: es el momento de recuperar lo que se perdió. */
  onReady: () => void;
  onDisconnect: () => void;
};

const UNAUTHORIZED = 4401;
const MAX_RETRY_MS = 15_000;

/** Mantiene abierta la conexión en vivo y reintenta sola. Devuelve cómo cerrarla. */
export function connectRealtime({
  onVisit,
  onLog,
  onAnnouncement,
  onTask,
  onReading,
  onLicense,
  onLicenseRequest,
  onReady,
  onDisconnect,
}: Handlers) {
  let socket: WebSocket;
  let token: string | null = null;
  let retryTimer: number | undefined;
  let attempts = 0;
  let stopped = false;

  function open() {
    const url = new URL(`${API_BASE}/ws`, window.location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    socket = new WebSocket(url);

    socket.onopen = () => {
      token = getToken();
      socket.send(JSON.stringify({ type: "auth", token }));
    };

    socket.onmessage = (event) => {
      if (stopped) return;
      const message = JSON.parse(event.data) as {
        type: string;
        visit?: BackendVisit;
        entry?: LogEntry;
        announcement?: Announcement;
        task?: Task;
        reading?: StationReading;
        license?: StationLicense;
        requestId?: string;
      };
      if (message.type === "ready") {
        attempts = 0;
        onReady();
      } else if (message.visit) {
        onVisit?.(mapBackendVisit(message.visit));
      } else if (message.entry) {
        onLog?.(message.entry);
      } else if (message.task) {
        onTask?.(message.task);
      } else if (message.announcement) {
        onAnnouncement?.(message.announcement);
      } else if (message.reading) {
        onReading?.(message.reading);
      } else if (message.license) {
        onLicense?.(message.license);
      } else if (message.requestId) {
        onLicenseRequest?.(message.requestId);
      }
    };

    socket.onclose = async (event) => {
      if (stopped) return;
      onDisconnect();
      if (event.code === UNAUTHORIZED) {
        // Sin conexión conserva la sesión y vuelve a intentar.
        const canRetry = await renewSession(token).catch(() => true);
        if (!canRetry || stopped) return;
      }
      retryTimer = window.setTimeout(
        open,
        Math.min(1_000 * 2 ** attempts++, MAX_RETRY_MS),
      );
    };
  }

  open();

  return () => {
    stopped = true;
    window.clearTimeout(retryTimer);
    socket.close();
  };
}
