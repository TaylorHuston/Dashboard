import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { watch, type FSWatcher } from "node:fs";
import {
  browseDirectory,
  ensureDashboardAppState,
  getVaultSummary,
  listMarkdownNotes,
  readMarkdownNote,
  reconcileDashboardIndex,
  refreshDashboardIndexEntry,
  renameMarkdownNote,
  searchDashboardIndex,
  validateVaultRoot,
  writeMarkdownNote,
} from "@dashboard/vault-core";
import type { DashboardSearchResult } from "@dashboard/vault-core";
import type { ServerConfig } from "./config.js";

interface DashboardIndexController {
  reconcile(vaultRoot: string): Promise<void>;
  refreshEntry(vaultRoot: string, notePath: string): Promise<void>;
  search(vaultRoot: string, query: string): Promise<DashboardSearchResult[]>;
}

interface DashboardServerOptions {
  index?: DashboardIndexController;
  watchFiles?: boolean;
}

interface JsonResponse {
  status?: number;
  body: unknown;
}

interface DashboardServerState extends ServerConfig {
  indexNeedsReconciliation: boolean;
}

const defaultIndexController: DashboardIndexController = {
  async reconcile(vaultRoot: string): Promise<void> {
    await reconcileDashboardIndex(vaultRoot);
  },
  async refreshEntry(vaultRoot: string, notePath: string): Promise<void> {
    await refreshDashboardIndexEntry(vaultRoot, notePath);
  },
  async search(vaultRoot: string, query: string): Promise<DashboardSearchResult[]> {
    return searchDashboardIndex(vaultRoot, query);
  },
};

class DashboardIndexWatcher {
  private watcher: FSWatcher | null = null;
  private debounceTimer: NodeJS.Timeout | null = null;
  private reconcileTimer: NodeJS.Timeout | null = null;
  private isReconciling = false;
  private reconcileQueued = false;
  private needsFullReconciliation = false;
  private pendingRefreshPaths = new Set<string>();

  constructor(
    private vaultRoot: string,
    private readonly index: DashboardIndexController,
    private readonly markNeedsReconciliation: () => void,
  ) {}

  start(): void {
    this.rebind(this.vaultRoot);
  }

  rebind(vaultRoot: string): void {
    this.stop();
    this.vaultRoot = vaultRoot;

    try {
      try {
        this.watcher = watch(vaultRoot, { recursive: true }, (_eventType, filename) => {
          const refreshPath = this.refreshPathFromWatcherFilename(filename);
          if (refreshPath !== false) {
            this.scheduleReconciliation(refreshPath);
          }
        });
      } catch {
        this.watcher = watch(vaultRoot, (_eventType, filename) => {
          const refreshPath = this.refreshPathFromWatcherFilename(filename);
          if (refreshPath !== false) {
            this.scheduleReconciliation(refreshPath);
          }
        });
      }
      this.watcher.on("error", () => {
        this.markNeedsReconciliation();
      });
    } catch {
      this.markNeedsReconciliation();
    }

    this.reconcileTimer = setInterval(() => {
      this.scheduleReconciliation();
    }, 5 * 60 * 1000);
    this.reconcileTimer.unref();
  }

  stop(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    if (this.reconcileTimer) {
      clearInterval(this.reconcileTimer);
      this.reconcileTimer = null;
    }

    this.watcher?.close();
    this.watcher = null;
    this.isReconciling = false;
    this.reconcileQueued = false;
    this.needsFullReconciliation = false;
    this.pendingRefreshPaths.clear();
  }

  private scheduleReconciliation(refreshPath: string | null = null): void {
    if (refreshPath) {
      this.pendingRefreshPaths.add(refreshPath);
    } else {
      this.needsFullReconciliation = true;
    }

    this.armDebounceTimer();
  }

  private armDebounceTimer(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      void this.runReconciliation();
    }, 250);
    this.debounceTimer.unref();
  }

  private refreshPathFromWatcherFilename(filename: string | Buffer | null): string | null | false {
    if (!filename) {
      return null;
    }

    const normalizedFilename = filename.toString().replace(/\\/g, "/");

    if (
      normalizedFilename === ".dashboard" ||
      normalizedFilename.startsWith(".dashboard/")
    ) {
      return false;
    }

    if (!normalizedFilename.toLowerCase().endsWith(".md")) {
      return false;
    }

    return normalizedFilename;
  }

  private async runReconciliation(): Promise<void> {
    if (this.isReconciling) {
      this.reconcileQueued = true;
      return;
    }

    this.isReconciling = true;

    try {
      const needsFullReconciliation = this.needsFullReconciliation;
      const refreshPaths = Array.from(this.pendingRefreshPaths);
      this.needsFullReconciliation = false;
      this.pendingRefreshPaths.clear();

      if (needsFullReconciliation) {
        await this.index.reconcile(this.vaultRoot);
      } else {
        for (const refreshPath of refreshPaths) {
          await this.index.refreshEntry(this.vaultRoot, refreshPath);
        }
      }
    } catch {
      this.markNeedsReconciliation();
    } finally {
      this.isReconciling = false;
    }

    if (this.reconcileQueued) {
      this.reconcileQueued = false;
      this.armDebounceTimer();
    }
  }
}

function sendJson(response: ServerResponse, { status = 200, body }: JsonResponse): void {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body, null, 2));
}

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

