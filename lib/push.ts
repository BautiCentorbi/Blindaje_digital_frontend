import { apiFetch } from "@/lib/api/client";

/**
 * - `install`: iPhone, donde primero hay que agregar la app al inicio.
 * - `unavailable`: el navegador no admite avisos, o el servidor no los tiene configurados.
 */
export type PushState = "on" | "off" | "denied" | "install" | "unavailable";

const isSupported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

function needsInstall() {
  const isApple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return isApple && !window.matchMedia("(display-mode: standalone)").matches;
}

const fetchPublicKey = () =>
  apiFetch<{ publicKey: string | null }>("/api/notifications/key").then(
    (response) => response.publicKey,
  );

function decodeKey(key: string) {
  const binary = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function usesKey(subscription: PushSubscription, key: Uint8Array) {
  const current = subscription.options.applicationServerKey;
  if (!current) return false;
  const bytes = new Uint8Array(current);
  return (
    bytes.length === key.length && bytes.every((byte, i) => byte === key[i])
  );
}

async function currentSubscription() {
  if (!isSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** Deja el dispositivo suscripto y a nombre de la persona que lo usa ahora. */
async function subscribe(publicKey: string) {
  const key = decodeKey(publicKey);
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;

  let subscription = await pushManager.getSubscription();
  if (subscription && !usesKey(subscription, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });

  const { endpoint, keys } = subscription.toJSON();
  await apiFetch("/api/notifications/devices", {
    method: "POST",
    body: JSON.stringify({ endpoint, keys }),
  });
}

/** Estado de los avisos. Si ya estaban activos, los renueva para la persona actual. */
export async function syncPush(): Promise<PushState> {
  if (!isSupported()) return needsInstall() ? "install" : "unavailable";

  const publicKey = await fetchPublicKey();
  if (!publicKey) return "unavailable";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted" || !(await currentSubscription())) {
    return "off";
  }

  await subscribe(publicKey);
  return "on";
}

export async function enablePush(): Promise<PushState> {
  // Va primero: Safari solo muestra el permiso como respuesta directa al toque.
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return permission === "denied" ? "denied" : "off";
  }

  const publicKey = await fetchPublicKey();
  if (!publicKey) return "unavailable";
  await subscribe(publicKey);
  return "on";
}

/** Corta los avisos en este dispositivo. La API lo olvida en el próximo envío. */
export async function disablePush(): Promise<PushState> {
  await (await currentSubscription())?.unsubscribe();
  return "off";
}

/** Saca de la pantalla el aviso de una visita que ya se respondió desde la app. */
export async function dismissVisitNotification(visitId: string) {
  if (!isSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration("/");
  const shown = await registration?.getNotifications({
    tag: `visit-${visitId}`,
  });
  shown?.forEach((notification) => notification.close());
}
