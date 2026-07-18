import {
  chmod,
  link,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  symlink,
  utimes,
  writeFile,
} from "node:fs/promises";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildMarkdownNoteTree,
  browseDirectory,
  ensureDashboardAppState,
  getDashboardAppStatePaths,
  getDashboardIndexedFiles,
  getDashboardSidebarLayout,
  listMarkdownNotes,
  loadDashboardAppConfig,
  MarkdownNoteVersionConflictError,
  normalizeDashboardSidebarLayout,
  parseMarkdownYamlProperties,
  readMarkdownNote,
  reconcileDashboardIndex,
  refreshDashboardIndexEntry,
  renameMarkdownNote,
  resolveRenamedMarkdownNotePath,
  resolveDashboardPluginStates,
  resolveVaultPath,
  searchDashboardIndex,
  searchMarkdownNotesInMemory,
  setDashboardSidebarLayout,
  setDashboardPluginEnabled,
  validateVaultRoot,
  writeMarkdownNote,
} from "./index.js";

let vaultRoot: string;

beforeEach(async () => {
  vaultRoot = await mkdtemp(path.join(os.tmpdir(), "dashboard-vault-"));
  await mkdir(path.join(vaultRoot, "Projects"));
  await mkdir(path.join(vaultRoot, "Archive"));
  await writeFile(
    path.join(vaultRoot, "Today.md"),
    "---\ncreated: 2026-06-11\n---\n\n# Today\n\n- [ ] Ship scaffold\n",
    "utf8",
  );
  await writeFile(path.join(vaultRoot, "draft.txt"), "not markdown\n", "utf8");
});

afterEach(async () => {
  await rm(vaultRoot, { force: true, recursive: true });
});

async function renameCurrentMarkdownNote(notePath: string, title: string) {
  const opened = await readMarkdownNote(vaultRoot, notePath);
  return renameMarkdownNote(vaultRoot, notePath, title, opened.version);
}

describe("vault path safety", () => {
  it("allows paths inside the vault", () => {
    expect(resolveVaultPath(vaultRoot, "Today.md")).toBe(path.join(vaultRoot, "Today.md"));
  });

  it("rejects paths outside the vault", () => {
    expect(() => resolveVaultPath(vaultRoot, "../secrets.md")).toThrow(
      "Path escapes vault root",
    );
  });

  it("validates an existing vault directory", async () => {
    await expect(validateVaultRoot(vaultRoot)).resolves.toBe(path.resolve(vaultRoot));
  });

  it("rejects a missing vault path", async () => {
    await expect(validateVaultRoot(path.join(vaultRoot, "Missing"))).rejects.toThrow();
  });

  it("rejects a file as a vault root", async () => {
    await expect(validateVaultRoot(path.join(vaultRoot, "Today.md"))).rejects.toThrow(
      "Vault path must be a directory",
    );
  });
});

