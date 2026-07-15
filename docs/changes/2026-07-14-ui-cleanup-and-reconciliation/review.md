# Review: UI Cleanup and Reconciliation

## Supersession Notice

This is a historical review of commit `4832e7e`. The accepted 2026-07-15 mobile-drawer replan and subsequent implementation are outside this review's scope, so its verdict is not current integration evidence. Run a fresh `/sdd-review` before merge or closeout.

## Verdict

changes-requested

The implementation, automated evidence, security boundary, artifacts, documentation, release communication, and clean-checkout reproducibility pass independent rereview after the safe remediation in `4832e7e`. The Change is not ready to close because Taylor's required desktop and 390px visual confirmation remains `pending user`.

## Gate Scorecard

| Gate | Result | Notes |
|---|---|---|
| Change artifacts | Pass | Proposal, design, tasks, and review agree on visual-only scope and current lifecycle. |
| Change status | Pass | `status: in_review`; closure is not represented early. |
| Epic truth | Pass | All four affected Epics retain existing Story/Scenario IDs and current implementation/evidence maps. |
| Requirements and Scenarios | Pass | Visual, responsive, state, and safety behavior match the accepted observable contracts. |
| Story reference traceability | Pass | Existing Epic, Story, Requirement, and Scenario references remain intact. |
| Tests and verification | Pass | Exact-commit clean worktree passed unit/API, type, Storybook, read/write E2E, production/static builds, audit, SDD validation, and diff hygiene. |
| Manual UI confirmation | Blocked | `pending user`; desktop and 390px visual walkthrough remains required. |
| Code review | Pass | Regression rereview found no blocking or required code issue. |
| Visual / UX consistency | Pass with acceptance pending | Automated and rendered evidence preserves the three-pane/intermediate/narrow contract; Taylor has not yet accepted the final feel. |
| Security review | Pass | Fixture preparation now fails closed for symlink and path-overlap hazards; no new production authority surface or known production dependency vulnerability. |
| Documentation | Pass | Testing guidance, Change artifacts, Epics, and the historical rename design reflect current behavior. |
| Release communication | Pass | `CHANGELOG.md` remains appropriately user-facing. |
| Branch and merge readiness | Blocked | Merge-tree is clean, but manual acceptance and explicit merge authorization are still absent. |
| PRD alignment | Pass with pre-existing gap | No new direction drift; Raw versus live-preview default remains separate product-direction work. |

## Findings

### BLOCKING

- [ ] Taylor's manual UI confirmation remains `pending user`. At desktop, confirm ready/read-only/no-selection/search/Settings/directory/property/save/title/sidebar/Pi states. At 390px, confirm the visible file-browser/editor states, dialogs, 44px touch targets, no horizontal overflow, and the intentionally hidden property/Pi sidebar.

### REQUIRED

None after safe remediation and regression rereview.

### SUGGESTION

- [ ] Private Dashboard PRD and `DASH-E001/DASH-004` still differ on whether Raw or live preview is the default. This predates and remains outside the visual-only Change; reconcile it as separate product-direction work.
- [ ] As defense in depth, fixture preparation could validate target containment before `fs.cp` as well as afterward. Current production targets are fixed beneath the disposable workspace, so this is not user-reachable or integration-blocking.

## Verification Evidence

| Command / Scenario | Evidence Type | Result | What It Proves |
|---|---|---|---|
| `pnpm test` at `4832e7e` | unit/API | Passed; 105 tests (56 vault-core, 49 server) | Existing behavior plus four fixture-safety regressions pass. |
| `pnpm typecheck` | workspace contracts | Passed | Vault-core, server, and web TypeScript contracts remain valid. |
| `pnpm test:storybook` | production-component interaction/a11y | Passed; 16 tests | Committed UI states render and pass the configured accessibility gate without retained comparison work. |
| `pnpm test:e2e` | deterministic read-only browser gate | Passed; 34 tests | Navigation, responsive composition, editing presentation, local fonts, focus, search, and read-only behavior pass from disposable fixtures. |
| `pnpm test:e2e:write` | deterministic write browser gate | Passed; 7 tests | Save, rename, draft, long-name, and persisted-layout paths remain confined to disposable fixtures. |
| `pnpm build`; `pnpm build-storybook` | production/static builds | Passed | Bundled application, local fonts, and Storybook compile; only the existing non-blocking 500 kB chunk advisory remains. |
| Scoped `sdd validate` | structural gate | Passed; 4 Epics, 0 errors, 12 expected legacy-ID warnings | The Change and every affected Epic are in validator scope. |
| `pnpm audit --prod --audit-level=high` | dependency security | Passed; no known vulnerabilities | Production dependency audit is clean. |
| Fixture safety regression pass | bounded security/data-safety review | Passed; 4 focused tests | Symlinked sources/workspaces and source/workspace overlap fail before cleanup; prepared targets are real and confined; source fixtures remain unchanged. |
| `git diff --check develop...4832e7e` | source hygiene | Passed | Reviewed implementation diff has no whitespace errors. |
| `git merge-tree --write-tree develop 4832e7e` | integration check | Passed; tree `3e12fca` | Reviewed implementation merges cleanly with `develop`. |

