# Review: UI Cleanup and Reconciliation

## Verdict

changes-requested

The committed visual implementation is directionally sound and its unit, type, build, Storybook, merge-tree, and bounded security checks pass. It is not ready to integrate because clean-checkout E2E is not reproducible, the current source worktree contains concurrent edits and sync-conflict copies, required presentation/traceability findings remain, and Taylor's final desktop/narrow visual confirmation is pending.

## Gate Scorecard

| Gate | Result | Notes |
|---|---|---|
| Change artifacts | Fail | Scope, marker, re-entry, ledger, and lifecycle wording contradict the reviewed implementation or current workflow. |
| Change status | Pass | `status: in_review` is valid; `ready_to_close` is not. |
| Epic truth | Fail | `DASH-E001` retains stale Storybook and Settings/plugin notes. |
| Requirements and Scenarios | Fail | Narrow touch targets, read-only Save presentation, and save-failure boundary treatment do not match accepted Scenario wording. |
| Story reference traceability | Pass | Existing Epic, Story, Requirement, and Scenario IDs were preserved. |
| Tests and verification | Fail | Clean checkout: unit/type/build/Storybook pass; read-only E2E is 30/32 and write E2E cannot start until ignored fixture state is pre-created. |
| Manual UI confirmation | Blocked | `pending user`; required desktop and 390px walkthrough remains. |
| Code review | Changes requested | Four presentation/evidence defects require correction. |
| Visual / UX consistency | Changes requested | Core direction is coherent; touch-target and save-state gaps remain. |
| Security review | Pass | No new auth, route, filesystem authority, Pi tool authority, or external font request; production dependency audit found no known vulnerabilities. |
| Documentation | Fail | Proposal/design/tasks, style guide, and two Epic notes need truth reconciliation. |
| Release communication | Pass | `CHANGELOG.md` contains appropriate user-facing entries. |
| Branch and merge readiness | Blocked | Merge-tree is clean, but the source worktree is dirty with concurrent tracked edits and many sync-conflict copies. |
| PRD alignment | Pass with gap | No new product-direction drift; the pre-existing PRD live-preview-default gap remains outside this visual-only Change. |

## Findings

### BLOCKING

- [ ] `playwright.global-setup.ts:9`, `playwright.config.ts:26`, `playwright.paths.ts:10`, `packages/vault-core/src/index.ts:843`, `tasks.md:98` - E2E depends on ignored warm state. A detached clean checkout ran `pnpm test:e2e` at 30/32 because the source fixture had no populated ignored index; the two searches passed only after manually reconciling it. `pnpm test:e2e:write` could not start because the server health probe runs before `globalSetup` creates `.playwright-vault/e2e-write-vault`; after manual precreation, the delegated rerun passed 7/7. The nominal read-only search also creates `.dashboard` state in the source fixture. Recommendation: prepare separate disposable read and write fixture roots before web-server startup, build the disposable index in a writable preflight, launch the read suite against that copy in read-only mode, rerun both full suites from clean state, and correct the ledger.
- [ ] Repository state - The reviewed source commit is immutable `f30e285`, but the active worktree has concurrent tracked changes to `README.md`, `apps/web/package.json`, and `tasks.md`, an untracked comparison story, and many untracked `*.sync-conflict-*` copies under source, tests, docs, and package files. Recommendation: preserve and reconcile ownership of that work before remediation, staging, or integration; then rerun status, validation, and the source-vs-target review delta.
- [ ] `design.md:263`, `tasks.md:58`, `tasks.md:130`, and affected Epic `Verification Gaps` - Desktop and 390px manual confirmation is required and remains `pending user`. Recommendation: after remediation, walk Taylor through the listed states and record `user confirmed` or an explicit accepted gap consistently before closeout.

### REQUIRED

