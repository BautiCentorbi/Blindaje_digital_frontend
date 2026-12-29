import { expect, test, waitUntilLive } from "./fixtures";

test("la administración ve en el momento las novedades, y se distinguen las importantes", async ({
  openAs,
}) => {
  const [admin, guard] = await Promise.all([openAs("admin"), openAs("guard")]);
  await waitUntilLive(admin);

  async function write(note: string, isImportant: boolean) {
    await guard.getByRole("button", { name: "Escribir novedad" }).first().click();
    await guard.getByLabel("¿Qué pasó?").fill(note);
    if (isImportant) await guard.getByLabel(/Es importante/).check();
    await guard.getByRole("button", { name: "Guardar novedad" }).click();
    await expect(guard.getByText("La novedad quedó guardada")).toBeVisible();
  }

  await write("Se cortó la luz del portón", false);
  const alerts = admin.getByRole("status").filter({ hasText: "Escribió: Gustavo Guardia" });
  await expect(alerts).toHaveCount(1);
  await expect(alerts.first()).toContainText("Novedad");
  await expect(alerts.first()).not.toContainText("importante");

  await write("Ruidos molestos en la residencia 14", true);
  await expect(alerts).toHaveCount(2);
  await expect(alerts.first()).toContainText("Novedad importante");
  await alerts.first().getByRole("link", { name: "Ver en la bitácora" }).click();
  await expect(admin).toHaveURL("/administracion/bitacora");
  await expect(admin.getByText("Importante", { exact: true })).toBeVisible();
  // La casilla vuelve a quedar sin marcar para la próxima.
  await guard.getByRole("button", { name: "Escribir novedad" }).first().click();
  await expect(guard.getByLabel(/Es importante/)).not.toBeChecked();
});

test("la administración elige a quién avisar", async ({ openAs }) => {
  const [admin, guard, resident] = await Promise.all([
    openAs("admin"),
    openAs("guard"),
    openAs("resident"),
  ]);
  await Promise.all([waitUntilLive(guard), waitUntilLive(resident)]);
  const dialog = admin.getByRole("dialog", { name: "Escribir novedad" });

  async function open(note: string, to: string) {
    await admin.getByRole("button", { name: "Escribir novedad" }).first().click();
    await expect(dialog.getByLabel("Nadie, solo queda en la bitácora")).toBeChecked();
    await expect(dialog.getByLabel(/Es importante/)).toHaveCount(0);
    await dialog.getByLabel("¿Qué pasó?").fill(note);
    await dialog.getByLabel(to).check();
  }

  await open("Revisar la bomba de agua", "Nadie, solo queda en la bitácora");
  await expect(dialog.getByLabel("Título")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Guardar novedad" }).click();
  await expect(admin.getByText("La novedad quedó guardada")).toBeVisible();

  await open("Cierren el portón 2", "A los guardias");
  await dialog.getByRole("button", { name: "Avisar a los guardias" }).click();
  await expect(admin.getByText("Se avisó a los guardias")).toBeVisible();
  const alerts = guard.getByRole("status").filter({ hasText: "Aviso de la administración" });
  // Solo el dirigido a la puerta; el anterior no suena.
  await expect(alerts).toHaveCount(1);
  await expect(alerts).toContainText("Cierren el portón 2");
  await alerts.getByRole("link", { name: "Ver en la bitácora" }).click();
  await expect(guard).toHaveURL("/guardia/bitacora");
  await expect(guard.getByText("Aviso a los guardias", { exact: true })).toBeVisible();

  await open("Mañana de 9 a 12 no hay agua", "A todas las residencias");
  await dialog.getByLabel("Título").fill("Corte de agua");
  await dialog.getByRole("button", { name: "Revisar y enviar" }).click();
  await expect(dialog.getByText("lo van a leer todas las residencias")).toBeVisible();
  await dialog.getByRole("button", { name: "Enviar a todas las residencias" }).click();
  await expect(admin.getByText("se envió a todas las residencias")).toBeVisible();

  await open("Recibimos un aviso de ruidos anoche", "A una residencia");
  await dialog.getByLabel("Título").fill("Ruidos molestos");
  await dialog
    .getByLabel("Residencia", { exact: true })
    .selectOption({ label: "Residencia 12 · Carla Pérez" });
  await dialog.getByRole("button", { name: "Revisar y enviar" }).click();
  await expect(
    dialog.getByText("lo van a leer las personas de Residencia 12 · Carla Pérez"),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Enviar a la residencia" }).click();
  await expect(admin.getByText("se envió a Residencia 12 · Carla Pérez")).toBeVisible();

  await resident.goto("/residentes/comunicados");
  await expect(resident.getByText("Corte de agua")).toBeVisible();
  await expect(resident.getByText("Ruidos molestos")).toBeVisible();
});

test("un doble toque en revisar no envía a las residencias", async ({ openAs }) => {
  const admin = await openAs("admin");
  await admin.getByRole("button", { name: "Escribir novedad" }).first().click();
  const dialog = admin.getByRole("dialog", { name: "Escribir novedad" });
  await dialog.getByLabel("¿Qué pasó?").fill("Mañana de 9 a 12 no hay agua");
  await dialog.getByLabel("A todas las residencias").check();
  await dialog.getByLabel("Título").fill("Corte de agua");
  await dialog.getByRole("button", { name: "Revisar y enviar" }).dblclick();

  await expect(
    dialog.getByRole("button", { name: "Enviar a todas las residencias" }),
  ).toBeEnabled();
  await admin.goto("/administracion/comunicados");
  await expect(admin.getByText("Todavía no se envió ningún comunicado.")).toBeVisible();
});

test("la ventana de la guardia sigue igual", async ({ openAs }) => {
  const guard = await openAs("guard");
  await guard.getByRole("button", { name: "Escribir novedad" }).first().click();
  const dialog = guard.getByRole("dialog", { name: "Escribir novedad" });
  await expect(dialog.getByLabel(/Es importante/)).not.toBeChecked();
  await expect(dialog.getByText("¿A quién avisar?")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Guardar novedad" })).toBeDisabled();
});
