import { defineConfig, devices } from "@playwright/test";
import { API_PORT, CONTROL_URL, WEB_PORT } from "./e2e/ports";

const API_DIR = process.env.API_DIR ?? "../blindaje-digital-api";

/** Puertos, base y carpeta de compilación propios: se puede correr con la app abierta. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 2 : 6,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    // El Chrome ya instalado: no hace falta descargar otro.
    channel: "chrome",
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "computadora",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
    { name: "celular", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: [
    {
      name: "API",
      command: "bun tests/e2e-server.ts",
      cwd: API_DIR,
      env: { NODE_ENV: "test", PORT: String(API_PORT) },
      url: CONTROL_URL,
      timeout: 60_000,
    },
    {
      name: "Web",
      command: `npm run build && node node_modules/next/dist/bin/next start -H 127.0.0.1 -p ${WEB_PORT}`,
      env: {
        API_URL: `http://127.0.0.1:${API_PORT}`,
        NEXT_PUBLIC_API_URL: "/backend",
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_TSCONFIG: "tsconfig.e2e.json",
      },
      url: `http://127.0.0.1:${WEB_PORT}/login`,
      timeout: 180_000,
    },
  ],
});
