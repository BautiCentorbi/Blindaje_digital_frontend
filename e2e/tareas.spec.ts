import { expect, test, waitUntilLive } from "./fixtures";

test("de una novedad sale una tarea; el guardia la hace y la administración se entera", async ({
  openAs,
}) => {
  const [admin, guard] = await Promise.all([
    openAs("admin", "/administracion/bitacora"),
    openAs("guard"),
  ]);
  await guard.getByRole("button", { name: "Escribir novedad" }).first().click();
  await guard
    .getByLabel("¿Qué pasó?")
    .fill("Ruidos molestos en la residencia 14");
  await guard.getByRole("button", { name: "Guardar novedad" }).click();
  await expect(guard.getByText("La novedad quedó guardada")).toBeVisible();
  await waitUntilLive(guard);

  await admin.getByRole("button", { name: "Crear tarea" }).click();
  const dialog = admin.getByRole("dialog", { name: "Crear tarea" });
  await expect(dialog).toContainText("Ruidos molestos en la residencia 14");
  await dialog
    .getByLabel("Para")
    .selectOption({ label: "Gustavo Guardia (guardia)" });
  await dialog
    .getByLabel("Qué hay que hacer")
    .fill("Pasar por la residencia 14");
  await dialog.getByLabel("Detalle (opcional)").fill("Con buen trato.");
  await dialog.getByRole("button", { name: "Asignar tarea" }).click();
  await expect(dialog).toBeHidden();
  await expect(
    admin.getByText("Tarea asignada a Gustavo Guardia."),
  ).toBeVisible();

  // Al guardia le llega en el momento, en cualquier pantalla.
  const assigned = guard.getByRole("status").filter({ hasText: "Tarea nueva" });
  await expect(assigned).toContainText("Pasar por la residencia 14");
  await assigned.getByRole("link", { name: "Ver tareas" }).click();
  await expect(guard).toHaveURL("/guardia/tareas");
  const task = guard
    .getByRole("article")
    .filter({ hasText: "Pasar por la residencia 14" });
  await expect(task).toContainText("Ruidos molestos en la residencia 14");
  await expect(task).toContainText("Te la pidió Alicia Admin");

  await waitUntilLive(admin);
  await task.getByRole("button", { name: "Marcar como hecha" }).click();
  await task
    .getByLabel("¿Cómo te fue?")
    .fill("Hablé con el titular, bajaron la música.");
  await task.getByRole("button", { name: "Guardar" }).click();
  await expect(task).toContainText("Cómo salió: Hablé con el titular");
  await expect(guard.getByText("No tenés tareas pendientes.")).toBeVisible();

  const finished = admin.getByRole("status").filter({ hasText: "Tarea hecha" });
  await expect(finished).toContainText("Gustavo Guardia: Hablé con el titular");
  await finished.getByRole("link", { name: "Ver tareas" }).click();
  await expect(admin).toHaveURL("/administracion/tareas");
  await expect(admin.getByRole("article")).toContainText(
    "Para Gustavo Guardia (guardia)",
  );
});

test("la administración le asigna una tarea a un supervisor desde Tareas", async ({
  openAs,
}) => {
  const [admin, supervisor] = await Promise.all([
    openAs("admin", "/administracion/tareas"),
    openAs("supervisor", "/guardia/tareas"),
  ]);
  await waitUntilLive(supervisor);
  await admin
    .getByLabel("Para")
    .selectOption({ label: "Sonia Supervisora (supervisor)" });
  await admin
    .getByLabel("Qué hay que hacer")
    .fill("Revisar las luces del perímetro");
  await admin.getByLabel("Prioridad").selectOption({ label: "Alta" });
  await admin.getByLabel("Lugar (opcional)").fill("Perímetro este");
  const tomorrow = new Date(Date.now() + 86_400_000).toLocaleDateString(
    "en-CA",
  );
  await admin.getByLabel("Día").fill(tomorrow);
  await admin.getByLabel("Hora").fill("08:30");
  await admin.getByRole("button", { name: "Asignar tarea" }).click();
  await expect(
    admin.getByText("La tarea se asignó a Sonia Supervisora"),
  ).toBeVisible();
  await expect(admin.getByRole("article")).toContainText(
    "Revisar las luces del perímetro",
  );

  const task = supervisor.getByRole("article");
  await expect(task).toContainText("Revisar las luces del perímetro");
  await expect(task).toContainText("Prioridad alta");
  await expect(task).toContainText("Perímetro este");
  await expect(task).toContainText(/Para .*08:30/);
  await expect(
    supervisor.getByRole("status").filter({ hasText: "Tarea urgente" }),
  ).toContainText("Perímetro este");
});
