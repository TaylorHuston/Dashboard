---
status: ready_to_close
---
# Tasks: Rename Note Title

## Resume Here

- Current state: closed; merged into `develop` and moved to `docs/changes/closed/2026-06-30-rename-note-title/`.
- Last completed action: Taylor authorized close and merge; `change/rename-note-title` was merged into `develop` as `26edc82 Merge note title rename`.
- Next action: none for this change; future release to `main` can run through `/sdd-release` when desired.
- Active branch/ref: `develop`
- Branch preflight: app repo was on `develop`; planned code/test/runtime implementation required `change/rename-note-title` from `develop`, so `/sdd-apply` created and used that branch before implementation edits. Target branch remains `develop`.
- Expected dirty files: none after the closeout commit.
- Last passing checks: `pnpm test`, `pnpm typecheck`, `pnpm test:e2e`, `pnpm test:e2e:write`, `pnpm build`.
- Known blockers: none; manual UI confirmation remains `pending Taylor` and does not block local closeout.

## Task Checklist

### 1. Epic Artifacts

- [x] 1.1 Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` with Story `DASH-006`.
- [x] 1.2 Update the Epic deferred-scope wording so broad file management remains deferred while selected-note rename is in scope.
- [x] 1.3 Confirm `DASH-006` has app-unique stable Story ID, local Requirement IDs, local Scenario IDs, Implemented By, Verified By, and Verification Gaps.

### 2. Implementation

- [x] 2.1 Implement `DASH-006` through BDD/TDD phases.
  - [x] Story: `DASH-006` - Rename Note From Title
    - [x] Requirement R1: Editable Selected Note Title
      - [x] Scenario R1-S1: Submit A New Title
      - [x] Scenario R1-S2: Cancel Title Editing
      - [x] Scenario R1-S3: No-Op Title Edit Does Not Write
    - [x] Requirement R2: Rename Safety And Recovery
      - [x] Scenario R2-S1: Read-Only Mode Blocks Rename
      - [x] Scenario R2-S2: Collision Fails Recoverably
      - [x] Scenario R2-S3: Invalid Title Fails Before Unsafe Write
    - [x] Requirement R3: Rename State Coherence
      - [x] Scenario R3-S1: Successful Rename Refreshes Navigation
      - [x] Scenario R3-S2: Unsaved Draft Is Protected
    - [x] Requirement R4: Long Note Name Readability
      - [x] Scenario R4-S1: Long Editor Title Wraps Safely
      - [x] Scenario R4-S2: Long File Tree Name Remains Identifiable
- [x] 2.2 Add vault-core rename behavior with root-scoped path validation and collision rejection.
- [x] 2.3 Add a local API rename route with read-only enforcement before mutation.
- [x] 2.4 Add accessible title editing UI and long-name layout treatment.
- [x] 2.5 Update Story-level Implemented By maps with current code locations.

### 3. Verification

- [x] 3.1 Add focused vault-core and server API tests for rename success and failure modes.
- [x] 3.2 Add focused Playwright coverage for title rename, read-only blocking, collision recovery, selected-note/tree coherence, unsaved draft handling, and long-name layout.
- [x] 3.3 Run `pnpm test`.
- [x] 3.4 Run `pnpm typecheck`.
- [x] 3.5 Run focused browser checks for the implemented title rename and overflow scenarios.
- [x] 3.6 Update Story-level Verified By maps with concrete evidence.

### 4. Review And Closeout

- [x] 4.1 Update root `CHANGELOG.md` under `Unreleased` because `proposal.md` says changelog impact is required.
- [x] 4.2 Run `sdd-review` as the local PR gate for Requirements, Scenarios, Epic truth, tests, security, docs, changelog, and branch readiness.
- [x] 4.3 Record review outcome as a `review.md` path, a clean review recorded in this ledger, or an explicit Taylor-approved review waiver.
- [x] 4.4 Address any `review.md` findings or explicitly defer accepted non-blocking risks.
- [x] 4.5 Record manual UI confirmation status as `not applicable`, `pending Taylor`, `Taylor confirmed`, or `accepted gap`.
- [x] 4.6 Confirm closeout state has no contradictory Resume Here, checklist, review, manual confirmation, changelog, PR/merge, deferred-gap, or folder-location claims.
- [x] 4.7 Create a PR or merge only after `sdd-review` is ready and the app branch policy plus Taylor authorization allow it.
- [x] 4.8 After review/PR/merge/acceptance is complete, move this change folder to `docs/changes/closed/`.

## Implementation Ledger

Record meaningful Requirement, Scenario, enabling, or delegated slices as they happen. Keep entries short.

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-06-30 | Planning only | main | `docs/changes/2026-06-30-rename-note-title/` | Proposal, design, and task ledger drafted. | uncommitted |
| 2026-06-30 | Branch preflight | main / `sdd-apply` | app repo branch policy | Created `change/rename-note-title` from `develop` before implementation edits. | uncommitted |
| 2026-06-30 | `DASH-006` R1-R3 | main; specialist delegation skipped because slice was compact and stateful | `packages/vault-core/src/index.ts`, `apps/server/src/http.ts`, `apps/web/src/App.tsx` | Added root-scoped filename rename, read-only API blocking, accessible title edit submit/cancel/no-op, recoverable errors, tree refresh, and unsaved draft preservation. | uncommitted |
| 2026-06-30 | `DASH-006` R4 | main; shared/app visual guides consulted | `apps/web/src/App.tsx`, `apps/web/src/styles.css`, `tests/e2e/dashboard-fixture.spec.ts` | Added wrapped editor title input, tree filename tooltips, and no-horizontal-overflow browser coverage for long note names. | uncommitted |
| 2026-06-30 | Artifact reconciliation | main | `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `README.md`, `CHANGELOG.md`, this ledger | Embedded `DASH-006`, updated Implemented By / Verified By, documented feature and changelog entry. | uncommitted |
| 2026-06-30 | `DASH-006` R4 hardening | main | `apps/web/src/App.tsx`, `apps/web/src/styles.css`, `tests/e2e/dashboard-fixture.spec.ts` | Hardened long-title rendering by auto-growing the title textarea and wrapping file-tree labels, with browser assertions for unclipped title/tree text. | uncommitted |
| 2026-06-30 | Review reconciliation | main / `sdd-review` | `docs/changes/2026-06-30-rename-note-title/review.md`, this ledger | Cleared the prior uncommitted-branch finding after implementation commit `1ea469a`; Taylor authorized close and merge. | `3bdf7f3` |
| 2026-06-30 | Merge and close | main / `sdd-review` | `develop`, `docs/changes/closed/2026-06-30-rename-note-title/` | Merged `change/rename-note-title` into `develop` and moved the change folder to closed. | `26edc82`; closeout commit pending |

