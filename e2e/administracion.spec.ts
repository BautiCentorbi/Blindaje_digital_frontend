import type { Page } from "@playwright/test";
import { expect, logIn, test } from "./fixtures";

const USERS = "/administracion/usuarios";
const row = (page: Page, username: string) =>
  page
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name: "Editar" }) })
    .filter({ hasText: username });

test("crea una cuenta que puede entrar, la suspende, la reactiva y la elimina", async ({
  openAs,
  openDevice,
}) => {
  const admin = await openAs("admin", USERS);
  const username = `nuevo-${Date.now().toString(36)}-${test.info().parallelIndex}`;
  await admin.getByLabel("Tipo").selectOption({ label: "Guardia" });
  await admin.getByLabel("Nombre y apellido").fill("Norma Nueva");
  await admin.getByLabel("Usuario para ingresar").fill(username);
  await admin.getByRole("button", { name: "Crear cuenta" }).click();
  const secret = admin.getByRole("dialog", { name: "Se creó la cuenta de Norma Nueva" });
  const password = await secret.getByRole("definition").nth(1).innerText();
  await secret.getByRole("button", { name: "Ya la guardé" }).click();

  const guard = await openDevice();
  await logIn(guard, username, password);
  await expect(guard).toHaveURL("/guardia");

  const account = row(admin, username);
  await account.getByRole("button", { name: "Suspender" }).click();
  await account.getByRole("button", { name: "Suspender cuenta" }).click();
  await expect(account.getByRole("button", { name: "Reactivar" })).toBeVisible();
  // Pierde el acceso también donde ya había entrado.
  await guard.reload();
  await expect(guard).toHaveURL("/login");

  await account.getByRole("button", { name: "Reactivar" }).click();
  await expect(account.getByRole("button", { name: "Suspender" })).toBeVisible();
  await logIn(guard, username, password);
  await expect(guard).toHaveURL("/guardia");

  await account.getByRole("button", { name: "Eliminar" }).click();
  await account.getByRole("button", { name: "Eliminar para siempre" }).click();
  await expect(account).toBeHidden();
  await guard.reload();
  await expect(guard).toHaveURL("/login");
});

test("corrige el número y cambia el titular, y la guardia lo ve", async ({
  openAs,
  neighborhood,
}) => {
  const admin = await openAs("admin", USERS);
  const house = row(admin, neighborhood.accounts.resident.username);
  await house.getByRole("button", { name: "Editar" }).click();
  await house.getByLabel("Número").fill("24");
  await house.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(house).toContainText("Residencia 24");

  await house.getByRole("button", { name: "Hacer titular" }).click();
  await house.getByRole("button", { name: "Cambiar titular" }).click();
  await expect(house).toContainText("Juan Pérez (titular)");

  await admin.goto("/administracion/bitacora");
  await expect(admin.getByText("Antes: Residencia 12")).toBeVisible();
  await expect(admin.getByText("Titular anterior: Carla Pérez")).toBeVisible();

  const guard = await openAs("guard", "/guardia/visitas");
  await guard.getByRole("button", { name: "Leer DNI" }).first().click();
  await guard.getByRole("button", { name: "Escribir el número" }).click();
  await guard.getByLabel("DNI", { exact: true }).fill("30111222");
  await guard.getByRole("button", { name: "Continuar" }).click();
  await expect(guard.getByLabel("A quién visita")).toContainText("Residencia 24 · Juan Pérez");
});
