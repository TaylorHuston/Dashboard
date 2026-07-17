---
status: in_review
---
# Tasks: Browser History Note Navigation And Rendered Tables

## Resume Here

- Last completed action: independent review resolved duplicate tablet controls, false-pass responsive evidence, CRLF test targeting, and Change/Epic lifecycle drift in `698a60f`; all focused and broad gates pass
- Next action: repeat the owner walkthrough; after confirmation, recheck review staleness before any explicitly authorized merge/closeout
- Active branch/ref: `change/browser-history-note-navigation` from `develop`; reviewed source `698a60f14e895bf28ce11600ff607f3e568facdd`
- Expected dirty files: this immutable post-review watermark only, plus unrelated `apps/web/src/App.stories.tsx` that remains unstaged
- Known blockers: no technical blocker; owner confirmation remains pending before merge/closeout

## Task Checklist

### 1. Planning Quality

- [x] 1.1 Confirm the scope is URL-backed note identity and browser-history traversal, not a general routing redesign.
- [x] 1.2 Keep ownership in existing `DASH-E001` Stories rather than create a routing/component Story or a new Epic.
- [x] 1.3 Refine observable happy, invalid, guarded, race, rename, root-switch, privacy, accessibility, and responsive Scenarios.
- [x] 1.4 Compare native query-parameter History API, hash state, and a client router; select the smallest safe option.
- [x] 1.5 Define scenario-mapped focused, component, deterministic E2E, broad-gate, and manual evidence expectations.
- [x] 1.6 Record why current workbench conventions make a separate `/sdd-design` pass unnecessary.
- [x] 1.7 Set `status: planned` after proposal, design, tasks, Epic actions, and verification strategy are coherent and validated.

### 2. Epic Truth And Characterization

- [x] 2.1 On the promoted Change branch, update `DASH-E001/DASH-002` Requirement R3 with URL identity, Back/Forward, deep-link/reload, invalid-path recovery, same-note de-duplication, root reset, and privacy Scenarios before code changes.
- [x] 2.2 Reconcile `DASH-E001/DASH-005 R3-S3/R3-S9` for browser-history flush/guard, cancel/confirmed replay, and stale-response isolation.
- [x] 2.3 Reconcile `DASH-E001/DASH-006 R3` for successful-rename URL replacement and unchanged URL on failure/cancel.
- [x] 2.4 Reconcile `DASH-E001/DASH-001 R2/R3` for successful, canceled, and failed root-switch URL behavior.
- [x] 2.5 Add failing or characterizing tests for current URL-less selection and browser Back leaving Dashboard.

### 3. Browser History Helper TDD

- [x] 3.1 Add a framework-free typed helper for parsing, serializing, and canonicalizing the `note` query parameter without disturbing unrelated URL fields.
- [x] 3.2 Cover nested paths, spaces, Unicode, reserved characters, malformed encoding, traversal-like input, missing paths, and exact inventory membership.
- [x] 3.3 Add a typed Dashboard-owned `history.state` contract with stable entry key/index, session identifier, opaque root epoch, and push/replace/same-note decisions.
- [x] 3.4 Add RED/GREEN tests for pop delta calculation, restoration, one-time replay, suppression, superseded intents, and no infinite loops.
- [x] 3.5 Confirm history state never stores absolute root, content, source version, or other private note data.

### 4. Parent Navigation Integration

- [x] 4.1 Initialize selected-note intent from the URL only after summary/root and note inventory are ready; canonicalize missing/unsafe/non-inventory paths without arbitrary reads.
- [x] 4.2 Route tree, search, and resolved-wikilink transitions through one push-capable selection command after existing autosave/discard approval.
- [x] 4.3 Listen for `popstate` and route the destination through the same source transition policy without pushing a replacement note entry on ordinary success.
- [x] 4.4 Implement owned-entry restore/replay for blocked pop transitions: Keep Editing stays current; confirmed discard replays the exact original delta once.
- [x] 4.5 Preserve abort/sourceIdentity protection across rapid Back/Forward and ensure stale reads cannot project URL, draft, title, YAML, Pi, or version state.
- [x] 4.6 Replace the current URL after successful rename; leave it unchanged on cancel/failure/collision/conflict.
- [x] 4.7 Clear or replace stale note URL identity around active-root changes and preserve the old URL when the root switch is canceled or fails.
- [x] 4.8 Preserve desktop, intermediate-overlay, and mobile-drawer close/focus behavior for every note entry point.

### 5. Focused And Component Verification

- [x] 5.1 Run the browser-history helper/unit suite and map each focused test to the planned `DASH-002`, `DASH-005`, `DASH-006`, or `DASH-001` Scenario.
- [x] 5.2 Keep browser-native history proof in helper/Playwright coverage; no Storybook interaction was added because its component iframe is not authoritative for browser traversal.
- [x] 5.3 Run `pnpm test:storybook` and `pnpm build-storybook`; retain accessibility assertions for dialog focus and note-selection affordances.

### 6. Deterministic Browser Verification

- [x] 6.1 Prove tree selection plus native Back/Forward restores exact note/tree state, while search and wikilink entry points write the same encoded URL identity.
- [x] 6.2 Prove direct deep-link/reload, unsafe-input no-read recovery, and helper-level malformed/missing/no-note canonicalization.
- [x] 6.3 Prove encoded spaces, Unicode, reserved characters, and nested separators in focused helper tests, plus privacy exclusions in helper and browser state evidence.
- [x] 6.4 Prove same-note activation creates no duplicate entry; protect a dirty outer-history departure with native browser confirmation while retaining clean native departure behavior.
- [x] 6.5 In write mode, prove dirty eligible Back waits for an in-flight save; existing coordinator/E2E generation tests cover newer edits during that save.
- [x] 6.6 Prove blocked and failed drafts restore the current entry; Keep Editing preserves source/history, while confirmed discard replays once, including across root epochs.
- [x] 6.7 Prove stale pop settlements and reordered source reads cannot cross source identities through helper and existing browser race evidence.
- [x] 6.8 Prove successful rename replaces rather than pushes, non-success rename paths retain identity, and successful/external root changes canonicalize without cross-root reads.
- [x] 6.9 Prove intermediate and mobile note entry points retain URL identity without changing responsive pane behavior; viewport-independent pop feel remains in owner manual confirmation.

### 7. Broad Verification And Documentation

