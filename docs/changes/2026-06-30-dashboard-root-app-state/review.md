# Review: Dashboard Root App State

## Verdict

changes-requested

Safe review fixes were applied during this second review pass. Rerun `/sdd-review` for a fresh ready verdict before merge or closeout.

## Gate Scorecard

| Gate | Result | Notes |
|---|---|---|
| Change artifacts | findings fixed | Stale design snapshot and prior rerun-required lifecycle state were corrected for this second pass. |
| Epic truth | findings fixed | Verification evidence was strengthened for startup initialization, summary side effects, hard-link rejection, symlink alias rejection, and browse exclusion. |
| Requirements and Scenarios | findings fixed | `R3-S1` and `R4-S2` now have stronger app-state containment tests; summary GET is side-effect-free. |
| ID traceability | pass | `DASH-007` is unique across active Epic files. |
| Tests and verification | findings fixed | Added focused tests for index symlink/hard-link rejection, note symlink aliases, browse exclusion, and summary side effects. |
| Manual UI confirmation | pass | Not applicable; no new manual UI workflow. |
| Code review | findings fixed | Note symlink alias escape, app-state hard-link escape, and summary GET side effects addressed. |
| Visual / UX consistency | not applicable | No UI/layout changes. |
| Security review | findings fixed | Symlink, hard-link, and safe-method app-state write concerns remediated. |
| Documentation | pass | README and Epic notes document `.dashboard/` behavior and Obsidian non-compatibility. |
| Changelog | pass | `CHANGELOG.md` has a public-safe `Added` entry. |
| Branch and merge readiness | pass | Source `change/dashboard-root-app-state`, target `develop`; merge-tree clean before second remediation. Recheck after commit. |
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
- Earlier review-bundle checks before remediation: `pnpm test`, `pnpm typecheck`, `pnpm test:e2e`, `pnpm test:e2e:write`, and `pnpm build` passed.

## Review Bundle

- Source branch/ref: `change/dashboard-root-app-state`
- Target branch/ref: `develop`
- Merge base: `53c58c43efc341d06f86dd0270e1cac8994aff9c`
- Source-only commits before second remediation: `023888a Add Dashboard root app state`, `e31c537 Address Dashboard app state review findings`, `aa4791a Record Dashboard app state review remediation`
- Target-only commits: none
- Changed files before second remediation: `CHANGELOG.md`, `README.md`, `apps/server/src/http.test.ts`, `apps/server/src/http.ts`, `docs/changes/2026-06-30-dashboard-root-app-state/*`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `package.json`, `packages/vault-core/src/index.test.ts`, `packages/vault-core/src/index.ts`
- Diff stat before second remediation: 12 files changed, 1077 insertions, 13 deletions
- Conflict check before second remediation: `git merge-tree --write-tree develop change/dashboard-root-app-state` returned tree `939b58f79000f8fb4a33a70d7bfb6ae9a0edcec4`
- Dirty state before second remediation: app repo clean; vault root had `.llm/days/2026-06-30.md` modified outside the app repo
- Branch policy: compliant source branch `change/dashboard-root-app-state` targeting integration branch `develop`

## Delegated Review Passes

| Pass | Reviewer | Result | Notes |
|---|---|---|---|
| Artifact truth | Ptolemy / Tesla | findings | First pass found stale commit refs and manual status contradiction; second pass found stale design snapshot and lifecycle state. |
| Code diff | Euclid / Lorentz | findings | First pass found runtime floor and app-state symlink escape; second pass found note symlink aliases into `.dashboard/`. |
| Verification coverage | Raman / Linnaeus | findings | First pass found missing restart/unchanged-file evidence; second pass found missing `index.sqlite` symlink coverage. |
| Security | Chandrasekhar / Zeno | findings | First pass found `.dashboard` symlink escape; second pass found hard-link containment and summary GET write concerns. |
| Docs / changelog / PRD | Main / Kuhn | findings fixed | README, changelog, PRD alignment, and public/private boundary pass; stale lifecycle record updated. |
| Integration readiness | Main / Kuhn | pass before second remediation | Merge-tree clean before second remediation; rerun required after the second remediation commit. |

## PR / Merge Readiness

- Source branch: `change/dashboard-root-app-state`
- Target branch: `develop`
- Conflict check: clean before second remediation; rerun required after second remediation commit
- Commit state: second remediation committed as `bfe80ea`; rerun required for a clean verdict
- PR status: not created
- Merge status: not merged

## Review Log

- 2026-06-30: Review created. Findings were safe and in scope, so remediation was applied in the same review pass and committed as `e31c537`. Rerun `/sdd-review` for a fresh ready verdict.
- 2026-06-30: Fresh review rerun found additional safe in-scope findings. Remediation was applied in the same review pass for note symlink aliases, app-state hard links, summary GET side effects, directory browse exclusion, and stale artifacts, then committed as `bfe80ea`. Rerun `/sdd-review` for a fresh ready verdict.
