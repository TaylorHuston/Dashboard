# Proposal: Dashboard Root App State

## Why

Dashboard currently treats the configured Markdown directory as the content root, but app-owned state is still implicit or environment-driven. As Dashboard grows into typed metadata, relations, search, plugins, and indexed discovery, it needs a predictable local place for app configuration and derived indexes without hiding that state outside the user's chosen directory.

This change proposes a root-level `.dashboard/` directory inside the active Markdown directory. That directory will hold Dashboard-owned configuration files and the local SQLite index database. The term "vault" is temporary in the current code and docs; this proposal treats it as the active Markdown directory root and avoids expanding product terminology.

Taylor explicitly approved taking inspiration from Obsidian's root-level `.obsidian/` app-state pattern when designing and implementing this, while keeping Dashboard's files, formats, and behavior independent.

## What Changes

- Create and use `<active-root>/.dashboard/` as Dashboard's app-state directory.
- Store app configuration in files under `.dashboard/`.
- Store the local SQLite index database under `.dashboard/`.
- Keep `.dashboard/` out of Markdown note browsing and note read/write flows.
- Add tests that prove `.dashboard/` is root-scoped, ignored as note content, and created or validated safely.

## Epic Actions

### New Epic Directories

- None proposed.

### Existing Epic Directory Updates

- Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.

## Epic Story Changes

- Add `DASH-007: Store Dashboard App State Under Root`.
- `DASH-007` belongs in `DASH-E001` because it extends the core local Markdown editing foundation with the app-owned state boundary needed by configuration and indexing.

## Change Folder

- Active location: `docs/changes/2026-06-30-dashboard-root-app-state/`
- Closed location: `docs/changes/closed/2026-06-30-dashboard-root-app-state/`

## Impact

- Product: users and future tooling get a visible, portable app-state directory under the selected Markdown root.
- Code: server configuration and vault-core filesystem helpers will need an app-state path, safe directory creation/validation, and note-scan exclusion for `.dashboard/`.
- Tests: unit and API tests should cover app-state path resolution, note-scan exclusion, config file placement, SQLite path placement, and path traversal safety. Browser E2E may only need a smoke assertion if UI exposes the location.
- Docs: README, Epic truth, and SDD ledgers should describe `.dashboard/` as app-owned local state.

## Changelog Impact

- Required: required
- Category: Added
- Public summary: Dashboard now stores app-owned local configuration and index state under a root-level `.dashboard/` directory.

## Questions And Readiness

### Blocking Questions

- None. The requested location and contents are clear enough to plan and start implementation.

### Implementation-Discovery Questions

- Exact config schema:
  - Default path: start with a small JSON config file under `.dashboard/`, such as `.dashboard/config.json`, for app-level settings that are currently environment-only or needed by future index behavior.
  - Evidence needed: current server config shape and tests for loading defaults, preserving explicit environment overrides, and writing only app-owned config files.
  - Replan trigger: implementation discovers that config must be split across multiple independently versioned files or requires a migration format beyond a simple first config file.
- SQLite index ownership:
  - Default path: place the local SQLite database under `.dashboard/index.sqlite` or a similarly explicit filename chosen during implementation.
  - Evidence needed: current or introduced index module path resolution and tests that no SQLite file is created outside `.dashboard/`.
  - Replan trigger: implementation discovers a pre-existing index database that must be migrated, merged, or preserved under another compatibility path.

### Deferred Scope

- Renaming product terminology away from "vault" across code and docs.
- Building the full search/discovery indexer if no indexer exists yet; this change only establishes the local state home and SQLite path contract.
- UI for editing every Dashboard config value.
- Plugin-specific config schemas or plugin permission stores.
- Syncing `.dashboard/` across machines or deciding whether users should commit it to source control.
- Direct compatibility with Obsidian's `.obsidian/` config, workspace, theme, or plugin file formats.

## Apply Readiness

- Status: ready
- Reason: no blocking questions remain; remaining uncertainty is implementation-discovery around first-file schema and exact SQLite filename, with conservative defaults and replan triggers recorded.
