import type { Locator, Page } from "@playwright/test";
import { expect, test, VISITOR, VISITOR_NAME, visitCard } from "./fixtures";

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
