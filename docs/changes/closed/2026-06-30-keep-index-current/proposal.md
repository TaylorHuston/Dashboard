# Proposal: Keep Dashboard Index Current

## Why

Dashboard now creates `.dashboard/index.sqlite` under the active Markdown root, but the database only has the initial metadata table. As soon as Dashboard uses the index for search, metadata, backlinks, or discovery, stale rows would make the app misrepresent files that were created, edited, deleted, moved, or renamed inside or outside Dashboard.

The index must stay current without violating the accepted architecture rule that SQLite is disposable derived state and Markdown/plaintext files are the source of truth.

## What Changes

This change proposes the first real Dashboard index freshness loop:

- Populate `.dashboard/index.sqlite` with a rebuildable Markdown file catalog.
- Reconcile the index from Markdown source files on startup and active-root switch.
- Keep the index current after Dashboard writes or renames notes.
- Watch the active root while Dashboard is running and use filesystem events as debounced refresh hints.
- Repair missed watcher events through reconciliation, including edits made while Dashboard was not running.
- Preserve `.dashboard/` exclusion and path-containment guarantees from `DASH-007`.

The scoped index content is file-level metadata needed to prove freshness. Full search, backlinks, relation graphs, chunking, and AI/RAG indexes remain deferred.

## Epic Actions

### New Epic Directories

- None proposed.

### Existing Epic Directory Updates

- Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.

## Epic Story Changes

- Add `DASH-008: Keep Dashboard Index Current`.
- `DASH-008` belongs in `DASH-E001` because it extends the core local Markdown editing foundation with the derived index freshness needed for reliable browsing, metadata, and future discovery surfaces.
- Existing Stories `DASH-001` through `DASH-007` remain in place.

## Change Folder

- Active location: `docs/changes/2026-06-30-keep-index-current/`
- Closed location: `docs/changes/closed/2026-06-30-keep-index-current/`

## Impact

- Product: Dashboard's local app-state index becomes meaningfully current for Markdown file changes rather than just present on disk.
- Code: vault-core and server indexing paths will need a rebuildable SQLite schema, reconciliation routines, mutation hooks, and a local watcher lifecycle.
- Tests: unit and API tests should cover rebuild, create/edit/delete/rename/move reconciliation, app write hooks, watcher-hint processing, stale/error recovery, and disposable database rebuild.
- Docs: README, Epic truth, and SDD ledgers should describe the index as derived, rebuildable state.
- ADRs: Uses accepted ADR `docs/adrs/2026-06-30-disposable-sqlite-index.md`; no new ADR proposed.

## Changelog Impact

- Required: yes
- Category: Added
- Public summary: Dashboard keeps its local `.dashboard/index.sqlite` file catalog current as Markdown files change, while preserving Markdown/plaintext files as the source of truth.

## Open Questions

- Whether the initial implementation should expose an index freshness/status field in the existing vault summary API, a separate local API route, or only test/diagnostic evidence.
- Whether to add a watcher dependency such as `chokidar` immediately or start with a narrower Node watcher adapter after implementation spikes prove it is sufficient.
