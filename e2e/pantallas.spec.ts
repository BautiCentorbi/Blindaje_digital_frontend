import { expect, test, type AccountKey } from "./fixtures";

const SCREENS: [AccountKey, string[]][] = [
  ["guard", ["/guardia", "/guardia/visitas", "/guardia/bitacora"]],
  [
    "resident",
    [
      "/residentes",
      "/residentes/anunciar",
      "/residentes/comunicados",
      "/residentes/residencia",
    ],
  ],
  [
    "admin",
    [
      "/administracion",
      "/administracion/visitas",
      "/administracion/bitacora",
      "/administracion/comunicados",
      "/administracion/usuarios",
    ],
  ],
  ["station", ["/puesto"]],
];

for (const [key, paths] of SCREENS) {
  test(`las pantallas de ${key} abren y entran en el ancho`, async ({ openAs }) => {
    const page = await openAs(key, paths[0]);
    for (const path of paths) {
      await page.goto(path);
      await expect(page).toHaveURL(path);
      await expect(page.getByRole("heading").first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `${path} se sale de la pantalla`).toBeLessThanOrEqual(0);
    }
  });
}
