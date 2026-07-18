import { constants as fsConstants, promises as fs } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { isMap, isScalar, parseDocument } from "yaml";

export * from "./markdown-note-tree.js";

export interface NoteSummary {
  path: string;
  title: string;
  updatedAt: string;
}

export type MarkdownNoteYamlValue =
  | string
  | number
  | boolean
  | null
  | MarkdownNoteYamlValue[]
  | { [key: string]: MarkdownNoteYamlValue };

export interface MarkdownNoteYamlProperty {
  name: string;
  value: MarkdownNoteYamlValue;
}

export interface MarkdownNote extends NoteSummary {
  content: string;
  version: string;
  yamlProperties: MarkdownNoteYamlProperty[];
  yamlParseError: string | null;
}

export class MarkdownNoteVersionConflictError extends Error {
  readonly code = "note_version_conflict";

  constructor(
    readonly expectedVersion: string,
    readonly currentVersion: string,
  ) {
    super("Note changed on disk");
    this.name = "MarkdownNoteVersionConflictError";
  }
}

export interface VaultSummary {
  vaultRoot: string;
  notes: number;
  readonly: boolean;
  appState: DashboardAppStatePaths;
}

export interface DashboardAppStatePaths {
  directoryPath: string;
  configPath: string;
  indexDatabasePath: string;
}

export interface DashboardAppConfig {
  version: number;
  layout?: DashboardLayoutConfig;
  plugins?: Record<string, DashboardPluginConfig>;
  [key: string]: unknown;
}

export interface DashboardLayoutConfig {
  sidebars?: Partial<DashboardSidebarLayoutConfig>;
  [key: string]: unknown;
}

export interface DashboardSidebarLayoutConfig {
  leftWidth: number;
  rightWidth: number;
  leftCollapsed: boolean;
  rightCollapsed: boolean;
}

export interface DashboardPluginConfig {
  enabled?: boolean;
  [key: string]: unknown;
}

export interface DashboardPluginConfigManifest {
  id: string;
  defaultEnabled: boolean;
}

export interface DashboardPluginState {
  id: string;
  enabled: boolean;
}

interface LoadDashboardAppConfigOptions {
  createIfMissing?: boolean;
}

export interface DashboardIndexedFile {
  path: string;
  title: string;
  sizeBytes: number;
  mtimeMs: number;
  mtimeIso: string;
  contentHash: string;
  indexedAt: string;
}

export interface DashboardSearchResult {
  path: string;
  title: string;
  snippet: string | null;
  mtimeIso: string;
}

export interface DirectoryBrowseEntry {
  name: string;
  path: string;
  kind: "directory" | "file";
  isMarkdown: boolean;
}

export interface DirectoryBrowseResult {
  path: string;
  parentPath: string | null;
  entries: DirectoryBrowseEntry[];
}

export async function validateReadableDirectory(
  directoryPath: string,
  label = "Directory path",
): Promise<string> {
  const resolvedRoot = path.resolve(directoryPath);
  const stat = await fs.stat(resolvedRoot);

  if (!stat.isDirectory()) {
    throw new Error(`${label} must be a directory`);
  }

  await fs.access(resolvedRoot, fsConstants.R_OK | fsConstants.X_OK);
  return resolvedRoot;
}

export async function validateVaultRoot(vaultRoot: string): Promise<string> {
  return validateReadableDirectory(vaultRoot, "Vault path");
}

export async function browseDirectory(directoryPath: string): Promise<DirectoryBrowseResult> {
  const resolvedPath = await validateReadableDirectory(directoryPath);
  const parentPath = path.dirname(resolvedPath);
  const entries = await fs.readdir(resolvedPath, { withFileTypes: true });

  return {
    path: resolvedPath,
    parentPath: parentPath === resolvedPath ? null : parentPath,
    entries: entries
      .flatMap((entry): DirectoryBrowseEntry[] => {
        if (entry.name === DASHBOARD_APP_STATE_DIRECTORY_NAME) {
          return [];
        }

        const absolutePath = path.join(resolvedPath, entry.name);

        if (entry.isDirectory()) {
          return [
            {
              name: entry.name,
              path: absolutePath,
              kind: "directory",
              isMarkdown: false,
            },
          ];
        }

        if (entry.isFile()) {
          return [
            {
              name: entry.name,
              path: absolutePath,
              kind: "file",
              isMarkdown: isMarkdownFile(entry.name),
            },
          ];
        }

        return [];
      })
      .sort((a, b) => {
        if (a.kind !== b.kind) {
          return a.kind === "directory" ? -1 : 1;
        }

        return a.name.localeCompare(b.name);
      }),
  };
}