describe("dashboard app state", () => {
  it("creates root-scoped app state paths, config, and SQLite index database", async () => {
    const appState = await ensureDashboardAppState(vaultRoot);

    expect(appState).toMatchObject({
      directoryPath: path.join(vaultRoot, ".dashboard"),
      configPath: path.join(vaultRoot, ".dashboard", "config.json"),
      indexDatabasePath: path.join(vaultRoot, ".dashboard", "index.sqlite"),
    });
    expect((await stat(appState.directoryPath)).isDirectory()).toBe(true);
    await expect(readFile(appState.configPath, "utf8")).resolves.toContain('"version": 1');
    expect((await stat(appState.indexDatabasePath)).isFile()).toBe(true);
  });

  it("reuses an existing Dashboard config file without overwriting it", async () => {
    const paths = getDashboardAppStatePaths(vaultRoot);
    await mkdir(paths.directoryPath);
    await writeFile(paths.configPath, '{\n  "version": 1,\n  "theme": "system"\n}\n', "utf8");

    await expect(loadDashboardAppConfig(vaultRoot)).resolves.toEqual({
      version: 1,
      theme: "system",
    });
    await expect(readFile(paths.configPath, "utf8")).resolves.toContain('"theme": "system"');
  });

  it("DASH-011 R1-S2 resolves missing plugin config from manifest defaults", async () => {
    await expect(
      resolveDashboardPluginStates(vaultRoot, [
        { id: "core.pi-chat", defaultEnabled: false },
        { id: "core.example", defaultEnabled: true },
      ]),
    ).resolves.toEqual([
      { id: "core.pi-chat", enabled: false },
      { id: "core.example", enabled: true },
    ]);
  });

  it("DASH-011 R1-S2 persists plugin enablement in Dashboard config", async () => {
    await setDashboardPluginEnabled(vaultRoot, "core.pi-chat", true);

    await expect(
      resolveDashboardPluginStates(vaultRoot, [{ id: "core.pi-chat", defaultEnabled: false }]),
    ).resolves.toEqual([{ id: "core.pi-chat", enabled: true }]);
    await expect(readFile(getDashboardAppStatePaths(vaultRoot).configPath, "utf8")).resolves
      .toContain('"core.pi-chat"');
  });

  it("DASH-012 R3-S3 normalizes missing or invalid sidebar layout values", () => {
    expect(
      normalizeDashboardSidebarLayout({
        leftWidth: 10,
        rightWidth: 9_999,
        leftCollapsed: "yes",
        rightCollapsed: true,
      }),
    ).toEqual({
      leftWidth: 260,
      rightWidth: 480,
      leftCollapsed: false,
      rightCollapsed: true,
    });

    expect(normalizeDashboardSidebarLayout(null)).toEqual({
      leftWidth: 320,
      rightWidth: 320,
      leftCollapsed: false,
      rightCollapsed: false,
    });
  });

  it("DASH-012 R3-S3 normalizes legacy left sidebar widths to the current minimum", () => {
    for (const leftWidth of [220, 259]) {
      expect(
        normalizeDashboardSidebarLayout({
          leftWidth,
          rightWidth: 300,
          leftCollapsed: false,
          rightCollapsed: false,
        }),
      ).toEqual({
        leftWidth: 260,
        rightWidth: 300,
        leftCollapsed: false,
        rightCollapsed: false,
      });
    }
  });

  it("DASH-012 R3-S1 persists sanitized sidebar layout in Dashboard config", async () => {
    await setDashboardSidebarLayout(vaultRoot, {
      leftWidth: 318,
      rightWidth: 372,
      leftCollapsed: true,
      rightCollapsed: false,
    });

    await expect(getDashboardSidebarLayout(vaultRoot)).resolves.toEqual({
      leftWidth: 318,
      rightWidth: 372,
      leftCollapsed: true,
      rightCollapsed: false,
    });
    await expect(readFile(getDashboardAppStatePaths(vaultRoot).configPath, "utf8")).resolves
      .toContain('"sidebars"');
  });

  it("rejects app state path traversal", () => {
    expect(() => getDashboardAppStatePaths(vaultRoot, "../outside.json")).toThrow(
      "Path escapes Dashboard app state",
    );
  });

  it("reuses the existing SQLite index database across app-state initialization", async () => {
    const appState = await ensureDashboardAppState(vaultRoot);
    const database = new DatabaseSync(appState.indexDatabasePath);
    database.exec(`
      INSERT INTO dashboard_index_metadata (key, value)
      VALUES ('restart_marker', 'kept')
      ON CONFLICT(key) DO UPDATE SET value = excluded.value;
    `);
    database.close();

    await ensureDashboardAppState(vaultRoot);

    const reopenedDatabase = new DatabaseSync(appState.indexDatabasePath);
    const row = reopenedDatabase
      .prepare("SELECT value FROM dashboard_index_metadata WHERE key = ?")
      .get("restart_marker") as { value: string } | undefined;
    reopenedDatabase.close();

    expect(row).toEqual({ value: "kept" });
  });

  it("rejects symlinked Dashboard app-state directories", async () => {
    const outsideDirectory = await mkdtemp(path.join(os.tmpdir(), "dashboard-outside-"));
    await symlink(outsideDirectory, path.join(vaultRoot, ".dashboard"), "dir");

    try {
      await expect(ensureDashboardAppState(vaultRoot)).rejects.toThrow(
        "Dashboard app state directory cannot be a symlink",
      );
      await expect(stat(path.join(outsideDirectory, "config.json"))).rejects.toThrow();
      await expect(stat(path.join(outsideDirectory, "index.sqlite"))).rejects.toThrow();
    } finally {
      await rm(outsideDirectory, { force: true, recursive: true });
    }
  });

  it("rejects symlinked Dashboard app-state files", async () => {
    const outsideDirectory = await mkdtemp(path.join(os.tmpdir(), "dashboard-outside-"));
    const paths = getDashboardAppStatePaths(vaultRoot);
    await mkdir(paths.directoryPath);
    await writeFile(path.join(outsideDirectory, "config.json"), '{ "version": 1 }\n', "utf8");
    await symlink(path.join(outsideDirectory, "config.json"), paths.configPath);

    try {
      await expect(loadDashboardAppConfig(vaultRoot)).rejects.toThrow(
        "Dashboard app config cannot be a symlink",
      );
    } finally {
      await rm(outsideDirectory, { force: true, recursive: true });
    }
  });

  it("rejects hard-linked Dashboard config files", async () => {
    const outsideDirectory = await mkdtemp(path.join(os.tmpdir(), "dashboard-outside-"));
    const paths = getDashboardAppStatePaths(vaultRoot);
    await mkdir(paths.directoryPath);
    const outsideConfigPath = path.join(outsideDirectory, "config.json");
    await writeFile(outsideConfigPath, '{ "version": 1, "outside": true }\n', "utf8");
    await link(outsideConfigPath, paths.configPath);

    try {
      await expect(loadDashboardAppConfig(vaultRoot)).rejects.toThrow(
        "Dashboard app config cannot be a hard link",
      );
      await expect(readFile(outsideConfigPath, "utf8")).resolves.toBe(
        '{ "version": 1, "outside": true }\n',
      );
    } finally {
      await rm(outsideDirectory, { force: true, recursive: true });
    }
  });

  it("rejects symlinked Dashboard index database files", async () => {
    const outsideDirectory = await mkdtemp(path.join(os.tmpdir(), "dashboard-outside-"));
    const paths = getDashboardAppStatePaths(vaultRoot);
    await mkdir(paths.directoryPath);
    await writeFile(paths.configPath, '{ "version": 1 }\n', "utf8");
    await writeFile(path.join(outsideDirectory, "index.sqlite"), "", "utf8");
    await symlink(path.join(outsideDirectory, "index.sqlite"), paths.indexDatabasePath);

    try {
      await expect(ensureDashboardAppState(vaultRoot)).rejects.toThrow(
        "Dashboard index database cannot be a symlink",
      );
      await expect(stat(path.join(outsideDirectory, "index.sqlite"))).resolves.toMatchObject({
        size: 0,
      });
    } finally {
      await rm(outsideDirectory, { force: true, recursive: true });
    }
  });

  it("rejects hard-linked Dashboard index database files", async () => {
    const outsideDirectory = await mkdtemp(path.join(os.tmpdir(), "dashboard-outside-"));
    const paths = getDashboardAppStatePaths(vaultRoot);
    await mkdir(paths.directoryPath);
    await writeFile(paths.configPath, '{ "version": 1 }\n', "utf8");
    const outsideDatabasePath = path.join(outsideDirectory, "index.sqlite");
    await writeFile(outsideDatabasePath, "", "utf8");
    await link(outsideDatabasePath, paths.indexDatabasePath);

    try {
      await expect(ensureDashboardAppState(vaultRoot)).rejects.toThrow(
        "Dashboard index database cannot be a hard link",
      );
      await expect(stat(outsideDatabasePath)).resolves.toMatchObject({ size: 0 });
    } finally {
      await rm(outsideDirectory, { force: true, recursive: true });
    }
  });
});

