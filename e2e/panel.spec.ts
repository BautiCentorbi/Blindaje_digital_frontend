import type { APIRequestContext, Route } from "@playwright/test";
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
  await expect(guard.getByRole("link", { name: /Para atender ahora\s*1/ })).toBeVisible();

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
  // Con el mouse, el foco queda en la sección sin rodearla, aunque después se toque una tecla.
  await expect(inside).toBeFocused();
  await expect(inside).toHaveAccessibleName("Visitas adentro");
  await guard.keyboard.press("Shift");
  await expect(inside).toHaveCSS("outline-style", "none");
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

    // Si falla, el foco vuelve al botón.
    await page.route("**/exit", (route) => route.abort(), { times: 1 });
    await exit.press("Enter");
    await question.getByRole("button", { name: "Confirmar salida" }).press("Enter");
    await expect(exit).toBeFocused();

    await exit.press("Enter");
    await question.getByRole("button", { name: "Confirmar salida" }).press("Enter");
    await expect.poll(status).toBe("COMPLETED");
    // La fila se va: el foco queda en su sección y no al principio de la página.
    await expect(exit).toBeHidden();
    await expect(
      path === "/guardia" ? area : page.getByRole("region", { name: "Lista de visitas" }),
    ).toBeFocused();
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

test("el rechazo que termina no cierra el que se está escribiendo para otra persona", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  await askFor(request, guard.tokens.token, resident.id, 2);

  const page = await openAs("guard");
  const attention = page.locator("#atencion");
  const reason = attention.getByLabel("Motivo del rechazo (opcional)");
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/reject", async (route) => {
    await held;
    await route.continue();
  });
  const answered = page.waitForResponse("**/reject");

  await attention.getByRole("button", { name: "Rechazar a Visita 1" }).click();
  await attention.getByRole("button", { name: "Rechazar ingreso" }).click();
  await attention.getByRole("button", { name: "Rechazar a Visita 2" }).click();
  await reason.fill("No coincide la foto");

  // Mientras sale, a la primera no se la puede rechazar de nuevo.
  await expect(
    attention.getByRole("button", { name: "Rechazar a Visita 1" }),
  ).toBeDisabled();

  release();
  expect((await answered).ok()).toBe(true);
  await expect(
    attention.getByRole("button", { name: "Rechazar a Visita 1" }),
  ).toBeHidden();
  await expect(attention.getByRole("listitem")).toHaveCount(1);
  await expect(reason).toHaveValue("No coincide la foto");
  await expect(attention.getByRole("alert")).toBeHidden();
});

test("si ese rechazo falla, dice de quién es y lo escrito vuelve al abrirlo", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  await askFor(request, guard.tokens.token, resident.id, 2);

  const page = await openAs("guard");
  const attention = page.locator("#atencion");
  const reason = attention.getByLabel("Motivo del rechazo (opcional)");
  const rejectFirst = attention.getByRole("button", { name: "Rechazar a Visita 1" });
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/reject", async (route) => {
    await held;
    await route.fulfill({ status: 500, json: { message: "Falló el servidor" } });
  });
  const answered = page.waitForResponse("**/reject");

  await rejectFirst.click();
  await reason.fill("Trae otro documento");
  await attention.getByRole("button", { name: "Rechazar ingreso" }).click();
  await attention.getByRole("button", { name: "Rechazar a Visita 2" }).click();
  await reason.fill("No coincide la foto");

  release();
  await answered;
  await expect(page.getByRole("alert").filter({ hasText: "Rechazo de Visita 1" })).toBeVisible();
  await expect(rejectFirst).toBeEnabled();
  await expect(reason).toHaveValue("No coincide la foto");
  await rejectFirst.click();
  await expect(reason).toHaveValue("Trae otro documento");
});