## Verification Ledger

Record proof as it happens.

| Date | Check | What It Proves | Result |
|---|---|---|---|
| 2026-06-30 | Artifact self-check | Proposal/design/tasks exist and include Epic actions, Story ID, Requirements, Scenarios, readiness, and closeout fields. | Passing |
| 2026-06-30 | `pnpm --filter @dashboard/vault-core test` | Rename validation, collision rejection, non-Markdown rejection, and successful filesystem rename under the active root. | Passing: 24 tests |
| 2026-06-30 | `pnpm --filter @dashboard/server test` | Rename API read-only blocking, read-write success, collision 400 recovery, and note list coherence. | Passing: 12 tests |
| 2026-06-30 | `pnpm test` | Full package unit/API suite remains green after rename changes. | Passing |
| 2026-06-30 | `pnpm typecheck` | TypeScript contracts across vault-core, server, and web compile. | Passing |
| 2026-06-30 | `pnpm test:e2e` | Read-only browser behavior, no-op title submit, read-only rename client block, and existing editor flows remain green. | Passing: 16 tests |
| 2026-06-30 | `pnpm test:e2e:write` | Isolated write-mode browser rename success, collision recovery, unsaved draft preservation, and long-title no-overflow behavior. | Passing: 6 tests |
| 2026-06-30 | `pnpm build` | Production build and TypeScript compile remain valid after implementation and docs reconciliation. | Passing with existing Vite large-chunk warning |
| 2026-06-30 | `DASHBOARD_READONLY=false pnpm exec playwright test --grep "long note names"` | Long editor title and file-tree label are not visually clipped and the page does not horizontally overflow. | Passing: 1 test |
| 2026-06-30 | `pnpm typecheck` after R4 hardening | TypeScript contracts remain valid after title auto-grow ref/effect changes. | Passing |
| 2026-06-30 | `pnpm test:e2e:write` after R4 hardening | Write-mode rename, collision, draft-preservation, and unclipped long-title behavior remain green together. | Passing: 6 tests |
| 2026-06-30 | `pnpm test:e2e` after R4 hardening | Read-only browser flows and no-op/read-only rename behavior remain green after file-tree wrapping changes. | Passing: 16 tests |
| 2026-06-30 | `pnpm build` after R4 hardening | Production build remains valid after title layout changes. | Passing with existing Vite large-chunk warning |
| 2026-06-30 | `pnpm exec playwright test --grep "cancel|invalid title|no-op|read-only mode"` | Direct browser proof for title cancel, invalid-title client rejection, no-op submit, and read-only rename blocking. | Passing: 5 tests |
| 2026-06-30 | `pnpm test` during `/sdd-review` | Full unit/API package tests remain green after added browser coverage and artifact reconciliation. | Passing: 36 tests across vault-core and server |
| 2026-06-30 | `pnpm typecheck` during `/sdd-review` | TypeScript contracts remain valid after current implementation and tests. | Passing |
| 2026-06-30 | `pnpm test:e2e` during `/sdd-review` | Full read-only browser suite covers existing editor flows plus title no-op, cancel, invalid input, and read-only blocking. | Passing: 18 tests |
| 2026-06-30 | `DASHBOARD_WEB_PORT=5194 DASHBOARD_SERVER_PORT=4394 pnpm test:e2e:write` during `/sdd-review` | Full write-mode browser suite passes on isolated ports after an earlier parallel-run port collision. | Passing: 6 tests |
| 2026-06-30 | `pnpm build` during `/sdd-review` | Production build remains valid for all changed packages. | Passing |

