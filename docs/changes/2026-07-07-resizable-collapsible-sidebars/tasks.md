# Tasks: Resizable Collapsible Sidebars

## Resume Here

- Current state: `/sdd-review` passed after safe read-only app-config and root-switch remediation; ready for merge-and-close when authorized
- Last completed action: refreshed `review.md`, fixed the second read-only finding, and reran focused/broad verification
- Next action: merge `change/resizable-collapsible-sidebars` into `develop` and close the change when authorized
- Active branch/ref: `change/resizable-collapsible-sidebars` stacked on `change/pi-chat-sidebar`
- Expected dirty files: none after artifact refresh commit
- Known blockers: none; Taylor manual UI confirmation remains pending for interaction feel

## Task Checklist

### 1. Planning Quality

- [x] 1.1 Summarize the proposed scope boundary and confirm any unresolved decisions.
- [x] 1.2 Challenge each proposed Story for user-path fit, Epic ownership, and unnecessary UI-task fragmentation.
- [x] 1.3 Refine Requirements and Scenarios into observable behavior, including happy path, responsive behavior, invalid config recovery, accessibility, and editor-overflow safety.
- [x] 1.4 Record assumptions, open questions, candidate Stories, and deferred scope instead of silently promoting uncertain behavior into accepted Requirements.
- [x] 1.5 Confirm the planned `Verified By` sections can become scenario-mapped evidence indexes.

### 2. Epic Artifacts

- [x] 2.1 Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.
- [x] 2.2 Add Story `DASH-012: Adjustable Workbench Sidebars`.
- [x] 2.3 Confirm `DASH-012` has local Requirement IDs, local Scenario IDs, Implemented By, Verified By, and Verification Gaps.
- [x] 2.4 Reconcile `DASH-002`, `DASH-003`, `DASH-010`, and `DASH-011` so intentional sidebar collapse does not contradict existing Story truth.

### 3. Architecture Decisions

- [x] 3.1 Confirm `design.md` compares viable technical options or records why only one path is reasonable.
- [x] 3.2 Create or update ADRs named in `design.md` when the change makes durable architecture decisions.
- [x] 3.3 Confirm ADR status is accurate: not applicable.

### 4. Implementation

- [x] 4.1 Implement `DASH-E001/DASH-012` Requirements through BDD/TDD phases.
  - [x] Story: `DASH-E001/DASH-012` - Adjustable Workbench Sidebars
    - [x] Requirement R1: Sidebar Resize
      - [x] Scenario R1-S1: Resize Left Sidebar
      - [x] Scenario R1-S2: Resize Right Sidebar
      - [x] Scenario R1-S3: Resize Clamps To Safe Bounds
    - [x] Requirement R2: Collapse And Expand
      - [x] Scenario R2-S1: Collapse Left Sidebar
      - [x] Scenario R2-S2: Collapse Right Sidebar
      - [x] Scenario R2-S3: Expand Restores Useful Width
    - [x] Requirement R3: Layout Persistence And Recovery
      - [x] Scenario R3-S1: Saved Layout Reloads
      - [x] Scenario R3-S2: Root Switch Uses That Root's App State
      - [x] Scenario R3-S3: Invalid Layout Config Recovers
    - [x] Requirement R4: Accessibility And Responsive Safety
      - [x] Scenario R4-S1: Controls Are Keyboard Accessible
      - [x] Scenario R4-S2: Sidebar State Is Discernible
      - [x] Scenario R4-S3: Narrow Viewports Do Not Overflow
      - [x] Scenario R4-S4: Compact Workbench Controls
- [x] 4.2 Add or extend config helpers for optional sidebar layout state in `.dashboard/config.json`.
- [x] 4.3 Add web shell state, resize handles, collapse/expand controls, and safe width clamping.
- [x] 4.4 Keep Settings reachable while the left sidebar is collapsed.
- [x] 4.5 Keep right-sidebar content order intact when expanded.
- [x] 4.6 Update Story-level Implemented By maps with current code locations.

### 5. Verification

- [x] 5.1 Add or update focused verification for each implemented Requirement and Scenario.
- [x] 5.2 Update Story-level Verified By maps with scenario-mapped evidence, not chronological command logs.
- [x] 5.3 Label evidence types where useful: focused automated test, broad supporting gate, deterministic E2E, manual UI confirmation, or debug/log inspection.
- [x] 5.4 Verify ADR assumptions or record the remaining decision risk.
- [x] 5.5 Run broad supporting gates: `pnpm test`, `pnpm typecheck`, and `pnpm build`.
- [x] 5.6 Run relevant Playwright checks for sidebar resize/collapse and existing file browser/properties/Pi chat regressions.