- [x] 7.1 Run `pnpm test`, `pnpm typecheck`, and `pnpm build`.
- [x] 7.2 Run `pnpm test:e2e` and `pnpm test:e2e:write` against disposable fixtures only.
- [x] 7.3 Run `pnpm audit --prod --audit-level=high` and `git diff --check`.
- [x] 7.4 Update README, architecture/testing guidance where materially affected, and `CHANGELOG.md` with only the user-facing navigation outcome.
- [x] 7.5 Replace planned Epic `Implemented By`, `Verified By`, and `Verification Gaps` with actual scenario-mapped evidence and current manual status.
- [x] 7.6 Run scoped `sdd validate dashboard --repo spaces/code/dashboard-spike --change 2026-07-16-browser-history-note-navigation --workspace <workspace-root> --json` and resolve deterministic errors.

### 8. Manual Confirmation, Review, And Closeout

- [x] 8.1 Keep the fixture-scoped dev server running and ask the user to confirm mixed-entry Back/Forward, deep-link reload, blocked Keep Editing/Discard replay, rename, root switch, and outer history boundary behavior.
- [ ] 8.2 Record manual UI confirmation as `user confirmed` or an explicit `accepted gap` before closeout.
- [x] 8.3 Run `/sdd-review` as the independent local integration gate and remediate its complete safe finding set.
- [x] 8.4 Confirm artifacts, Epic truth, review commit preparation, release communication, branch state, manual status, and deferred scope agree.
- [ ] 8.5 Merge/close/push only after the app policy and explicit user authorization allow those mutations.

### 9. Table Scope Reconciliation And RED Evidence

- [x] 9.1 Reconcile `DASH-E001/DASH-004 R3` with new stable Scenarios `R3-S7` through `R3-S11` for valid GFM tables, Source parity, active-row reveal, literal fallback, bounded/background parsing, responsive overflow, and accessibility/read-only behavior before production code changes.
- [x] 9.2 Add a direct `@lezer/markdown` dependency and define one Dashboard Markdown parser-extension configuration shared by the production editor and focused tests.
- [x] 9.3 Add a failing desired-behavior parser-range test using the shared GFM `Table` parser state: parsing succeeds but `markdownPresentation.ts` initially emits no row/cell/alignment ranges; retain exact-source unchanged as a simultaneous passing invariant.
- [x] 9.4 Characterize pre-implementation Rendered behavior with failing valid/malformed and wide Storybook evidence; add the long-table fixture and proof during the implementation slice rather than mislabeling it as RED evidence.

### 10. Parser-Backed Table Presentation

- [x] 10.1 Enable Lezer's GFM `Table` extension in the persistent CodeMirror instance without changing Rendered default, sourceIdentity, history, selection, focus, scroll, dirty/error state, autosave, or parent-owned commands.
- [x] 10.2 Extend `markdownPresentation.ts` with parser-owned table row, cell, syntax, and delimiter ranges plus cached delimiter alignment metadata; preserve exact source slices and visible-range bounds.
- [x] 10.3 Project header/body rows on consistent grid tracks, declared left/center/right cell alignment, supported inline Markdown, hidden accessible pipe/delimiter syntax, and restrained borderless table styling in `MarkdownEditor.tsx` and `styles.css`.
- [x] 10.4 Reveal the entire exact source row whenever the caret or selection intersects it, including pipes, escapes, inline markers, delimiter/alignment markers, and whole-document selection.
- [x] 10.5 Keep malformed, incomplete, column-invalid, plugin-owned, unsupported, and over-budget table-like syntax literal; enforce explicit per-row source-length, column-count, and decoration-count budgets and do not guess tables from pipe-character regular expressions.
- [x] 10.6 Preserve background-parser advancement refresh and ensure long-table projection remains bounded to visible line intervals while late-parsed visible rows become readable.
- [x] 10.7 Keep wide-table overflow inside the CodeMirror scroller at the existing approximately 800px measure with no page/workbench horizontal overflow across desktop, intermediate, and mobile layouts.

### 11. Focused And Component Table Verification

- [x] 11.1 Cover leading/trailing pipes, alignment markers, escaped-pipe backslash parity, empty/interior cells, supported inline Markdown and wikilinks, short/excess rows, parser-valid blockquote/list containers, malformed delimiters, over-budget literal fallback, exact slices, active rows/selections, and visible-range bounds in focused tests.
- [x] 11.2 Add a production `MarkdownEditor` Storybook interaction for Rendered tables asserting shared grid tracks, declared alignment, inline marks, exact source, Source parity, active-row and whole-selection reveal, visible caret, and zero save requests for presentation-only mode changes.
- [x] 11.3 Add a narrow Storybook interaction proving editor-local horizontal overflow, stable approximately 800px measure, 44px mode targets where required, accessible source retention, and no document-level overflow.
- [x] 11.4 Rerun the complete Storybook interaction/accessibility suite and static build, recording any reproducible regression rather than treating a one-off failure as passed.

### 12. Deterministic Browser And Lifecycle Verification

- [x] 12.1 Extend disposable fixture Markdown with representative valid, malformed, long, and wide tables without using the user's real vault as test data.
- [x] 12.2 In read-only E2E, prove Rendered table presentation, Source parity, active-row reveal, malformed literal fallback, long/background-parsed rows, visible caret, and desktop/intermediate/mobile editor-local overflow.
- [x] 12.3 In write E2E, edit a table in Rendered, let guarded autosave persist it, switch modes/navigate/reload, and prove the exact Markdown source and versioned lifecycle remain unchanged.
- [x] 12.4 Retain and rerun browser-history Back/Forward, deep-link, guard/replay, rename, root-switch, wikilink, and responsive journeys to prove the table grammar did not regress the implemented scope.

### 13. Documentation, Broad Verification, And Handoff

- [x] 13.1 Update README, architecture, testing, and style guidance with parser-backed GFM table support and concrete editor-local overflow behavior; add only the user-facing table outcome to `CHANGELOG.md`.
- [x] 13.2 Replace planned `DASH-004` implementation/verification maps and gaps with actual scenario-mapped evidence while preserving existing DASH-001/002/005/006 browser-history truth.
- [x] 13.3 Run `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:storybook`, `pnpm build-storybook`, `pnpm test:e2e`, `pnpm test:e2e:write`, `pnpm audit --prod --audit-level=high`, and `git diff --check`.
- [x] 13.4 Run scoped `sdd validate dashboard --repo spaces/code/dashboard-spike --change 2026-07-16-browser-history-note-navigation --workspace <workspace-root> --json` and resolve deterministic errors.
- [x] 13.5 Keep the fixture-scoped dev server running and request one combined owner walkthrough for history plus representative table rendering/source reveal side by side with Coordinator.
- [ ] 13.6 Run fresh independent `/sdd-review`; do not merge, close, push, or claim owner acceptance until review and manual confirmation are actually complete.

