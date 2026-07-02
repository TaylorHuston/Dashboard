# Data Model

Dashboard works with local Markdown files and app-owned local state. Markdown remains the source of truth for note content.

## Source Of Truth

| Data | Source Of Truth | Notes |
|---|---|---|
| Note content | Markdown files under the active root | Preserve source text and Obsidian-oriented syntax. |
| Frontmatter properties | Leading YAML frontmatter in Markdown files | Parsed for display; source text stays canonical. |
| Active root / app config | `.dashboard/config.json` | Dashboard-owned app state under the selected root. |
| Local index | `.dashboard/index.sqlite` | Disposable derived catalog and search state; rebuild from Markdown. |
| Obsidian settings | `.obsidian/` | Owned by Obsidian, not Dashboard. |

## Local State Rules

- Dashboard-owned state lives under `.dashboard/` at the active Markdown directory root.
- `.dashboard/` must be excluded from note browsing, note reads/writes, and note rename operations.
- The SQLite index is a cache, not product truth.
- The index may contain derived catalog rows and title/path/body full-text search rows.
- If the index is missing, stale, or invalid, the app should be able to rebuild it from Markdown files.

## Path Safety

- Every read, write, rename, browse, and root-switch operation must validate and confine paths to the active root.
- Symlinks and hard links require explicit handling so note operations cannot escape the selected root.
- Browser code must not receive unrestricted filesystem authority.

## Change Rules

- Update this doc when `.dashboard/` files, index semantics, note parsing, root switching, or write-path ownership changes.
- Update affected Epics and active SDD change artifacts when user-visible behavior changes.
