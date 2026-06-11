import { mkdtemp, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDashboardServer } from "./http.js";

let vaultRoot: string;

beforeEach(async () => {
  vaultRoot = await mkdtemp(path.join(os.tmpdir(), "dashboard-server-vault-"));
  await writeFile(path.join(vaultRoot, "Daily.md"), "# Daily\n\n- [ ] Review\n", "utf8");
});

afterEach(async () => {
  await rm(vaultRoot, { force: true, recursive: true });
});

async function withServer<T>(readonly: boolean, run: (baseUrl: string) => Promise<T>): Promise<T> {
  const server = createDashboardServer({
    host: "127.0.0.1",
    port: 0,
    readonly,
    vaultRoot,
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Server did not expose a TCP address");
  }

  try {
    return await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

describe("Dashboard API", () => {
  it("returns note summaries", async () => {
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/notes`);

      await expect(response.json()).resolves.toMatchObject([
        { path: "Daily.md", title: "Daily" },
      ]);
    });
  });

  it("blocks writes in read-only mode", async () => {
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        body: JSON.stringify({ path: "Daily.md", content: "# Changed\n" }),
      });

      expect(response.status).toBe(403);
    });
  });

  it("allows writes when read-write mode is explicit", async () => {
    await withServer(false, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        body: JSON.stringify({ path: "Daily.md", content: "# Changed\n" }),
      });

      expect(response.status).toBe(200);

      const readResponse = await fetch(`${baseUrl}/api/notes/read?path=Daily.md`);
      await expect(readResponse.json()).resolves.toMatchObject({ content: "# Changed\n" });
    });
  });
});