### 6. Review And Closeout

- [x] 6.1 Update root `CHANGELOG.md` under `Unreleased` / `Added`.
- [x] 6.2 Update README current features/local app-state notes if layout persistence changes documented behavior.
- [x] 6.3 Run `sdd-review` as the local PR gate for Requirements, Scenarios, Epic truth, tests, security, docs, changelog, ADR consistency, and branch readiness.
- [x] 6.4 Record review outcome as a `review.md` path, a clean review recorded in this ledger, or an explicit user-approved review waiver.
- [x] 6.5 Address any `review.md` findings or explicitly defer accepted non-blocking risks.
- [x] 6.6 Record manual UI confirmation status as `not applicable`, `pending Taylor`, `Taylor confirmed`, or `accepted gap`.
- [x] 6.7 Confirm proposal/design/tasks/review artifacts do not still claim completed work is not implemented, not verified, pending, or accepted under obsolete manual status vocabulary.
- [x] 6.8 Confirm closeout state has no contradictory Resume Here, checklist, review, manual confirmation, changelog, ADR, PR/merge, deferred-gap, or folder-location claims.
- [ ] 6.9 Create a PR or merge only after `sdd-review` is ready and the app branch policy plus user authorization allow it.
- [ ] 6.10 After review/PR/merge/acceptance is complete, move this change folder to `docs/changes/closed/`.

## Implementation Ledger

