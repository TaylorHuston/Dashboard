# Design: Indexed Search UI

## Context

`DASH-008` made `.dashboard/index.sqlite` a current, rebuildable Markdown file catalog. That catalog stores path, title, size, modified time, content hash, and indexed timestamp, and it is refreshed by root switch, API writes/renames, targeted watcher hints, periodic reconciliation, and explicit rebuilds. It deliberately does not store searchable body text yet, and the web UI still shows a directory tree built from `/api/notes`.

The requested change is to make the index useful from the UI by adding fast local search. Search should remain local-first, source-preserving, and recoverable from Markdown files.

## Goals / Non-Goals

**Goals:**

- Let users search notes in the Dashboard UI by title, path, and Markdown body content.
- Use `.dashboard/index.sqlite` as a rebuildable local search index.
- Keep search results current with the same reconciliation/write/rename/root-switch lifecycle introduced by `DASH-008`.
- Open search results through the existing note selection/read workflow and preserve unsaved-draft protection.
- Keep search local to the user's machine and active root.

**Non-Goals:**

- Semantic search, embeddings, RAG, hosted indexing, or external search services.
- Backlinks, outgoing links, unresolved links, relation-aware discovery, or graph views.
- Saved queries, advanced query syntax, filters/facets, tags/property search, or search history.
- Replacing the directory tree as the primary browse surface.
- Making SQLite canonical state; Markdown files remain the source of truth.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: added scope

#### Story Changes

- Added: `DASH-009: Search Indexed Markdown Files`
- Modified: Deferred Scope should no longer list basic local indexed title/path/body search as deferred after implementation.
- Removed: none.

#### Story DASH-009: Search Indexed Markdown Files

As a local Dashboard user, I want to search my indexed Markdown notes from the UI, so that I can quickly open the note I need without manually navigating the directory tree.

##### R1: Search Input And Results

The system SHALL provide a local search UI for the active Markdown root.

###### Scenario R1-S1: Query Returns Matching Notes

- WHEN the user enters a non-empty search query
- THEN Dashboard shows matching Markdown notes from the active root
- AND each result identifies the note by title and relative path
- AND matching body content includes a short local snippet when available.

###### Scenario R1-S2: Empty Query Clears Search Results

- WHEN the search query is empty
- THEN Dashboard shows the normal browse tree without stale search results
- AND the selected note remains unchanged.

###### Scenario R1-S3: No Results State Is Recoverable

- WHEN a non-empty search query has no matches
- THEN Dashboard shows a no-results state
- AND the user can clear or change the query without changing the selected note.

##### R2: Local Indexed Search Source

The system SHALL answer search queries from the disposable local index for the active root.

###### Scenario R2-S1: Search Covers Title, Path, And Body Text

- WHEN an indexed Markdown note contains the query in its title, relative path, or Markdown body
- THEN the search API can return that note as a result
- AND the result preserves the note's relative path for the existing read API.

###### Scenario R2-S2: Rebuilt Database Restores Search

- WHEN `.dashboard/index.sqlite` is deleted and Dashboard rebuilds the index from source files
- THEN the same Markdown notes become searchable again
- AND no Markdown content is lost because the index is derived state.

###### Scenario R2-S3: Stale Paths Are Not Returned After Reconciliation

- WHEN a Markdown file is deleted, moved, or renamed outside Dashboard
- THEN a later reconciliation removes the old path from search results
- AND adds the new path when the file still exists under the active root.

##### R3: Search Result Selection

The system SHALL open search results through the existing note loading and draft-safety flow.

###### Scenario R3-S1: Selecting A Result Opens The Note

- WHEN the user selects a search result
- THEN Dashboard reads that note through the existing local note API
- AND the editor, title, selected path, and properties panel update to the selected note.

###### Scenario R3-S2: Unsaved Draft Guard Applies To Search Result Selection

- WHEN the user has unsaved edits in the current note
- AND the user selects a different search result
- THEN Dashboard asks for the same discard confirmation used by tree selection
- AND does not discard the draft unless the user confirms.

##### R4: Local Safety And Failure Recovery

The system SHALL keep search local, read-safe, and recoverable when the derived index is unavailable.

###### Scenario R4-S1: Search Does Not Mutate Markdown

