import { expect, logIn, test, type AccountKey } from "./fixtures";

const HOME: Record<AccountKey, string> = {
  admin: "/administracion",
  guard: "/guardia",
  supervisor: "/guardia/visitas",
  station: "/puesto",
  resident: "/residentes",
};

for (const [key, path] of Object.entries(HOME) as [AccountKey, string][]) {
  test(`ingresa la cuenta ${key} y llega a su pantalla`, async ({
    openDevice,
    neighborhood,
  }) => {
    const page = await openDevice();
    await logIn(page, neighborhood.accounts[key].username, neighborhood.password);
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading").first()).toBeVisible();
  });
}

test("con una contraseña equivocada no entra y explica por qué", async ({
  openDevice,
  neighborhood,
}) => {
  const page = await openDevice();
  await logIn(page, neighborhood.accounts.guard.username, "otra-clave-cualquiera");
  await expect(page.locator("form").getByRole("alert")).toContainText(/incorrect/i);
  await expect(page).toHaveURL("/login");
});

test("nadie abre pantallas de otro tipo de cuenta", async ({ openAs, openDevice }) => {
  const guard = await openAs("guard", "/administracion/usuarios");
  await expect(guard).toHaveURL("/guardia");
  const resident = await openAs("resident", "/guardia/visitas");
  await expect(resident).toHaveURL("/residentes");
  const stranger = await openDevice();
  await stranger.goto("/guardia");
  await expect(stranger).toHaveURL("/login");
});