export function resolveVaultPath(vaultRoot: string, relativePath = "."): string {
  const root = path.resolve(vaultRoot);
  const candidate = path.resolve(root, relativePath);
  const relative = path.relative(root, candidate);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Path escapes vault root: ${relativePath}`);
  }

  return candidate;
}

export const DASHBOARD_APP_STATE_DIRECTORY_NAME = ".dashboard";
export const DASHBOARD_CONFIG_FILE_NAME = "config.json";
export const DASHBOARD_INDEX_DATABASE_FILE_NAME = "index.sqlite";

export const DASHBOARD_DEFAULT_SIDEBAR_LAYOUT: DashboardSidebarLayoutConfig = {
  leftWidth: 320,
  rightWidth: 320,
  leftCollapsed: false,
  rightCollapsed: false,
};

export const DASHBOARD_SIDEBAR_WIDTH_LIMITS = {
  left: { min: 260, max: 480 },
  right: { min: 260, max: 480 },
} as const;

const defaultDashboardAppConfig: DashboardAppConfig = {
  version: 1,
};

function isDashboardAppStateRelativePath(relativePath: string): boolean {
  const normalizedPath = path.normalize(relativePath).replace(/\\/g, "/");
  const withoutCurrentDirectory = normalizedPath.replace(/^\.\/+/, "");

  return (
    withoutCurrentDirectory === DASHBOARD_APP_STATE_DIRECTORY_NAME ||
    withoutCurrentDirectory.startsWith(`${DASHBOARD_APP_STATE_DIRECTORY_NAME}/`)
  );
}

export function resolveDashboardAppStatePath(vaultRoot: string, relativePath = "."): string {
  const appStateDirectoryPath = resolveVaultPath(vaultRoot, DASHBOARD_APP_STATE_DIRECTORY_NAME);
  const candidate = path.resolve(appStateDirectoryPath, relativePath);
  const relative = path.relative(appStateDirectoryPath, candidate);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Path escapes Dashboard app state: ${relativePath}`);
  }

  return candidate;
}

export function getDashboardAppStatePaths(
  vaultRoot: string,
  relativePath = ".",
): DashboardAppStatePaths {
  resolveDashboardAppStatePath(vaultRoot, relativePath);

  return {
    directoryPath: resolveDashboardAppStatePath(vaultRoot),
    configPath: resolveDashboardAppStatePath(vaultRoot, DASHBOARD_CONFIG_FILE_NAME),
    indexDatabasePath: resolveDashboardAppStatePath(vaultRoot, DASHBOARD_INDEX_DATABASE_FILE_NAME),
  };
}

async function lstatIfExists(filePath: string): Promise<Awaited<ReturnType<typeof fs.lstat>> | null> {
  try {
    return await fs.lstat(filePath);
  } catch (error) {
    const filesystemError = error as NodeJS.ErrnoException;
    if (filesystemError.code === "ENOENT") {
      return null;
    }

    throw error;
  }
}

function assertRealPathContained(rootRealPath: string, candidateRealPath: string, label: string): void {
  const relative = path.relative(rootRealPath, candidateRealPath);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`${label} must stay inside the vault root`);
  }
}

function isRealPathInsideDirectory(directoryRealPath: string, candidateRealPath: string): boolean {
  const relative = path.relative(directoryRealPath, candidateRealPath);

  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

async function ensureDashboardAppStateDirectory(vaultRoot: string): Promise<DashboardAppStatePaths> {
  const paths = getDashboardAppStatePaths(vaultRoot);
  const existingDirectory = await lstatIfExists(paths.directoryPath);

  if (existingDirectory?.isSymbolicLink()) {
    throw new Error("Dashboard app state directory cannot be a symlink");
  }

  if (existingDirectory && !existingDirectory.isDirectory()) {
    throw new Error("Dashboard app state path must be a directory");
  }

  if (!existingDirectory) {
    await fs.mkdir(paths.directoryPath);
  }

  const [rootRealPath, appStateRealPath] = await Promise.all([
    fs.realpath(resolveVaultPath(vaultRoot)),
    fs.realpath(paths.directoryPath),
  ]);
  assertRealPathContained(rootRealPath, appStateRealPath, "Dashboard app state directory");

  return paths;
}

export async function loadDashboardAppConfig(
  vaultRoot: string,
  options: LoadDashboardAppConfigOptions = {},
): Promise<DashboardAppConfig> {
  const createIfMissing = options.createIfMissing ?? true;
  const paths = createIfMissing
    ? await ensureDashboardAppStateDirectory(vaultRoot)
    : getDashboardAppStatePaths(vaultRoot);

  if (!createIfMissing) {
    const existingDirectory = await lstatIfExists(paths.directoryPath);

    if (!existingDirectory) {
      return { ...defaultDashboardAppConfig };
    }

    if (existingDirectory.isSymbolicLink()) {
      throw new Error("Dashboard app state directory cannot be a symlink");
    }

    if (!existingDirectory.isDirectory()) {
      throw new Error("Dashboard app state path must be a directory");
    }

    const [rootRealPath, appStateRealPath] = await Promise.all([
      fs.realpath(resolveVaultPath(vaultRoot)),
      fs.realpath(paths.directoryPath),
    ]);
    assertRealPathContained(rootRealPath, appStateRealPath, "Dashboard app state directory");
  }

  const existingConfig = await lstatIfExists(paths.configPath);

  if (existingConfig?.isSymbolicLink()) {
    throw new Error("Dashboard app config cannot be a symlink");
  }

  if (existingConfig && !existingConfig.isFile()) {
    throw new Error("Dashboard app config path must be a file");
  }

  if (existingConfig && existingConfig.nlink !== 1) {
    throw new Error("Dashboard app config cannot be a hard link");
  }

  if (!existingConfig && !createIfMissing) {
    return { ...defaultDashboardAppConfig };
  }

  if (!existingConfig) {
    await fs.writeFile(
      paths.configPath,
      `${JSON.stringify(defaultDashboardAppConfig, null, 2)}\n`,
      "utf8",
    );
    return { ...defaultDashboardAppConfig };
  }

  const rawConfig = await fs.readFile(paths.configPath, "utf8");
  const parsed = JSON.parse(rawConfig) as unknown;

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Dashboard app config must be a JSON object");
  }

  const config = parsed as DashboardAppConfig;
  if (typeof config.version !== "number") {
    throw new Error("Dashboard app config must include a numeric version");
  }

  return config;
}

