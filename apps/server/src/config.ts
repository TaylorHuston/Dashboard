import path from "node:path";

const defaultVaultRoot = "/Users/taylor/src/my-life/my-vault";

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
    readonly: env.DASHBOARD_READONLY === "true",
    vaultRoot: path.resolve(env.DASHBOARD_VAULT_PATH ?? defaultVaultRoot),
  };
}