- WHEN the user searches in read-write or read-only mode
- THEN Dashboard does not write Markdown files
- AND read-only mode does not block searching.

###### Scenario R4-S2: Search Remains Local

- WHEN the user searches
- THEN the query is handled by the local Dashboard API and local SQLite index
- AND Dashboard does not send note content or search queries to an external service.

###### Scenario R4-S3: Index Error Shows Recoverable UI State

- WHEN the search index is unavailable, stale, or fails to answer a query
- THEN Dashboard shows a recoverable search error or stale-index state
- AND the selected note and Markdown files remain unchanged.

##### Implemented By

Implemented in `DASH-E001` Story `DASH-009`. Canonical implementation mapping lives in `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.

##### Verified By

Automated verification is recorded in `DASH-E001` Story `DASH-009`. Canonical verification mapping lives in `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.

##### Verification Gaps

- Taylor manual UI confirmation is pending because this adds visible search behavior.

## Epic File Rules

- Stories live inside the Epic `epic.md` file.
- Do not create `docs/stories/` or individual Story files.
- Keep Story IDs stable and unique across active Epics. Current active IDs are `DASH-001` through `DASH-008`, so `DASH-009` is the next proposed ID.
- Restart Requirement IDs inside each Story.

## Technical Options

### Option 1: Client-Side Filtering Of `/api/notes`

- Summary: filter the existing note summary list in the React client by title/path only.
- User impact: fast for simple title/path lookups, but it cannot find body text and does not use the new index meaningfully.
- Implementation complexity: low.
- Reversibility: high.
- Client surfaces: web only.
- API / contract shape: no new API.
- Frontend/backend boundary: search logic lives in the browser.
- Data / schema impact: none.
- Auth / security impact: no new filesystem surface.
- Testability: simple UI tests, weak product coverage.
- Operational risk: low, but would disappoint the "now that we have an index" goal.
- Fit with project conventions: poor fit because rule-heavy indexing/search behavior belongs behind the local API/core layer.

### Option 2: SQLite FTS Search In The Disposable Index

- Summary: extend `.dashboard/index.sqlite` with a rebuildable full-text search table tied to the Markdown file catalog, then query it through vault-core and the local server API.
- User impact: supports title, path, and body search with useful snippets while staying local and fast.
- Implementation complexity: moderate.
- Reversibility: high because the database is disposable and can be rebuilt from Markdown files.
- Client surfaces: web UI now; future local clients can reuse the same server/core search capability.
- API / contract shape: add a typed local search result contract and a GET endpoint such as `/api/search?query=...`.
- Frontend/backend boundary: SQLite/query/ranking/snippet work stays in vault-core/server; React owns query input, loading, result rendering, and selection flow.
- Data / schema impact: adds derived FTS/search rows to `.dashboard/index.sqlite`; no canonical data migration.
- Auth / security impact: must preserve active-root path confinement and avoid exposing `.dashboard/` content.
- Testability: strong unit/API/E2E coverage is practical.
- Operational risk: moderate around FTS availability, query escaping, and snippet behavior, but bounded to local disposable state.
- Fit with project conventions: best fit with current local-first index architecture.

### Option 3: Server-Side Filesystem Scan Per Query

- Summary: search Markdown files on demand by reading files from disk for each query.
- User impact: body search works but may be slow on large vaults.
- Implementation complexity: moderate.
- Reversibility: high.
- Client surfaces: web UI and local API.
- API / contract shape: add a search endpoint, but not index-backed.
- Frontend/backend boundary: server owns scan/search; client renders results.
- Data / schema impact: none.
- Auth / security impact: same path confinement concerns as existing reads.
- Testability: practical, but performance tests would be less representative.
- Operational risk: higher on real-vault scale and less aligned with current index investment.
- Fit with project conventions: acceptable fallback if FTS is blocked, but not the preferred path.

## Selected Approach

Use Option 2. Extend the disposable SQLite index with a rebuildable full-text search layer for Markdown title, relative path, and body content. `packages/vault-core` should own schema initialization, reconciliation writes, targeted refresh/deletion, query normalization, result ranking, and safe snippet generation. `apps/server` should expose a local read-only search endpoint that uses the active root and reports recoverable index errors without mutating Markdown. `apps/web` should add a dense search control near the file tree, render search results in place of or above the tree while a query is active, and reuse the existing `requestDraftDiscard`/selected-path flow when opening a result.