async function writeDashboardAppConfig(
  vaultRoot: string,
  config: DashboardAppConfig,
): Promise<DashboardAppConfig> {
  const paths = await ensureDashboardAppStateDirectory(vaultRoot);
  const existingConfig = await lstatIfExists(paths.configPath);

  if (existingConfig?.isSymbolicLink()) {
    throw new Error("Dashboard app config cannot be a symlink");
  }

  if (existingConfig && !existingConfig.isFile()) {
    throw new Error("Dashboard app config path must be a file");
  }

  if (existingConfig && existingConfig.nlink !== 1) {
    throw new Error("Dashboard app config cannot be a hard link");
  }

  await fs.writeFile(paths.configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  return config;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(Math.max(Math.round(value), min), max);
}

export function normalizeDashboardSidebarLayout(
  input: unknown,
): DashboardSidebarLayoutConfig {
  const candidate = input && typeof input === "object" && !Array.isArray(input)
    ? (input as Partial<DashboardSidebarLayoutConfig>)
    : {};

  return {
    leftWidth: clampNumber(
      candidate.leftWidth,
      DASHBOARD_SIDEBAR_WIDTH_LIMITS.left.min,
      DASHBOARD_SIDEBAR_WIDTH_LIMITS.left.max,
      DASHBOARD_DEFAULT_SIDEBAR_LAYOUT.leftWidth,
    ),
    rightWidth: clampNumber(
      candidate.rightWidth,
      DASHBOARD_SIDEBAR_WIDTH_LIMITS.right.min,
      DASHBOARD_SIDEBAR_WIDTH_LIMITS.right.max,
      DASHBOARD_DEFAULT_SIDEBAR_LAYOUT.rightWidth,
    ),
    leftCollapsed:
      typeof candidate.leftCollapsed === "boolean"
        ? candidate.leftCollapsed
        : DASHBOARD_DEFAULT_SIDEBAR_LAYOUT.leftCollapsed,
    rightCollapsed:
      typeof candidate.rightCollapsed === "boolean"
        ? candidate.rightCollapsed
        : DASHBOARD_DEFAULT_SIDEBAR_LAYOUT.rightCollapsed,
  };
}

export async function getDashboardSidebarLayout(
  vaultRoot: string,
  options: LoadDashboardAppConfigOptions = {},
): Promise<DashboardSidebarLayoutConfig> {
  const config = await loadDashboardAppConfig(vaultRoot, options);
  return normalizeDashboardSidebarLayout(config.layout?.sidebars);
}

export async function setDashboardSidebarLayout(
  vaultRoot: string,
  layout: unknown,
): Promise<DashboardSidebarLayoutConfig> {
  const config = await loadDashboardAppConfig(vaultRoot);
  const sidebars = normalizeDashboardSidebarLayout(layout);

  await writeDashboardAppConfig(vaultRoot, {
    ...config,
    layout: {
      ...(config.layout ?? {}),
      sidebars,
    },
  });

  return sidebars;
}

function pluginEnabledFromConfig(
  config: DashboardAppConfig,
  manifest: DashboardPluginConfigManifest,
): boolean {
  const pluginConfig = config.plugins?.[manifest.id];

  if (typeof pluginConfig?.enabled === "boolean") {
    return pluginConfig.enabled;
  }

  return manifest.defaultEnabled;
}

export async function resolveDashboardPluginStates(
  vaultRoot: string,
  manifests: DashboardPluginConfigManifest[],
  options: LoadDashboardAppConfigOptions = {},
): Promise<DashboardPluginState[]> {
  const config = await loadDashboardAppConfig(vaultRoot, options);

  return manifests.map((manifest) => ({
    id: manifest.id,
    enabled: pluginEnabledFromConfig(config, manifest),
  }));
}

export async function isDashboardPluginEnabled(
  vaultRoot: string,
  manifest: DashboardPluginConfigManifest,
  options: LoadDashboardAppConfigOptions = {},
): Promise<boolean> {
  const config = await loadDashboardAppConfig(vaultRoot, options);
  return pluginEnabledFromConfig(config, manifest);
}

export async function setDashboardPluginEnabled(
  vaultRoot: string,
  pluginId: string,
  enabled: boolean,
): Promise<DashboardAppConfig> {
  const config = await loadDashboardAppConfig(vaultRoot);
  const plugins = { ...(config.plugins ?? {}) };
  plugins[pluginId] = {
    ...(plugins[pluginId] ?? {}),
    enabled,
  };

  return writeDashboardAppConfig(vaultRoot, {
    ...config,
    plugins,
  });
}

function initializeDashboardIndexDatabase(database: DatabaseSync): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS dashboard_index_metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS dashboard_markdown_files (
      path TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      mtime_ms REAL NOT NULL,
      mtime_iso TEXT NOT NULL,
      content_hash TEXT NOT NULL,
      indexed_at TEXT NOT NULL
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS dashboard_markdown_search
    USING fts5(path, title, content);
    INSERT INTO dashboard_index_metadata (key, value)
    VALUES ('schema_version', '1')
    ON CONFLICT(key) DO UPDATE SET value = excluded.value;
  `);
}

async function ensureDashboardIndexDatabase(indexDatabasePath: string): Promise<void> {
  const existingDatabase = await lstatIfExists(indexDatabasePath);

  if (existingDatabase?.isSymbolicLink()) {
    throw new Error("Dashboard index database cannot be a symlink");
  }

  if (existingDatabase && !existingDatabase.isFile()) {
    throw new Error("Dashboard index database path must be a file");
  }

  if (existingDatabase && existingDatabase.nlink !== 1) {
    throw new Error("Dashboard index database cannot be a hard link");
  }

  const database = new DatabaseSync(indexDatabasePath);

  try {
    initializeDashboardIndexDatabase(database);
  } finally {
    database.close();
  }
}

export async function ensureDashboardAppState(vaultRoot: string): Promise<DashboardAppStatePaths> {
  const paths = await ensureDashboardIndexState(vaultRoot);
  await loadDashboardAppConfig(vaultRoot);
  return paths;
}

async function ensureDashboardIndexState(vaultRoot: string): Promise<DashboardAppStatePaths> {
  const paths = await ensureDashboardAppStateDirectory(vaultRoot);
  await ensureDashboardIndexDatabase(paths.indexDatabasePath);
  return paths;
}

function openDashboardIndexDatabase(indexDatabasePath: string): DatabaseSync {
  return new DatabaseSync(indexDatabasePath);
}

function normalizeVaultPathSeparators(notePath: string, pathSeparator = path.sep): string {
  return notePath.split(pathSeparator).join("/");
}

function contentHash(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

const noteWriteTails = new Map<string, Promise<void>>();

async function withNoteWriteLock<T>(notePath: string, operation: () => Promise<T>): Promise<T> {
  const previous = noteWriteTails.get(notePath) ?? Promise.resolve();
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = previous.catch(() => undefined).then(() => held);
  noteWriteTails.set(notePath, tail);

  await previous.catch(() => undefined);

  try {
    return await operation();
  } finally {
    release();
    if (noteWriteTails.get(notePath) === tail) {
      noteWriteTails.delete(notePath);
    }
  }
}

async function withNoteWriteLocks<T>(
  notePaths: readonly string[],
  operation: () => Promise<T>,
): Promise<T> {
  const orderedPaths = [...new Set(notePaths)].sort();

  const acquire = (index: number): Promise<T> => {
    const notePath = orderedPaths[index];
    return notePath
      ? withNoteWriteLock(notePath, () => acquire(index + 1))
      : operation();
  };

  return acquire(0);
}

type DashboardIndexedFileWithContent = DashboardIndexedFile & {
  content: string;
};

type DashboardIndexedFileReconcileEntry = DashboardIndexedFile & {
  content: string | null;
  shouldWrite: boolean;
};

type ExistingDashboardIndexedFile = DashboardIndexedFile & {
  hasSearchRow: number;
};

interface DashboardSearchRow extends DashboardSearchResult {
  rank: number;
}

async function readIndexedFileFromDisk(
  vaultRoot: string,
  notePath: string,
  indexedAt: string,
  existingEntry?: ExistingDashboardIndexedFile,
): Promise<DashboardIndexedFileReconcileEntry | null> {
  if (!isMarkdownFile(notePath)) {
    return null;
  }

  const absolutePath = await assertNoteContentPath(vaultRoot, notePath);
  const existingNote = await lstatIfExists(absolutePath);

  if (!existingNote) {
    return null;
  }

  if (!existingNote.isFile()) {
    return null;
  }

  const noteStat = await fs.stat(absolutePath);
  const normalizedNotePath = normalizeVaultPathSeparators(notePath);
  const mtimeIso = noteStat.mtime.toISOString();
  const content = await fs.readFile(absolutePath, "utf8");
  const nextContentHash = contentHash(content);

  if (
    existingEntry &&
    existingEntry.sizeBytes === noteStat.size &&
    existingEntry.mtimeIso === mtimeIso &&
    existingEntry.contentHash === nextContentHash &&
    existingEntry.hasSearchRow > 0
  ) {
    return {
      ...existingEntry,
      content: null,
      shouldWrite: false,
    };
  }

  return {
    path: normalizedNotePath,
    title: noteTitleFromPath(normalizedNotePath),
    sizeBytes: noteStat.size,
    mtimeMs: noteStat.mtimeMs,
    mtimeIso,
    contentHash: nextContentHash,
    indexedAt,
    content,
    shouldWrite: true,
  };
}

function upsertIndexedFile(database: DatabaseSync, entry: DashboardIndexedFileWithContent): void {
  database
    .prepare(`
      INSERT INTO dashboard_markdown_files (
        path,
        title,
        size_bytes,
        mtime_ms,
        mtime_iso,
        content_hash,
        indexed_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(path) DO UPDATE SET
        title = excluded.title,
        size_bytes = excluded.size_bytes,
        mtime_ms = excluded.mtime_ms,
        mtime_iso = excluded.mtime_iso,
        content_hash = excluded.content_hash,
        indexed_at = excluded.indexed_at
    `)
    .run(
      entry.path,
      entry.title,
      entry.sizeBytes,
      entry.mtimeMs,
      entry.mtimeIso,
      entry.contentHash,
      entry.indexedAt,
    );
  database.prepare("DELETE FROM dashboard_markdown_search WHERE path = ?").run(entry.path);
  database
    .prepare(`
      INSERT INTO dashboard_markdown_search (path, title, content)
      VALUES (?, ?, ?)
    `)
    .run(entry.path, entry.title, entry.content);
}

export async function reconcileDashboardIndex(vaultRoot: string): Promise<DashboardIndexedFile[]> {
  const paths = await ensureDashboardIndexState(vaultRoot);
  const indexedAt = new Date().toISOString();
  const notes = await listMarkdownNotes(vaultRoot);
  const database = openDashboardIndexDatabase(paths.indexDatabasePath);
  let transactionStarted = false;

  try {
    const existingRows = database
      .prepare(`
        SELECT
          files.path AS path,
          files.title AS title,
          files.size_bytes AS sizeBytes,
          files.mtime_ms AS mtimeMs,
          files.mtime_iso AS mtimeIso,
          files.content_hash AS contentHash,
          files.indexed_at AS indexedAt,
          CASE WHEN search.path IS NULL THEN 0 ELSE 1 END AS hasSearchRow
        FROM dashboard_markdown_files AS files
        LEFT JOIN dashboard_markdown_search AS search
          ON search.path = files.path
      `)
      .all() as unknown as ExistingDashboardIndexedFile[];
    const existingRowsByPath = new Map(existingRows.map((row) => [row.path, row]));
    const entries = (
      await Promise.all(
        notes.map((note) =>
          readIndexedFileFromDisk(
            vaultRoot,
            note.path,
            indexedAt,
            existingRowsByPath.get(note.path),
          ),
        ),
      )
    ).filter((entry): entry is DashboardIndexedFileReconcileEntry => entry !== null);

    database.exec("BEGIN");
    transactionStarted = true;
    const seenPaths = new Set<string>();

    for (const entry of entries) {
      seenPaths.add(entry.path);
      if (entry.shouldWrite) {
        upsertIndexedFile(database, {
          ...entry,
          content: entry.content ?? "",
        });
      }
    }

    const deleteEntry = database.prepare("DELETE FROM dashboard_markdown_files WHERE path = ?");
    const deleteSearchEntry = database.prepare(
      "DELETE FROM dashboard_markdown_search WHERE path = ?",
    );

    for (const row of existingRows) {
      if (!seenPaths.has(row.path)) {
        deleteEntry.run(row.path);
        deleteSearchEntry.run(row.path);
      }
    }

    database.exec("COMMIT");
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      database.exec("ROLLBACK");
    }
    throw error;
  } finally {
    database.close();
  }

  return getDashboardIndexedFiles(vaultRoot);
}

export async function refreshDashboardIndexEntry(
  vaultRoot: string,
  notePath: string,
): Promise<DashboardIndexedFile | null> {
  const paths = await ensureDashboardIndexState(vaultRoot);
  const indexedAt = new Date().toISOString();
  const normalizedNotePath = normalizeVaultPathSeparators(notePath);
  let canonicalNotePath = normalizedNotePath;
  const requestedAbsolutePath = await assertNoteContentPath(vaultRoot, normalizedNotePath);
  const requestedNote = await lstatIfExists(requestedAbsolutePath);
  if (requestedNote) {
    const [rootRealPath, noteRealPath] = await Promise.all([
      fs.realpath(vaultRoot),
      fs.realpath(requestedAbsolutePath),
    ]);
    canonicalNotePath = normalizeVaultPathSeparators(toVaultPath(rootRealPath, noteRealPath));
  }
  const entry = await readIndexedFileFromDisk(vaultRoot, canonicalNotePath, indexedAt);
  const database = openDashboardIndexDatabase(paths.indexDatabasePath);

  try {
    database.exec("BEGIN");
    if (canonicalNotePath !== normalizedNotePath) {
      database.prepare("DELETE FROM dashboard_markdown_files WHERE path = ?").run(normalizedNotePath);
      database.prepare("DELETE FROM dashboard_markdown_search WHERE path = ?").run(normalizedNotePath);
    }
    if (entry && entry.content !== null) {
      upsertIndexedFile(database, { ...entry, content: entry.content });
    } else {
      database.prepare("DELETE FROM dashboard_markdown_files WHERE path = ?").run(normalizedNotePath);
      database.prepare("DELETE FROM dashboard_markdown_search WHERE path = ?").run(normalizedNotePath);
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  } finally {
    database.close();
  }

  return entry;
}

export async function getDashboardIndexedFiles(vaultRoot: string): Promise<DashboardIndexedFile[]> {
  const paths = await ensureDashboardIndexState(vaultRoot);
  const database = openDashboardIndexDatabase(paths.indexDatabasePath);

  try {
    const rows = database
      .prepare(`
        SELECT
          path,
          title,
          size_bytes AS sizeBytes,
          mtime_ms AS mtimeMs,
          mtime_iso AS mtimeIso,
          content_hash AS contentHash,
          indexed_at AS indexedAt
        FROM dashboard_markdown_files
        ORDER BY path
      `)
      .all() as unknown as DashboardIndexedFile[];

    return rows;
  } finally {
    database.close();
  }
}

function normalizeDashboardSearchQuery(query: string): string | null {
  const terms = query.match(/[\p{L}\p{N}_]+/gu) ?? [];
  const uniqueTerms = Array.from(new Set(terms.map((term) => term.toLocaleLowerCase())));

  if (uniqueTerms.length === 0) {
    return null;
  }

  return uniqueTerms.map((term) => `"${term.replaceAll('"', '""')}"*`).join(" AND ");
}

function queryDashboardSearchDatabase(
  database: DatabaseSync,
  searchQuery: string,
  limit: number,
): DashboardSearchResult[] {
  const rows = database
    .prepare(`
      SELECT
        files.path AS path,
        files.title AS title,
        snippet(dashboard_markdown_search, -1, '', '', ' ... ', 16) AS snippet,
        files.mtime_iso AS mtimeIso,
        bm25(dashboard_markdown_search) AS rank
      FROM dashboard_markdown_search
      JOIN dashboard_markdown_files AS files
        ON files.path = dashboard_markdown_search.path
      WHERE dashboard_markdown_search MATCH ?
      ORDER BY rank, files.path
      LIMIT ?
    `)
    .all(searchQuery, limit) as unknown as DashboardSearchRow[];

  return rows.map(({ path: resultPath, title, snippet, mtimeIso }) => ({
    path: resultPath,
    title,
    snippet: snippet || null,
    mtimeIso,
  }));
}

export async function searchMarkdownNotesInMemory(
  vaultRoot: string,
  query: string,
  options: { limit?: number } = {},
): Promise<DashboardSearchResult[]> {
  const searchQuery = normalizeDashboardSearchQuery(query);

  if (!searchQuery) {
    return [];
  }

  const database = new DatabaseSync(":memory:");
  const indexedAt = new Date().toISOString();
  const limit = Math.max(1, Math.min(options.limit ?? 30, 100));

  try {
    initializeDashboardIndexDatabase(database);
    const notes = await listMarkdownNotes(vaultRoot);
    for (const note of notes) {
      const entry = await readIndexedFileFromDisk(vaultRoot, note.path, indexedAt);
      if (entry?.content !== null && entry?.content !== undefined) {
        upsertIndexedFile(database, { ...entry, content: entry.content });
      }
    }
    return queryDashboardSearchDatabase(database, searchQuery, limit);
  } finally {
    database.close();
  }
}

export async function searchDashboardIndex(
  vaultRoot: string,
  query: string,
  options: { limit?: number } = {},
): Promise<DashboardSearchResult[]> {
  const searchQuery = normalizeDashboardSearchQuery(query);

  if (!searchQuery) {
    return [];
  }

  const paths = await ensureDashboardIndexState(vaultRoot);
  const database = openDashboardIndexDatabase(paths.indexDatabasePath);
  const limit = Math.max(1, Math.min(options.limit ?? 30, 100));

  try {
    return queryDashboardSearchDatabase(database, searchQuery, limit);
  } finally {
    database.close();
  }
}

async function assertNoteContentPath(vaultRoot: string, notePath: string): Promise<string> {
  const absolutePath = resolveVaultPath(vaultRoot, notePath);
  const relativePath = toVaultPath(vaultRoot, absolutePath);

  if (isDashboardAppStateRelativePath(relativePath)) {
    throw new Error("Dashboard app state files are not Markdown notes");
  }

  const rootPath = resolveVaultPath(vaultRoot);
  const rootRealPath = await fs.realpath(rootPath);
  const appStateRealPath = await fs.realpath(resolveDashboardAppStatePath(vaultRoot)).catch(
    (error: unknown) => {
      const filesystemError = error as NodeJS.ErrnoException;
      if (filesystemError.code === "ENOENT") {
        return null;
      }

      throw error;
    },
  );

  let currentPath = rootPath;
  for (const segment of relativePath.split(path.sep).filter(Boolean)) {
    currentPath = path.join(currentPath, segment);
    const segmentStat = await lstatIfExists(currentPath);

    if (!segmentStat) {
      break;
    }

    if (segmentStat.isSymbolicLink()) {
      throw new Error("Symbolic link Markdown notes are not supported");
    }
  }

  const parentRealPath = await fs.realpath(path.dirname(absolutePath)).catch((error: unknown) => {
    const filesystemError = error as NodeJS.ErrnoException;
    if (filesystemError.code === "ENOENT") {
      return null;
    }

    throw error;
  });

  if (parentRealPath) {
    assertRealPathContained(rootRealPath, parentRealPath, "Markdown note parent path");

    if (appStateRealPath && isRealPathInsideDirectory(appStateRealPath, parentRealPath)) {
      throw new Error("Dashboard app state files are not Markdown notes");
    }
  }

  const existingNote = await lstatIfExists(absolutePath);
  if (existingNote?.isSymbolicLink()) {
    throw new Error("Symbolic link Markdown notes are not supported");
  }

  if (existingNote && existingNote.nlink !== 1) {
    throw new Error("Hard link Markdown notes are not supported");
  }

  if (existingNote) {
    const noteRealPath = await fs.realpath(absolutePath);

    assertRealPathContained(rootRealPath, noteRealPath, "Markdown note path");

    if (appStateRealPath && isRealPathInsideDirectory(appStateRealPath, noteRealPath)) {
      throw new Error("Dashboard app state files are not Markdown notes");
    }
  }

  return absolutePath;
}

export function toVaultPath(vaultRoot: string, absolutePath: string): string {
  return path.relative(path.resolve(vaultRoot), path.resolve(absolutePath));
}

export function isMarkdownFile(filePath: string): boolean {
  return filePath.toLowerCase().endsWith(".md");
}

export function noteTitleFromPath(notePath: string): string {
  return path.basename(notePath, path.extname(notePath));
}

function normalizeTargetNoteTitle(targetTitle: string): string {
  const trimmedTitle = targetTitle.trim();

  if (!trimmedTitle) {
    throw new Error("Note title is required");
  }

  if (trimmedTitle.includes("/") || trimmedTitle.includes("\\")) {
    throw new Error("Note title cannot include path separators");
  }

  const titleStem = isMarkdownFile(trimmedTitle)
    ? trimmedTitle.slice(0, -path.extname(trimmedTitle).length).trim()
    : trimmedTitle;

  if (!titleStem || titleStem === "." || titleStem === "..") {
    throw new Error("Note title is required");
  }

  if (titleStem.includes("/") || titleStem.includes("\\")) {
    throw new Error("Note title cannot include path separators");
  }

  return titleStem;
}

const ignoredMarkdownDirectoryNames = new Set([
  "node_modules",
  "dist",
  "build",
  "coverage",
  "_site",
]);

function shouldSkipMarkdownDirectory(directoryName: string): boolean {
  return directoryName.startsWith(".") || ignoredMarkdownDirectoryNames.has(directoryName);
}

function normalizeYamlValue(value: unknown): MarkdownNoteYamlValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeYamlValue(item));
  }

  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, nestedValue]) => [
        key,
        normalizeYamlValue(nestedValue),
      ]),
    );
  }

  return String(value);
}

