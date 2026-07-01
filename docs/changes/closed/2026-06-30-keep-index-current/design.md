# Design: Keep Dashboard Index Current

## Context

`DASH-007` established `<active-root>/.dashboard/`, `.dashboard/config.json`, and `.dashboard/index.sqlite`. The SQLite file currently initializes a metadata table and survives server restarts, but it does not yet contain the derived Markdown file catalog that future index-backed behavior will need.

ADR `docs/adrs/2026-06-30-disposable-sqlite-index.md` is accepted and constrains this change: SQLite is disposable derived state; Markdown notes and Dashboard-owned plaintext files are canonical. Any index freshness design must recover from a deleted database by scanning source files.

Dashboard currently runs as a Vite React UI with a local Node HTTP server. If Dashboard later moves to Next.js, this design should still keep index ownership in local Node/server-side code rather than browser UI or request handlers as canonical state owners.

## Goals / Non-Goals

**Goals:**

- Populate `.dashboard/index.sqlite` with a rebuildable file-level Markdown index.
- Keep the file-level index current for Markdown file creation, edits, deletes, moves, and renames.
- Reconcile from source files on startup, active-root switch, and after missed watcher events.
- Keep Dashboard writes and renames fast-indexed without making SQLite canonical.
- Preserve `.dashboard/` exclusion, path safety, and read-only note-write semantics.
- Prove the index can be deleted and rebuilt from Markdown/plaintext sources.

**Non-Goals:**

- Full-text search UI.
- Backlink/outgoing-link graph surfaces.
- Chunked content indexing, embeddings, AI/RAG indexes, or generated summaries.
- Durable workflow queues whose only state is SQLite.
- Updating Markdown links or embeds after file moves or renames.
- Multi-device sync or source-control policy for `.dashboard/`.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: added scope

#### Story Changes

- Added: `DASH-008: Keep Dashboard Index Current`
- Modified: none proposed.
- Removed: none proposed.

#### Story DASH-008: Keep Dashboard Index Current

As a local Dashboard user, I want Dashboard's local index to reflect Markdown files as they are created, edited, moved, renamed, or deleted, so that index-backed views stay trustworthy while my Markdown files remain the source of truth.

##### R1: Rebuildable File Catalog

The system SHALL store a derived Markdown file catalog in `.dashboard/index.sqlite` that can be rebuilt from Markdown/plaintext source files.

###### Scenario R1-S1: Initial Reconciliation Populates Catalog

- WHEN Dashboard starts against an active Markdown root
- THEN the local index contains one current file-catalog row for each indexed Markdown note under the root
- AND `.dashboard/` files are not indexed as note content.

###### Scenario R1-S2: Deleted Database Rebuilds From Source

- WHEN `.dashboard/index.sqlite` is deleted before Dashboard starts
- THEN Dashboard recreates the database
- AND rebuilds the file catalog from Markdown/plaintext source files
- AND no user-authored Markdown content or app configuration is lost.

##### R2: Source-File Reconciliation

The system SHALL reconcile the index from source files so file creation, edits, deletes, moves, and renames outside Dashboard are reflected in the derived catalog.

###### Scenario R2-S1: External Create And Edit Are Indexed

- WHEN a Markdown file is created or edited under the active root outside Dashboard
- THEN the next reconciliation records the new path, metadata, and content hash in the index
- AND existing stale metadata for that path is replaced.

###### Scenario R2-S2: External Delete Is Removed

- WHEN a previously indexed Markdown file no longer exists under the active root
- THEN the next reconciliation removes that file from the active file catalog
- AND later index reads do not report the deleted note as current.

###### Scenario R2-S3: External Move Or Rename Updates Paths

- WHEN a Markdown file is moved or renamed under the active root outside Dashboard
- THEN the next reconciliation indexes the new relative path
- AND removes the old relative path from the active file catalog.

##### R3: Running-App Freshness

The system SHALL keep the index current while Dashboard is running by combining direct app mutation hooks with debounced filesystem watcher hints.

###### Scenario R3-S1: Dashboard Write Refreshes Index

- WHEN Dashboard successfully writes Markdown content through the local API
- THEN the index refreshes the affected file entry or schedules it for prompt refresh
- AND the Markdown write remains the source-of-truth operation.

###### Scenario R3-S2: Dashboard Rename Refreshes Index

- WHEN Dashboard successfully renames a Markdown note through the local API
- THEN the index removes or updates the old relative path
- AND records the new relative path as current.

###### Scenario R3-S3: Watcher Hint Refreshes External Change

- WHEN the running app receives a filesystem change hint for a Markdown path under the active root
- THEN Dashboard debounces the hint and refreshes the relevant index entry or parent directory
- AND missed or duplicated watcher events remain repairable by reconciliation.

##### R4: Freshness State And Failure Recovery

