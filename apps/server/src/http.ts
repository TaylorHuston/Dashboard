import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import {
  browseDirectory,
  ensureDashboardAppState,
  getVaultSummary,
  listMarkdownNotes,
  readMarkdownNote,
  renameMarkdownNote,
  validateVaultRoot,
  writeMarkdownNote,
} from "@dashboard/vault-core";
import type { ServerConfig } from "./config.js";

interface JsonResponse {
  status?: number;
  body: unknown;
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
  state: ServerConfig,
): Promise<void> {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);

  if (request.method === "GET" && url.pathname === "/api/health") {
    sendJson(response, { body: { ok: true, readonly: state.readonly } });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/vault/summary") {
    sendJson(response, { body: await getVaultSummary(state.vaultRoot, state.readonly) });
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
      summary = await getVaultSummary(nextVaultRoot, state.readonly);
      state.vaultRoot = nextVaultRoot;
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
      sendJson(response, {
        body: await writeMarkdownNote(state.vaultRoot, payload.path, payload.content),
      });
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
      sendJson(response, {
        body: await renameMarkdownNote(state.vaultRoot, payload.path, payload.title),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to rename note";
      sendJson(response, { status: 400, body: { error: message } });
    }
    return;
  }

  sendJson(response, { status: 404, body: { error: "Not found" } });
}

export function createDashboardServer(config: ServerConfig) {
  const state: ServerConfig = { ...config };

  return createServer((request, response) => {
    routeRequest(request, response, state).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "Unknown server error";
      sendJson(response, { status: 500, body: { error: message } });
    });
  });
}