## Review Bundle

- Source branch/ref: `change/ui-cleanup-and-reconciliation`
- Initial reviewed source commit: `581d480408956cea0535d6b49f1acb41505b8a03`
- Reviewed remediation commit: `4832e7e206d821259546c17ba2503ee8c8f47159`
- Target branch/ref: `develop` at `40c64a292541174d206c5b7fd5d4197d991a9b5b`
- Merge base: `40c64a292541174d206c5b7fd5d4197d991a9b5b`
- Source-only commits through reviewed remediation: `ad27e56`, `bd58dc3`, `f30e285`, `af37b0d`, `211194f`, `581d480`, `4832e7e`
- Target-only commits: none
- Changed files through reviewed remediation: 30; 2,516 insertions, 557 deletions
- Conflict check: clean; merge tree `3e12fca6a7fb78c4ab21c57703bdfff80a439f80`
- Dirty state: retained comparison-catalog work in `README.md`, `apps/web/package.json`, `apps/web/src/comparison/`, and two `tasks.md` ledger rows; excluded from the reviewed commit and all exact-commit evidence
- Branch policy: policy-compliant `change/` branch from `develop`; no PR, merge, push, close, or branch deletion performed

## Discovery And Regression Rereview

| Pass | Result | Notes |
|---|---|---|
| Artifact truth | Pass after safe fix | Epic dates/indexes and historical rename implementation state are current; one stale E002 historical date sentence was corrected during regression rereview. |
| Code diff | Pass | No blocking or required implementation issue remains. |
| Verification coverage | Pass | Exact commit is reproducible from a detached clean worktree. |
| Security/data safety | Pass | Original destructive fixture-cleanup and source-mutation cases are covered and prevented. |
| UI / visual identity | Pass with manual gate | Pi interactions are desktop-only; 390px evidence correctly expects the right/property/Pi sidebar to be hidden. |
| Docs / release / PRD | Pass with separate suggestion | Public docs and changelog are current; the pre-existing editor-default direction gap remains out of scope. |
| Integration readiness | Blocked | Textual merge is clean; manual acceptance and integration authorization remain absent. |

## Consolidated Remediation

- Root causes addressed: fixture cleanup compared a narrow target but deleted a broader workspace; symlinked sources could be copied as links and indexed in place; UI evidence asserted hidden Pi controls at 390px; Epic indexes and a closed design retained stale truth.
- Safe-fix batch: `4832e7e` adds fail-closed path checks and regression tests, corrects desktop/narrow evidence, refreshes affected Epic truth, and reconciles historical rename evidence.
- Regression-focused rereview: code/security, UI/evidence, and artifact passes found no remaining blocking or required implementation issue after the final truth corrections.
- Deferred or unsafe findings: Taylor's manual visual confirmation; separate PRD editor-default reconciliation; optional pre-copy target-containment defense in depth.
- New regressions introduced by remediation: none found.

## PR / Merge Readiness

- Source branch: `change/ui-cleanup-and-reconciliation`
- Reviewed implementation commit: `4832e7e206d821259546c17ba2503ee8c8f47159`
- Target branch: `develop`
- Conflict check: clean at reviewed refs
- Commit state: reviewed implementation commit clean; active worktree retains unrelated comparison work
- PR status: no PR inspected or created
- Merge status: not ready and not authorized while manual acceptance is pending

## Required Manual Walkthrough

- 1440px: 320px default panes; 260-480px resize limits; 800px editor including gutter; stable 20px ghost toggles; Folder/FolderOpen/FileText states; selected versus focused rows; borderless hierarchy.
- Desktop states: Settings/directory dialog, no selection, raw/rendered, dirty/saving/saved/read-only/failure, title validation/collision/long names, Properties normal/empty/invalid YAML, search states, Pi disabled/unavailable/streaming/Abort, reduced motion.
- Intermediate and 390px: right/property/Pi sidebar hiding, stacked file pane, visible interactive hit areas, fluid editor, dialogs, and no horizontal overflow.
- Interaction feel: real pointer resize, toggle focus continuity, collapse/expand motion, and reduced-motion immediacy.

## Review Log

- 2026-07-15: Independent review created against immutable source `f30e285`; verdict `changes-requested`.
- 2026-07-15: `/sdd-apply` remediated the original implementation, artifact, and clean-checkout findings in `af37b0d`; evidence handoff completed through `581d480`.
- 2026-07-15: Independent rereview found a blocking fixture path-topology/symlink safety flaw plus bounded UI-evidence and artifact-truth mismatches.
- 2026-07-15: Safe remediation `4832e7e` passed the complete exact-commit matrix and regression rereview. Verdict remains `changes-requested` only because Taylor's manual desktop/390px confirmation is pending.
