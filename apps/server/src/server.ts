import { loadConfig } from "./config.js";
import { createDashboardServer } from "./http.js";
import { reconcileDashboardIndex } from "@dashboard/vault-core";

const config = loadConfig();
await reconcileDashboardIndex(config.vaultRoot);
const server = createDashboardServer(config, { watchFiles: true });

server.listen(config.port, config.host, () => {
  console.log(`Dashboard API listening on http://${config.host}:${config.port}`);
  console.log(`Vault root: ${config.vaultRoot}`);
  console.log(`Mode: ${config.readonly ? "read-only" : "read-write"}`);
});
