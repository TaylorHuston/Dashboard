import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const rawPort = process.env.DASHBOARD_WEB_PORT ?? "5175";
const port = Number(rawPort);
const apiUrl = process.env.DASHBOARD_API_URL ?? "http://127.0.0.1:4317";

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid DASHBOARD_WEB_PORT: expected integer 1-65535, got ${rawPort}`);
}

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port,
    strictPort: true,
    proxy: {
      "/api": {
        target: apiUrl,
        changeOrigin: true,
      },
    },
  },
});
