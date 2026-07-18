---
status: ready_to_close
---
# Tasks: Migrate SDD Planning Docs

## Resume Here

- Current state: closed after merge to `develop` by explicit Taylor override
- Last completed action: moved this change folder to `docs/changes/closed/2026-06-30-migrate-sdd-planning-docs/`
- Next action: none for this docs-migration change; run or create a separate implementation SDD review for the DASH-004 app behavior before any promotion to `main`
- Active branch/ref: `develop`
- Branch note: the selected SDD change is documentation-only, but this source branch is mixed because it also contains `apps/web/src/MarkdownEditor.tsx`, `apps/web/src/styles.css`, and `tests/e2e/dashboard-fixture.spec.ts` changes from earlier DASH-004 work.
- Expected dirty files: none for this closed change after the closeout move is committed
- Known blockers: unresolved process-scope finding remains accepted for `develop` integration only; do not promote to `main` until app behavior has its own review path

## Task Checklist

### 1. Epic Artifacts

- [x] 1.1 Create `docs/epics/DASH-E001-core-markdown-editing-experience/`.
- [x] 1.2 Create `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.
- [x] 1.3 Embed `DASH-001` through `DASH-005` in the Epic.
- [x] 1.4 Confirm each Story has an app-unique stable Story ID, local Requirement IDs, local Scenario IDs, Implemented By, Verified By, and Verification Gaps.
- [x] 1.5 Remove migration-era `docs/epics/DASH-E001-basic-markdown-file-editing.md`.
- [x] 1.6 Remove legacy standalone `docs/stories/` files and generated index artifacts.
- [x] 1.7 Add repo guidance for future embedded-Epic SDD planning docs.

### 2. Implementation

- [x] 2.1 No application implementation is required for this docs-only migration.
- [x] 2.2 Preserve current Story IDs, statuses, implementation maps, verification maps, and acceptance notes.

### 3. Verification

- [x] 3.1 Verify the new Epic file exists.
- [x] 3.2 Verify all five Story IDs are present in the new Epic file.
- [x] 3.3 Verify no active `docs/stories/` files remain.
- [x] 3.4 Verify all three change artifacts exist.
- [x] 3.5 Run `/sdd-review` or equivalent local review.

### 4. Review And Closeout

- [x] 4.1 Root `CHANGELOG.md` update is not required.
- [x] 4.2 Run `sdd-review` as the local PR gate for Epic truth, docs consistency, changelog, and branch readiness.
- [x] 4.3 Record review outcome as a `review.md` path, a clean review recorded in this ledger, or an explicit Taylor-approved review waiver.
- [x] 4.4 Address any `review.md` findings or explicitly defer accepted non-blocking risks.
- [x] 4.5 Record manual UI confirmation status as `not applicable`.
- [x] 4.6 Confirm closeout state has no contradictory Resume Here, checklist, review, manual confirmation, changelog, PR/merge, deferred-gap, or folder-location claims.
- [x] 4.7 Create a PR or merge only after `sdd-review` is ready, or after Taylor explicitly accepts the review finding as a process override.
- [x] 4.8 After review/PR/merge/acceptance is complete, move this change folder to `docs/changes/closed/`.

## Implementation Ledger

Record meaningful Requirement, Scenario, enabling, or delegated slices as they happen. Keep entries short.

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-06-30 | Docs shape migration | Codex; `sdd-propose` | `docs/epics/`, `docs/changes/`, `docs/stories/`, `AGENTS.md`, `README.md` | Migrated legacy Story files into embedded Epic truth and removed parallel Story docs. | `6867d3f` |
| 2026-07-01 | Closeout | Codex; Taylor authorized closeout | `docs/changes/closed/2026-06-30-migrate-sdd-planning-docs/` | Closed the docs-migration change after the earlier explicit override merge to `develop`; preserved the separate DASH-004 review-before-main note. | uncommitted |

## Verification Ledger

Record proof as it happens.

| Date | Check | What It Proves | Result |
|---|---|---|---|
| 2026-06-30 | `test -f docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` | Canonical Epic file exists. | Passing |
| 2026-06-30 | `rg -n "Story DASH-00[1-5]" docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` | All migrated Story headings exist in the canonical Epic file. | Passing |
| 2026-06-30 | `find docs/stories -type f` | Legacy standalone Story files are removed. | Passing |
| 2026-06-30 | `test -f docs/changes/2026-06-30-migrate-sdd-planning-docs/proposal.md && test -f docs/changes/2026-06-30-migrate-sdd-planning-docs/design.md && test -f docs/changes/2026-06-30-migrate-sdd-planning-docs/tasks.md` | Required SDD change artifacts exist. | Passing |
| 2026-06-30 | `git diff --check` | Markdown/doc diff has no whitespace errors. | Passing |
| 2026-06-30 | `rg -n "^### Story [A-Z]+-[0-9]+:" docs/epics -g "epic.md"` | Active Epic Story IDs are unique in this app. | Passing |
| 2026-06-30 | `git branch --list --all && git rev-parse --abbrev-ref HEAD && git rev-parse --verify develop` | Branch readiness against the shared integration policy. | Blocked: no local `develop` branch exists. |
| 2026-06-30 | `git branch develop main && git rev-parse --verify develop` | Dashboard has adopted the shared `develop` integration branch locally. | Passing |
| 2026-06-30 | `git rev-parse --abbrev-ref HEAD && git rev-parse --verify develop && git merge-base develop HEAD && git merge-tree $(git merge-base develop HEAD) develop HEAD` | Source branch can be compared against `develop` and committed branch histories have a clean merge-tree view. | Passing |
| 2026-06-30 | `git diff --name-status develop..feature/dash-004-rendered-readability-repair` | Source branch scope matches the selected docs-only migration. | Findings: branch includes app implementation/test files outside the docs-only selected change. |
| 2026-06-30 | `git merge-tree $(git merge-base develop feature/dash-004-rendered-readability-repair) develop feature/dash-004-rendered-readability-repair` | Source branch has no merge conflicts with `develop`. | Passing |
| 2026-06-30 | `git merge --no-ff feature/dash-004-rendered-readability-repair -m "Merge Dashboard app branch into develop"` | Taylor's explicit force-merge override integrated the mixed app/docs branch to `develop`. | Passing: merge commit `d072480`. |
| 2026-06-30 | `pnpm test` | Unit coverage still passes after merging the mixed branch to `develop`. | Passing: `packages/vault-core` 21 tests and `apps/server` 9 tests. |
| 2026-06-30 | `pnpm typecheck` | TypeScript remains valid across packages after merge. | Passing: `packages/vault-core`, `apps/server`, and `apps/web`. |
| 2026-06-30 | `pnpm exec playwright test --grep "plain dash list items"` | Focused DASH-004 rendered bullet-list behavior works after merge. | Passing: 1 Chromium test. |

## Manual Feedback

Record Taylor's manual testing feedback after implementation starts.

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|
| 2026-06-30 | Manual UI confirmation is not applicable because no app behavior changed. | accepted gap / not applicable | Recorded in this ledger. | closed |

## Planning Updates

Record `/sdd-propose --replan` updates when implementation or feedback discovers planning-level requirements.

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|---|
| 2026-06-30 | Initial docs migration from legacy Story files to embedded Epic format. | technical constraint | Created proposal.md, design.md, tasks.md and migrated Epic truth. | review / closeout |
| 2026-06-30 | Local SDD review found branch readiness blocked because the default integration branch is `develop` but this repo only has `main` plus feature branches locally. | technical constraint | Created `review.md`; no Epic or product-scope changes. | branch policy resolution before closeout |
| 2026-06-30 | Taylor chose to adopt `develop` now. | technical constraint | Created local `develop` from `main`, reran branch-readiness proof, and updated `review.md` / `tasks.md`. | normal docs commit and integration path |
| 2026-06-30 | Rerun review found the committed source branch mixes the docs-only migration with earlier DASH-004 app implementation/test changes. | technical constraint | Updated `review.md` and this ledger to mark branch scope as changes-requested. | split docs migration from app implementation, or re-scope app implementation under its own SDD change |
| 2026-06-30 | Taylor explicitly requested a force merge despite the review finding. | accepted process override | Merged `feature/dash-004-rendered-readability-repair` into `develop` at `d072480` and recorded the override. | separate app-behavior review before production promotion |

## Manual UI Confirmation

- Status: not applicable
- App URL / route: N/A
- Required setup or test data: N/A
- Steps for Taylor: N/A
- Expected result: N/A
- Feedback that would change artifacts: Taylor requests a different migration shape, keeps legacy `docs/stories/` for compatibility, or wants `DASH-004` / `DASH-005` accepted as verified.

## Questions And Readiness

### Blocking Questions

- None.

### Implementation-Discovery Questions

- None.

### Deferred Scope

- Optional generated Epic index under `docs/epics/`.
- Separate implementation-change review before production promotion.
- Separate Epics for future search, typed metadata editing, relations, plugins, task workflows, or file-management capabilities.

### Apply Readiness

- Status: merged by override
- Reason: docs migration artifacts are internally consistent, and Taylor explicitly accepted the branch-scope risk for `develop` integration. The app implementation/test diff still needs a separate review path before promotion to `main`.

## Closeout

- Epic files updated: yes
- Story/Requirement/Scenario IDs current: yes
- Implemented By maps current: yes
- Verified By maps current: yes
- Changelog current: not applicable
- `sdd-review` verdict: changes-requested
- Review record: `docs/changes/closed/2026-06-30-migrate-sdd-planning-docs/review.md`
- `review.md` findings resolved: accepted by Taylor override for `develop` integration
- Planning updates resolved: accepted by Taylor override for `develop` integration
- Manual UI confirmation status: not applicable
- PR / merge state: merged to `develop` at `d072480`; PR not created
- Deferred scope accepted: yes
- Change moved to `docs/changes/closed/`: yes