function frontmatterBlock(content: string): string | null {
  const openingDelimiter = /^---[ \t]*(?:\r\n|\r|\n)/.exec(content);

  if (!openingDelimiter) {
    return null;
  }

  const rest = content.slice(openingDelimiter[0].length);
  const closingDelimiter = /(?:^|\r\n|\r|\n)---[ \t]*(?:(?:\r\n|\r|\n)|$)/.exec(rest);

  if (!closingDelimiter || closingDelimiter.index === undefined) {
    return null;
  }

  return rest.slice(0, closingDelimiter.index);
}

export function parseMarkdownYamlProperties(content: string): {
  yamlProperties: MarkdownNoteYamlProperty[];
  yamlParseError: string | null;
} {
  const block = frontmatterBlock(content);

  if (block === null) {
    if (/^---[ \t]*(?:\r\n|\r|\n)/.test(content)) {
      return {
        yamlProperties: [],
        yamlParseError: "YAML frontmatter is missing a closing delimiter",
      };
    }

    return { yamlProperties: [], yamlParseError: null };
  }

  if (block.trim() === "") {
    return { yamlProperties: [], yamlParseError: null };
  }

  const document = parseDocument(block.replace(/\r\n|\r/g, "\n"), { prettyErrors: false });

  if (document.errors.length > 0) {
    return {
      yamlProperties: [],
      yamlParseError: document.errors[0]?.message ?? "Invalid YAML frontmatter",
    };
  }

  if (!isMap(document.contents)) {
    return { yamlProperties: [], yamlParseError: null };
  }

  const parsed = document.toJS() as Record<string, unknown> | null;

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { yamlProperties: [], yamlParseError: null };
  }

  return {
    yamlProperties: document.contents.items.map((item) => {
      const key = isScalar(item.key) ? item.key.value : item.key?.toString();
      const name = String(key ?? "");

      return {
        name,
        value: normalizeYamlValue(parsed[name]),
      };
    }),
    yamlParseError: null,
  };
}

