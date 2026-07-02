# Tasks: Indexed Search UI

## Resume Here

- Current state: proposed
- Last completed action: change artifacts drafted
- Next action: review proposal, design, and tasks, then run `/sdd-apply` if the scope is accepted
- Active branch/ref: `develop`
- Expected dirty files: `docs/changes/2026-07-01-indexed-search-ui/`
- Known blockers: none identified yet

## Task Checklist

### 1. Epic Artifacts

- [ ] 1.1 Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.
- [ ] 1.2 Add Story `DASH-009: Search Indexed Markdown Files`.
- [ ] 1.3 Confirm `DASH-009` has an app-unique stable Story ID, local Requirement IDs, local Scenario IDs, Implemented By, Verified By, and Verification Gaps.
- [ ] 1.4 Remove only basic local indexed title/path/body search from Deferred Scope; keep saved queries, filters, backlinks, semantic search, embeddings, and relation-aware discovery deferred.

### 2. Architecture Decisions

- [ ] 2.1 Confirm `design.md` compares viable technical options.
- [ ] 2.2 Confirm no new ADR is required because this change follows the existing disposable-index/source-of-truth decision.
- [ ] 2.3 Confirm ADR status is accurate: not applicable.

### 3. Implementation

- [ ] 3.1 Implement Requirements through BDD/TDD phases.
  - [ ] Story: `DASH-009` - Search Indexed Markdown Files
    - [ ] Requirement R1: Search Input And Results
      - [ ] Scenario R1-S1: Query Returns Matching Notes
      - [ ] Scenario R1-S2: Empty Query Clears Search Results
      - [ ] Scenario R1-S3: No Results State Is Recoverable
    - [ ] Requirement R2: Local Indexed Search Source
      - [ ] Scenario R2-S1: Search Covers Title, Path, And Body Text
      - [ ] Scenario R2-S2: Rebuilt Database Restores Search
      - [ ] Scenario R2-S3: Stale Paths Are Not Returned After Reconciliation
    - [ ] Requirement R3: Search Result Selection
      - [ ] Scenario R3-S1: Selecting A Result Opens The Note
      - [ ] Scenario R3-S2: Unsaved Draft Guard Applies To Search Result Selection
    - [ ] Requirement R4: Local Safety And Failure Recovery
      - [ ] Scenario R4-S1: Search Does Not Mutate Markdown
      - [ ] Scenario R4-S2: Search Remains Local
      - [ ] Scenario R4-S3: Index Error Shows Recoverable UI State
- [ ] 3.2 Add a rebuildable SQLite FTS/search layer in `packages/vault-core` for title, path, and body content.
- [ ] 3.3 Add or extend reconciliation and targeted refresh paths so search rows stay current with catalog rows.
- [ ] 3.4 Add a local server search endpoint and typed result contract.
- [ ] 3.5 Add the web UI search input, loading/empty/error states, results list, and result-selection flow.
- [ ] 3.6 Update Story-level Implemented By maps with current code locations.

### 4. Verification

- [ ] 4.1 Add vault-core tests for FTS schema/rebuild, title/path/body search, snippets, query escaping, `.dashboard/` exclusion, and stale-row repair after edit/delete/move/rename.
- [ ] 4.2 Add server tests for search endpoint contract, read-only compatibility, active-root scoping, stale/index-error behavior, and empty/missing query behavior.
- [ ] 4.3 Add web/E2E tests for search query, result selection, no-results, clear-query behavior, and unsaved-draft guard.
- [ ] 4.4 Run `pnpm test`.
- [ ] 4.5 Run `pnpm typecheck`.
- [ ] 4.6 Run `pnpm build`.
- [ ] 4.7 Run targeted Playwright/E2E checks for search behavior.
- [ ] 4.8 Update Story-level Verified By maps with concrete evidence.
- [ ] 4.9 Verify ADR assumptions or record remaining decision risk.

### 5. Review And Closeout

- [ ] 5.1 Update root `CHANGELOG.md` under `Unreleased` / `Added`.
- [ ] 5.2 Update `README.md` to document local indexed search and preserve the disposable-index language.
- [ ] 5.3 Run `sdd-review` as the local PR gate for Requirements, Scenarios, Epic truth, tests, security, docs, changelog, ADR consistency, and branch readiness.
- [ ] 5.4 Record review outcome as a `review.md` path, a clean review recorded in this ledger, or an explicit user-approved review waiver.
- [ ] 5.5 Address any `review.md` findings or explicitly defer accepted non-blocking risks.
- [ ] 5.6 Record manual UI confirmation status as `pending user`, `user confirmed`, or `accepted gap`.
- [ ] 5.7 Confirm closeout state has no contradictory Resume Here, checklist, review, manual confirmation, changelog, ADR, PR/merge, deferred-gap, or folder-location claims.
- [ ] 5.8 Create a PR or merge only after `sdd-review` is ready and the app branch policy plus user authorization allow it.
- [ ] 5.9 After review/PR/merge/acceptance is complete, move this change folder to `docs/changes/closed/`.

## Implementation Ledger

Record meaningful Requirement, Scenario, enabling, or delegated slices as they happen. Keep entries short.

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-07-01 | Planning | Codex; `sdd-propose` | `docs/changes/2026-07-01-indexed-search-ui/` | Created proposal, design, and task ledger for `DASH-009` indexed search UI. | uncommitted |

## Verification Ledger

Record proof as it happens.

| Date | Check | What It Proves | Result |
|---|---|---|---|
| 2026-07-01 | `rg -n "^### Story DASH-[0-9]{3}:" docs/epics -g "epic.md"` | Existing active Story IDs are `DASH-001` through `DASH-008`, so `DASH-009` is available. | Passing before proposal |

## Manual Feedback

Record the user's manual testing feedback after implementation starts.

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|
| YYYY-MM-DD | TBD | defect / verification gap / artifact drift / requirement refinement / scope expansion / product drift | TBD | open |

## Planning Updates

Record `/sdd-propose --replan` updates when implementation or feedback discovers planning-level requirements.

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|---|
| YYYY-MM-DD | TBD | in-scope refinement / scope expansion / product drift / Epic ownership change / technical constraint / follow-up change | proposal.md / design.md / tasks.md | `/sdd-apply` TBD |

## Manual UI Confirmation

- Status: pending user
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
- Feedback that would change artifacts: Taylor wants command-palette search in the MVP, wants search limited to title/path only, wants property/tag filters included now, or rejects snippets in results.

## Blockers / Open Questions

- The first implementation should confirm whether Node's built-in SQLite supports the intended FTS behavior in the project's supported Node version.
- The UI scope currently assumes sidebar search rather than a command palette.

## Closeout

- Epic files updated: pending
- Story/Requirement/Scenario IDs current: pending
- Implemented By maps current: pending
- Verified By maps current: pending
- ADR status: not applicable unless implementation discovers a durable new decision
- Changelog current: pending
- `sdd-review` verdict: pending
- Review record: pending
- `review.md` findings resolved: pending
- Planning updates resolved: pending
- Manual UI confirmation status: pending user
- PR / merge state: pending
- Deferred scope accepted: pending
- Change moved to `docs/changes/closed/`: no
