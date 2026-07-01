# Design: Dashboard Root App State

## Context

Dashboard is a local-first web workbench over a configured Markdown directory. The current server config is mostly environment-driven: `DASHBOARD_VAULT_PATH` selects the active root, `DASHBOARD_READONLY` controls write mode, and the local API reads and writes Markdown files under that root. The PRD also expects future typed metadata, relations, search, plugins, and index-backed discovery.

Those capabilities need local app-owned state, but that state should remain filesystem-visible and scoped to the user's selected root. A root-level `.dashboard/` directory gives Dashboard a clear home for app configuration files and the local SQLite index without mixing app internals into note browsing.

Taylor explicitly approved using Obsidian as design inspiration. The useful pattern is not Obsidian compatibility; it is the product shape of an inspectable root-level app directory, with app-owned files separated from note content and still traveling with the local Markdown root when the user chooses to move or back it up.

## Goals / Non-Goals

**Goals:**

- Establish `<active-root>/.dashboard/` as Dashboard's app-owned state directory.
- Store Dashboard configuration in files under `.dashboard/`.
- Store the local SQLite index database under `.dashboard/`.
- Ensure Markdown note listing, tree rendering, and note read/write operations ignore `.dashboard/` as user content.
- Keep all app-state filesystem access root-scoped and path-traversal safe.
- Update Epic truth and docs to make the app-state boundary durable.

**Non-Goals:**

- Rename "vault" terminology throughout the codebase.
- Build the complete search/discovery indexing feature if it does not already exist.
- Decide source-control policy for `.dashboard/` in every user's Markdown directory.
- Add plugin-specific config or permission stores.
- Add a broad settings UI for all app configuration.
- Move user Markdown notes, attachments, or Obsidian configuration into `.dashboard/`.
- Read from, write to, migrate, or emulate `.obsidian/` files as part of this change.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: added scope

#### Story Changes

- Added: `DASH-007: Store Dashboard App State Under Root`
- Modified: none.
- Removed: none.

#### Story DASH-007: Store Dashboard App State Under Root

As a local Dashboard user, I want Dashboard-owned configuration and index files to live under the selected Markdown root, so that app state remains visible, portable, and separate from my note content.

##### R1: Root-Level App-State Directory

The system SHALL create or use a `.dashboard/` directory at the active Markdown root for Dashboard-owned local state.

###### Scenario R1-S1: App State Directory Is Created For Writable Root

- WHEN Dashboard starts or needs app-owned state for a writable active root
- THEN `.dashboard/` exists directly under the active root
- AND Dashboard-owned config and index paths resolve inside that directory.

###### Scenario R1-S2: Existing App State Directory Is Reused

- WHEN the active root already contains `.dashboard/`
- THEN Dashboard reuses that directory for app-owned files
- AND it does not overwrite existing recognized configuration without an explicit write path.

##### R2: File-Based App Configuration

The system SHALL store Dashboard app configuration in files under `.dashboard/`.

###### Scenario R2-S1: Config File Loads With Defaults

- WHEN no Dashboard config file exists yet
- THEN Dashboard uses safe defaults
- AND the first persisted app config file is written under `.dashboard/`.

###### Scenario R2-S2: Config File Stays Root Scoped

- WHEN Dashboard reads or writes app configuration
- THEN all config paths stay within `<active-root>/.dashboard/`
- AND path traversal input cannot read or write outside the active root.

##### R3: SQLite Index Location

The system SHALL place the local SQLite index database under `.dashboard/`.

###### Scenario R3-S1: Index Database Path Is Under App State

- WHEN Dashboard initializes or opens the local index
- THEN the SQLite database path resolves under `<active-root>/.dashboard/`
- AND no local index database is created outside the active root.

###### Scenario R3-S2: Index Database Survives Server Restart

- WHEN Dashboard restarts against the same active root
- THEN it can reuse the existing SQLite index database under `.dashboard/`
- AND it does not require rebuilding solely because the server process restarted.

##### R4: App-State Directory Excluded From Notes

The system SHALL exclude `.dashboard/` from Markdown note browsing, scanning, and note read/write operations.

###### Scenario R4-S1: App State Files Do Not Appear As Notes

- WHEN `.dashboard/` contains config files, SQLite files, or Markdown-looking support files
- THEN Dashboard does not list those files in the note browser
- AND the Markdown tree does not render `.dashboard/` as a note directory.

###### Scenario R4-S2: Note Operations Cannot Target App State

- WHEN a note read, write, or rename request targets `.dashboard/`
- THEN Dashboard rejects the request as outside note-content scope
- AND it leaves app-owned files unchanged.

##### Implemented By

Implemented during this change. Current durable implementation truth lives in
`docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` under `DASH-007`.

##### Verified By

Verified during this change. Current durable verification truth lives in
`docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` under `DASH-007`.

##### Verification Gaps

- No known implementation-readiness gaps remain after review remediation.

## Epic File Rules

- Stories live inside the Epic `epic.md` file.
- Do not create `docs/stories/` or individual Story files.
- Preserve the Epic directory as the future home for supporting artifacts such as mockups, screenshots, research, or design notes.
- Epics and Stories are durable but revisable; Stories may be renamed, reordered, split, merged, or moved between Epics as the product matures.
- Treat Story moves as explicit Epic changes that name the source Epic, destination Epic, preserved or changed Story ID, and affected Requirements/Scenarios.
- Keep Story IDs stable even when Story titles change or Stories move between Epics.
- Keep Story IDs unique across active Epics in the app. Existing active Story IDs are `DASH-001` through `DASH-006`; this change reserves `DASH-007`.
- Restart Requirement IDs inside each Story: `R1`, `R2`, `R3`.
- Scope Scenario IDs to their Requirement: `R1-S1`, `R1-S2`, `R2-S1`.
- Do not use generic Scenarios; each Scenario must name the real trigger, state, failure mode, or observable condition.

