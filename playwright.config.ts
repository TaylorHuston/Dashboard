import { defineConfig, devices } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const webPort = Number(process.env.DASHBOARD_WEB_PORT ?? "5174");
const serverPort = Number(process.env.DASHBOARD_SERVER_PORT ?? "4318");
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${webPort}`;
const apiURL = process.env.PLAYWRIGHT_API_URL ?? `http://127.0.0.1:${serverPort}/api/vault/summary`;
const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const fixtureVaultPath =
  process.env.DASHBOARD_VAULT_PATH ?? path.join(projectRoot, "test", "fixtures", "vault");

export default defineConfig({
  testDir: "./tests/e2e",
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
      command: `DASHBOARD_READONLY=true DASHBOARD_SERVER_PORT=${serverPort} DASHBOARD_VAULT_PATH=${fixtureVaultPath} pnpm dev:server`,
      url: apiURL,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `DASHBOARD_WEB_PORT=${webPort} DASHBOARD_API_URL=http://127.0.0.1:${serverPort} pnpm --filter @dashboard/web exec vite --host 127.0.0.1 --port ${webPort}`,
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
