import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  extractTasksFromMarkdown,
  listMarkdownNotes,
  readMarkdownNote,
  resolveVaultPath,
  writeMarkdownNote,
} from "./index.js";

let vaultRoot: string;

beforeEach(async () => {
  vaultRoot = await mkdtemp(path.join(os.tmpdir(), "dashboard-vault-"));
  await writeFile(
    path.join(vaultRoot, "Today.md"),
    "---\ncreated: 2026-06-11\n---\n\n# Today\n\n- [ ] Ship scaffold\n",
    "utf8",
  );
});

afterEach(async () => {
  await rm(vaultRoot, { force: true, recursive: true });
});

describe("vault path safety", () => {
  it("allows paths inside the vault", () => {
    expect(resolveVaultPath(vaultRoot, "Today.md")).toBe(path.join(vaultRoot, "Today.md"));
  });

  it("rejects paths outside the vault", () => {
    expect(() => resolveVaultPath(vaultRoot, "../secrets.md")).toThrow(
      "Path escapes vault root",
    );
  });
});

describe("markdown notes", () => {
  it("lists Markdown notes", async () => {
    await expect(listMarkdownNotes(vaultRoot)).resolves.toMatchObject([
      { path: "Today.md", title: "Today" },
    ]);
  });

  it("preserves frontmatter when writing raw content", async () => {
    const original = await readMarkdownNote(vaultRoot, "Today.md");
    const updated = original.content.replace("Ship scaffold", "Verify scaffold");

    await writeMarkdownNote(vaultRoot, "Today.md", updated);

    await expect(readMarkdownNote(vaultRoot, "Today.md")).resolves.toMatchObject({
      content: updated,
    });
  });
});

describe("tasks", () => {
  it("extracts Markdown task checkboxes", () => {
    expect(
      extractTasksFromMarkdown("Today.md", "- [ ] Open\n- [x] Done\nPlain text"),
    ).toEqual([
      { path: "Today.md", line: 1, text: "Open", completed: false },
      { path: "Today.md", line: 2, text: "Done", completed: true },
    ]);
  });
});
