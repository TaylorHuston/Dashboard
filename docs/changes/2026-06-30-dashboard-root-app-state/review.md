# Review: Dashboard Root App State

## Verdict

changes-requested

Safe review fixes were applied during this review pass. Rerun `/sdd-review` for a fresh ready verdict before merge or closeout.

## Gate Scorecard

| Gate | Result | Notes |
|---|---|---|
| Change artifacts | findings fixed | Stale commit refs and manual confirmation checklist contradiction were corrected in `tasks.md`. |
| Epic truth | findings fixed | Verification evidence was strengthened for restart reuse, symlink rejection, unchanged app-state files, and Node runtime floor. |
| Requirements and Scenarios | findings fixed | `R3-S2` and the unchanged-file clause of `R4-S2` now have direct tests. |
| ID traceability | pass | `DASH-007` is unique across active Epic files. |
| Tests and verification | findings fixed | Added focused tests for restart reuse and unchanged app-state files. |
| Manual UI confirmation | pass | Not applicable; no new manual UI workflow. |
| Code review | findings fixed | Symlink escape and runtime floor findings addressed. |
| Visual / UX consistency | not applicable | No UI/layout changes. |
| Security review | findings fixed | `.dashboard` symlink escape remediated with app-state symlink rejection. |
| Documentation | pass | README and Epic notes document `.dashboard/` behavior and Obsidian non-compatibility. |
| Changelog | pass | `CHANGELOG.md` has a public-safe `Added` entry. |
| Branch and merge readiness | pass | Source `change/dashboard-root-app-state`, target `develop`; merge-tree clean before remediation. Recheck on rerun. |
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
- Earlier review-bundle checks before remediation: `pnpm test`, `pnpm typecheck`, `pnpm test:e2e`, `pnpm test:e2e:write`, and `pnpm build` passed.

## Review Bundle

- Source branch/ref: `change/dashboard-root-app-state`
- Target branch/ref: `develop`
- Merge base: `53c58c43efc341d06f86dd0270e1cac8994aff9c`
- Source-only commits before remediation: `023888a Add Dashboard root app state`
- Target-only commits: none
- Changed files before remediation: `CHANGELOG.md`, `README.md`, `apps/server/src/http.test.ts`, `apps/server/src/http.ts`, `docs/changes/2026-06-30-dashboard-root-app-state/*`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `packages/vault-core/src/index.test.ts`, `packages/vault-core/src/index.ts`
- Diff stat before remediation: 10 files changed, 835 insertions, 11 deletions
- Conflict check before remediation: `git merge-tree --write-tree develop change/dashboard-root-app-state` returned tree `295e2495442e6c2bc0a7fdc88df8a71e664bc91d`
- Dirty state before remediation: app repo clean; vault root had `.llm/days/2026-06-30.md` modified outside the app repo
- Branch policy: compliant source branch `change/dashboard-root-app-state` targeting integration branch `develop`

## Delegated Review Passes

| Pass | Reviewer | Result | Notes |
|---|---|---|---|
| Artifact truth | Ptolemy | findings | Found stale commit refs and manual confirmation checklist contradiction. |
| Code diff | Euclid | findings | Found undeclared `node:sqlite` runtime floor and symlink escape for app-state writes. |
| Verification coverage | Raman | findings | Found missing direct evidence for `R3-S2` and unchanged-file clause of `R4-S2`. |
| Security | Chandrasekhar | findings | Confirmed `.dashboard` symlink escape; noted non-blocking root-switch staging hardening. |
| Docs / changelog / PRD | Main | pass | README, changelog, Epic, and PRD alignment reviewed. |
| Integration readiness | Main | pass before remediation | Merge-tree clean; rerun required after remediation commit. |

## PR / Merge Readiness

- Source branch: `change/dashboard-root-app-state`
- Target branch: `develop`
- Conflict check: clean before remediation; rerun required after remediation commit
- Commit state: remediation committed as `e31c537`; rerun required for a clean verdict
- PR status: not created
- Merge status: not merged

## Review Log

- 2026-06-30: Review created. Findings were safe and in scope, so remediation was applied in the same review pass and committed as `e31c537`. Rerun `/sdd-review` for a fresh ready verdict.
