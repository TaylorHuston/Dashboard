---
status: ready_to_close
---
# Tasks: Indexed Search UI

## Resume Here

- Current state: closed; merged to `develop`
- Last completed action: Merged `change/indexed-search-ui` into `develop` and moved this change folder to `docs/changes/closed/`
- Next action: none for this change; future production promotion should use the repo release process
- Active branch/ref: `develop`
- Expected dirty files: `packages/vault-core/src/index.ts`, `packages/vault-core/src/index.test.ts`, `apps/server/src/http.ts`, `apps/server/src/http.test.ts`, `apps/server/src/server.ts`, `apps/web/src/App.tsx`, `apps/web/src/styles.css`, `tests/e2e/dashboard-fixture.spec.ts`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `README.md`, `CHANGELOG.md`, `docs/data-model.md`, `docs/architecture.md`, `docs/changes/2026-07-01-indexed-search-ui/design.md`, and this task ledger
- Known blockers: none for implementation; unrelated pre-existing dirty deletion remains at `.llm/epic-template-backups/DASH-E001-core-markdown-editing-experience.epic.md.bak` and should not be staged for this change

## Task Checklist

### 1. Epic Artifacts

- [x] 1.1 Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.
- [x] 1.2 Add Story `DASH-009: Search Indexed Markdown Files`.
- [x] 1.3 Confirm `DASH-009` has an app-unique stable Story ID, local Requirement IDs, local Scenario IDs, Implemented By, Verified By, and Verification Gaps.
- [x] 1.4 Remove only basic local indexed title/path/body search from Deferred Scope; keep saved queries, filters, backlinks, semantic search, embeddings, and relation-aware discovery deferred.

### 2. Architecture Decisions

- [x] 2.1 Confirm `design.md` compares viable technical options.
- [x] 2.2 Confirm no new ADR is required because this change follows the existing disposable-index/source-of-truth decision.
- [x] 2.3 Confirm ADR status is accurate: not applicable.

### 3. Implementation

- [x] 3.1 Implement Requirements through BDD/TDD phases.
  - [x] Story: `DASH-009` - Search Indexed Markdown Files
    - [x] Requirement R1: Search Input And Results
      - [x] Scenario R1-S1: Query Returns Matching Notes
      - [x] Scenario R1-S2: Empty Query Clears Search Results
      - [x] Scenario R1-S3: No Results State Is Recoverable
    - [x] Requirement R2: Local Indexed Search Source
      - [x] Scenario R2-S1: Search Covers Title, Path, And Body Text
      - [x] Scenario R2-S2: Rebuilt Database Restores Search
      - [x] Scenario R2-S3: Stale Paths Are Not Returned After Reconciliation
    - [x] Requirement R3: Search Result Selection
      - [x] Scenario R3-S1: Selecting A Result Opens The Note
      - [x] Scenario R3-S2: Unsaved Draft Guard Applies To Search Result Selection
    - [x] Requirement R4: Local Safety And Failure Recovery
      - [x] Scenario R4-S1: Search Does Not Mutate Markdown
      - [x] Scenario R4-S2: Search Remains Local
      - [x] Scenario R4-S3: Index Error Shows Recoverable UI State
- [x] 3.2 Add a rebuildable SQLite FTS/search layer in `packages/vault-core` for title, path, and body content.
- [x] 3.3 Add or extend reconciliation and targeted refresh paths so search rows stay current with catalog rows.
- [x] 3.4 Add a local server search endpoint and typed result contract.
- [x] 3.5 Add the web UI search input, loading/empty/error states, results list, and result-selection flow.
- [x] 3.6 Update Story-level Implemented By maps with current code locations.

### 4. Verification

- [x] 4.1 Add vault-core tests for FTS schema/rebuild, title/path/body search, snippets, query escaping, `.dashboard/` exclusion, and stale-row repair after edit/delete/move/rename.
- [x] 4.2 Add server tests for search endpoint contract, read-only compatibility, active-root scoping, stale/index-error behavior, and empty/missing query behavior.
- [x] 4.3 Add web/E2E tests for search query, result selection, no-results, clear-query behavior, and unsaved-draft guard.
- [x] 4.4 Run `pnpm test`.
- [x] 4.5 Run `pnpm typecheck`.
- [x] 4.6 Run `pnpm build`.
- [x] 4.7 Run targeted Playwright/E2E checks for search behavior.
- [x] 4.8 Update Story-level Verified By maps with concrete evidence.
- [x] 4.9 Verify ADR assumptions or record remaining decision risk.

### 5. Review And Closeout

