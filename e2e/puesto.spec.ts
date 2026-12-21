import { hideCard, showCard } from "./documents";
import { expect, test, visitCard, VISITOR, VISITOR_NAME, waitUntilLive } from "./fixtures";

test("el DNI leído en el puesto abre el ingreso, y la foto del carnet llega sola", async ({
  openAs,
}) => {
  const [guard, station] = await Promise.all([
    openAs("guard", "/guardia/visitas"),
    openAs("station"),
  ]);
  const title = station.getByRole("heading").first();
  await expect(title).toHaveText("Acercá tu DNI a la cámara");
  // La guardia tiene que estar conectada para recibir la lectura.
  await waitUntilLive(guard);
  await showCard(station, VISITOR);
  await expect(title).toHaveText("Listo, ya avisamos");
  await hideCard(station);

  const form = guard.getByRole("dialog", { name: "Pedir autorización" });
  await expect(form.getByLabel("DNI", { exact: true })).toHaveValue(VISITOR.document);
  await form.getByRole("button", { name: "Vehicular" }).click();
  await expect(title).toContainText("Mostrá tu carnet");
  await form.getByLabel("Patente").fill("AB123CD");
  await form.getByLabel("A quién visita").selectOption({ label: "Residencia 12 · Carla Pérez" });

  // La foto llega después de la cuenta regresiva del puesto.
  const submit = form.getByRole("button", { name: "Registrar y pedir autorización" });
  await expect(submit).toBeEnabled({ timeout: 20_000 });
  await submit.click();
  await expect(visitCard(guard)).toContainText(VISITOR_NAME);
  await expect(visitCard(guard)).toContainText("AB123CD");
});

test("sin guardia conectada, el puesto manda a la persona a la garita", async ({ openAs }) => {
  const station = await openAs("station");
  await showCard(station, VISITOR);
  await expect(station.getByRole("heading").first()).toHaveText("No pudimos avisar");
  await expect(station.getByText(/Acercate a la garita/)).toBeVisible();
});
