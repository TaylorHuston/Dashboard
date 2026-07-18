import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const defaultVaultRoot = path.resolve(currentDirectory, "../../../test/fixtures/vault");

export interface ServerConfig {
  host: string;
  port: number;
  readonly: boolean;
  vaultRoot: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  return {
    host: env.DASHBOARD_HOST ?? "127.0.0.1",
    port: Number(env.DASHBOARD_SERVER_PORT ?? "4317"),
    readonly: env.DASHBOARD_READONLY !== "false",
    vaultRoot: path.resolve(env.DASHBOARD_VAULT_PATH ?? defaultVaultRoot),
  };
}
