import {
  readMarkdownNote,
  searchDashboardIndex,
  type DashboardSearchResult,
  type MarkdownNote,
} from "../../../../packages/vault-core/src/index.js";

export interface PiChatAgentStatus {
  available: boolean;
  running: boolean;
  message: string;
  toolPolicy: {
    rawFilesystemToolsEnabled: false;
    shellToolsEnabled: false;
    writeToolsEnabled: false;
    dashboardTools: string[];
  };
}

export interface PiChatAgentTools {
  readSelectedNote(): Promise<MarkdownNote | null>;
  readNote(notePath: string): Promise<MarkdownNote>;
  search(query: string): Promise<DashboardSearchResult[]>;
}

export interface PiChatAgentRunRequest {
  prompt: string;
  vaultRoot: string;
  selectedNotePath: string | null;
  readonly: boolean;
  tools: PiChatAgentTools;
  emit: (chunk: string) => void | Promise<void>;
  signal: AbortSignal;
}

export interface PiChatAgentService {
  status(): PiChatAgentStatus;
  run(request: PiChatAgentRunRequest): Promise<void>;
  abort(): Promise<void>;
}

interface PiSdkSession {
  abort(): Promise<void>;
  dispose(): void;
  prompt(prompt: string): Promise<void>;
  subscribe(listener: (event: unknown) => void): () => void;
}

interface ActivePiSdkRun {
  abortRequested: boolean;
  session: PiSdkSession | null;
}

export interface CreatePiChatAgentToolsOptions {
  vaultRoot: string;
  selectedNotePath: string | null;
  search?: (vaultRoot: string, query: string) => Promise<DashboardSearchResult[]>;
}

const dashboardToolNames = [
  "dashboard.selectedNoteContext",
  "dashboard.readNote",
  "dashboard.searchIndex",
];

export function piChatToolPolicy(): PiChatAgentStatus["toolPolicy"] {
  return {
    rawFilesystemToolsEnabled: false,
    shellToolsEnabled: false,
    writeToolsEnabled: false,
    dashboardTools: dashboardToolNames,
  };
}

export function createPiChatAgentTools({
  vaultRoot,
  selectedNotePath,
  search = searchDashboardIndex,
}: CreatePiChatAgentToolsOptions): PiChatAgentTools {
  return {
    async readSelectedNote(): Promise<MarkdownNote | null> {
      if (!selectedNotePath) {
        return null;
      }

      return readMarkdownNote(vaultRoot, selectedNotePath);
    },
    async readNote(notePath: string): Promise<MarkdownNote> {
      return readMarkdownNote(vaultRoot, notePath);
    },
    async search(query: string): Promise<DashboardSearchResult[]> {
      return search(vaultRoot, query);
    },
  };
}

export function createUnavailablePiChatAgentService(): PiChatAgentService {
  return {
    status(): PiChatAgentStatus {
      return {
        available: false,
        running: false,
        message: "Pi chat is not configured on this Dashboard server.",
        toolPolicy: piChatToolPolicy(),
      };
    },
    async run(): Promise<void> {
      throw new Error("Pi chat is not configured on this Dashboard server.");
    },
    async abort(): Promise<void> {},
  };
}

