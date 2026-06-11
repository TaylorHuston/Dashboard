import { constants as fsConstants, promises as fs } from "node:fs";
import path from "node:path";

export * from "./markdown-note-tree.js";

export interface NoteSummary {
  path: string;
  title: string;
  updatedAt: string;
}

export interface MarkdownNote extends NoteSummary {
  content: string;
}

export interface VaultTask {
  path: string;
  line: number;
  text: string;
  completed: boolean;
}

export interface VaultSummary {
  vaultRoot: string;
  notes: number;
  tasks: number;
  readonly: boolean;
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

export function toVaultPath(vaultRoot: string, absolutePath: string): string {
  return path.relative(path.resolve(vaultRoot), path.resolve(absolutePath));
}

export function isMarkdownFile(filePath: string): boolean {
  return filePath.toLowerCase().endsWith(".md");
}

export function noteTitleFromPath(notePath: string): string {
  return path.basename(notePath, path.extname(notePath));
}

export async function listMarkdownNotes(vaultRoot: string): Promise<NoteSummary[]> {
  const notes: NoteSummary[] = [];

  async function walk(directory: string): Promise<void> {
    const entries = await fs.readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith(".")) {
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
      const notePath = toVaultPath(vaultRoot, absolutePath);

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

  const absolutePath = resolveVaultPath(vaultRoot, notePath);
  const [content, stat] = await Promise.all([
    fs.readFile(absolutePath, "utf8"),
    fs.stat(absolutePath),
  ]);

  return {
    path: notePath,
    title: noteTitleFromPath(notePath),
    updatedAt: stat.mtime.toISOString(),
    content,
  };
}

export async function writeMarkdownNote(
  vaultRoot: string,
  notePath: string,
  content: string,
): Promise<MarkdownNote> {
  if (!isMarkdownFile(notePath)) {
    throw new Error("Only Markdown notes can be written");
  }

  const absolutePath = resolveVaultPath(vaultRoot, notePath);
  await fs.writeFile(absolutePath, content, "utf8");
  return readMarkdownNote(vaultRoot, notePath);
}

export function extractTasksFromMarkdown(pathname: string, content: string): VaultTask[] {
  return content
    .split(/\r?\n/)
    .flatMap((line, index) => {
      const match = /^(\s*)- \[([ xX])\] (.+)$/.exec(line);

      if (!match) {
        return [];
      }

      return [
        {
          path: pathname,
          line: index + 1,
          text: match[3],
          completed: match[2].toLowerCase() === "x",
        },
      ];
    });
}

export async function listVaultTasks(vaultRoot: string): Promise<VaultTask[]> {
  const notes = await listMarkdownNotes(vaultRoot);
  const tasks = await Promise.all(
    notes.map(async (note) => {
      const content = await fs.readFile(resolveVaultPath(vaultRoot, note.path), "utf8");
      return extractTasksFromMarkdown(note.path, content);
    }),
  );

  return tasks.flat();
}

export async function getVaultSummary(
  vaultRoot: string,
  readonly: boolean,
): Promise<VaultSummary> {
  const [notes, tasks] = await Promise.all([
    listMarkdownNotes(vaultRoot),
    listVaultTasks(vaultRoot),
  ]);

  return {
    vaultRoot: path.resolve(vaultRoot),
    notes: notes.length,
    tasks: tasks.length,
    readonly,
  };
}
