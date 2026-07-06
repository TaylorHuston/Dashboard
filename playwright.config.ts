import { defineConfig, devices } from "@playwright/test";
import { fixtureVaultPath, readonlyMode } from "./playwright.paths.js";

const webPort = Number(process.env.DASHBOARD_WEB_PORT ?? "5174");
const serverPort = Number(process.env.DASHBOARD_SERVER_PORT ?? "4318");
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${webPort}`;
const apiURL = process.env.PLAYWRIGHT_API_URL ?? `http://127.0.0.1:${serverPort}/api/vault/summary`;

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./playwright.global-setup.ts",
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "retain-on-failure",
  },
  webServer: [
    {
      command: "pnpm dev:server",
      env: {
        DASHBOARD_FAKE_PI_AGENT: "true",
        DASHBOARD_READONLY: readonlyMode,
        DASHBOARD_SERVER_PORT: String(serverPort),
        DASHBOARD_VAULT_PATH: fixtureVaultPath,
      },
      url: apiURL,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `pnpm --filter @dashboard/web exec vite --host 127.0.0.1 --port ${webPort}`,
      env: {
        DASHBOARD_API_URL: `http://127.0.0.1:${serverPort}`,
        DASHBOARD_WEB_PORT: String(webPort),
      },
      url: baseURL,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