### 14. Manual Table-Layout Defect Remediation

- [x] 14.1 Add a failing Playwright/Storybook geometry tracer proving every header/body cell shares its logical row, remains visible within the table track, preserves declared alignment, and keeps ordinary rows compact at desktop and mobile widths.
- [x] 14.2 Replace the CodeMirror-unsafe layout that makes `.cm-widgetBuffer` and replacement widgets grid items; preserve one canonical document, active-row reveal, keyboard/caret behavior, and accessible exact source.
- [x] 14.3 Correct logical cell projection around inline wikilink alias pipes and prove every accepted cell, including later and empty cells, remains represented and reachable.
- [x] 14.4 Capture and inspect fresh desktop/mobile Playwright screenshots; do not accept class names, equal computed track strings, or overflow alone as visual proof.
- [x] 14.5 Rerun focused parser/component/browser checks, broad gates, fresh implementation self-checks, Epic evidence reconciliation, scoped SDD validation, and the fixture-backed owner handoff before restoring `in_review`.

### 15. Compact Table Rhythm Remediation

- [x] 15.1 Measure the owner screenshot in production Playwright and isolate visual-row height, CodeMirror line-box height, inter-row gap, cell padding, and short-table width.
- [x] 15.2 Confirm with a live CSS probe that `inline-grid` removes the cursor-buffer line boxes and fixed `8rem` tracks remove unnecessary short-table expansion without changing wide-table overflow.
- [x] 15.3 Implement the compact row/track geometry and add assertions that the widget and CodeMirror line share one height at desktop/mobile widths.
- [x] 15.4 Rerun focused and broad browser/component gates, inspect fresh screenshots, reconcile evidence, commit, and restore `in_review`.

### 16. Independent Review Remediation

- [x] 16.1 Build the immutable review bundle against `develop`, verify a clean merge-tree, and run independent artifact, code/security, verification, and UI/accessibility passes.
- [x] 16.2 Prevent full reload from resolving an old root's relative URL against a newly active root by comparing tab-scoped prior-root identity before note resolution and failing closed when identity is unavailable.
- [x] 16.3 Protect dirty traversal beyond Dashboard-owned entries with native browser leave confirmation while retaining the owned-entry restore/replay lifecycle.
- [x] 16.4 Correct escaped-pipe backslash parity for one/three/five slash runs while retaining exact source/accessibility text.
- [x] 16.5 Suppress collapsed delimiter line numbers so visible gutter glyphs never overlap, and inspect the remediated production screenshot.
- [x] 16.6 Replace generic/missing automated evidence with concrete repository-relative paths, reconcile parser-versus-logical-cell ownership wording, and reduce scoped validation to the nine intentional legacy Story-ID warnings.
- [x] 16.7 Rerun focused RED/GREEN tests, 181 broad tests, 34 Storybook interactions, 52 read-only and 22 write E2E journeys, typecheck, production/Storybook builds, production audit, diff check, and scoped SDD validation.

### 17. Rendered Focus-Lifecycle Remediation

- [x] 17.1 Classify the owner report as an in-scope `DASH-004 R3-S2/R3-S8` defect and transition the Change from `in_review` back to `in_progress` before implementation.
- [x] 17.2 Refine existing Scenario truth so exact source reveal applies while the editor is focused and retained selection no longer suppresses readable presentation after blur.
- [x] 17.3 Add a failing production-component interaction proving a focused strong-text line remains literal after focus moves outside the editor.
- [x] 17.4 Refresh Rendered decorations on CodeMirror focus changes and gate active-line exclusion on editor focus without moving the retained selection or changing source.
- [x] 17.5 Add production Playwright proof for ordinary Markdown and the reported table-row path, including delimiter reprojection and collapsed gutter-number suppression after blur.
- [x] 17.6 Run focused and broad component/browser/build gates, reconcile concrete Epic/Change evidence, commit the remediation, and leave the Change ready for fresh independent review and owner confirmation.

### 18. Editor Header Text-Column Alignment

- [x] 18.1 Classify the owner report as an in-scope `DASH-004 R4-S5` geometry refinement and update Change/design/Epic truth before production code.
- [x] 18.2 Add a failing production Playwright assertion proving title, metadata, and mode controls start at the outer editor edge instead of the actual CodeMirror text column.
- [x] 18.3 Report CodeMirror's live gutter/content/line text inset to the parent and apply it to title/actions, metadata, and toolbar without changing the inclusive 800px editor measure.
- [x] 18.4 Prove exact alignment at desktop, intermediate, and mobile widths, inspect before/after captures, run broad gates, reconcile artifacts, and commit the remediation.

### 19. Intermediate Overlay Close Toggles

- [x] 19.1 Classify the owner report as an in-scope `DASH-012 R4-S6` responsive-control refinement and reconcile Change/design/Epic truth before code.
- [x] 19.2 Add failing production Playwright evidence that intermediate Files and Context close through their panel-specific sidebar toggle icons rather than generic X icons.
- [x] 19.3 Reuse the existing animated left/right sidebar toggle component for intermediate close controls while retaining mobile's full-drawer X dismissal.
- [x] 19.4 Run focused and broad responsive/component/build gates, reconcile evidence, commit, and leave the Change ready for fresh review and owner confirmation.