- [x] 5.1 Update root `CHANGELOG.md` under `Unreleased` / `Added`.
- [x] 5.2 Update `README.md` to document local indexed search and preserve the disposable-index language.
- [x] 5.3 Run `sdd-review` as the local PR gate for Requirements, Scenarios, Epic truth, tests, security, docs, changelog, ADR consistency, and branch readiness.
- [x] 5.4 Record review outcome as a `review.md` path, a clean review recorded in this ledger, or an explicit user-approved review waiver.
- [x] 5.5 Address any `review.md` findings or explicitly defer accepted non-blocking risks.
- [x] 5.6 Record manual UI confirmation status as `pending Taylor`, `Taylor confirmed`, or `accepted gap`.
- [x] 5.7 Confirm closeout state has no contradictory Resume Here, checklist, review, manual confirmation, changelog, ADR, PR/merge, deferred-gap, or folder-location claims.
- [x] 5.8 Create a PR or merge only after `sdd-review` is ready and the app branch policy plus user authorization allow it.
- [x] 5.9 After review/PR/merge/acceptance is complete, move this change folder to `docs/changes/closed/`.

## Implementation Ledger

Record meaningful Requirement, Scenario, enabling, or delegated slices as they happen. Keep entries short.

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-07-01 | Planning | Codex; `sdd-propose` | `docs/changes/2026-07-01-indexed-search-ui/` | Created proposal, design, and task ledger for `DASH-009` indexed search UI. | 2d08805 |
| 2026-07-01 | Discovery and branch preflight | Codex; main thread only because subagent spawning was not explicitly authorized in this turn | `docs/changes/2026-07-01-indexed-search-ui/`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `AGENTS.md`, `README.md`, package/runtime checks | Selected the only active change, confirmed branch policy requires a change branch for code edits, created `change/indexed-search-ui`, confirmed Node `node:sqlite` FTS5 works in the current runtime, and left unrelated backup deletion untouched. | 2d08805 |
| 2026-07-01 | Core indexed search | Codex | `packages/vault-core/src/index.ts`, `packages/vault-core/src/index.test.ts` | Added derived FTS rows, query normalization, search results, rebuild behavior, stale-row repair, and targeted write/rename refresh coverage. | 2d08805 |
| 2026-07-01 | Local search API | Codex | `apps/server/src/http.ts`, `apps/server/src/http.test.ts` | Added `GET /api/search`, active-root/read-only search coverage, empty-query behavior, and recoverable index error behavior. | 2d08805 |
| 2026-07-01 | Search UI | Codex | `apps/web/src/App.tsx`, `apps/web/src/styles.css`, `tests/e2e/dashboard-fixture.spec.ts` | Added sidebar search input, result list/snippets, no-results/error states, draft-safe result selection, and E2E coverage. | 2d08805 |
| 2026-07-01 | SDD/docs alignment | Codex | `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `README.md`, `CHANGELOG.md`, `docs/data-model.md`, `docs/architecture.md`, `docs/changes/2026-07-01-indexed-search-ui/design.md` | Promoted `DASH-009` into the Epic, updated verification maps, and documented search as disposable derived index state. | 2d08805 |
| 2026-07-02 | Search responsiveness fix | Codex; Taylor feedback | `apps/server/src/server.ts`, `apps/server/src/http.ts`, `packages/vault-core/src/index.ts`, tests, README, CHANGELOG, SDD docs | Removed blocking startup reconciliation, skipped unchanged FTS rewrites, changed watcher events to targeted path refreshes, ignored `.dashboard/` watcher events, serialized queued index work, and confirmed real-vault search returns quickly. | 377e754 |
| 2026-07-02 | Review remediation | Codex; `sdd-review` main thread | `apps/server/src/http.ts`, `apps/server/src/http.test.ts`, `packages/vault-core/src/index.ts`, this task ledger | Guarded pre-transaction reconcile errors from invalid rollback masking and kept queued watcher refreshes targeted instead of escalating to full reconciliation. | 5268cf2 |
| 2026-07-02 | Close and merge | Codex; Taylor authorization | `develop`, `docs/changes/closed/2026-07-01-indexed-search-ui/` | Fast-forward merged `change/indexed-search-ui` into `develop` and archived the change folder. | this closeout commit |

## Review Ledger

| Date | Scope | Source | Target | Verdict | Notes |
|---|---|---|---|---|---|
| 2026-07-02 | Default `sdd-review`; main thread only because subagent spawning was not explicitly authorized | `change/indexed-search-ui` | `develop` | ready | Clean after safe remediation commit `5268cf2`; `git merge-tree --write-tree develop HEAD` was clean; no `review.md` created; PR, merge, and closeout remain pending Taylor authorization. |

## Verification Ledger

Record proof as it happens.

| Date | Check | What It Proves | Result |
|---|---|---|---|
| 2026-07-01 | `rg -n "^### Story DASH-[0-9]{3}:" docs/epics -g "epic.md"` | Existing active Story IDs are `DASH-001` through `DASH-008`, so `DASH-009` is available. | Passing before proposal |
| 2026-07-01 | Node `node:sqlite` FTS5 smoke check | Current Node runtime supports `CREATE VIRTUAL TABLE ... USING fts5` and `snippet(...)` for local search implementation. | Passing |
| 2026-07-01 | `pnpm --filter @dashboard/vault-core test -- --runInBand` | Core indexed search, rebuild, stale repair, targeted refresh, and empty-query behavior pass. | Passing: 50 tests |
| 2026-07-01 | `pnpm --filter @dashboard/server test -- --runInBand` | Local search API, read-only compatibility, active-root scoping, empty query, and index error behavior pass. | Passing: 24 tests |
| 2026-07-01 | `pnpm exec playwright test --grep "search"` | Search UI result rendering, no-results/clear recovery, result opening, and unsaved-draft guard pass. | Passing: 3 tests |
| 2026-07-01 | `pnpm test` | Full unit/API test suite passes after indexed search implementation. | Passing: 74 tests |
| 2026-07-01 | `pnpm typecheck` | TypeScript contracts pass across vault-core, server, and web packages. | Passing |
| 2026-07-01 | `pnpm build` | Production build and TypeScript build checks pass. | Passing; Vite large chunk warning remains |
| 2026-07-01 | `pnpm test:e2e` | Full read-only fixture-backed browser suite passes with search included. | Passing: 21 tests |
| 2026-07-01 | `pnpm test:e2e:write` | Write-mode save/rename browser flows still pass after search refresh hooks. | Passing: 6 tests |
| 2026-07-02 | `pnpm --filter @dashboard/vault-core test -- --runInBand` | Repeated reconciliation preserves unchanged search rows while search remains available. | Passing: 51 tests |
| 2026-07-02 | `pnpm --filter @dashboard/server test -- --runInBand` | Watcher events refresh changed Markdown paths, ignore `.dashboard/` app-state changes, and keep queued watcher refreshes targeted. | Passing: 26 tests |
| 2026-07-02 | `pnpm typecheck` | TypeScript remains valid after the performance fix. | Passing |
| 2026-07-02 | `pnpm test` | Full unit/API suite passes after the performance fix and review remediation. | Passing: 77 tests |
| 2026-07-02 | `pnpm build` | Production build and TypeScript build checks pass after the performance fix. | Passing; Vite large chunk warning remains |
| 2026-07-02 | `curl /api/vault/summary` against default real vault | The local API responds after startup against 10,458 notes without blocking on full-vault reconciliation. | Passing: about 0.41s after a live Markdown watcher event |
| 2026-07-02 | `curl /api/search?query=dashboard` against default real vault | Indexed search over the default vault returns quickly from `.dashboard/index.sqlite`. | Passing: about 0.03s after a live Markdown watcher event |
| 2026-07-02 | `git merge-tree --write-tree develop HEAD` | Source branch can merge into `develop` without textual conflicts. | Passing |

## Manual Feedback

Record the user's manual testing feedback after implementation starts.

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|
| 2026-07-02 | Searching takes an extremely long time against the default vault. | defect | Removed blocking startup reconciliation, avoided unchanged FTS rewrites, switched watcher events to targeted path refreshes, ignored `.dashboard/` watcher events, serialized queued index work, updated docs, and restarted the dev server. | addressed |

## Planning Updates

Record `/sdd-propose --replan` updates when implementation or feedback discovers planning-level requirements.

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|---|
| YYYY-MM-DD | TBD | in-scope refinement / scope expansion / product drift / Epic ownership change / technical constraint / follow-up change | proposal.md / design.md / tasks.md | `/sdd-apply` TBD |

## Manual UI Confirmation

- Status: pending Taylor
- App URL / route: local Dashboard web UI, normally `http://127.0.0.1:5173`
- Required setup or test data: a fixture or local Markdown root with several notes whose titles, paths, and body text exercise search matches and no-results behavior
- Steps for the user:
  - Start Dashboard.
  - Enter a query that matches a note title.
  - Enter a query that matches a relative path.
  - Enter a query that matches Markdown body text.
  - Select a search result.
  - Repeat selection while the current note has unsaved edits.
  - Clear the search query.