for (const [width, height] of [
  [360, 640],
  [320, 568],
  [568, 320],
  [1366, 600],
]) {
  test(`quien está en la puerta se ve sin desplazar, haya los avisos que haya (${width}×${height})`, async ({
    openAs,
    neighborhood,
    request,
  }) => {
    const { guard, resident, station } = neighborhood.accounts;
    const ids = await askFor(request, guard.tokens.token, resident.id, 3);
    const page = await openAs("guard", "/guardia/visitas");
    await page.setViewportSize({ width, height });
    await waitUntilLive(page);
    await page.getByLabel("Buscar visitas").focus();
    for (const id of ids) {
      await call(request, resident.tokens.token, `/visits/${id}/approve`, {});
    }
    const answers = page.getByRole("button", { name: "Registrar ingreso", exact: true });
    await expect(answers).toHaveCount(3);
    // Recorridos hasta el último antes de que llegue alguien.
    await answers.last().scrollIntoViewIfNeeded();

    await call(request, station.tokens.token, "/station/readings", {
      document: VISITOR.document,
      firstName: "Ana",
      lastName: "Peña",
    });
    const attend = page.getByRole("button", { name: "Atender" });
    await expect(attend).toBeVisible();
    // Primero también para el teclado y el lector de pantalla.
    await expect(page.locator('[aria-live="assertive"] > div').first()).toContainText(
      "Hay alguien en la entrada",
    );
    // Sin desplazar: el aviso entero en pantalla, sobre la barra y sin nada encima.
    await expect
      .poll(() =>
        attend.evaluate((button) => {
          const card = button.parentElement!.parentElement!.getBoundingClientRect();
          const bar = document.querySelector("[data-thumb-bar]")!;
          const limit =
            getComputedStyle(bar).position === "fixed"
              ? bar.getBoundingClientRect().top
              : window.innerHeight;
          const { left, top, width: w, height: h } = button.getBoundingClientRect();
          return (
            card.top >= 0 &&
            card.bottom <= limit &&
            button.contains(document.elementFromPoint(left + w / 2, top + h / 2))
          );
        }),
      )
      .toBe(true);
    // Los demás siguen al alcance.
    await answers.last().click({ trial: true });
  });
}

for (const width of [320, 360]) {
  test(`los tres números del resumen quedan a la misma altura (${width} px)`, async ({
    openAs,
  }) => {
    const page = await openAs("guard");
    await page.setViewportSize({ width, height: 640 });
    const numbers = page.locator("a[href^='#'] > span.tabular-nums");
    await expect(numbers).toHaveCount(3);
    await expect
      .poll(async () => {
        const tops = await numbers.evaluateAll((elements) =>
          elements.map((element) => element.getBoundingClientRect().top),
        );
        return Math.max(...tops) - Math.min(...tops);
      })
      .toBeLessThan(1);
  });
}

test("varios avisos a la vez no se tapan entre sí ni tapan la barra del teléfono", async ({
  openAs,
  neighborhood,
  request,
  isMobile,
}) => {
  const { admin, guard, resident, station } = neighborhood.accounts;
  const [id] = await askFor(request, guard.tokens.token, resident.id, 1);
  const page = await openAs("guard", "/guardia/visitas");
  await waitUntilLive(page);
  // Escribiendo, la lectura del puesto espera como aviso en vez de abrir la ventana.
  await page.getByLabel("Buscar visitas").focus();

  await call(request, resident.tokens.token, `/visits/${id}/approve`, {});
  await call(request, admin.tokens.token, "/tasks", {
    requestId: crypto.randomUUID(),
    assigneeId: guard.id,
    title: "Revisar las luces del perímetro",
  });
  await call(request, station.tokens.token, "/station/readings", {
    document: VISITOR.document,
    firstName: "Ana",
    lastName: "Peña",
  });

  const alerts = page.locator('[aria-live="assertive"] > div, [aria-live="polite"] > div[role="status"]');
  await expect(alerts).toHaveCount(3);
  const attend = page.getByRole("button", { name: "Atender" });
  for (const action of [
    page.getByRole("button", { name: "Registrar ingreso", exact: true }),
    page.getByRole("link", { name: "Ver tareas" }).last(),
    attend,
  ]) {
    // Falla si otra cosa está encima.
    await action.click({ trial: true });
  }

  const boxes = () =>
    alerts.evaluateAll((elements) =>
      elements
        .map((element) => element.parentElement!.getBoundingClientRect())
        .map(({ top, bottom }) => ({ top, bottom })),
    );
  await expect
    .poll(async () => {
      const lists = (await boxes()).sort((left, right) => left.top - right.top);
      return lists.every((box, index) => index === 0 || box.top >= lists[index - 1].bottom - 0.5);
    })
    .toBe(true);
  if (isMobile) {
    const bar = (await page.locator("[data-thumb-bar]").boundingBox())!;
    for (const { bottom } of await boxes()) expect(bottom).toBeLessThanOrEqual(bar.y);
    await page.getByRole("button", { name: "Leer DNI" }).click({ trial: true });
  }

  // La ventana que abre un aviso se puede usar.
  await attend.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).toBeHidden();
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
  // Sin conexión en vivo no hay recargas automáticas: las visitas solo las trae el botón.
  await page.routeWebSocket(/\/ws$/, () => {});
  await page.reload();

  const failure = page.getByRole("alert").filter({ hasText: "No se pudo conectar" }).first();
  const retry = page.getByRole("button", { name: "Reintentar" });
  await expect(failure).toBeVisible();
  await expect(retry).toBeEnabled();

  await page.unroute(VISITS);
  await retry.click();
  await expect(page.getByText("No hay visitas para mostrar")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrar", exact: true })).toBeHidden();
});

