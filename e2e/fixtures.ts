import {
  test as base,
  expect,
  type BrowserContextOptions,
  type Page,
  type WebSocket,
} from "@playwright/test";
import type { SessionUser } from "@/lib/auth/auth-types";
import { getDefaultRouteByRole, mapBackendRole } from "@/lib/auth/auth-utils";
import { installCamera, showCard, type Card } from "./documents";
import { CONTROL_URL } from "./ports";

export { expect };

export type AccountKey =
  | "admin"
  | "guard"
  | "supervisor"
  | "station"
  | "resident";

type Account = {
  id: number;
  username: string;
  fullName: string;
  role: string;
  member: SessionUser["member"] | null;
  tokens: { token: string; refreshToken: string };
};

type Neighborhood = {
  tenantName: string;
  password: string;
  pin: string;
  accounts: Record<AccountKey, Account>;
};

type Fixtures = {
  /** Un barrio recién creado, solo para esta prueba. */
  neighborhood: Neighborhood;
  /** Otro dispositivo, sin sesión y con cámara. */
  openDevice: () => Promise<Page>;
  /** Un dispositivo con la sesión ya iniciada, en su pantalla principal o en otra. */
  openAs: (key: AccountKey, path?: string) => Promise<Page>;
};

/** Conexiones en vivo abiertas de cada pantalla, y si el servidor ya las aceptó. */
const sockets = new WeakMap<Page, Map<WebSocket, boolean>>();

function watchSockets(page: Page) {
  const open = new Map<WebSocket, boolean>();
  sockets.set(page, open);
  page.on("websocket", (socket) => {
    open.set(socket, false);
    socket.on("framereceived", ({ payload }) => {
      if (String(payload).includes('"type":"ready"')) open.set(socket, true);
    });
    socket.on("close", () => open.delete(socket));
  });
}

/** Espera a que la pantalla pueda recibir avisos: cada parte abre su propia conexión. */
export const waitUntilLive = (page: Page) =>
  expect
    .poll(() => {
      const states = [...(sockets.get(page)?.values() ?? [])];
      return states.length > 0 && states.every(Boolean);
    }, "la conexión en vivo no quedó lista")
    .toBe(true);

export const test = base.extend<Fixtures>({
  neighborhood: async ({}, provide) => {
    const response = await fetch(CONTROL_URL, { method: "POST" });
    if (!response.ok) throw new Error("No se pudo crear el barrio de prueba");
    await provide((await response.json()) as Neighborhood);
  },

  openDevice: async ({ browser, contextOptions, baseURL }, provide, info) => {
    const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, locale, timezoneId } =
      info.project.use;
    const options: BrowserContextOptions = {
      ...contextOptions,
      baseURL,
      viewport,
      userAgent,
      deviceScaleFactor,
      isMobile,
      hasTouch,
      locale,
      timezoneId,
    };
    const contexts: { close: () => Promise<void> }[] = [];
    const errors: string[] = [];
    await provide(async () => {
      const context = await browser.newContext(options);
      contexts.push(context);
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(error.message));
      watchSockets(page);
      await installCamera(page);
      return page;
    });
    await Promise.all(contexts.map((context) => context.close()));
    expect(errors, "errores de JavaScript en las pantallas").toEqual([]);
  },

  openAs: async ({ openDevice, neighborhood }, provide) => {
    await provide(async (key, path) => {
      const { id, username, fullName, role, member, tokens } =
        neighborhood.accounts[key];
      const session: SessionUser = {
        id: String(id),
        name: fullName,
        email: username,
        role: mapBackendRole(role),
        tenantName: neighborhood.tenantName,
        ...(member ? { member } : {}),
      };
      const page = await openDevice();
      await page.addInitScript(
        ([user, token, refreshToken]) => {
          // Solo la primera vez: después manda lo que haga la app.
          if (sessionStorage.getItem("prueba")) return;
          sessionStorage.setItem("prueba", "lista");
          localStorage.setItem("blindaje-digital-session", user);
          localStorage.setItem("auth_token", token);
          localStorage.setItem("refresh_token", refreshToken);
        },
        [JSON.stringify(session), tokens.token, tokens.refreshToken] as const,
      );
      await page.goto(path ?? getDefaultRouteByRole(session.role));
      return page;
    });
  },
});

export async function logIn(page: Page, username: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Usuario").fill(username);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
}

export const VISITOR: Card = {
  document: "30111222",
  lastName: "PEÑA",
  firstName: "ANA MARIA",
};
export const VISITOR_NAME = "Ana Maria Peña";

/** La guardia lee el DNI con la cámara. */
export async function scan(guard: Page, card: Card) {
  await guard.getByRole("button", { name: "Leer DNI" }).first().click();
  await expect(guard.getByRole("dialog", { name: "Leer DNI" })).toBeVisible();
  await showCard(guard, card);
}

/** La guardia lee el DNI de alguien nuevo y le pide autorización a la residencia 12. */
export async function askHouse(guard: Page) {
  await scan(guard, VISITOR);
  const form = guard.getByRole("dialog", { name: "Pedir autorización" });
  await expect(form.getByLabel("Apellido", { exact: true })).toHaveValue("Peña");
  await form.getByLabel("A quién visita").selectOption({ label: "Residencia 12 · Carla Pérez" });
  await form.getByRole("button", { name: "Registrar y pedir autorización" }).click();
  await expect(form).toBeHidden();
}

export const visitCard = (page: Page) =>
  page.getByRole("article").filter({ hasText: VISITOR_NAME });