- [ ] `proposal.md:62`, `design.md:112`, `design.md:159`, `design.md:241`, `tasks.md:90`, `packages/vault-core/src/index.ts:200`, and `packages/vault-core/src/index.ts:409` - The Change claims browser-only work with no vault-core/API/persistence effect, but it changes exported layout defaults and normalization limits returned through the existing layout API. Previously valid saved left widths from 220-259px now clamp to 260px, contradicting `tasks.md:116` that every saved width remains authoritative. Recommendation: describe the intentional layout-config/API normalization change, preserve the no-route/no-payload-shape/no-note-data boundary, qualify legacy width behavior, and add a focused legacy-width normalization assertion.
- [ ] `tasks.md:63` - `status: ready_to_close` is obsolete and invalid under the current lifecycle. Recommendation: retain `status: in_review`, record readiness in this review/ledger, and represent closure only by the authorized folder move.
- [ ] `proposal.md:26` and `tasks.md:102` - Scoped `sdd validate` reports `epics: 0` even though the Change declares four affected Epic directories, so the ledger overstates cross-artifact/Epic validation. Recommendation: reconcile the proposal heading/parser contract or validator, rerun until all four affected Epics are in scope, and record the actual Epic count.
- [ ] `design.md:248` and `design.md:274` - The final design still says to preserve custom file-tree markers, while accepted feedback and implementation intentionally use `FileText`, `Folder`, and `FolderOpen`. Recommendation: preserve the marker column, hierarchy, wrapping, row interaction, and accessible labels while naming the accepted Lucide states; reserve bespoke markers only for future domain semantics.
- [ ] `tasks.md:8`, `tasks.md:11`, `tasks.md:12`, `tasks.md:77`, and `tasks.md:141` - Resume and ledger truth is stale: it stops at sidebar-width work, expects implementation dirt, says no blockers, and records later slices as working tree after `bd58dc3` rather than the final `f30e285`. Recommendation: after concurrent dirt is reconciled, update the exact reviewed commit, current blockers, review verdict, and next action.
- [ ] `apps/web/src/styles.css:1521` - The narrow `button, input { min-height: 44px; }` rule loses to higher-specificity component rules: mode controls remain 28px, Save 32px, directory rows 42px, and the title textarea 36px. This does not satisfy `DASH-E001/DASH-012 R4-S4`. Recommendation: enforce the 44px narrow hit-area contract with equal-or-higher-specificity selectors or a shared utility and extend 390px coverage beyond the sidebar/tree controls.
- [ ] `apps/web/src/App.tsx:1668` and `DASH-E001 epic.md:522` - In read-only mode the primary Save action still appears enabled until clicked, while R3-S1 now requires a visible unavailable-action state. Recommendation: either provide a persistent unavailable treatment without changing write safety, or reconcile the Scenario to the preserved click-to-explain behavior.
- [ ] `apps/web/src/styles.css:777` and `DASH-E001 epic.md:529` - Save failure is represented only by error-colored text even though R3-S2 requires text plus error-boundary treatment; emitted `data-save-state="error"` is unused. Recommendation: add semantic danger boundary/surface treatment and a computed-style or screenshot assertion to `DirtySaveFailure`.
- [ ] `apps/web/.storybook/preview.tsx:3` - Storybook imports the CSS but not the locally bundled Geist font packages loaded by production `main.tsx`, so typography stories run with fallback fonts. Recommendation: import both Fontsource packages in Storybook preview and assert interface/technical computed font families.
- [ ] `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md:333` and `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md:1113` - Canonical Epic notes still say no component harness exists and plugin settings are deferred, despite current Storybook coverage and Pi enablement in Settings. Recommendation: distinguish Storybook component evidence from Playwright browser evidence and defer only additional plugin settings while pointing current Pi enablement ownership to `DASH-E004/DASH-011`.
- [ ] `docs/style-guide.md:41` and `apps/web/src/styles.css:15` - The documented success/warning/danger token values do not match the implemented semantic palette. Recommendation: make the app-owned style guide reflect the production token names and values, or change production to the accepted values and recheck contrast.

### SUGGESTION

- [ ] `apps/web/src/styles.css:1101` - Pi Abort and Send have base, focus, and disabled states but no hover/pressed treatment. Recommendation: add `:hover:not(:disabled)` and a restrained pressed state consistent with the shared interaction hierarchy.
- [ ] Private Dashboard PRD and `DASH-E001/DASH-004` - The PRD still describes live-preview as the default while canonical Story/code keep Raw as the default. This predates and is explicitly outside the visual-only Change. Recommendation: record it as a separate product-direction reconciliation rather than changing editor behavior here.

## Verification Evidence

| Command / Scenario | Evidence Type | Requirement / Scenario | Result | What It Proves |
|---|---|---|---|---|
| `git merge-tree --write-tree develop f30e285` | integration check | Branch readiness | Passed; tree `8779647` | The immutable source and target merge without textual conflicts. |
| `git diff --check develop...f30e285` | source hygiene | Change-wide | Passed | No whitespace errors in the committed diff. |
| `pnpm test` | focused unit/API | `DASH-012 R3`; supporting behavior | Passed; 99 tests | Vault-core and server contracts compile and pass, including new sidebar defaults/clamps. |
| `pnpm typecheck` | broad supporting gate | Change-wide | Passed | Workspace TypeScript contracts are valid. |
| `pnpm build` | broad supporting gate | Change-wide | Passed with existing 500 kB advisory | Production bundles compile and local font assets are emitted. |
| `pnpm test:storybook` | component interaction/a11y | UI-bearing Stories | Passed; 16 tests | Production-component fixtures render and pass the configured accessibility gate, excluding actual Geist font parity. |
| Scoped `sdd validate` | structural gate | Change and declared Epic scope | Passed 0/0, but `epics: 0` | The active Change shape parses; it does not prove the four affected Epics were validated. |
| `pnpm test:e2e` from detached clean checkout | deterministic E2E | `DASH-009 R1/R3`; regression suite | Failed; 30/32 | Two search journeys require a pre-populated ignored index. |
| `pnpm test:e2e:write` from detached clean checkout | deterministic E2E | `DASH-005`, `DASH-006`, `DASH-012` | Failed before test start | The write fixture does not exist when Playwright probes the server; manual precreation allows 7/7 to pass. |
| Production dependency audit | security/dependency gate | New Fontsource/Lucide deps | Passed | No known production dependency vulnerabilities were reported. |
| Static security diff pass | bounded specialist review | Auth, routes, filesystem, Pi authority | Passed | No new privileged or external-service surface was introduced. |

