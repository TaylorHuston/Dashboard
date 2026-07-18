import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { watch, type FSWatcher } from "node:fs";
import {
  browseDirectory,
  ensureDashboardAppState,
  getDashboardSidebarLayout,
  getVaultSummary,
  isDashboardPluginEnabled,
  listMarkdownNotes,
  MarkdownNoteVersionConflictError,
  readMarkdownNote,
  reconcileDashboardIndex,
  refreshDashboardIndexEntry,
  renameMarkdownNote,
  resolveDashboardPluginStates,
  searchDashboardIndex,
  searchMarkdownNotesInMemory,
  setDashboardSidebarLayout,
  setDashboardPluginEnabled,
  validateVaultRoot,
  writeMarkdownNote,
} from "@dashboard/vault-core";
import type { DashboardSearchResult } from "@dashboard/vault-core";
import { piChatPluginManifest } from "../../../plugins/core/pi-chat/manifest.js";
import {
  createFakePiChatAgentService,
  createPiSdkChatAgentService,
  createPiChatAgentTools,
  createUnavailablePiChatAgentService,
  type PiChatAgentService,
} from "../../../plugins/core/pi-chat/server/agent.js";
import type { ServerConfig } from "./config.js";

interface DashboardIndexController {
  reconcile(vaultRoot: string): Promise<void>;
  refreshEntry(vaultRoot: string, notePath: string): Promise<void>;
  search(vaultRoot: string, query: string): Promise<DashboardSearchResult[]>;
  searchReadonly?(vaultRoot: string, query: string): Promise<DashboardSearchResult[]>;
}

class SerializedDashboardIndexController implements DashboardIndexController {
  private mutationTail: Promise<void> = Promise.resolve();

  constructor(private readonly delegate: DashboardIndexController) {}

  reconcile(vaultRoot: string): Promise<void> {
    return this.enqueueMutation(() => this.delegate.reconcile(vaultRoot));
  }

  refreshEntry(vaultRoot: string, notePath: string): Promise<void> {
    return this.enqueueMutation(() => this.delegate.refreshEntry(vaultRoot, notePath));
  }

  async search(vaultRoot: string, query: string): Promise<DashboardSearchResult[]> {
    await this.mutationTail;
    return this.delegate.search(vaultRoot, query);
  }

  async searchReadonly(vaultRoot: string, query: string): Promise<DashboardSearchResult[]> {
    return this.delegate.searchReadonly?.(vaultRoot, query) ?? this.delegate.search(vaultRoot, query);
  }

  private enqueueMutation(operation: () => Promise<void>): Promise<void> {
    const result = this.mutationTail.then(operation);
    this.mutationTail = result.catch(() => undefined);
    return result;
  }
}

class VaultRootConflictError extends Error {
  readonly code = "vault_root_conflict";

  constructor() {
    super("Active vault changed");
  }
}

class SerializedVaultOperations {
  private tail: Promise<void> = Promise.resolve();

  run<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.tail.then(operation);
    this.tail = result.then(() => undefined, () => undefined);
    return result;
  }
}

interface DashboardServerOptions {
  agent?: PiChatAgentService;
  index?: DashboardIndexController;
  reconcileOnStart?: boolean;
  watchFiles?: boolean;
}

interface JsonResponse {
  status?: number;
  body: unknown;
}

interface DashboardServerState extends ServerConfig {
  indexReconciliation: { root: string; promise: Promise<boolean> } | null;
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
  async searchReadonly(vaultRoot: string, query: string): Promise<DashboardSearchResult[]> {
    return searchMarkdownNotesInMemory(vaultRoot, query);
  },
};

const corePluginManifests = [piChatPluginManifest];
const piAgentRoutePaths = new Set([
  "/api/agent/status",
  "/api/agent/prompt",
  "/api/agent/abort",
]);

function pluginResponse(
  manifest: typeof piChatPluginManifest,
  enabled: boolean,
) {
  return {
    id: manifest.id,
    name: manifest.name,
    kind: manifest.kind,
    version: manifest.version,
    enabled,
    defaultEnabled: manifest.defaultEnabled,
    capabilities: manifest.capabilities,
    contributes: manifest.contributes,
  };
}

