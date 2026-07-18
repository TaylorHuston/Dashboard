import {
  type CSSProperties,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  buildMarkdownNoteTree,
  type MarkdownNoteTreeNode,
} from "@dashboard/vault-core/markdown-note-tree";
import {
  CircleStop,
  File,
  FileText,
  Folder,
  FolderOpen,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  SendHorizontal,
  Settings2,
  X,
} from "lucide-react";
import { Button } from "./components/Button/Button.js";
import { IconButton } from "./components/IconButton/IconButton.js";
import { Textarea } from "./components/Textarea/Textarea.js";
import { TextField } from "./components/TextField/TextField.js";
import { MarkdownEditor, type MarkdownEditorStatus } from "./MarkdownEditor.js";
import {
  createAutosaveCoordinator,
  type AutosaveCoordinator,
  type AutosaveSnapshot,
  type AutosaveWriteRequest,
} from "./autosaveCoordinator.js";
import {
  acknowledgePopTraversal,
  planHistoryWrite,
  planPopTransition,
  readDashboardHistoryEntry,
  resolveUrlNote,
  settlePopTransition,
  withNotePath,
  type DashboardHistoryEntry,
  type PopTransitionController,
} from "./browserHistory.js";
import { resolveCompleteNoteWikilink } from "./wikilinks.js";

interface NoteSummary {
  path: string;
  title: string;
  updatedAt: string;
}

type MarkdownNoteYamlValue =
  | string
  | number
  | boolean
  | null
  | MarkdownNoteYamlValue[]
  | { [key: string]: MarkdownNoteYamlValue };

interface MarkdownNoteYamlProperty {
  name: string;
  value: MarkdownNoteYamlValue;
}

interface MarkdownNote extends NoteSummary {
  content: string;
  version: string;
  yamlProperties: MarkdownNoteYamlProperty[];
  yamlParseError: string | null;
}

interface DashboardSearchResult {
  path: string;
  title: string;
  snippet: string | null;
  mtimeIso: string;
}

interface VaultSummary {
  vaultRoot: string;
  notes: number;
  readonly: boolean;
  appState: {
    directoryPath: string;
    configPath: string;
    indexDatabasePath: string;
  };
}

interface DirectoryBrowseEntry {
  name: string;
  path: string;
  kind: "directory" | "file";
  isMarkdown: boolean;
}

interface DirectoryBrowseResult {
  path: string;
  parentPath: string | null;
  entries: DirectoryBrowseEntry[];
}

interface DashboardPlugin {
  id: string;
  name: string;
  enabled: boolean;
  capabilities: string[];
}

interface PiAgentStatus {
  pluginId: string;
  available: boolean;
  running: boolean;
  message: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface SidebarLayout {
  leftWidth: number;
  rightWidth: number;
  leftCollapsed: boolean;
  rightCollapsed: boolean;
}

type SidebarSide = "left" | "right";
type SaveState = "idle" | "saving" | "saved" | "conflict" | "error";
type RenameState = "idle" | "renaming" | "renamed" | "error";
type MobileDrawerTab = "files" | "context";
type IntermediateOverlay = "files" | "context" | null;

interface PendingDiscardAction {
  actionLabel: string;
  run: () => void | Promise<void>;
  cancel?: () => void;
}

interface PendingPopWork {
  intentId: string;
  controller: PopTransitionController;
  restored: boolean;
  transition: "proceed" | "guard" | null;
  guardPresented: boolean;
}

interface PendingSelectedNoteState {
  note: MarkdownNote;
  draft: string;
  savedContent: string;
  saveState: SaveState;
  saveMessage: string;
}

interface ReloadSourceContext {
  note: MarkdownNote;
  vaultRoot: string;
  sourceIdentity: string;
  draft: string;
  savedContent: string;
}

const focusableSelector = [
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  "a[href]",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const defaultSidebarLayout: SidebarLayout = {
  leftWidth: 320,
  rightWidth: 320,
  leftCollapsed: false,
  rightCollapsed: false,
};

const sidebarWidthLimits = {
  left: { min: 260, max: 480 },
  right: { min: 260, max: 480 },
} as const;

const sidebarRailWidth = 42;
const minEditorWidth = 420;
const historyVaultRootSessionKey = "dashboard.history.vaultRoot";

function readHistoryVaultRoot(): string | null {
  try {
    return window.sessionStorage.getItem(historyVaultRootSessionKey);
  } catch {
    return null;
  }
}

function rememberHistoryVaultRoot(vaultRoot: string) {
  try {
    window.sessionStorage.setItem(historyVaultRootSessionKey, vaultRoot);
  } catch {
    // A missing storage record is handled fail-closed on the next reload.
  }
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

async function readApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `${response.status} ${response.statusText}`;
  } catch {
    return `${response.status} ${response.statusText}`;
  }
}

async function browseDirectoryPath(directoryPath: string): Promise<DirectoryBrowseResult> {
  const response = await fetch(`/api/directories/browse?path=${encodeURIComponent(directoryPath)}`);

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }

  return response.json() as Promise<DirectoryBrowseResult>;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    (element) =>
      !element.hasAttribute("disabled") &&
      element.getAttribute("aria-hidden") !== "true" &&
      !element.closest("[hidden], [inert]"),
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(Math.round(value), min), max);
}

function normalizeSidebarLayout(input: SidebarLayout): SidebarLayout {
  return {
    leftWidth: clamp(
      input.leftWidth,
      sidebarWidthLimits.left.min,
      sidebarWidthLimits.left.max,
    ),
    rightWidth: clamp(
      input.rightWidth,
      sidebarWidthLimits.right.min,
      sidebarWidthLimits.right.max,
    ),
    leftCollapsed: input.leftCollapsed,
    rightCollapsed: input.rightCollapsed,
  };
}

function ancestorDirectoryPaths(notePath: string): string[] {
  const segments = notePath.split(/[\\/]+/).filter(Boolean);
  const ancestors: string[] = [];
  let directoryPath = "";

  for (const segment of segments.slice(0, -1)) {
    directoryPath = directoryPath ? `${directoryPath}/${segment}` : segment;
    ancestors.push(directoryPath);
  }

  return ancestors;
}

function treeGroupId(directoryPath: string): string {
  return `note-tree-${directoryPath.replace(/[^a-zA-Z0-9_-]/g, (character) =>
    `-${character.charCodeAt(0).toString(16)}-`,
  )}`;
}

function SidebarToggleIcon({
  side,
  collapsed,
}: {
  side: SidebarSide;
  collapsed: boolean;
}) {
  const CloseIcon = side === "left" ? PanelLeftClose : PanelRightClose;
  const OpenIcon = side === "left" ? PanelLeftOpen : PanelRightOpen;

  return (
    <span className="sidebar-toggle-icon-stack" aria-hidden="true">
      <CloseIcon
        className="ui-icon sidebar-toggle-icon"
        data-active={!collapsed}
        focusable="false"
      />
      <OpenIcon
        className="ui-icon sidebar-toggle-icon"
        data-active={collapsed}
        focusable="false"
      />
    </span>
  );
}

function FileMarkerIcon() {
  return <FileText className="ui-icon" aria-hidden="true" focusable="false" />;
}

