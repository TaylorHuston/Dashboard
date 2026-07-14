---
status: ready_to_close
---
# Tasks: Keep Dashboard Index Current

## Resume Here

- Current state: closed
- Last completed action: merged `change/keep-index-current` into `develop`, moved this change folder to `docs/changes/closed/2026-06-30-keep-index-current/`, and recorded closeout
- Next action: none for this change; use a follow-up SDD change for future index features
- Active branch/ref: `develop`
- Expected dirty files: none for this closed change; historical implementation files were `packages/vault-core/src/index.ts`, `packages/vault-core/src/index.test.ts`, `apps/server/src/http.ts`, `apps/server/src/http.test.ts`, `apps/server/src/server.ts`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `README.md`, `CHANGELOG.md`, and this closed change folder.
- Known blockers: none; unrelated pre-existing app-repo documentation changes remain unstaged and should not be swept into this change unless Taylor asks

## Task Checklist

### 1. Epic Artifacts

- [x] 1.1 Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` with Story `DASH-008: Keep Dashboard Index Current`.
- [x] 1.2 Confirm `DASH-008` has app-unique stable Story ID, local Requirement IDs, local Scenario IDs, Implemented By, Verified By, and Verification Gaps.
- [x] 1.3 Keep existing `DASH-001` through `DASH-007` scope intact.

### 2. Architecture Decisions

- [x] 2.1 Confirm implementation follows ADR `docs/adrs/2026-06-30-disposable-sqlite-index.md`.
- [x] 2.2 Confirm no new ADR is needed unless implementation discovers a durable storage, watcher, or runtime decision outside the existing ADR.
- [x] 2.3 Record the watcher adapter/dependency decision in `design.md` if implementation materially changes the selected approach.

### 3. Implementation

- [x] 3.1 Implement `DASH-008` through BDD/TDD phases.
  - [x] Story: `DASH-008` - Keep Dashboard Index Current
    - [x] Requirement R1: Rebuildable File Catalog
      - [x] Scenario R1-S1: Initial Reconciliation Populates Catalog
      - [x] Scenario R1-S2: Deleted Database Rebuilds From Source
    - [x] Requirement R2: Source-File Reconciliation
      - [x] Scenario R2-S1: External Create And Edit Are Indexed
      - [x] Scenario R2-S2: External Delete Is Removed
      - [x] Scenario R2-S3: External Move Or Rename Updates Paths
    - [x] Requirement R3: Running-App Freshness
      - [x] Scenario R3-S1: Dashboard Write Refreshes Index
      - [x] Scenario R3-S2: Dashboard Rename Refreshes Index
      - [x] Scenario R3-S3: Watcher Hint Refreshes External Change
    - [x] Requirement R4: Freshness State And Failure Recovery
      - [x] Scenario R4-S1: Index Failure Does Not Roll Back Note Writes
      - [x] Scenario R4-S2: Root Switch Rebinds Index Lifecycle
      - [x] Scenario R4-S3: Periodic Reconciliation Repairs Missed Events
- [x] 3.2 Add enabling index schema/open helpers only where they match existing `packages/vault-core` and `apps/server` boundaries.
- [x] 3.3 Add or update local server lifecycle hooks for startup, active-root switch, app write, app rename, and watcher shutdown/rebind.
- [x] 3.4 Update Story-level Implemented By maps with current code locations.

### 4. Verification

- [x] 4.1 Add focused vault-core tests for schema creation, deleted-DB rebuild, source reconciliation, create/edit/delete/rename/move detection, `.dashboard/` exclusion, and path containment.
- [x] 4.2 Add focused server tests for startup reconciliation, root-switch rebinding, write/rename hooks, and index failure recovery.
- [x] 4.3 Add watcher adapter tests for debouncing, duplicate hints, missed-event repair through reconciliation, and watcher shutdown on root switch.
- [x] 4.4 Run `pnpm test`.
- [x] 4.5 Run `pnpm typecheck`.
- [x] 4.6 Run `pnpm build` if package structure, dependencies, or server startup behavior changes.
- [x] 4.7 Run targeted Playwright only if browser-visible index status or note-tree behavior changes.
- [x] 4.8 Update Story-level Verified By maps with concrete evidence.

### 5. Docs And Release Notes

- [x] 5.1 Update `README.md` to describe the local index as derived/rebuildable and current for file-level Markdown changes.
- [x] 5.2 Update `CHANGELOG.md` under `Unreleased` / `Added`.
- [x] 5.3 Keep changelog public-safe; do not include private vault paths, internal task ledgers, or speculative roadmap claims.

### 6. Review And Closeout

- [x] 6.1 Run `sdd-review` as the local PR gate for Requirements, Scenarios, Epic truth, tests, security, docs, changelog, ADR consistency, and branch readiness.
- [x] 6.2 Record review outcome as a `review.md` path, a clean review recorded in this ledger, or an explicit user-approved review waiver.
- [x] 6.3 Address any `review.md` findings or explicitly defer accepted non-blocking risks.
- [x] 6.4 Record manual UI confirmation status as `not applicable`, `pending user`, `user confirmed`, or `accepted gap`.
- [x] 6.5 Confirm closeout state has no contradictory Resume Here, checklist, review, manual confirmation, changelog, ADR, PR/merge, deferred-gap, or folder-location claims.
- [x] 6.6 Create a PR or merge only after `sdd-review` is ready and the app branch policy plus user authorization allow it.
- [x] 6.7 After review/PR/merge/acceptance is complete, move this change folder to `docs/changes/closed/`.

## Implementation Ledger

Record meaningful Requirement, Scenario, enabling, or delegated slices as they happen. Keep entries short.

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-06-30 | Planning | Codex; `sdd-propose` | `docs/changes/2026-06-30-keep-index-current/` | Created proposal, design, and task ledger for `DASH-008` index freshness. | `2007fbc` |
| 2026-06-30 | Discovery / branch | Codex; `sdd-apply`; specialist routing checked, no extra specialist skill loaded | Git state, `AGENTS.md`, `README.md`, `package.json`, target Epic, change artifacts | Created `change/keep-index-current`; noted unrelated pre-existing docs changes and preserved them. | uncommitted |
| 2026-06-30 | `DASH-008` R1-R2 | Codex; BDD/TDD in main thread because the slice was tightly scoped | `packages/vault-core/src/index.ts`, `packages/vault-core/src/index.test.ts` | Added rebuildable SQLite Markdown file catalog, source reconciliation, deleted-DB rebuild, stale-row removal, and catalog read helpers. | `2007fbc` |
| 2026-06-30 | `DASH-008` R3-R4 | Codex; BDD/TDD in main thread because server hooks and tests touched the same small surface | `apps/server/src/http.ts`, `apps/server/src/http.test.ts`, `apps/server/src/server.ts` | Added startup/root-switch reconciliation, write/rename refresh hooks, stale-index reporting on refresh failure, optional watcher hints, and periodic reconciliation. | `2007fbc` |
| 2026-06-30 | Docs / artifact reconciliation | Codex; `sdd-apply` | Epic, README, CHANGELOG, `design.md`, `tasks.md`, ADR files | Added `DASH-008` Epic truth, public-safe docs/changelog, accepted ADR dependency, and recorded no-new-dependency watcher decision. | `2007fbc` |
| 2026-07-01 | Review | Codex; `sdd-review` | Source-vs-target diff, SDD artifacts, Epic, README, CHANGELOG, ADR, code, tests | Fixed stale proposed-story evidence text in `design.md`, recorded clean review state, and found the branch ready for integration. | `92f39c0` |
| 2026-07-01 | Merge and closeout | Codex; `sdd-review --merge-and-close` via user request | `develop`, `docs/changes/closed/2026-06-30-keep-index-current/` | Merged source branch into `develop` and moved the change folder to closed. | merge `35b501d`; closeout `edfadac` |

## Verification Ledger

Record proof as it happens.

| Date | Check | What It Proves | Result |
|---|---|---|---|
| 2026-06-30 | `rg -n "^#{2,6} Story DASH-[0-9]{3}:|DASH-[0-9]{3}" docs/epics -g "epic.md"` | Existing active Story IDs are `DASH-001` through `DASH-007`, so `DASH-008` is available. | Passing |
| 2026-06-30 | `test -f docs/adrs/2026-06-30-disposable-sqlite-index.md` | Required existing ADR exists for the disposable SQLite source-of-truth rule. | Passing |
| 2026-06-30 | `pnpm --filter @dashboard/vault-core test -- --runInBand` before implementation | New `DASH-008` catalog tests failed for missing index functions, proving the tests were red first. | Failing as expected |
| 2026-06-30 | `pnpm --filter @dashboard/vault-core test -- --runInBand` after implementation | File catalog population, deleted database rebuild, source reconciliation, and targeted write/rename refresh pass. | Passing |
| 2026-06-30 | `pnpm --filter @dashboard/server test -- --runInBand` | API write/rename hooks, index failure recovery, root-switch reconciliation, and watcher-hint reconciliation pass. | Passing |
| 2026-06-30 | `pnpm typecheck` | TypeScript compiles across vault-core, server, and web packages. | Passing |
| 2026-06-30 | `pnpm test` | Full workspace test command passes vault-core and server packages together after implementation. | Passing |
| 2026-06-30 | `pnpm build` | TypeScript build checks pass and the web app production bundle builds after server startup behavior changes. | Passing; Vite emitted a non-fatal large chunk warning |
| 2026-07-01 | `git merge-tree --write-tree develop HEAD` | Source branch merges cleanly into `develop` without performing the merge. | Passing |
| 2026-07-01 | `pnpm test` | Full workspace tests still pass during `/sdd-review`. | Passing |
| 2026-07-01 | `pnpm typecheck` | TypeScript still compiles across packages during `/sdd-review`. | Passing |
| 2026-07-01 | `pnpm build` | Workspace build still passes during `/sdd-review`. | Passing; Vite emitted a non-fatal large chunk warning |

## Manual Feedback

Record the user's manual testing feedback after implementation starts.

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|
| YYYY-MM-DD | TBD | defect / verification gap / artifact drift / requirement refinement / scope expansion / product drift | TBD | open |

## Planning Updates

Record `/sdd-propose --replan` updates when implementation or feedback discovers planning-level requirements.

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|
| YYYY-MM-DD | TBD | in-scope refinement / scope expansion / product drift / Epic ownership change / technical constraint / follow-up change | proposal.md / design.md / tasks.md | `/sdd-apply` TBD |

## Manual UI Confirmation

- Status: not applicable unless implementation exposes index freshness in the browser
- App URL / route: TBD if UI-visible behavior is added
- Required setup or test data: fixture Markdown root with created, edited, deleted, moved, and renamed Markdown files
- Steps for the user: not applicable for an internal file-level index unless a UI status is added
- Expected result: index-backed local API/test evidence shows file catalog freshness and deleted-DB rebuild
- Feedback that would change artifacts: Taylor wants a visible index freshness/status surface in this change

## Blockers / Open Questions

- Resolved: index stale/failure status is exposed on `GET /api/vault/summary` as `index.needsReconciliation`; no browser UI is added in this change.
- Resolved: implementation starts with Node's built-in filesystem watcher and periodic reconciliation instead of adding `chokidar`.
- Resolved: `/sdd-review` found no unresolved blocking or required issues after the stale `design.md` evidence text was fixed.

## Closeout

- Epic files updated: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` includes `DASH-008`.
- Story/Requirement/Scenario IDs current: yes; `DASH-008` uses local `R1`-`R4` and `R#-S#` Scenario IDs.
- Implemented By maps current: yes.
- Verified By maps current: yes for focused tests, full `pnpm test`, `pnpm typecheck`, and `pnpm build`.
- ADR status: accepted ADR `docs/adrs/2026-06-30-disposable-sqlite-index.md` applies; no new ADR needed.
- Changelog current: yes, under `Unreleased` / `Added`.
- `sdd-review` verdict: ready.
- Review record: clean review recorded in this `tasks.md`; no `review.md` was created.
- `review.md` findings resolved: not applicable.
- Planning updates resolved: yes; no replan needed.
- Manual UI confirmation status: not applicable; no browser-visible workflow was added.
- PR / merge state: merged `change/keep-index-current` into `develop` with merge commit `35b501d`; no remote PR created.
- Deferred scope accepted: full-text search, backlinks, chunking, embeddings, and stable cross-rename file identity remain deferred.
- Change moved to `docs/changes/closed/`: yes, `docs/changes/closed/2026-06-30-keep-index-current/`.
