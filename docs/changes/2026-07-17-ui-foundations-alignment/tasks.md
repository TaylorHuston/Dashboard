---
status: in_progress
---
# Tasks: UI Foundations Alignment

## Resume Here

- Last completed action: promoted the Change, reconciled the closed browser-history baseline at `861cb02` and integrated Storybook repair at `c4cb41b`, and reran the clean Storybook, static-build, typecheck, and scoped SDD baselines.
- Next action: continue `DASH-E001/DASH-012 R5-S1` with the app-owned IconButton contract and safe Settings, dialog-close, and Pi-send consumers while preserving specialized pane/scrim controls.
- Active branch/ref: `change/ui-foundations-alignment` from planning commit `8fb3be2`; Change transitioned to `in_progress`.
- Expected dirty files: `docs/changes/2026-07-17-ui-foundations-alignment/tasks.md`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, and the bounded web control/story files for the active slice.
- Known blockers: none. The former promotion blockers are resolved.

## Task Checklist

### 1. Planning Quality

- [x] 1.1 Bound the Change to deliberate app-owned alignment, Storybook health, and comparison participation without product-flow or backend expansion.
- [x] 1.2 Keep existing Dashboard Stories and add only the cross-cutting `DASH-012 R5` Requirement instead of a styling/component Story.
- [x] 1.3 Define observable control, identity, dark-theme, responsive, touch, reduced-motion, populated, empty, error, recovery, and unavailable Scenarios.
- [x] 1.4 Record dark-only behavior, no runtime dependency, no cross-repo edits, no blind homogenization, and Foundation promotion as explicit scope decisions.
- [x] 1.5 Define how every planned `Verified By` section becomes a scenario-mapped evidence index.
- [x] 1.6 Record why `/sdd-design --plan` is not currently required: accepted Dashboard guidance, current implementation, stable Storybook references, and the confirmed outcome resolve material experience direction.
- [x] 1.7 Set `status: planned` after proposal, design, tasks, Epic actions, component strategy, and verification strategy became coherent.

### 2. Promotion And Baseline Gate

- [x] 2.1 Re-read the integrated target branch, affected Epics, current Storybook stories, and comparison adapter after promotion.
- [x] 2.2 Confirm the browser-history/editor Change is closed at `861cb02` and no longer owns overlapping in-progress UI or Storybook work.
- [x] 2.3 Confirm the `App.stories.tsx` parser repair is integrated at `c4cb41b`; rerun `pnpm test:storybook`, `pnpm build-storybook`, and typecheck baselines.
- [x] 2.4 Promote this private Change with the deterministic CLI and reconcile repository-specific paths and branch state.
- [ ] 2.5 Run the fresh matched comparison as an implementation verification gate; route to `/sdd-design --plan` if it reveals a material identity or responsive-direction conflict.

### 3. Epic Artifacts

- [x] 3.1 Add `DASH-E001/DASH-012 R5` and Scenarios `R5-S1` through `R5-S4` after promotion.
- [ ] 3.2 Reconcile affected `DASH-E001` Story wording and evidence maps without changing directory, editor, write, Settings, title, history, or pane behavior.
- [ ] 3.3 Reconcile `DASH-E002/DASH-003`, `DASH-E003/DASH-009`, and `DASH-E004/DASH-011` state wording and evidence maps.
- [x] 3.4 Preserve all legacy Story IDs and existing Requirement/Scenario IDs; add no component-, styling-, Storybook-, or comparison-shaped Story.
- [ ] 3.5 Update affected Epic Current Scope, Cross-Story Concerns, Implemented By, scenario-mapped Verified By, Verification Gaps, modified dates, and manual confirmation truth only as evidence becomes real.
- [ ] 3.6 Check closed UI cleanup and active/recent Change wording for contradictions without rewriting historical implementation records unnecessarily.

### 4. Architecture Decisions

- [x] 4.1 Compare staged app-owned adoption, wholesale replacement, and a shared runtime package.
- [x] 4.2 Record staged app-owned adoption as the selected approach.
- [x] 4.3 Record ADR status as not applicable because the existing copy-owned Foundation ADR already covers the ownership model and this Change creates no new cross-repository architecture.

