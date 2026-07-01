# Review: Dashboard Root App State

## Verdict

ready

No unresolved blocking or required findings remain. This source branch passed local review and was merged into `develop` after Taylor authorized closeout.

## Gate Scorecard

| Gate | Result | Notes |
|---|---|---|
| Change artifacts | pass | Proposal, design, tasks, review record, manual status, deferred scope, and PR/merge state now match repo reality. |
| Epic truth | pass | `DASH-007` has current Requirements, Scenarios, Implemented By, Verified By, and no implementation-readiness gaps. |
| Requirements and Scenarios | pass | R1-R4 and R#-S# scenarios are implemented or explicitly deferred, with concrete evidence. |
| ID traceability | pass | `DASH-007` is unique across active Epic files. |
| Tests and verification | pass | Full unit/API, typecheck, build, read-only E2E, and write-mode E2E passed during this ready rerun. |
| Manual UI confirmation | pass | Not applicable; no new manual UI workflow. |
| Code review | pass | Source-vs-target diff is scoped to `.dashboard/` app-state behavior, safety tests, docs, and SDD artifacts. |
| Visual / UX consistency | not applicable | No UI/layout changes. |
| Security review | pass | Symlink, hard-link, containment, read/write, persistence, dependency/runtime, and private-vault boundaries reviewed with no unresolved findings. |
| Documentation | pass | README and Epic notes document `.dashboard/` behavior and Obsidian non-compatibility. |
| Changelog | pass | `CHANGELOG.md` has a public-safe `Added` entry. |
| Branch and merge readiness | pass | Source `change/dashboard-root-app-state`, target `develop`; app repo clean; merge-tree clean at `5f2962906d08db0a285301b0bd457e3fa538f7a7`. |
| PRD alignment | pass | Fits filesystem transparency and local app-state direction from the Dashboard PRD. |

## Findings

### BLOCKING

- None.

### REQUIRED

- [x] `packages/vault-core/src/index.ts` - App-state writes could escape the active root through a pre-existing `.dashboard` symlink. Recommendation: reject symlinked app-state directories/files and verify real app-state containment before config/index writes.
- [x] `package.json` - The `node:sqlite` import raised the effective runtime floor without declaring it. Recommendation: add `engines.node` for the minimum supported Node runtime.
- [x] `packages/vault-core/src/index.test.ts` / `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` - `R3-S2` lacked direct restart/reuse evidence. Recommendation: add a test proving the SQLite database survives repeated app-state initialization.
- [x] `packages/vault-core/src/index.test.ts` / `apps/server/src/http.test.ts` - `R4-S2` rejected app-state note operations but did not assert app-owned files stayed unchanged. Recommendation: assert original file contents remain and no renamed app-state note is created.
- [x] `docs/changes/2026-06-30-dashboard-root-app-state/tasks.md` - Implementation ledger commit refs were stale after commit `023888a`. Recommendation: replace `uncommitted` refs with `023888a` where applicable.
- [x] `docs/changes/2026-06-30-dashboard-root-app-state/tasks.md` - Manual UI confirmation checklist contradicted the recorded `not applicable` status. Recommendation: mark checklist item 4.5 complete.
- [x] `docs/changes/2026-06-30-dashboard-root-app-state/design.md` - Embedded design Story snapshot still said `Implemented By` and `Verified By` were pending. Recommendation: reconcile it with current Epic truth or mark it historical.
- [x] `packages/vault-core/src/index.ts` - Note operations only rejected lexical `.dashboard/...` paths, so a Markdown symlink alias could target app-state files. Recommendation: reject symlinked note operation paths and cover read/write/rename aliases.
- [x] `packages/vault-core/src/index.test.ts` - Index database file-level symlink rejection was implemented but not directly tested. Recommendation: add focused `index.sqlite` symlink coverage.
- [x] `packages/vault-core/src/index.ts` - Existing hard-linked app-state files could let Dashboard write outside the active root through a hard link. Recommendation: reject hard-linked config/index files before writes.
- [x] `apps/server/src/http.ts` / `packages/vault-core/src/index.ts` - `GET /api/vault/summary` performed app-state filesystem writes. Recommendation: move app-state initialization to startup and root-switch mutation paths; keep summary GET side-effect-free.
- [x] `packages/vault-core/src/index.ts` - Startup-created `.dashboard/` appeared in directory browsing. Recommendation: exclude Dashboard app-state from directory browsing as well as Markdown note listing.
- [x] `docs/changes/2026-06-30-dashboard-root-app-state/review.md` / `tasks.md` - Prior `changes-requested` / rerun-required lifecycle state was stale once the second pass ran. Recommendation: record this second review result and remediation state.
- [x] `packages/vault-core/src/index.ts` - New note writes and rename targets could traverse symlinked parent directories before the final path existed. Recommendation: validate note path segments and real parent containment before filesystem writes.
- [x] `packages/vault-core/src/index.ts` - Existing hard-linked Markdown notes could mutate same-filesystem files outside the active root. Recommendation: reject hard-linked Markdown note files before read, write, or rename operations.
- [x] `docs/changes/2026-06-30-dashboard-root-app-state/review.md` / `tasks.md` / `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` - Review and Epic artifacts claimed no R4-S2 gap before the symlinked-parent and hard-link note findings were recorded. Recommendation: update review, task, and Epic evidence after remediation.
- [x] `packages/vault-core/src/index.test.ts` - Hard-linked Dashboard config rejection was implemented but lacked direct regression coverage, while the review artifacts claimed hard-linked app-state files were covered. Recommendation: add focused hard-linked `config.json` coverage and update verification evidence.
- [x] `docs/changes/2026-06-30-dashboard-root-app-state/tasks.md` / `review.md` - Prior third-pass `changes-requested` / rerun-required lifecycle state was stale once this fresh pass ran. Recommendation: record this fourth review result and remediation state.

