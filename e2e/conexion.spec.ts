import type { Page, Route } from "@playwright/test";
import { showCard } from "./documents";
import {
  askHouse,
  expect,
  logIn,
  scan,
  test,
  visitCard,
  VISITOR,
  VISITOR_NAME,
  waitUntilLive,
} from "./fixtures";

const VISITS = "**/backend/api/visits";
const VISITS_PAGE = "/guardia/visitas";

/** Frena los pedidos que coinciden, con la respuesta ya leída del servidor, hasta soltarlos. */
async function hold(page: Page, url: string, times?: number) {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const held: Promise<void>[] = [];
  await page.route(
    url,
    (route: Route) => {
      const answer = (async () => {
        const response = await route.fetch();
        await released;
        await route.fulfill({ response });
      })();
      held.push(answer);
      return answer;
    },
    { times },
  );
  return {
    count: () => held.length,
    release: async () => {
      release();
      await Promise.all(held);
    },
  };
}

const announce = async (resident: Page, plate = "") => {
  await resident.goto("/residentes/anunciar");
  await resident.getByLabel("Nombre y apellido").fill(VISITOR_NAME);
  await resident.getByLabel("DNI", { exact: true }).fill(VISITOR.document);
  await resident.getByLabel("Patente, si viene en vehículo").fill(plate);
  await resident.getByRole("button", { name: "Anunciar visita" }).click();
  await expect(resident).toHaveURL("/residentes");
};

const request = (resident: Page) =>
  resident.getByRole("article").filter({ hasText: VISITOR_NAME });

test("si a la guardia le falla su rechazo, igual se entera cuando rechaza la casa", async ({
  openAs,
}) => {
  const [guard, resident] = await Promise.all([
    openAs("guard", VISITS_PAGE),
    openAs("resident"),
  ]);
  await askHouse(guard);
  await guard.route("**/reject", (route) => route.abort(), { times: 1 });
  await visitCard(guard).getByRole("button", { name: "Rechazar" }).click();
  await visitCard(guard).getByRole("button", { name: "Rechazar ingreso" }).click();
  await expect(guard.getByText("No se pudo conectar con el servidor")).toBeVisible();

  await request(resident).getByRole("button", { name: "Rechazar" }).click();
  await expect(guard.getByText("Ingreso rechazado", { exact: true })).toBeVisible();
});

test("un DNI leído antes de que cargue la lista encuentra la visita anunciada", async ({
  openAs,
}) => {
  await announce(await openAs("resident"));
  const guard = await openAs("guard", "/login");
  // Lo que se pide al abrir la pantalla queda frenado; lo que se pide al leer el DNI, no.
  const list = await hold(guard, VISITS, 2);
  await guard.goto(VISITS_PAGE);
  await expect.poll(list.count).toBe(2);
  await scan(guard, VISITOR);
  await expect(
    guard.getByRole("dialog", { name: "Compará con el documento" }),
  ).toBeVisible();
  await list.release();
});

test("una respuesta demorada no pisa lo que la casa ya contestó", async ({ openAs }) => {
  const [guard, resident] = await Promise.all([
    openAs("guard", VISITS_PAGE),
    openAs("resident"),
  ]);
  await askHouse(guard);
  const list = await hold(guard, VISITS);
  await guard.reload();
  await waitUntilLive(guard);
  await expect.poll(list.count).toBe(2);
  await request(resident).getByRole("button", { name: "Autorizar ingreso" }).click();
  await expect(visitCard(guard)).toContainText("Autorizada");

  await list.release();
  // La lista demorada ya está en pantalla.
  await guard.waitForTimeout(500);
  await expect(visitCard(guard)).toContainText("Autorizada");
});

test("si falla el segundo pedido de la lista, se muestra lo que trajo el primero", async ({
  openAs,
}) => {
  await announce(await openAs("resident"));
  const guard = await openAs("guard", "/login");
  await guard.route(VISITS, (route) => route.abort());
  const first = await hold(guard, VISITS, 1);
  const failed = guard.waitForEvent("requestfailed", (failure) =>
    failure.url().endsWith("/backend/api/visits"),
  );
  await guard.goto(VISITS_PAGE);
  await failed;
  await first.release();
  await expect(visitCard(guard)).toBeVisible();
});