test("una recarga automática que sale bien borra el error de carga, no el de una acción", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  await askFor(request, guard.tokens.token, resident.id, 1);
  const page = await openAs("guard");
  const connections: { close: () => Promise<void> }[] = [];
  await page.routeWebSocket(/\/ws$/, (socket) => {
    socket.connectToServer();
    connections.push(socket);
  });
  /** Corta la conexión en vivo: al volver, la pantalla pide la lista de nuevo. */
  const disconnect = async () => {
    await expect.poll(() => connections.length).toBeGreaterThan(0);
    await Promise.all(connections.splice(0).map((socket) => socket.close()));
  };
  const attention = page.locator("#atencion");
  const failure = page.getByRole("alert").filter({ hasText: "No se pudo conectar" });

  await page.route(VISITS, (route) => route.abort());
  await page.reload();
  await expect(failure).toBeVisible();

  await page.unroute(VISITS);
  await disconnect();
  await expect(attention).toContainText("Visita 1");
  await expect(failure).toBeHidden();

  await page.route("**/reject", (route) => route.abort());
  await page.getByRole("button", { name: "Rechazar a Visita 1" }).click();
  await page.getByRole("button", { name: "Rechazar ingreso" }).click();
  await expect(failure).toContainText("Rechazo de Visita 1");

  await disconnect();
  // Cargada sin conexión en vivo: si aparece es porque la recarga ya se aplicó.
  await call(request, guard.tokens.token, "/visits/manual", {
    visitorName: "Visita 2",
    visitorDocument: "30000002",
    residentId: resident.id,
  });
  await expect(attention).toContainText("Visita 2");
  await expect(failure).toContainText("Rechazo de Visita 1");
});

test("un pedido que nunca responde libera el botón y avisa que no se pudo confirmar", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  await askFor(request, guard.tokens.token, resident.id, 1);

  const page = await openAs("guard", "/login");
  // El reloj de la prueba permite adelantar el tiempo límite sin esperarlo.
  await page.clock.install();
  await page.goto("/guardia");
  const attention = page.locator("#atencion");
  await attention.getByRole("button", { name: "Rechazar a Visita 1" }).click();
  await page.route("**/reject", () => {});
  const sent = page.waitForRequest("**/reject");
  await attention.getByRole("button", { name: "Rechazar ingreso" }).click();
  await sent;
  await expect(attention.getByRole("button", { name: "Rechazando..." })).toBeDisabled();

  await page.clock.fastForward(20_000);
  await expect(
    page.getByRole("alert").filter({ hasText: "no pudimos confirmar si se guardó" }),
  ).toBeVisible();
  await expect(attention.getByRole("button", { name: "Rechazar ingreso" })).toBeEnabled();
});