## Manual Feedback

Record Taylor's manual testing feedback after implementation starts.

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|
| 2026-06-30 | Taylor requested clickable/editable note title rename and noted long note names overrun or get cut off. | requirement refinement | Created this change with `DASH-006` and R4 long-name readability requirements. | captured |

## Planning Updates

Record `/sdd-propose --replan` updates when implementation or feedback discovers planning-level requirements.

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|---|
| 2026-06-30 | Initial proposal from Taylor request. | in-scope refinement | `proposal.md` / `design.md` / `tasks.md` created. | `/sdd-apply docs/changes/2026-06-30-rename-note-title/` |

## Manual UI Confirmation

- Status: pending Taylor
- App URL / route: local Dashboard root, typically `http://127.0.0.1:5173/`
- Required setup or test data: local Dashboard running in read-write mode against either Taylor's vault or an isolated fixture; choose a non-sensitive note that can safely be renamed and optionally rename it back afterward.
- Steps for Taylor:
  1. Select a Markdown note and click or tab into the editor title.
  2. Change the title and press Enter or the `Rename` button.
  3. Confirm the file tree shows the new `.md` filename, the renamed note stays selected, and the editor content/properties/save state remain coherent.
  4. Edit the body without saving, rename the title, and confirm the unsaved draft and Save action remain available.
  5. Try a collision or unsafe title such as an existing sibling filename or a title with `/`; confirm the visible error is recoverable and the current note remains selected.
  6. Try a long note name and confirm it remains identifiable in the editor title and file tree without horizontal page overflow.
- Expected result: title rename succeeds only in read-write mode, no-op title submissions do not write, failures are recoverable, unsaved drafts survive rename, and long names remain readable within the workbench layout.
- Feedback that would change artifacts: Taylor expects rename to update note body headings, update wiki links/references, support moving files by typing paths, or use a modal/context-menu interaction instead of title editing.

## Questions And Readiness

### Blocking Questions

- None.

### Implementation-Discovery Questions

- What is the smallest accessible title-editing interaction that feels right in the current editor header?
  - Default path: start with a real text input or edit-on-focus title control in the existing title position, with explicit save/cancel rename behavior and visible status.
  - Evidence needed: browser verification that keyboard users can enter, submit, cancel, and recover from errors without losing the selected note.
  - Replan trigger: implementation shows that the interaction needs a broader command palette, modal rename flow, or persistent file-action toolbar beyond title editing.

### Deferred Scope

- Updating Markdown heading text inside the note body.
- Updating wiki links, embeds, backlinks, or other references to the renamed note.
- Rename, move, delete, or create behavior for arbitrary files or folders.
- Bulk rename or cross-vault rename operations.

### Apply Readiness

- Status: ready
- Reason: no blocking questions remain; remaining uncertainty is implementation-discovery with a conservative default path.

## Closeout

- Epic files updated: yes, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Story/Requirement/Scenario IDs current: yes, `DASH-006` with local `R1`-`R4` and `R#-S#` Scenario IDs
- Implemented By maps current: yes
- Verified By maps current: yes
- Changelog current: yes, `CHANGELOG.md` under `Unreleased > Added`
- `sdd-review` verdict: ready
- Review record: `docs/changes/closed/2026-06-30-rename-note-title/review.md`
- `review.md` findings resolved: yes
- Planning updates resolved: none
- Manual UI confirmation status: pending Taylor after implementation
- PR / merge state: merged into `develop` from `change/rename-note-title` as `26edc82 Merge note title rename`
- Deferred scope accepted: yes; deferred scope is unchanged except selected-note filename rename is now implemented
- Change moved to `docs/changes/closed/`: yes, `docs/changes/closed/2026-06-30-rename-note-title/`