test("un residente pasa aunque falle la lista de visitas", async ({ openAs }) => {
  const guard = await openAs("guard", VISITS_PAGE);
  await waitUntilLive(guard);
  await guard.route(VISITS, (route) => route.abort());
  await scan(guard, { document: "28111222", lastName: "PEREZ", firstName: "CARLA" });
  await guard.getByRole("button", { name: "Registrar ingreso a Residencia 12" }).click();
  await expect(
    guard.getByRole("listitem").filter({ hasText: "Carla Pérez" }).filter({ hasText: "Ingresó" }),
  ).toBeVisible();
});

test("leer un DNI no hace perder las visitas viejas ya cargadas", async ({
  openAs,
  neighborhood,
}) => {
  const resident = await openAs("resident");
  await announce(resident);
  await resident.getByRole("button", { name: "Cancelar" }).click();
  await resident.getByRole("button", { name: "Cancelar la visita" }).click();
  await expect(resident.getByText("Cancelada")).toBeVisible();

  const guard = await openAs("guard", "/login");
  const [visit] = await (
    await guard.request.get("/backend/api/visits", {
      headers: { Authorization: `Bearer ${neighborhood.accounts.guard.tokens.token}` },
    })
  ).json();
  // Cargar tantas visitas de verdad sería lento: se arman a partir de una.
  const page = (from: number, count: number) =>
    Array.from({ length: count }, (_, index) => ({
      ...visit,
      id: from - index,
      visitorName: `Visita ${from - index}`,
    }));
  await guard.route(/\/backend\/api\/visits(\?|$)/, (route) =>
    route.fulfill({
      json: route.request().url().includes("before=") ? page(950, 5) : page(1000, 50),
    }),
  );
  await guard.goto(VISITS_PAGE);
  await expect(guard.getByRole("article")).toHaveCount(50);
  await guard.getByRole("button", { name: "Ver anteriores" }).click();
  await expect(guard.getByRole("article")).toHaveCount(55);

  await scan(guard, VISITOR);
  const form = guard.getByRole("dialog", { name: "Pedir autorización" });
  await expect(form).toBeVisible();
  await guard.keyboard.press("Escape");
  await expect(guard.getByRole("article")).toHaveCount(55);
});

test("el control del carnet es siempre el de la última foto", async ({ openAs }) => {
  await announce(await openAs("resident"), "AB123CD");
  const guard = await openAs("guard", VISITS_PAGE);
  const draw = (text: string) =>
    guard.evaluate((value) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 400;
      const context = canvas.getContext("2d")!;
      context.fillStyle = "white";
      context.fillRect(0, 0, 1000, 400);
      context.fillStyle = "black";
      context.font = "90px Arial";
      context.fillText(value, 100, 220);
      return canvas.toDataURL("image/png").split(",")[1];
    }, text);
  const [own, blank] = [await draw(VISITOR.document), await draw("")];

  await visitCard(guard).getByRole("button", { name: "Llegó: comparar datos" }).click();
  const photo = guard.getByLabel("Foto: Carnet de conducir");
  const take = (data: string) =>
    photo.setInputFiles({
      name: "carnet.png",
      mimeType: "image/png",
      buffer: Buffer.from(data, "base64"),
    });
  const matches = guard.getByText(`El carnet tiene el DNI de ${VISITOR_NAME}`);

  const reader = await hold(guard, "**/worker.min.js", 1);
  await take(own);
  await expect.poll(reader.count).toBe(1);
  await take(blank);
  await expect(guard.getByText("No se pudo leer el DNI en el carnet")).toBeVisible({
    timeout: 30_000,
  });
  const closed = guard.waitForEvent("worker").then((worker) => worker.waitForEvent("close"));
  await reader.release();
  await Promise.race([closed, guard.waitForTimeout(6_000)]);
  await expect(matches).toBeHidden();

  // Con una sola foto, el control sí la reconoce.
  await take(own);
  await expect(matches).toBeVisible({ timeout: 30_000 });
});

test("si se cancela un pedido, la guardia ve por qué suena el aviso", async ({
  openAs,
  neighborhood,
}) => {
  const [guard, admin] = await Promise.all([
    openAs("guard", VISITS_PAGE),
    openAs("admin", "/administracion/usuarios"),
  ]);
  await askHouse(guard);
  const { id } = neighborhood.accounts.resident;
  const deleted = await admin.request.delete(`/backend/api/users/${id}`, {
    headers: { Authorization: `Bearer ${neighborhood.accounts.admin.tokens.token}` },
  });
  expect(deleted.ok()).toBe(true);
  await expect(guard.getByText("Pedido cancelado", { exact: true })).toBeVisible();
});