describe("dashboard index catalog", () => {
  it("DASH-008 R1-S1 populates a file catalog from Markdown notes and excludes app state", async () => {
    await mkdir(path.join(vaultRoot, ".dashboard"));
    await writeFile(path.join(vaultRoot, ".dashboard", "Internal.md"), "# Internal\n", "utf8");
    await writeFile(path.join(vaultRoot, "Projects", "Plan.md"), "# Plan\n", "utf8");

    await reconcileDashboardIndex(vaultRoot);

    await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toMatchObject([
      { path: "Projects/Plan.md", title: "Plan" },
      { path: "Today.md", title: "Today" },
    ]);
  });

  it("DASH-008 R1-S2 rebuilds the disposable database from source files after deletion", async () => {
    const paths = await ensureDashboardAppState(vaultRoot);
    await rm(paths.indexDatabasePath);

    await reconcileDashboardIndex(vaultRoot);

    await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toMatchObject([
      { path: "Today.md", title: "Today" },
    ]);
    await expect(readFile(paths.configPath, "utf8")).resolves.toContain('"version": 1');
  });

  it("DASH-008 R2 reconciles external create, edit, delete, move, and rename changes", async () => {
    await reconcileDashboardIndex(vaultRoot);
    const original = await getDashboardIndexedFiles(vaultRoot);
    const originalToday = original.find((entry) => entry.path === "Today.md");

    await writeFile(path.join(vaultRoot, "Projects", "Plan.md"), "# Plan\n", "utf8");
    await writeFile(path.join(vaultRoot, "Today.md"), "# Today changed\n", "utf8");
    await rename(path.join(vaultRoot, "Today.md"), path.join(vaultRoot, "Archive", "Moved.md"));

    await reconcileDashboardIndex(vaultRoot);

    const reconciled = await getDashboardIndexedFiles(vaultRoot);
    expect(reconciled.map((entry) => entry.path)).toEqual([
      "Archive/Moved.md",
      "Projects/Plan.md",
    ]);
    expect(reconciled.find((entry) => entry.path === "Archive/Moved.md")?.contentHash).not.toBe(
      originalToday?.contentHash,
    );
  });

  it("DASH-008 R2 reconciles same-size external edits when the file mtime is restored", async () => {
    const notePath = path.join(vaultRoot, "Same-metadata.md");
    await writeFile(notePath, "# Same\n\noldword\n", "utf8");
    await reconcileDashboardIndex(vaultRoot);
    const before = (await getDashboardIndexedFiles(vaultRoot)).find(
      (entry) => entry.path === "Same-metadata.md",
    );
    const beforeStat = await stat(notePath);

    await writeFile(notePath, "# Same\n\nnewword\n", "utf8");
    await utimes(notePath, beforeStat.atime, beforeStat.mtime);
    expect((await stat(notePath)).mtime.toISOString()).toBe(beforeStat.mtime.toISOString());

    await reconcileDashboardIndex(vaultRoot);

    const after = (await getDashboardIndexedFiles(vaultRoot)).find(
      (entry) => entry.path === "Same-metadata.md",
    );
    expect(after?.contentHash).not.toBe(before?.contentHash);
    await expect(searchDashboardIndex(vaultRoot, "oldword")).resolves.toEqual([]);
    await expect(searchDashboardIndex(vaultRoot, "newword")).resolves.toMatchObject([
      { path: "Same-metadata.md", title: "Same-metadata" },
    ]);
  });

  it("DASH-008 R3-S1 refreshes an affected entry after a Dashboard write", async () => {
    await reconcileDashboardIndex(vaultRoot);
    const before = (await getDashboardIndexedFiles(vaultRoot))[0];

    const note = await readMarkdownNote(vaultRoot, "Today.md");
    await writeMarkdownNote(vaultRoot, "Today.md", "# Changed\n", note.version);
    await refreshDashboardIndexEntry(vaultRoot, "Today.md");

    const after = (await getDashboardIndexedFiles(vaultRoot))[0];
    expect(after?.path).toBe("Today.md");
    expect(after?.contentHash).not.toBe(before?.contentHash);
  });

  it("DASH-008 R3-S2 refreshes old and new entries after a Dashboard rename", async () => {
    await reconcileDashboardIndex(vaultRoot);

    await renameCurrentMarkdownNote("Today.md", "Renamed Today");
    await refreshDashboardIndexEntry(vaultRoot, "Today.md");
    await refreshDashboardIndexEntry(vaultRoot, "Renamed Today.md");

    await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toMatchObject([
      { path: "Renamed Today.md", title: "Renamed Today" },
    ]);
  });

  it("DASH-009 keeps unchanged search rows stable during repeated reconciliation", async () => {
    await reconcileDashboardIndex(vaultRoot);
    const before = await getDashboardIndexedFiles(vaultRoot);

    await reconcileDashboardIndex(vaultRoot);

    await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toEqual(before);
    await expect(searchDashboardIndex(vaultRoot, "Ship scaffold")).resolves.toMatchObject([
      { path: "Today.md", title: "Today" },
    ]);
  });

  it("DASH-009 R2-S1 searches indexed title, path, and Markdown body text", async () => {
    await writeFile(
      path.join(vaultRoot, "Projects", "Plan.md"),
      "# Plan\n\nThe alpenglow roadmap lives here.\n",
      "utf8",
    );

    await reconcileDashboardIndex(vaultRoot);

    await expect(searchDashboardIndex(vaultRoot, "Plan")).resolves.toMatchObject([
      { path: "Projects/Plan.md", title: "Plan" },
    ]);
    await expect(searchDashboardIndex(vaultRoot, "Projects")).resolves.toMatchObject([
      { path: "Projects/Plan.md", title: "Plan" },
    ]);
    const bodyResults = await searchDashboardIndex(vaultRoot, "alpenglow");
    expect(bodyResults).toMatchObject([{ path: "Projects/Plan.md", title: "Plan" }]);
    expect(bodyResults[0]?.snippet).toContain("alpenglow");
  });

  it("DASH-009 R4-S1 searches through an in-memory index without creating app state", async () => {
    await expect(searchMarkdownNotesInMemory(vaultRoot, "Ship scaffold")).resolves.toMatchObject([
      { path: "Today.md", title: "Today" },
    ]);
    await expect(stat(path.join(vaultRoot, ".dashboard"))).rejects.toThrow();
  });

  it("DASH-009 R2-S2 restores search after deleting the disposable database", async () => {
    const paths = await ensureDashboardAppState(vaultRoot);
    await reconcileDashboardIndex(vaultRoot);
    await rm(paths.indexDatabasePath);

    await reconcileDashboardIndex(vaultRoot);

    await expect(searchDashboardIndex(vaultRoot, "Ship scaffold")).resolves.toMatchObject([
      { path: "Today.md", title: "Today" },
    ]);
  });

  it("DASH-009 R2-S3 reconciles stale search paths after external delete, move, and rename", async () => {
    await writeFile(path.join(vaultRoot, "Projects", "Plan.md"), "# Plan\n\nFindable target\n", "utf8");
    await reconcileDashboardIndex(vaultRoot);

    await rename(path.join(vaultRoot, "Projects", "Plan.md"), path.join(vaultRoot, "Archive", "Moved.md"));
    await rm(path.join(vaultRoot, "Today.md"));
    await reconcileDashboardIndex(vaultRoot);

    await expect(searchDashboardIndex(vaultRoot, "Findable")).resolves.toMatchObject([
      { path: "Archive/Moved.md", title: "Moved" },
    ]);
    await expect(searchDashboardIndex(vaultRoot, "Projects")).resolves.toEqual([]);
    await expect(searchDashboardIndex(vaultRoot, "Ship scaffold")).resolves.toEqual([]);
  });

  it("DASH-009 R2 keeps search rows current after targeted write and rename refreshes", async () => {
    await reconcileDashboardIndex(vaultRoot);

    const note = await readMarkdownNote(vaultRoot, "Today.md");
    await writeMarkdownNote(
      vaultRoot,
      "Today.md",
      "# Changed\n\nneedle after write\n",
      note.version,
    );
    await refreshDashboardIndexEntry(vaultRoot, "Today.md");
    await expect(searchDashboardIndex(vaultRoot, "needle")).resolves.toMatchObject([
      { path: "Today.md", title: "Today" },
    ]);

    await renameCurrentMarkdownNote("Today.md", "Renamed Today");
    await refreshDashboardIndexEntry(vaultRoot, "Today.md");
    await refreshDashboardIndexEntry(vaultRoot, "Renamed Today.md");

    await expect(searchDashboardIndex(vaultRoot, "needle")).resolves.toMatchObject([
      { path: "Renamed Today.md", title: "Renamed Today" },
    ]);
  });

  it("DASH-009 R4 handles empty and punctuation-only search queries without mutation", async () => {
    await reconcileDashboardIndex(vaultRoot);
    const before = await getDashboardIndexedFiles(vaultRoot);

    await expect(searchDashboardIndex(vaultRoot, "")).resolves.toEqual([]);
    await expect(searchDashboardIndex(vaultRoot, ":-")).resolves.toEqual([]);

    await expect(getDashboardIndexedFiles(vaultRoot)).resolves.toEqual(before);
  });
});