Record meaningful Requirement, Scenario, enabling, or delegated slices as they happen. Keep entries short.

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-07-07 | Proposal | main; `sdd-propose` | `docs/changes/2026-07-07-resizable-collapsible-sidebars/` | Proposed adjustable left/right workbench sidebars with resize, collapse/expand, config persistence, accessibility, and responsive safety requirements. | `4d1950a` |
| 2026-07-07 | Discovery | main; `sdd-apply` | change artifacts, branch policy, app guidance, shell/config/server/test surfaces | Selected active change, confirmed no artifact blockers, created `change/resizable-collapsible-sidebars` stacked on the Pi chat branch because `DASH-012` reconciles `DASH-011` right-sidebar behavior not yet on `develop`. | `4d1950a` |
| 2026-07-07 | `DASH-E001/DASH-012` R3 | main; `sdd-apply` | `packages/vault-core/src/index.ts`, `packages/vault-core/src/index.test.ts`, `apps/server/src/http.ts`, `apps/server/src/http.test.ts` | Added sanitized sidebar layout config defaults, root-scoped layout read/write helpers, and local API routes for `.dashboard/config.json` persistence and recovery. | `4d1950a` |
| 2026-07-07 | `DASH-E001/DASH-012` R1, R2, R4 | main; `sdd-apply` | `apps/web/src/App.tsx`, `apps/web/src/styles.css`, `tests/e2e/dashboard-fixture.spec.ts` | Added CSS-grid sidebar layout variables, resize separator controls, collapsed rails, Settings access while left sidebar is collapsed, reload persistence, pointer-capture hardening, and E2E coverage. | `4d1950a` |
| 2026-07-07 | Epic/docs reconciliation | main; `sdd-apply` | `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `README.md`, `CHANGELOG.md` | Added `DASH-012`, reconciled older sidebar-adjacent Stories, documented the new user-visible layout behavior, and resolved the collapsed-rail planning question. | `4d1950a` |
| 2026-07-07 | Implementation self-check remediation | main; delegated `test_engineer` self-check | `tasks.md`, `proposal.md`, `tests/e2e/dashboard-fixture.spec.ts`, `apps/web/src/App.tsx`, Epic evidence | Remediated stale ledger/open-question findings, added deterministic pointer-drag evidence, and kept manual UI confirmation pending Taylor. | `4d1950a`; ledger follow-up committed separately |
| 2026-07-08 | Manual UI/UX feedback for `DASH-E001/DASH-012` R4 | main; `sdd-apply`; `ui-ux-pro-max` findings applied locally | `apps/web/src/App.tsx`, `apps/web/src/styles.css`, `tests/e2e/dashboard-fixture.spec.ts`, Epic/design/tasks/changelog | Moved the expanded left-collapse control to the far-left edge, replaced glyph controls with vector icons, reduced selected-title scale, strengthened dividers, increased mobile touch targets, reduced mobile file-browser dominance, added reduced-motion handling, and added focused E2E coverage. | `5473e33` |
| 2026-07-08 | `/sdd-review` remediation for read-only app-config safety | main; delegated security and verification review passes | `packages/vault-core/src/index.ts`, `apps/server/src/http.ts`, `apps/server/src/http.test.ts`, `tests/e2e/dashboard-fixture.spec.ts`, Epic/tasks/review/changelog | Fixed read-only plugin/layout app-config writes, made read-only plugin/layout GETs non-creating, split write-mode sidebar E2E setup from read-only default setup, and recorded the review verdict. | `3446090` |
| 2026-07-08 | `/sdd-review` remediation for read-only root-switch safety | main; delegated security and verification review passes | `apps/server/src/http.ts`, `apps/server/src/http.test.ts`, Epic/tasks/review | Kept read-only root switching non-creating, skipped index reconciliation and watcher writes in read-only mode, preserved note reads after root switch, and refreshed stale review bundle metadata. | `532cd58` plus artifact refresh |

## Specialist Checkpoint

| Date | Slice | Touched Surface / Risk | Specialist Guidance Selected | Loaded / Delegated? | Consequence |
|---|---|---|---|---|---|
| 2026-07-07 | `DASH-E001/DASH-012` R1-R4 | React workbench UI, keyboard accessibility, responsive layout, local `.dashboard/config.json` persistence, local API route, Playwright coverage | `references/specialist-routing.md`; UI/accessibility and browser verification considered; no Next.js guidance because Dashboard is Vite React plus local Node API | loaded / delegation skipped for first implementation pass because the files are tightly coupled and edits are small enough to keep coherent locally | Implement config validation in `vault-core`, expose a narrow local API, keep pointer drag state in React, prove behavior with unit/server/E2E tests, and leave manual UI feel pending Taylor. |
| 2026-07-08 | `DASH-E001/DASH-012` R4 feedback refinement | Browser-visible UI, responsive density, icon consistency, touch targets, reduced-motion behavior, Playwright coverage | `references/specialist-routing.md`; `ui-ux-pro-max` findings from the prior review; project shared visual style guide | loaded / delegation skipped because this was a focused polish slice in already-open React/CSS/E2E files | Treat the findings as in-scope requirement refinements, add `R4-S4`, update Epic/design/tasks before verification, and prove the narrow viewport behavior with focused E2E. |

## Verification Ledger

Record proof as it happens. Keep chronological command output here; summarize only durable scenario-mapped evidence into Epic `Verified By`. Do not blur deterministic E2E, manual UI confirmation, broad gates, and debug/log inspection into one evidence bucket.

| Date | Check | Evidence Type | What It Proves | Result |
|---|---|---|---|---|
| 2026-07-07 | Artifact self-check | planning review | Proposal, design, and tasks exist and are internally consistent before implementation. | pass |
| 2026-07-07 | `pnpm --filter @dashboard/vault-core test -- --runInBand` | focused automated test | `DASH-012/R3-S1` and `R3-S3`: layout config persists in `.dashboard/config.json`, missing/invalid values are sanitized, and safe width bounds are enforced. | pass |
| 2026-07-07 | `pnpm --filter @dashboard/server test -- --runInBand` | focused automated test | `DASH-012/R3-S1`, `R3-S2`, and `R3-S3`: local API saves/reloads layout, keeps layout root-scoped, and recovers from invalid config values. | pass |
| 2026-07-07 | `pnpm exec playwright test tests/e2e/dashboard-fixture.spec.ts --grep "resizes, collapses, expands"` | deterministic E2E | `DASH-012/R1`, `R2`, and `R4`: pointer-drag resizing, keyboard resizing, collapse/expand, Settings access while collapsed, reload persistence, restored widths, and collapsed overflow safety. | pass |
| 2026-07-07 | `pnpm test` | broad supporting gate | All package unit/API tests pass after config and route changes. | pass |
| 2026-07-07 | `pnpm typecheck` | broad supporting gate | TypeScript compiles across vault-core, server, and web contracts. | pass |
| 2026-07-07 | `pnpm build` | broad supporting gate | Production build completes; Vite reports the existing large chunk warning. | pass with non-blocking warning |
| 2026-07-07 | `pnpm test:e2e` | deterministic E2E | 30 fixture-backed non-write E2E tests pass, including sidebar resize/collapse plus existing Settings, Pi chat, tree, search, edit, rename, and draft-guard regressions. | pass |
| 2026-07-08 | `pnpm exec playwright test tests/e2e/dashboard-fixture.spec.ts --grep "keeps sidebar controls and note title usable"` | deterministic E2E | `DASH-012/R4-S3` and `R4-S4`: narrow viewport file-browser dominance is bounded, selected-note title scale is compact, sidebar/tree touch targets are at least 44px, and the page has no horizontal overflow. | pass |
| 2026-07-08 | `pnpm exec playwright test tests/e2e/dashboard-fixture.spec.ts --grep "resizes, collapses, expands"` | deterministic E2E | Regression proof that the new icons/left-toggle placement did not break existing resize, collapse/expand, Settings access, or reload persistence behavior. | pass |
| 2026-07-08 | `pnpm test` | broad supporting gate | All package unit/API tests pass after UI artifact reconciliation and test updates. | pass |
| 2026-07-08 | `pnpm typecheck` | broad supporting gate | TypeScript compiles after adding local SVG icon components and E2E assertions. | pass |
| 2026-07-08 | `pnpm build` | broad supporting gate | Production build still completes after UI/CSS refinements; Vite reports the existing large chunk warning. | pass with non-blocking warning |
| 2026-07-08 | `pnpm test:e2e` | deterministic E2E | Pre-review UI refinement suite passed before sidebar persistence was split into the write-mode E2E suite. | pass, 31 tests |
| 2026-07-08 | `pnpm --filter @dashboard/server test -- --runInBand` | focused automated test | `DASH-011/R1-S2` and `DASH-012/R3-S1`: read-only mode rejects plugin/layout app-config PUTs with 403 and read-only plugin/layout GETs return defaults without creating `.dashboard/config.json`. | pass, 44 tests |
| 2026-07-08 | `env -u DASHBOARD_READONLY pnpm exec playwright test tests/e2e/dashboard-fixture.spec.ts --grep "Pi chat\|keeps sidebar controls"` | deterministic E2E | Pi chat fixture behavior and narrow sidebar/title usability still pass after replacing E2E setup writes with direct fixture config seeding. | pass, 7 tests |
| 2026-07-08 | `DASHBOARD_READONLY=false pnpm exec playwright test tests/e2e/dashboard-fixture.spec.ts --grep "resizes, collapses, expands"` | deterministic E2E | `DASH-012/R1-R3`: write-mode sidebar resize, collapse/expand, reload persistence, and Settings access still pass. | pass, 1 test |
| 2026-07-08 | `pnpm test` | broad supporting gate | Vault-core and server tests pass together after read-only remediation. | pass, 99 tests |
| 2026-07-08 | `pnpm typecheck` | broad supporting gate | TypeScript compiles after read-only config helper API changes. | pass |
| 2026-07-08 | `pnpm build` | broad supporting gate | Production build still completes; Vite reports the existing large chunk warning. | pass with non-blocking warning |
| 2026-07-08 | `env -u DASHBOARD_READONLY pnpm test:e2e` | deterministic E2E | Default read-only fixture suite passes without using write-only app-config routes for test setup. | pass, 30 tests |
| 2026-07-08 | `pnpm test:e2e:write` | deterministic E2E | Write-mode browser suite passes, including sidebar layout persistence and existing note save/rename flows. | pass, 7 tests |
| 2026-07-08 | `pnpm audit --prod` | security dependency check | No known production dependency vulnerabilities reported after stacked Pi SDK dependency changes. | pass |
| 2026-07-08 | `git diff --check develop...HEAD`; `git diff --check` | repo hygiene | Source-vs-target diff and working tree have no whitespace errors. | pass |
| 2026-07-08 | `pnpm --filter @dashboard/server test -- --runInBand` | focused automated test | Read-only root switching does not create `.dashboard`, does not reconcile the index, and keeps note reads working; watcher-driven index writes are write-mode only. | pass, 44 tests |
| 2026-07-08 | `pnpm test` | broad supporting gate | Vault-core and server tests pass after read-only root-switch remediation. | pass, 99 tests |
| 2026-07-08 | `pnpm typecheck` | broad supporting gate | TypeScript compiles after read-only root-switch changes. | pass |
| 2026-07-08 | `pnpm build` | broad supporting gate | Production build still completes after read-only root-switch changes; Vite reports the existing large chunk warning. | pass with non-blocking warning |
| 2026-07-08 | `env -u DASHBOARD_READONLY pnpm test:e2e` | deterministic E2E | Default read-only fixture suite, including Settings directory change, passes after read-only root switching became non-creating. | pass, 30 tests |
| 2026-07-08 | `pnpm test:e2e:write` | deterministic E2E | Write-mode browser suite still passes after write-mode root/index behavior was preserved. | pass, 7 tests |

## Manual Feedback

Record the user's manual testing feedback after implementation starts.

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|
| 2026-07-08 | Move the expanded left-sidebar toggle to the far-left side like the right sidebar toggle is on the far-right side. | requirement refinement | Updated `apps/web/src/App.tsx`; included in the 2026-07-08 R4 refinement slice. | implemented and verified |
| 2026-07-08 | `ui-ux-pro-max` reported that selected-note title sizing was hero-like, mobile began too navigation-heavy, glyph icons were inconsistent, some hit targets were small, divider contrast was low, and reduced-motion support was missing. | requirement refinement | Added `DASH-012/R4-S4`, updated Epic/design/tasks, refined React/CSS, and added focused narrow-viewport E2E coverage. | implemented and verified |

## Planning Updates

Record `/sdd-propose --replan` updates when implementation or feedback discovers planning-level requirements.

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|---|
| 2026-07-07 | Initial proposal | in-scope refinement | proposal.md / design.md / tasks.md | `/sdd-apply` from `DASH-E001/DASH-012` Epic update, layout config helpers, and web shell controls |

## Manual UI Confirmation

- Status: pending Taylor
- App URL / route: `http://127.0.0.1:5173/`
- Required setup or test data: normal Dashboard dev server against fixture or local vault; Pi chat enabled only if right-sidebar plugin regression needs manual review
- Steps for the user:
  - Resize the left sidebar and confirm the file tree/search remain readable.
  - Resize the right sidebar and confirm Properties and any enabled plugin panels remain readable.
  - Collapse and expand each sidebar independently.
  - Reload Dashboard and confirm useful widths/collapsed states return.
  - Try a narrow browser width and confirm the editor remains reachable without horizontal overflow.
  - On mobile-width or a narrow browser, confirm the file browser does not consume the entire first viewport and the sidebar/tree controls feel tappable.
  - Confirm note titles feel like part of the workbench rather than a hero header.