### 5. Implementation

- [x] 5.1 Characterize `DASH-012 R5-S1` current semantic tokens and repeated control states before changing abstractions.
- [ ] 5.2 Implement the bounded app-owned token and foundational-control layer, copying or adapting only useful Foundation references and retaining Dashboard palette values.
- [ ] 5.3 Reconcile directory/Settings dialogs, title actions, mode controls, autosave/recovery actions, focus, disabled/pending/invalid states, touch targets, and reduced motion without changing their workflows.
- [ ] 5.4 Preserve and reconcile the app-owned file tree, search, Source/Rendered editor, pane persistence, intermediate overlays, and mobile Files/Context drawer under `DASH-E001`.
- [ ] 5.5 Reconcile Properties populated/empty/invalid states under `DASH-E002/DASH-003`.
- [ ] 5.6 Reconcile search loading/results/no-results/error states under `DASH-E003/DASH-009`.
- [ ] 5.7 Reconcile Pi disabled/unavailable/ready/streaming/abort/failure and responsive Context states under `DASH-E004/DASH-011`.
- [ ] 5.8 Keep explicit dark-only behavior and remove accidental theme assumptions without adding a light theme or selector.
- [ ] 5.9 Update Storybook with useful app-owned foundational and integrated states while retaining the existing application/editor stories and five comparison IDs.
- [ ] 5.10 Record the resizable/responsive pane implementation as consumer evidence for a future Foundation candidate; make no UI Foundations edit.
- [ ] 5.11 Update Story-level Implemented By maps with the actual app-owned paths after implementation stabilizes.

### 6. Verification

- [ ] 6.1 Add focused tests for semantic control APIs, disabled/pending/invalid state, focus, pressed/selected state, dialog/drawer lifecycle, recovery delegation, dark-theme contract, touch targets, and reduced motion where practical.
- [ ] 6.2 Run `pnpm test:storybook` and require all app-owned interaction and WCAG-tagged accessibility checks to pass from a healthy Storybook index.
- [ ] 6.3 Run `pnpm build-storybook` and verify the static catalog loads the foundational, application, editor, and comparison groups without unhandled MSW requests.
- [ ] 6.4 Run fixture-backed `pnpm test:e2e` and only the relevant disposable-fixture `pnpm test:e2e:write` slices for preserved workbench, recovery, and responsive behavior.
- [ ] 6.5 Run `pnpm test`, `pnpm typecheck`, and `pnpm build` as broad supporting gates.
- [ ] 6.6 Start Dashboard comparison Storybook on `6006`, Coordinator on `6007`, and the existing UI Foundations hub on `6008`; run the hub's current comparison capture without modifying hub source.
- [ ] 6.7 Inspect fresh desktop, mobile, file-browser, empty, and error captures and record deliberate similarities, app-specific differences, and any actual regressions.
- [ ] 6.8 Verify desktop `1440x900`, comparison `1000x800`/`1000x700`, intermediate `900px`, and mobile `390x844` states for overlap, wrapping, focus, effective target size, editor primacy, and page overflow.
- [ ] 6.9 Update Story-level Verified By maps with concrete scenario-mapped test/story/browser evidence and leave real gaps explicit.
- [ ] 6.10 Run scoped `sdd validate` after Epic and Change reconciliation and resolve deterministic errors before review.

### 7. Documentation, Review, And Closeout