test("la patente se encuentra aunque se anuncie con espacios", async ({ openAs }) => {
  await announce(await openAs("resident"), "AB 123 CD");
  const guard = await openAs("guard", VISITS_PAGE);
  await guard.getByRole("searchbox").fill("AB123CD");
  await expect(visitCard(guard)).toContainText("AB123CD");
});

for (const [what, url] of [
  ["el lector", "**/zxing_reader.wasm"],
  ["una parte de la app", "**/_next/static/chunks/*.js"],
]) {
  test(`el puesto se recupera solo si se corta la conexión al cargar ${what}`, async ({
    openAs,
  }) => {
    const station = await openAs("station", "/login");
    let isDown = true;
    let failed = 0;
    // Los archivos de la pantalla llegan; falla lo que se pide después de abrirla.
    await station.route(url, async (route) => {
      const isLate = await station
        .evaluate(() => document.querySelector("video") !== null)
        .catch(() => false);
      if (!isDown || !isLate) return route.continue();
      failed++;
      return route.abort();
    });
    await station.goto("/puesto");
    const title = station.getByRole("heading").first();
    await expect(title).toHaveText("La cámara no funciona");
    expect(failed).toBeGreaterThan(0);
    isDown = false;
    await expect(title).toHaveText("Acercá tu DNI a la cámara");
    await showCard(station, VISITOR);
    await expect(title).toHaveText("No pudimos avisar");
  });
}

test("si se corta al crear el titular, puede entrar con el PIN que eligió", async ({
  openDevice,
  neighborhood,
}) => {
  const page = await openDevice();
  const { username, tokens } = neighborhood.accounts.admin;
  const house = `casa-${username}`;
  const created = await page.request.post("/backend/api/users", {
    headers: { Authorization: `Bearer ${tokens.token}` },
    data: { username: house, fullName: "Olga Nueva", role: "RESIDENT", unit: "30" },
  });
  const { password } = await created.json();
  await logIn(page, house, password);

  await page.route("**/session", (route) => route.abort(), { times: 1 });
  await page.getByLabel("Nombre y apellido").fill("Olga Nueva");
  await page.getByLabel(/PIN/).first().fill("2468");
  await page.getByRole("button", { name: "Crear y entrar" }).click();
  await page.getByRole("button", { name: "Olga Nueva", exact: true }).click();
  await page.getByLabel("Ingresá tu PIN").fill("2468");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Esperan tu respuesta" })).toBeVisible();
});

test("al girar una tablet con el menú abierto, la pantalla sigue respondiendo", async ({
  openAs,
}) => {
  const guard = await openAs("guard", VISITS_PAGE);
  await guard.setViewportSize({ width: 820, height: 1180 });
  await guard.getByRole("button", { name: "Abrir navegación" }).click();
  await expect(guard.getByRole("dialog", { name: "Navegación" })).toBeVisible();
  await guard.setViewportSize({ width: 1180, height: 820 });
  await guard.getByRole("button", { name: "Leer DNI" }).first().click({ timeout: 5_000 });
  await expect(guard.getByRole("dialog", { name: "Leer DNI" })).toBeVisible();
});

test("leer un DNI sin conexión no dice que algo pudo haberse guardado", async ({ openAs }) => {
  const guard = await openAs("guard", VISITS_PAGE);
  await guard.route("**/access/identify", (route) => route.abort());
  await scan(guard, VISITOR);
  const failure = guard.getByRole("alert").filter({ hasText: "No se pudo conectar" });
  await expect(failure).toBeVisible();
  await expect(failure).not.toContainText("se guardó");
});

test("si no carga la lista, la casa no lee que no hay nadie esperando", async ({ openAs }) => {
  const resident = await openAs("resident", "/login");
  const list = "**/backend/api/visits/mis-visitas";
  await resident.route(list, (route) => route.abort());
  await resident.goto("/residentes");
  await expect(resident.getByText("No pudimos cargar las visitas")).toBeVisible();
  await expect(resident.getByText("No hay visitas esperando")).toBeHidden();
  await expect(resident.getByText("No hay visitas por llegar")).toBeHidden();

  await resident.unroute(list);
  await resident.getByRole("button", { name: "Reintentar" }).click();
  await expect(resident.getByText("No hay visitas esperando")).toBeVisible();
});