## Implementation Ledger

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-07-16 | Planning only | `sdd-change --plan` | Private proposal/design/tasks | Native History API plan selected; no application or Epic files changed | private planned Change |
| 2026-07-16 | Discovery and promotion | main orchestrator with `sdd-apply` and `tdd` guidance | Active Change, branch policy, Epic inventory, navigation/autosave surfaces | Promoted, switched to policy-compliant branch, classified 9 legacy-ID warnings as intentional compatibility evidence | `baa9a48` |
| 2026-07-16 | DASH-002 R3 RED tracer | main orchestrator with `tdd` guidance | `tests/e2e/dashboard-fixture.spec.ts` | Tree selection still left `note` absent from the URL, proving the current regression before implementation | `baa9a48` |
| 2026-07-16 | URL/history helper and parent integration | main orchestrator with `tdd` guidance | `browserHistory.ts`, `browserHistory.test.ts`, `App.tsx`, fixture E2E | Added exact URL resolution, minimal owned state, push/replace/de-duplication, guarded pop restore/replay, deep-link initialization, rename replacement, and root-epoch isolation | `baa9a48` |
| 2026-07-16 | Fresh self-check remediation | three read-only coverage, code/safety, and artifact/docs checks | root-epoch traversal, external-root refresh, Story evidence, Change ledgers | Fixed guarded old-root Back and external same-path rebinding; added deterministic regression E2E; reconciled safe findings | `baa9a48` |
| 2026-07-16 | Public documentation | main orchestrator | README, architecture, testing, changelog | Documented URL-backed note navigation, framework-free history boundary, deterministic evidence, and user-facing outcome | `baa9a48` |
| 2026-07-17 | Planning-only table reconciliation | `sdd-change --replan`; Coordinator read-only comparison | proposal/design/tasks only | Classified explicit table request as scope expansion; selected Lezer GFM `Table` nodes in Dashboard's existing bounded source-preserving projection; no application, Epic, or Coordinator files changed | `d53ada2` |
| 2026-07-17 | Apply Discovery and Epic truth | main orchestrator with delegated artifact, TDD, and architecture checks | active Change, `DASH-E001/DASH-004`, current Dashboard/Coordinator editor surfaces | Validation and focused baseline pass; R3-S7 through R3-S11 added before code; defensive per-row budgets and wikilink/table composition added to design after fresh risk review | `d53ada2` |
| 2026-07-17 | Parser-backed table implementation | main orchestrator with delegated parser/component and E2E slices | shared parser configuration, presentation ranges/widgets/styles, fixture Markdown, Storybook and Playwright | Implemented aligned source-preserving GFM tables, exact active-row reveal, literal over-budget fallback, background-parser refresh, and editor-local responsive overflow | `d53ada2` |
| 2026-07-17 | Public and product documentation | main orchestrator with delegated artifact/docs slice | README, architecture, testing, style guide, changelog, active Change, `DASH-E001/DASH-004` | Reconciled user-facing support, concrete table metrics, scenario evidence, and remaining owner-manual gap | `d53ada2` |
| 2026-07-17 | Fresh self-check remediation | three independent read-only code/security, coverage, and artifact/docs passes | pathological parser limits, decoration budget, table parser lifecycle, container/plugin proof, Storybook source/accessibility, artifacts | Resolved the complete safe finding set and reran affected plus broad regression gates | `d53ada2` |
| 2026-07-17 | Owner-reported table visual defect | owner manual review plus Playwright diagnosis | live `Table-Fixtures.md` Rendered page, DOM, bounding boxes, screenshots, existing table assertions | Confirmed rows 94-127px tall, a 1536px table inside the 800px editor, cells auto-placed on separate rows, alias-pipe cell loss, and overlapping line numbers; returned Change to `in_progress` | `defdc44` |
| 2026-07-17 | Table geometry and alias RED | main orchestrator with `tdd` guidance | parser projection, Storybook, production Playwright | Reproduced the alias split in a focused test and the 127px row in production E2E before implementation | `defdc44` |
| 2026-07-17 | Source-backed table remediation | main orchestrator with component and parser guidance | `MarkdownEditor.tsx`, `markdownPresentation.ts`, styles, focused/component/E2E tests | Moved grid ownership out of `.cm-line`, added bounded wikilink-aware logical cells including empty cells, retained exact source/caret reveal, and made wide final columns reachable inside the editor | `defdc44` |
| 2026-07-17 | Fresh remediation self-check | three independent read-only code/security, coverage, and artifact/docs passes | stale widget positions, empty cells, row budgets, accessibility tree, mobile/final-column geometry, Change/Epic truth | Included absolute positions in widget equality, retained empty-cell targets, applied the row cap after wikilinks, exposed one named accessibility group per row, and strengthened browser evidence | `defdc44` |
| 2026-07-17 | Compact table rhythm remediation | owner screenshot plus production Playwright measurement/probe | table CSS, Storybook/E2E geometry, design/testing guidance | Replaced block-grid line boxes with `inline-grid`, reduced short tables from 640px to fixed 8rem tracks, and retained wide-table editor-local overflow | `58fb772` |
| 2026-07-17 | Escaped table-pipe presentation defect | main orchestrator with `sdd-apply`, `tdd`, and production Playwright evidence | table row widget, Storybook/E2E assertions, DASH-E001 and supporting docs | Rendered hides the escape backslash only for escaped table pipes while exact Source, active-row, accessibility, and canonical file source remain unchanged | `8e76d90` |
| 2026-07-17 | Independent SDD review remediation | independent artifact, code/security, verification, and UI passes; main orchestrator with `sdd-review` and `tdd` guidance | reload root authority, outer-history draft safety, escape parity, delimiter gutters, tests, Epic/Change/supporting docs | Resolved the complete required finding set; retained one low-risk overlapping-pop integration evidence opportunity; technical verdict is ready with owner confirmation separate | `831c67f` |
| 2026-07-17 | Rendered focus-lifecycle remediation | main orchestrator with `sdd-apply` feedback loop and `tdd` guidance | `MarkdownEditor.tsx`, production-component/E2E coverage, `DASH-E001/DASH-004`, public/supporting docs, active Change | Active-line and table-row source reveal is now focus-scoped; blur refreshes readable decorations and re-collapses delimiter gutter numbers while retaining exact source and selection; interactive editor widgets remain stable through focus transitions | `d48b983` |
| 2026-07-17 | Editor header text-column alignment | main orchestrator with `sdd-apply`, `tdd`, before/after capture, and changed-surface audit guidance | App/editor geometry callback, selected-note header CSS, responsive E2E, `DASH-E001/DASH-004`, style guide, active Change | Title/actions, metadata, and toolbar follow CodeMirror's live gutter plus content/line inset across note and viewport geometry while retaining the centered inclusive 800px editor | `fab610a` |
| 2026-07-17 | Intermediate overlay close-toggle remediation | main orchestrator with `sdd-apply`, `tdd`, production Playwright, and visual inspection | tablet overlay triggers, focus trap, responsive CSS, focused E2E, `DASH-012`, active Change | Files and Context retain their anchored edge triggers while open, hide the desktop-only persistent controls at tablet width, omit generic tablet X controls, and preserve the mobile full-drawer X | `791f3b1`, finalized in `698a60f` |
| 2026-07-17 | Fresh independent review remediation | independent artifact/product, code/security, and verification/UI passes; main orchestrator rereview | proposal/design scope, tablet responsive CSS/E2E, CRLF write journey, `DASH-012`, style guide, Change lifecycle | Hid the remaining desktop controls at tablet width, made the no-duplicate assertion state-independent, made CRLF editing deterministic, declared the late DASH-012 scope, and reconciled review/manual/closeout truth | `698a60f` |

