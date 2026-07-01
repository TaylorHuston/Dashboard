import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { ensureDashboardAppState } from "@dashboard/vault-core";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDashboardServer } from "./http.js";

let vaultRoot: string;
let otherVaultRoot: string;

beforeEach(async () => {
  vaultRoot = await mkdtemp(path.join(os.tmpdir(), "dashboard-server-vault-"));
  otherVaultRoot = await mkdtemp(path.join(os.tmpdir(), "dashboard-server-other-vault-"));
  await mkdir(path.join(vaultRoot, "Projects"));
  await writeFile(path.join(vaultRoot, "Daily.md"), "# Daily\n\n- [ ] Review\n", "utf8");
  await writeFile(path.join(vaultRoot, "notes.txt"), "plain text\n", "utf8");
  await writeFile(path.join(otherVaultRoot, "Project.md"), "# Project\n\n- [ ] Switch\n", "utf8");
});

afterEach(async () => {
  await Promise.all([
    rm(vaultRoot, { force: true, recursive: true }),
    rm(otherVaultRoot, { force: true, recursive: true }),
  ]);
});

async function withServer<T>(
  readonly: boolean,
  run: (baseUrl: string) => Promise<T>,
  options: { initializeAppState?: boolean } = { initializeAppState: true },
): Promise<T> {
  if (options.initializeAppState ?? true) {
    await ensureDashboardAppState(vaultRoot);
  }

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
  it("returns Dashboard app state paths under the initialized active vault root", async () => {
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/vault/summary`);

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        appState: {
          directoryPath: path.join(vaultRoot, ".dashboard"),
          configPath: path.join(vaultRoot, ".dashboard", "config.json"),
          indexDatabasePath: path.join(vaultRoot, ".dashboard", "index.sqlite"),
        },
      });
      await expect(readFile(path.join(vaultRoot, ".dashboard", "config.json"), "utf8")).resolves
        .toContain('"version": 1');
      expect((await stat(path.join(vaultRoot, ".dashboard", "index.sqlite"))).isFile()).toBe(
        true,
      );
    });
  });

  it("does not create Dashboard app state from the summary GET route", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/vault/summary`);

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toMatchObject({
          appState: {
            directoryPath: path.join(vaultRoot, ".dashboard"),
            configPath: path.join(vaultRoot, ".dashboard", "config.json"),
            indexDatabasePath: path.join(vaultRoot, ".dashboard", "index.sqlite"),
          },
        });
        await expect(stat(path.join(vaultRoot, ".dashboard"))).rejects.toThrow();
      },
      { initializeAppState: false },
    );
  });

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

  it("blocks renames in read-only mode", async () => {
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({ path: "Daily.md", title: "Renamed Daily" }),
      });

      expect(response.status).toBe(403);

      const readResponse = await fetch(`${baseUrl}/api/notes/read?path=Daily.md`);
      expect(readResponse.status).toBe(200);
    });
  });

  it("allows renames when read-write mode is explicit", async () => {
    await withServer(false, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({ path: "Daily.md", title: "Renamed Daily" }),
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        path: "Renamed Daily.md",
        title: "Renamed Daily",
        content: "# Daily\n\n- [ ] Review\n",
      });

      const notesResponse = await fetch(`${baseUrl}/api/notes`);
      await expect(notesResponse.json()).resolves.toMatchObject([
        { path: "Renamed Daily.md", title: "Renamed Daily" },
      ]);
    });
  });

  it("rejects colliding rename targets with a recoverable 400 response", async () => {
    await writeFile(path.join(vaultRoot, "Existing.md"), "# Existing\n", "utf8");

    await withServer(false, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({ path: "Daily.md", title: "Existing" }),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        error: "A note already exists at Existing.md",
      });

      const readResponse = await fetch(`${baseUrl}/api/notes/read?path=Daily.md`);
      expect(readResponse.status).toBe(200);
    });
  });

  it("returns YAML properties and parse errors when reading notes", async () => {
    await writeFile(
      path.join(vaultRoot, "Properties.md"),
      "---\ncreated: 2026-06-12\ntags: [dashboard, vault]\n---\n# Properties\n",
      "utf8",
    );
    await writeFile(
      path.join(vaultRoot, "Broken.md"),
      "---\ntags: [dashboard\n---\n# Broken\n",
      "utf8",
    );

    await withServer(true, async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/api/notes/read?path=${encodeURIComponent("Properties.md")}`,
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        path: "Properties.md",
        yamlParseError: null,
        yamlProperties: [
          { name: "created", value: "2026-06-12" },
          { name: "tags", value: ["dashboard", "vault"] },
        ],
      });

      const brokenResponse = await fetch(
        `${baseUrl}/api/notes/read?path=${encodeURIComponent("Broken.md")}`,
      );

      expect(brokenResponse.status).toBe(200);
      await expect(brokenResponse.json()).resolves.toMatchObject({
        path: "Broken.md",
        yamlProperties: [],
        yamlParseError: expect.any(String),
      });
    });
  });

  it("rejects note API requests that target Dashboard app-state files", async () => {
    await mkdir(path.join(vaultRoot, ".dashboard"));
    await writeFile(path.join(vaultRoot, ".dashboard", "Internal.md"), "# Internal\n", "utf8");

    await withServer(false, async (baseUrl) => {
      const readResponse = await fetch(
        `${baseUrl}/api/notes/read?path=${encodeURIComponent(".dashboard/Internal.md")}`,
      );
      expect(readResponse.status).toBe(400);
      await expect(readResponse.json()).resolves.toMatchObject({
        error: "Dashboard app state files are not Markdown notes",
      });

      const writeResponse = await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        body: JSON.stringify({ path: ".dashboard/Internal.md", content: "# Changed\n" }),
      });
      expect(writeResponse.status).toBe(400);
      await expect(writeResponse.json()).resolves.toMatchObject({
        error: "Dashboard app state files are not Markdown notes",
      });

      const renameResponse = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({ path: ".dashboard/Internal.md", title: "Changed" }),
      });
      expect(renameResponse.status).toBe(400);
      await expect(renameResponse.json()).resolves.toMatchObject({
        error: "Dashboard app state files are not Markdown notes",
      });
      await expect(readFile(path.join(vaultRoot, ".dashboard", "Internal.md"), "utf8")).resolves
        .toBe("# Internal\n");
      await expect(stat(path.join(vaultRoot, ".dashboard", "Changed.md"))).rejects.toThrow();
    });
  });

  it("browses a valid directory without changing the active vault", async () => {
    await withServer(true, async (baseUrl) => {
      const browseResponse = await fetch(
        `${baseUrl}/api/directories/browse?path=${encodeURIComponent(vaultRoot)}`,
      );

      expect(browseResponse.status).toBe(200);
      await expect(browseResponse.json()).resolves.toMatchObject({
        path: path.resolve(vaultRoot),
        parentPath: path.dirname(path.resolve(vaultRoot)),
        entries: [
          {
            name: "Projects",
            path: path.join(vaultRoot, "Projects"),
            kind: "directory",
            isMarkdown: false,
          },
          {
            name: "Daily.md",
            path: path.join(vaultRoot, "Daily.md"),
            kind: "file",
            isMarkdown: true,
          },
          {
            name: "notes.txt",
            path: path.join(vaultRoot, "notes.txt"),
            kind: "file",
            isMarkdown: false,
          },
        ],
      });

      const summaryResponse = await fetch(`${baseUrl}/api/vault/summary`);
      await expect(summaryResponse.json()).resolves.toMatchObject({
        vaultRoot: path.resolve(vaultRoot),
      });
    });
  });

  it("rejects missing or invalid browse paths with clear 4xx responses", async () => {
    await withServer(true, async (baseUrl) => {
      const missingParameterResponse = await fetch(`${baseUrl}/api/directories/browse`);
      expect(missingParameterResponse.status).toBe(400);
      await expect(missingParameterResponse.json()).resolves.toMatchObject({
        error: "Missing directory path",
      });

      const filePathResponse = await fetch(
        `${baseUrl}/api/directories/browse?path=${encodeURIComponent(
          path.join(vaultRoot, "Daily.md"),
        )}`,
      );

      expect(filePathResponse.status).toBe(400);
      await expect(filePathResponse.json()).resolves.toMatchObject({
        error: "Directory path must be a directory",
      });
    });
  });

  it("switches the active vault root after validating the path", async () => {
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        body: JSON.stringify({ path: otherVaultRoot }),
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        vaultRoot: path.resolve(otherVaultRoot),
        appState: {
          directoryPath: path.join(otherVaultRoot, ".dashboard"),
          configPath: path.join(otherVaultRoot, ".dashboard", "config.json"),
          indexDatabasePath: path.join(otherVaultRoot, ".dashboard", "index.sqlite"),
        },
        notes: 1,
        readonly: true,
      });

      const notesResponse = await fetch(`${baseUrl}/api/notes`);
      await expect(notesResponse.json()).resolves.toMatchObject([
        { path: "Project.md", title: "Project" },
      ]);
    });
  });

  it("rejects invalid vault roots without changing the active vault", async () => {
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        body: JSON.stringify({ path: path.join(vaultRoot, "Missing") }),
      });

      expect(response.status).toBe(400);

      const summaryResponse = await fetch(`${baseUrl}/api/vault/summary`);
      await expect(summaryResponse.json()).resolves.toMatchObject({
        vaultRoot: path.resolve(vaultRoot),
      });
    });
  });

  it("preserves the active vault when app-state initialization fails during root switch", async () => {
    await mkdir(path.join(otherVaultRoot, ".dashboard"));
    await writeFile(path.join(otherVaultRoot, ".dashboard", "config.json"), "[]\n", "utf8");

    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        body: JSON.stringify({ path: otherVaultRoot }),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        error: "Dashboard app config must be a JSON object",
      });

      const summaryResponse = await fetch(`${baseUrl}/api/vault/summary`);
      await expect(summaryResponse.json()).resolves.toMatchObject({
        vaultRoot: path.resolve(vaultRoot),
      });
    });
  });

  it("keeps read-only mode unchanged when switching vaults", async () => {
    await withServer(true, async (baseUrl) => {
      await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        body: JSON.stringify({ path: otherVaultRoot }),
      });

      const response = await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        body: JSON.stringify({ path: "Project.md", content: "# Changed\n" }),
      });

      expect(response.status).toBe(403);
    });
  });
});
