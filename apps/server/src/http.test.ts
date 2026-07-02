import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import {
  ensureDashboardAppState,
  getDashboardIndexedFiles,
  reconcileDashboardIndex,
} from "@dashboard/vault-core";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDashboardServer } from "./http.js";

let vaultRoot: string;
let otherVaultRoot: string;

type DashboardServerTestOptions = NonNullable<Parameters<typeof createDashboardServer>[1]>;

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
  options: {
    initializeAppState?: boolean;
    index?: DashboardServerTestOptions["index"];
    watchFiles?: boolean;
  } = { initializeAppState: true },
): Promise<T> {
  if (options.initializeAppState ?? true) {
    await ensureDashboardAppState(vaultRoot);
  }

  const server = createDashboardServer(
    {
      host: "127.0.0.1",
      port: 0,
      readonly,
      vaultRoot,
    },
    { index: options.index, watchFiles: options.watchFiles },
  );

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

async function waitFor(assertion: () => Promise<void>, timeoutMs = 2_000): Promise<void> {
  const startedAt = Date.now();
  let lastError: unknown;

  while (Date.now() - startedAt < timeoutMs) {
    try {
      await assertion();
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }

  throw lastError;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

  it("DASH-009 R2-S1 returns indexed search results from the active root in read-only mode", async () => {
    await writeFile(path.join(vaultRoot, "Projects", "Searchable.md"), "# Searchable\n\nalpenglow body\n", "utf8");
    await reconcileDashboardIndex(vaultRoot);
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/search?query=alpenglow`);

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject([
        { path: "Projects/Searchable.md", title: "Searchable" },
      ]);
      await expect(readFile(path.join(vaultRoot, "Projects", "Searchable.md"), "utf8")).resolves
        .toBe("# Searchable\n\nalpenglow body\n");
    });
  });

  it("DASH-009 R1-S2 returns an empty result list for missing or empty search queries", async () => {
    await withServer(true, async (baseUrl) => {
      const missingResponse = await fetch(`${baseUrl}/api/search`);
      const emptyResponse = await fetch(`${baseUrl}/api/search?query=`);

      expect(missingResponse.status).toBe(200);
      expect(emptyResponse.status).toBe(200);
      await expect(missingResponse.json()).resolves.toEqual([]);
      await expect(emptyResponse.json()).resolves.toEqual([]);
    });
  });

  it("DASH-009 R4-S3 reports search index errors without changing selected content", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/search?query=Daily`);

        expect(response.status).toBe(500);
        await expect(response.json()).resolves.toMatchObject({
          error: "Failed to search index",
        });

        const summaryResponse = await fetch(`${baseUrl}/api/vault/summary`);
        await expect(summaryResponse.json()).resolves.toMatchObject({
          index: { needsReconciliation: true },
        });
        await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8")).resolves.toBe(
          "# Daily\n\n- [ ] Review\n",
        );
      },
      {
        index: {
          async reconcile(): Promise<void> {},
          async refreshEntry(): Promise<void> {},
          async search(): Promise<never> {
            throw new Error("Injected search failure");
          },
        },
      },
    );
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

  it("DASH-008 R3-S1 refreshes the index after API writes", async () => {
    await withServer(false, async (baseUrl) => {
      await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        body: JSON.stringify({ path: "Daily.md", content: "# Changed\n" }),
      });

      await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toMatchObject([
        { path: "Daily.md", title: "Daily" },
      ]);
      expect((await getDashboardIndexedFiles(vaultRoot))[0]?.contentHash).toMatch(
        /^[a-f0-9]{64}$/,
      );
    });
  });

  it("DASH-008 R4-S1 keeps successful writes when index refresh fails and reports stale state", async () => {
    await withServer(
      false,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/notes/write`, {
          method: "PUT",
          body: JSON.stringify({ path: "Daily.md", content: "# Changed\n" }),
        });

        expect(response.status).toBe(200);
        await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8")).resolves.toBe(
          "# Changed\n",
        );

        const summaryResponse = await fetch(`${baseUrl}/api/vault/summary`);
        await expect(summaryResponse.json()).resolves.toMatchObject({
          index: { needsReconciliation: true },
        });
      },
      {
        index: {
          async reconcile(): Promise<void> {},
          async refreshEntry(): Promise<void> {
            throw new Error("Injected index failure");
          },
          async search(): Promise<[]> {
            return [];
          },
        },
      },
    );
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

  it("DASH-008 R3-S2 refreshes the index after API renames", async () => {
    await withServer(false, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({ path: "Daily.md", title: "Renamed Daily" }),
      });

      expect(response.status).toBe(200);
      await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toMatchObject([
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

  it("DASH-008 R4-S2 reconciles the index when switching vault roots", async () => {
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        body: JSON.stringify({ path: otherVaultRoot }),
      });

      expect(response.status).toBe(200);
      await expect(getDashboardIndexedFiles(otherVaultRoot)).resolves.toMatchObject([
        { path: "Project.md", title: "Project" },
      ]);
    });
  });

  it("DASH-008 R3-S3 treats watcher events as debounced reconciliation hints", async () => {
    await withServer(
      true,
      async () => {
        await writeFile(path.join(vaultRoot, "External.md"), "# External\n", "utf8");

        await waitFor(async () => {
          await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toEqual(
            expect.arrayContaining([
              expect.objectContaining({ path: "External.md", title: "External" }),
            ]),
          );
        });
      },
      { watchFiles: true },
    );
  });

  it("DASH-009 ignores Dashboard app-state watcher events", async () => {
    let reconcileCalls = 0;
    let refreshCalls = 0;

    await withServer(
      true,
      async () => {
        await writeFile(path.join(vaultRoot, "External.md"), "# External\n", "utf8");
        await waitFor(async () => {
          expect(refreshCalls).toBeGreaterThanOrEqual(1);
        });

        const refreshCallsAfterMarkdownChange = refreshCalls;
        const callsAfterMarkdownChange = reconcileCalls;
        await writeFile(path.join(vaultRoot, ".dashboard", "ignored.md"), "# Ignored\n", "utf8");
        await sleep(500);

        expect(reconcileCalls).toBe(callsAfterMarkdownChange);
        expect(refreshCalls).toBe(refreshCallsAfterMarkdownChange);
      },
      {
        watchFiles: true,
        index: {
          async reconcile(): Promise<void> {
            reconcileCalls += 1;
          },
          async refreshEntry(): Promise<void> {
            refreshCalls += 1;
          },
          async search(): Promise<[]> {
            return [];
          },
        },
      },
    );
  });

  it("DASH-009 keeps queued watcher refreshes targeted", async () => {
    let reconcileCalls = 0;
    const refreshedPaths: string[] = [];
    let releaseFirstRefresh: (() => void) | null = null;
    const firstRefreshStarted = new Promise<void>((resolve) => {
      releaseFirstRefresh = resolve;
    });

    await withServer(
      true,
      async () => {
        await writeFile(path.join(vaultRoot, "First.md"), "# First\n", "utf8");
        await waitFor(async () => {
          expect(refreshedPaths).toContain("First.md");
        });

        await writeFile(path.join(vaultRoot, "Second.md"), "# Second\n", "utf8");
        releaseFirstRefresh?.();

        await waitFor(async () => {
          expect(refreshedPaths).toContain("Second.md");
        });
        expect(reconcileCalls).toBe(0);
      },
      {
        watchFiles: true,
        index: {
          async reconcile(): Promise<void> {
            reconcileCalls += 1;
          },
          async refreshEntry(_vaultRoot: string, notePath: string): Promise<void> {
            refreshedPaths.push(notePath);
            if (notePath === "First.md") {
              await firstRefreshStarted;
            }
          },
          async search(): Promise<[]> {
            return [];
          },
        },
      },
    );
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