## Verification Ledger

| Date | Check | Evidence Type | What It Proves | Result |
|---|---|---|---|---|
| 2026-07-16 | `sdd validate dashboard --change 2026-07-16-browser-history-note-navigation --workspace <workspace-root> --json` | deterministic artifact validation | Private Change structure, required sections, status, and referenced Epic paths are coherent | passing at planning handoff |
| 2026-07-16 | `sdd validate dashboard --change 2026-07-16-browser-history-note-navigation --repo spaces/code/dashboard-spike --workspace <workspace-root> --json` | deterministic artifact validation | Promoted active Change and affected Epic structure are coherent | passing; 0 errors, 9 intentional legacy Story-ID warnings |
| 2026-07-16 | `pnpm exec playwright test tests/e2e/dashboard-fixture.spec.ts --grep "URL-backed browser history"` | deterministic E2E RED | DASH-002 R3-S1/R3-S3 current behavior lacks URL identity and note history | failed as expected: `note` was `null` after selecting `Dashboard.md` |
| 2026-07-16 | `pnpm test` / `pnpm typecheck` / `pnpm build` | broad regression gates | Unit integration, TypeScript, and production bundle remain coherent | passing; 171 tests, typecheck, and build green |
| 2026-07-16 | `pnpm test:e2e` / `pnpm test:e2e:write` | disposable-fixture browser evidence | Read-only and write workflows, native history, lifecycle guards, rename, and root switching work end to end | passing after remediation: 45 read-only and 21 write tests |
| 2026-07-16 | `pnpm test:storybook` / `pnpm build-storybook` | component regression and accessibility support | Existing production-component states and dialog/selection affordances remain intact | passing; 32 interactions and static build |
| 2026-07-16 | `pnpm audit --prod --audit-level=high` / `git diff --check` | dependency and patch hygiene | No known production dependency vulnerabilities at the selected threshold and no whitespace errors | passing |
| 2026-07-16 | focused root-epoch and external-root Playwright | fresh-finding regression evidence | Failed new-root drafts are guarded; external root changes cannot rebind a same-relative path | passing in read-only and write modes |
| 2026-07-16 | final scoped `sdd validate` | deterministic artifact validation | Active Change, affected Epic, and repository references remain coherent after evidence reconciliation | passing; 0 errors, 9 intentional legacy Story-ID warnings |
| 2026-07-17 | scoped `sdd validate` after table replan | deterministic artifact validation | Expanded proposal/design/tasks remain coherent with the active Dashboard Change and existing DASH-E001 story inventory | passing; 0 errors, 9 intentional legacy Story-ID warnings |
| 2026-07-17 | `pnpm --filter @dashboard/web test -- apps/web/src/markdownPresentation.test.ts apps/web/src/markdownEditorLifecycle.test.ts` | focused automated baseline | Existing parser projection and background-parser lifecycle are green before table RED work | passing; 55 tests |
| 2026-07-17 | desired table parser/source-fidelity and Storybook characterization | TDD RED evidence | GFM parsing existed but no table projection/grid behavior existed before implementation | expected failures: 1 focused parser test and 2 Storybook interactions |
| 2026-07-17 | focused `markdownPresentation.test.ts` plus `markdownEditorLifecycle.test.ts` | parser/source-fidelity and parser-lifecycle evidence | Valid, container/plugin, malformed, pathological/decorated over-budget, visible-range, and late background-parsed tables preserve exact source and refresh without editor input | passing; 21 parser tests and 2 lifecycle tests |
| 2026-07-17 | `pnpm test:storybook` / `pnpm build-storybook` | production-component interaction/accessibility evidence | Table alignment, active reveal, Source parity, narrow overflow, focusability, and all existing stories remain coherent | passing; 34 interactions and static build |
| 2026-07-17 | `pnpm test` / `pnpm typecheck` / `pnpm build` | broad regression gates | All workspaces, TypeScript, and production bundle remain coherent | passing after self-check remediation; 179 tests, typecheck, and build green |
| 2026-07-17 | `pnpm test:e2e` / `pnpm test:e2e:write` | disposable-fixture browser evidence | Read-only table presentation and responsive overflow plus exact versioned autosave coexist with browser-history and lifecycle protections | passing; 50 read-only and 22 write tests |
| 2026-07-17 | `pnpm audit --prod --audit-level=high` / `git diff --check` | dependency and patch hygiene | No known production dependency vulnerabilities at the selected threshold and no whitespace errors | passing |
| 2026-07-17 | final scoped `sdd validate` | deterministic artifact validation | Expanded Change, affected Epic, and repository references remain coherent | passing; 0 errors, 9 intentional legacy Story-ID warnings |
| 2026-07-17 | fresh delegated self-check and focused remediation reruns | code/security, coverage, artifact/docs | Moved pathological limits ahead of cell work, made decoration caps enforceable, added table-specific parser-lifecycle and container/plugin evidence, and reconciled stale artifact wording | focused tests, Storybook, full read-only E2E, focused write E2E, typecheck, builds, audit, diff check, and SDD validation passing; one benign CodeMirror measure-loop warning remains reproducible only in the pathological 65-column E2E fixture |
| 2026-07-17 | Playwright visual/geometry diagnosis against `http://127.0.0.1:5175/?note=Table-Fixtures.md` | deterministic browser debug evidence | Existing table checks can pass while the actual production table is unusable | failing acceptance: 1536px row width; 512px tracks; header cells at different vertical positions; 94-127px row heights; widget buffers consume grid tracks; later cell after `[[Today\|Ready]]` is lost |
| 2026-07-17 | focused parser and production geometry RED/GREEN | TDD and browser evidence | Alias pipes, empty cells, stale-offset reveal, same-baseline tracks, compact rows, left gutter separation, trailing-cell visibility, accessible exact source, and final-column reachability | RED reproduced alias loss and 127px rows; GREEN reports 31.8px rows, aligned tops, visible `Ready`/`42`, zero buffers inside grids, and no page overflow at desktop/mobile |
| 2026-07-17 | inspected Playwright screenshots at 1440x900 and 390x844 | visual evidence | Representative valid, malformed, wide, and long tables improved materially in the actual fixture app | desktop/mobile screenshots inspected after geometry assertions; page overflow passed, while delimiter-number glyph overlap was not asserted and was found by later independent review |
| 2026-07-17 | final `pnpm test:storybook` / `pnpm test:e2e` / `pnpm test:e2e:write` | component, accessibility-tree, and disposable-fixture browser evidence | Row-widget source reveal, shifted-source clicks, empty-cell activation, exact source, responsive table geometry, history, and versioned write lifecycle remain coherent | passing; 34 Storybook interactions, 50 read-only journeys, and 22 write journeys |
| 2026-07-17 | final `pnpm test` / `pnpm typecheck` / `pnpm build` / `pnpm build-storybook` / production audit / diff check | broad regression, build, dependency, and patch hygiene | All workspaces and production/component bundles remain coherent after remediation | passing; 181 tests, typecheck, both builds, no known production vulnerabilities, and clean diff check |
| 2026-07-17 | final scoped `sdd validate` after table remediation | deterministic artifact validation | Active Change, affected Epic evidence, and repository references are coherent for review | passing; 0 errors, 9 intentional legacy Story-ID warnings |
| 2026-07-17 | intermediate-overlay toggle RED/GREEN plus inspected production capture | TDD, browser interaction, and visual evidence | At 900px the owning Files/Context trigger remains anchored, receives focus, replaces the former generic X, and is the only visible sidebar control at its edge without changing mobile dismissal | passing; focused journey green and `/tmp/dashboard-tablet-sidebar-toggle.png` inspected; owner screenshot exposed the remaining desktop-control overlap |
| 2026-07-17 | `pnpm test` / `pnpm typecheck` / `pnpm build` / `pnpm test:storybook` / `pnpm build-storybook` / `pnpm test:e2e` | broad regression, component, accessibility, build, and disposable-fixture browser evidence | The tablet-only control refinement preserves application behavior, responsive mobile X dismissal, production/component builds, and all read-only journeys | passing; 182 tests, 35 Storybook interactions, 52 read-only E2E, typecheck, and both builds; one mobile scrim timing failure passed unchanged on focused and full rerun |
| 2026-07-17 | changed-surface orphan audit and scoped `sdd validate` | reverse traceability and deterministic artifact validation | App/styles/E2E changes remain owned by `DASH-012 R4-S6`; active Change and Epic structure remain coherent after remediation | audit has no source orphan and only the known broad-change fixture/reference candidates; validation passes with 0 errors and 9 intentional legacy-ID warnings |
| 2026-07-17 | compact-rhythm Playwright geometry and inspected screenshots | production browser and visual evidence | Three-column rows are 384px, two-column rows are 256px, visual rows and CodeMirror lines share the same ~32px height with zero inter-row gap, and page overflow remains absent | passing at 1440x900 and 390x844; screenshots inspected |
| 2026-07-17 | compact-rhythm final gate union | focused, broad, component, and disposable-fixture evidence | Table rhythm changed without regressing source reveal, accessibility, responsive overflow, history, autosave, or write protections | passing; 181 tests, 34 Storybook interactions, 50 read-only E2E, 22 write E2E, typecheck, production build, Storybook build, and diff check |
| 2026-07-17 | escaped-pipe Storybook RED then GREEN | TDD production-component evidence | The first table cell must visually read `Alpha | Beta` while the exact row source remains `Alpha \| Beta` | RED reproduced the visible backslash; GREEN passes all 34 Storybook interactions |
| 2026-07-17 | table fixture Playwright plus live-server probe | deterministic E2E and browser visual evidence | Line 8 visually reads `one | two`, retains a blank middle cell and `7`, keeps exact escaped row/accessibility/canonical source, and issues no read-only write | passing; focused fixture test, 50 read-only journeys, live probe, and inspected screenshot |
| 2026-07-17 | `DASHBOARD_READONLY=false` exact-table autosave tracer | deterministic write E2E | The presentation-only unescape does not alter the exact versioned table source saved through the writable lifecycle | passing; initial direct run without the required write profile stayed read-only as expected, then the documented write-profile rerun passed |
| 2026-07-17 | `pnpm test` / `pnpm typecheck` / `pnpm build` | broad regression gates | Unit/integration behavior, TypeScript, and the production bundle remain coherent after the escaped-pipe fix | passing; 181 tests, typecheck, and production build |
| 2026-07-17 | final scoped `sdd validate` after escaped-pipe reconciliation | deterministic artifact validation | Active Change and affected Epic remain structurally coherent; touched table evidence rows use concrete repository-relative paths | passing with 0 errors; 9 intentional legacy Story-ID warnings plus 28 generic/missing evidence-path warnings later found by independent review to include touched history rows |
| 2026-07-17 | independent review RED/GREEN tracers | production component and disposable-fixture browser evidence | Reproduced three/five-slash parity loss, overlapping delimiter/row gutter numbers, stale same-path root rebinding after full reload, and silent dirty outer-history departure before fixing each behavior | four focused RED failures followed by focused GREEN reruns |
| 2026-07-17 | fresh review gate union | focused, broad, component, browser, dependency, patch, and visual evidence | Review remediation preserves parser/source fidelity, accessibility, responsive geometry, URL/history lifecycle, versioned writes, read-only enforcement, and production build integrity | passing; 181 tests, 34 Storybook interactions, 52 read-only E2E, 22 write E2E, typecheck, production and Storybook builds, no known production vulnerabilities, clean diff check |
| 2026-07-17 | remediated live screenshot inspection | production fixture browser evidence | Line 8 reads `one | two`; collapsed delimiter lines no longer leave overlapping gutter numbers; compact row/column rhythm remains intact | passing at `http://127.0.0.1:5175/?note=Table-Fixtures.md`; `/tmp/dashboard-sdd-review-remediated.png` inspected |
| 2026-07-17 | final scoped `sdd validate` for independent review | deterministic artifact validation | Proposal, design, tasks, affected Epic truth, and concrete evidence paths are coherent after review remediation | passing with 0 errors and only 9 intentional legacy Story-ID warnings |
| 2026-07-17 | editor-blur Storybook RED/GREEN | TDD production-component evidence | A focused line reveals exact strong-source markers, then returns to readable strong presentation when an outside control receives focus | RED retained literal `**strong text**`; GREEN passes the new interaction within all 35 Storybook stories |
| 2026-07-17 | focused ordinary-Markdown and table Playwright | deterministic browser evidence | Search-field focus restores readable Setext and table-row presentation; a blurred delimiter re-collapses and suppresses its gutter number without issuing a write | passing after the delimiter-gutter assertion first reproduced visible line number `6` |
| 2026-07-17 | final focus-lifecycle gate union | focused, broad, component, browser, dependency, patch, and artifact evidence | Blur reprojection coexists with pointer caret placement, Rendered wikilink pointer/keyboard navigation, source fidelity, autosave, history, responsive geometry, and read-only/write protections | passing; 182 unit/integration tests, 35 Storybook interactions, 52 read-only E2E, 22 write E2E, typecheck, production and Storybook builds, no known production vulnerabilities, clean diff check, and scoped SDD validation with 0 errors plus 9 intentional legacy-ID warnings |
| 2026-07-17 | selected-note header alignment Playwright RED/GREEN | TDD deterministic browser evidence | Title, metadata, and mode control leading edges must equal the actual CodeMirror text start rather than the gutter edge | RED reproduced a 50px default-note mismatch; GREEN matches within subpixel tolerance at 1440px, 900px, and 390px widths |
| 2026-07-17 | live Table-Fixtures measure and before/after capture | production browser and visual evidence | The reported long-note path follows its wider line-number gutter instead of relying on a hard-coded default-note offset | passing; title, metadata, mode toggle, and text all measure `376.4375px` with a live `56.4375px` inset; `/tmp/dashboard-header-before.png` and `/tmp/dashboard-header-after.png` inspected |
| 2026-07-17 | alignment remediation gate union | focused, broad, component, browser, build, patch, reverse-traceability, and artifact evidence | Dynamic inset reporting does not change editor measure, responsive overflow, editor behavior, source fidelity, history, autosave, or component accessibility | passing; 182 unit/integration tests, 35 Storybook interactions, 52 read-only E2E, typecheck, production and Storybook builds, clean diff check, changed surface mapped to DASH-E001, and scoped SDD validation with 0 errors plus 9 intentional legacy-ID warnings |
| 2026-07-17 | fresh independent review discovery and remediation | artifact/product, code/security, verification/UI, and regression rereview | Source-vs-target correctness, privacy/path/data safety, scenario coverage, tablet focus/control uniqueness, manual/closeout truth, and risk-shaped evidence | no code/security findings; resolved three artifact-truth findings and one false-pass E2E finding; no `review.md` required after remediation |
| 2026-07-17 | final review gate union | focused/live visual, unit, component, read-only/write browser, build, dependency, patch, reverse-traceability, and artifact evidence | Exactly one tablet edge control remains, mobile retains its X, CRLF edits retain exact line endings, and all navigation/table/editor/lifecycle behavior remains coherent | passing; 182 unit/integration tests, 35 Storybook interactions, 52 read-only E2E, 22 write E2E, typecheck, production and Storybook builds, no known production vulnerabilities, clean diff check, no behavior-bearing source orphan, and scoped validation with 0 errors plus 9 intentional legacy-ID warnings |

