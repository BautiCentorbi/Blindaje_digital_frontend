import type { APIRequestContext, Locator, Page } from "@playwright/test";
import { expect, test, VISITOR, VISITOR_NAME } from "./fixtures";

/** Sin espacios: no tiene dónde cortarse solo. */
const LONG_NAME = "Maximilianobartolomefernandezdelacruzyarregui";

type Accounts = Record<"resident" | "guard", { tokens: { token: string } }>;

/** La casa la anuncia y la guardia anota que entró y salió. */
async function enter(
  request: APIRequestContext,
  { resident, guard }: Accounts,
  visit: {
    visitorName: string;
    visitorDocument: string;
    companions?: { name: string; document: string }[];
  },
) {
  async function post(token: string, path: string, data: object) {
    const response = await request.post(`/backend${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      data,
    });
    expect(response.ok(), path).toBe(true);
    return response.json();
  }

  const { id } = await post(resident.tokens.token, "/api/visits", {
    ...visit,
    scheduledAt: new Date(Date.now() + 3_600_000).toISOString(),
  });
  await post(guard.tokens.token, `/api/visits/${id}/entry`, {});
  await post(guard.tokens.token, `/api/visits/${id}/exit`, {});
}

/** Cuánto se sale de ancho la página o una ventana. */
const pageOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const dialogOverflow = (dialog: Locator) =>
  dialog.evaluate((element) => element.scrollWidth - element.clientWidth);

test("la administración ve quién viene seguido y abre sus visitas", async ({
  openAs,
  neighborhood,
  request,
}) => {
  for (let time = 0; time < 3; time++) {
    await enter(request, neighborhood.accounts, {
      visitorName: VISITOR_NAME,
      visitorDocument: VISITOR.document,
    });
  }

  const admin = await openAs("admin", "/administracion/reportes");
  await expect(admin.getByText("3 más que en los 30 días anteriores").first()).toBeVisible();
  await admin.getByRole("button", { name: "7 días" }).click();
  await expect(admin.getByText("3 más que en los 7 días anteriores").first()).toBeVisible();

  const frequent = admin.getByRole("button", { name: new RegExp(VISITOR_NAME) });
  await expect(frequent).toContainText("DNI terminado en 222");
  await expect(frequent).toContainText("3 entradas");
  await expect(frequent).not.toContainText(VISITOR.document);
  // Si la carga falla, se puede reintentar sin cerrar la ventana.
  const history = "**/backend/api/admin/visits-report/visitor";
  await admin.route(history, (route) => route.abort(), { times: 1 });
  await frequent.click();

  const visits = admin.getByRole("dialog", { name: VISITOR_NAME });
  await expect(visits.getByRole("alert")).toContainText("No se pudo conectar");
  // Solo consultaba: no hay nada guardado que revisar.
  await expect(visits.getByRole("alert")).not.toContainText("se guardó");
  await visits.getByRole("button", { name: "Reintentar" }).click();
  await expect(visits.getByRole("article")).toHaveCount(3);
  await admin.keyboard.press("Escape");
  await expect(visits).toBeHidden();
  await expect(frequent).toBeFocused();
});

test("un nombre largo no desborda y el detalle se cierra solo", async ({
  openAs,
  neighborhood,
  request,
}) => {
  const person = { visitorName: LONG_NAME, visitorDocument: VISITOR.document };
  await enter(request, neighborhood.accounts, person);
  await enter(request, neighborhood.accounts, person);
  await enter(request, neighborhood.accounts, {
    visitorName: "Carlos Pérez",
    visitorDocument: "31222333",
    companions: [{ name: LONG_NAME, document: VISITOR.document }],
  });

  const admin = await openAs("admin", "/administracion/reportes");
  const frequent = admin.getByRole("button", { name: new RegExp(LONG_NAME) });
  await expect(frequent).toBeVisible();
  expect(await pageOverflow(admin)).toBeLessThanOrEqual(0);
  await frequent.click();

  const visits = admin.getByRole("dialog").filter({ hasText: "Visitas de los últimos" });
  const cards = visits.getByRole("article");
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) {
    await expect(card.getByRole("button")).toHaveCount(1);
    await expect(card.getByRole("button", { name: /^Detalle de/ })).toBeVisible();
  }
  await expect(visits.getByText("Vino como acompañante de Carlos Pérez")).toHaveCount(1);
  expect(await dialogOverflow(visits)).toBeLessThanOrEqual(0);

  // Como titular, el nombre largo va en el título; como acompañante, en el detalle.
  const detail = admin.getByRole("dialog").filter({ hasText: "Detalle de visita" });
  for (const name of [LONG_NAME, "Carlos Pérez"]) {
    await visits.getByRole("button", { name: `Detalle de ${name}` }).first().click();
    await expect(detail).toBeVisible();
    expect(await dialogOverflow(detail)).toBeLessThanOrEqual(0);
    await admin.keyboard.press("Escape");
    await expect(detail).toBeHidden();
    await expect(visits).toBeVisible();
  }
});
