// Muestra los avisos de ingreso y los comunicados aunque la app esté cerrada.
// El contenido lo arma la API en src/modules/notifications.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("push", (event) => {
  const { tag, title, body, expiresAt, path, sound } = event.data.json();
  const needsAnswer = Boolean(expiresAt);
  const deadline =
    needsAnswer &&
    new Date(expiresAt).toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

  event.waitUntil(
    self.registration.showNotification(title, {
      body: deadline ? `${body} Tenés hasta las ${deadline}.` : body,
      tag,
      lang: "es",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      // El pedido insiste; el resultado solo reemplaza al aviso anterior.
      requireInteraction: needsAnswer,
      renotify: needsAnswer,
      silent: !needsAnswer && !sound,
      data: { path: path ?? "/residentes" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openPath(event.notification.data?.path ?? "/residentes"));
});

async function openPath(path) {
  const windows = await self.clients.matchAll({ type: "window" });
  const open = windows.find(
    (client) => new URL(client.url).pathname === path,
  );
  if (open) return open.focus();
  return self.clients.openWindow(path);
}
