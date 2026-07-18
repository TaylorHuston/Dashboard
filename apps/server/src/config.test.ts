import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const fixtureVaultRoot = path.resolve(currentDirectory, "../../../test/fixtures/vault");

describe("loadConfig", () => {
  it("defaults to the portable fixture vault in read-only mode", () => {
    expect(loadConfig({})).toMatchObject({
      readonly: true,
      vaultRoot: fixtureVaultRoot,
    });
  });

  it("enables write mode only when explicitly requested", () => {
    expect(loadConfig({ DASHBOARD_READONLY: "true" }).readonly).toBe(true);
    expect(
      loadConfig({
        DASHBOARD_READONLY: "false",
        DASHBOARD_VAULT_PATH: "./configured-vault",
      }),
    ).toMatchObject({
      readonly: false,
      vaultRoot: path.resolve("./configured-vault"),
    });
  });
});