- Expected result: results appear quickly, titles/paths/snippets remain legible, selecting a result opens the expected note, unsaved edits are guarded, no-results and clear-query states are recoverable, and Markdown files are not changed by searching.
- Current real-vault timing: `query=dashboard` returned in about 0.03s against 10,458 indexed notes after the responsiveness fix and a live Markdown watcher event.
- Feedback that would change artifacts: Taylor wants command-palette search in the MVP, wants search limited to title/path only, wants property/tag filters included now, or rejects snippets in results.

## Blockers / Open Questions

- Node's built-in SQLite FTS behavior was confirmed by smoke check and automated tests.
- The UI scope currently assumes sidebar search rather than a command palette.

## Closeout

- Epic files updated: yes
- Story/Requirement/Scenario IDs current: yes
- Implemented By maps current: yes
- Verified By maps current: yes
- ADR status: not applicable; follows existing disposable-index/source-of-truth decision
- Changelog current: yes
- `sdd-review` verdict: ready
- Review record: clean review recorded in this ledger on 2026-07-02; no `review.md` created
- `review.md` findings resolved: not applicable; no `review.md` created and safe review findings were fixed in `5268cf2`
- Planning updates resolved: yes; no `/sdd-propose --replan` updates were required
- Manual UI confirmation status: pending Taylor
- PR / merge state: merged to `develop` by fast-forward after Taylor authorization
- Deferred scope accepted: yes; command palette, saved searches, filters/facets, backlinks, semantic search, embeddings, and relation-aware discovery remain deferred
- Change moved to `docs/changes/closed/`: yes