- Expected result: the shell feels like a compact workbench where navigation/context can get out of the way without losing the path back.
- Feedback that would change artifacts: collapsed sidebars should use a different rail/control pattern, layout should be browser-local instead of root-scoped `.dashboard` config, mobile drawer behavior should enter this change, or the compact title/touch-target choices still feel off.

## Blockers / Open Questions

- Resolved for this implementation: collapsed sidebars use compact rails with accessible controls. Taylor manual UI confirmation can refine the rail feel without changing the accepted behavior contract.

## Closeout

- Epic files updated: yes, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Story labels/references and Requirement/Scenario IDs current: yes, `DASH-E001/DASH-012` with local `R#` and `R#-S#`
- Implemented By maps current: yes
- Scenario-mapped Verified By maps current: yes
- Superseded earlier Epic truth reconciled: yes, `DASH-002`, `DASH-003`, `DASH-010`, and `DASH-011` clarify intentional sidebar collapse
- ADR status: not applicable
- Changelog current: yes
- `sdd-review` verdict: ready after review remediation
- Review record: `docs/changes/2026-07-07-resizable-collapsible-sidebars/review.md`
- `review.md` findings resolved: yes, read-only app-config writes now fail closed, read-only plugin/layout GETs avoid creating config, and read-only root switching avoids `.dashboard`/index writes
- Planning updates resolved: yes
- Manual UI confirmation status: pending Taylor
- PR / merge state: not started; implementation committed as `4d1950a`; manual UI/UX feedback committed as `5473e33`; review remediations committed as `3446090` and `532cd58`; branch is stacked on `change/pi-chat-sidebar`
- Deferred scope accepted: mobile drawers, layout presets, dockable panels, split editors, plugin pane APIs, and workspace tabs deferred
- Change moved to `docs/changes/closed/`: no
