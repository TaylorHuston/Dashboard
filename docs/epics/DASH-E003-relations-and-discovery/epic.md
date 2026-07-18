---
id: DASH-E003
status: active
created: 2026-07-14
modified: 2026-07-18
last_verified: 2026-07-18
stories:
  - DASH-009
---

# DASH-E003 Relations And Discovery

## Product Context

- PRD: Private Dashboard Product Brief / PRD (resolved through workspace topology)
- Related docs: `DASH-E001` provides the shared source-preserving Markdown editing foundation.
- Related ADRs: `docs/adrs/2026-06-30-disposable-sqlite-index.md`

Dashboard treats finding and traversing local knowledge as a peer capability. The accepted baseline uses a disposable local index while Markdown files remain canonical.

## Outcome

Users can find and open notes through local indexed search without mutating Markdown or sending queries and content to an external service.

## Current Scope

This Epic currently owns title, relative-path, and Markdown-body search against the active root's disposable local index; recoverable loading, empty, no-result, and index-error states; and result selection through the existing note loading and unsaved-draft guard.

## Deferred Scope

- Links, backlinks, unresolved-link views, typed relations, graph-like navigation, saved queries, filters, and facets.
- Semantic retrieval, embeddings, chunking, relation-aware ranking, and richer discovery visualizations.
- The canonical relation model and relation-editing workflows.

## Candidate Stories

Candidate Stories are planning signals only. They are not accepted Epic/Story truth until promoted into `## Stories`, and they do not receive `S#` labels until promotion.

| Candidate | Status | Story Shape | Acceptance Signals |
|---|---|---|---|
| `links-and-backlinks` | proposed | As a knowledge worker, I want to follow links and backlinks, so that I can traverse related notes. | Link identity, unresolved-link behavior, navigation, and source-preservation rules are accepted. |
| `typed-relations` | deferred | As a knowledge worker, I want explicit typed relations between notes, so that relationships are queryable and understandable. | The canonical relation model and metadata ownership are decided. |
| `richer-retrieval` | deferred | As a knowledge worker, I want richer local retrieval, so that I can find notes beyond literal text matches. | Privacy, indexing, ranking, and user-visible recovery expectations are accepted. |

## Story Index

| Story | Status | Capability | Last Verified | Notes |
|---|---|---|---|---|
| DASH-009 | implemented | Search Indexed Markdown Files | 2026-07-18 | Root-authority-bound local title/path/body search; manual UI acceptance is an accepted gap and advanced discovery remains deferred. |

## Stories

### Story DASH-009: Search Indexed Markdown Files

Status: implemented
Created: 2026-07-01
Modified: 2026-07-18
Last verified: 2026-07-18

As a local Dashboard user, I want to search my indexed Markdown notes from the UI, so that I can quickly open the note I need without manually navigating the directory tree.

#### Requirements And Scenarios

##### Requirement R1: Search Input And Results

The system SHALL provide a local search UI for the active Markdown root.

###### Scenario R1-S1: Query Returns Matching Notes

- WHEN the user enters a non-empty search query
- THEN Dashboard shows matching Markdown notes from the active root
- AND each result identifies the note by title and relative path
- AND matching body content includes a short local snippet when available
- AND the 36px search control and flat result rows preserve a clear title, technical path, and snippet hierarchy.

###### Scenario R1-S2: Empty Query Clears Search Results

- WHEN the search query is empty
- THEN Dashboard shows the normal browse tree without stale search results
- AND the selected note remains unchanged.

###### Scenario R1-S3: No Results State Is Recoverable

- WHEN a non-empty search query has no matches
- THEN Dashboard shows a no-results state
- AND the user can clear or change the query without changing the selected note
- AND the no-results state is visually distinct from loading and failure.

##### Requirement R2: Local Indexed Search Source

The system SHALL answer search queries from a disposable local index for the active root, using root-scoped SQLite in writable mode and ephemeral in-memory FTS in read-only mode.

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

##### Requirement R3: Search Result Selection

The system SHALL open search results through the existing note loading and draft-safety flow.

###### Scenario R3-S1: Selecting A Result Opens The Note

- WHEN the user selects a search result
- THEN Dashboard reads that note through the existing local note API
- AND the editor, title, selected path, and properties panel update to the selected note
- AND selection remains tonal while keyboard focus stays independently visible.

###### Scenario R3-S2: Search Result Selection Flushes Or Protects The Draft

- WHEN the user has unsaved edits in the current note
- AND the user selects a different search result
- THEN Dashboard flushes and waits when the draft is writable and valid, then opens the result after success
- AND conflict, failure, read-only, unavailable, or invalid state uses the same confirmed-discard guard as tree selection
- AND cancel preserves the current result selection, source, and draft.

##### Requirement R4: Local Safety And Failure Recovery

The system SHALL keep search local, read-safe, and recoverable when the derived index is unavailable.