function truncateForPrompt(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength)}\n\n[truncated]`;
}

function textDeltaFromPiEvent(event: unknown): string | null {
  if (!event || typeof event !== "object") {
    return null;
  }

  const typedEvent = event as {
    type?: unknown;
    assistantMessageEvent?: { type?: unknown; delta?: unknown };
  };

  if (
    typedEvent.type === "message_update" &&
    typedEvent.assistantMessageEvent?.type === "text_delta" &&
    typeof typedEvent.assistantMessageEvent.delta === "string"
  ) {
    return typedEvent.assistantMessageEvent.delta;
  }

  return null;
}

async function buildDashboardContextPrompt(request: PiChatAgentRunRequest): Promise<string> {
  const [selectedNote, searchResults] = await Promise.all([
    request.tools.readSelectedNote(),
    request.tools.search(request.prompt).catch(() => []),
  ]);
  const selectedNoteBlock = selectedNote
    ? [
        "Selected note saved-file context:",
        `Path: ${selectedNote.path}`,
        `Title: ${selectedNote.title}`,
        "Content:",
        truncateForPrompt(selectedNote.content, 12_000),
      ].join("\n")
    : "Selected note saved-file context: none selected.";
  const searchBlock = searchResults.length
    ? searchResults
        .slice(0, 8)
        .map((result, index) =>
          [
            `${index + 1}. ${result.path}`,
            `Title: ${result.title}`,
            result.snippet ? `Snippet: ${result.snippet}` : null,
          ].filter(Boolean).join("\n"),
        )
        .join("\n\n")
    : "No indexed search results.";

  return [
    "You are Pi running inside Dashboard's local note workbench.",
    "Answer the user using only the Dashboard-provided context below and general reasoning.",
    "Do not claim to have shell, raw filesystem, write, edit, or direct vault-read tools.",
    "If the context is insufficient, say what is missing.",
    `Dashboard mode: ${request.readonly ? "read-only" : "read-write"}. This chat is read-only for Markdown content.`,
    "",
    selectedNoteBlock,
    "",
    "Dashboard index search results for the user's prompt:",
    searchBlock,
    "",
    "User prompt:",
    request.prompt,
  ].join("\n");
}

export function createPiSdkChatAgentService(): PiChatAgentService {
  let activeRun: ActivePiSdkRun | null = null;

  return {
    status(): PiChatAgentStatus {
      return {
        available: true,
        running: activeRun !== null,
        message: "Pi SDK chat agent is enabled.",
        toolPolicy: piChatToolPolicy(),
      };
    },
    async run(request: PiChatAgentRunRequest): Promise<void> {
      if (activeRun) {
        throw new Error("Pi chat is already responding.");
      }

      const run: ActivePiSdkRun = {
        abortRequested: request.signal.aborted,
        session: null,
      };
      activeRun = run;
      const abortListener = () => {
        run.abortRequested = true;
        void run.session?.abort();
      };
      request.signal.addEventListener("abort", abortListener, { once: true });
      let unsubscribe: (() => void) | null = null;

      try {
        const [{ createAgentSession, createExtensionRuntime, SessionManager, SettingsManager }, prompt] = await Promise.all([
          import("@earendil-works/pi-coding-agent"),
          buildDashboardContextPrompt(request),
        ]);
        if (run.abortRequested) {
          throw new Error("Pi chat response aborted.");
        }

        const resourceLoader = {
          getExtensions: () => ({
            extensions: [],
            errors: [],
            runtime: createExtensionRuntime(),
          }),
          getSkills: () => ({ skills: [], diagnostics: [] }),
          getPrompts: () => ({ prompts: [], diagnostics: [] }),
          getThemes: () => ({ themes: [], diagnostics: [] }),
          getAgentsFiles: () => ({ agentsFiles: [] }),
          getSystemPrompt: () =>
            "You are Dashboard's read-only Pi chat assistant. Use only the context in the user prompt.",
          getAppendSystemPrompt: () => [],
          extendResources: () => {},
          reload: async () => {},
        };
        const { session } = await createAgentSession({
          cwd: request.vaultRoot,
          noTools: "all",
          resourceLoader,
          settingsManager: SettingsManager.inMemory(),
          tools: [],
          sessionManager: SessionManager.inMemory(request.vaultRoot),
        });
        run.session = session;
        if (run.abortRequested) {
          await session.abort();
          throw new Error("Pi chat response aborted.");
        }

        unsubscribe = session.subscribe((event: unknown) => {
          const delta = textDeltaFromPiEvent(event);
          if (delta) {
            void request.emit(delta);
          }
        });
        await session.prompt(prompt);
      } finally {
        request.signal.removeEventListener("abort", abortListener);
        unsubscribe?.();
        run.session?.dispose();
        if (activeRun === run) {
          activeRun = null;
        }
      }
    },
    async abort(): Promise<void> {
      const run = activeRun;
      if (!run) {
        return;
      }

      run.abortRequested = true;
      await run.session?.abort();
    },
  };
}

export function createFakePiChatAgentService(): PiChatAgentService {
  let currentAbortController: AbortController | null = null;

  return {
    status(): PiChatAgentStatus {
      return {
        available: true,
        running: currentAbortController !== null,
        message: "Fake Pi chat agent is available for deterministic testing.",
        toolPolicy: piChatToolPolicy(),
      };
    },
    async run(request: PiChatAgentRunRequest): Promise<void> {
      if (currentAbortController) {
        throw new Error("Pi chat is already responding.");
      }

      currentAbortController = new AbortController();
      const clearRunning = () => {
        currentAbortController = null;
      };
      const abortListener = () => currentAbortController?.abort();
      request.signal.addEventListener("abort", abortListener, { once: true });

      try {
        const selectedNote = await request.tools.readSelectedNote();
        const contextLabel = selectedNote ? ` about ${selectedNote.title}` : " without a selected note";
        const chunks = [
          "Pi test response",
          contextLabel,
          `: ${request.prompt}`,
        ];

        for (const chunk of chunks) {
          if (request.signal.aborted || currentAbortController.signal.aborted) {
            throw new Error("Pi chat response aborted.");
          }

          await request.emit(chunk);
          await new Promise((resolve) => setTimeout(resolve, 5));
        }
      } finally {
        request.signal.removeEventListener("abort", abortListener);
        clearRunning();
      }
    },
    async abort(): Promise<void> {
      currentAbortController?.abort();
      currentAbortController = null;
    },
  };
}
