import { mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import {
  ensureDashboardAppState,
  getDashboardIndexedFiles,
  reconcileDashboardIndex,
  setDashboardPluginEnabled,
} from "@dashboard/vault-core";
import { createHash } from "node:crypto";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFakePiChatAgentService, type PiChatAgentService } from "../../../plugins/core/pi-chat/server/agent.js";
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
    agent?: DashboardServerTestOptions["agent"];
    initializeAppState?: boolean;
    index?: DashboardServerTestOptions["index"];
    piChatEnabled?: boolean;
    reconcileOnStart?: boolean;
    watchFiles?: boolean;
  } = { initializeAppState: true },
): Promise<T> {
  if (options.initializeAppState ?? true) {
    await ensureDashboardAppState(vaultRoot);
  }

  if (options.piChatEnabled) {
    await setDashboardPluginEnabled(vaultRoot, "core.pi-chat", true);
  }

  const server = createDashboardServer(
    {
      host: "127.0.0.1",
      port: 0,
      readonly,
      vaultRoot,
    },
    {
      agent: options.agent,
      index: options.index,
      reconcileOnStart: options.reconcileOnStart ?? false,
      watchFiles: options.watchFiles,
    },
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

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return { promise, reject, resolve };
}

function sidebarLayoutPayload(
  expectedVaultRoot: string,
  layout: {
    leftWidth: number;
    rightWidth: number;
    leftCollapsed: boolean;
    rightCollapsed: boolean;
  },
) {
  return { expectedVaultRoot, layout };
}

async function readNoteVersion(baseUrl: string, notePath: string): Promise<string> {
  const response = await fetch(
    `${baseUrl}/api/notes/read?path=${encodeURIComponent(notePath)}`,
  );
  const note = (await response.json()) as { version: string };
  return note.version;
}

function searchUrl(baseUrl: string, query: string, expectedVaultRoot = vaultRoot): string {
  const parameters = new URLSearchParams({ query, expectedVaultRoot });
  return `${baseUrl}/api/search?${parameters}`;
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

  it("DASH-011 R1-S1 returns the statically registered Pi chat Core Plugin", async () => {
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/plugins`);

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject([
        {
          id: "core.pi-chat",
          name: "Pi Chat",
          kind: "core",
          enabled: false,
          defaultEnabled: false,
          capabilities: expect.arrayContaining(["agent.chat"]),
          contributes: {
            rightSidebarPanels: ["pi-chat"],
            serverRoutes: expect.arrayContaining(["/api/agent/prompt"]),
          },
        },
      ]);
    });
  });

  it("DASH-011 R1-S2 updates Pi chat enablement in Dashboard config when writable", async () => {
    await withServer(false, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/plugins/core.pi-chat/enabled`, {
        method: "PUT",
        body: JSON.stringify({ enabled: true, expectedVaultRoot: vaultRoot }),
      });

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        id: "core.pi-chat",
        enabled: true,
      });
      await expect(readFile(path.join(vaultRoot, ".dashboard", "config.json"), "utf8")).resolves
        .toContain('"core.pi-chat"');

      const pluginsResponse = await fetch(`${baseUrl}/api/plugins`);
      await expect(pluginsResponse.json()).resolves.toMatchObject([
        { id: "core.pi-chat", enabled: true },
      ]);
    });
  });

  it("DASH-011 R1-S4 persists disabled state before aborting an active Pi run", async () => {
    let abortCalls = 0;
    let disabledBeforeAbort = false;
    const activeAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: abortCalls === 0,
          message: "Disable test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.searchIndex"],
          },
        };
      },
      async run(): Promise<void> {},
      async abort(): Promise<void> {
        abortCalls += 1;
        disabledBeforeAbort = JSON.parse(
          await readFile(path.join(vaultRoot, ".dashboard", "config.json"), "utf8"),
        ).plugins?.["core.pi-chat"]?.enabled === false;
      },
    };

    await withServer(
      false,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/plugins/core.pi-chat/enabled`, {
          method: "PUT",
          body: JSON.stringify({ enabled: false, expectedVaultRoot: vaultRoot }),
        });

        expect(response.status).toBe(200);
        expect(abortCalls).toBe(1);
        expect(disabledBeforeAbort).toBe(true);
        await expect(response.json()).resolves.toMatchObject({ enabled: false });
        const pluginsResponse = await fetch(`${baseUrl}/api/plugins`);
        await expect(pluginsResponse.json()).resolves.toMatchObject([
          { id: "core.pi-chat", enabled: false },
        ]);
      },
      { agent: activeAgent, piChatEnabled: true },
    );
  });

  it("DASH-011 R1-S4 rejects a prompt queued behind plugin disablement", async () => {
    const abortStarted = deferred();
    const releaseAbort = deferred();
    let runCalls = 0;
    const disablingAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: false,
          message: "Disable admission test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.searchIndex"],
          },
        };
      },
      async run(): Promise<void> {
        runCalls += 1;
      },
      async abort(): Promise<void> {
        abortStarted.resolve();
        await releaseAbort.promise;
      },
    };

    await withServer(
      false,
      async (baseUrl) => {
        const disableRequest = fetch(`${baseUrl}/api/plugins/core.pi-chat/enabled`, {
          method: "PUT",
          body: JSON.stringify({ enabled: false, expectedVaultRoot: vaultRoot }),
        });
        await abortStarted.promise;

        const promptRequest = fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Must not run", expectedVaultRoot: vaultRoot }),
        });
        releaseAbort.resolve();

        expect((await disableRequest).status).toBe(200);
        const promptResponse = await promptRequest;
        expect(promptResponse.status).toBe(403);
        expect(runCalls).toBe(0);
      },
      { agent: disablingAgent, piChatEnabled: true },
    );
  });

  it("DASH-011 R1-S4 lets disablement abort a prompt reserved first", async () => {
    const runStarted = deferred();
    const releaseRun = deferred();
    let running = false;
    let abortCalls = 0;
    const reservedAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running,
          message: "Reserved prompt test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.searchIndex"],
          },
        };
      },
      async run(): Promise<void> {
        running = true;
        runStarted.resolve();
        await releaseRun.promise;
        running = false;
      },
      async abort(): Promise<void> {
        abortCalls += 1;
        releaseRun.resolve();
      },
    };

    await withServer(
      false,
      async (baseUrl) => {
        const promptRequest = fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Reserve first", expectedVaultRoot: vaultRoot }),
        });
        await runStarted.promise;

        const disableResponse = await fetch(`${baseUrl}/api/plugins/core.pi-chat/enabled`, {
          method: "PUT",
          body: JSON.stringify({ enabled: false, expectedVaultRoot: vaultRoot }),
        });

        expect(disableResponse.status).toBe(200);
        expect(abortCalls).toBe(1);
        expect((await promptRequest).status).toBe(200);
      },
      { agent: reservedAgent, piChatEnabled: true },
    );
  });

  it("DASH-011 R1-S2 rejects Pi chat enablement updates in read-only mode", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/plugins/core.pi-chat/enabled`, {
          method: "PUT",
          body: JSON.stringify({ enabled: true, expectedVaultRoot: vaultRoot }),
        });

        expect(response.status).toBe(403);
        await expect(response.json()).resolves.toEqual({
          error: "Read-only mode is enabled",
        });
        await expect(stat(path.join(vaultRoot, ".dashboard", "config.json"))).rejects.toThrow();
      },
      { initializeAppState: false },
    );
  });

  it("DASH-011 R1-S2 reads plugin defaults without creating config in read-only mode", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/plugins`);

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toMatchObject([
          { id: "core.pi-chat", enabled: false },
        ]);
        await expect(stat(path.join(vaultRoot, ".dashboard"))).rejects.toThrow();
      },
      { initializeAppState: false },
    );
  });

  it("DASH-011 R5-S3 rejects a stale plugin toggle after the active root changes", async () => {
    await withServer(false, async (baseUrl) => {
      const switchResponse = await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        body: JSON.stringify({ path: otherVaultRoot }),
      });
      expect(switchResponse.status).toBe(200);

      const response = await fetch(`${baseUrl}/api/plugins/core.pi-chat/enabled`, {
        method: "PUT",
        body: JSON.stringify({ enabled: true, expectedVaultRoot: vaultRoot }),
      });

      expect(response.status).toBe(409);
      await expect(response.json()).resolves.toMatchObject({ code: "vault_root_conflict" });
      const pluginsResponse = await fetch(`${baseUrl}/api/plugins`);
      await expect(pluginsResponse.json()).resolves.toMatchObject([
        { id: "core.pi-chat", enabled: false },
      ]);
    });
  });

  it("DASH-012 R3-S1 saves and reloads sidebar layout config for the active root when writable", async () => {
    await withServer(false, async (baseUrl) => {
      const updateResponse = await fetch(`${baseUrl}/api/layout/sidebars`, {
        method: "PUT",
        body: JSON.stringify(sidebarLayoutPayload(vaultRoot, {
          leftWidth: 336,
          rightWidth: 384,
          leftCollapsed: true,
          rightCollapsed: false,
        })),
      });

      expect(updateResponse.status).toBe(200);
      await expect(updateResponse.json()).resolves.toEqual({
        leftWidth: 336,
        rightWidth: 384,
        leftCollapsed: true,
        rightCollapsed: false,
      });

      const getResponse = await fetch(`${baseUrl}/api/layout/sidebars`);
      await expect(getResponse.json()).resolves.toEqual({
        leftWidth: 336,
        rightWidth: 384,
        leftCollapsed: true,
        rightCollapsed: false,
      });
      await expect(readFile(path.join(vaultRoot, ".dashboard", "config.json"), "utf8")).resolves
        .toContain('"leftWidth": 336');
    });
  });

  it("DASH-012 R3-S1 rejects sidebar layout updates in read-only mode", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/layout/sidebars`, {
          method: "PUT",
          body: JSON.stringify(sidebarLayoutPayload(vaultRoot, {
            leftWidth: 336,
            rightWidth: 384,
            leftCollapsed: true,
            rightCollapsed: false,
          })),
        });

        expect(response.status).toBe(403);
        await expect(response.json()).resolves.toEqual({
          error: "Read-only mode is enabled",
        });
        await expect(stat(path.join(vaultRoot, ".dashboard", "config.json"))).rejects.toThrow();
      },
      { initializeAppState: false },
    );
  });

  it("DASH-012 R3-S1 reads sidebar layout defaults without creating config in read-only mode", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/layout/sidebars`);

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toEqual({
          leftWidth: 320,
          rightWidth: 320,
          leftCollapsed: false,
          rightCollapsed: false,
        });
        await expect(stat(path.join(vaultRoot, ".dashboard"))).rejects.toThrow();
      },
      { initializeAppState: false },
    );
  });

  it("DASH-012 R3-S2 keeps sidebar layout config scoped to the active root", async () => {
    await withServer(false, async (baseUrl) => {
      await fetch(`${baseUrl}/api/layout/sidebars`, {
        method: "PUT",
        body: JSON.stringify(sidebarLayoutPayload(vaultRoot, {
          leftWidth: 336,
          rightWidth: 384,
          leftCollapsed: true,
          rightCollapsed: false,
        })),
      });

      await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        body: JSON.stringify({ path: otherVaultRoot }),
      });

      const switchedRootResponse = await fetch(`${baseUrl}/api/layout/sidebars`);
      await expect(switchedRootResponse.json()).resolves.toEqual({
        leftWidth: 320,
        rightWidth: 320,
        leftCollapsed: false,
        rightCollapsed: false,
      });
    });
  });

  it("DASH-012 R3-S2 rejects a stale sidebar layout write after the active root changes", async () => {
    await withServer(false, async (baseUrl) => {
      const switchResponse = await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        body: JSON.stringify({ path: otherVaultRoot }),
      });
      expect(switchResponse.status).toBe(200);

      const response = await fetch(`${baseUrl}/api/layout/sidebars`, {
        method: "PUT",
        body: JSON.stringify(sidebarLayoutPayload(vaultRoot, {
          leftWidth: 336,
          rightWidth: 384,
          leftCollapsed: true,
          rightCollapsed: false,
        })),
      });

      expect(response.status).toBe(409);
      await expect(response.json()).resolves.toEqual({
        error: "Active vault changed",
        code: "vault_root_conflict",
      });
      await expect(readFile(path.join(otherVaultRoot, ".dashboard", "config.json"), "utf8"))
        .resolves.not.toContain('"leftWidth": 336');
    });
  });

  it("DASH-012 R3-S3 returns sanitized sidebar layout values for invalid config", async () => {
    await ensureDashboardAppState(vaultRoot);
    await writeFile(
      path.join(vaultRoot, ".dashboard", "config.json"),
      JSON.stringify({
        version: 1,
        layout: {
          sidebars: {
            leftWidth: 20,
            rightWidth: "wide",
            leftCollapsed: "yes",
            rightCollapsed: true,
          },
        },
      }),
      "utf8",
    );

    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/layout/sidebars`);

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toEqual({
          leftWidth: 260,
          rightWidth: 320,
          leftCollapsed: false,
          rightCollapsed: true,
        });
      },
      { initializeAppState: false },
    );
  });

  it("DASH-012 R3-S3 normalizes a legacy sidebar width without rewriting read-only config", async () => {
    await ensureDashboardAppState(vaultRoot);
    await writeFile(
      path.join(vaultRoot, ".dashboard", "config.json"),
      JSON.stringify({
        version: 1,
        layout: {
          sidebars: {
            leftWidth: 259,
            rightWidth: 300,
            leftCollapsed: false,
            rightCollapsed: false,
          },
        },
      }),
      "utf8",
    );

    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/layout/sidebars`);

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toEqual({
          leftWidth: 260,
          rightWidth: 300,
          leftCollapsed: false,
          rightCollapsed: false,
        });
        await expect(readFile(path.join(vaultRoot, ".dashboard", "config.json"), "utf8")).resolves
          .toContain('"leftWidth":259');
      },
      { initializeAppState: false },
    );
  });

  it("DASH-011 R1-S3 returns a clear disabled response for Pi agent routes", async () => {
    await withServer(true, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/agent/prompt`, {
        method: "POST",
        body: JSON.stringify({
          prompt: "Summarize the selected note",
          expectedVaultRoot: vaultRoot,
        }),
      });

      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toMatchObject({
        error: "Pi chat plugin is disabled",
        pluginId: "core.pi-chat",
      });
    });
  });

  it("DASH-011 R1-S3 does not expose an undeclared agent events route", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/agent/events`);

        expect(response.status).toBe(404);
      },
      { piChatEnabled: true },
    );
  });

  it("DASH-011 R5-S2 returns recoverable unavailable state when Pi is not configured", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const statusResponse = await fetch(`${baseUrl}/api/agent/status`);
        expect(statusResponse.status).toBe(200);
        await expect(statusResponse.json()).resolves.toMatchObject({
          pluginId: "core.pi-chat",
          available: false,
          running: false,
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
          },
        });

        const promptResponse = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Hello", expectedVaultRoot: vaultRoot }),
        });
        expect(promptResponse.status).toBe(503);
      },
      { piChatEnabled: true },
    );
  });

  it("DASH-011 R5-S3 requires opened-root authority before starting a Pi prompt", async () => {
    let runCalls = 0;
    const guardedAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: false,
          message: "Guard test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.selectedNoteContext"],
          },
        };
      },
      async run(): Promise<void> {
        runCalls += 1;
      },
      async abort(): Promise<void> {},
    };

    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Missing authority", selectedNotePath: "Daily.md" }),
        });

        expect(response.status).toBe(400);
        await expect(response.json()).resolves.toEqual({ error: "Expected vault root" });
        expect(runCalls).toBe(0);
      },
      { agent: guardedAgent, piChatEnabled: true },
    );
  });

  it("DASH-011 R5-S5 exposes an opt-in Pi SDK agent status without prompting a provider", async () => {
    const previousPiAgent = process.env.DASHBOARD_PI_AGENT;
    process.env.DASHBOARD_PI_AGENT = "true";

    try {
      await withServer(
        true,
        async (baseUrl) => {
          const response = await fetch(`${baseUrl}/api/agent/status`);

          expect(response.status).toBe(200);
          await expect(response.json()).resolves.toMatchObject({
            available: true,
            message: "Pi SDK chat agent is enabled.",
            toolPolicy: {
              rawFilesystemToolsEnabled: false,
              shellToolsEnabled: false,
              writeToolsEnabled: false,
            },
          });
        },
        { piChatEnabled: true },
      );
    } finally {
      if (previousPiAgent === undefined) {
        delete process.env.DASHBOARD_PI_AGENT;
      } else {
        process.env.DASHBOARD_PI_AGENT = previousPiAgent;
      }
    }
  });

  it("DASH-011 R3-S1 streams a fake Pi response with selected-note context", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({
            prompt: "Summarize",
            selectedNotePath: "Daily.md",
            expectedVaultRoot: vaultRoot,
          }),
        });

        expect(response.status).toBe(200);
        await expect(response.text()).resolves.toContain("Pi test response about Daily: Summarize");
      },
      { agent: createFakePiChatAgentService(), piChatEnabled: true },
    );
  });

  it("DASH-011 R3-S3 rejects a prompt while the agent is already running", async () => {
    const busyAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: true,
          message: "Busy",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.selectedNoteContext"],
          },
        };
      },
      async run(): Promise<void> {},
      async abort(): Promise<void> {},
    };

    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Second prompt", expectedVaultRoot: vaultRoot }),
        });

        expect(response.status).toBe(409);
        await expect(response.json()).resolves.toMatchObject({
          error: "Pi chat is already responding",
        });
      },
      { agent: busyAgent, piChatEnabled: true },
    );
  });

  it("DASH-011 R3-S2 abort route stops the active agent run", async () => {
    let abortCalls = 0;
    const abortableAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: abortCalls === 0,
          message: "Abort test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.selectedNoteContext"],
          },
        };
      },
      async run(): Promise<void> {},
      async abort(): Promise<void> {
        abortCalls += 1;
      },
    };

    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/agent/abort`, { method: "POST" });

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toMatchObject({ aborted: true });
        expect(abortCalls).toBe(1);
      },
      { agent: abortableAgent, piChatEnabled: true },
    );
  });

  it("DASH-011 R5-S3 aborts an active agent before adopting a different vault root", async () => {
    let abortCalls = 0;
    const rootBoundAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: true,
          message: "Root-bound test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.selectedNoteContext"],
          },
        };
      },
      async run(): Promise<void> {},
      async abort(): Promise<void> {
        abortCalls += 1;
      },
    };

    await withServer(
      false,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/vault/root`, {
          method: "PUT",
          body: JSON.stringify({ path: otherVaultRoot }),
        });

        expect(response.status).toBe(200);
        expect(abortCalls).toBe(1);
        await expect(response.json()).resolves.toMatchObject({ vaultRoot: otherVaultRoot });
      },
      { agent: rootBoundAgent },
    );
  });

  it("DASH-011 R5-S3 aborts a prompt reserved before a root switch", async () => {
    const runStarted = deferred();
    const releaseRun = deferred();
    let running = false;
    let abortCalls = 0;
    const reservedAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running,
          message: "Root admission test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.selectedNoteContext"],
          },
        };
      },
      async run(): Promise<void> {
        running = true;
        runStarted.resolve();
        await releaseRun.promise;
        running = false;
      },
      async abort(): Promise<void> {
        abortCalls += 1;
        releaseRun.resolve();
      },
    };

    await withServer(
      false,
      async (baseUrl) => {
        const promptRequest = fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Reserve first", expectedVaultRoot: vaultRoot }),
        });
        await runStarted.promise;

        const switchResponse = await fetch(`${baseUrl}/api/vault/root`, {
          method: "PUT",
          body: JSON.stringify({ path: otherVaultRoot }),
        });

        expect(switchResponse.status).toBe(200);
        expect(abortCalls).toBe(1);
        expect((await promptRequest).status).toBe(200);
        await expect(switchResponse.json()).resolves.toMatchObject({ vaultRoot: otherVaultRoot });
      },
      { agent: reservedAgent, piChatEnabled: true },
    );
  });

  it("DASH-011 R5-S3 rejects an old-root prompt whose body completes after a root switch", async () => {
    let runCalls = 0;
    const delayedPromptAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: false,
          message: "Delayed prompt test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.selectedNoteContext"],
          },
        };
      },
      async run(): Promise<void> {
        runCalls += 1;
      },
      async abort(): Promise<void> {},
    };

    await withServer(
      false,
      async (baseUrl) => {
        const payload = JSON.stringify({
          prompt: "Delayed old-root prompt",
          expectedVaultRoot: vaultRoot,
        });
        const splitAt = payload.indexOf("expectedVaultRoot");
        const firstChunk = payload.slice(0, splitAt);
        const secondChunk = payload.slice(splitAt);
        const promptControl: { finish: () => void } = { finish: () => undefined };
        const promptResponse = new Promise<{ status: number; body: string }>((resolve, reject) => {
          const request = http.request(
            `${baseUrl}/api/agent/prompt`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(payload),
              },
            },
            (response) => {
              let body = "";
              response.setEncoding("utf8");
              response.on("data", (chunk) => {
                body += chunk;
              });
              response.on("end", () => resolve({ status: response.statusCode ?? 0, body }));
            },
          );
          request.on("error", reject);
          request.write(firstChunk);
          promptControl.finish = () => {
            request.end(secondChunk);
          };
        });

        await sleep(50);
        const switchResponse = await fetch(`${baseUrl}/api/vault/root`, {
          method: "PUT",
          body: JSON.stringify({ path: otherVaultRoot }),
        });
        expect(switchResponse.status).toBe(200);
        promptControl.finish();

        const result = await promptResponse;
        expect(result.status).toBe(409);
        expect(JSON.parse(result.body)).toMatchObject({ code: "vault_root_conflict" });
        expect(runCalls).toBe(0);
      },
      { agent: delayedPromptAgent, piChatEnabled: true },
    );
  });

  it("DASH-011 R3-S2 aborts the active agent when the streaming client disconnects", async () => {
    let observeAbort: (() => void) | null = null;
    const abortObserved = new Promise<void>((resolve) => {
      observeAbort = resolve;
    });
    const disconnectAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: false,
          message: "Disconnect test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.selectedNoteContext"],
          },
        };
      },
      async run(request): Promise<void> {
        await request.emit("streaming");
        await new Promise<void>((resolve) => {
          const handleAbort = () => {
            observeAbort?.();
            resolve();
          };
          if (request.signal.aborted) {
            handleAbort();
          } else {
            request.signal.addEventListener("abort", handleAbort, { once: true });
          }
        });
      },
      async abort(): Promise<void> {},
    };

    await withServer(
      true,
      async (baseUrl) => {
        const controller = new AbortController();
        const response = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Stream", expectedVaultRoot: vaultRoot }),
          signal: controller.signal,
        });
        const reader = response.body?.getReader();
        expect(reader).toBeDefined();
        await reader?.read();
        controller.abort();
        await abortObserved;
      },
      { agent: disconnectAgent, piChatEnabled: true },
    );
  });

  it("DASH-011 R4 uses Dashboard-mediated read and search tools", async () => {
    const searchedQueries: string[] = [];
    const toolAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: false,
          message: "Tool test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: [
              "dashboard.selectedNoteContext",
              "dashboard.readNote",
              "dashboard.searchIndex",
            ],
          },
        };
      },
      async run(request): Promise<void> {
        const selectedNote = await request.tools.readSelectedNote();
        const searchResults = await request.tools.search("Daily");
        await expect(request.tools.readNote(".dashboard/Internal.md")).rejects.toThrow(
          "Dashboard app state files are not Markdown notes",
        );
        request.emit(`${selectedNote?.path ?? "none"}:${searchResults[0]?.path ?? "none"}`);
      },
      async abort(): Promise<void> {},
    };

    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({
            prompt: "Use tools",
            selectedNotePath: "Daily.md",
            expectedVaultRoot: vaultRoot,
          }),
        });

        expect(response.status).toBe(200);
        await expect(response.text()).resolves.toBe("Daily.md:Daily.md");
        expect(searchedQueries).toEqual(["Daily"]);
      },
      {
        agent: toolAgent,
        index: {
          async reconcile(): Promise<void> {},
          async refreshEntry(): Promise<void> {},
          async search(_vaultRoot, query): Promise<[{ path: string; title: string; snippet: null; mtimeIso: string }]> {
            searchedQueries.push(query);
            return [{ path: "Daily.md", title: "Daily", snippet: null, mtimeIso: new Date(0).toISOString() }];
          },
        },
        piChatEnabled: true,
      },
    );
  });

  it("DASH-011 R5-S3 rejects stale-root prompts and binds later context to the active root", async () => {
    const seenVaultRoots: string[] = [];
    const seenContents: string[] = [];
    const rootAwareAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: false,
          message: "Root test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.selectedNoteContext"],
          },
        };
      },
      async run(request): Promise<void> {
        seenVaultRoots.push(request.vaultRoot);
        const selectedNote = await request.tools.readSelectedNote();
        seenContents.push(selectedNote?.content ?? "none");
        request.emit(selectedNote?.content ?? "none");
      },
      async abort(): Promise<void> {},
    };

    await setDashboardPluginEnabled(otherVaultRoot, "core.pi-chat", true);
    await writeFile(path.join(vaultRoot, "Same.md"), "# Root A private context\n", "utf8");
    await writeFile(path.join(otherVaultRoot, "Same.md"), "# Root B active context\n", "utf8");

    await withServer(
      true,
      async (baseUrl) => {
        await fetch(`${baseUrl}/api/vault/root`, {
          method: "PUT",
          body: JSON.stringify({ path: otherVaultRoot }),
        });

        const staleResponse = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({
            prompt: "Use stale root",
            selectedNotePath: "Same.md",
            expectedVaultRoot: vaultRoot,
          }),
        });

        expect(staleResponse.status).toBe(409);
        const staleBody = await staleResponse.text();
        expect(staleBody).not.toContain("Root A private context");
        expect(staleBody).not.toContain("Root B active context");
        expect(JSON.parse(staleBody)).toMatchObject({ code: "vault_root_conflict" });
        expect(seenVaultRoots).toEqual([]);
        expect(seenContents).toEqual([]);

        const activeResponse = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({
            prompt: "Use active root",
            selectedNotePath: "Same.md",
            expectedVaultRoot: otherVaultRoot,
          }),
        });

        expect(activeResponse.status).toBe(200);
        await expect(activeResponse.text()).resolves.toBe("# Root B active context\n");
        expect(seenVaultRoots).toEqual([path.resolve(otherVaultRoot)]);
        expect(seenContents).toEqual(["# Root B active context\n"]);
      },
      { agent: rootAwareAgent, piChatEnabled: true },
    );
  });

  it("DASH-009 R2-S1 returns indexed search results from the active root in read-only mode", async () => {
    await writeFile(path.join(vaultRoot, "Projects", "Searchable.md"), "# Searchable\n\nalpenglow body\n", "utf8");
    await reconcileDashboardIndex(vaultRoot);
    await withServer(true, async (baseUrl) => {
      const response = await fetch(searchUrl(baseUrl, "alpenglow"));

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject([
        { path: "Projects/Searchable.md", title: "Searchable" },
      ]);
      await expect(readFile(path.join(vaultRoot, "Projects", "Searchable.md"), "utf8")).resolves
        .toBe("# Searchable\n\nalpenglow body\n");
    });
  });

  it("DASH-009 R4-S1 keeps read-only search current without creating app state", async () => {
    await withServer(
      true,
      async (baseUrl) => {
        const response = await fetch(searchUrl(baseUrl, "Daily"));

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toMatchObject([
          { path: "Daily.md", title: "Daily" },
        ]);
        await expect(stat(path.join(vaultRoot, ".dashboard"))).rejects.toThrow();
        await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8")).resolves.toBe(
          "# Daily\n\n- [ ] Review\n",
        );
      },
      { initializeAppState: false },
    );
  });

  it("DASH-011 R4-S2 reconciles the active index before Pi search context", async () => {
    const operations: string[] = [];
    const searchAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: false,
          message: "Search context test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.searchIndex"],
          },
        };
      },
      async run(request): Promise<void> {
        const results = await request.tools.search("fresh-context");
        await request.emit(results[0]?.path ?? "missing");
      },
      async abort(): Promise<void> {},
    };

    await withServer(
      false,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Find context", expectedVaultRoot: vaultRoot }),
        });

        expect(response.status).toBe(200);
        await expect(response.text()).resolves.toBe("Fresh.md");
        const secondResponse = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Find context again", expectedVaultRoot: vaultRoot }),
        });
        expect(secondResponse.status).toBe(200);
        await expect(secondResponse.text()).resolves.toBe("Fresh.md");
        expect(operations).toEqual([
          "reconcile",
          "search:fresh-context",
          "reconcile",
          "search:fresh-context",
        ]);
      },
      {
        agent: searchAgent,
        piChatEnabled: true,
        reconcileOnStart: false,
        index: {
          async reconcile(): Promise<void> {
            operations.push("reconcile");
          },
          async refreshEntry(): Promise<void> {},
          async search(_root, query) {
            operations.push(`search:${query}`);
            return [{
              path: "Fresh.md",
              title: "Fresh",
              snippet: "fresh-context",
              mtimeIso: new Date(0).toISOString(),
            }];
          },
        },
      },
    );
  });

  it("DASH-011 R5-S2 returns a non-success response when Pi context setup fails", async () => {
    let searchCalls = 0;
    const searchAgent: PiChatAgentService = {
      status() {
        return {
          available: true,
          running: false,
          message: "Context failure test",
          toolPolicy: {
            rawFilesystemToolsEnabled: false,
            shellToolsEnabled: false,
            writeToolsEnabled: false,
            dashboardTools: ["dashboard.searchIndex"],
          },
        };
      },
      async run(request): Promise<void> {
        await request.tools.search("unavailable-context");
      },
      async abort(): Promise<void> {},
    };

    await withServer(
      false,
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/agent/prompt`, {
          method: "POST",
          body: JSON.stringify({ prompt: "Find context", expectedVaultRoot: vaultRoot }),
        });

        expect(response.status).toBe(500);
        expect(response.headers.get("content-type")).toContain("application/json");
        await expect(response.json()).resolves.toEqual({ error: "Index reconciliation failed" });
        expect(searchCalls).toBe(0);
      },
      {
        agent: searchAgent,
        piChatEnabled: true,
        reconcileOnStart: false,
        index: {
          async reconcile(): Promise<void> {
            throw new Error("Injected reconciliation failure");
          },
          async refreshEntry(): Promise<void> {},
          async search(): Promise<[]> {
            searchCalls += 1;
            return [];
          },
        },
      },
    );
  });

  it("DASH-008 R1-S1 reconciles the writable index before the first search", async () => {
    await writeFile(
      path.join(vaultRoot, "Projects", "Startup.md"),
      "# Startup\n\nfresh-on-launch body\n",
      "utf8",
    );

    await withServer(
      false,
      async (baseUrl) => {
        const response = await fetch(searchUrl(baseUrl, "fresh-on-launch"));

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toMatchObject([
          { path: "Projects/Startup.md", title: "Startup" },
        ]);
      },
      { initializeAppState: false, reconcileOnStart: true },
    );
  });

  it("DASH-008 R3-S1 serializes startup reconciliation, API refresh, and immediate search", async () => {
    const operations: string[] = [];
    let releaseReconcile: (() => void) | null = null;
    const reconcileReleased = new Promise<void>((resolve) => {
      releaseReconcile = resolve;
    });
    let reconcileStarted: (() => void) | null = null;
    const started = new Promise<void>((resolve) => {
      reconcileStarted = resolve;
    });

    await withServer(
      false,
      async (baseUrl) => {
        await started;
        const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
        const writeRequest = fetch(`${baseUrl}/api/notes/write`, {
          method: "PUT",
          body: JSON.stringify({
            path: "Daily.md",
            content: "# Updated during startup\n",
            expectedVersion,
            expectedVaultRoot: vaultRoot,
          }),
        });
        await waitFor(async () => {
          await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8"))
            .resolves.toBe("# Updated during startup\n");
        });
        const searchRequest = fetch(searchUrl(baseUrl, "Updated"));

        releaseReconcile?.();
        expect((await writeRequest).status).toBe(200);
        expect((await searchRequest).status).toBe(200);
        expect(operations).toEqual(["reconcile", "refresh:Daily.md", "search:Updated"]);
      },
      {
        reconcileOnStart: true,
        index: {
          async reconcile(): Promise<void> {
            operations.push("reconcile");
            reconcileStarted?.();
            await reconcileReleased;
          },
          async refreshEntry(_root, notePath): Promise<void> {
            operations.push(`refresh:${notePath}`);
          },
          async search(_root, query): Promise<[]> {
            operations.push(`search:${query}`);
            return [];
          },
        },
      },
    );
  });

  it("DASH-009 R4-S3 never redirects an in-flight search into a newly active root", async () => {
    const searchedRoots: string[] = [];
    let releaseStartup: (() => void) | null = null;
    const startupReleased = new Promise<void>((resolve) => {
      releaseStartup = resolve;
    });
    let startupStarted: (() => void) | null = null;
    const started = new Promise<void>((resolve) => {
      startupStarted = resolve;
    });
    let reconcileCalls = 0;

    await withServer(
      false,
      async (baseUrl) => {
        await started;
        const searchRequest = fetch(searchUrl(baseUrl, "private", vaultRoot));
        const switchRequest = fetch(`${baseUrl}/api/vault/root`, {
          method: "PUT",
          body: JSON.stringify({ path: otherVaultRoot }),
        });
        releaseStartup?.();

        const searchResponse = await searchRequest;
        expect(searchResponse.status).toBe(200);
        expect(searchedRoots).toEqual([vaultRoot]);
        expect((await switchRequest).status).toBe(200);
      },
      {
        reconcileOnStart: true,
        index: {
          async reconcile(): Promise<void> {
            reconcileCalls += 1;
            if (reconcileCalls === 1) {
              startupStarted?.();
              await startupReleased;
            }
          },
          async refreshEntry(): Promise<void> {},
          async search(root): Promise<[]> {
            searchedRoots.push(root);
            return [];
          },
        },
      },
    );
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
        const response = await fetch(searchUrl(baseUrl, "Daily"));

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
      const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
      const content = "# Changed\n";
      const response = await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        body: JSON.stringify({
          path: "Daily.md",
          content,
          expectedVersion,
          expectedVaultRoot: vaultRoot,
        }),
      });

      expect(response.status).toBe(200);
      await expect(response.clone().json()).resolves.toMatchObject({
        content,
        version: createHash("sha256").update(content).digest("hex"),
      });

      const readResponse = await fetch(`${baseUrl}/api/notes/read?path=Daily.md`);
      await expect(readResponse.json()).resolves.toMatchObject({ content: "# Changed\n" });
    });
  });

  it("DASH-005 R2-S2 requires the opened source version for writes", async () => {
    await withServer(false, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        body: JSON.stringify({
          path: "Daily.md",
          content: "# Changed\n",
          expectedVaultRoot: vaultRoot,
        }),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({
        error: "Expected path, content, expectedVersion, and expectedVaultRoot",
      });
      await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8")).resolves.toBe(
        "# Daily\n\n- [ ] Review\n",
      );
    });
  });

  it("DASH-005 R3-S5 rejects stale note writes without refreshing the index", async () => {
    let refreshCount = 0;

    await withServer(
      false,
      async (baseUrl) => {
        const readResponse = await fetch(`${baseUrl}/api/notes/read?path=Daily.md`);
        const openedNote = (await readResponse.json()) as { version: string };
        const externalContent = "# External edit\n";
        await writeFile(path.join(vaultRoot, "Daily.md"), externalContent, "utf8");

        const response = await fetch(`${baseUrl}/api/notes/write`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            path: "Daily.md",
            content: "# Local draft\n",
            expectedVersion: openedNote.version,
            expectedVaultRoot: vaultRoot,
          }),
        });

        expect(response.status).toBe(409);
        await expect(response.json()).resolves.toEqual({
          error: "Note changed on disk",
          code: "note_version_conflict",
          expectedVersion: openedNote.version,
          currentVersion: createHash("sha256").update(externalContent).digest("hex"),
        });
        await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8")).resolves.toBe(
          externalContent,
        );
        expect(refreshCount).toBe(0);
      },
      {
        index: {
          async reconcile(): Promise<void> {},
          async refreshEntry(): Promise<void> {
            refreshCount += 1;
          },
          async search(): Promise<[]> {
            return [];
          },
        },
      },
    );
  });

  it("DASH-005 R3-S10 binds stale-client reads, writes, and renames to the opened vault root", async () => {
    const sharedSource = "# Shared source\n";
    await Promise.all([
      writeFile(path.join(vaultRoot, "Same.md"), sharedSource, "utf8"),
      writeFile(path.join(otherVaultRoot, "Same.md"), sharedSource, "utf8"),
    ]);

    await withServer(false, async (baseUrl) => {
      const openedVersion = await readNoteVersion(baseUrl, "Same.md");
      const switchResponse = await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: otherVaultRoot }),
      });
      expect(switchResponse.status).toBe(200);

      const readResponse = await fetch(
        `${baseUrl}/api/notes/read?path=Same.md&expectedVaultRoot=${encodeURIComponent(vaultRoot)}`,
      );
      expect(readResponse.status).toBe(409);
      await expect(readResponse.json()).resolves.toEqual({
        error: "Active vault changed",
        code: "vault_root_conflict",
      });

      const writeResponse = await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: "Same.md",
          content: "# Stale client draft\n",
          expectedVersion: openedVersion,
          expectedVaultRoot: vaultRoot,
        }),
      });
      expect(writeResponse.status).toBe(409);
      await expect(writeResponse.json()).resolves.toEqual({
        error: "Active vault changed",
        code: "vault_root_conflict",
      });

      const renameResponse = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: "Same.md",
          title: "Stale Rename",
          expectedVersion: openedVersion,
          expectedVaultRoot: vaultRoot,
        }),
      });
      expect(renameResponse.status).toBe(409);
      await expect(renameResponse.json()).resolves.toEqual({
        error: "Active vault changed",
        code: "vault_root_conflict",
      });

      await expect(readFile(path.join(vaultRoot, "Same.md"), "utf8")).resolves.toBe(
        sharedSource,
      );
      await expect(readFile(path.join(otherVaultRoot, "Same.md"), "utf8")).resolves.toBe(
        sharedSource,
      );
      await expect(stat(path.join(vaultRoot, "Stale Rename.md"))).rejects.toThrow();
      await expect(stat(path.join(otherVaultRoot, "Stale Rename.md"))).rejects.toThrow();
    });
  });

  it("DASH-005 R3-S10 lets an active note write settle before switching roots", async () => {
    const refreshStarted = deferred();
    const releaseRefresh = deferred();
    const operations: string[] = [];

    await withServer(
      false,
      async (baseUrl) => {
        const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
        const writeRequest = fetch(`${baseUrl}/api/notes/write`, {
          method: "PUT",
          body: JSON.stringify({
            path: "Daily.md",
            content: "# Serialized write\n",
            expectedVersion,
            expectedVaultRoot: vaultRoot,
          }),
        });
        await refreshStarted.promise;

        let switchSettled = false;
        const switchRequest = fetch(`${baseUrl}/api/vault/root`, {
          method: "PUT",
          body: JSON.stringify({ path: otherVaultRoot }),
        }).then((response) => {
          switchSettled = true;
          return response;
        });
        await sleep(25);
        expect(switchSettled).toBe(false);

        const summaryResponse = await fetch(`${baseUrl}/api/vault/summary`);
        await expect(summaryResponse.json()).resolves.toMatchObject({ vaultRoot });

        releaseRefresh.resolve();
        expect((await writeRequest).status).toBe(200);
        expect((await switchRequest).status).toBe(200);
        expect(operations).toEqual(["refresh:Daily.md", `reconcile:${otherVaultRoot}`]);
        await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8")).resolves.toBe(
          "# Serialized write\n",
        );
      },
      {
        reconcileOnStart: false,
        index: {
          async reconcile(root): Promise<void> {
            operations.push(`reconcile:${root}`);
          },
          async refreshEntry(_root, notePath): Promise<void> {
            operations.push(`refresh:${notePath}`);
            refreshStarted.resolve();
            await releaseRefresh.promise;
          },
          async search(): Promise<[]> {
            return [];
          },
        },
      },
    );
  });

  it("DASH-005 R3-S10 rejects old-root mutations queued behind a root switch", async () => {
    const switchReconcileStarted = deferred();
    const releaseSwitchReconcile = deferred();

    await withServer(
      false,
      async (baseUrl) => {
        const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
        const originalConfig = await readFile(
          path.join(vaultRoot, ".dashboard", "config.json"),
          "utf8",
        );
        const switchRequest = fetch(`${baseUrl}/api/vault/root`, {
          method: "PUT",
          body: JSON.stringify({ path: otherVaultRoot }),
        });
        await switchReconcileStarted.promise;

        const writeRequest = fetch(`${baseUrl}/api/notes/write`, {
          method: "PUT",
          body: JSON.stringify({
            path: "Daily.md",
            content: "# Must not write\n",
            expectedVersion,
            expectedVaultRoot: vaultRoot,
          }),
        });
        const renameRequest = fetch(`${baseUrl}/api/notes/rename`, {
          method: "PUT",
          body: JSON.stringify({
            path: "Daily.md",
            title: "Must Not Rename",
            expectedVersion,
            expectedVaultRoot: vaultRoot,
          }),
        });
        const pluginRequest = fetch(`${baseUrl}/api/plugins/core.pi-chat/enabled`, {
          method: "PUT",
          body: JSON.stringify({ enabled: true, expectedVaultRoot: vaultRoot }),
        });
        const layoutRequest = fetch(`${baseUrl}/api/layout/sidebars`, {
          method: "PUT",
          body: JSON.stringify(sidebarLayoutPayload(vaultRoot, {
            leftWidth: 360,
            rightWidth: 380,
            leftCollapsed: true,
            rightCollapsed: true,
          })),
        });

        releaseSwitchReconcile.resolve();
        expect((await switchRequest).status).toBe(200);
        for (const response of [
          await writeRequest,
          await renameRequest,
          await pluginRequest,
          await layoutRequest,
        ]) {
          expect(response.status).toBe(409);
          await expect(response.json()).resolves.toMatchObject({ code: "vault_root_conflict" });
        }
        await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8")).resolves.toBe(
          "# Daily\n\n- [ ] Review\n",
        );
        await expect(stat(path.join(vaultRoot, "Must Not Rename.md"))).rejects.toThrow();
        await expect(readFile(path.join(vaultRoot, ".dashboard", "config.json"), "utf8"))
          .resolves.toBe(originalConfig);
      },
      {
        reconcileOnStart: false,
        index: {
          async reconcile(root): Promise<void> {
            if (root === path.resolve(otherVaultRoot)) {
              switchReconcileStarted.resolve();
              await releaseSwitchReconcile.promise;
            }
          },
          async refreshEntry(): Promise<void> {},
          async search(): Promise<[]> {
            return [];
          },
        },
      },
    );
  });

  it("DASH-008 R3-S1 refreshes the index after API writes", async () => {
    await withServer(false, async (baseUrl) => {
      const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
      await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        body: JSON.stringify({
          path: "Daily.md",
          content: "# Changed\n",
          expectedVersion,
          expectedVaultRoot: vaultRoot,
        }),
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
        const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
        const response = await fetch(`${baseUrl}/api/notes/write`, {
          method: "PUT",
          body: JSON.stringify({
            path: "Daily.md",
            content: "# Changed\n",
            expectedVersion,
            expectedVaultRoot: vaultRoot,
          }),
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
        body: JSON.stringify({
          path: "Daily.md",
          title: "Renamed Daily",
          expectedVaultRoot: vaultRoot,
        }),
      });

      expect(response.status).toBe(403);

      const readResponse = await fetch(`${baseUrl}/api/notes/read?path=Daily.md`);
      expect(readResponse.status).toBe(200);
    });
  });

  it("allows renames when read-write mode is explicit", async () => {
    await withServer(false, async (baseUrl) => {
      const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
      const response = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({
          path: "Daily.md",
          title: "Renamed Daily",
          expectedVersion,
          expectedVaultRoot: vaultRoot,
        }),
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

  it("requires the opened source version for renames", async () => {
    await withServer(false, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({
          path: "Daily.md",
          title: "Renamed Daily",
          expectedVaultRoot: vaultRoot,
        }),
      });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({
        error: "Expected path, title, expectedVersion, and expectedVaultRoot",
      });
      await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8")).resolves.toBe(
        "# Daily\n\n- [ ] Review\n",
      );
    });
  });

  it("rejects a stale opened version before renaming a note", async () => {
    await withServer(false, async (baseUrl) => {
      const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
      const externalContent = "# External rename edit\n";
      await writeFile(path.join(vaultRoot, "Daily.md"), externalContent, "utf8");

      const response = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: "Daily.md",
          title: "Renamed Daily",
          expectedVersion,
          expectedVaultRoot: vaultRoot,
        }),
      });

      expect(response.status).toBe(409);
      await expect(response.json()).resolves.toEqual({
        error: "Note changed on disk",
        code: "note_version_conflict",
        expectedVersion,
        currentVersion: createHash("sha256").update(externalContent).digest("hex"),
      });
      await expect(readFile(path.join(vaultRoot, "Daily.md"), "utf8")).resolves.toBe(externalContent);
      await expect(stat(path.join(vaultRoot, "Renamed Daily.md"))).rejects.toThrow();
    });
  });

  it("DASH-008 R3-S2 refreshes the index after API renames", async () => {
    await withServer(false, async (baseUrl) => {
      const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
      const response = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({
          path: "Daily.md",
          title: "Renamed Daily",
          expectedVersion,
          expectedVaultRoot: vaultRoot,
        }),
      });

      expect(response.status).toBe(200);
      await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toMatchObject([
        { path: "Renamed Daily.md", title: "Renamed Daily" },
      ]);
    });
  });

  it("DASH-008 R3-S2 removes stale index casing after a watched case-only API rename", async () => {
    await reconcileDashboardIndex(vaultRoot);

    await withServer(
      false,
      async (baseUrl) => {
        const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
        const response = await fetch(`${baseUrl}/api/notes/rename`, {
          method: "PUT",
          body: JSON.stringify({
            path: "Daily.md",
            title: "daily",
            expectedVersion,
            expectedVaultRoot: vaultRoot,
          }),
        });

        expect(response.status).toBe(200);
        await sleep(500);
        await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toEqual([
          expect.objectContaining({ path: "daily.md", title: "daily" }),
        ]);
      },
      { watchFiles: true },
    );
  });

  it("rejects colliding rename targets with a recoverable 400 response", async () => {
    await writeFile(path.join(vaultRoot, "Existing.md"), "# Existing\n", "utf8");

    await withServer(false, async (baseUrl) => {
      const expectedVersion = await readNoteVersion(baseUrl, "Daily.md");
      const response = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({
          path: "Daily.md",
          title: "Existing",
          expectedVersion,
          expectedVaultRoot: vaultRoot,
        }),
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
        body: JSON.stringify({
          path: ".dashboard/Internal.md",
          content: "# Changed\n",
          expectedVersion: "irrelevant",
          expectedVaultRoot: vaultRoot,
        }),
      });
      expect(writeResponse.status).toBe(400);
      await expect(writeResponse.json()).resolves.toMatchObject({
        error: "Dashboard app state files are not Markdown notes",
      });

      const renameResponse = await fetch(`${baseUrl}/api/notes/rename`, {
        method: "PUT",
        body: JSON.stringify({
          path: ".dashboard/Internal.md",
          title: "Changed",
          expectedVersion: "irrelevant",
          expectedVaultRoot: vaultRoot,
        }),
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
    let reconcileCalls = 0;

    await withServer(
      true,
      async (baseUrl) => {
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
          index: { needsReconciliation: true },
        });
        expect(reconcileCalls).toBe(0);
        await expect(stat(path.join(otherVaultRoot, ".dashboard"))).rejects.toThrow();

        const notesResponse = await fetch(`${baseUrl}/api/notes`);
        await expect(notesResponse.json()).resolves.toMatchObject([
          { path: "Project.md", title: "Project" },
        ]);
      },
      {
        index: {
          async reconcile(): Promise<void> {
            reconcileCalls += 1;
          },
          async refreshEntry(): Promise<void> {},
          async search(): Promise<[]> {
            return [];
          },
        },
      },
    );
  });

  it("DASH-008 R4-S2 reconciles the index when switching vault roots in write mode", async () => {
    await withServer(false, async (baseUrl) => {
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

  it("DASH-008 R3-S3 treats watcher events as debounced reconciliation hints in write mode", async () => {
    await withServer(
      false,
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

  it("DASH-008 R3-S3 fully reconciles a watched directory rename", async () => {
    await mkdir(path.join(vaultRoot, "Original"));
    await writeFile(path.join(vaultRoot, "Original", "Nested.md"), "# Nested\n", "utf8");
    await reconcileDashboardIndex(vaultRoot);

    await withServer(
      false,
      async () => {
        await rename(path.join(vaultRoot, "Original"), path.join(vaultRoot, "Renamed"));

        await waitFor(async () => {
          await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toEqual(
            expect.arrayContaining([
              expect.objectContaining({ path: "Renamed/Nested.md", title: "Nested" }),
            ]),
          );
          expect((await getDashboardIndexedFiles(vaultRoot)).map((entry) => entry.path))
            .not.toContain("Original/Nested.md");
        });
      },
      { watchFiles: true },
    );
  });

  it("DASH-009 ignores Dashboard app-state watcher events in write mode", async () => {
    let reconcileCalls = 0;
    let refreshCalls = 0;

    await withServer(
      false,
      async () => {
        await writeFile(path.join(vaultRoot, "Daily.md"), "# External edit\n", "utf8");
        await waitFor(async () => {
          expect(reconcileCalls + refreshCalls).toBeGreaterThanOrEqual(1);
        });

        const callsAfterMarkdownChange = reconcileCalls + refreshCalls;
        await writeFile(path.join(vaultRoot, ".dashboard", "ignored.md"), "# Ignored\n", "utf8");
        await sleep(500);

        expect(reconcileCalls + refreshCalls).toBe(callsAfterMarkdownChange);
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

  it("DASH-009 queues a follow-up full reconcile for rename-class watcher events", async () => {
    let reconcileCalls = 0;
    const refreshedPaths: string[] = [];
    let releaseFirstReconcile: (() => void) | null = null;
    const firstReconcileReleased = new Promise<void>((resolve) => {
      releaseFirstReconcile = resolve;
    });
    let markFirstReconcileStarted: (() => void) | null = null;
    const firstReconcileStarted = new Promise<void>((resolve) => {
      markFirstReconcileStarted = resolve;
    });

    await Promise.all([
      writeFile(path.join(vaultRoot, "First.md"), "# First\n", "utf8"),
      writeFile(path.join(vaultRoot, "Second.md"), "# Second\n", "utf8"),
    ]);

    await withServer(
      false,
      async () => {
        await writeFile(path.join(vaultRoot, "First.md"), "# First changed\n", "utf8");
        await firstReconcileStarted;

        await writeFile(path.join(vaultRoot, "Second.md"), "# Second changed\n", "utf8");
        await sleep(300);
        releaseFirstReconcile?.();

        await waitFor(async () => {
          expect(reconcileCalls).toBeGreaterThanOrEqual(2);
        });
        expect(refreshedPaths).toEqual([]);
      },
      {
        watchFiles: true,
        index: {
          async reconcile(): Promise<void> {
            reconcileCalls += 1;
            if (reconcileCalls === 1) {
              markFirstReconcileStarted?.();
              await firstReconcileReleased;
            }
          },
          async refreshEntry(_vaultRoot: string, notePath: string): Promise<void> {
            refreshedPaths.push(notePath);
          },
          async search(): Promise<[]> {
            return [];
          },
        },
      },
    );
  });

  it("DASH-008 R4-S2 keeps in-flight watcher reconciles bound to their original root", async () => {
    const reconcileCalls: string[] = [];
    let releaseReconcile: (() => void) | null = null;
    const reconcileReleased = new Promise<void>((resolve) => {
      releaseReconcile = resolve;
    });
    let firstReconcileStarted: (() => void) | null = null;
    const firstReconcile = new Promise<void>((resolve) => {
      firstReconcileStarted = resolve;
    });
    let blockFirstReconcile = true;

    await withServer(
      false,
      async (baseUrl) => {
        await Promise.all([
          writeFile(path.join(vaultRoot, "First.md"), "# First\n", "utf8"),
          writeFile(path.join(vaultRoot, "Second.md"), "# Second\n", "utf8"),
        ]);
        await firstReconcile;

        const switchRequest = fetch(`${baseUrl}/api/vault/root`, {
          method: "PUT",
          body: JSON.stringify({ path: otherVaultRoot }),
        });
        releaseReconcile?.();
        expect((await switchRequest).status).toBe(200);

        expect(reconcileCalls).toContain(vaultRoot);
        expect(reconcileCalls).toContain(otherVaultRoot);

        await writeFile(path.join(otherVaultRoot, "NewRoot.md"), "# New root\n", "utf8");
        await waitFor(async () => {
          expect(reconcileCalls.filter((root) => root === otherVaultRoot).length)
            .toBeGreaterThanOrEqual(2);
        });
      },
      {
        watchFiles: true,
        index: {
          async reconcile(reconcileVaultRoot): Promise<void> {
            reconcileCalls.push(reconcileVaultRoot);
            if (blockFirstReconcile) {
              blockFirstReconcile = false;
              firstReconcileStarted?.();
              await reconcileReleased;
            }
          },
          async refreshEntry(): Promise<void> {},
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

  it("preserves the active vault when app-state initialization fails during root switch in write mode", async () => {
    await mkdir(path.join(otherVaultRoot, ".dashboard"));
    await writeFile(path.join(otherVaultRoot, ".dashboard", "config.json"), "[]\n", "utf8");

    await withServer(false, async (baseUrl) => {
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
      const switchResponse = await fetch(`${baseUrl}/api/vault/root`, {
        method: "PUT",
        body: JSON.stringify({ path: otherVaultRoot }),
      });
      expect(switchResponse.status).toBe(200);
      await expect(stat(path.join(otherVaultRoot, ".dashboard"))).rejects.toThrow();

      const response = await fetch(`${baseUrl}/api/notes/write`, {
        method: "PUT",
        body: JSON.stringify({ path: "Project.md", content: "# Changed\n" }),
      });

      expect(response.status).toBe(403);
    });
  });
});
