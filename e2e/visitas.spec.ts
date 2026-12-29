import { askHouse, expect, logIn, scan, test, visitCard, VISITOR, VISITOR_NAME } from "./fixtures";

test("la guardia pide, la casa acepta, y quedan la entrada y la salida", async ({ openAs }) => {
  const [guard, resident] = await Promise.all([
    openAs("guard", "/guardia/visitas"),
    openAs("resident"),
  ]);
  await askHouse(guard);

  // Sin la respuesta de la casa no hay forma de dejarla entrar.
  await expect(visitCard(guard)).toContainText("Esperando a la residencia");
  await expect(visitCard(guard).getByRole("button", { name: "Validar ingreso" })).toBeHidden();

  const request = resident.getByRole("article").filter({ hasText: VISITOR_NAME });
  await request.getByLabel("Mensaje para la guardia (opcional)").fill("Que pase por el fondo");
  await request.getByRole("button", { name: "Autorizar ingreso" }).click();

  await expect(guard.getByText("Ingreso autorizado", { exact: true })).toBeVisible();
  await expect(guard.getByText("“Que pase por el fondo”")).toBeVisible();
  await guard.getByRole("button", { name: "Registrar ingreso", exact: true }).click();
  await guard.getByRole("button", { name: "Coincide, dejar ingresar" }).click();
  await expect(visitCard(guard)).toContainText("En sitio");

  await visitCard(guard).getByRole("button", { name: "Registrar salida" }).click();
  await visitCard(guard).getByRole("button", { name: "Confirmar salida" }).click();
  await expect(visitCard(guard)).toContainText("Finalizada");
  await expect(resident.getByRole("listitem").filter({ hasText: VISITOR_NAME })).toContainText(
    "Autorizó: Carla Pérez",
  );

  await guard.goto("/guardia/bitacora");
  await expect(guard.getByText(VISITOR_NAME).first()).toBeVisible();
});

test("si la casa rechaza, la guardia ve el motivo y no puede dejarla entrar", async ({
  openAs,
}) => {
  const [guard, resident] = await Promise.all([
    openAs("guard", "/guardia/visitas"),
    openAs("resident"),
  ]);
  await askHouse(guard);
  const request = resident.getByRole("article").filter({ hasText: VISITOR_NAME });
  await request.getByLabel("Mensaje para la guardia (opcional)").fill("No la conocemos");
  await request.getByRole("button", { name: "Rechazar" }).click();

  await expect(guard.getByText("Ingreso rechazado", { exact: true })).toBeVisible();
  await guard.getByRole("button", { name: "Entendido" }).click();
  await expect(visitCard(guard)).toContainText("Rechazada");
  await expect(visitCard(guard)).toContainText("No la conocemos");
  await expect(visitCard(guard).getByRole("button", { name: "Validar ingreso" })).toBeHidden();
});

test("la casa anuncia una visita y la guardia la reconoce por el DNI", async ({ openAs }) => {
  const [guard, resident] = await Promise.all([
    openAs("guard", "/guardia/visitas"),
    openAs("resident"),
  ]);
  await resident.getByRole("link", { name: "Anunciar visita" }).click();
  await resident.getByLabel("Nombre y apellido").fill(VISITOR_NAME);
  await resident.getByLabel("DNI", { exact: true }).fill(VISITOR.document);
  await resident.getByRole("button", { name: "Anunciar visita" }).click();
  await expect(resident).toHaveURL("/residentes");
  await expect(resident.getByText(VISITOR_NAME)).toBeVisible();

  await expect(visitCard(guard)).toBeVisible();
  await scan(guard, VISITOR);
  const compare = guard.getByRole("dialog", { name: "Compará con el documento" });
  await expect(compare).toContainText("30.111.222");
  await compare.getByRole("button", { name: "Coincide, dejar ingresar" }).click();
  await expect(visitCard(guard)).toContainText("En sitio");
});

test("la casa cancela una visita anunciada y la guardia lo ve", async ({ openAs }) => {
  const [guard, resident] = await Promise.all([
    openAs("guard", "/guardia/visitas"),
    openAs("resident", "/residentes/anunciar"),
  ]);
  await resident.getByLabel("Nombre y apellido").fill(VISITOR_NAME);
  await resident.getByLabel("DNI", { exact: true }).fill(VISITOR.document);
  await resident.getByRole("button", { name: "Anunciar visita" }).click();
  await resident.getByRole("button", { name: "Cancelar" }).click();
  await resident.getByRole("button", { name: "Cancelar la visita" }).click();
  await expect(visitCard(guard)).toContainText("Cancelada");
});

test("un residente entra y sale con su DNI, sin pedir autorización", async ({ openAs }) => {
  const guard = await openAs("guard", "/guardia/visitas");
  const carla = { document: "28111222", lastName: "PEREZ", firstName: "CARLA" };
  await scan(guard, carla);
  await guard.getByRole("button", { name: "Registrar ingreso a Residencia 12" }).click();
  const movement = guard.getByRole("listitem").filter({ hasText: "Carla Pérez" });
  await expect(movement.filter({ hasText: "Ingresó" })).toBeVisible();

  await scan(guard, carla);
  await guard.getByRole("button", { name: "Registrar salida de Residencia 12" }).click();
  await expect(movement.filter({ hasText: "Salió" })).toBeVisible();
});

test("cada persona de la casa entra con su PIN", async ({ openDevice, neighborhood }) => {
  const page = await openDevice();
  await logIn(page, neighborhood.accounts.resident.username, neighborhood.password);
  await page.getByRole("button", { name: "Juan Pérez" }).click();
  await page.getByLabel("Ingresá tu PIN").fill("9999");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText(/PIN.*incorrecto/i)).toBeVisible();

  await page.getByLabel("Ingresá tu PIN").fill(neighborhood.pin);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Esperan tu respuesta" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cuenta de Juan Pérez" })).toBeVisible();
});