The system SHALL make index freshness failures recoverable without treating SQLite as canonical application state.

###### Scenario R4-S1: Index Failure Does Not Roll Back Note Writes

- WHEN a Markdown write or rename succeeds but the index refresh fails
- THEN Dashboard preserves the filesystem change
- AND records or exposes that the derived index needs reconciliation.

###### Scenario R4-S2: Root Switch Rebinds Index Lifecycle

- WHEN the active root changes successfully
- THEN Dashboard stops indexing the previous root
- AND initializes, reconciles, and watches the new active root's `.dashboard/index.sqlite`.

###### Scenario R4-S3: Periodic Reconciliation Repairs Missed Events

- WHEN a watcher event is missed, duplicated, or delivered out of order
- THEN a later reconciliation compares the source files to indexed metadata
- AND repairs stale, missing, or deleted rows.

##### Implemented By

Implemented in `packages/vault-core/src/index.ts`, `apps/server/src/server.ts`, and `apps/server/src/http.ts`. The durable implementation map lives in `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` under `DASH-008`.

##### Verified By

Verified by focused vault-core and server tests plus workspace test/typecheck/build checks. The durable verification map lives in `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` under `DASH-008`.

##### Verification Gaps

- No known implementation-readiness gaps remain.

## Epic File Rules

- Stories live inside the Epic `epic.md` file.
- Do not create `docs/stories/` or individual Story files.
- Preserve the Epic directory as the future home for supporting artifacts such as mockups, screenshots, research, or design notes.
- Epics and Stories are durable but revisable; Stories may be renamed, reordered, split, merged, or moved between Epics as the product matures.
- Keep Story IDs stable even when Story titles change or Stories move between Epics.
- Keep Story IDs unique across active Epics in the app. Existing active Story IDs are `DASH-001` through `DASH-007`; this change reserves `DASH-008`.
- Restart Requirement IDs inside each Story: `R1`, `R2`, `R3`.
- Scope Scenario IDs to their Requirement: `R1-S1`, `R1-S2`, `R2-S1`.
- Do not use generic Scenarios such as "WHEN this Story's workflow is exercised"; name the real trigger, state, failure mode, or observable condition.

## Technical Options

### Option 1: Reconcile On Demand Without Watchers

- Summary: Rebuild or reconcile the index only on startup, root switch, and explicit API calls such as note list refresh.
- User impact: Correct after refresh/restart but not consistently current during long-running sessions with external edits.
- Implementation complexity: Low to medium.
- Reversibility: High.
- Data / schema impact: Requires the same derived file-catalog schema but no watcher state.
- Auth / security impact: Minimal beyond existing path containment.
- Testability: Straightforward with deterministic filesystem fixtures.
- Operational risk: Lower runtime complexity, but higher stale-index risk.
- Fit with project conventions: Fits local-first and disposable-index rules, but does not satisfy "kept up to date" while the app is running.

### Option 2: Local Index Service With Reconciliation And Watcher Hints

- Summary: Add a server-side index lifecycle that reconciles on startup/root switch, hooks Dashboard writes/renames, watches the active root while running, debounces events, and periodically self-heals.
- User impact: Index-backed surfaces stay current in normal use and recover from app-closed edits on startup.
- Implementation complexity: Medium.
- Reversibility: Medium; the schema and lifecycle are contained under `.dashboard/index.sqlite` and local server/vault-core modules.
- Data / schema impact: Adds rebuildable file-catalog and metadata tables to `.dashboard/index.sqlite`.
- Auth / security impact: Requires the same root containment, `.dashboard/` exclusion, symlink, and hard-link protections used by note/app-state paths.
- Testability: Good with unit tests for reconciliation and API tests for root-switch/app-write hooks; watcher behavior needs adapter-level fake or integration coverage.
- Operational risk: Watcher event behavior can be noisy or lossy, so reconciliation must remain authoritative.
- Fit with project conventions: Best fit for local-first Dashboard and the disposable SQLite ADR.

### Option 3: External Desktop Daemon Or Scheduled Worker

- Summary: Run a separate long-lived process outside the app server to own all indexing and file watching.
- User impact: Could keep the index warm even when the UI is closed if the daemon keeps running.
- Implementation complexity: High.
- Reversibility: Low to medium because install/startup lifecycle becomes part of the product.
- Data / schema impact: Similar file-catalog schema, plus inter-process coordination.
- Auth / security impact: Larger local attack surface and more process-boundary failure modes.
- Testability: Harder; requires daemon lifecycle tests and local process management.
- Operational risk: High for the current app stage.
- Fit with project conventions: Premature for the current Vite + local Node server app.

## Selected Approach

Use Option 2: a local server-side index service with reconciliation and watcher hints.

The implementation should add a small index module behind vault-core/server boundaries that can:

