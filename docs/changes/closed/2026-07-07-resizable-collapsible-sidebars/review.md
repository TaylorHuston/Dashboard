# Review: Resizable Collapsible Sidebars

## Verdict

ready after review remediation

The selected `DASH-E001/DASH-012` change is ready to integrate into `develop`. Review found two REQUIRED read-only-mode issues in Dashboard app-state routes; both were fixed, verified, and committed. The branch is stacked on the already reviewed Pi chat change, so integrating this branch also integrates `DASH-011`.

## Gate Scorecard

| Gate | Result | Notes |
|---|---|---|
| Change artifacts | pass | Proposal, design, tasks, and this review record agree with the implemented adjustable-sidebar scope and review remediation. |
| Epic truth | pass | `DASH-E001/DASH-012` has current Requirements, Scenarios, Implemented By, Verified By, and an explicit manual UI confirmation gap. |
| Requirements and Scenarios | pass | R1-R4 are implemented and scenario-mapped; read-only behavior for persisted layout config is now explicit in evidence. |
| Story reference traceability | pass | `DASH-012` is unique in the Epic; existing sidebar-adjacent Stories reconcile intentional sidebar collapse. |
| Tests and verification | pass | Focused unit/API/E2E checks, broad gates, read-only E2E, write-mode E2E, audit, and diff checks pass. |
| Manual UI confirmation | pass with pending status | Taylor manual confirmation remains pending for interaction feel, with a current walkthrough in `tasks.md`. |
| Code review | pass | The implementation is scoped to app config, layout routes, shell UI, tests, docs, and stacked Pi chat work. |
| Visual / UX consistency | pass | UI polish findings were already applied; E2E covers compact title scale, touch targets, and narrow viewport overflow. |
| Security review | pass after remediation | Read-only mode now blocks plugin/layout app-config writes, read-only GETs avoid creating `.dashboard/config.json`, and read-only root switches do not initialize app state, reconcile the SQLite index, or start watcher writes. |
| Documentation | pass | README, Epic, and change artifacts match current behavior. |
| Changelog | pass | User-visible layout behavior and the read-only app-config hardening are recorded under `Unreleased`. |
| Branch and merge readiness | pass | Source branch merges cleanly into `develop`; target has no source-missing commits. |
| PRD alignment | pass | The change remains inside the local-first core Markdown editing workbench direction. |

## Findings

### BLOCKING

- None.

### REQUIRED

- Resolved during review: read-only mode could still mutate Dashboard app configuration through `PUT /api/plugins/core.pi-chat/enabled` and `PUT /api/layout/sidebars`, and read-only plugin/layout GETs could create `.dashboard/config.json` when it was missing. This violated the project rule that write paths fail closed when `DASHBOARD_READONLY=true`. Fixed by rejecting those PUTs in read-only mode and adding non-creating config reads for read-only GET paths.
- Resolved during fresh review: read-only `PUT /api/vault/root` could initialize `.dashboard/`, create `config.json`, and reconcile `index.sqlite` under the selected root. Fixed by keeping read-only root switching non-creating, marking the index as needing reconciliation, and disabling file-watcher index writes when the server is read-only.

### SUGGESTION

- Keep the current manual UI confirmation gap until Taylor confirms the resize-handle feel, collapsed rail orientation, and default width bounds in a normal browser session.

## Verification Evidence