async function routeRequest(
  request: IncomingMessage,
  response: ServerResponse,
  state: DashboardServerState,
  index: DashboardIndexController,
  indexWatcher: DashboardIndexWatcher | null,
): Promise<void> {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);

  if (request.method === "GET" && url.pathname === "/api/health") {
    sendJson(response, { body: { ok: true, readonly: state.readonly } });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/vault/summary") {
    sendJson(response, {
      body: {
        ...(await getVaultSummary(state.vaultRoot, state.readonly)),
        index: { needsReconciliation: state.indexNeedsReconciliation },
      },
    });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/directories/browse") {
    const directoryPath = url.searchParams.get("path");

    if (!directoryPath) {
      sendJson(response, { status: 400, body: { error: "Missing directory path" } });
      return;
    }

    try {
      sendJson(response, { body: await browseDirectory(directoryPath) });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid directory path";
      sendJson(response, { status: 400, body: { error: message } });
    }
    return;
  }

  if (request.method === "PUT" && url.pathname === "/api/vault/root") {
    const payload = JSON.parse(await readBody(request)) as { path?: string };

    if (!payload.path || typeof payload.path !== "string") {
      sendJson(response, { status: 400, body: { error: "Expected vault path" } });
      return;
    }

    let summary;
    try {
      const nextVaultRoot = await validateVaultRoot(payload.path);
      await ensureDashboardAppState(nextVaultRoot);
      await index.reconcile(nextVaultRoot);
      summary = {
        ...(await getVaultSummary(nextVaultRoot, state.readonly)),
        index: { needsReconciliation: false },
      };
      state.vaultRoot = nextVaultRoot;
      state.indexNeedsReconciliation = false;
      indexWatcher?.rebind(nextVaultRoot);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid vault path";
      sendJson(response, { status: 400, body: { error: message } });
      return;
    }

    sendJson(response, { body: summary });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/notes") {
    sendJson(response, { body: await listMarkdownNotes(state.vaultRoot) });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/search") {
    const query = url.searchParams.get("query") ?? "";

    if (!query.trim()) {
      sendJson(response, { body: [] });
      return;
    }

    try {
      const results = await index.search(state.vaultRoot, query);
      sendJson(response, { body: results });
    } catch {
      state.indexNeedsReconciliation = true;
      sendJson(response, { status: 500, body: { error: "Failed to search index" } });
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/notes/read") {
    const notePath = url.searchParams.get("path");

    if (!notePath) {
      sendJson(response, { status: 400, body: { error: "Missing note path" } });
      return;
    }

    try {
      sendJson(response, { body: await readMarkdownNote(state.vaultRoot, notePath) });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to read note";
      sendJson(response, { status: 400, body: { error: message } });
    }
    return;
  }

  if (request.method === "PUT" && url.pathname === "/api/notes/write") {
    if (state.readonly) {
      sendJson(response, { status: 403, body: { error: "Server is running in read-only mode" } });
      return;
    }

    const payload = JSON.parse(await readBody(request)) as { path?: string; content?: string };

    if (!payload.path || typeof payload.content !== "string") {
      sendJson(response, { status: 400, body: { error: "Expected path and content" } });
      return;
    }

    try {
      const note = await writeMarkdownNote(state.vaultRoot, payload.path, payload.content);
      try {
        await index.refreshEntry(state.vaultRoot, note.path);
        state.indexNeedsReconciliation = false;
      } catch {
        state.indexNeedsReconciliation = true;
      }
      sendJson(response, { body: note });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to write note";
      sendJson(response, { status: 400, body: { error: message } });
    }
    return;
  }

  if (request.method === "PUT" && url.pathname === "/api/notes/rename") {
    if (state.readonly) {
      sendJson(response, { status: 403, body: { error: "Server is running in read-only mode" } });
      return;
    }

    const payload = JSON.parse(await readBody(request)) as { path?: string; title?: string };

    if (!payload.path || typeof payload.title !== "string") {
      sendJson(response, { status: 400, body: { error: "Expected path and title" } });
      return;
    }

    try {
      const note = await renameMarkdownNote(state.vaultRoot, payload.path, payload.title);
      try {
        await index.refreshEntry(state.vaultRoot, payload.path);
        await index.refreshEntry(state.vaultRoot, note.path);
        state.indexNeedsReconciliation = false;
      } catch {
        state.indexNeedsReconciliation = true;
      }
      sendJson(response, { body: note });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to rename note";
      sendJson(response, { status: 400, body: { error: message } });
    }
    return;
  }

  sendJson(response, { status: 404, body: { error: "Not found" } });
}

export function createDashboardServer(config: ServerConfig, options: DashboardServerOptions = {}) {
  const state: DashboardServerState = { ...config, indexNeedsReconciliation: false };
  const index = options.index ?? defaultIndexController;
  const indexWatcher = options.watchFiles
    ? new DashboardIndexWatcher(state.vaultRoot, index, () => {
        state.indexNeedsReconciliation = true;
      })
    : null;
  indexWatcher?.start();

  const server = createServer((request, response) => {
    routeRequest(request, response, state, index, indexWatcher).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "Unknown server error";
      sendJson(response, { status: 500, body: { error: message } });
    });
  });

  server.on("close", () => {
    indexWatcher?.stop();
  });

  return server;
}