## Manual Feedback

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|
| 2026-07-16 | Browser Back leaves Dashboard instead of opening the previous note; expected Back/Forward behavior likely requires the note's full path in the URL | follow-up change | Implemented URL identity, guarded history, lifecycle reconciliation, and automated verification | implemented; owner confirmation pending |
| 2026-07-17 | Rendered does not properly present Markdown tables | approved scope expansion | Replanned and implemented existing `DASH-004 R3` with parser-backed valid GFM tables, exact active-row source reveal, literal fallback, bounded parsing, accessibility, and editor-local overflow | implemented; owner confirmation pending |
| 2026-07-17 | Rendered tables do not look right at all; confirm with Playwright | defect plus verification gap | Playwright reproduced the defect; the implementation now uses source-backed row widgets and fresh geometry/accessibility assertions, and new desktop/mobile screenshots have been inspected | remediated; repeat owner walkthrough pending |
| 2026-07-17 | Table rows and columns still have unnecessary spacing | visual defect | Production geometry found ~32px visual rows inside ~83px CodeMirror line boxes plus a forced 640px short-table width; implemented `inline-grid` rows with fixed `8rem` tracks and inspected fresh desktop/mobile results | remediated; repeat owner walkthrough pending |
| 2026-07-17 | Line 8 correctly represents a blank middle cell, but Rendered still shows the escape backslash in `one \| two` | defect | Added Rendered-cell regression and production fixture evidence proving visual `one | two` while row accessibility, Source/active-row reveal, autosave, and canonical fixture retain `one \| two` | remediated; owner walkthrough pending |
| 2026-07-17 | A line that reveals raw Markdown stays literal after clicking entirely outside the editor until another editor line is clicked | defect | Refined existing `DASH-004 R3-S2/R3-S8`; added production-component and Playwright regressions; refreshed decorations and delimiter-gutter state on editor focus changes while retaining internal wikilink focus/click behavior | remediated, broadly verified, and independently reviewed; owner walkthrough pending |
| 2026-07-17 | The title, rename controls, metadata, and mode toolbar align with the line-number gutter instead of the actual editor text | requirement refinement | Refined existing `DASH-004 R4-S5`; added production geometry proof and use CodeMirror's measured text inset to align the selected-note header and toolbar without changing the inclusive 800px editor measure | remediated, broadly verified, and independently reviewed; owner walkthrough pending |
| 2026-07-17 | Tablet overlays use X controls to close, which looks broken; use the sidebar toggle controls instead | requirement refinement | Refined existing `DASH-012 R4-S6`; replaced intermediate Files/Context X controls with their anchored panel-specific left/right sidebar toggles while retaining the mobile full-drawer X | remediated, broadly verified, and independently reviewed; owner walkthrough pending |
| 2026-07-17 | Expanded tablet overlay shows two adjacent sidebar buttons | visual defect | Hid the desktop-only persistent collapse/expand controls at intermediate widths so the owning overlay toggle is the only visible control; production E2E proves both persistent controls remain attached but hidden regardless of their dynamic label | remediated and broadly verified; owner walkthrough pending |