| Command / Scenario | Evidence Type | Requirement / Scenario | Result | What It Proves |
|---|---|---|---|---|
| `pnpm --filter @dashboard/vault-core test -- --runInBand` | focused automated test | DASH-012/R3 | pass, 55 tests | Layout config normalization and persistence helpers remain valid. |
| `pnpm --filter @dashboard/server test -- --runInBand` | focused automated test | DASH-011/R1, DASH-012/R3, read-only safety | pass, 44 tests | Plugin/layout writes persist only in write mode, read-only PUTs return 403, and read-only GETs do not create config. |
| `pnpm --filter @dashboard/server test -- --runInBand` | focused automated test | read-only root switching and watcher safety | pass, 44 tests | Read-only root switching does not create `.dashboard`, does not reconcile the index, keeps note reads working, and watcher index writes are write-mode only. |
| `env -u DASHBOARD_READONLY pnpm exec playwright test tests/e2e/dashboard-fixture.spec.ts --grep "Pi chat\|keeps sidebar controls"` | deterministic E2E | DASH-011/R2-R5, DASH-012/R4 | pass, 7 tests | Pi chat fixture behavior and narrow sidebar/title usability still pass without write-mode route setup. |
| `DASHBOARD_READONLY=false pnpm exec playwright test tests/e2e/dashboard-fixture.spec.ts --grep "resizes, collapses, expands"` | deterministic E2E | DASH-012/R1-R3 | pass, 1 test | Write-mode sidebar layout persistence, resize, collapse, expand, and reload behavior pass. |
| `pnpm test` | broad supporting gate | package tests | pass, 99 tests | Vault-core and server tests pass together after remediation. |
| `pnpm typecheck` | broad supporting gate | TypeScript contracts | pass | Workspace TypeScript checks pass. |
| `pnpm build` | broad supporting gate | production build | pass with existing Vite large-chunk warning | Production build completes. |
| `env -u DASHBOARD_READONLY pnpm test:e2e` | deterministic E2E | read-only browser suite | pass, 30 tests | Default read-only E2E suite passes and excludes write-mode persistence cases. |
| `pnpm test:e2e:write` | deterministic E2E | write-mode browser suite | pass, 7 tests | Write-mode sidebar persistence, note save, rename, draft recovery, and long-name checks pass. |
| `pnpm audit --prod` | security dependency check | production dependencies | pass | No known production vulnerabilities reported. |
| `git diff --check develop...HEAD`; `git diff --check` | repo hygiene | branch diff and worktree | pass | No whitespace errors in committed or working tree diff. |

## Review Bundle

- Source branch/ref: `change/resizable-collapsible-sidebars`
- Target branch/ref: `develop`
- Merge base: `2496327375b09bb119eb0f0bfc0a86f57a2b6493`
- Source-only implementation/review commits through the second remediation:
  - `532cd58 Fix read-only root switch writes`
  - `3446090 Address sdd-review findings`
  - `39d6d3a Record sidebar UI refinement ledger`
  - `5473e33 Refine adjustable sidebar UI`
  - `7a3b898 Clear adjustable sidebar ledger state`
  - `8e0be41 Record adjustable sidebar implementation`
  - `4d1950a Add adjustable sidebars`
  - `a0632fd Record Pi chat review readiness`
  - `a2619ab Add Pi chat core plugin`
  - `fea07f0 Remove stale epic backup`
- Target-only commits: none
- Changed files: 32 files in `develop...HEAD`, including stacked Pi chat plugin work and `DASH-012` sidebar work.
- Diff stat after second remediation: 32 files changed, 5997 insertions, 1182 deletions.
- Conflict check after second remediation: `git merge-tree --write-tree develop HEAD` returned tree `add0bb6859290d599b14956a39ce813a17664ac2`.
- Dirty state before artifact refresh: app repo clean.
- Branch policy: app-local policy uses `develop` as the non-production integration branch and permits local routine merges after SDD review.
- Note: a trailing artifact-only refresh commit may follow `532cd58`; it does not change implementation behavior or verification scope.

## Delegated Review Passes

| Pass | Reviewer | Result | Notes |
|---|---|---|---|
| Security | delegated fresh-context pass | finding fixed | Identified the read-only app-config mutation gap and later the read-only root-switch/write-watcher gap; both remediations were implemented and verified. |
| Verification coverage | delegated fresh-context pass | pass after artifact refresh | Confirmed R1-R4 coverage and found stale review bundle metadata; artifact refresh resolved it. |
| UI / visual identity | main plus prior `ui-ux-pro-max` findings | pass | Prior UI/UX findings are implemented and covered by focused E2E. |
| Artifact truth | main thread | pass | Tasks, Epic evidence, changelog, and this review record were reconciled. |
| Integration readiness | main thread | pass | Source/target, conflict check, dirty state, and branch policy are clear. |

## PR / Merge Readiness

- Source branch: `change/resizable-collapsible-sidebars`
- Target branch: `develop`
- Conflict check: clean
- Commit state: implementation remediation committed locally; artifact refresh committed separately if needed
- PR status: not created; not required for routine non-production integration by local policy
- Merge status: ready for policy-defined local merge-and-close when authorized

## Review Log

- 2026-07-08: Review created; REQUIRED read-only app-config finding fixed and verified during the review pass.
- 2026-07-08: Fresh review found REQUIRED read-only root-switch writes and stale bundle metadata; root-switch writes were fixed in `532cd58`, verification passed, and this review record was refreshed.