## Review Bundle

- Source branch/ref: `change/ui-cleanup-and-reconciliation`
- Reviewed source commit: `f30e2856e70719765f2a2e06e45b76cfc73b225e`
- Target branch/ref: `develop` at `40c64a292541174d206c5b7fd5d4197d991a9b5b`
- Merge base: `40c64a292541174d206c5b7fd5d4197d991a9b5b`
- Source-only commits: `ad27e56`, `bd58dc3`, `f30e285`
- Target-only commits: none
- Changed files: 20; web app, Storybook fixtures, E2E, layout defaults/tests, four Epics, Change artifacts, style guide, lockfile, changelog
- Diff stat: 1,758 insertions, 497 deletions
- Conflict check: clean; merge tree `8779647337c29959f70c61f580714c3a0ed492db`
- Dirty state: blocked by concurrent tracked edits, comparison work, and sync-conflict copies outside the reviewed commit
- Branch policy: source is a policy-compliant `change/` branch from `develop`; merge/close still require explicit authorization

## Discovery Wave

| Pass | Reviewer | Result | Notes |
|---|---|---|---|
| Artifact truth | delegated fresh-context reviewer | findings | Lifecycle, scope, marker, ledger, Epic, and manual-confirmation drift. |
| Code diff | main + delegated fresh-context reviewer | findings | Touch targets, Save states, Storybook fonts. |
| Verification coverage | main + delegated clean-checkout reviewer | findings | Warm-state E2E dependency reproduced and isolated. |
| Security | delegated bounded diff reviewer | pass | No new authority surface; pinned local client assets; audit clean. |
| UI / visual identity | main + delegated guideline reviewer | findings | Direction coherent; bounded interaction gaps remain. |
| Docs / release communication / PRD | delegated artifact reviewer | findings | Changelog passes; supporting truth and pre-existing PRD gap remain. |
| Integration readiness | main + delegated reviewer | blocked | Merge-tree clean; dirty source state prevents safe remediation/integration. |

## Consolidated Remediation

- Root causes addressed: none during review; source worktree ownership is unresolved.
- Safe-fix batch: intentionally not applied because tracked concurrent work and sync-conflict copies make staging and rereview unsafe.
- Deferred or unsafe findings: all open findings above.
- Affected verification union after remediation: unit/API, typecheck, build, Storybook font/a11y checks, full clean read-only E2E, full clean write E2E, scoped SDD validation, manual desktop/intermediate/390px walkthrough, merge-tree.
- Regression-focused rereview: required against the exact remediation commit.
- New regressions introduced by remediation: not applicable; no remediation performed.

## PR / Merge Readiness

- Source branch: `change/ui-cleanup-and-reconciliation`
- Reviewed source commit: `f30e2856e70719765f2a2e06e45b76cfc73b225e`
- Target branch: `develop`
- Conflict check: clean at reviewed refs
- Commit state: reviewed commit clean; active worktree dirty with unrelated/concurrent state
- PR status: no PR inspected or created
- Merge status: not ready and not authorized

## Required Manual Walkthrough After Remediation

- 1440px: 320px default panes; 260-480 resize limits; 800px editor including gutter; stable 20px ghost toggles; Folder/FolderOpen/FileText states; selected versus focused rows; borderless hierarchy.
- Intermediate and 390px: right-pane hiding, stacked file pane, all interactive hit areas, fluid editor, no horizontal overflow.
- State surfaces: Settings/directory dialog, no selection, raw/rendered, dirty/saving/saved/read-only/failure, title validation/collision/long names, Properties normal/empty/invalid YAML, search states, Pi disabled/unavailable/streaming/Abort, reduced motion.
- Interaction feel: real pointer resize, toggle focus continuity, collapse/expand motion, and reduced-motion immediacy.

## Review Log

- 2026-07-15: Independent review created against immutable source `f30e285`; verdict `changes-requested`.
- 2026-07-15: `/sdd-apply` remediated the recorded implementation, fixture-harness, and artifact findings in `af37b0d`. A clean detached worktree passed 101 unit/API tests, 16 committed Storybook tests, 34 read-only E2E tests, 7 write E2E tests, typecheck, production and static Storybook builds, diff hygiene, and scoped validation with all four affected Epics. Verdict remains `changes-requested` until independent rereview; Taylor's desktop and 390px confirmation also remains pending.
