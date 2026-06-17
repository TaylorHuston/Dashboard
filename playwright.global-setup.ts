import fs from "node:fs";
import {
  defaultFixtureVaultPath,
  explicitVaultPath,
  fixtureVaultPath,
  readonlyMode,
} from "./playwright.paths.js";

export default async function globalSetup() {
  if (readonlyMode !== "false" || explicitVaultPath) {
    return;
  }

  fs.rmSync(fixtureVaultPath, { force: true, recursive: true });
  fs.cpSync(defaultFixtureVaultPath, fixtureVaultPath, { recursive: true });
}