function formatYamlPropertyValue(value: MarkdownNoteYamlValue): string {
  if (value === null) {
    return "null";
  }

  if (Array.isArray(value)) {
    return value.map((item) => formatYamlPropertyValue(item)).join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

export function App() {
  const [summary, setSummary] = useState<VaultSummary | null>(null);
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const selectedPathRef = useRef<string | null>(null);
  const [selectedNote, setSelectedNote] = useState<MarkdownNote | null>(null);
  const [draft, setDraft] = useState("");
  const [savedContent, setSavedContent] = useState("");
  const [editorSourceIdentity, setEditorSourceIdentity] = useState("no-note");
  const [editorTextInset, setEditorTextInset] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveMessage, setSaveMessage] = useState("");
  const [titleDraft, setTitleDraft] = useState("");
  const [renameState, setRenameState] = useState<RenameState>("idle");
  const [renameMessage, setRenameMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<DashboardSearchResult[]>([]);
  const [searchState, setSearchState] = useState<"idle" | "loading" | "error">("idle");
  const [searchMessage, setSearchMessage] = useState("");
  const [plugins, setPlugins] = useState<DashboardPlugin[]>([]);
  const [isUpdatingPlugin, setIsUpdatingPlugin] = useState(false);
  const [piAgentStatus, setPiAgentStatus] = useState<PiAgentStatus | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatPrompt, setChatPrompt] = useState("");
  const [chatState, setChatState] = useState<"idle" | "streaming" | "error">("idle");
  const [chatMessage, setChatMessage] = useState("");
  const [status, setStatus] = useState("Loading local directory…");
  const [error, setError] = useState<string | null>(null);
  const [vaultRevision, setVaultRevision] = useState(0);
  const [searchRevision, setSearchRevision] = useState(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDirectoryBrowserOpen, setIsDirectoryBrowserOpen] = useState(false);
  const [isSidebarResizing, setIsSidebarResizing] = useState(false);
  const [directoryBrowser, setDirectoryBrowser] = useState<DirectoryBrowseResult | null>(null);
  const [directoryBrowserError, setDirectoryBrowserError] = useState<string | null>(null);
  const [isDirectoryBrowserLoading, setIsDirectoryBrowserLoading] = useState(false);
  const [isConfirmingDirectory, setIsConfirmingDirectory] = useState(false);
  const [sidebarLayout, setSidebarLayout] = useState<SidebarLayout>(defaultSidebarLayout);
  const [expandedDirectories, setExpandedDirectories] = useState<Set<string>>(() => new Set());
  const [pendingDiscardAction, setPendingDiscardAction] = useState<PendingDiscardAction | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [isIntermediateViewport, setIsIntermediateViewport] = useState(false);
  const [intermediateOverlay, setIntermediateOverlay] = useState<IntermediateOverlay>(null);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [mobileDrawerTab, setMobileDrawerTab] = useState<MobileDrawerTab>("files");
  const initialHistoryEntryRef = useRef(readDashboardHistoryEntry(window.history.state));
  const initialHistoryVaultRootRef = useRef(readHistoryVaultRoot());
  const historySessionIdRef = useRef(
    initialHistoryEntryRef.current?.sessionId ?? window.crypto.randomUUID(),
  );
  const historyRootEpochRef = useRef(
    initialHistoryEntryRef.current?.rootEpoch ?? window.crypto.randomUUID(),
  );
  const currentHistoryEntryRef = useRef<DashboardHistoryEntry | null>(
    initialHistoryEntryRef.current,
  );
  const historyInitializedRef = useRef(false);
  const pendingPopWorkRef = useRef<PendingPopWork | null>(null);
  const notesRef = useRef<NoteSummary[]>([]);
  const inventoryRootRef = useRef<string | null>(initialHistoryVaultRootRef.current);
  const fileBrowserRef = useRef<HTMLElement | null>(null);
  const mobileDrawerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const intermediateFilesTriggerRef = useRef<HTMLButtonElement | null>(null);
  const intermediateContextTriggerRef = useRef<HTMLButtonElement | null>(null);
  const contextPanelRef = useRef<HTMLElement | null>(null);
  const mobileFilesTabRef = useRef<HTMLButtonElement | null>(null);
  const mobileContextTabRef = useRef<HTMLButtonElement | null>(null);
  const focusEditorAfterMobileSelectionRef = useRef(false);
  const settingsButtonRef = useRef<HTMLButtonElement | null>(null);
  const settingsDialogRef = useRef<HTMLDivElement | null>(null);
  const discardDialogRef = useRef<HTMLDivElement | null>(null);
  const pendingDiscardReturnFocusRef = useRef<HTMLElement | null>(null);
  const directoryBrowserReturnFocusRef = useRef<HTMLElement | null>(null);
  const directoryDialogRef = useRef<HTMLDivElement | null>(null);
  const directoryBrowseRequestId = useRef(0);
  const sourceReadControllerRef = useRef<AbortController | null>(null);
  const reloadRecoveryRequiredRef = useRef(false);
  const autosaveCoordinatorRef = useRef<AutosaveCoordinator | null>(null);
  const pendingSelectedNoteState = useRef<PendingSelectedNoteState | null>(null);
  const titleInputRef = useRef<HTMLTextAreaElement | null>(null);
  const chatTranscriptRef = useRef<HTMLDivElement | null>(null);
  const chatRunGenerationRef = useRef(0);
  const sidebarLayoutRef = useRef(sidebarLayout);
  const resizePointerRef = useRef<{
    side: SidebarSide;
    pointerId: number;
    startX: number;
    startWidth: number;
  } | null>(null);

  if (!autosaveCoordinatorRef.current) {
    autosaveCoordinatorRef.current = createAutosaveCoordinator<MarkdownNote>({
      write: async (request: AutosaveWriteRequest) => {
        try {
          const response = await fetch("/api/notes/write", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              path: request.path,
              content: request.content,
              expectedVersion: request.expectedVersion,
              expectedVaultRoot: request.expectedVaultRoot,
            }),
          });

          if (response.status === 409) {
            const conflict = (await response.json().catch(() => null)) as {
              code?: string;
            } | null;
            return {
              kind: "conflict",
              message:
                conflict?.code === "vault_root_conflict"
                  ? "Active directory changed. Your draft is retained."
                  : "Source changed externally. Your draft is retained.",
            };
          }
          if (!response.ok) {
            return { kind: "error", message: await readApiError(response) };
          }
          return { kind: "saved", saved: (await response.json()) as MarkdownNote };
        } catch (currentError) {
          return {
            kind: "error",
            message: errorMessage(currentError, "Failed to save note"),
          };
        }
      },
      onSnapshot: (snapshot: AutosaveSnapshot) => {
        setDraft(snapshot.draft);
        setSavedContent(snapshot.baseline);
        if (reloadRecoveryRequiredRef.current && snapshot.status === "blocked") {
          setSaveState("error");
          return;
        }
        setSaveState(
          snapshot.status === "saving"
            ? "saving"
            : snapshot.status === "saved"
              ? "saved"
              : snapshot.status === "error"
                ? "error"
                : snapshot.status === "conflict"
                  ? "conflict"
                  : "idle",
        );
        setSaveMessage(snapshot.message);
        if (snapshot.status === "conflict" && snapshot.path) {
          setStatus(`Save conflict for ${snapshot.path}`);
        }
      },
      onSaved: (savedNote, request) => {
        setSelectedNote((current) =>
          current?.path === request.path ? savedNote : current,
        );
        setStatus(`Saved ${request.path}`);
        setSearchRevision((current) => current + 1);
        setError(null);
      },
    });
  }
  const autosaveCoordinator = autosaveCoordinatorRef.current;

  const selectedYamlProperties = selectedNote?.yamlProperties ?? [];
  const selectedYamlParseError = selectedNote?.yamlParseError ?? null;
  const hasUnsavedChanges = Boolean(selectedNote && draft !== savedContent);
  const readonlySaveMessage =
    summary?.readonly && hasUnsavedChanges ? "Read-only mode: saving is unavailable." : "";
  const editorStatus: MarkdownEditorStatus =
    saveState === "conflict"
      ? "conflict"
      : saveState === "error"
        ? "error"
        : saveState === "saving"
          ? "saving"
          : saveState === "saved"
            ? "saved"
            : readonlySaveMessage
              ? "read-only"
              : "idle";
  const normalizedTitleDraft = titleDraft.trim().replace(/\.md$/i, "");
  const hasTitleChanges = Boolean(selectedNote && normalizedTitleDraft !== selectedNote.title);
  const normalizedSearchQuery = searchQuery.trim();
  const isSearching = normalizedSearchQuery.length > 0;
  const piChatPlugin = plugins.find((plugin) => plugin.id === "core.pi-chat") ?? null;
  const isPiChatEnabled = Boolean(piChatPlugin?.enabled);
  const chatAbortController = useRef<AbortController | null>(null);
  const latestChatMessageContent = chatMessages.at(-1)?.content ?? "";

  const invalidateChatForVaultChange = useCallback(async (message: string) => {
    chatRunGenerationRef.current += 1;
    chatAbortController.current?.abort();
    chatAbortController.current = null;
    await fetch("/api/agent/abort", { method: "POST" }).catch(() => undefined);
    setChatMessages([]);
    setChatState("idle");
    setChatMessage(message);
  }, []);

  const directoryCounts = useMemo(() => {
    const entries = directoryBrowser?.entries ?? [];
    return {
      directories: entries.filter((entry) => entry.kind === "directory").length,
      markdownFiles: entries.filter((entry) => entry.isMarkdown).length,
    };
  }, [directoryBrowser]);

  const settingsRows = useMemo(
    () => [
      {
        label: "Active directory",
        value: summary?.vaultRoot ?? "Loading directory…",
      },
      {
        label: "Mode",
        value: summary?.readonly ? "Read-only" : "Read-write",
      },
      {
        label: "Notes",
        value: summary ? `${summary.notes} notes` : "Loading notes…",
      },
      {
        label: "Index database",
        value: summary?.appState.indexDatabasePath ?? "Loading index path…",
      },
    ],
    [summary],
  );

  const appShellStyle = useMemo(
    () =>
      ({
        "--left-sidebar-width": `${sidebarLayout.leftWidth}px`,
        "--right-sidebar-width": `${sidebarLayout.rightWidth}px`,
      }) as CSSProperties,
    [sidebarLayout.leftWidth, sidebarLayout.rightWidth],
  );

  const clampSidebarWidth = useCallback(
    (side: SidebarSide, width: number, candidateLayout = sidebarLayoutRef.current): number => {
      const limits = sidebarWidthLimits[side];
      const viewportWidth = typeof window === "undefined" ? 1440 : window.innerWidth;
      const otherWidth =
        side === "left"
          ? candidateLayout.rightCollapsed
            ? sidebarRailWidth
            : candidateLayout.rightWidth
          : candidateLayout.leftCollapsed
            ? sidebarRailWidth
            : candidateLayout.leftWidth;
      const availableMax = viewportWidth - otherWidth - minEditorWidth;
      const max = Math.max(limits.min, Math.min(limits.max, availableMax));

      return clamp(width, limits.min, max);
    },
    [],
  );

  const sanitizeLayoutForViewport = useCallback(
    (layout: SidebarLayout): SidebarLayout => {
      const normalized = normalizeSidebarLayout(layout);
      const leftWidth = normalized.leftCollapsed
        ? normalized.leftWidth
        : clampSidebarWidth("left", normalized.leftWidth, normalized);
      const rightWidth = normalized.rightCollapsed
        ? normalized.rightWidth
        : clampSidebarWidth("right", normalized.rightWidth, { ...normalized, leftWidth });

      return { ...normalized, leftWidth, rightWidth };
    },
    [clampSidebarWidth],
  );

  const persistSidebarLayout = useCallback(async (layout: SidebarLayout) => {
    const sanitized = normalizeSidebarLayout(layout);
    const expectedVaultRoot = summary?.vaultRoot;
    if (!expectedVaultRoot) {
      setStatus("Failed to save sidebar layout: opened directory authority is unavailable");
      return;
    }
    try {
      const response = await fetch("/api/layout/sidebars", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVaultRoot, layout: sanitized }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const savedLayout = (await response.json()) as SidebarLayout;
      const nextLayout = sanitizeLayoutForViewport(savedLayout);
      sidebarLayoutRef.current = nextLayout;
      setSidebarLayout(nextLayout);
    } catch (currentError) {
      setStatus(errorMessage(currentError, "Failed to save sidebar layout"));
    }
  }, [sanitizeLayoutForViewport, summary?.vaultRoot]);

  const updateSidebarLayout = useCallback(
    (updater: (current: SidebarLayout) => SidebarLayout, options: { persist?: boolean } = {}) => {
      const nextLayout = sanitizeLayoutForViewport(updater(sidebarLayoutRef.current));
      sidebarLayoutRef.current = nextLayout;
      setSidebarLayout(nextLayout);

      if (options.persist) {
        void persistSidebarLayout(nextLayout);
      }

      return nextLayout;
    },
    [persistSidebarLayout, sanitizeLayoutForViewport],
  );

  const refreshPlugins = useCallback(async () => {
    const nextPlugins = await getJson<DashboardPlugin[]>("/api/plugins");
    setPlugins(nextPlugins);
    return nextPlugins;
  }, []);

  const refreshPiAgentStatus = useCallback(async () => {
    if (!isPiChatEnabled) {
      setPiAgentStatus(null);
      return;
    }

    try {
      setPiAgentStatus(await getJson<PiAgentStatus>("/api/agent/status"));
    } catch (currentError) {
      setPiAgentStatus({
        pluginId: "core.pi-chat",
        available: false,
        running: false,
        message: errorMessage(currentError, "Pi chat agent unavailable"),
      });
    }
  }, [isPiChatEnabled]);

  const noteTree = useMemo(
    () => buildMarkdownNoteTree(notes.map((note) => note.path)),
    [notes],
  );
  const wikilinkResolutionKey = useMemo(
    () => notes.map((note) => note.path).join("\u0000"),
    [notes],
  );

  useEffect(() => {
    const expectedVaultRoot = summary?.vaultRoot;
    if (!normalizedSearchQuery || !expectedVaultRoot) {
      setSearchResults([]);
      setSearchState("idle");
      setSearchMessage("");
      return;
    }

    const abortController = new AbortController();
    const searchTimer = window.setTimeout(() => {
      setSearchState("loading");
      setSearchMessage("");

      fetch(
        `/api/search?query=${encodeURIComponent(normalizedSearchQuery)}&expectedVaultRoot=${encodeURIComponent(expectedVaultRoot)}`,
        {
        signal: abortController.signal,
        },
      )
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(await readApiError(response));
          }

          return response.json() as Promise<DashboardSearchResult[]>;
        })
        .then((results) => {
          setSearchResults(results);
          setSearchState("idle");
          setSearchMessage(results.length === 0 ? "No matching notes." : "");
        })
        .catch((currentError: unknown) => {
          if (abortController.signal.aborted) {
            return;
          }

          setSearchResults([]);
          setSearchState("error");
          setSearchMessage(errorMessage(currentError, "Failed to search notes"));
        });
    }, 160);

    return () => {
      abortController.abort();
      window.clearTimeout(searchTimer);
    };
  }, [normalizedSearchQuery, searchRevision, summary?.vaultRoot, vaultRevision]);

  useEffect(() => {
    sidebarLayoutRef.current = sidebarLayout;
  }, [sidebarLayout]);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 760px)");
    const intermediateQuery = window.matchMedia("(min-width: 761px) and (max-width: 1120px)");
    const syncMobileViewport = () => {
      setIsMobileViewport(mobileQuery.matches);
      setIsIntermediateViewport(intermediateQuery.matches);
      if (!mobileQuery.matches) {
        setIsMobileDrawerOpen(false);
      }
      setIntermediateOverlay(null);
    };

    syncMobileViewport();
    mobileQuery.addEventListener("change", syncMobileViewport);
    intermediateQuery.addEventListener("change", syncMobileViewport);
    return () => {
      mobileQuery.removeEventListener("change", syncMobileViewport);
      intermediateQuery.removeEventListener("change", syncMobileViewport);
    };
  }, []);

  const closeMobileDrawer = useCallback((options: { restoreFocus?: boolean } = {}) => {
    setIsMobileDrawerOpen(false);
    if (options.restoreFocus !== false) {
      window.setTimeout(() => mobileDrawerTriggerRef.current?.focus(), 0);
    }
  }, []);

  const openMobileDrawer = useCallback(() => {
    setIsMobileDrawerOpen(true);
  }, []);

  const closeIntermediateOverlay = useCallback(
    (options: { restoreFocus?: boolean } = {}) => {
      const closingOverlay = intermediateOverlay;
      setIntermediateOverlay(null);
      if (options.restoreFocus !== false) {
        window.setTimeout(() => {
          if (closingOverlay === "files") intermediateFilesTriggerRef.current?.focus();
          if (closingOverlay === "context") intermediateContextTriggerRef.current?.focus();
        }, 0);
      }
    },
    [intermediateOverlay],
  );

  const openIntermediateOverlay = useCallback((overlay: Exclude<IntermediateOverlay, null>) => {
    setIntermediateOverlay(overlay);
  }, []);

  useEffect(() => {
    if (!isMobileDrawerOpen) {
      return;
    }

    const focusTimer = window.setTimeout(() => {
      (mobileDrawerTab === "files" ? mobileFilesTabRef : mobileContextTabRef).current?.focus();
    }, 0);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [isMobileDrawerOpen, mobileDrawerTab]);

  useEffect(() => {
    if (!intermediateOverlay) return;

    const trigger =
      intermediateOverlay === "files"
        ? intermediateFilesTriggerRef.current
        : intermediateContextTriggerRef.current;
    const focusTimer = window.setTimeout(() => trigger?.focus(), 0);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [intermediateOverlay]);

  useEffect(() => {
    if (!summary?.vaultRoot) {
      return;
    }

    let isActive = true;

    getJson<SidebarLayout>("/api/layout/sidebars")
      .then((layout) => {
        if (!isActive) {
          return;
        }

        const nextLayout = sanitizeLayoutForViewport(layout);
        sidebarLayoutRef.current = nextLayout;
        setSidebarLayout(nextLayout);
      })
      .catch((currentError: unknown) => {
        if (isActive) {
          setStatus(errorMessage(currentError, "Failed to load sidebar layout"));
        }
      });

    return () => {
      isActive = false;
    };
  }, [sanitizeLayoutForViewport, summary?.vaultRoot]);

  useEffect(() => {
    const handleResize = () => {
      updateSidebarLayout((current) => current);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [updateSidebarLayout]);

  useEffect(() => {
    setExpandedDirectories(new Set());
  }, [summary?.vaultRoot]);

  useEffect(() => {
    sourceReadControllerRef.current?.abort();
    sourceReadControllerRef.current = null;

    if (!selectedPath) {
      return;
    }

    const ancestors = ancestorDirectoryPaths(selectedPath);

    if (ancestors.length === 0) {
      return;
    }

    setExpandedDirectories((current) => {
      let changed = false;
      const next = new Set(current);

      for (const ancestor of ancestors) {
        if (!next.has(ancestor)) {
          next.add(ancestor);
          changed = true;
        }
      }

      return changed ? next : current;
    });
  }, [selectedPath]);

  const toggleDirectory = useCallback((directoryPath: string) => {
    setExpandedDirectories((current) => {
      const next = new Set(current);

      if (next.has(directoryPath)) {
        next.delete(directoryPath);
      } else {
        next.add(directoryPath);
      }

      return next;
    });
  }, []);

  const scrollSelectedFileIntoView = useCallback(() => {
    if (!selectedPath) {
      return null;
    }

    return window.requestAnimationFrame(() => {
      fileBrowserRef.current
        ?.querySelector<HTMLElement>('.file-row[aria-current="true"]')
        ?.scrollIntoView({ block: "nearest" });
    });
  }, [selectedPath]);

  useEffect(() => {
    const animationFrame = scrollSelectedFileIntoView();

    return () => {
      if (animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
      }
    };
  }, [selectedPath, scrollSelectedFileIntoView]);

  useEffect(() => {
    window.addEventListener("resize", scrollSelectedFileIntoView);

    return () => window.removeEventListener("resize", scrollSelectedFileIntoView);
  }, [scrollSelectedFileIntoView]);

  useEffect(() => {
    const input = titleInputRef.current;

    if (!input) {
      return;
    }

    input.style.height = "auto";
    input.style.height = `${input.scrollHeight}px`;
  }, [titleDraft]);

  const setActiveSelectedPath = useCallback((path: string | null) => {
    selectedPathRef.current = path;
    setSelectedPath(path);
  }, []);

  const writeNoteHistory = useCallback(
    (notePath: string | null, kind: "select" | "replace") => {
      const plan = planHistoryWrite(window.history.state, {
        kind,
        sessionId: historySessionIdRef.current,
        rootEpoch: historyRootEpochRef.current,
        entryId: window.crypto.randomUUID(),
        notePath,
      });
      if (plan.kind === "none") {
        currentHistoryEntryRef.current = plan.state.dashboardNote;
        return plan.state.dashboardNote;
      }
      const url = withNotePath(new URL(window.location.href), notePath);
      if (plan.kind === "push") {
        window.history.pushState(plan.state, "", url);
      } else {
        window.history.replaceState(plan.state, "", url);
      }
      currentHistoryEntryRef.current = plan.state.dashboardNote;
      return plan.state.dashboardNote;
    },
    [],
  );

  const refresh = useCallback(async (options: { resetSelection?: boolean } = {}) => {
    try {
      const [nextSummary, nextNotes] = await Promise.all([
        getJson<VaultSummary>("/api/vault/summary"),
        getJson<NoteSummary[]>("/api/notes"),
        refreshPlugins(),
      ]);

      const rootChanged = inventoryRootRef.current !== null
        ? inventoryRootRef.current !== nextSummary.vaultRoot
        : initialHistoryEntryRef.current !== null;
      if (rootChanged) {
        await invalidateChatForVaultChange(
          "Pi chat context cleared after the active directory changed.",
        );
      }

      setSummary(nextSummary);
      autosaveCoordinator.setEligibility(nextSummary.readonly ? "read-only" : "ready");
      setNotes(nextNotes);
      notesRef.current = nextNotes;
      if (rootChanged) {
        historyRootEpochRef.current = window.crypto.randomUUID();
        writeNoteHistory(null, "replace");
        setActiveSelectedPath(null);
        setSelectedNote(null);
        setEditorSourceIdentity("no-note");
        autosaveCoordinator.open(null);
        setTitleDraft("");
        setRenameState("idle");
        setRenameMessage("");
      }
      inventoryRootRef.current = nextSummary.vaultRoot;
      rememberHistoryVaultRoot(nextSummary.vaultRoot);
      if (!historyInitializedRef.current) {
        const resolution = resolveUrlNote(
          new URL(window.location.href),
          nextNotes.map((note) => note.path),
        );
        writeNoteHistory(resolution.notePath, "replace");
        setActiveSelectedPath(resolution.notePath);
        historyInitializedRef.current = true;
      } else if (options.resetSelection || rootChanged) {
        const nextPath = nextNotes[0]?.path ?? null;
        writeNoteHistory(nextPath, "replace");
        setActiveSelectedPath(nextPath);
      } else if (selectedPathRef.current === null) {
        const nextPath = nextNotes[0]?.path ?? null;
        writeNoteHistory(nextPath, "replace");
        setActiveSelectedPath(nextPath);
      }

      if (options.resetSelection && nextNotes.length === 0) {
        setSelectedNote(null);
        setEditorSourceIdentity("no-note");
        autosaveCoordinator.open(null);
        setTitleDraft("");
        setRenameState("idle");
        setRenameMessage("");
      }

      setStatus(`Loaded ${nextNotes.length} notes from local directory`);
      setSearchRevision((current) => current + 1);
      setError(null);
    } catch (currentError) {
      autosaveCoordinator.setEligibility("unavailable");
      setError(errorMessage(currentError, "Failed to load directory"));
      setStatus("Local API unavailable");
    }
  }, [
    autosaveCoordinator,
    invalidateChatForVaultChange,
    refreshPlugins,
    setActiveSelectedPath,
    writeNoteHistory,
  ]);

  const requestDraftDiscard = useCallback(
    (actionLabel: string, run: () => void | Promise<void>) => {
      void (async () => {
        const transition = await autosaveCoordinator.prepareTransition();
        if (transition === "proceed") {
          await run();
          return;
        }

        pendingDiscardReturnFocusRef.current = document.activeElement as HTMLElement | null;
        setPendingDiscardAction({ actionLabel, run });
      })();
    },
    [autosaveCoordinator],
  );

  async function discardDraftAndRunPendingAction() {
    const pending = pendingDiscardAction;

    if (!pending) {
      return;
    }

    setPendingDiscardAction(null);
    autosaveCoordinator.open(null);
    await pending.run();
  }

  const cancelPendingDiscard = useCallback(() => {
    pendingDiscardAction?.cancel?.();
    setPendingDiscardAction(null);
    window.setTimeout(() => {
      const returnFocus = pendingDiscardReturnFocusRef.current;
      if (returnFocus && document.contains(returnFocus)) {
        returnFocus.focus();
        return;
      }

      titleInputRef.current?.focus();
    }, 0);
  }, [pendingDiscardAction]);

  useEffect(() => {
    if (!pendingDiscardAction) {
      return;
    }

    const focusTimer = window.setTimeout(() => {
      focusableElements(discardDialogRef.current ?? document.body)[0]?.focus();
    }, 0);
    return () => window.clearTimeout(focusTimer);
  }, [pendingDiscardAction]);

  const replayPendingPop = useCallback((intentId: string) => {
    const work = pendingPopWorkRef.current;
    if (!work || work.intentId !== intentId) {
      return;
    }
    const settlement = settlePopTransition(work.controller, intentId, "proceed");
    if (settlement.kind !== "replay") {
      return;
    }
    work.controller = settlement.controller;
    window.history.go(settlement.traversalDelta);
  }, []);

  const finishPendingPopPreparation = useCallback(() => {
    const work = pendingPopWorkRef.current;
    if (!work || !work.restored || work.transition === null) {
      return;
    }
    if (work.transition === "proceed") {
      replayPendingPop(work.intentId);
      return;
    }
    if (work.guardPresented) {
      return;
    }
    work.guardPresented = true;
    pendingDiscardReturnFocusRef.current = document.activeElement as HTMLElement | null;
    const intentId = work.intentId;
    const destinationLabel = work.controller.destination.notePath ?? "the requested history entry";
    setPendingDiscardAction({
      actionLabel: `open ${destinationLabel}`,
      run: () => replayPendingPop(intentId),
      cancel: () => {
        if (pendingPopWorkRef.current?.intentId === intentId) {
          pendingPopWorkRef.current = null;
        }
      },
    });
  }, [replayPendingPop]);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const observed = readDashboardHistoryEntry(event.state);
      const pending = pendingPopWorkRef.current;

      if (pending && observed) {
        const acknowledgement = acknowledgePopTraversal(pending.controller, observed);
        if (acknowledgement.kind === "suppressed") {
          pending.controller = acknowledgement.controller;
          pending.restored = true;
          finishPendingPopPreparation();
          return;
        }
        if (acknowledgement.kind === "adopt") {
          pendingPopWorkRef.current = null;
          currentHistoryEntryRef.current = acknowledgement.destination;
          if (acknowledgement.destination.rootEpoch !== historyRootEpochRef.current) {
            writeNoteHistory(null, "replace");
            setActiveSelectedPath(null);
            setSelectedNote(null);
            setEditorSourceIdentity("no-note");
            autosaveCoordinator.open(null);
            setTitleDraft("");
            setRenameState("idle");
            setRenameMessage("");
            return;
          }
          const resolution = resolveUrlNote(
            new URL(window.location.href),
            notesRef.current.map((note) => note.path),
          );
          if (
            resolution.kind === "resolved" &&
            resolution.notePath === acknowledgement.destination.notePath
          ) {
            setActiveSelectedPath(resolution.notePath);
          } else {
            writeNoteHistory(resolution.notePath, "replace");
            setActiveSelectedPath(resolution.notePath);
          }
          return;
        }
      }

      const active = currentHistoryEntryRef.current;
      if (!active || !observed) {
        return;
      }
      const intentId = window.crypto.randomUUID();
      const plan = planPopTransition(active, observed, intentId);
      if (plan.kind === "outside") {
        pendingPopWorkRef.current = null;
        setPendingDiscardAction(null);
        writeNoteHistory(null, "replace");
        setActiveSelectedPath(null);
        setSelectedNote(null);
        setEditorSourceIdentity("no-note");
        autosaveCoordinator.open(null);
        setTitleDraft("");
        setRenameState("idle");
        setRenameMessage("");
        return;
      }
      if (plan.kind === "none") {
        currentHistoryEntryRef.current = observed;
        return;
      }

      setPendingDiscardAction(null);
      const work: PendingPopWork = {
        intentId,
        controller: plan.controller,
        restored: false,
        transition: null,
        guardPresented: false,
      };
      pendingPopWorkRef.current = work;
      window.history.go(plan.traversalDelta);
      void autosaveCoordinator.prepareTransition().then((transition) => {
        if (pendingPopWorkRef.current?.intentId !== intentId) {
          return;
        }
        work.transition = transition;
        finishPendingPopPreparation();
      });
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [
    autosaveCoordinator,
    finishPendingPopPreparation,
    setActiveSelectedPath,
    writeNoteHistory,
  ]);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }

    const protectDirtyDraft = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", protectDirtyDraft);
    return () => window.removeEventListener("beforeunload", protectDirtyDraft);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (
      !focusEditorAfterMobileSelectionRef.current ||
      isMobileDrawerOpen ||
      intermediateOverlay !== null ||
      !selectedNote ||
      selectedNote.path !== selectedPath
    ) {
      return;
    }

    focusEditorAfterMobileSelectionRef.current = false;
    const focusTimer = window.setTimeout(() => titleInputRef.current?.focus(), 0);
    return () => window.clearTimeout(focusTimer);
  }, [intermediateOverlay, isMobileDrawerOpen, selectedNote, selectedPath]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    void refreshPiAgentStatus();
  }, [refreshPiAgentStatus, summary?.vaultRoot]);

  useEffect(() => {
    if (!isPiChatEnabled) {
      return;
    }

    const animationFrame = window.requestAnimationFrame(() => {
      const transcript = chatTranscriptRef.current;
      if (transcript) {
        transcript.scrollTop = transcript.scrollHeight;
      }
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, [chatMessages.length, isPiChatEnabled, latestChatMessageContent]);

  useEffect(() => {
    if (!selectedPath || !summary?.vaultRoot) {
      return;
    }

    const requestedRoot = summary.vaultRoot;
    const pendingNoteState = pendingSelectedNoteState.current;
    if (pendingNoteState?.note.path === selectedPath) {
      pendingSelectedNoteState.current = null;
      setSelectedNote(pendingNoteState.note);
      reloadRecoveryRequiredRef.current = false;
      const retainedIdentity =
        autosaveCoordinator.getSnapshot().sourceIdentity ?? editorSourceIdentity;
      autosaveCoordinator.open({
        identity: retainedIdentity,
        vaultRoot: autosaveCoordinator.getSnapshot().vaultRoot ?? requestedRoot,
        path: pendingNoteState.note.path,
        content: pendingNoteState.savedContent,
        version: pendingNoteState.note.version,
        eligibility: summary?.readonly ? "read-only" : "ready",
      });
      if (pendingNoteState.draft !== pendingNoteState.savedContent) {
        autosaveCoordinator.edit(pendingNoteState.draft);
      }
      setTitleDraft(pendingNoteState.note.title);
      setError(null);
      return;
    }

    const controller = new AbortController();
    sourceReadControllerRef.current = controller;
    const requestedPath = selectedPath;
    reloadRecoveryRequiredRef.current = false;
    setSelectedNote(null);
    setEditorSourceIdentity("no-note");
    autosaveCoordinator.open(null);
    setTitleDraft("");
    setRenameState("idle");
    setRenameMessage("");

    getJson<MarkdownNote>(
      `/api/notes/read?path=${encodeURIComponent(requestedPath)}&expectedVaultRoot=${encodeURIComponent(requestedRoot)}`,
      { signal: controller.signal },
    )
      .then((note) => {
        if (controller.signal.aborted) {
          return;
        }
        setSelectedNote(note);
        const sourceIdentity = `${requestedRoot}:${note.path}`;
        setEditorSourceIdentity(sourceIdentity);
        autosaveCoordinator.open({
          identity: sourceIdentity,
          vaultRoot: requestedRoot,
          path: note.path,
          content: note.content,
          version: note.version,
          eligibility: summary?.readonly ? "read-only" : "ready",
        });
        setTitleDraft(note.title);
        setRenameState("idle");
        setRenameMessage("");
        setError(null);
      })
      .catch((currentError: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        autosaveCoordinator.open(null);
        writeNoteHistory(null, "replace");
        setActiveSelectedPath(null);
        setError(errorMessage(currentError, "Failed to read note"));
      });

    return () => {
      controller.abort();
      if (sourceReadControllerRef.current === controller) {
        sourceReadControllerRef.current = null;
      }
    };
  }, [
    autosaveCoordinator,
    selectedPath,
    setActiveSelectedPath,
    summary?.readonly,
    summary?.vaultRoot,
    vaultRevision,
    writeNoteHistory,
  ]);

  const browseDirectory = useCallback(async (directoryPath: string) => {
    const requestId = directoryBrowseRequestId.current + 1;
    directoryBrowseRequestId.current = requestId;
    setIsDirectoryBrowserLoading(true);
    setDirectoryBrowserError(null);

    try {
      const result = await browseDirectoryPath(directoryPath);

      if (directoryBrowseRequestId.current === requestId) {
        setDirectoryBrowser(result);
      }
    } catch (currentError) {
      if (directoryBrowseRequestId.current === requestId) {
        setDirectoryBrowserError(errorMessage(currentError, "Failed to browse directory"));
      }
    } finally {
      if (directoryBrowseRequestId.current === requestId) {
        setIsDirectoryBrowserLoading(false);
      }
    }
  }, []);

  const closeSettings = useCallback(() => {
    setIsSettingsOpen(false);
    window.setTimeout(() => {
      if (isMobileViewport) mobileDrawerTriggerRef.current?.focus();
      else if (isIntermediateViewport) intermediateFilesTriggerRef.current?.focus();
      else settingsButtonRef.current?.focus();
    }, 0);
  }, [isIntermediateViewport, isMobileViewport]);

  const openSettings = useCallback(() => {
    setIsMobileDrawerOpen(false);
    setIntermediateOverlay(null);
    setIsSettingsOpen(true);
  }, []);

  const closeDirectoryBrowser = useCallback(
    (options: { force?: boolean } = {}) => {
      if (isConfirmingDirectory && !options.force) {
        return;
      }

      directoryBrowseRequestId.current += 1;
      setIsDirectoryBrowserOpen(false);
      setIsDirectoryBrowserLoading(false);
      setDirectoryBrowserError(null);
      window.setTimeout(() => {
        const returnFocus = directoryBrowserReturnFocusRef.current;
        if (returnFocus && document.contains(returnFocus)) {
          returnFocus.focus();
          return;
        }

        settingsButtonRef.current?.focus();
      }, 0);
    },
    [isConfirmingDirectory],
  );

  const openDirectoryBrowser = useCallback((returnFocusElement?: HTMLElement | null) => {
    if (!summary) {
      return;
    }

    directoryBrowserReturnFocusRef.current = returnFocusElement ?? settingsButtonRef.current;
    setDirectoryBrowser(null);
    setDirectoryBrowserError(null);
    setIsSettingsOpen(false);
    setIsDirectoryBrowserOpen(true);
    void browseDirectory(summary.vaultRoot);
  }, [browseDirectory, summary]);

  useEffect(() => {
    if (!isDirectoryBrowserOpen) {
      return;
    }

    const focusTimer = window.setTimeout(() => directoryDialogRef.current?.focus(), 0);

    return () => window.clearTimeout(focusTimer);
  }, [isDirectoryBrowserOpen]);

  useEffect(() => {
    if (!isSettingsOpen) {
      return;
    }

    const focusTimer = window.setTimeout(() => settingsDialogRef.current?.focus(), 0);

    return () => window.clearTimeout(focusTimer);
  }, [isSettingsOpen]);

  async function applyBrowsedDirectory() {
    if (!directoryBrowser) {
      return;
    }

    setIsConfirmingDirectory(true);
    setDirectoryBrowserError(null);

    try {
      await invalidateChatForVaultChange(
        "Pi chat context cleared before changing directories.",
      );

      const response = await fetch("/api/vault/root", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: directoryBrowser.path }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const nextSummary = (await response.json()) as VaultSummary;
      setChatMessage("Pi chat context cleared after changing directories.");
      setSummary(nextSummary);
      setStatus(`Loaded ${nextSummary.notes} notes from selected directory`);
      historyRootEpochRef.current = window.crypto.randomUUID();
      inventoryRootRef.current = nextSummary.vaultRoot;
      writeNoteHistory(null, "replace");
      setActiveSelectedPath(null);
      setSelectedNote(null);
      autosaveCoordinator.open(null);
      setTitleDraft("");
      setRenameState("idle");
      setRenameMessage("");
      setVaultRevision((current) => current + 1);
      setSearchRevision((current) => current + 1);
      await refreshPlugins();
      closeDirectoryBrowser({ force: true });
      await refresh({ resetSelection: true });
    } catch (currentError) {
      setDirectoryBrowserError(errorMessage(currentError, "Failed to apply directory"));
      setError(null);
    } finally {
      setIsConfirmingDirectory(false);
    }
  }

  function confirmBrowsedDirectory() {
    requestDraftDiscard("change the active directory", () => applyBrowsedDirectory());
  }

  function handleDirectoryDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeDirectoryBrowser();
      return;
    }

    if (event.key !== "Tab" || !directoryDialogRef.current) {
      return;
    }

    const elements = focusableElements(directoryDialogRef.current);

    if (elements.length === 0) {
      event.preventDefault();
      directoryDialogRef.current.focus();
      return;
    }

    const first = elements[0];
    const last = elements[elements.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleSettingsDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeSettings();
      return;
    }

    if (event.key !== "Tab" || !settingsDialogRef.current) {
      return;
    }

    const elements = focusableElements(settingsDialogRef.current);

    if (elements.length === 0) {
      event.preventDefault();
      settingsDialogRef.current.focus();
      return;
    }

    const first = elements[0];
    const last = elements[elements.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleDiscardDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      cancelPendingDiscard();
      return;
    }

    if (event.key !== "Tab" || !discardDialogRef.current) {
      return;
    }

    const elements = focusableElements(discardDialogRef.current);
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (!first || !last) {
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleMobileDrawerKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMobileDrawer();
      return;
    }

    if (event.key !== "Tab" || !fileBrowserRef.current) {
      return;
    }

    const activePanel =
      mobileDrawerTab === "files"
        ? fileBrowserRef.current
        : document.querySelector<HTMLElement>(".rightbar");
    const activeTab =
      mobileDrawerTab === "files" ? mobileFilesTabRef.current : mobileContextTabRef.current;
    const elements = [
      activeTab,
      ...focusableElements(activePanel ?? fileBrowserRef.current),
    ].filter((element, index, values): element is HTMLElement =>
      Boolean(element) && values.indexOf(element) === index,
    );
    const first = elements[0];
    const last = elements[elements.length - 1];

    if (!first || !last) {
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleIntermediateOverlayKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeIntermediateOverlay();
      return;
    }

    if (event.key !== "Tab") return;
    const panel = intermediateOverlay === "files" ? fileBrowserRef.current : contextPanelRef.current;
    if (!panel) return;
    const trigger =
      intermediateOverlay === "files"
        ? intermediateFilesTriggerRef.current
        : intermediateContextTriggerRef.current;
    const elements = [trigger, ...focusableElements(panel)].filter(
      (element, index, values): element is HTMLElement =>
        Boolean(element) && values.indexOf(element) === index,
    );
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function selectMobileDrawerTab(tab: MobileDrawerTab) {
    setMobileDrawerTab(tab);
    window.setTimeout(() => {
      (tab === "files" ? mobileFilesTabRef : mobileContextTabRef).current?.focus();
    }, 0);
  }

  function closeMobileDrawerForNoteSelection() {
    focusEditorAfterMobileSelectionRef.current = true;
    if (isMobileViewport) closeMobileDrawer({ restoreFocus: false });
    if (isIntermediateViewport) closeIntermediateOverlay({ restoreFocus: false });
  }

  function requestNoteSelection(path: string, label: string) {
    if (path === selectedPath) {
      return;
    }
    requestDraftDiscard(`open ${label}`, () => {
      writeNoteHistory(path, "select");
      setActiveSelectedPath(path);
      if (isMobileViewport || isIntermediateViewport) {
        closeMobileDrawerForNoteSelection();
      }
    });
  }

  function handleMobileTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const nextTab =
      event.key === "Home"
        ? "files"
        : event.key === "End"
          ? "context"
          : event.key === "ArrowRight" || event.key === "ArrowLeft"
            ? mobileDrawerTab === "files"
              ? "context"
              : "files"
            : null;
    if (nextTab) {
      event.preventDefault();
      selectMobileDrawerTab(nextTab);
    }
  }

  function handleDraftChange(nextDraft: string) {
    autosaveCoordinator.edit(nextDraft);
  }

  function handleTitleDraftChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setTitleDraft(event.target.value.replace(/\r?\n/g, " "));
    if (renameState === "renamed" || renameState === "error") {
      setRenameState("idle");
      setRenameMessage("");
    }
  }

  function cancelTitleRename() {
    setTitleDraft(selectedNote?.title ?? "");
    setRenameState("idle");
    setRenameMessage("");
  }

  function titleValidationError(title: string): string | null {
    if (!title) {
      return "Note title is required.";
    }

    if (title.includes("/") || title.includes("\\")) {
      return "Note title cannot include path separators.";
    }

    if (title === "." || title === "..") {
      return "Note title is required.";
    }

    return null;
  }

  async function renameSelectedNote() {
    if (!selectedNote || renameState === "renaming") {
      return;
    }

    const nextTitle = normalizedTitleDraft;
    const validationError = titleValidationError(nextTitle);

    if (validationError) {
      setRenameState("error");
      setRenameMessage(validationError);
      return;
    }

    if (nextTitle === selectedNote.title) {
      setTitleDraft(selectedNote.title);
      setRenameState("idle");
      setRenameMessage("");
      return;
    }

    if (summary?.readonly) {
      setRenameState("error");
      setRenameMessage("Read-only mode blocks renaming.");
      return;
    }

    if (hasUnsavedChanges) {
      const transition = await autosaveCoordinator.prepareTransition();
      if (transition === "guard") {
        setRenameState("error");
        setRenameMessage("Resolve the pending save before renaming.");
        return;
      }
    }

    setRenameState("renaming");
    setRenameMessage("Renaming…");

    try {
      const renameSourceSnapshot = autosaveCoordinator.getSnapshot();
      const expectedVaultRoot = renameSourceSnapshot.vaultRoot;
      const expectedVersion = renameSourceSnapshot.version;
      if (!expectedVaultRoot || !expectedVersion) {
        throw new Error("Opened note authority is unavailable. Reload the source.");
      }
      const response = await fetch("/api/notes/rename", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: selectedNote.path,
          title: nextTitle,
          expectedVersion,
          expectedVaultRoot,
        }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const renamedNote = (await response.json()) as MarkdownNote;
      const autosaveSnapshot = autosaveCoordinator.getSnapshot();
      const nextDraft = autosaveSnapshot.draft;
      const nextSavedContent = autosaveSnapshot.baseline;
      const hasPendingDraft = nextDraft !== nextSavedContent;
      const nextSaveState = hasPendingDraft ? saveState : "idle";
      const nextSaveMessage = hasPendingDraft ? saveMessage : "";
      const nextSelectedNote = {
        ...renamedNote,
        content: nextDraft,
        version: hasPendingDraft
          ? (autosaveSnapshot.version ?? selectedNote.version)
          : renamedNote.version,
      };

      pendingSelectedNoteState.current = {
        note: nextSelectedNote,
        draft: nextDraft,
        savedContent: nextSavedContent,
        saveState: nextSaveState,
        saveMessage: nextSaveMessage,
      };
      autosaveCoordinator.rebindPath(renamedNote.path);
      setSelectedNote(nextSelectedNote);
      writeNoteHistory(renamedNote.path, "replace");
      setActiveSelectedPath(renamedNote.path);
      setTitleDraft(renamedNote.title);
      setSavedContent(nextSavedContent);
      setSaveState(nextSaveState);
      setSaveMessage(nextSaveMessage);
      setRenameState("renamed");
      setRenameMessage("Renamed.");
      setError(null);
      await refresh();
      setSearchRevision((current) => current + 1);
      setStatus(`Renamed ${selectedNote.path} to ${renamedNote.path}`);
    } catch (currentError) {
      setRenameState("error");
      setRenameMessage(errorMessage(currentError, "Failed to rename note"));
    }
  }

  function handleTitleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void renameSelectedNote();
  }

  function handleTitleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      cancelTitleRename();
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      void renameSelectedNote();
    }
  }

  async function flushDraft() {
    await autosaveCoordinator.flush();
  }

  async function retryAutosave() {
    await autosaveCoordinator.retry();
  }

  async function retrySaveRecovery() {
    if (reloadRecoveryRequiredRef.current) {
      requestSourceReload();
      return;
    }
    if (autosaveCoordinator.getSnapshot().status === "error") {
      await retryAutosave();
      return;
    }
    requestSourceReload();
  }

  async function reloadSelectedSource(context: ReloadSourceContext) {
    sourceReadControllerRef.current?.abort();
    const controller = new AbortController();
    sourceReadControllerRef.current = controller;
    const requestedPath = context.note.path;

    try {
      const note = await getJson<MarkdownNote>(
        `/api/notes/read?path=${encodeURIComponent(requestedPath)}&expectedVaultRoot=${encodeURIComponent(context.vaultRoot)}`,
        { signal: controller.signal },
      );
      if (controller.signal.aborted) {
        return;
      }
      reloadRecoveryRequiredRef.current = false;
      setSelectedNote(note);
      autosaveCoordinator.open({
        identity: context.sourceIdentity,
        vaultRoot: context.vaultRoot,
        path: note.path,
        content: note.content,
        version: note.version,
        eligibility: summary?.readonly ? "read-only" : "ready",
      });
      setTitleDraft(note.title);
      setError(null);
      setStatus(`Reloaded ${note.path}`);
    } catch (currentError) {
      if (controller.signal.aborted) {
        return;
      }
      reloadRecoveryRequiredRef.current = true;
      autosaveCoordinator.open({
        identity: context.sourceIdentity,
        vaultRoot: context.vaultRoot,
        path: context.note.path,
        content: context.savedContent,
        version: context.note.version,
        eligibility: "unavailable",
      });
      if (context.draft !== context.savedContent) {
        autosaveCoordinator.edit(context.draft);
      }
      setSaveState("error");
      setSaveMessage(errorMessage(currentError, "Failed to reload note"));
    } finally {
      if (sourceReadControllerRef.current === controller) {
        sourceReadControllerRef.current = null;
      }
    }
  }

  function requestSourceReload() {
    const snapshot = autosaveCoordinator.getSnapshot();
    if (!selectedNote || !snapshot.vaultRoot) {
      setSaveState("error");
      setSaveMessage("Opened note authority is unavailable. Reload the directory.");
      return;
    }

    const context: ReloadSourceContext = {
      note: selectedNote,
      vaultRoot: snapshot.vaultRoot,
      sourceIdentity: snapshot.sourceIdentity ?? editorSourceIdentity,
      draft: snapshot.draft,
      savedContent: snapshot.baseline,
    };
    requestDraftDiscard("reload the source from disk", () => reloadSelectedSource(context));
  }

  async function setPiChatEnabled(enabled: boolean) {
    const expectedVaultRoot = summary?.vaultRoot;
    if (!expectedVaultRoot) {
      setChatState("error");
      setChatMessage("Opened directory authority is unavailable. Reload Dashboard before updating Pi chat.");
      return;
    }

    if (!enabled) {
      chatRunGenerationRef.current += 1;
      chatAbortController.current?.abort();
      chatAbortController.current = null;
      setChatMessages([]);
      setChatState("idle");
    }

    setIsUpdatingPlugin(true);
    try {
      const response = await fetch("/api/plugins/core.pi-chat/enabled", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, expectedVaultRoot }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      await refreshPlugins();
      setPiAgentStatus(null);
      setChatMessage(enabled ? "Pi chat enabled." : "Pi chat disabled.");
      setChatState("idle");
    } catch (currentError) {
      setChatState("error");
      setChatMessage(errorMessage(currentError, "Failed to update Pi chat"));
    } finally {
      setIsUpdatingPlugin(false);
    }
  }

  async function submitChatPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const prompt = chatPrompt.trim();
    if (!prompt || chatState === "streaming") {
      return;
    }

    const sourceSnapshot = autosaveCoordinator.getSnapshot();
    const expectedVaultRoot = selectedNote
      ? sourceSnapshot.path === selectedNote.path
        ? sourceSnapshot.vaultRoot
        : null
      : (summary?.vaultRoot ?? null);
    if (!expectedVaultRoot) {
      setChatState("error");
      setChatMessage("Opened directory authority is unavailable. Reload Dashboard before prompting Pi.");
      return;
    }

    const abortController = new AbortController();
    const runGeneration = chatRunGenerationRef.current + 1;
    chatRunGenerationRef.current = runGeneration;
    chatAbortController.current = abortController;
    setChatPrompt("");
    setChatState("streaming");
    setChatMessage("Pi is responding…");
    setChatMessages((current) => [
      ...current,
      { role: "user", content: prompt },
      { role: "assistant", content: "" },
    ]);

    try {
      const response = await fetch("/api/agent/prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          selectedNotePath: selectedNote?.path ?? null,
          expectedVaultRoot,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        const text = await response.text();
        if (chatRunGenerationRef.current !== runGeneration) {
          return;
        }
        setChatMessages((current) => {
          const next = [...current];
          const last = next[next.length - 1];
          if (last?.role === "assistant") {
            next[next.length - 1] = { ...last, content: text };
          }
          return next;
        });
        setChatState("idle");
        setChatMessage("Response complete.");
        return;
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        if (chatRunGenerationRef.current !== runGeneration) {
          return;
        }
        setChatMessages((current) => {
          const next = [...current];
          const last = next[next.length - 1];
          if (last?.role === "assistant") {
            next[next.length - 1] = { ...last, content: `${last.content}${chunk}` };
          }
          return next;
        });
      }

      if (chatRunGenerationRef.current === runGeneration) {
        setChatState("idle");
        setChatMessage("Response complete.");
        await refreshPiAgentStatus();
      }
    } catch (currentError) {
      if (chatRunGenerationRef.current !== runGeneration) {
        return;
      }
      if (abortController.signal.aborted) {
        setChatState("idle");
        setChatMessage("Response aborted.");
        return;
      }

      setChatState("error");
      setChatMessage(errorMessage(currentError, "Pi chat failed"));
    } finally {
      if (chatRunGenerationRef.current === runGeneration) {
        chatAbortController.current = null;
      }
    }
  }

  async function abortChatResponse() {
    chatRunGenerationRef.current += 1;
    chatAbortController.current?.abort();
    await fetch("/api/agent/abort", { method: "POST" }).catch(() => undefined);
    setChatState("idle");
    setChatMessage("Response aborted.");
  }

  function toggleSidebar(side: SidebarSide) {
    updateSidebarLayout(
      (current) => ({
        ...current,
        [`${side}Collapsed`]: !current[`${side}Collapsed`],
      }),
      { persist: true },
    );
  }

  function resizeSidebar(side: SidebarSide, width: number, options: { persist?: boolean } = {}) {
    updateSidebarLayout(
      (current) => ({
        ...current,
        [`${side}Width`]: clampSidebarWidth(side, width, current),
      }),
      options,
    );
  }

  function handleResizePointerDown(side: SidebarSide, event: PointerEvent<HTMLButtonElement>) {
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer checks may not create an active pointer capture slot.
    }
    resizePointerRef.current = {
      side,
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: side === "left" ? sidebarLayoutRef.current.leftWidth : sidebarLayoutRef.current.rightWidth,
    };
    setIsSidebarResizing(true);
  }

  function handleResizePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const resizeState = resizePointerRef.current;
    if (!resizeState || resizeState.pointerId !== event.pointerId) {
      return;
    }

    const delta = event.clientX - resizeState.startX;
    const nextWidth =
      resizeState.side === "left"
        ? resizeState.startWidth + delta
        : resizeState.startWidth - delta;
    resizeSidebar(resizeState.side, nextWidth);
  }

  function finishResize(event: PointerEvent<HTMLButtonElement>) {
    const resizeState = resizePointerRef.current;
    if (!resizeState || resizeState.pointerId !== event.pointerId) {
      return;
    }

    resizePointerRef.current = null;
    setIsSidebarResizing(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Capture may be unavailable when tests dispatch pointer events directly.
    }
    void persistSidebarLayout(sidebarLayoutRef.current);
  }

  function handleResizeKeyDown(side: SidebarSide, event: KeyboardEvent<HTMLButtonElement>) {
    const currentWidth =
      side === "left" ? sidebarLayoutRef.current.leftWidth : sidebarLayoutRef.current.rightWidth;
    const direction = side === "left" ? 1 : -1;

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      resizeSidebar(side, currentWidth - 16 * direction, { persist: true });
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      resizeSidebar(side, currentWidth + 16 * direction, { persist: true });
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      resizeSidebar(side, sidebarWidthLimits[side].min, { persist: true });
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      resizeSidebar(side, sidebarWidthLimits[side].max, { persist: true });
    }
  }

  function renderNoteTree(nodes: MarkdownNoteTreeNode[], depth = 0) {
    return nodes.map((node) => {
      const depthStyle = { "--tree-indent": `${depth * 12}px` } as CSSProperties;

      if (node.kind === "directory") {
        const isExpanded = expandedDirectories.has(node.path);
        const groupId = treeGroupId(node.path);
        const DirectoryIcon = isExpanded ? FolderOpen : Folder;

        return (
          <li key={node.path} className="tree-item">
            <button
              type="button"
              className="tree-row directory-row"
              style={depthStyle}
              onClick={() => toggleDirectory(node.path)}
              aria-expanded={isExpanded}
              aria-controls={groupId}
              aria-label={`${isExpanded ? "Collapse" : "Expand"} ${node.name}`}
            >
              <span className="tree-folder-marker" aria-hidden="true">
                <DirectoryIcon className="ui-icon" focusable="false" />
              </span>
              <span className="tree-label" title={node.name}>
                <strong>{node.name}</strong>
              </span>
            </button>
            {isExpanded ? (
              <ul id={groupId} className="file-tree-group">
                {renderNoteTree(node.children, depth + 1)}
              </ul>
            ) : null}
          </li>
        );
      }

      const isSelected = node.path === selectedPath;

      return (
        <li key={node.path} className="tree-item">
          <button
            type="button"
            className={isSelected ? "tree-row file-row active" : "tree-row file-row"}
            style={depthStyle}
            onClick={() => requestNoteSelection(node.path, node.name)}
            aria-current={isSelected ? "true" : undefined}
          >
            <span className="tree-file-marker" aria-hidden="true">
              <FileMarkerIcon />
            </span>
            <span className="tree-label" title={node.name}>
              <strong>{node.name}</strong>
              {isSelected ? <span className="sr-only">Selected note</span> : null}
            </span>
          </button>
        </li>
      );
    });
  }

  function selectSearchResult(result: DashboardSearchResult) {
    requestNoteSelection(result.path, result.title);
  }

  function renderSearchResults() {
    if (searchState === "loading") {
      return <p className="search-empty" role="status" aria-live="polite">Searching…</p>;
    }

    if (searchState === "error") {
      return (
        <p className="search-empty search-error" role="status">
          {searchMessage}
        </p>
      );
    }

    if (searchResults.length === 0) {
      return <p className="search-empty">{searchMessage || "No matching notes."}</p>;
    }

    return (
      <ul className="search-results">
        {searchResults.map((result) => {
          const isSelected = result.path === selectedPath;

          return (
            <li key={result.path}>
              <button
                type="button"
                className={isSelected ? "search-result active" : "search-result"}
                onClick={() => selectSearchResult(result)}
                aria-current={isSelected ? "true" : undefined}
              >
                <span className="search-result-title" title={result.title}>
                  {result.title}
                </span>
                <span className="search-result-path" title={result.path}>
                  {result.path}
                </span>
                {result.snippet ? <span className="search-result-snippet">{result.snippet}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  const FileBrowserElement = isMobileViewport || isIntermediateViewport ? "div" : "aside";
  const ContextPanelElement = isMobileViewport || isIntermediateViewport ? "div" : "aside";
  const isResponsiveOverlayOpen = isMobileDrawerOpen || intermediateOverlay !== null;

  return (
    <div
      className="app-shell"
      style={appShellStyle}
      data-left-collapsed={sidebarLayout.leftCollapsed}
      data-right-collapsed={sidebarLayout.rightCollapsed}
      data-resizing={isSidebarResizing}
      data-readonly={summary?.readonly ?? false}
    >
      <a className="skip-link" href="#dashboard-editor">
        Skip to editor
      </a>
      <button
        ref={intermediateFilesTriggerRef}
        type="button"
        className="intermediate-overlay-trigger intermediate-overlay-trigger-files"
        onClick={() =>
          intermediateOverlay === "files"
            ? closeIntermediateOverlay()
            : openIntermediateOverlay("files")
        }
        onKeyDown={intermediateOverlay === "files" ? handleIntermediateOverlayKeyDown : undefined}
        aria-label={intermediateOverlay === "files" ? "Close Files" : "Open Files"}
        aria-haspopup="dialog"
        aria-expanded={intermediateOverlay === "files"}
        aria-controls="intermediate-files-overlay"
        disabled={intermediateOverlay !== null && intermediateOverlay !== "files"}
        inert={intermediateOverlay !== null && intermediateOverlay !== "files" ? true : undefined}
      >
        <SidebarToggleIcon side="left" collapsed={intermediateOverlay !== "files"} />
      </button>
      <button
        ref={intermediateContextTriggerRef}
        type="button"
        className="intermediate-overlay-trigger intermediate-overlay-trigger-context"
        onClick={() =>
          intermediateOverlay === "context"
            ? closeIntermediateOverlay()
            : openIntermediateOverlay("context")
        }
        onKeyDown={intermediateOverlay === "context" ? handleIntermediateOverlayKeyDown : undefined}
        aria-label={intermediateOverlay === "context" ? "Close Context" : "Open Context"}
        aria-haspopup="dialog"
        aria-expanded={intermediateOverlay === "context"}
        aria-controls="intermediate-context-overlay"
        disabled={intermediateOverlay !== null && intermediateOverlay !== "context"}
        inert={intermediateOverlay !== null && intermediateOverlay !== "context" ? true : undefined}
      >
        <SidebarToggleIcon side="right" collapsed={intermediateOverlay !== "context"} />
      </button>
      <button
        type="button"
        className="intermediate-overlay-scrim"
        data-state={intermediateOverlay ? "open" : "closed"}
        aria-label="Close supporting panel"
        aria-hidden={intermediateOverlay === null}
        disabled={intermediateOverlay === null}
        tabIndex={-1}
        onClick={() => closeIntermediateOverlay()}
      />
      <button
        ref={mobileDrawerTriggerRef}
        type="button"
        className="mobile-drawer-trigger"
        onClick={openMobileDrawer}
        aria-label="Open supporting panels"
        aria-haspopup="dialog"
        aria-expanded={isMobileDrawerOpen}
        aria-controls="mobile-supporting-panels"
        aria-hidden={isMobileDrawerOpen ? true : undefined}
        disabled={isMobileDrawerOpen}
        inert={isMobileDrawerOpen ? true : undefined}
      >
        <Menu className="ui-icon" aria-hidden="true" focusable="false" />
      </button>
      <button
        type="button"
        className="mobile-drawer-scrim"
        data-state={isMobileDrawerOpen ? "open" : "closed"}
        aria-label="Close supporting panels"
        aria-hidden={!isMobileDrawerOpen}
        disabled={!isMobileDrawerOpen}
        tabIndex={-1}
        onClick={() => closeMobileDrawer()}
      />
      <FileBrowserElement
        id={isMobileViewport ? "mobile-supporting-panels" : isIntermediateViewport ? "intermediate-files-overlay" : undefined}
        ref={(element) => {
          fileBrowserRef.current = element;
        }}
        className={sidebarLayout.leftCollapsed ? "file-browser sidebar-collapsed" : "file-browser"}
        aria-label={isMobileViewport ? "Supporting panels" : isIntermediateViewport ? "Files" : "File browser"}
        role={isMobileViewport || isIntermediateViewport ? "dialog" : "complementary"}
        aria-modal={((isMobileViewport && isMobileDrawerOpen) || (isIntermediateViewport && intermediateOverlay === "files")) && !pendingDiscardAction ? true : undefined}
        aria-hidden={isIntermediateViewport && intermediateOverlay !== "files" ? true : undefined}
        data-mobile-open={isMobileDrawerOpen}
        data-mobile-tab={mobileDrawerTab}
        data-intermediate-open={intermediateOverlay === "files"}
        inert={pendingDiscardAction || (isIntermediateViewport && intermediateOverlay !== "files") ? true : undefined}
        onKeyDown={isMobileViewport ? handleMobileDrawerKeyDown : isIntermediateViewport ? handleIntermediateOverlayKeyDown : undefined}
      >
        <div className="intermediate-overlay-header">
          <h2>Files</h2>
        </div>
        <div className="mobile-drawer-header">
          <div role="tablist" aria-label="Supporting panel sections">
            <button
              ref={mobileFilesTabRef}
              type="button"
              role="tab"
              id="mobile-files-tab"
              aria-selected={mobileDrawerTab === "files"}
              aria-controls="mobile-files-panel"
              tabIndex={mobileDrawerTab === "files" ? 0 : -1}
              data-state={mobileDrawerTab === "files" ? "active" : "inactive"}
              onClick={() => selectMobileDrawerTab("files")}
              onKeyDown={handleMobileTabKeyDown}
            >
              Files
            </button>
            <button
              ref={mobileContextTabRef}
              type="button"
              role="tab"
              id="mobile-context-tab"
              aria-selected={mobileDrawerTab === "context"}
              aria-controls="mobile-context-panel"
              tabIndex={mobileDrawerTab === "context" ? 0 : -1}
              data-state={mobileDrawerTab === "context" ? "active" : "inactive"}
              onClick={() => selectMobileDrawerTab("context")}
              onKeyDown={handleMobileTabKeyDown}
            >
              Context
            </button>
          </div>
          <button type="button" onClick={() => closeMobileDrawer()} aria-label="Close supporting panels">
            <X className="ui-icon" aria-hidden="true" focusable="false" />
          </button>
        </div>
        <div
          id={isMobileViewport ? "mobile-files-panel" : undefined}
          role={isMobileViewport ? "tabpanel" : undefined}
          aria-labelledby={isMobileViewport ? "mobile-files-tab" : undefined}
          hidden={isMobileViewport && mobileDrawerTab !== "files"}
          className="mobile-files-panel"
        >
        <button
          type="button"
          className="sidebar-toggle sidebar-toggle-persistent sidebar-toggle-left"
          onClick={() => toggleSidebar("left")}
          aria-label={
            sidebarLayout.leftCollapsed ? "Expand file browser" : "Collapse file browser"
          }
          aria-expanded={!sidebarLayout.leftCollapsed}
        >
          <SidebarToggleIcon side="left" collapsed={sidebarLayout.leftCollapsed} />
        </button>
        {sidebarLayout.leftCollapsed && !isMobileViewport && !isIntermediateViewport ? (
          <div className="sidebar-rail sidebar-rail-left" aria-label="Collapsed file browser controls">
            <IconButton
              ref={settingsButtonRef}
              className="settings-trigger"
              onClick={openSettings}
              label="Open settings"
              size={isMobileViewport ? "touch" : "toolbar"}
              aria-haspopup="dialog"
              aria-expanded={isSettingsOpen}
              aria-controls="settings-dialog"
            >
              <Settings2 className="ui-icon" aria-hidden="true" focusable="false" />
            </IconButton>
          </div>
        ) : (
          <div className="sidebar-content">
            <div className="brand">
              <strong>Dashboard</strong>
              <IconButton
                ref={settingsButtonRef}
                className="settings-trigger"
                onClick={openSettings}
                label="Open settings"
                size={isMobileViewport ? "touch" : "toolbar"}
                aria-haspopup="dialog"
                aria-expanded={isSettingsOpen}
                aria-controls="settings-dialog"
              >
                <Settings2 className="ui-icon" aria-hidden="true" focusable="false" />
              </IconButton>
            </div>

            <TextField
              id="file-search"
              className="search"
              label="Search Files"
              name="file-search"
              type="search"
              autoComplete="off"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search notes…"
              aria-invalid={searchState === "error" || undefined}
              aria-describedby={searchMessage ? "file-search-status" : undefined}
            />
            <div id="file-search-status" className="sr-only" aria-live="polite">
              {searchMessage}
            </div>

            <section className="tree-section">
              <div className="section-heading">
                <h2>{isSearching ? "Search Results" : "Markdown Files"}</h2>
                <Button variant="secondary" size="toolbar" onClick={() => requestDraftDiscard("refresh the file list", () => refresh())}>
                  <RefreshCw className="ui-icon" aria-hidden="true" focusable="false" />
                  Refresh
                </Button>
              </div>
              {isSearching ? (
                <nav className="file-tree" aria-label="Search results" aria-busy={searchState === "loading"}>
                  {renderSearchResults()}
                </nav>
              ) : (
                <nav className="file-tree" aria-label="Markdown notes">
                  <ul className="file-tree-root">{renderNoteTree(noteTree)}</ul>
                </nav>
              )}
            </section>
          </div>
        )}
        {!sidebarLayout.leftCollapsed && !isMobileViewport && !isIntermediateViewport ? (
          <button
            type="button"
            className="sidebar-resize-handle sidebar-resize-handle-left"
            aria-label="Resize file browser"
            role="separator"
            aria-orientation="vertical"
            aria-valuemin={sidebarWidthLimits.left.min}
            aria-valuemax={sidebarWidthLimits.left.max}
            aria-valuenow={sidebarLayout.leftWidth}
            onPointerDown={(event) => handleResizePointerDown("left", event)}
            onPointerMove={handleResizePointerMove}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
            onKeyDown={(event) => handleResizeKeyDown("left", event)}
          />
        ) : null}
        </div>
      </FileBrowserElement>

      <main
        id="dashboard-editor"
        className="editor-shell"
        tabIndex={-1}
        inert={isResponsiveOverlayOpen ? true : undefined}
      >
        <h1 className="sr-only">Dashboard Markdown editor</h1>
        {error ? (
          <div className="error-banner" role="alert">
            {error}
          </div>
        ) : null}

        <section className="editor-wrap" aria-label="Markdown editor">
          <div
            className="document"
            style={{ "--editor-text-inset": `${editorTextInset}px` } as CSSProperties}
          >
            {selectedNote ? (
              <form className="title-form" onSubmit={handleTitleSubmit}>
                <label className="sr-only" htmlFor="note-title-input">
                  Note title
                </label>
                <textarea
                  id="note-title-input"
                  ref={titleInputRef}
                  className="title-input"
                  rows={1}
                  value={titleDraft}
                  title={selectedNote.title}
                  aria-describedby={renameMessage ? "note-title-message" : undefined}
                  onChange={handleTitleDraftChange}
                  onKeyDown={handleTitleKeyDown}
                  disabled={renameState === "renaming" || saveState === "saving"}
                />
                <div className="title-actions">
                  <Button
                    type="submit"
                    variant="primary"
                    size="toolbar"
                    pending={renameState === "renaming"}
                    pendingLabel="Renaming…"
                    disabled={
                      !hasTitleChanges || renameState === "renaming" || saveState === "saving"
                    }
                  >
                    Rename
                  </Button>
                  <Button
                    variant="secondary"
                    size="toolbar"
                    onClick={cancelTitleRename}
                    disabled={
                      !hasTitleChanges || renameState === "renaming" || saveState === "saving"
                    }
                  >
                    Cancel
                  </Button>
                </div>
                {renameMessage ? (
                  <div
                    id="note-title-message"
                    className={
                      renameState === "error"
                        ? "title-message title-message-error"
                        : "title-message"
                    }
                    role={renameState === "error" ? "alert" : "status"}
                  >
                    {renameMessage}
                  </div>
                ) : null}
              </form>
            ) : (
              <div className="page-title">Dashboard</div>
            )}
            <div className="metadata-line" aria-label="Note metadata">
              <span>{summary?.readonly ? "read-only" : "read-write"}</span>
              <span>{summary ? `${summary.notes} notes` : "no directory"}</span>
            </div>
            {selectedNote ? (
              <MarkdownEditor
                value={draft}
                onChange={handleDraftChange}
                sourceIdentity={editorSourceIdentity}
                onFlush={() => void flushDraft()}
                canFlush={hasUnsavedChanges && !summary?.readonly && saveState !== "conflict"}
                status={editorStatus}
                message={saveMessage || readonlySaveMessage}
                onRetry={saveState === "error" ? () => void retrySaveRecovery() : undefined}
                onReload={saveState === "conflict" ? requestSourceReload : undefined}
                resolveWikilink={(wikilink) => resolveCompleteNoteWikilink(wikilink, notes)}
                onOpenWikilink={(path) => {
                  const note = notes.find((candidate) => candidate.path === path);
                  requestNoteSelection(path, note?.title ?? path);
                }}
                wikilinkResolutionKey={wikilinkResolutionKey}
                onTextInsetChange={setEditorTextInset}
              />
            ) : (
              <div className="markdown-editor markdown-editor-empty" aria-label="Markdown editor">
                No note selected
              </div>
            )}
          </div>
        </section>

        <footer className="status-row" aria-live="polite">
          <span>{status}</span>
          {summary ? <code>{summary.vaultRoot}</code> : null}
        </footer>
      </main>

      {(() => {
        const contextPanel = (
      <ContextPanelElement
        id={isMobileViewport ? "mobile-context-panel" : isIntermediateViewport ? "intermediate-context-overlay" : undefined}
        ref={(element) => {
          contextPanelRef.current = element;
        }}
        className={sidebarLayout.rightCollapsed ? "rightbar sidebar-collapsed" : "rightbar"}
        aria-label={isIntermediateViewport ? "Context" : "Note properties"}
        role={isMobileViewport ? "tabpanel" : isIntermediateViewport ? "dialog" : "complementary"}
        aria-modal={isIntermediateViewport && intermediateOverlay === "context" && !pendingDiscardAction ? true : undefined}
        aria-labelledby={isMobileViewport ? "mobile-context-tab" : undefined}
        hidden={isMobileViewport && (!isMobileDrawerOpen || mobileDrawerTab !== "context")}
        aria-hidden={isIntermediateViewport && intermediateOverlay !== "context" ? true : undefined}
        data-mobile-open={isMobileDrawerOpen}
        data-intermediate-open={intermediateOverlay === "context"}
        inert={pendingDiscardAction || (isIntermediateViewport && intermediateOverlay !== "context") ? true : undefined}
        onKeyDown={isMobileViewport ? handleMobileDrawerKeyDown : isIntermediateViewport ? handleIntermediateOverlayKeyDown : undefined}
      >
        <div className="intermediate-overlay-header">
          <h2>Context</h2>
        </div>
        <button
          type="button"
          className="sidebar-toggle sidebar-toggle-persistent sidebar-toggle-right"
          onClick={() => toggleSidebar("right")}
          aria-label={
            sidebarLayout.rightCollapsed ? "Expand note properties" : "Collapse note properties"
          }
          aria-expanded={!sidebarLayout.rightCollapsed}
        >
          <SidebarToggleIcon side="right" collapsed={sidebarLayout.rightCollapsed} />
        </button>
        {!sidebarLayout.rightCollapsed || isMobileViewport || isIntermediateViewport ? (
          <div className="sidebar-content">
            <div className="rightbar-header">
              <h2>Context</h2>
            </div>

            <section className="panel">
              <h2>Properties</h2>

              <div className="property-group" aria-labelledby="note-yaml-properties-heading">
                <h3 id="note-yaml-properties-heading">Note YAML</h3>
                {selectedYamlParseError ? (
                  <div className="property property-error" role="status">
                    <span>YAML error</span>
                    <span className="property-value">{selectedYamlParseError}</span>
                  </div>
                ) : null}
                {!selectedYamlParseError && selectedYamlProperties.length ? (
                  selectedYamlProperties.map((property) => (
                    <div className="property" key={`${property.name}-${formatYamlPropertyValue(property.value)}`}>
                      <span>{property.name}</span>
                      <span className="property-value">{formatYamlPropertyValue(property.value)}</span>
                    </div>
                  ))
                ) : null}
                {!selectedYamlParseError && selectedNote && selectedYamlProperties.length === 0 ? (
                  <p className="property-empty">No YAML properties</p>
                ) : null}
                {!selectedNote ? <p className="property-empty">No note selected</p> : null}
              </div>
            </section>
            {isPiChatEnabled ? (
              <section className="panel pi-chat-panel" aria-labelledby="pi-chat-heading">
                <div className="pi-chat-header">
                  <h2 id="pi-chat-heading">Pi Chat</h2>
                  {chatState === "streaming" ? (
                    <Button
                      variant="secondary"
                      size="toolbar"
                      onClick={() => void abortChatResponse()}
                    >
                      <CircleStop className="ui-icon" aria-hidden="true" focusable="false" />
                      Abort
                    </Button>
                  ) : null}
                </div>

                <div
                  className={
                    piAgentStatus?.available === false
                      ? "pi-chat-status pi-chat-status-unavailable"
                      : "pi-chat-status"
                  }
                  role="status"
                >
                  {piAgentStatus?.available === false
                    ? piAgentStatus.message
                    : selectedNote
                      ? `Context: saved file ${selectedNote.path}${hasUnsavedChanges ? "; unsaved edits are not sent" : ""}`
                      : "No selected note"}
                </div>

                <div className="pi-chat-transcript" aria-live="polite" ref={chatTranscriptRef}>
                  {chatMessages.length ? (
                    chatMessages.map((message, index) => (
                      <div className={`chat-message chat-message-${message.role}`} key={`${message.role}-${index}`}>
                        <span>{message.role === "user" ? "You" : "Pi"}</span>
                        <p>{message.content || (message.role === "assistant" ? "…" : "")}</p>
                      </div>
                    ))
                  ) : (
                    <p className="pi-chat-empty">Ask about the current note or local Markdown workspace.</p>
                  )}
                </div>

                <form className="pi-chat-form" onSubmit={submitChatPrompt}>
                  <Textarea
                    id="pi-chat-prompt"
                    name="pi-chat-prompt"
                    autoComplete="off"
                    label="Pi chat prompt"
                    visuallyHiddenLabel
                    fieldClassName="pi-chat-prompt-field"
                    rows={3}
                    value={chatPrompt}
                    onChange={(event) => setChatPrompt(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) {
                        return;
                      }

                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }}
                    placeholder={piAgentStatus?.available === false ? "Pi unavailable…" : "Ask Pi…"}
                    disabled={chatState === "streaming" || piAgentStatus?.available === false}
                  />
                  <IconButton
                    type="submit"
                    className="pi-chat-send"
                    label="Send"
                    size={isMobileViewport ? "touch" : "toolbar"}
                    disabled={!chatPrompt.trim() || chatState === "streaming" || piAgentStatus?.available === false}
                  >
                    <SendHorizontal className="ui-icon" aria-hidden="true" focusable="false" />
                  </IconButton>
                </form>
                {chatMessage ? (
                  <p
                    className={chatState === "error" ? "pi-chat-message pi-chat-error" : "pi-chat-message"}
                    role={chatState === "error" ? "alert" : "status"}
                  >
                    {chatMessage}
                  </p>
                ) : null}
              </section>
            ) : null}
          </div>
        ) : null}
        {!sidebarLayout.rightCollapsed && !isMobileViewport && !isIntermediateViewport ? (
          <button
            type="button"
            className="sidebar-resize-handle sidebar-resize-handle-right"
            aria-label="Resize note properties"
            role="separator"
            aria-orientation="vertical"
            aria-valuemin={sidebarWidthLimits.right.min}
            aria-valuemax={sidebarWidthLimits.right.max}
            aria-valuenow={sidebarLayout.rightWidth}
            onPointerDown={(event) => handleResizePointerDown("right", event)}
            onPointerMove={handleResizePointerMove}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
            onKeyDown={(event) => handleResizeKeyDown("right", event)}
          />
        ) : null}
      </ContextPanelElement>
        );

        if (isMobileViewport) {
          return fileBrowserRef.current ? createPortal(contextPanel, fileBrowserRef.current) : null;
        }

        return contextPanel;
      })()}

      {isSettingsOpen ? (
        <div className="modal-backdrop">
          <div
            id="settings-dialog"
            ref={settingsDialogRef}
            className="settings-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-dialog-title"
            aria-describedby="settings-dialog-description"
            tabIndex={-1}
            onKeyDown={handleSettingsDialogKeyDown}
          >
            <div className="dialog-header">
              <div className="dialog-title-group">
                <h2 id="settings-dialog-title">Settings</h2>
                <p id="settings-dialog-description" className="sr-only">
                  View local Dashboard settings and change the active directory.
                </p>
              </div>
              <IconButton
                className="dialog-close"
                onClick={closeSettings}
                label="Close settings"
                size={isMobileViewport ? "touch" : "toolbar"}
              >
                <X className="ui-icon" aria-hidden="true" focusable="false" />
              </IconButton>
            </div>

            <div className="settings-list">
              {settingsRows.map((row) => (
                <div className="settings-row" key={row.label}>
                  <span>{row.label}</span>
                  <code className="settings-value" title={row.value}>
                    {row.value}
                  </code>
                </div>
              ))}
            </div>

            <div className="settings-list settings-plugin-list" aria-label="Core plugins">
              <div className="settings-row">
                <span>Pi Chat</span>
                <Button
                  variant="secondary"
                  size="toolbar"
                  onClick={() => void setPiChatEnabled(!isPiChatEnabled)}
                  disabled={isUpdatingPlugin || !piChatPlugin}
                  pending={isUpdatingPlugin}
                  pendingLabel="Updating…"
                  aria-pressed={isPiChatEnabled}
                >
                  {isPiChatEnabled ? "Enabled" : "Disabled"}
                </Button>
              </div>
            </div>

            <div className="settings-actions">
              <Button
                variant="primary"
                size="toolbar"
                onClick={(event) => openDirectoryBrowser(event.currentTarget)}
                disabled={!summary}
                aria-haspopup="dialog"
                aria-expanded={isDirectoryBrowserOpen}
                aria-controls="directory-browser-dialog"
              >
                Choose Directory
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {isDirectoryBrowserOpen ? (
        <div className="modal-backdrop">
          <div
            id="directory-browser-dialog"
            ref={directoryDialogRef}
            className="directory-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="directory-dialog-title"
            aria-describedby="directory-dialog-description"
            tabIndex={-1}
            onKeyDown={handleDirectoryDialogKeyDown}
          >
            <div className="dialog-header">
              <div className="dialog-title-group">
                <h2 id="directory-dialog-title">Choose Directory</h2>
                <p id="directory-dialog-description" className="sr-only">
                  Browse local directories and confirm the directory that should become active.
                </p>
              </div>
              <IconButton
                className="dialog-close"
                onClick={() => closeDirectoryBrowser()}
                disabled={isConfirmingDirectory}
                label="Close directory browser"
                size={isMobileViewport ? "touch" : "toolbar"}
              >
                <X className="ui-icon" aria-hidden="true" focusable="false" />
              </IconButton>
            </div>

            <div className="directory-current">
              <span>Browsing</span>
              <code title={directoryBrowser?.path}>
                {directoryBrowser?.path ?? summary?.vaultRoot ?? "Loading directory…"}
              </code>
            </div>

            <div className="directory-toolbar">
              <Button
                variant="secondary"
                size="toolbar"
                onClick={() => {
                  if (directoryBrowser?.parentPath) {
                    void browseDirectory(directoryBrowser.parentPath);
                  }
                }}
                disabled={
                  !directoryBrowser?.parentPath ||
                  isDirectoryBrowserLoading ||
                  isConfirmingDirectory
                }
              >
                Parent Directory
              </Button>
              <span className="directory-browser-counts" aria-live="polite">
                {isDirectoryBrowserLoading
                  ? "Loading…"
                  : `${directoryCounts.directories} directories, ${directoryCounts.markdownFiles} Markdown files`}
              </span>
            </div>

            <div className="directory-list" aria-busy={isDirectoryBrowserLoading}>
              {directoryBrowser?.entries.length === 0 && !isDirectoryBrowserLoading ? (
                <p className="directory-empty">No entries found.</p>
              ) : null}
              {!directoryBrowser && isDirectoryBrowserLoading ? (
                <p className="directory-empty">Loading directory…</p>
              ) : null}
              {directoryBrowser ? (
                <ul aria-label="Directory contents">
                  {directoryBrowser.entries.map((entry) => (
                    <li key={entry.path}>
                      {entry.kind === "directory" ? (
                        <button
                          type="button"
                          className="directory-entry"
                          onClick={() => void browseDirectory(entry.path)}
                          disabled={isDirectoryBrowserLoading || isConfirmingDirectory}
                        >
                          <span className="entry-kind" aria-hidden="true">
                            <Folder className="ui-icon" focusable="false" />
                          </span>
                          <span>
                            <strong>{entry.name}</strong>
                            <small>{entry.path}</small>
                          </span>
                        </button>
                      ) : (
                        <div className="directory-entry directory-entry-file">
                          <span className="entry-kind" aria-hidden="true">
                            {entry.isMarkdown ? (
                              <FileText className="ui-icon" focusable="false" />
                            ) : (
                              <File className="ui-icon" focusable="false" />
                            )}
                          </span>
                          <span>
                            <strong>{entry.name}</strong>
                            <small>{entry.isMarkdown ? "Markdown file" : entry.path}</small>
                          </span>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {directoryBrowserError ? (
              <div className="directory-error" role="alert">
                {directoryBrowserError}
              </div>
            ) : null}

            <div className="dialog-actions">
              <Button
                variant="secondary"
                size="toolbar"
                onClick={() => closeDirectoryBrowser()}
                disabled={isConfirmingDirectory}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="toolbar"
                onClick={confirmBrowsedDirectory}
                disabled={!directoryBrowser || isDirectoryBrowserLoading || isConfirmingDirectory}
                pending={isConfirmingDirectory}
                pendingLabel="Confirming…"
              >
                Use Directory
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {pendingDiscardAction ? (
        <div className="modal-backdrop">
          <div
            ref={discardDialogRef}
            className="discard-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="discard-dialog-title"
            aria-describedby="discard-dialog-description"
            tabIndex={-1}
            onKeyDown={handleDiscardDialogKeyDown}
          >
            <h2 id="discard-dialog-title">Unsaved Changes</h2>
            <p id="discard-dialog-description">
              Discard your current draft to {pendingDiscardAction.actionLabel}?
            </p>
            <div className="dialog-actions">
              <Button variant="secondary" size="toolbar" onClick={cancelPendingDiscard}>
                Keep Editing
              </Button>
              <Button
                variant="danger"
                size="toolbar"
                onClick={() => void discardDraftAndRunPendingAction()}
              >
                Discard Changes
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