The FTS rows are derived state. Startup can use an existing local index immediately; root switch, rebuild, API write/rename hooks, targeted watcher hints, periodic reconciliation, and explicit rebuilds should keep the search index aligned with Markdown files. Deleting `.dashboard/index.sqlite` should only require a rebuild.

## Client And API Boundary

- Current clients: Vite React web UI and local Node HTTP API.
- Plausible future clients: command palette, desktop shell, local CLI, or alternate Dashboard UI surface.
- Reusable product capabilities: indexed note search by active root, query normalization, ranking, snippets, and stale/error reporting.
- API or typed contract: add a typed search result with `path`, `title`, optional `snippet`, and metadata sufficient for display; expose it through a local GET endpoint such as `/api/search?query=<query>`.
- OpenAPI plan, if HTTP-facing: not required for this local-only app yet; tests should define the contract.
- Backend platform exposed directly to clients?: no. The browser should call Dashboard's local API only, not SQLite or filesystem APIs.
- Client-specific presentation or local state: input value, debounce/loading state, selected-result focus, empty/error display, and tree/search view switching.
- Rationale: filesystem/index rules belong in vault-core/server where path confinement and source-of-truth behavior already live.

## Alternatives Considered

- Option: client-only title/path filtering.
  - Why not: too narrow for a real vault and does not justify or exercise the index foundation.
- Option: per-query filesystem scanning.
  - Why not: simpler data model, but slower at scale and less aligned with the current `.dashboard/index.sqlite` lifecycle.

## Why This Approach

FTS-backed local search gives the user-visible benefit implied by the new index without changing source-of-truth rules. It keeps expensive filesystem/content work in the reconciler, lets the UI query a small local contract, and remains easy to recover because the database can always be deleted and rebuilt from Markdown files.

## ADRs

- Required: no
- ADR path: not applicable
- Decision summary: this change applies the existing architectural rule that SQLite is disposable derived state and Markdown/plaintext files are canonical.
- Reconsider when: Dashboard introduces non-derived search state, external search services, embeddings, or a durable search/query language that future changes must preserve.

## Implementation Constraints

- Do not treat SQLite rows as canonical note content or metadata.
- Do not index `.dashboard/` as note content.
- Preserve active-root path confinement for all search results.
- Do not send note content, snippets, or queries to external services.
- Keep read-only mode compatible with searching.
- Avoid logging raw note bodies or broad result snippets during tests or diagnostics.
- Keep snippets short enough for the sidebar layout and avoid UI text overflow.

## Verification Strategy

- Add vault-core tests for FTS schema/rebuild, title/path/body matches, deleted database rebuild, external edit/delete/move/rename reconciliation, targeted write/rename refresh, `.dashboard/` exclusion, and query escaping.
- Add server tests for the search endpoint contract, missing/empty query behavior, read-only compatibility, stale/index-error handling, and path confinement.
- Add web/E2E coverage for entering a query, seeing results, selecting a result, no-results state, clearing search, and unsaved-draft confirmation before opening a result.
- Run `pnpm test`, `pnpm typecheck`, `pnpm build`, and targeted Playwright/E2E checks after implementation.
- Manually confirm against a local vault or fixture that search feels fast, results are legible, long titles/paths do not overflow, and selecting a result opens the expected note.

## Decisions

- Use `DASH-009` as the proposed Story ID.
- Implement title/path/body search through the disposable SQLite index rather than client-only filtering.
- Keep command palette, saved searches, property/tag filters, backlinks, semantic search, and relation-aware search deferred.

## Risks / Trade-Offs

- SQLite FTS behavior may require careful tokenization and escaping tests to avoid surprising query failures.
- Index size will grow because body text is stored in derived search rows, but this is acceptable for a local disposable cache.
- Snippets can expose private note text in the UI; this is expected inside the local app, but tests and logs should not print real-vault snippets.
- Search freshness depends on the existing reconciliation lifecycle; missed watcher events must remain repairable by periodic/source reconciliation.