test("un rechazo que llegó sin que volviera la respuesta figura como rechazado", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  await askFor(request, guard.tokens.token, resident.id, 1);

  const page = await openAs("guard", "/login");
  // Sin avisos en vivo: el estado real solo puede llegar con la recarga de la lista.
  await page.routeWebSocket(/\/ws$/, () => {});
  await page.route("**/reject", async (route) => {
    await route.fetch();
    await route.abort();
  });
  await page.goto("/guardia");
  const attention = page.locator("#atencion");
  await attention.getByRole("button", { name: "Rechazar a Visita 1" }).click();
  await attention.getByRole("button", { name: "Rechazar ingreso" }).click();

  await expect(attention.getByRole("alert")).toContainText(
    "El ingreso de Visita 1 quedó rechazado.",
  );
  await expect(attention.getByRole("alert")).not.toContainText("no se envió");
  // La recarga no borra el error, ni avisa como ajeno el rechazo propio.
  await expect(
    page.getByRole("alert").filter({ hasText: "Rechazo de Visita 1" }),
  ).toBeVisible();
  await expect(page.getByText("Ingreso rechazado", { exact: true })).toBeHidden();
});

for (const { title, fail, isDenied } of [
  {
    title: "no salió",
    fail: (route: Route) => route.abort(),
    isDenied: false,
  },
  {
    title: "el servidor negó",
    fail: (route: Route) => route.fulfill({ status: 409, json: { message: "No se puede" } }),
    isDenied: true,
  },
]) {
  test(`si después de un rechazo que ${title} rechaza la casa, se dice qué pasó`, async ({
    openAs,
    neighborhood,
    request,
  }) => {
    const { guard, resident } = neighborhood.accounts;
    const [id] = await askFor(request, guard.tokens.token, resident.id, 1);

    const page = await openAs("guard");
    await waitUntilLive(page);
    const attention = page.locator("#atencion");
    await page.route("**/reject", fail);
    await attention.getByRole("button", { name: "Rechazar a Visita 1" }).click();
    await attention.getByRole("button", { name: "Rechazar ingreso" }).click();
    await expect(attention.getByRole("button", { name: "Rechazar ingreso" })).toBeEnabled();

    await call(request, resident.tokens.token, `/visits/${id}/reject`, {});
    const notice = attention.getByRole("alert");
    await expect(notice).toContainText("rechazó el ingreso de Visita 1.");
    // Solo se asegura que no se envió cuando el servidor contestó que no.
    await expect(notice.getByText("Tu rechazo no se envió")).toHaveCount(isDenied ? 1 : 0);
    await expect(page.getByText("Ingreso rechazado", { exact: true })).toBeVisible();
  });
}

test("reintentar un rechazo que ya había llegado actualiza la fila sin avisarlo como ajeno", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  await askFor(request, guard.tokens.token, resident.id, 1);

  const page = await openAs("guard", "/login");
  let isOnline = true;
  const connections: { close: () => Promise<void> }[] = [];
  await page.routeWebSocket(/\/ws$/, (socket) => {
    if (!isOnline) return void socket.close();
    socket.connectToServer();
    connections.push(socket);
  });
  await page.goto("/guardia");
  const attention = page.locator("#atencion");
  await attention.getByRole("button", { name: "Rechazar a Visita 1" }).click();

  // Se corta todo justo después de que el servidor recibe el rechazo.
  isOnline = false;
  await Promise.all(connections.map((socket) => socket.close()));
  await page.route(VISITS, (route) => route.abort());
  await page.route(
    "**/reject",
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  const reloadFailed = page.waitForEvent("requestfailed", (failed) =>
    failed.url().endsWith("/backend/api/visits"),
  );
  const confirm = attention.getByRole("button", { name: "Rechazar ingreso" });
  await confirm.click();
  await reloadFailed;

  // Vuelven los pedidos, todavía sin avisos en vivo: el reintento recibe un 409.
  await page.unroute(VISITS);
  await confirm.click();
  await expect(attention.getByRole("alert")).toContainText(
    "El ingreso de Visita 1 quedó rechazado.",
  );
  await expect(
    page.getByRole("alert").filter({ hasText: "Rechazo de Visita 1" }),
  ).toContainText("ya ingresó o está cerrada");
  await expect(page.getByText("Ingreso rechazado", { exact: true })).toBeHidden();
});
