# Data Model

Dashboard works with local Markdown files and app-owned local state. Markdown remains the source of truth for note content.

## Source Of Truth

| Data | Source Of Truth | Notes |
|---|---|---|
| Note content | Markdown files under the active root | Preserve source text and Obsidian-oriented syntax. |
| Opened note version | SHA-256 of the exact UTF-8 Markdown content | Opaque compare-and-save token returned on reads and successful writes; not persisted separately. |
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
- Pi prompt requests must identify the browser's opened root. A mismatch is rejected without note or index content, and accepted selected-note/search context remains bound to one captured root for the full agent request.
- Symlinks and hard links require explicit handling so note operations cannot escape the selected root.
- Browser code must not receive unrestricted filesystem authority.

## Note Write Concurrency

- A note read returns the exact source plus its opaque content version.
- Editor changes retain every untouched source line separator; inserted line breaks use the adjacent separator rather than normalizing the whole note.
- A note write requires the version and directory root that were opened; title rename requires the same opened-root authority. The local API captures the accepted root before asynchronous work so another tab's root switch cannot redirect an operation. Vault-core serializes same-path save/rename operations, compares the current version again immediately before replacement, and rejects detected stale writes without changing the file or refreshing the derived index.
- Successful writes use same-directory atomic replacement, preserve the existing file mode, and return the new content version.
- Conflict recovery is explicit: the browser retains its local draft until the user confirms reloading canonical source.
- The local filesystem has no cross-process atomic compare-and-swap primitive honored by arbitrary editors. A non-cooperating process that writes in the final interval between Dashboard's last comparison and atomic rename is a residual race; same-process Dashboard operations are serialized, and normal external edits completed before the final comparison are rejected.

## Change Rules

- Update this doc when `.dashboard/` files, index semantics, note parsing, root switching, or write-path ownership changes.
- Update affected Epics and active SDD change artifacts when user-visible behavior changes.