### SUGGESTION

- [x] `docs/changes/2026-06-30-dashboard-root-app-state/tasks.md` - Manual UI confirmation wording was broader than necessary because `.dashboard/` exclusion affects the visible note tree indirectly. Recommendation: clarify that no new manual UI walkthrough is required because behavior is file/API covered.

## Verification Evidence

- `pnpm --filter @dashboard/vault-core test`: passing after remediation, 31 tests.
- `pnpm --filter @dashboard/server test`: passing after remediation, 15 tests.
- `pnpm typecheck`: passing after remediation.
- `pnpm test`: passing after remediation, vault-core 31 tests and server 15 tests.
- `pnpm build`: passing after remediation; Vite reported the existing non-blocking large chunk warning.
- `pnpm test:e2e`: passing after remediation, 18 Chromium tests.
- `DASHBOARD_WEB_PORT=5198 DASHBOARD_SERVER_PORT=4398 pnpm test:e2e:write`: passing after remediation, 6 Chromium tests.
- `pnpm test:e2e:write`: environmental port collision when run concurrently with read-only E2E on default Playwright ports; rerun passed on isolated ports.
- `pnpm --filter @dashboard/vault-core test`: passing after second remediation, 35 tests.
- `pnpm --filter @dashboard/server test`: passing after second remediation, 16 tests.
- `pnpm test`: passing after second remediation, vault-core 35 tests and server 16 tests.
- `pnpm typecheck`: passing after second remediation.
- `pnpm build`: passing after second remediation; Vite reported the existing non-blocking large chunk warning.
- `pnpm test:e2e`: passing after second remediation, 18 Chromium tests.
- `DASHBOARD_WEB_PORT=5198 DASHBOARD_SERVER_PORT=4398 pnpm test:e2e:write`: passing after second remediation, 6 Chromium tests.
- `pnpm --filter @dashboard/vault-core test`: passing after third remediation, 39 tests.
- `pnpm --filter @dashboard/server test`: passing after third remediation, 16 tests.
- `pnpm typecheck`: passing after third remediation.
- `pnpm test`: passing after third remediation, vault-core 39 tests and server 16 tests.
- `pnpm build`: passing after third remediation; Vite reported the existing non-blocking large chunk warning.
- `pnpm test:e2e`: passing after third remediation, 18 Chromium tests.
- `DASHBOARD_WEB_PORT=5198 DASHBOARD_SERVER_PORT=4398 pnpm test:e2e:write`: passing after third remediation, 6 Chromium tests.
- `pnpm --filter @dashboard/vault-core test`: passing after fourth remediation, 40 tests.
- `pnpm typecheck`: passing after fourth remediation.
- `pnpm test`: passing during ready rerun, vault-core 40 tests and server 16 tests.
- `pnpm typecheck`: passing during ready rerun.
- `pnpm build`: passing during ready rerun; Vite reported the existing non-blocking large chunk warning.
- `pnpm test:e2e`: passing during ready rerun, 18 Chromium tests.
- `DASHBOARD_WEB_PORT=5198 DASHBOARD_SERVER_PORT=4398 pnpm test:e2e:write`: passing during ready rerun, 6 Chromium tests.
- `git merge-tree --write-tree develop change/dashboard-root-app-state`: passing during ready rerun, tree `5f2962906d08db0a285301b0bd457e3fa538f7a7`.
- Earlier review-bundle checks before remediation: `pnpm test`, `pnpm typecheck`, `pnpm test:e2e`, `pnpm test:e2e:write`, and `pnpm build` passed.

## Review Bundle