## Planning Updates

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|---|
| 2026-07-16 | Closed reconciliation correctly deferred browser history as separate navigation scope | follow-up change | Updated existing Story truth; selected and implemented encoded vault-relative query parameter plus native owned history | owner manual confirmation, then `/sdd-review` |
| 2026-07-17 | User explicitly invoked `--replan` to add proper Markdown table rendering while the active Change awaited owner review | scope expansion | Kept the active Change; added and implemented `DASH-004 R3-S7` through `R3-S11`; selected Coordinator-informed Lezer GFM `Table` projection rather than regex or a second renderer | owner walkthrough, then `/sdd-review` |

## Design Updates

| Date | Feedback / Discovery | Classification | Reference / Target | Preserve / Change / Non-Goals | Artifact Updates | Next Apply Starting Point |
|---|---|---|---|---|---|---|
| 2026-07-16 | Existing visual/interaction conventions already define the workbench and discard dialog | experience refinement | Current Dashboard navigation | Preserved visuals/responsive panes; changed browser URL/history only | design.md, tasks.md, Epic evidence, implementation | owner manual confirmation, then `/sdd-review` |
| 2026-07-17 | Coordinator already demonstrates source-preserving GFM tables in the same CodeMirror interaction model | approved scope expansion | Coordinator table parser/decorations/Storybook as read-only reference | Preserved Dashboard's Rendered default, 800px measure, typography, lifecycle, YAML/Pi, and panes; added restrained aligned table rows, exact active-row reveal, literal fallback, and editor-local overflow | application, tests, fixtures, public docs, Change, and Epic | owner walkthrough, then `/sdd-review` |
| 2026-07-17 | Retained selection kept exact source visible after editor blur | in-scope interaction defect | Existing Dashboard Rendered focus lifecycle | Preserved caret/selection and exact source; changed presentation refresh so source reveal is scoped to editor focus and readable presentation returns on blur | application, production-component/E2E tests, supporting docs, Change, and Epic | broad gates, commit, fresh `/sdd-review`, then owner walkthrough |
| 2026-07-17 | Selected-note header content starts at the outer editor edge rather than the CodeMirror text column | in-scope geometry refinement | Existing Dashboard centered 800px editor geometry | Preserve editor/gutter width and responsive behavior; shift the title, actions, metadata, and editor toolbar to the live text inset so their leading edge follows the edited text | application, E2E geometry, style guide, Change, and Epic | focused RED/GREEN, broad gates, commit, fresh `/sdd-review`, then owner walkthrough |

