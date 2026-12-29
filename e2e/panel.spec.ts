import type { APIRequestContext } from "@playwright/test";
import {
  askHouse,
  expect,
  test,
  visitCard,
  VISITOR,
  VISITOR_NAME,
  waitUntilLive,
} from "./fixtures";

async function call(
  request: APIRequestContext,
  token: string,
  path: string,
  data?: object,
) {
  const response = await request.fetch(`/backend/api${path}`, {
    method: data ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}` },
    data,
  });
  expect(response.ok(), path).toBe(true);
  return response.json();
}

test("desde el panel no se entra sin la respuesta de la casa, y con ella quedan entrada y salida", async ({
  openAs,
}) => {
  const [guard, resident] = await Promise.all([openAs("guard"), openAs("resident")]);
  const attention = guard.locator("#atencion");
  const inside = guard.locator("#adentro");
  await askHouse(guard);

  await expect(attention).toContainText("Esperando a la residencia");
  await expect(attention.getByRole("button", { name: "Validar ingreso" })).toBeHidden();
  await expect(guard.getByRole("link", { name: /Esperando\s*1/ })).toBeVisible();

  await resident
    .getByRole("article")
    .filter({ hasText: VISITOR_NAME })
    .getByRole("button", { name: "Autorizar ingreso" })
    .click();
  await guard.getByRole("button", { name: "Más tarde" }).click();
  await attention.getByRole("button", { name: "Validar ingreso" }).click();
  await guard.getByRole("button", { name: "Coincide, dejar ingresar" }).click();
  await expect(attention).toContainText(`Ingreso registrado: ${VISITOR_NAME}.`);

  await inside.getByRole("button", { name: `Detalle de ${VISITOR_NAME}` }).click();
  const detail = guard.getByRole("dialog", { name: VISITOR_NAME });
  await detail.getByRole("button", { name: "Cerrar" }).click();
  await inside.getByRole("button", { name: "Registrar salida" }).click();
  await inside.getByRole("button", { name: "Confirmar salida" }).click();
  await expect(inside).toContainText(`Salida registrada: ${VISITOR_NAME}.`);
  await expect(inside).toContainText("No hay visitas adentro");
});

for (const path of ["/guardia", "/guardia/visitas"]) {
  test(`la salida se confirma, y cancelar no registra nada (${path})`, async ({
    openAs,
    neighborhood,
    request,
  }) => {
    const { guard, resident } = neighborhood.accounts;
    const gate = (route: string, data?: object) =>
      call(request, guard.tokens.token, route, data);
    const { id } = await gate("/visits/manual", {
      visitorName: VISITOR_NAME,
      visitorDocument: VISITOR.document,
      residentId: resident.id,
    });
    await call(request, resident.tokens.token, `/visits/${id}/approve`, {});
    await gate(`/visits/${id}/entry`, {});
    const status = async () => (await gate("/visits"))[0].status;

    const page = await openAs("guard", path);
    const area = path === "/guardia" ? page.locator("#adentro") : visitCard(page);
    const exit = area.getByRole("button", { name: "Registrar salida" });
    const question = area.getByRole("group", {
      name: `Confirmar la salida de ${VISITOR_NAME}`,
    });
    const cancel = question.getByRole("button", { name: "Cancelar" });

    await exit.click();
    await expect(question).toContainText(VISITOR_NAME);
    await cancel.click();
    await expect(question).toBeHidden();

    // Con teclado: el foco cae en "Cancelar", así que dos Enter seguidos no registran.
    await exit.press("Enter");
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(exit).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(question).toBeHidden();
    expect(await status()).toBe("IN_PROGRESS");

    await exit.press("Enter");
    await question.getByRole("button", { name: "Confirmar salida" }).press("Enter");
    await expect.poll(status).toBe("COMPLETED");
  });
}

test("con muchas esperando, ninguna autorizada queda escondida", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  const ids: number[] = [];
  for (let number = 1; number <= 5; number++) {
    const { id } = await call(request, guard.tokens.token, "/visits/manual", {
      visitorName: `Visita ${number}`,
      visitorDocument: `3000000${number}`,
      residentId: resident.id,
    });
    ids.push(id);
  }
  const approve = (id: number) =>
    call(request, resident.tokens.token, `/visits/${id}/approve`, {});
  // La última que se cargó: por orden de llegada quedaría fuera de las primeras.
  await approve(ids[4]);

  const page = await openAs("guard");
  const attention = page.locator("#atencion");
  const rows = attention.getByRole("listitem");
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toContainText("Visita 5");
  const all = attention.getByRole("button", { name: "Ver todas (5)" });
  await all.click();
  await expect(rows).toHaveCount(5);
  await attention.getByRole("button", { name: "Ver menos" }).click();
  await expect(rows).toHaveCount(3);

  // Con más autorizadas que lugares, se muestran todas.
  for (const id of ids.slice(1, 4)) await approve(id);
  await page.reload();
  await expect(rows).toHaveCount(4);
  await expect(rows.filter({ hasText: "falta registrar el ingreso" })).toHaveCount(4);
  await expect(all).toBeVisible();
});

const VISITS = /\/backend\/api\/visits(\?|$)/;

for (const path of ["/guardia", "/guardia/visitas", "/guardia/bitacora"]) {
  test(`el aviso de novedad guardada no queda tapado (${path})`, async ({ openAs }) => {
    const page = await openAs("guard", path);
    await page.getByRole("button", { name: "Escribir novedad" }).click();
    const dialog = page.getByRole("dialog", { name: "Escribir novedad" });
    await dialog.getByLabel("¿Qué pasó?").fill("Se cortó la luz del portón");
    await dialog.getByRole("button", { name: "Guardar novedad" }).click();

    const notice = page.getByText("La novedad quedó guardada");
    await expect(notice).toBeVisible();
    // `toBeVisible` no ve si algo lo tapa: se pregunta qué hay en cada punto del aviso.
    const isOnTop = await notice.evaluate((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const xs = [left + 16, (left + right) / 2, right - 16];
      const ys = [top + 4, (top + bottom) / 2, bottom - 4];
      return xs.every((x) => ys.every((y) => element.contains(document.elementFromPoint(x, y))));
    });
    expect(isOnTop).toBe(true);
  });
}

/** Pedidos sin responder, en el orden en que vencen. */
async function askFor(
  request: APIRequestContext,
  token: string,
  residentId: number,
  amount: number,
) {
  const ids: number[] = [];
  for (let number = 1; number <= amount; number++) {
    const { id } = await call(request, token, "/visits/manual", {
      visitorName: `Visita ${number}`,
      visitorDocument: `3000000${number}`,
      residentId,
    });
    ids.push(id);
  }
  return ids;
}

test("el motivo que se está escribiendo no se pierde si cambia la prioridad", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  const ids = await askFor(request, guard.tokens.token, resident.id, 4);
  const answer = (id: number, what: "approve" | "reject") =>
    call(request, resident.tokens.token, `/visits/${id}/${what}`, {});

  const page = await openAs("guard");
  await waitUntilLive(page);
  const attention = page.locator("#atencion");
  const reason = attention.getByLabel("Motivo del rechazo (opcional)");
  await attention.getByRole("button", { name: "Rechazar a Visita 3" }).click();
  await reason.fill("No coincide la foto");

  // La cuarta pasa adelante y la tercera queda después del corte.
  await answer(ids[3], "approve");
  await expect(
    attention.getByRole("button", { name: "Validar ingreso de Visita 4" }),
  ).toBeVisible();
  await expect(reason).toHaveValue("No coincide la foto");
  // El aviso de que la casa respondió; en el teléfono queda encima de la lista.
  await page.getByRole("button", { name: "Más tarde" }).click();

  // La casa contesta antes: se dice qué pasó.
  await answer(ids[2], "reject");
  await expect(attention.getByRole("alert")).toContainText(
    "rechazó el ingreso de Visita 3. Tu rechazo no se envió.",
  );
  await page
    .locator('[aria-live="assertive"]')
    .getByRole("button", { name: "Entendido" })
    .click();
  await attention.getByRole("button", { name: "Entendido" }).click();
  await expect(attention.getByRole("alert")).toBeHidden();
});

test("si el rechazo desde el panel falla, queda lo escrito", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  await askFor(request, guard.tokens.token, resident.id, 1);

  const page = await openAs("guard");
  const attention = page.locator("#atencion");
  const reason = attention.getByLabel("Motivo del rechazo (opcional)");
  const confirm = attention.getByRole("button", { name: "Rechazar ingreso" });
  await attention.getByRole("button", { name: "Rechazar a Visita 1" }).click();
  await reason.fill("No coincide la foto");

  await page.route("**/reject", (route) => route.abort(), { times: 1 });
  await confirm.click();
  await expect(page.getByRole("alert").filter({ hasText: "No se pudo conectar" })).toBeVisible();
  await expect(reason).toHaveValue("No coincide la foto");

  await confirm.click();
  await expect(attention).toContainText("Nadie está esperando en la puerta");
  await expect(attention.getByRole("alert")).toBeHidden();
});

test("con \"reducir movimiento\" nada se repite", async ({ openAs }) => {
  const page = await openAs("guard");
  await page.emulateMedia({ reducedMotion: "reduce" });
  // La lista no llega nunca: la pantalla queda cargando.
  await page.route(VISITS, () => {});
  await page.reload();

  await expect(page.locator("#atencion").getByText("Cargando visitas...")).toBeAttached();
  const repeats = await page
    .locator(".animate-pulse")
    .evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).animationIterationCount),
    );
  expect(repeats.length).toBeGreaterThan(0);
  expect(repeats.filter((count) => count !== "1" && count !== "")).toEqual([]);
});

test("cuando \"Reintentar\" trae las visitas, el error se va", async ({ openAs }) => {
  const page = await openAs("guard", "/guardia/visitas");
  await waitUntilLive(page);
  await page.route(VISITS, (route) => route.abort());
  await page.reload();
  await waitUntilLive(page);

  const failure = page.getByRole("alert").filter({ hasText: "No se pudo conectar" }).first();
  const retry = page.getByRole("button", { name: "Reintentar" });
  await expect(failure).toBeVisible();
  await expect(retry).toBeEnabled();

  await page.unroute(VISITS);
  await retry.click();
  await expect(page.getByText("No hay visitas para mostrar")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrar", exact: true })).toBeHidden();
});
