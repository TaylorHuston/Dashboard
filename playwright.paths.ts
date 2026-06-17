import path from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = path.dirname(fileURLToPath(import.meta.url));
export const defaultFixtureVaultPath = path.join(projectRoot, "test", "fixtures", "vault");
export const readonlyMode = process.env.DASHBOARD_READONLY ?? "true";
export const explicitVaultPath = process.env.DASHBOARD_VAULT_PATH?.trim()
  ? process.env.DASHBOARD_VAULT_PATH
  : null;
export const fixtureVaultPath =
  explicitVaultPath ??
  (readonlyMode === "false"
    ? path.join(projectRoot, ".playwright-vault", "e2e-write-vault")
    : defaultFixtureVaultPath);