###### Scenario R4-S1: Search Does Not Mutate Markdown

- WHEN the user searches in read-write or read-only mode
- THEN Dashboard does not write Markdown files
- AND read-only mode does not block searching
- AND read-only search returns current matches through an ephemeral in-memory index without creating or updating `.dashboard/` state.

###### Scenario R4-S2: Search Remains Local

- WHEN the user searches
- THEN the query is handled by the local Dashboard API and a local SQLite or in-memory index
- AND Dashboard does not send note content or search queries to an external service.

###### Scenario R4-S3: Index Error Shows Recoverable UI State

- WHEN the search index is unavailable, stale, or fails to answer a query
- THEN Dashboard shows a recoverable search error or stale-index state
- AND the state is identifiable through error text and boundary treatment rather than color alone
- AND the selected note and Markdown files remain unchanged.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Owns the derived FTS schema, title/path/body indexing, query normalization, snippets, rebuild behavior, stale-row deletion, targeted refresh, and `.dashboard/` exclusion through existing Markdown scan/path-safety rules. |
| `apps/server/src/http.ts` | Primary | Exposes a shared opened-root-bound search boundary for `GET /api/search` and Pi context, uses ephemeral in-memory FTS without persisted writes in read-only mode, reconciles stale writable UI search, forces current root-bound context before every Pi prompt, serializes index mutation work, and reports recoverable search/index failures without mutating Markdown files. |
| `apps/web/src/App.tsx` | Primary | Owns the sidebar search input, sends opened-root authority with each debounced query, renders loading/empty/error states, and routes result selection through the shared autosave transition/confirmed-discard guard. |
| `apps/web/src/components/TextField/TextField.tsx` | Supporting | Provides the app-owned labeled field and invalid semantics used by recoverable search failures. |
| `apps/web/src/components/TextField/TextField.module.css` | Supporting | Provides the 36px geometry and focus/disabled/error presentation used by search. |
| `apps/web/src/styles.css` | Supporting | Keeps result titles, paths, and snippets legible in the sidebar without horizontal overflow. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Provide deterministic production-component loading, result, no-result, and recoverable-error presentation states. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers indexed title/path/body search, ephemeral read-only indexing without app-state creation, deleted database rebuild, stale path repair, write/rename refreshes, and empty/punctuation-only query safety. |
| `apps/server/src/http.test.ts` | Verification support | Covers search authority, in-flight root isolation, startup/write serialization, read-only compatibility without persisted state, Pi context reconciliation, empty query behavior, and index failure recovery. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers visible search results, result selection, no-results recovery, clearing search back to the tree, writable draft flush, and blocked-draft confirmation on result selection. |
| `README.md` | Supporting | Documents local indexed search and preserves the disposable-index/source-of-truth model. |
| `CHANGELOG.md` | Supporting | Records indexed Markdown search under `Unreleased` / `Added`. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R2-S1 | `packages/vault-core/src/index.test.ts` - `DASH-009 R2-S1 searches indexed title, path, and Markdown body text` | Search returns indexed notes by title, relative path, and Markdown body content with snippets and stable paths. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2-S2 | `packages/vault-core/src/index.test.ts` - `DASH-009 R2-S2 restores search after deleting the disposable database` | Deleting `.dashboard/index.sqlite` only requires rebuilding derived rows from Markdown source files. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2-S3 | `packages/vault-core/src/index.test.ts` - `DASH-009 R2-S3 reconciles stale search paths after external delete, move, and rename` | Source reconciliation removes old/deleted search paths and indexes new paths for moved or renamed Markdown files. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2, R4-S1 | `packages/vault-core/src/index.test.ts` - `DASH-009 R2 keeps search rows current after targeted write and rename refreshes` | API-style targeted refreshes update search rows after content writes and title/path renames without making SQLite canonical. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R4-S1, R4-S3 | `packages/vault-core/src/index.test.ts` - `DASH-009 R4 handles empty and punctuation-only search queries without mutation` | Empty and unsupported search queries return no results without changing Markdown or index content. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2-S1, R4-S1, R4-S2 | `apps/server/src/http.test.ts` - `DASH-009 R2-S1 returns indexed search results from the active root in read-only mode` | The local API searches the active root through the ephemeral in-memory index in read-only mode and leaves Markdown content unchanged. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R2-S1, R4-S1, R4-S2 | `packages/vault-core/src/index.test.ts` - `DASH-009 R4-S1 searches through an in-memory index without creating app state`; `apps/server/src/http.test.ts` - `DASH-009 R4-S1 keeps read-only search current without creating app state` | First-run read-only search returns current matches without creating `.dashboard/`, config, SQLite, or Markdown writes. | Passing via vault-core and server tests |
| R1-S2 | `apps/server/src/http.test.ts` - `DASH-009 R1-S2 returns an empty result list for missing or empty search queries` | Missing or empty query parameters clear search state at the API boundary. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R4-S3 | `apps/server/src/http.test.ts` - `DASH-009 R4-S3 reports search index errors without changing selected content` | Search failures return a recoverable error and mark the derived index stale while preserving selected Markdown content. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R2, R4-S3 | `apps/server/src/http.test.ts` - `DASH-008 R3-S1 serializes startup reconciliation, API refresh, and immediate search`; `DASH-009 R4-S3 never redirects an in-flight search into a newly active root` | Search waits for serialized index mutation work and remains bound to the root that authorized the request even while another client changes the active root. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R2, R4-S3 | `apps/server/src/http.test.ts` - `DASH-011 R4-S2 reconciles the active index before Pi search context`; `apps/server/src/pi-chat-agent.test.ts` - `does not create a provider session when Dashboard search context fails` | Every Pi prompt reconciles the captured root immediately before index search, uses the same root-authority boundary as the UI, and prevents provider-session creation when reconciliation fails. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R1-S1, R2-S1, R3-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `searches indexed note title, path, and body text then opens a result` | The UI finds fixture notes by title, relative path, and body text, shows title/path/snippet result data, and opens a selected result. | Passing via `pnpm exec playwright test --grep "search"` |
| R1-S2, R1-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `recovers from no search results and restores the file tree when cleared` | No-results state is visible and clearing the query restores the normal Markdown tree. | Passing via `pnpm exec playwright test --grep "search"` |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when selecting a search result`; `flushes a writable draft before selecting a search result @write` | Search result selection flushes an eligible writable draft before navigation and retains the confirmed-discard guard when saving is blocked. | Passing via `pnpm test:e2e` and `pnpm test:e2e:write` |
| R1-S1, R1-S3, R4-S3 | `apps/web/src/App.stories.tsx` - `SearchLoading`, `SearchResults`, `SearchNoResults`, and `SearchError`; `apps/web/src/components/Controls.stories.tsx` - `FieldContract` | Production search preserves a stable labeled field and title/path/snippet anatomy while distinguishing announced loading, results, no matches, and recoverable invalid/error state without changing the selected note workflow. | Passing via `pnpm test:storybook` |
| R1-R4 | `pnpm typecheck` | TypeScript remains valid across vault-core, server, and web packages after adding the search contract and UI. | Passing |

#### Verification Gaps

- Reconciled search density, focus/selection distinction, and result/error hierarchy confirmation is an accepted gap under Taylor's 2026-07-18 close-and-merge authorization; no manual inspection is claimed.
- Current search is basic local title/path/body full-text search only; command palette search, saved queries, filters/facets, backlinks, semantic search, embeddings, and relation-aware discovery remain deferred.

#### Story Notes

- SQLite search rows are disposable derived state. Markdown files remain the source of truth for note content, and `.dashboard/config.json` remains the source of truth for Dashboard app configuration.
- Snippets are local UI display only. Avoid printing real-vault snippets in diagnostics or logs.
- Search result selection intentionally reuses `selectedPath` and the existing note-read workflow instead of introducing a parallel editor loading path.

## Cross-Story Concerns

- **Derived state:** the SQLite index remains disposable and rebuildable from Markdown source.
- **Locality:** queries, snippets, index rows, and relation data must stay local unless a later accepted Story explicitly changes that boundary.
- **Draft safety:** opening discovery results must continue to use the shared autosave transition and confirmed-discard guard.
- **Capability boundary:** the editing foundation belongs to `DASH-E001`; typed metadata belongs to `DASH-E002`; LLM-assisted retrieval behavior belongs to `DASH-E004` unless accepted here as discovery.

## Open Decisions

- What is the canonical model for links, backlinks, and typed relations?
- Which richer retrieval techniques are appropriate for a local-first product, and what evidence distinguishes literal, semantic, and relation-aware results?

## Completion Criteria

This Epic is healthy when:

- Discovery remains local, recoverable, and based on derived state rather than a competing content source of truth.
- Taylor UI acceptance and advanced-discovery gaps remain explicit until resolved by later work.
- Embedded Stories cover the accepted current scope.
- Requirements and Scenarios describe implemented behavior or intentional gaps.
- `Implemented By` points to the important starting files.
- `Verified By` maps concrete evidence to Requirements and Scenarios.
- `Verification Gaps` remain real, current, and explicit.
- Related changes, docs, indexes, reviews, and release communication do not contradict this Epic.

## Notes

### Migration Notes

- On 2026-07-14, `DASH-E001/DASH-009` moved to `DASH-E003/DASH-009` without changing runtime behavior, the legacy Story ID, Story text, status, dates, Requirements, Scenarios, implementation evidence, verification evidence, gaps, or Story Notes.
- Historical closed Change records, ADRs, tests, and commits may continue to use `DASH-E001/DASH-009`; `DASH-E003/DASH-009` is the current full Story reference.
