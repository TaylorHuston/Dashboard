import path from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = path.dirname(fileURLToPath(import.meta.url));
export const defaultFixtureVaultPath = path.join(projectRoot, "test", "fixtures", "vault");
export const defaultAlternateFixtureVaultPath = path.join(
  projectRoot,
  "test",
  "fixtures",
  "alternate-vault",
);
export const readonlyMode = process.env.DASHBOARD_READONLY ?? "true";
const requestedFixtureSource =
  process.env.PLAYWRIGHT_FIXTURE_SOURCE_PATH ?? process.env.DASHBOARD_VAULT_PATH;
export const explicitVaultPath = requestedFixtureSource?.trim()
  ? path.resolve(requestedFixtureSource)
  : null;
export const fixtureSourceVaultPath = explicitVaultPath ?? defaultFixtureVaultPath;
export const fixtureWorkspacePath = path.join(
  projectRoot,
  ".playwright-vault",
  readonlyMode === "false" ? "e2e-write" : "e2e-readonly",
);
export const fixtureVaultPath = path.join(fixtureWorkspacePath, "vault");
export const fixtureAlternateVaultPath = path.join(fixtureWorkspacePath, "alternate-vault");