describe("directory browsing", () => {
  it("lists one directory level with directories first", async () => {
    const result = await browseDirectory(vaultRoot);

    expect(result).toMatchObject({
      path: path.resolve(vaultRoot),
      parentPath: path.dirname(path.resolve(vaultRoot)),
    });
    expect(result.entries.map((entry) => entry.name)).toEqual([
      "Archive",
      "Projects",
      "draft.txt",
      "Today.md",
    ]);
    expect(result.entries.map((entry) => entry.kind)).toEqual([
      "directory",
      "directory",
      "file",
      "file",
    ]);
  });

  it("marks only Markdown files as Markdown eligible", async () => {
    const result = await browseDirectory(vaultRoot);

    expect(result.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "Today.md",
          path: path.join(vaultRoot, "Today.md"),
          kind: "file",
          isMarkdown: true,
        }),
        expect.objectContaining({
          name: "draft.txt",
          path: path.join(vaultRoot, "draft.txt"),
          kind: "file",
          isMarkdown: false,
        }),
        expect.objectContaining({
          name: "Projects",
          path: path.join(vaultRoot, "Projects"),
          kind: "directory",
          isMarkdown: false,
        }),
      ]),
    );
  });

  it("does not recursively include nested files", async () => {
    await writeFile(path.join(vaultRoot, "Projects", "Nested.md"), "# Nested\n", "utf8");

    const result = await browseDirectory(vaultRoot);

    expect(result.entries.map((entry) => entry.path)).not.toContain(
      path.join(vaultRoot, "Projects", "Nested.md"),
    );
  });

  it("does not include the Dashboard app-state directory", async () => {
    await ensureDashboardAppState(vaultRoot);

    const result = await browseDirectory(vaultRoot);

    expect(result.entries.map((entry) => entry.name)).not.toContain(".dashboard");
  });

  it("rejects missing paths and files as browse roots", async () => {
    await expect(browseDirectory(path.join(vaultRoot, "Missing"))).rejects.toThrow();
    await expect(browseDirectory(path.join(vaultRoot, "Today.md"))).rejects.toThrow(
      "Directory path must be a directory",
    );
  });

  it("rejects unreadable browse roots when permissions allow simulation", async () => {
    if (typeof process.getuid === "function" && process.getuid() === 0) {
      return;
    }

    const blockedPath = path.join(vaultRoot, "Blocked");
    await mkdir(blockedPath);
    await chmod(blockedPath, 0o000);

    try {
      await expect(browseDirectory(blockedPath)).rejects.toThrow();
    } finally {
      await chmod(blockedPath, 0o700);
    }
  });
});