- Open `.dashboard/index.sqlite` through the existing root-scoped app-state path helpers.
- Maintain a rebuildable Markdown file catalog table keyed by root-relative Markdown path.
- Store file metadata such as path, title, size, mtime, content hash, and indexed timestamp.
- Reconcile by scanning the active root for Markdown files, excluding `.dashboard/` and other ignored/generated directories, upserting current rows, and removing rows for missing files.
- Refresh targeted rows after Dashboard note writes and renames without treating index refresh as the canonical write.
- Start, stop, and rebind watcher lifecycle when the server starts or active root changes.
- Debounce watcher hints and schedule targeted or directory-level refreshes.
- Run a periodic or manually triggerable reconciliation so missed watcher events do not remain permanent.

The implementation should avoid putting durable workflow truth in SQLite. If any future queue or status must survive database deletion, that state belongs in Markdown/plaintext or must be recomputable during reconciliation.

## Alternatives Considered

- Option: Reconcile only on startup.
  - Why not: It handles app-closed edits but does not satisfy running-app freshness for external edits.
- Option: Let Next.js or framework request handlers own index state later.
  - Why not: The app may move to Next.js, but request handlers should orchestrate server-side index logic rather than become the canonical owner of local file state.
- Option: Add a desktop daemon now.
  - Why not: It expands installation, lifecycle, and security scope before the in-app indexer proves the workflow.

## Why This Approach

The selected approach gives Dashboard a clear freshness loop while preserving the source-of-truth boundary. Startup and root-switch reconciliation handle edits made while Dashboard is closed. Direct app hooks keep Dashboard-originated writes fresh. Watcher hints improve responsiveness for external edits while the app is running. Periodic reconciliation makes watcher loss recoverable.

This matches the current project conventions: privileged filesystem work stays in `apps/server` or `packages/vault-core`, the browser remains a client of local API behavior, and SQLite remains app-owned local derived state under `.dashboard/`.

## ADRs

- Required: no new ADR
- ADR path: `docs/adrs/2026-06-30-disposable-sqlite-index.md`
- Decision summary: Existing accepted ADR requires `.dashboard/index.sqlite` to remain disposable derived state and Markdown/plaintext files to remain canonical.
- Reconsider when: The ADR's reconsideration signals are met, such as intentionally adding non-plaintext canonical state or multi-device collaboration with explicit conflict semantics.

## Implementation Constraints

- Do not index `.dashboard/` as note content.
- Do not mutate Markdown files during index reconciliation.
- Do not fail or roll back a successful note write solely because derived index refresh fails.
- Keep index lifecycle server-side; browser UI must not get direct filesystem or SQLite access.
- Preserve existing symlink, hard-link, root-containment, read-only note-write, and app-state path safety rules.
- Treat watcher events as hints; reconciliation remains authoritative.
- Add a dependency such as `chokidar` only if it materially reduces watcher complexity and tests/documentation capture the reason.
- Keep the initial schema focused on file-level freshness; defer search/chunk/backlink schemas.

## Verification Strategy

- Unit tests in `packages/vault-core` for file-catalog schema initialization, source scan reconciliation, create/edit/delete/rename/move detection, `.dashboard/` exclusion, database deletion rebuild, and path containment.
- Server/API tests for startup reconciliation, root-switch rebinding, Dashboard write and rename hooks, index failure recovery, and no note-write rollback on index failure.
- Watcher adapter tests with fake events for debouncing, duplicate events, missing events repaired by reconciliation, and root-switch watcher shutdown.
- Focused E2E only if index status becomes visible in the browser; otherwise keep browser tests to existing note tree behavior and use API/unit proof for index correctness.
- Full verification should include `pnpm test`, `pnpm typecheck`, and targeted Playwright checks only if UI-visible behavior changes.

## Decisions

- Reserve `DASH-008` for file-level index freshness under `DASH-E001`.
- Use reconciliation from Markdown/plaintext sources as the authoritative freshness mechanism.
- Use watcher events only as optimization hints.
- Start with Node's built-in filesystem watcher plus periodic reconciliation instead of adding `chokidar`; recursive watch falls back to a root-level watcher when unavailable, and reconciliation remains the repair path.
- Keep full search, backlinks, chunking, and AI/RAG indexing out of scope.
- Use the accepted disposable SQLite ADR rather than creating a new ADR for this change.

## Risks / Trade-Offs

- File watcher APIs can be platform-specific, lossy, duplicated, or noisy; authoritative reconciliation is required to keep correctness simple.
- A full startup scan may be slow for large vaults until incremental hashing and scheduling are optimized.
- Returning successful note writes while the index is stale requires a clear stale/error status or diagnostic path.
- Move/rename detection may initially be represented as old-row removal plus new-row insertion; preserving durable identity across moves is deferred unless implementation discovers it is needed for this story.
- Introducing a watcher dependency improves reliability but adds maintenance surface.
