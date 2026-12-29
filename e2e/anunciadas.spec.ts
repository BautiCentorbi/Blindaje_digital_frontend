import type { APIRequestContext, Page } from "@playwright/test";
import { hideCard, showCard } from "./documents";
import { expect, scan, test, visitCard, VISITOR, VISITOR_NAME } from "./fixtures";

const HOUR = 3_600_000;
/** Un número distinto del que dice el DNI. */
const TYPO = "30111223";

async function post(request: APIRequestContext, token: string, path: string, data: object) {
  const response = await request.fetch(`/backend/api${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    data,
  });
  expect(response.ok(), path).toBe(true);
  return response.json();
}

/** La residencia 12 anuncia a la visita. */
const announce = (
  request: APIRequestContext,
  token: string,
  {
    document = VISITOR.document,
    inHours = 1,
    vehiclePlate = "",
    companions = [] as { name: string; document: string }[],
  } = {},
) =>
  post(request, token, "/visits", {
    visitorName: VISITOR_NAME,
    visitorDocument: document,
    vehiclePlate,
    companions,
    scheduledAt: new Date(Date.now() + inHours * HOUR).toISOString(),
  });

const related = (guard: Page) =>
  guard.getByRole("dialog", { name: "Se parece a una visita anunciada" });
const requestForm = (guard: Page) => guard.getByRole("dialog", { name: "Pedir autorización" });
const authorize = (resident: Page) =>
  resident
    .getByRole("article")
    .filter({ hasText: VISITOR_NAME })
    .getByRole("button", { name: "Autorizar ingreso" })
    .click();

test("con un número del DNI mal anotado, avisa y pide autorización aparte", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { token } = neighborhood.accounts.resident.tokens;
  await announce(request, token, { document: TYPO, vehiclePlate: "AB123CD" });
  const [guard, resident] = await Promise.all([
    openAs("guard", "/guardia/visitas"),
    openAs("resident"),
  ]);
  await scan(guard, VISITOR);
  await expect(related(guard)).toContainText("El DNI es casi igual");
  await expect(related(guard)).toContainText("30.111.223");
  await expect(related(guard)).toContainText("30.111.222");
  await expect(related(guard).getByText("No coincide")).toHaveCount(1);
  await related(guard).getByRole("button", { name: "Pedir autorización a la casa" }).click();

  const form = requestForm(guard);
  await expect(form.getByLabel("DNI", { exact: true })).toHaveValue(VISITOR.document);
  await expect(form.getByLabel("A quién visita")).not.toHaveValue("");
  await expect(form.getByLabel("Patente")).toHaveValue("AB123CD");
  // Al final vino a pie.
  await form.getByRole("button", { name: "Peatonal" }).click();
  await form.getByRole("button", { name: "Registrar y pedir autorización" }).click();
  await expect(form).toBeHidden();

  const card = resident.getByRole("article").filter({ hasText: VISITOR_NAME });
  await expect(card).toContainText(`Tenés anunciada a ${VISITOR_NAME}`);
  await expect(card).toContainText("El DNI de este pedido es distinto");
  await authorize(resident);

  const question = resident.getByText(/¿Esta visita sigue en pie\?/);
  await expect(question).toBeVisible();
  await resident.getByRole("button", { name: "Sigue en pie", exact: true }).click();
  await expect(question).toBeHidden();
  await resident.reload();
  // La anunciada y la recién autorizada.
  await expect(resident.getByRole("listitem").filter({ hasText: VISITOR_NAME })).toHaveCount(2);
  await expect(question).toBeHidden();
});

test("anunciada para otro día, ahora entra con un pedido aparte y la casa puede cancelarla", async ({
  openAs,
  neighborhood,
  request,
}) => {
  await announce(request, neighborhood.accounts.resident.tokens.token, { inHours: 72 });
  const [guard, resident] = await Promise.all([
    openAs("guard", "/guardia/visitas"),
    openAs("resident"),
  ]);
  await scan(guard, VISITOR);
  await expect(related(guard)).toContainText("está anunciada para más adelante");
  await expect(related(guard).getByText("No coincide")).toHaveCount(0);
  await expect(related(guard).getByRole("button", { name: /dejar ingresar/ })).toHaveCount(0);
  await related(guard).getByRole("button", { name: "Pedir autorización a la casa" }).click();
  await requestForm(guard)
    .getByRole("button", { name: "Registrar y pedir autorización" })
    .click();
  await expect(requestForm(guard)).toBeHidden();

  await authorize(resident);
  await resident.getByRole("button", { name: "Cancelarla" }).click();
  await resident.getByRole("button", { name: "Cancelar la visita" }).click();
  await expect(resident.getByRole("listitem").filter({ hasText: "Cancelada" })).toBeVisible();
});

test("un solo \"Sigue en pie\" responde por todos los ingresos anteriores", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  await announce(request, resident.tokens.token, { inHours: 72 });
  for (let entry = 0; entry < 2; entry++) {
    const { id } = await post(request, guard.tokens.token, "/visits/manual", {
      visitorName: VISITOR_NAME,
      visitorDocument: VISITOR.document,
      residentId: resident.id,
    });
    await post(request, resident.tokens.token, `/visits/${id}/approve`, { note: "" });
  }

  const page = await openAs("resident");
  const question = page.getByText(/¿Esta visita sigue en pie\?/);
  await expect(question).toBeVisible();
  await page.getByRole("button", { name: "Sigue en pie", exact: true }).click();
  await expect(question).toBeHidden();
  await page.reload();
  await expect(page.getByRole("listitem").filter({ hasText: VISITOR_NAME })).toHaveCount(3);
  await expect(question).toBeHidden();
});

test("leer otro DNI en el alta no deja cargados los datos de la anunciada", async ({
  openAs,
  neighborhood,
  request,
}) => {
  await announce(request, neighborhood.accounts.resident.tokens.token, {
    document: TYPO,
    vehiclePlate: "AB123CD",
    companions: [{ name: "Luis Gomez", document: "31222333" }],
  });
  const guard = await openAs("guard", "/guardia/visitas");
  await scan(guard, VISITOR);
  await related(guard).getByRole("button", { name: "Pedir autorización a la casa" }).click();

  const form = requestForm(guard);
  const copied = form.getByText("son los de la visita anunciada");
  const warning = form.getByText("La patente no coincide");
  await form.getByLabel("Patente").fill("AC999ZZ");
  await expect(warning).toBeVisible();
  await form.getByLabel("Patente").fill("AB123CD");
  await expect(warning).toBeHidden();

  const scanner = guard.getByRole("dialog", { name: "Leer DNI" });
  const read = async (card: typeof VISITOR) => {
    await hideCard(guard);
    await form.getByRole("button", { name: "Leer DNI" }).first().click();
    await expect(scanner).toBeVisible();
    await showCard(guard, card);
    await expect(scanner).toBeHidden();
  };

  await read(VISITOR);
  await expect(copied).toBeVisible();
  await expect(form.getByLabel("Patente")).toHaveValue("AB123CD");
  await expect(form.getByLabel("Cantidad de acompañantes")).toHaveValue("1");

  await read({ document: "33444555", lastName: "SOSA", firstName: "PEDRO" });
  await expect(form.getByLabel("DNI", { exact: true })).toHaveValue("33444555");
  await expect(copied).toBeHidden();
  await expect(form.getByLabel("A quién visita")).toHaveValue("");
  await expect(form.getByLabel("Cantidad de acompañantes")).toHaveValue("0");
  await expect(form.getByRole("button", { name: "Peatonal" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("si es otra persona, se abre el alta común", async ({ openAs, neighborhood, request }) => {
  await announce(request, neighborhood.accounts.resident.tokens.token, {
    document: TYPO,
    vehiclePlate: "AB123CD",
  });
  const guard = await openAs("guard", "/guardia/visitas");
  await scan(guard, VISITOR);
  await related(guard).getByRole("button", { name: "Es otra persona" }).click();

  const form = requestForm(guard);
  await expect(form.getByLabel("DNI", { exact: true })).toHaveValue(VISITOR.document);
  await expect(form.getByLabel("A quién visita")).toHaveValue("");
  await expect(form.getByRole("button", { name: "Peatonal" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("con otra patente que la anunciada, lo dice y deja ingresar", async ({
  openAs,
  neighborhood,
  request,
}) => {
  await announce(request, neighborhood.accounts.resident.tokens.token, {
    vehiclePlate: "AB123CD",
  });
  const guard = await openAs("guard", "/guardia/visitas");
  await scan(guard, VISITOR);
  const compare = guard.getByRole("dialog", { name: "Compará con el documento" });
  const warning = compare.getByText("La patente no coincide");
  await compare.getByLabel("Patente").fill("ab-123 cd");
  await expect(warning).toBeHidden();
  await compare.getByLabel("Patente").fill("AC999ZZ");
  await expect(warning).toBeVisible();

  // Al final vino a pie.
  await compare.getByLabel("Entra con vehículo").uncheck();
  await expect(warning).toBeHidden();
  await compare.getByRole("button", { name: "Coincide, dejar ingresar" }).click();
  await expect(visitCard(guard)).toContainText("En sitio");
});

test("en el teléfono, si no sale la respuesta de la casa se ve junto al pedido", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const { guard, resident } = neighborhood.accounts;
  await post(request, guard.tokens.token, "/visits/manual", {
    visitorName: VISITOR_NAME,
    visitorDocument: VISITOR.document,
    residentId: resident.id,
  });
  const page = await openAs("resident");
  await page.setViewportSize({ width: 390, height: 740 });
  await page.route("**/approve", (route) => route.abort());
  await authorize(page);

  const failure = page
    .getByRole("article")
    .filter({ hasText: VISITOR_NAME })
    .getByRole("alert");
  await expect(failure).toContainText("No se pudo conectar");
  await expect(failure).toBeInViewport();
  // No se repite arriba de todo.
  await expect(page.getByRole("alert").filter({ hasText: "No se pudo conectar" })).toHaveCount(1);
});

test("un doble toque en la casa manda el cambio una sola vez", async ({ openAs }) => {
  const resident = await openAs("resident", "/residentes/residencia");
  let sent = 0;
  await resident.route("**/household/members/*/document", async (route) => {
    sent++;
    // Demora la respuesta para que el segundo toque llegue antes.
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  const member = resident.getByRole("listitem").filter({ hasText: "Juan Pérez" });
  await member.getByRole("button", { name: "Cargar DNI" }).click();
  await member.getByLabel("DNI", { exact: true }).fill("29111222");
  await member.getByRole("button", { name: "Guardar DNI" }).dblclick();

  await expect(member).toContainText("DNI terminado en 222");
  expect(sent).toBe(1);
});