class DashboardIndexWatcher {
  private watcher: FSWatcher | null = null;
  private debounceTimer: NodeJS.Timeout | null = null;
  private reconcileTimer: NodeJS.Timeout | null = null;
  private isReconciling = false;
  private reconcileQueued = false;
  private needsFullReconciliation = false;
  private pendingRefreshPaths = new Set<string>();
  private bindingGeneration = 0;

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
        this.watcher = watch(vaultRoot, { recursive: true }, (eventType, filename) => {
          const refreshPath = this.reconciliationHintFromWatcherEvent(eventType, filename);
          if (refreshPath !== false) {
            this.scheduleReconciliation(refreshPath);
          }
        });
      } catch {
        this.watcher = watch(vaultRoot, (eventType, filename) => {
          const refreshPath = this.reconciliationHintFromWatcherEvent(eventType, filename);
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
    this.bindingGeneration += 1;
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

  private reconciliationHintFromWatcherEvent(
    eventType: string,
    filename: string | Buffer | null,
  ): string | null | false {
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

    if (eventType === "rename") {
      return null;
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
    const bindingGeneration = this.bindingGeneration;
    const reconciliationRoot = this.vaultRoot;

    try {
      const needsFullReconciliation = this.needsFullReconciliation;
      const refreshPaths = Array.from(this.pendingRefreshPaths);
      this.needsFullReconciliation = false;
      this.pendingRefreshPaths.clear();

      if (needsFullReconciliation) {
        await this.index.reconcile(reconciliationRoot);
      } else {
        for (const refreshPath of refreshPaths) {
          await this.index.refreshEntry(reconciliationRoot, refreshPath);
        }
      }
    } catch {
      if (this.bindingGeneration === bindingGeneration) {
        this.markNeedsReconciliation();
      }
    } finally {
      if (this.bindingGeneration === bindingGeneration) {
        this.isReconciling = false;
      }
    }

    if (this.bindingGeneration === bindingGeneration && this.reconcileQueued) {
      this.reconcileQueued = false;
      this.armDebounceTimer();
    }
  }
}

function reconcileActiveIndex(
  state: DashboardServerState,
  index: DashboardIndexController,
  vaultRoot: string,
): Promise<boolean> {
  if (state.indexReconciliation?.root === vaultRoot) {
    return state.indexReconciliation.promise;
  }

  state.indexNeedsReconciliation = true;
  const reconciliation = {
    root: vaultRoot,
    promise: Promise.resolve(false),
  };
  reconciliation.promise = index.reconcile(vaultRoot)
    .then(() => {
      if (state.vaultRoot === vaultRoot) {
        state.indexNeedsReconciliation = false;
      }
      return true;
    })
    .catch(() => {
      if (state.vaultRoot === vaultRoot) {
        state.indexNeedsReconciliation = true;
      }
      return false;
    })
    .finally(() => {
      if (state.indexReconciliation === reconciliation) {
        state.indexReconciliation = null;
      }
    });
  state.indexReconciliation = reconciliation;
  return reconciliation.promise;
}

async function searchAuthorizedIndex(
  state: DashboardServerState,
  index: DashboardIndexController,
  vaultRoot: string,
  query: string,
  options: { forceReconcile?: boolean } = {},
): Promise<DashboardSearchResult[]> {
  if (state.vaultRoot !== vaultRoot) {
    throw new VaultRootConflictError();
  }

  if (state.readonly) {
    const results = await index.searchReadonly!(vaultRoot, query);
    if (state.vaultRoot !== vaultRoot) {
      throw new VaultRootConflictError();
    }
    return results;
  }

  if (options.forceReconcile || state.indexNeedsReconciliation) {
    const reconciled = await reconcileActiveIndex(state, index, vaultRoot);
    if (!reconciled) {
      throw new Error("Index reconciliation failed");
    }
  }

  if (state.vaultRoot !== vaultRoot) {
    throw new VaultRootConflictError();
  }
  const results = await index.search(vaultRoot, query);
  if (state.vaultRoot !== vaultRoot) {
    throw new VaultRootConflictError();
  }
  return results;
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
  agent: PiChatAgentService,
  indexWatcher: DashboardIndexWatcher | null,
  vaultOperations: SerializedVaultOperations,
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

  if (request.method === "GET" && url.pathname === "/api/plugins") {
    const states = await resolveDashboardPluginStates(state.vaultRoot, corePluginManifests, {
      createIfMissing: !state.readonly,
    });
    const enabledById = new Map(states.map((pluginState) => [pluginState.id, pluginState.enabled]));

    sendJson(response, {
      body: corePluginManifests.map((manifest) =>
        pluginResponse(manifest, enabledById.get(manifest.id) ?? manifest.defaultEnabled),
      ),
    });
    return;
  }

  if (request.method === "PUT" && url.pathname === "/api/plugins/core.pi-chat/enabled") {
    if (state.readonly) {
      sendJson(response, { status: 403, body: { error: "Read-only mode is enabled" } });
      return;
    }

    const requestVaultRoot = state.vaultRoot;
    const payload = JSON.parse(await readBody(request)) as {
      enabled?: unknown;
      expectedVaultRoot?: unknown;
    };

    if (typeof payload.enabled !== "boolean" || typeof payload.expectedVaultRoot !== "string") {
      sendJson(response, {
        status: 400,
        body: { error: "Expected enabled boolean and vault root" },
      });
      return;
    }
    const enabled = payload.enabled;
    const expectedVaultRoot = payload.expectedVaultRoot;

    try {
      await vaultOperations.run(async () => {
        if (expectedVaultRoot !== requestVaultRoot || state.vaultRoot !== requestVaultRoot) {
          throw new VaultRootConflictError();
        }
        await setDashboardPluginEnabled(requestVaultRoot, piChatPluginManifest.id, enabled);
        if (!enabled) {
          await agent.abort();
        }
      });
      sendJson(response, { body: pluginResponse(piChatPluginManifest, enabled) });
    } catch (error) {
      if (error instanceof VaultRootConflictError) {
        sendJson(response, {
          status: 409,
          body: { error: error.message, code: error.code },
        });
        return;
      }
      throw error;
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/layout/sidebars") {
    sendJson(response, {
      body: await getDashboardSidebarLayout(state.vaultRoot, {
        createIfMissing: !state.readonly,
      }),
    });
    return;
  }

  if (request.method === "PUT" && url.pathname === "/api/layout/sidebars") {
    if (state.readonly) {
      sendJson(response, { status: 403, body: { error: "Read-only mode is enabled" } });
      return;
    }

    const requestVaultRoot = state.vaultRoot;
    const payload = JSON.parse(await readBody(request)) as {
      expectedVaultRoot?: unknown;
      layout?: unknown;
    };
    if (typeof payload.expectedVaultRoot !== "string") {
      sendJson(response, {
        status: 400,
        body: { error: "Expected expectedVaultRoot and layout" },
      });
      return;
    }
    try {
      const layout = await vaultOperations.run(async () => {
        if (payload.expectedVaultRoot !== requestVaultRoot || state.vaultRoot !== requestVaultRoot) {
          throw new VaultRootConflictError();
        }
        return setDashboardSidebarLayout(requestVaultRoot, payload.layout);
      });
      sendJson(response, { body: layout });
    } catch (error) {
      if (error instanceof VaultRootConflictError) {
        sendJson(response, {
          status: 409,
          body: { error: error.message, code: error.code },
        });
        return;
      }
      throw error;
    }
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

    try {
      const summary = await vaultOperations.run(async () => {
        const nextVaultRoot = await validateVaultRoot(payload.path!);
        if (!state.readonly) {
          await ensureDashboardAppState(nextVaultRoot);
          await index.reconcile(nextVaultRoot);
        }
        const nextSummary = {
          ...(await getVaultSummary(nextVaultRoot, state.readonly)),
          index: { needsReconciliation: state.readonly },
        };
        if (nextVaultRoot !== state.vaultRoot) {
          await agent.abort();
        }
        state.vaultRoot = nextVaultRoot;
        state.indexNeedsReconciliation = state.readonly;
        if (!state.readonly) {
          indexWatcher?.rebind(nextVaultRoot);
        }
        return nextSummary;
      });
      sendJson(response, { body: summary });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid vault path";
      sendJson(response, { status: 400, body: { error: message } });
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/notes") {
    sendJson(response, { body: await listMarkdownNotes(state.vaultRoot) });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/search") {
    const query = url.searchParams.get("query") ?? "";
    const expectedVaultRoot = url.searchParams.get("expectedVaultRoot");

    if (!query.trim()) {
      sendJson(response, { body: [] });
      return;
    }

    if (!expectedVaultRoot) {
      sendJson(response, { status: 400, body: { error: "Expected vault root" } });
      return;
    }

    const requestVaultRoot = expectedVaultRoot;
    if (state.vaultRoot !== requestVaultRoot) {
      sendJson(response, {
        status: 409,
        body: { error: "Active vault changed", code: "vault_root_conflict" },
      });
      return;
    }

    try {
      const results = await searchAuthorizedIndex(state, index, requestVaultRoot, query);
      sendJson(response, { body: results });
    } catch (error) {
      if (error instanceof VaultRootConflictError) {
        sendJson(response, {
          status: 409,
          body: { error: error.message, code: error.code },
        });
        return;
      }
      if (state.vaultRoot === requestVaultRoot) {
        state.indexNeedsReconciliation = true;
      }
      sendJson(response, { status: 500, body: { error: "Failed to search index" } });
    }
    return;
  }

  if (piAgentRoutePaths.has(url.pathname)) {
    const requestVaultRoot = state.vaultRoot;
    const requestReadonly = state.readonly;
    const promptAbortController = request.method === "POST" && url.pathname === "/api/agent/prompt"
      ? new AbortController()
      : null;
    const abortPromptOnResponseClose = () => {
      if (!response.writableEnded) {
        promptAbortController?.abort();
      }
    };
    if (promptAbortController) {
      response.once("close", abortPromptOnResponseClose);
    }
    let promptPayload: {
      prompt: string;
      selectedNotePath: string | null;
    } | null = null;

    if (request.method === "POST" && url.pathname === "/api/agent/prompt") {
      const payload = JSON.parse(await readBody(request)) as {
        prompt?: unknown;
        selectedNotePath?: unknown;
        expectedVaultRoot?: unknown;
      };

      if (typeof payload.prompt !== "string" || !payload.prompt.trim()) {
        sendJson(response, { status: 400, body: { error: "Expected prompt" } });
        return;
      }

      if (
        payload.selectedNotePath !== undefined &&
        payload.selectedNotePath !== null &&
        typeof payload.selectedNotePath !== "string"
      ) {
        sendJson(response, { status: 400, body: { error: "Expected selected note path" } });
        return;
      }

      if (typeof payload.expectedVaultRoot !== "string") {
        sendJson(response, { status: 400, body: { error: "Expected vault root" } });
        return;
      }

      if (payload.expectedVaultRoot !== requestVaultRoot) {
        sendJson(response, {
          status: 409,
          body: {
            error: "Active directory changed. Reload before prompting Pi.",
            code: "vault_root_conflict",
          },
        });
        return;
      }

      promptPayload = {
        prompt: payload.prompt.trim(),
        selectedNotePath: payload.selectedNotePath ?? null,
      };
    }

    const isPromptRequest = request.method === "POST" && url.pathname === "/api/agent/prompt";
    const isEnabled = isPromptRequest
      ? true
      : await isDashboardPluginEnabled(requestVaultRoot, piChatPluginManifest, {
        createIfMissing: !requestReadonly,
      });

    if (promptAbortController?.signal.aborted || response.destroyed) {
      return;
    }

    if (!isEnabled) {
      sendJson(response, {
        status: 403,
        body: { error: "Pi chat plugin is disabled", pluginId: piChatPluginManifest.id },
      });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/agent/status") {
      sendJson(response, { body: { pluginId: piChatPluginManifest.id, ...agent.status() } });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/agent/abort") {
      await agent.abort();
      sendJson(response, { body: { aborted: true, pluginId: piChatPluginManifest.id } });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/agent/prompt") {
      const payload = promptPayload;
      if (!payload) {
        sendJson(response, { status: 400, body: { error: "Expected prompt payload" } });
        return;
      }

      const abortController = promptAbortController;
      if (!abortController || abortController.signal.aborted || response.destroyed) {
        return;
      }

      const agentRequest: Parameters<PiChatAgentService["run"]>[0] = {
        prompt: payload.prompt,
        vaultRoot: requestVaultRoot,
        selectedNotePath: payload.selectedNotePath,
        readonly: requestReadonly,
        tools: createPiChatAgentTools({
          vaultRoot: requestVaultRoot,
          selectedNotePath: payload.selectedNotePath,
          search: (vaultRoot, query) => searchAuthorizedIndex(
            state,
            index,
            vaultRoot,
            query,
            { forceReconcile: true },
          ),
        }),
        emit(chunk) {
          if (!response.headersSent) {
            response.writeHead(200, {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-store",
            });
          }
          response.write(chunk);
        },
        signal: abortController.signal,
      };

      const admission = await vaultOperations.run(async () => {
        if (abortController.signal.aborted || response.destroyed) {
          return { kind: "aborted" as const };
        }
        if (state.vaultRoot !== requestVaultRoot) {
          return { kind: "root-conflict" as const };
        }
        const enabled = await isDashboardPluginEnabled(
          requestVaultRoot,
          piChatPluginManifest,
          { createIfMissing: !requestReadonly },
        );
        if (!enabled) {
          return { kind: "disabled" as const };
        }
        const status = agent.status();
        if (status.running) {
          return { kind: "running" as const };
        }
        if (!status.available) {
          return { kind: "unavailable" as const, message: status.message };
        }
        return { kind: "run" as const, promise: agent.run(agentRequest) };
      });

      if (admission.kind === "aborted") {
        return;
      }
      if (admission.kind === "root-conflict") {
        sendJson(response, {
          status: 409,
          body: {
            error: "Active directory changed. Reload before prompting Pi.",
            code: "vault_root_conflict",
          },
        });
        return;
      }
      if (admission.kind === "disabled") {
        sendJson(response, {
          status: 403,
          body: { error: "Pi chat plugin is disabled", pluginId: piChatPluginManifest.id },
        });
        return;
      }
      if (admission.kind === "running") {
        sendJson(response, {
          status: 409,
          body: { error: "Pi chat is already responding", pluginId: piChatPluginManifest.id },
        });
        return;
      }
      if (admission.kind === "unavailable") {
        sendJson(response, {
          status: 503,
          body: { error: admission.message, pluginId: piChatPluginManifest.id },
        });
        return;
      }

      try {
        await admission.promise;
        if (!response.headersSent) {
          response.writeHead(200, {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
          });
        }
        response.end();
      } catch (error) {
        if (response.destroyed) {
          return;
        }
        if (!response.headersSent) {
          const message = error instanceof Error ? error.message : "Pi chat failed";
          sendJson(response, { status: 500, body: { error: message } });
          return;
        }

        response.write("\n[Pi chat stopped]");
        response.end();
      } finally {
        response.off("close", abortPromptOnResponseClose);
      }
      return;
    }

    sendJson(response, { status: 404, body: { error: "Not found" } });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/notes/read") {
    const notePath = url.searchParams.get("path");
    const expectedVaultRoot = url.searchParams.get("expectedVaultRoot");

    if (!notePath) {
      sendJson(response, { status: 400, body: { error: "Missing note path" } });
      return;
    }

    const requestVaultRoot = state.vaultRoot;
    if (expectedVaultRoot && expectedVaultRoot !== requestVaultRoot) {
      sendJson(response, {
        status: 409,
        body: {
          error: "Active vault changed",
          code: "vault_root_conflict",
        },
      });
      return;
    }

    try {
      sendJson(response, { body: await readMarkdownNote(requestVaultRoot, notePath) });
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

    const payload = JSON.parse(await readBody(request)) as {
      path?: string;
      content?: string;
      expectedVersion?: string;
      expectedVaultRoot?: string;
    };

    if (
      !payload.path ||
      typeof payload.content !== "string" ||
      typeof payload.expectedVersion !== "string" ||
      typeof payload.expectedVaultRoot !== "string"
    ) {
      sendJson(response, {
        status: 400,
        body: { error: "Expected path, content, expectedVersion, and expectedVaultRoot" },
      });
      return;
    }

    const requestVaultRoot = payload.expectedVaultRoot;

    try {
      const note = await vaultOperations.run(async () => {
        if (state.vaultRoot !== requestVaultRoot) {
          throw new VaultRootConflictError();
        }
        const writtenNote = await writeMarkdownNote(
          requestVaultRoot,
          payload.path!,
          payload.content!,
          payload.expectedVersion!,
        );
        try {
          await index.refreshEntry(requestVaultRoot, writtenNote.path);
        } catch {
          if (state.vaultRoot === requestVaultRoot) {
            state.indexNeedsReconciliation = true;
          }
        }
        return writtenNote;
      });
      sendJson(response, { body: note });
    } catch (error) {
      if (error instanceof VaultRootConflictError) {
        sendJson(response, {
          status: 409,
          body: { error: error.message, code: error.code },
        });
        return;
      }
      if (error instanceof MarkdownNoteVersionConflictError) {
        sendJson(response, {
          status: 409,
          body: {
            error: error.message,
            code: error.code,
            expectedVersion: error.expectedVersion,
            currentVersion: error.currentVersion,
          },
        });
        return;
      }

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

    const payload = JSON.parse(await readBody(request)) as {
      path?: string;
      title?: string;
      expectedVersion?: string;
      expectedVaultRoot?: string;
    };

    if (
      !payload.path ||
      typeof payload.title !== "string" ||
      typeof payload.expectedVersion !== "string" ||
      typeof payload.expectedVaultRoot !== "string"
    ) {
      sendJson(response, {
        status: 400,
        body: { error: "Expected path, title, expectedVersion, and expectedVaultRoot" },
      });
      return;
    }

    const requestVaultRoot = payload.expectedVaultRoot;

    try {
      const note = await vaultOperations.run(async () => {
        if (state.vaultRoot !== requestVaultRoot) {
          throw new VaultRootConflictError();
        }
        const renamedNote = await renameMarkdownNote(
          requestVaultRoot,
          payload.path!,
          payload.title!,
          payload.expectedVersion!,
        );
        try {
          const isCaseOnlyRename = payload.path !== renamedNote.path &&
            payload.path!.toLowerCase() === renamedNote.path.toLowerCase();
          if (isCaseOnlyRename) {
            await index.reconcile(requestVaultRoot);
            if (state.vaultRoot === requestVaultRoot) {
              state.indexNeedsReconciliation = false;
            }
          } else {
            await index.refreshEntry(requestVaultRoot, payload.path!);
            await index.refreshEntry(requestVaultRoot, renamedNote.path);
          }
        } catch {
          if (state.vaultRoot === requestVaultRoot) {
            state.indexNeedsReconciliation = true;
          }
        }
        return renamedNote;
      });
      sendJson(response, { body: note });
    } catch (error) {
      if (error instanceof VaultRootConflictError) {
        sendJson(response, {
          status: 409,
          body: { error: error.message, code: error.code },
        });
        return;
      }
      if (error instanceof MarkdownNoteVersionConflictError) {
        sendJson(response, {
          status: 409,
          body: {
            error: error.message,
            code: error.code,
            expectedVersion: error.expectedVersion,
            currentVersion: error.currentVersion,
          },
        });
        return;
      }

      const message = error instanceof Error ? error.message : "Failed to rename note";
      sendJson(response, { status: 400, body: { error: message } });
    }
    return;
  }

  sendJson(response, { status: 404, body: { error: "Not found" } });
}

export function createDashboardServer(config: ServerConfig, options: DashboardServerOptions = {}) {
  const state: DashboardServerState = {
    ...config,
    indexReconciliation: null,
    indexNeedsReconciliation: !config.readonly,
  };
  const agent = options.agent ?? (
    process.env.DASHBOARD_FAKE_PI_AGENT === "true"
      ? createFakePiChatAgentService()
      : process.env.DASHBOARD_PI_AGENT === "true"
        ? createPiSdkChatAgentService()
      : createUnavailablePiChatAgentService()
  );
  const index = new SerializedDashboardIndexController(options.index ?? defaultIndexController);
  const vaultOperations = new SerializedVaultOperations();
  const indexWatcher = options.watchFiles && !state.readonly
    ? new DashboardIndexWatcher(state.vaultRoot, index, () => {
        state.indexNeedsReconciliation = true;
      })
    : null;
  indexWatcher?.start();
  if (!state.readonly && (options.reconcileOnStart ?? true)) {
    void reconcileActiveIndex(state, index, state.vaultRoot);
  }

  const server = createServer((request, response) => {
    routeRequest(request, response, state, index, agent, indexWatcher, vaultOperations).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "Unknown server error";
      sendJson(response, { status: 500, body: { error: message } });
    });
  });

  server.on("close", () => {
    indexWatcher?.stop();
  });

  return server;
}
