import type { Locator, Page } from "@playwright/test";
import {
  expect,
  test,
  VISITOR,
  VISITOR_NAME,
  visitCard,
  waitUntilLive,
} from "./fixtures";

/** Sin espacios: no tienen dónde cortarse solos. */
const LONG_HOUSE = "Familiafernandezdelacruzyarreguietchegoyenmaximiliano";
const LONG_NOTE = `porton${"lateral".repeat(20)}`;

/** En el celular `window.innerWidth` crece con el contenido: se mide contra la pantalla. */
const pageOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth).then(
    (width) => width - (page.viewportSize()?.width ?? 0),
  );
const dialogOverflow = (dialog: Locator) =>
  dialog.evaluate((element) => element.scrollWidth - element.clientWidth);

test("un lugar largo en una tarea no se sale de la pantalla", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { admin, guard } = neighborhood.accounts;
  const response = await request.fetch("/backend/api/tasks", {
    method: "POST",
    headers: { Authorization: `Bearer ${admin.tokens.token}` },
    data: {
      requestId: crypto.randomUUID(),
      assigneeId: guard.id,
      title: "Revisar el portón",
      // El máximo que acepta la API.
      place: LONG_NOTE.slice(0, 120),
    },
  });
  expect(response.ok()).toBe(true);

  const page = await openAs("guard", "/guardia/tareas");
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(page.getByRole("article")).toContainText(LONG_NOTE.slice(0, 120));
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
});

test("Usuarios entra en un teléfono angosto", async ({ openAs }) => {
  const page = await openAs("admin", "/administracion/usuarios");
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.getByRole("heading", { name: /Residencias/ })).toBeVisible();
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
});

test("a 320 px los botones de la barra quedan en una línea y se pueden tocar", async ({
  openAs,
}) => {
  const page = await openAs("guard");
  await page.setViewportSize({ width: 320, height: 640 });
  for (const name of ["Leer DNI", "Escribir novedad"]) {
    const button = page.locator("[data-thumb-bar]").getByRole("button", { name });
    await expect(button).toBeVisible();
    // Cuántos renglones ocupa el texto del botón, sin contar el ícono.
    const lines = await button.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element.lastChild!);
      return range.getClientRects().length;
    });
    expect(lines, name).toBe(1);
    const box = (await button.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  }
});

test("una nota y un nombre de casa largos no se salen de la pantalla", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { admin, resident, guard } = neighborhood.accounts;
  const send = async (
    method: "PATCH" | "POST",
    path: string,
    token: string,
    data: object,
  ) => {
    const response = await request.fetch(`/backend${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      data,
    });
    expect(response.ok(), path).toBe(true);
    return response.json();
  };
  await send("PATCH", `/api/users/${resident.id}`, admin.tokens.token, {
    fullName: LONG_HOUSE,
  });
  const announce = () =>
    send("POST", "/api/visits", resident.tokens.token, {
      visitorName: VISITOR_NAME,
      visitorDocument: VISITOR.document,
      note: LONG_NOTE,
      scheduledAt: new Date(Date.now() + 3_600_000).toISOString(),
    });
  await announce();

  const gate = await openAs("guard", "/guardia/visitas");
  await expect(visitCard(gate)).toContainText(LONG_NOTE);
  await expect(visitCard(gate)).toContainText(LONG_HOUSE);
  expect(await pageOverflow(gate)).toBeLessThanOrEqual(0);

  await visitCard(gate)
    .getByRole("button", { name: "Llegó: comparar datos" })
    .click();
  const compare = gate.getByRole("dialog", {
    name: "Compará con el documento",
  });
  await expect(compare).toContainText(LONG_HOUSE);
  expect(await dialogOverflow(compare)).toBeLessThanOrEqual(0);

  // Con tres entradas figura como frecuente en el reporte.
  for (let time = 0; time < 3; time++) {
    const { id } = await announce();
    await send("POST", `/api/visits/${id}/entry`, guard.tokens.token, {});
    await send("POST", `/api/visits/${id}/exit`, guard.tokens.token, {});
  }
  const office = await openAs("admin", "/administracion/reportes");
  await office
    .getByRole("button", { name: new RegExp(VISITOR_NAME) })
    .click();
  const report = office.getByRole("dialog", { name: VISITOR_NAME });
  await expect(report.getByRole("article").first()).toContainText(LONG_HOUSE);
  expect(await dialogOverflow(report)).toBeLessThanOrEqual(0);
});

test("a 320 px el aviso de error no tapa \"Atender\" y se puede cerrar", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident, station } = neighborhood.accounts;
  // El máximo que acepta la API.
  const visitorName = "Maximiliano".repeat(14).slice(0, 150);
  const post = async (path: string, token: string, data: object) => {
    const response = await request.fetch(`/backend/api${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      data,
    });
    expect(response.ok(), path).toBe(true);
  };
  await post("/visits/manual", guard.tokens.token, {
    visitorName,
    visitorDocument: VISITOR.document,
    residentId: resident.id,
  });

  const page = await openAs("guard");
  await page.setViewportSize({ width: 320, height: 640 });
  await waitUntilLive(page);
  const attention = page.locator("#atencion");
  await page.route("**/reject", (route) => route.abort());
  await attention.getByRole("button", { name: `Rechazar a ${visitorName}` }).click();
  await attention.getByRole("button", { name: "Rechazar ingreso" }).click();
  const failure = page.getByRole("alert").filter({ hasText: "Rechazo de" });
  await expect(failure).toBeVisible();

  // Escribiendo, la lectura del puesto espera como aviso en vez de abrir la ventana.
  await attention.getByLabel("Motivo del rechazo (opcional)").focus();
  await post("/station/readings", station.tokens.token, {
    document: VISITOR.document,
    firstName: "Ana",
    lastName: "Peña",
  });
  const attend = page.getByRole("button", { name: "Atender" });
  await expect(attend).toBeVisible();
  // Falla si otra cosa está encima.
  await attend.click({ trial: true });

  const close = failure.getByRole("button", { name: "Cerrar" });
  await expect(close).toBeInViewport({ ratio: 1 });
  const box = (await close.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(await dialogOverflow(failure)).toBeLessThanOrEqual(0);
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
  await close.click();
  await expect(failure).toBeHidden();
});

test("a 320 px la casa puede responder y anunciar con un nombre larguísimo", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  // El máximo que acepta la API.
  const visitorName = "Maximiliano".repeat(14).slice(0, 150);
  const response = await request.fetch("/backend/api/visits/manual", {
    method: "POST",
    headers: { Authorization: `Bearer ${guard.tokens.token}` },
    data: { visitorName, visitorDocument: VISITOR.document, residentId: resident.id },
  });
  expect(response.ok()).toBe(true);

  const page = await openAs("resident");
  await page.setViewportSize({ width: 320, height: 640 });
  const card = page.getByRole("article").filter({ hasText: visitorName });
  const announce = page.getByRole("link", { name: "Anunciar visita" });
  for (const name of ["Autorizar ingreso", "Rechazar"]) {
    // Falla si otra cosa está encima.
    await card.getByRole("button", { name }).click({ trial: true });
    await expect(announce).toBeInViewport({ ratio: 1 });
    await announce.click({ trial: true });
  }
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
});