- Source branch/ref: `change/dashboard-root-app-state`
- Target branch/ref: `develop`
- Merge base: `53c58c43efc341d06f86dd0270e1cac8994aff9c`
- Source-only commits before ready review artifact update: `023888a Add Dashboard root app state`, `e31c537 Address Dashboard app state review findings`, `aa4791a Record Dashboard app state review remediation`, `bfe80ea Address Dashboard app state review rerun findings`, `5c74fec Record Dashboard review rerun remediation`, `62fec17 Harden Dashboard note path containment`, `fa3957c Record Dashboard note containment remediation`, `8019523 Add Dashboard config hard-link coverage`
- Target-only commits: none
- Changed files before fourth remediation: `CHANGELOG.md`, `README.md`, `apps/server/src/http.test.ts`, `apps/server/src/http.ts`, `apps/server/src/server.ts`, `docs/changes/2026-06-30-dashboard-root-app-state/*`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `package.json`, `packages/vault-core/src/index.test.ts`, `packages/vault-core/src/index.ts`
- Diff stat before ready review artifact update: 13 files changed, 1402 insertions, 14 deletions
- Conflict check before ready review artifact update: `git merge-tree --write-tree develop change/dashboard-root-app-state` returned tree `5f2962906d08db0a285301b0bd457e3fa538f7a7`
- Dirty state before ready review artifact update: app repo clean; vault root had `.llm/days/2026-06-30.md` modified and `.llm/days/2026-07-01.md` untracked outside the app repo
- Branch policy: compliant source branch `change/dashboard-root-app-state` targeting integration branch `develop`

## Delegated Review Passes

| Pass | Reviewer | Result | Notes |
|---|---|---|---|
| Artifact truth | Ptolemy / Tesla / Copernicus / Mendel | findings | First pass found stale commit refs and manual status contradiction; second pass found stale design snapshot and lifecycle state; third pass found symlinked-parent R4-S2 gap; fourth pass found stale rerun-required lifecycle state. |
| Code diff | Euclid / Lorentz / Locke | findings | First pass found runtime floor and app-state symlink escape; second pass found note symlink aliases into `.dashboard/`; third pass found symlinked note parents and hard-linked notes. |
| Verification coverage | Raman / Linnaeus / Fermat / Hume | findings | First pass found missing restart/unchanged-file evidence; second pass found missing `index.sqlite` symlink coverage; third pass found missing symlinked-parent write evidence; fourth pass found missing hard-linked config coverage. |
| Security | Chandrasekhar / Zeno / Locke | findings | First pass found `.dashboard` symlink escape; second pass found hard-link containment and summary GET write concerns; third pass found symlinked-parent and hard-linked note escapes. |
| Docs / changelog / PRD | Main / Kuhn | findings fixed | README, changelog, PRD alignment, and public/private boundary pass; stale lifecycle record updated. |
| Integration readiness | Main / Kuhn / Hume | pass before fourth remediation | Merge-tree clean before fourth remediation; rerun required after the fourth remediation commit. |
| Ready rerun | Main | pass | Full main-thread review passed after commit `8019523`; no subagents were spawned in this pass because subagent use was not explicitly authorized by the current tool policy. |

## PR / Merge Readiness

- Source branch: `change/dashboard-root-app-state`
- Target branch: `develop`
- Conflict check: clean during ready rerun, tree `5f2962906d08db0a285301b0bd457e3fa538f7a7`
- Commit state: ready review artifact update recorded separately from implementation remediation commits
- PR status: not created; routine local integration did not require a remote PR
- Merge status: merged to `develop` at `6121358`

## Review Log

- 2026-06-30: Review created. Findings were safe and in scope, so remediation was applied in the same review pass and committed as `e31c537`. Rerun `/sdd-review` for a fresh ready verdict.
- 2026-06-30: Fresh review rerun found additional safe in-scope findings. Remediation was applied in the same review pass for note symlink aliases, app-state hard links, summary GET side effects, directory browse exclusion, and stale artifacts, then committed as `bfe80ea`. Rerun `/sdd-review` for a fresh ready verdict.
- 2026-07-01: Fresh review rerun found additional safe in-scope findings around symlinked note parent directories and hard-linked Markdown notes. Remediation was applied in the same review pass and committed as `62fec17`. Rerun `/sdd-review` for a fresh ready verdict.
- 2026-07-01: Fresh review rerun found stale lifecycle state and missing hard-linked Dashboard config regression coverage. Remediation was applied in the same review pass. Rerun `/sdd-review` for a fresh ready verdict after this remediation commit.
- 2026-07-01: Fresh review rerun passed after commit `8019523`; recorded ready local integration verdict. PR, merge, and closeout remain pending Taylor authorization.
- 2026-07-01: Taylor authorized close and merge. Merged `change/dashboard-root-app-state` into `develop` at `6121358`; moved the change folder to `docs/changes/closed/`.