- [ ] 7.1 Update Dashboard's style guide only where actual adopted tokens, component ownership, dark-only boundary, or candidate classification changed.
- [ ] 7.2 Update testing guidance for app-owned Storybook health and comparison evidence if current commands or obligations change.
- [ ] 7.3 Add only the user-facing alignment outcome to `CHANGELOG.md`; exclude internal refactors, tests, and SDD bookkeeping.
- [ ] 7.4 Run `/sdd-review` against the implementation branch and resolve the complete safe finding set.
- [ ] 7.5 Complete the manual walkthrough and record status as `user confirmed` or an explicitly accepted gap before closeout.
- [ ] 7.6 Confirm no artifact claims UI Foundations runtime ownership, light-mode support, Foundation standardization, or changed product behavior.
- [ ] 7.7 Keep `status: in_review` during review and closeout gates; obtain user authorization before merge, push, or `sdd change close`.
- [ ] 7.8 Close only through the deterministic folder move after Epic truth, evidence, docs, review, manual confirmation, release communication, and branch state agree.

## Implementation Ledger

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-07-17 | Discovery and Epic truth for `DASH-E001/DASH-012 R5` | orchestrator plus bounded planning/code/visual discovery; `building-components`, `tdd`, `before-and-after` | promoted Change, all four Epics, Dashboard/Foundation control and Storybook surfaces | Promotion blockers resolved; no design stop; R5/R5-S1-R5-S4 added; first vertical tracer bounded to Button plus real recovery/title consumers. | `7d0848b` |
| 2026-07-17 | `DASH-E001/DASH-012 R5-S1` Button tracer | delegated implementation with `building-components` and `tdd`; orchestrator diff review | `components/Button`, `Controls.stories.tsx`, title Rename/Cancel, editor Retry/Reload | RED proved the missing app-owned module; GREEN added a native semantic Button and migrated four consumers without moving state authority. | `6de7b9c` |
| 2026-07-17 | `DASH-E001/DASH-012 R5-S1` IconButton tracer | delegated implementation with `building-components` and `tdd`; orchestrator diff review | `components/IconButton`, `Controls.stories.tsx`, Settings gears, dialog close actions, Pi Send | RED proved the missing module; GREEN added mandatory labels, default non-submit behavior, focus-return refs, and exact toolbar/touch geometry while specialized pane controls stayed app-owned. | commit pending |
| 2026-07-17 | `DASH-012 R5-S2/R5-S4`, `DASH-009`, and `DASH-011` Storybook state evidence | delegated Storybook-only implementation with `building-components`, `tdd`, and existing fixture seams | `App.stories.tsx`, `storyFixtures.ts` | Added deterministic search-loading, Pi-ready/failure, and both 900px intermediate overlay states without changing production behavior or the five comparison IDs. | commit pending |

## Verification Ledger

| Date | Check | Evidence Type | What It Proves | Result |
|---|---|---|---|---|
| 2026-07-17 | `sdd validate dashboard --change 2026-07-17-ui-foundations-alignment --workspace /Users/taylor/src/my-life/my-vault --json` | deterministic artifact validation | Private proposal, design, planned Epic paths, status, and task structure are coherent before promotion. | passed; 1 planned Change, 0 errors, 0 warnings |
| 2026-07-17 | `pnpm test:storybook` | focused automated baseline | Integrated application/editor/comparison stories remain indexed and their interaction/accessibility assertions pass before alignment work. | passed; 3 files, 35 tests |
| 2026-07-17 | `pnpm build-storybook` | broad supporting gate | The promoted Change begins from a statically compilable app-owned Storybook catalog. | passed; Storybook 10.5.0 static build |
| 2026-07-17 | `pnpm typecheck` | broad supporting gate | Current workspace types are green before component API changes. | passed; vault-core, web, and server |
| 2026-07-17 | `sdd validate dashboard --change 2026-07-17-ui-foundations-alignment --repo spaces/code/dashboard-spike --workspace /Users/taylor/src/my-life/my-vault --json` | deterministic artifact validation | Promoted Change structure and four existing Epic targets are valid. | passed; 0 errors, 12 intentional legacy-ID warnings |
| 2026-07-17 | focused `Controls.stories.tsx` RED then GREEN | focused automated test | `R5-S1` default non-submit, pending busy/disabled/no-activation, and primary/secondary hierarchy contract. | RED failed on missing Button module; GREEN passed 1 story/test |
| 2026-07-17 | focused `App.stories.tsx` and `MarkdownEditor.stories.tsx` | focused production-component regression | Migrated Rename/Cancel and Retry/Reload retain production state behavior and accessibility. | passed; 2 files, 30 tests |
| 2026-07-17 | `pnpm --filter @dashboard/web typecheck`; `git diff --check` | broad supporting gates | New control API and consumers compile cleanly with no whitespace defects. | passed |
| 2026-07-17 | focused `Controls.stories.tsx` IconButton RED then GREEN | focused automated test | `R5-S1` accessible label/title, default non-submit, disabled, and exact 32px/44px icon-action geometry. | RED failed on missing IconButton module; GREEN passed with both control stories |
| 2026-07-17 | `pnpm test:storybook`; web typecheck | focused production-component regression plus broad supporting gate | Settings, dialogs, Pi, editor, comparison stories, and axe checks remain green after icon-action migration. | passed; 4 files, 38 tests at slice completion |
| 2026-07-17 | focused `App.stories.tsx`; full Storybook; web typecheck | focused production-component and accessibility evidence | Search loading, Pi ready/failure recovery, and intermediate Files/Context overlay ownership and overflow behavior. | passed; focused 24 tests, full 42 tests |