## Manual UI Confirmation

- Status: pending user; compact rhythm, escaped-pipe parity, delimiter-gutter separation, navigation safety, blur reprojection, selected-note header alignment, and tablet sidebar close toggles are ready for the repeat walkthrough
- App URL / route: `http://127.0.0.1:5175/?note=Table-Fixtures.md`
- Required setup or test data: running writable disposable fixture vault at `/tmp/dashboard-review-vault.sjZ6U5` so draft guards and rename can be exercised safely; no user-vault test data is used
- Steps for the user: open notes from tree, search, and wikilink; use Back then Forward; reload the current URL; block a dirty transition and choose Keep Editing then Discard; attempt Back beyond Dashboard with a dirty draft and cancel the native prompt; rename a note; switch roots; repeat one navigation from intermediate/mobile Files UI; at tablet width confirm exactly one edge control is visible for the open sidebar, that it closes through its anchored left/right toggle with no X or second button, and that mobile retains its full-drawer X; then compare representative valid, malformed, long, and wide tables with Coordinator in Rendered and Source, confirm the selected-note title/actions, metadata, and mode controls line up with the edited text rather than the gutter, activate different rows, click into Search or another outside control to confirm they re-render immediately, verify the hidden delimiter numbers do not overlap visible rows, and finally move Back beyond Dashboard-owned entries with a clean draft.
- Expected result: URL and selected source stay aligned; Back/Forward traverse opened notes; reload restores the exact note without rebinding stale prior-root identity; draft guards remain authoritative; dirty outer departure prompts while clean departure remains native; rename/root changes do not leave stale identities; selected-note header content shares the live editor text column at desktop and narrow widths; valid tables align readably away from the caret while exact source returns on focused active rows and readable presentation returns as soon as focus leaves the editor; collapsed delimiter gutter numbers do not overlap; malformed syntax stays literal; wide tables scroll only inside the editor; tablet overlays expose exactly one anchored toggle per open edge and mobile retains its X; responsive panes and focus remain coherent.
- Feedback that would change artifacts: requests for shareable/hosted links, absolute paths, heading/block anchors, cross-vault navigation, mode/pane history, new in-app controls, or a general router require replan.

## Blockers / Open Questions

- No implementation blocker or unresolved review finding. Owner confirmation of the combined walkthrough remains pending before merge/closeout.

## Closeout

- Change status: active `in_review`; technical review is ready and owner confirmation remains pending
- Epic files updated: browser-history truth is current; `DASH-004 R3-S7` through `R3-S11` record implemented table behavior and evidence
- Story labels/references and Requirement/Scenario IDs current: existing IDs are stable; five table Scenarios are implemented under existing `DASH-004 R3`; scoped validation has 0 errors and only 9 intentional legacy-ID warnings
- Implemented By maps current: yes for history and tables
- Scenario-mapped Verified By maps current: yes; table evidence now includes visible-cell geometry, accessibility-tree source, stale-offset/empty-cell activation, and editor-local final-column reachability
- Superseded earlier Epic truth reconciled: yes
- ADR status: not required
- Release communication current: yes for history and tables
- `sdd-review` verdict: `ready`; required artifact/evidence findings were resolved in the safe review batch, with manual confirmation tracked separately as `pending user`
- Review record: reviewed source `698a60f14e895bf28ce11600ff607f3e568facdd`, target `develop@b361d0fd60044b1fa6deb9242bc07c4b1fd87b31`, and merge base `b361d0fd60044b1fa6deb9242bc07c4b1fd87b31`
- `review.md` findings resolved: not applicable
- Planning updates resolved: yes; late table and DASH-012 responsive-control scope is explicit in proposal/design/Epic truth
- Manual UI confirmation status: pending user
- PR / merge state: current local branch is `change/browser-history-note-navigation` from `develop`; no PR, merge, close, or push; manual confirmation blocks merge/closeout
- Deferred scope accepted: recorded in proposal/design
- Change moved to `docs/changes/closed/`: no

## Promotion And Apply Handoff

- Browser-history implementation completed on 2026-07-16; the approved table expansion was implemented and broadly verified on 2026-07-17 without modifying Coordinator.
- Exact restart point: repeat the fixture-backed owner walkthrough at `http://127.0.0.1:5175/?note=Table-Fixtures.md`; after owner confirmation, recheck review staleness and merge/close only with explicit authorization.
