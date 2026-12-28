import { expect, test, waitUntilLive } from "./fixtures";

const PAGE = "/administracion/comunicados";

test("la administración envía un comunicado y la casa lo ve en el momento", async ({
  openAs,
}) => {
  const [admin, resident] = await Promise.all([openAs("admin", PAGE), openAs("resident")]);
  await waitUntilLive(resident);
  await admin.getByLabel("Título").fill("Corte de agua");
  await admin.getByLabel("Mensaje").fill("Mañana de 9 a 12.\nJunten agua.");
  await admin.getByRole("button", { name: "Revisar y enviar" }).click();
  // Hasta que confirma no sale nada.
  await expect(admin.getByText("Les llega a todas las residencias")).toBeVisible();
  await expect(admin.getByRole("article")).toHaveCount(0);
  await admin.getByRole("button", { name: "Enviar a todos" }).click();
  await expect(admin.getByText("El comunicado se envió")).toBeVisible();
  await expect(admin.getByRole("article")).toContainText("Corte de agua");

  const notice = resident.getByRole("link", { name: "Comunicado de la administración" });
  await expect(notice).toContainText("Corte de agua");
  await notice.click();
  await expect(resident).toHaveURL("/residentes/comunicados");
  await expect(resident.getByRole("article")).toContainText("Junten agua.");

  // Ya lo leyó: no se lo recuerda más.
  const list = resident.waitForResponse("**/backend/api/announcements");
  await resident.goto("/residentes");
  await (await list).finished();
  await expect(resident.getByText("No hay visitas esperando")).toBeVisible();
  await expect(notice).toBeHidden();
});

test("si se corta al enviar, reintentar no lo manda dos veces", async ({ openAs }) => {
  const admin = await openAs("admin", PAGE);
  await admin.getByLabel("Título").fill("Corte de luz");
  await admin.getByLabel("Mensaje").fill("Hoy a la tarde.");
  await admin.getByRole("button", { name: "Revisar y enviar" }).click();
  // El servidor lo recibe, pero la respuesta no vuelve.
  let isLost = false;
  await admin.route("**/backend/api/announcements", async (route) => {
    if (route.request().method() !== "POST" || isLost) return route.continue();
    isLost = true;
    await route.fetch();
    await route.abort();
  });
  await admin.getByRole("button", { name: "Enviar a todos" }).click();
  await expect(admin.getByText("No se pudo conectar con el servidor")).toBeVisible();
  await admin.getByRole("button", { name: "Enviar a todos" }).click();
  await expect(admin.getByText("El comunicado se envió")).toBeVisible();
  await admin.reload();
  await expect(admin.getByRole("article")).toHaveCount(1);
});

test("el aviso del teléfono abre los comunicados, y el de una visita, las visitas", async ({
  openAs,
}) => {
  const resident = await openAs("resident");
  const source = await (await resident.request.get("/sw.js")).text();
  const result = await resident.evaluate(async (code) => {
    const handlers: Record<string, (event: unknown) => void> = {};
    const shown: NotificationOptions[] = [];
    const opened: string[] = [];
    new Function("self", code)({
      addEventListener: (name: string, handler: (event: unknown) => void) => {
        handlers[name] = handler;
      },
      registration: {
        showNotification: (_: string, options: NotificationOptions) => shown.push(options),
      },
      clients: { matchAll: async () => [], openWindow: (path: string) => opened.push(path) },
    });
    for (const extra of [{ path: "/residentes/comunicados", sound: true }, {}]) {
      const message = { tag: "a", title: "Título", body: "Texto", ...extra };
      handlers.push({ data: { json: () => message }, waitUntil: () => {} });
      let done: unknown;
      handlers.notificationclick({
        notification: { close: () => {}, data: shown.at(-1)?.data },
        waitUntil: (promise: unknown) => {
          done = promise;
        },
      });
      await done;
    }
    return { silent: shown.map(({ silent }) => silent), opened };
  }, source);
  expect(result).toEqual({
    silent: [false, true],
    opened: ["/residentes/comunicados", "/residentes"],
  });
});

test("un mensaje a una residencia le llega solo a esa casa", async ({ openAs }) => {
  const [admin, resident] = await Promise.all([openAs("admin", PAGE), openAs("resident")]);
  await waitUntilLive(resident);
  await admin.getByLabel("Para").selectOption({ label: "Residencia 12 · Carla Pérez" });
  await admin.getByLabel("Título").fill("Ruidos molestos");
  await admin.getByLabel("Mensaje").fill("Anoche hubo quejas de ruidos.");
  await admin.getByRole("button", { name: "Revisar y enviar" }).click();
  await expect(admin.getByText("Le llega solo a Residencia 12 · Carla Pérez")).toBeVisible();
  await admin.getByRole("button", { name: "Enviar a la residencia" }).click();
  await expect(admin.getByRole("article")).toContainText("Para Residencia 12 · Carla Pérez");

  const notice = resident.getByRole("link", {
    name: /Mensaje de la administración para tu residencia/,
  });
  await expect(notice).toContainText("Ruidos molestos");
  await notice.click();
  await expect(resident.getByRole("article")).toContainText("Solo para tu residencia");
});