describe("markdown note tree", () => {
  it("groups flat Markdown note paths into directory and file nodes", () => {
    expect(
      buildMarkdownNoteTree([
        "Projects/Alpha.md",
        "Projects/Plans/Roadmap.md",
        "Archive/2026/Review.md",
        "Today.md",
      ]),
    ).toEqual([
      {
        kind: "directory",
        name: "Archive",
        path: "Archive",
        children: [
          {
            kind: "directory",
            name: "2026",
            path: "Archive/2026",
            children: [
              {
                kind: "file",
                name: "Review.md",
                path: "Archive/2026/Review.md",
              },
            ],
          },
        ],
      },
      {
        kind: "directory",
        name: "Projects",
        path: "Projects",
        children: [
          {
            kind: "directory",
            name: "Plans",
            path: "Projects/Plans",
            children: [
              {
                kind: "file",
                name: "Roadmap.md",
                path: "Projects/Plans/Roadmap.md",
              },
            ],
          },
          {
            kind: "file",
            name: "Alpha.md",
            path: "Projects/Alpha.md",
          },
        ],
      },
      {
        kind: "file",
        name: "Today.md",
        path: "Today.md",
      },
    ]);
  });

  it("orders sibling directories first and then files case-insensitively by displayed name", () => {
    const tree = buildMarkdownNoteTree([
      "Projects/beta.md",
      "Projects/Plans/Roadmap.md",
      "Inbox/Note.md",
      "Projects/Alpha.md",
      "Zeta.md",
      "alpha.md",
      "Projects/charlie.md",
    ]);

    expect(tree.map((node) => node.name)).toEqual([
      "Inbox",
      "Projects",
      "alpha.md",
      "Zeta.md",
    ]);

    const projects = tree.find(
      (node) => node.kind === "directory" && node.path === "Projects",
    );

    expect(projects?.kind).toBe("directory");
    if (!projects || projects.kind !== "directory") {
      throw new Error("Expected Projects directory node");
    }
    expect(projects.children.map((node) => node.name)).toEqual([
      "Plans",
      "Alpha.md",
      "beta.md",
      "charlie.md",
    ]);
  });

  it("only includes directories that contain Markdown note paths", () => {
    const tree = buildMarkdownNoteTree([
      "Projects/Alpha.md",
      "Projects/Plans/Roadmap.md",
    ]);

    expect(tree).toEqual([
      {
        kind: "directory",
        name: "Projects",
        path: "Projects",
        children: [
          {
            kind: "directory",
            name: "Plans",
            path: "Projects/Plans",
            children: [
              {
                kind: "file",
                name: "Roadmap.md",
                path: "Projects/Plans/Roadmap.md",
              },
            ],
          },
          {
            kind: "file",
            name: "Alpha.md",
            path: "Projects/Alpha.md",
          },
        ],
      },
    ]);
  });

  it("normalizes file node paths to forward slashes", () => {
    expect(buildMarkdownNoteTree(["Projects\\Plans\\Roadmap.md"])).toEqual([
      {
        kind: "directory",
        name: "Projects",
        path: "Projects",
        children: [
          {
            kind: "directory",
            name: "Plans",
            path: "Projects/Plans",
            children: [
              {
                kind: "file",
                name: "Roadmap.md",
                path: "Projects/Plans/Roadmap.md",
              },
            ],
          },
        ],
      },
    ]);
  });
});