export async function listMarkdownNotes(vaultRoot: string): Promise<NoteSummary[]> {
  const notes: NoteSummary[] = [];

  async function walk(directory: string): Promise<void> {
    const entries = await fs.readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isDirectory() && shouldSkipMarkdownDirectory(entry.name)) {
        continue;
      }

      const absolutePath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        await walk(absolutePath);
        continue;
      }

      if (!entry.isFile() || !isMarkdownFile(entry.name)) {
        continue;
      }

      const stat = await fs.stat(absolutePath);
      const notePath = normalizeVaultPathSeparators(toVaultPath(vaultRoot, absolutePath));

      notes.push({
        path: notePath,
        title: noteTitleFromPath(notePath),
        updatedAt: stat.mtime.toISOString(),
      });
    }
  }

  await walk(resolveVaultPath(vaultRoot));

  return notes.sort((a, b) => a.path.localeCompare(b.path));
}

export async function readMarkdownNote(
  vaultRoot: string,
  notePath: string,
): Promise<MarkdownNote> {
  if (!isMarkdownFile(notePath)) {
    throw new Error("Only Markdown notes can be read");
  }

  const absolutePath = await assertNoteContentPath(vaultRoot, notePath);
  const [content, stat] = await Promise.all([
    fs.readFile(absolutePath, "utf8"),
    fs.stat(absolutePath),
  ]);

  return {
    path: notePath,
    title: noteTitleFromPath(notePath),
    updatedAt: stat.mtime.toISOString(),
    content,
    version: contentHash(content),
    ...parseMarkdownYamlProperties(content),
  };
}

