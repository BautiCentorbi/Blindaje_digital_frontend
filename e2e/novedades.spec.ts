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