## Manual Feedback

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|

## Planning Updates

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|---|

## Design Updates

| Date | Feedback / Discovery | Classification | Reference / Target | Preserve / Change / Non-Goals | Artifact Updates | Next Apply Starting Point |
|---|---|---|---|---|---|---|

## Manual UI Confirmation

- Status: pending user
- App URL / route: Dashboard workbench at `http://127.0.0.1:5175/`; Dashboard Storybook at `http://127.0.0.1:6006/`; comparison hub at `http://127.0.0.1:6008/`.
- Required setup or test data: safe MSW Storybook fixtures and disposable Playwright vaults only; Dashboard and Coordinator comparison Storybooks available on their configured ports.
- Steps for the user: inspect foundational controls; desktop/intermediate/mobile workbench composition; file browser and search; Source/Rendered controls; save/recovery states; Properties; Pi states; and matched desktop/mobile/file-browser/empty/error captures.
- Expected result: Dashboard feels like the same dense, file-native PKM workbench, with clearer and more consistent controls, states, focus, accessibility, and responsive behavior; comparison similarities are deliberate and product-specific differences remain visible.
- Feedback that would change artifacts: the app feels homogenized, editor or file-browser primacy weakens, action/state hierarchy is unclear, responsive navigation regresses, the retained palette no longer fits Dashboard, or light mode becomes required now.

## Blockers / Open Questions

- Former blocker resolved: browser-history/editor work closed at `861cb02`.
- Former blocker resolved: Storybook repair integrated at `c4cb41b` and clean baselines rerun.
- No unresolved product, architecture, component-ownership, or visual-direction question blocks this plan.

## Closeout

- Change status: planned and promoted; ready to transition on a policy-compliant implementation branch.
- Epic files updated: no; planned updates target all four active Dashboard Epics.
- Story labels/references and Requirement/Scenario IDs current: yes for the plan; legacy IDs are preserved and only `DASH-012 R5/R5-S1-R5-S4` are proposed.
- Implemented By maps current: current Epic maps remain authoritative; planned behavior is explicitly not implemented yet.
- Scenario-mapped Verified By maps current: current Epic maps remain authoritative; planned evidence is explicitly not verified yet.
- Superseded earlier Epic truth reconciled: planned after implementation; no current product behavior is superseded.
- ADR status: not applicable; existing UI Foundations copy-owned ADR is the reference decision.
- Release communication current: planned for the next user-facing `CHANGELOG.md` section after implementation.
- `sdd-review` verdict: not run; implementation has not started.
- Review record: none.
- `review.md` findings resolved: not applicable.
- Planning updates resolved: none required.
- Manual UI confirmation status: pending user after implementation.
- PR / merge state: not started.
- Deferred scope accepted: light mode, runtime package ownership, cross-repository Foundation edits, wholesale refactors, and product behavior expansion are recorded.
- Change moved to `docs/changes/closed/`: no.