export async function writeMarkdownNote(
  vaultRoot: string,
  notePath: string,
  content: string,
  expectedVersion: string,
): Promise<MarkdownNote> {
  if (!isMarkdownFile(notePath)) {
    throw new Error("Only Markdown notes can be written");
  }

  const absolutePath = await assertNoteContentPath(vaultRoot, notePath);
  return withNoteWriteLock(absolutePath, async () => {
    const currentNote = await readMarkdownNote(vaultRoot, notePath);
    if (currentNote.version !== expectedVersion) {
      throw new MarkdownNoteVersionConflictError(expectedVersion, currentNote.version);
    }

    const currentStat = await fs.stat(absolutePath);
    const temporaryPath = path.join(
      path.dirname(absolutePath),
      `.${path.basename(absolutePath)}.${randomUUID()}.tmp`,
    );
    let temporaryFile: Awaited<ReturnType<typeof fs.open>> | null = null;
    let writtenStat: Awaited<ReturnType<typeof fs.stat>> | null = null;

    try {
      temporaryFile = await fs.open(temporaryPath, "wx", currentStat.mode);
      await temporaryFile.writeFile(content, "utf8");
      await temporaryFile.chmod(currentStat.mode);
      await temporaryFile.sync();
      writtenStat = await temporaryFile.stat();
      await temporaryFile.close();
      temporaryFile = null;

      const recheckedNote = await readMarkdownNote(vaultRoot, notePath);
      if (recheckedNote.version !== expectedVersion) {
        throw new MarkdownNoteVersionConflictError(expectedVersion, recheckedNote.version);
      }

      await fs.rename(temporaryPath, absolutePath);
      return {
        path: notePath,
        title: noteTitleFromPath(notePath),
        updatedAt: writtenStat.mtime.toISOString(),
        content,
        version: contentHash(content),
        ...parseMarkdownYamlProperties(content),
      };
    } finally {
      await temporaryFile?.close().catch(() => undefined);
      await fs.unlink(temporaryPath).catch((error: unknown) => {
        const filesystemError = error as NodeJS.ErrnoException;
        if (filesystemError.code !== "ENOENT") {
          throw error;
        }
      });
    }
  });
}