## Technical Approach

Add an app-state path helper near the filesystem boundary, most likely in `packages/vault-core`, that resolves `<active-root>/.dashboard/`, validates that the resolved path remains under the active root, and creates the directory when the server needs writable app state. Server config can expose derived app-state paths without making the browser responsible for local filesystem decisions.

Introduce a small file-based app configuration layer under `.dashboard/`, starting with a JSON file unless implementation discovers a stronger existing format need. Keep environment variables as startup overrides where they already exist, but make persisted Dashboard-owned configuration live under `.dashboard/`.

Introduce or reserve the SQLite index database path under `.dashboard/`, such as `.dashboard/index.sqlite`. If the actual indexer is not implemented yet, this change should still define and test the path contract so future indexing work cannot accidentally create local database files elsewhere.

Update Markdown scanning and note operations so `.dashboard/` is treated like an app-owned excluded directory. Existing skip-directory behavior already excludes generated/dependency directories; this change should extend that behavior deliberately for `.dashboard/` and add path-target tests for read/write/rename operations.

Use Obsidian's `.obsidian/` pattern as a design reference for the directory boundary: human-inspectable files, app-owned state kept out of note lists, and a predictable root-relative home. Do not use Obsidian file names, schemas, workspace semantics, or plugin manifests unless a future proposal explicitly adds compatibility scope.

## Alternatives Considered

- Option: keep app state outside the active root in an OS app-data directory.
  - Why not: the requested product direction is for visible, portable, root-scoped local app state, and external app-data paths are harder for users to inspect or move with their Markdown directory.
- Option: keep using only environment variables for configuration.
  - Why not: environment variables are useful startup overrides, but they do not provide durable per-root app configuration files.
- Option: store the index database in the repo or process working directory.
  - Why not: that would couple local state to the development checkout or server launch context instead of the selected Markdown root.
- Option: put config and SQLite files at root without `.dashboard/`.
  - Why not: app-owned files would mix with user content and increase the chance they appear in note browsing or source-control diffs.
- Option: store Dashboard state inside `.obsidian/`.
  - Why not: Dashboard should learn from Obsidian's app-directory pattern without coupling its state to another app's private configuration directory.

## Why This Approach

It keeps Dashboard's local-first model explicit. The selected Markdown directory remains the source of truth for user content, while `.dashboard/` becomes the visible boundary for Dashboard-owned local state. This matches the PRD's filesystem transparency principle and gives future indexing, config, and plugin work a stable location without creating hidden global state.

## Implementation Constraints

- Keep all filesystem operations root-scoped and path-traversal safe.
- Do not let `.dashboard/` appear in Markdown note listing or tree browsing.
- Do not put secrets, credentials, tokens, or private runtime dumps in config files.
- Keep app-state writes compatible with read-only mode decisions; implementation must decide which startup/state operations are allowed when note writes are disabled and test that behavior.
- Do not rename public API fields or UI terminology broadly as part of this change.
- Use existing package manager and test structure; avoid new dependencies unless SQLite support requires one and the tradeoff is documented.

## Verification Strategy

- Unit tests in `packages/vault-core` for app-state path resolution, directory creation/reuse, root containment, `.dashboard/` scan exclusion, and note-operation rejection for `.dashboard/` targets.
- Server tests in `apps/server` for config/index path exposure or initialization behavior, read-only behavior, and root switching behavior if app state must rebind when the active root changes.
- E2E smoke only if the UI exposes `.dashboard/` state or mode; otherwise keep browser tests focused on verifying `.dashboard/` files do not appear in the note tree.
- `pnpm test`, `pnpm typecheck`, and targeted Playwright checks when UI-visible behavior is affected.

## Decisions

- Use `.dashboard/` directly under the active Markdown root.
- Use Obsidian's root-level app-state directory pattern as inspiration, not as a compatibility target.
- Keep the requested terminology change for "vault" out of this proposal.
- Add Story `DASH-007` under `DASH-E001`.
- Require a public changelog entry because this changes local app-state behavior users may observe on disk.
- Treat full indexing behavior as deferred unless an indexer already exists and only needs path relocation.
- Use `.dashboard/config.json` as the initial file-based app config.
- Use `.dashboard/index.sqlite` as the local SQLite index database path.
- Initialize a minimal SQLite metadata table now so the path is a real SQLite database while full index population remains deferred.
- Allow app-state initialization in read-only note mode because read-only mode blocks note writes, not Dashboard's own read/index state setup.

## Risks / Trade-Offs

- Some users may commit `.dashboard/` accidentally if their Markdown directory is under source control. Documentation should explain that it is Dashboard-owned local state and may contain derived index files.
- Read-only mode semantics need care: creating `.dashboard/` is an app-state write even if note writes are disabled. The implementation should make the chosen behavior explicit and tested.
- SQLite support may introduce a dependency or native install constraint if it is not already present.
- A future terminology rename from "vault" to another root concept may touch the same code paths; this change should avoid unnecessary naming churn now.
- Obsidian inspiration can accidentally turn into implied compatibility if docs are loose; implementation docs should state that `.dashboard/` is Dashboard-owned and separate from `.obsidian/`.

## Implementation-Discovery Questions

- Resolved during implementation:
  - Config starts at `.dashboard/config.json` with a version marker and reuses existing recognized JSON config without overwriting it.
  - SQLite index starts at `.dashboard/index.sqlite` and initializes a metadata table.
  - Read-only note mode still permits app-state initialization needed for read/index behavior; note writes and renames remain blocked.