describe("markdown notes", () => {
  it("lists Markdown notes", async () => {
    await expect(listMarkdownNotes(vaultRoot)).resolves.toMatchObject([
      { path: "Today.md", title: "Today" },
    ]);
  });

  it("normalizes Windows inventory paths to forward slashes", async () => {
    await mkdir(path.join(vaultRoot, "Areas"));
    await writeFile(path.join(vaultRoot, "Areas", "Alpha.md"), "# Alpha\n", "utf8");

    const relative = path.relative;
    const separatorDescriptor = Object.getOwnPropertyDescriptor(path, "sep");
    const relativeSpy = vi.spyOn(path, "relative").mockImplementation((from, to) =>
      relative(from, to).replace(/\//g, "\\"),
    );
    Object.defineProperty(path, "sep", { configurable: true, value: "\\" });

    try {
      await expect(listMarkdownNotes(vaultRoot)).resolves.toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: "Areas/Alpha.md", title: "Alpha" }),
        ]),
      );
    } finally {
      if (separatorDescriptor) {
        Object.defineProperty(path, "sep", separatorDescriptor);
      }
      relativeSpy.mockRestore();
    }
  });

  it.runIf(path.sep === "/")("preserves literal backslashes in POSIX note filenames", async () => {
    await mkdir(path.join(vaultRoot, "foo"));
    await writeFile(path.join(vaultRoot, "foo", "bar.md"), "# Nested\n", "utf8");
    await writeFile(path.join(vaultRoot, "foo\\bar.md"), "# Literal backslash\n", "utf8");

    await expect(listMarkdownNotes(vaultRoot)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "foo/bar.md", title: "bar" }),
        expect.objectContaining({ path: "foo\\bar.md", title: "foo\\bar" }),
      ]),
    );
  });

  it("skips dependency, generated, and Dashboard app-state directories when listing Markdown notes", async () => {
    await mkdir(path.join(vaultRoot, "node_modules"));
    await mkdir(path.join(vaultRoot, "dist"));
    await mkdir(path.join(vaultRoot, ".dashboard"));
    await writeFile(path.join(vaultRoot, "node_modules", "README.md"), "# Dependency\n", "utf8");
    await writeFile(path.join(vaultRoot, "dist", "Generated.md"), "# Generated\n", "utf8");
    await writeFile(path.join(vaultRoot, ".dashboard", "Internal.md"), "# Internal\n", "utf8");

    await expect(listMarkdownNotes(vaultRoot)).resolves.toMatchObject([
      { path: "Today.md", title: "Today" },
    ]);
  });

  it("rejects note operations that target Dashboard app-state files", async () => {
    await mkdir(path.join(vaultRoot, ".dashboard"));
    await writeFile(path.join(vaultRoot, ".dashboard", "Internal.md"), "# Internal\n", "utf8");

    await expect(readMarkdownNote(vaultRoot, ".dashboard/Internal.md")).rejects.toThrow(
      "Dashboard app state files are not Markdown notes",
    );
    await expect(
      writeMarkdownNote(vaultRoot, ".dashboard/Internal.md", "# Changed\n", "irrelevant"),
    ).rejects.toThrow("Dashboard app state files are not Markdown notes");
    await expect(renameMarkdownNote(
      vaultRoot,
      ".dashboard/Internal.md",
      "Changed",
      "irrelevant",
    )).rejects.toThrow(
      "Dashboard app state files are not Markdown notes",
    );
    await expect(readFile(path.join(vaultRoot, ".dashboard", "Internal.md"), "utf8")).resolves.toBe(
      "# Internal\n",
    );
    await expect(stat(path.join(vaultRoot, ".dashboard", "Changed.md"))).rejects.toThrow();
  });

  it("rejects symlinked note operations that target Dashboard app-state files", async () => {
    await mkdir(path.join(vaultRoot, ".dashboard"));
    await writeFile(path.join(vaultRoot, ".dashboard", "Internal.md"), "# Internal\n", "utf8");
    await symlink(path.join(vaultRoot, ".dashboard", "Internal.md"), path.join(vaultRoot, "Alias.md"));

    await expect(readMarkdownNote(vaultRoot, "Alias.md")).rejects.toThrow(
      "Symbolic link Markdown notes are not supported",
    );
    await expect(writeMarkdownNote(vaultRoot, "Alias.md", "# Changed\n", "irrelevant")).rejects.toThrow(
      "Symbolic link Markdown notes are not supported",
    );
    await expect(renameMarkdownNote(vaultRoot, "Alias.md", "Changed", "irrelevant")).rejects.toThrow(
      "Symbolic link Markdown notes are not supported",
    );
    await expect(readFile(path.join(vaultRoot, ".dashboard", "Internal.md"), "utf8")).resolves.toBe(
      "# Internal\n",
    );
    await expect(stat(path.join(vaultRoot, "Changed.md"))).rejects.toThrow();
  });

  it("rejects note writes through symlinked parent directories", async () => {
    await mkdir(path.join(vaultRoot, ".dashboard"));
    await symlink(path.join(vaultRoot, ".dashboard"), path.join(vaultRoot, "AliasDir"), "dir");

    await expect(writeMarkdownNote(vaultRoot, "AliasDir/New.md", "# New\n", "irrelevant")).rejects.toThrow(
      "Symbolic link Markdown notes are not supported",
    );
    await expect(stat(path.join(vaultRoot, ".dashboard", "New.md"))).rejects.toThrow();
  });

  it("rejects note writes through symlinked parent directories outside the vault", async () => {
    const outsideDirectory = await mkdtemp(path.join(os.tmpdir(), "dashboard-outside-"));
    await symlink(outsideDirectory, path.join(vaultRoot, "AliasDir"), "dir");

    try {
      await expect(writeMarkdownNote(vaultRoot, "AliasDir/New.md", "# New\n", "irrelevant")).rejects.toThrow(
        "Symbolic link Markdown notes are not supported",
      );
      await expect(stat(path.join(outsideDirectory, "New.md"))).rejects.toThrow();
    } finally {
      await rm(outsideDirectory, { force: true, recursive: true });
    }
  });

  it("rejects note renames through symlinked parent directories", async () => {
    await mkdir(path.join(vaultRoot, ".dashboard"));
    await mkdir(path.join(vaultRoot, "Notes"));
    await symlink(path.join(vaultRoot, ".dashboard"), path.join(vaultRoot, "Notes", "AliasDir"), "dir");
    await writeFile(path.join(vaultRoot, "Notes", "Current.md"), "# Current\n", "utf8");

    await expect(renameMarkdownNote(
      vaultRoot,
      "Notes/AliasDir/Current.md",
      "Renamed",
      "irrelevant",
    )).rejects
      .toThrow("Symbolic link Markdown notes are not supported");
    await expect(stat(path.join(vaultRoot, ".dashboard", "Renamed.md"))).rejects.toThrow();
    await expect(readFile(path.join(vaultRoot, "Notes", "Current.md"), "utf8")).resolves.toBe(
      "# Current\n",
    );
  });

  it("rejects hard-linked Markdown notes before reading, writing, or renaming", async () => {
    const outsideDirectory = await mkdtemp(path.join(os.tmpdir(), "dashboard-outside-"));
    const outsideNotePath = path.join(outsideDirectory, "Hard.md");
    await writeFile(outsideNotePath, "# Outside\n", "utf8");
    await link(outsideNotePath, path.join(vaultRoot, "Hard.md"));

    try {
      await expect(readMarkdownNote(vaultRoot, "Hard.md")).rejects.toThrow(
        "Hard link Markdown notes are not supported",
      );
      await expect(writeMarkdownNote(vaultRoot, "Hard.md", "# Mutated\n", "irrelevant")).rejects.toThrow(
        "Hard link Markdown notes are not supported",
      );
      await expect(renameMarkdownNote(vaultRoot, "Hard.md", "Renamed", "irrelevant")).rejects.toThrow(
        "Hard link Markdown notes are not supported",
      );
      await expect(readFile(outsideNotePath, "utf8")).resolves.toBe("# Outside\n");
      await expect(stat(path.join(vaultRoot, "Renamed.md"))).rejects.toThrow();
    } finally {
      await rm(outsideDirectory, { force: true, recursive: true });
    }
  });

  it("preserves frontmatter when writing raw content", async () => {
    const original = await readMarkdownNote(vaultRoot, "Today.md");
    const updated = original.content.replace("Ship scaffold", "Verify scaffold");

    await writeMarkdownNote(vaultRoot, "Today.md", updated, original.version);

    await expect(readMarkdownNote(vaultRoot, "Today.md")).resolves.toMatchObject({
      content: updated,
    });
  });

  it("DASH-005 R3-S5 serializes same-version writes so only one can succeed", async () => {
    const opened = await readMarkdownNote(vaultRoot, "Today.md");

    const results = await Promise.allSettled([
      writeMarkdownNote(vaultRoot, "Today.md", "# First local draft\n", opened.version),
      writeMarkdownNote(vaultRoot, "Today.md", "# Second local draft\n", opened.version),
    ]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejection = results.find((result) => result.status === "rejected");
    expect(rejection).toMatchObject({
      status: "rejected",
      reason: expect.any(MarkdownNoteVersionConflictError),
    });
    const saved = await readMarkdownNote(vaultRoot, "Today.md");
    expect(["# First local draft\n", "# Second local draft\n"]).toContain(saved.content);
    expect((await readdir(vaultRoot)).filter((entry) => entry.includes(".tmp"))).toEqual([]);
  });

  it("DASH-005 R2-S2 atomically replaces content without changing the note mode", async () => {
    const notePath = path.join(vaultRoot, "Today.md");
    await chmod(notePath, 0o640);
    const opened = await readMarkdownNote(vaultRoot, "Today.md");

    const saved = await writeMarkdownNote(
      vaultRoot,
      "Today.md",
      "# Permission-preserving draft\n",
      opened.version,
    );

    expect(saved).toMatchObject({
      content: "# Permission-preserving draft\n",
      version: createHash("sha256").update("# Permission-preserving draft\n").digest("hex"),
    });
    expect(saved.version).not.toBe(opened.version);
    expect((await stat(notePath)).mode & 0o777).toBe(0o640);
    expect((await readdir(vaultRoot)).filter((entry) => entry.includes(".tmp"))).toEqual([]);
  });

  it("serializes a same-note save and rename without recreating the old path", async () => {
    const opened = await readMarkdownNote(vaultRoot, "Today.md");
    const [writeResult, renameResult] = await Promise.allSettled([
      writeMarkdownNote(vaultRoot, "Today.md", "# Concurrent local draft\n", opened.version),
      renameMarkdownNote(vaultRoot, "Today.md", "Renamed During Save", opened.version),
    ]);

    expect([writeResult.status, renameResult.status].filter((status) => status === "fulfilled"))
      .toHaveLength(1);
    if (renameResult.status === "fulfilled") {
      await expect(readMarkdownNote(vaultRoot, "Today.md")).rejects.toThrow();
      await expect(readMarkdownNote(vaultRoot, "Renamed During Save.md")).resolves.toMatchObject({
        content: expect.stringContaining("# Today"),
      });
    } else {
      await expect(readMarkdownNote(vaultRoot, "Today.md")).resolves.toMatchObject({
        content: "# Concurrent local draft\n",
      });
      await expect(readMarkdownNote(vaultRoot, "Renamed During Save.md")).rejects.toThrow();
    }
  });

  it("renames a Markdown note within its current directory", async () => {
    const opened = await readMarkdownNote(vaultRoot, "Today.md");
    await expect(renameMarkdownNote(
      vaultRoot,
      "Today.md",
      "Renamed Today",
      opened.version,
    )).resolves.toMatchObject({
      path: "Renamed Today.md",
      title: "Renamed Today",
      content: expect.stringContaining("# Today"),
    });

    await expect(readMarkdownNote(vaultRoot, "Renamed Today.md")).resolves.toMatchObject({
      content: expect.stringContaining("# Today"),
    });
    await expect(readMarkdownNote(vaultRoot, "Today.md")).rejects.toThrow();
  });

  it("returns a slash-normalized path when renaming a nested Markdown note", async () => {
    await writeFile(path.join(vaultRoot, "Projects", "Nested.md"), "# Nested\n", "utf8");
    const opened = await readMarkdownNote(vaultRoot, "Projects/Nested.md");

    await expect(renameMarkdownNote(
      vaultRoot,
      "Projects/Nested.md",
      "Renamed Nested",
      opened.version,
    )).resolves.toMatchObject({
      path: "Projects/Renamed Nested.md",
      title: "Renamed Nested",
    });
  });

  it("builds a canonical nested rename path under Windows separator semantics", () => {
    expect(resolveRenamedMarkdownNotePath(
      "Projects\\Nested.md",
      "Renamed Nested",
      "\\",
    )).toBe("Projects/Renamed Nested.md");
    expect(resolveRenamedMarkdownNotePath(
      "literal\\backslash.md",
      "Renamed Literal",
      "/",
    )).toBe("Renamed Literal.md");
  });

  it("rejects a rename when the opened source version changed externally", async () => {
    const opened = await readMarkdownNote(vaultRoot, "Today.md");
    const externalContent = "# External rename edit\n";
    await writeFile(path.join(vaultRoot, "Today.md"), externalContent, "utf8");

    await expect(renameMarkdownNote(
      vaultRoot,
      "Today.md",
      "Renamed Today",
      opened.version,
    )).rejects.toMatchObject({
      name: "MarkdownNoteVersionConflictError",
      expectedVersion: opened.version,
      currentVersion: createHash("sha256").update(externalContent).digest("hex"),
    });
    await expect(readFile(path.join(vaultRoot, "Today.md"), "utf8")).resolves.toBe(externalContent);
    await expect(stat(path.join(vaultRoot, "Renamed Today.md"))).rejects.toThrow();
  });

  it("rejects rename targets that collide with existing Markdown notes", async () => {
    await writeFile(path.join(vaultRoot, "Existing.md"), "# Existing\n", "utf8");

    const opened = await readMarkdownNote(vaultRoot, "Today.md");
    await expect(renameMarkdownNote(
      vaultRoot,
      "Today.md",
      "Existing",
      opened.version,
    )).rejects.toThrow(
      "A note already exists at Existing.md",
    );
    await expect(readMarkdownNote(vaultRoot, "Today.md")).resolves.toMatchObject({
      title: "Today",
    });
  });

  it("rejects unsafe rename titles before writing", async () => {
    await expect(renameMarkdownNote(vaultRoot, "Today.md", "", "irrelevant")).rejects.toThrow(
      "Note title is required",
    );
    await expect(renameMarkdownNote(vaultRoot, "Today.md", "../Escaped", "irrelevant")).rejects.toThrow(
      "Note title cannot include path separators",
    );
    await expect(renameMarkdownNote(vaultRoot, "Today.md", "Nested/Name", "irrelevant")).rejects.toThrow(
      "Note title cannot include path separators",
    );
    await expect(renameMarkdownNote(vaultRoot, "draft.txt", "Draft", "irrelevant")).rejects.toThrow(
      "Only Markdown notes can be renamed",
    );

    await expect(readMarkdownNote(vaultRoot, "Today.md")).resolves.toMatchObject({
      title: "Today",
    });
  });

  it("returns ordered YAML properties when reading a Markdown note", async () => {
    await writeFile(
      path.join(vaultRoot, "Properties.md"),
      [
        "---",
        "created: 2026-06-12",
        "label: \"false\"",
        "published: true",
        "rating: 4",
        "empty:",
        "tags:",
        "  - dashboard",
        "  - vault",
        "nested:",
        "  owner: Taylor",
        "  count: 2",
        "inline: { status: active }",
        "---",
        "",
        "# Properties",
        "",
      ].join("\n"),
      "utf8",
    );

    await expect(readMarkdownNote(vaultRoot, "Properties.md")).resolves.toMatchObject({
      content: expect.stringContaining("# Properties"),
      yamlParseError: null,
      yamlProperties: [
        { name: "created", value: "2026-06-12" },
        { name: "label", value: "false" },
        { name: "published", value: true },
        { name: "rating", value: 4 },
        { name: "empty", value: null },
        { name: "tags", value: ["dashboard", "vault"] },
        { name: "nested", value: { owner: "Taylor", count: 2 } },
        { name: "inline", value: { status: "active" } },
      ],
    });
  });

  it("returns an empty YAML property list for notes without frontmatter or with empty frontmatter", async () => {
    await writeFile(path.join(vaultRoot, "Plain.md"), "# Plain\n", "utf8");
    await writeFile(path.join(vaultRoot, "Empty.md"), "---\n---\n# Empty\n", "utf8");

    await expect(readMarkdownNote(vaultRoot, "Plain.md")).resolves.toMatchObject({
      yamlProperties: [],
      yamlParseError: null,
    });
    await expect(readMarkdownNote(vaultRoot, "Empty.md")).resolves.toMatchObject({
      yamlProperties: [],
      yamlParseError: null,
    });
  });

  it("reports invalid YAML frontmatter without throwing", () => {
    expect(parseMarkdownYamlProperties("---\nfoo: [unterminated\n---\n# Broken\n")).toMatchObject({
      yamlProperties: [],
      yamlParseError: expect.stringContaining("Flow sequence"),
    });
  });

  it("reports missing frontmatter closing delimiters without parsing body delimiters", () => {
    expect(parseMarkdownYamlProperties("---\ntitle: Missing\n# Body\n")).toMatchObject({
      yamlProperties: [],
      yamlParseError: "YAML frontmatter is missing a closing delimiter",
    });

    expect(parseMarkdownYamlProperties("# Body\n\n---\ntitle: Body block\n---\n")).toMatchObject({
      yamlProperties: [],
      yamlParseError: null,
    });
  });

  it("parses CR-only YAML frontmatter while preserving body-only delimiters", () => {
    expect(parseMarkdownYamlProperties("---\rtitle: Classic Mac\rtags:\r  - one\r---\r# Body\r"))
      .toEqual({
        yamlProperties: [
          { name: "title", value: "Classic Mac" },
          { name: "tags", value: ["one"] },
        ],
        yamlParseError: null,
      });

    expect(parseMarkdownYamlProperties("---\rtitle: Missing\r# Body\r")).toMatchObject({
      yamlProperties: [],
      yamlParseError: "YAML frontmatter is missing a closing delimiter",
    });
    expect(parseMarkdownYamlProperties("# Body\r\r---\rtitle: Body block\r---\r")).toEqual({
      yamlProperties: [],
      yamlParseError: null,
    });
  });
});