export async function renameMarkdownNote(
  vaultRoot: string,
  notePath: string,
  targetTitle: string,
  expectedVersion: string,
): Promise<MarkdownNote> {
  const normalizedNotePath = normalizeVaultPathSeparators(notePath);
  const targetRelativePath = resolveRenamedMarkdownNotePath(notePath, targetTitle);
  const currentAbsolutePath = await assertNoteContentPath(vaultRoot, normalizedNotePath);
  const targetAbsolutePath = await assertNoteContentPath(vaultRoot, targetRelativePath);

  return withNoteWriteLocks([currentAbsolutePath, targetAbsolutePath], async () => {
    const currentNote = await readMarkdownNote(vaultRoot, normalizedNotePath);
    if (currentNote.version !== expectedVersion) {
      throw new MarkdownNoteVersionConflictError(expectedVersion, currentNote.version);
    }

    if (path.resolve(currentAbsolutePath) === path.resolve(targetAbsolutePath)) {
      return currentNote;
    }

    try {
      const [currentRealPath, targetRealPath] = await Promise.all([
        fs.realpath(currentAbsolutePath),
        fs.realpath(targetAbsolutePath),
      ]);

      if (currentRealPath !== targetRealPath) {
        throw new Error(`A note already exists at ${targetRelativePath}`);
      }
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("A note already exists")) {
        throw error;
      }

      const filesystemError = error as NodeJS.ErrnoException;
      if (filesystemError.code !== "ENOENT") {
        throw error;
      }
    }

    await fs.rename(currentAbsolutePath, targetAbsolutePath);
    return readMarkdownNote(vaultRoot, targetRelativePath);
  });
}

export function resolveRenamedMarkdownNotePath(
  notePath: string,
  targetTitle: string,
  pathSeparator = path.sep,
): string {
  if (!isMarkdownFile(notePath)) {
    throw new Error("Only Markdown notes can be renamed");
  }

  const titleStem = normalizeTargetNoteTitle(targetTitle);
  const normalizedNotePath = normalizeVaultPathSeparators(notePath, pathSeparator);
  const currentDirectory = path.posix.dirname(normalizedNotePath);
  return currentDirectory === "."
    ? `${titleStem}.md`
    : path.posix.join(currentDirectory, `${titleStem}.md`);
}

export async function getVaultSummary(
  vaultRoot: string,
  readonly: boolean,
): Promise<VaultSummary> {
  const notes = await listMarkdownNotes(vaultRoot);

  return {
    vaultRoot: path.resolve(vaultRoot),
    notes: notes.length,
    readonly,
    appState: getDashboardAppStatePaths(vaultRoot),
  };
}
