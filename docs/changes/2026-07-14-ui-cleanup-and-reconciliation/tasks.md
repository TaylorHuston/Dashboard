---
status: in_progress
---
# Tasks: UI Cleanup and Reconciliation

## Resume Here

- Last completed action: implemented the persistent parser-backed Raw/Readable editor, integrated parent-command toolbar, versioned conflict/reload flow, second-renderer removal, focused Storybook/E2E evidence, and supporting docs
- Next action: reconcile apply self-check findings, rerun final broad/scoped gates, commit the completed slice, and return the Change to `in_review` for independent `/sdd-review`
- Active branch/ref: `change/ui-cleanup-and-reconciliation`; mobile drawer implementation `cd82497`; prior review of `4832e7e` is historical
- Expected dirty files: prior responsive implementation in `App.tsx`, `styles.css`, E2E and active Change/Epic/style/changelog docs; retained cross-app Storybook comparison work in `README.md`, `apps/web/package.json`, `apps/web/src/comparison/`, and its two `tasks.md` ledger rows
- Last passing checks: unit/API/editor 115, Storybook 29, read-only E2E 36 plus both corrected focused cases, write E2E 10, typecheck, production and static Storybook builds, and diff hygiene; final full read-only and scoped SDD reruns remain after self-check
- Known blockers: fresh representative-Markdown manual comparison and fresh `/sdd-review` remain; implementation has no known product-decision blocker

## Task Checklist

### 1. Planning Quality

- [x] 1.1 Confirm the original visual-only scope, then replan the user-confirmed <=760px drawer as a bounded scope expansion while preserving desktop/intermediate behavior, routes, data, and authority.
- [x] 1.2 Identify affected existing Stories across `DASH-E001` through `DASH-E004`; create no styling Epic or Story.
- [x] 1.3 Map observable presentation expectations to existing Requirement and Scenario IDs.
- [x] 1.4 Record light mode, broader shell redesign, alternate intermediate navigation, mobile routes/bottom navigation, swipe-only gestures, auth UI, and new knowledge/LLM capabilities as deferred.
- [x] 1.5 Confirm scenario-mapped Storybook, deterministic E2E, accessibility, manual UI, and broad-gate evidence obligations.

### 2. Experience Design

- [x] 2.1 Audit the current rendered desktop and 390px layouts against the app style guide, shared foundation, and Dashboard Stitch reference.
- [x] 2.2 Record **Preserve The Workbench; Make Mobile Editor-First** as the revised confirmed direction and retain stable reference IDs.
- [x] 2.3 Preserve desktop/intermediate composition and the current breakpoints; replace only the <=760px stacked browser with the accepted left drawer.
- [x] 2.4 Define the surface, typography, geometry, file-tree, search, icon, focus, motion, touch-target, and component-state contracts.
- [x] 2.5 Record accessibility, contrast, reduced-motion, Storybook-state, and manual-confirmation obligations.
- [x] 2.6 Reconcile the app-owned `docs/style-guide.md` with the confirmed direction.

### 3. Implementation

- [x] 3.1 Create `change/ui-cleanup-and-reconciliation` from `develop` before changing application code, dependencies, tests, or generated artifacts.
- [x] 3.2 Add the browser-only Geist Sans, Geist Mono, and Lucide React dependencies using bundled font imports and named icon imports.
- [x] 3.3 Implement `DASH-E001/DASH-012` R4/R4-S1 through R4-S4: shared tokens, typography, control geometry, icons, focus, motion, touch targets, and unchanged desktop/intermediate/narrow composition.
- [x] 3.4 Reconcile `DASH-E001/DASH-001`, `DASH-002`, and `DASH-010`: directory dialog, file tree, search entry, Settings hierarchy, and their focus/selected/disabled/error states.
- [x] 3.5 Reconcile `DASH-E001/DASH-004`, `DASH-005`, and `DASH-006`: mode controls, editor/empty states, save lifecycle, title editing, validation, read-only, and long-name presentation.
- [x] 3.6 Reconcile `DASH-E002/DASH-003`, `DASH-E003/DASH-009`, and `DASH-E004/DASH-011`: property, search-result, and Pi chat state presentation.
- [x] 3.7 Preserve existing feature workflows, route/payload shapes, state transitions, desktop/intermediate pane order, breakpoints, the resize/collapse persistence mechanism and root scoping, and filesystem safety; the accepted 320px defaults and 260-480px normalization bounds are intentional. This completed visual-slice constraint is superseded only for the note read/write version contract by section 10.
- [x] 3.8 Update affected Epic Scenario clauses, `Implemented By`, scenario-mapped `Verified By`, and real `Verification Gaps` after the production UI is reconciled.
- [x] 3.9 Update `CHANGELOG.md` under `Unreleased / Changed` with a concise user-facing summary.

### 4. Verification

- [x] 4.1 Preserve and update Storybook Ready, ReadOnly, ServiceUnavailable, Raw/Readable editor, and no-selection states.
- [x] 4.2 Add or extend representative no-selection, dirty/save-failure, search/no-result/error, invalid-YAML, Pi-unavailable/streaming, and narrow-layout Storybook fixtures where needed for scenario evidence.
- [x] 4.3 Run `pnpm test:storybook` and confirm interaction, accessibility, and contrast checks for the reconciled states.
- [x] 4.4 Run fixture-scoped `pnpm test:e2e`; run `pnpm test:e2e:write` only for affected existing save, rename, or persisted-layout regressions.
- [x] 4.5 Run `pnpm test`, `pnpm typecheck`, `pnpm build`, and `pnpm build-storybook` as broad supporting gates.
- [x] 4.6 Confirm named Lucide imports are tree-shakeable, font assets are bundled locally, and the browser makes no external font request.
- [x] 4.7 Capture fixture-backed desktop and 390px evidence for required component states; inspect focus, contrast, hierarchy, density, wrapping, overflow, and reduced motion.
- [x] 4.8 Run scoped `sdd validate` and reconcile the active Change plus affected Epic truth.

### 5. Review And Closeout

- [ ] 5.1 Walk the user through manual desktop and narrow-screen confirmation and record `pending user`, `user confirmed`, or `accepted gap` consistently.
- [ ] 5.2 Run a fresh `sdd-review` against the complete responsive and editor-convergence implementation; every prior review remains historical evidence only.
- [ ] 5.3 Update `review.md` with the new immutable reviewed commit and current verdict.
- [ ] 5.4 Address new review findings or explicitly defer accepted non-blocking risks.
- [ ] 5.5 Confirm proposal, design, tasks, style guide, affected Epics, changelog, and current review state agree.
- [ ] 5.6 Return to `status: in_review` only after the expanded implementation and verification pass; record closeout readiness in the ledger/review and represent closure only by the authorized folder move.
- [ ] 5.7 Merge and close only after explicit user authorization and the repository branch policy permit it.

### 6. Review Remediation

- [x] 6.1 Make both Playwright suites prepare and use disposable fixture roots before web-server startup, including a writable index preflight for the read-only search suite.
- [x] 6.2 Add explicit legacy sidebar-width normalization coverage and reconcile the Change's API/config compatibility scope.
- [x] 6.3 Reconcile narrow touch targets, read-only Save availability, save-failure boundary treatment, Storybook font loading, and Pi action interaction states with observable tests.
- [x] 6.4 Reconcile proposal, design, task lifecycle, style-guide tokens/icon language, affected Epic notes, and validator-visible affected-Epic references.
- [x] 6.5 Rerun focused and broad verification from a clean checkout, correct the evidence ledger, and request Taylor's manual desktop and 390px confirmation.

### 7. Replanned Mobile Drawer

- [x] 7.1 Update `DASH-E001/DASH-012 R4-S3` and add `R4-S5` for the <=760px editor-first drawer, while preserving desktop/intermediate layout and desktop sidebar persistence.
- [x] 7.2 Implement one active mount of the current file/search/Settings and Properties/Pi surfaces inside a left-edge mobile drawer with `Files` and `Context` tabs; keep drawer/tab state ephemeral.
- [x] 7.3 Close the drawer after file/search selection and before Settings opens; preserve search/tree/context/chat state and keep active Pi streaming independent of drawer visibility.
- [x] 7.4 Implement modal dialog/tab semantics, inert background, focus trap/return, Escape/scrim/close dismissal, 44px targets, 200ms slide/scrim motion, and immediate reduced-motion behavior.
- [x] 7.5 Add production-component stories and deterministic 390px E2E for drawer closed, Files, Context, no selection, invalid YAML, Pi unavailable/streaming, selection close, Settings layering, breakpoint close, focus, touch, motion, and overflow.
- [x] 7.6 Reconcile affected Epic `Implemented By`, `Verified By`, `Verification Gaps`, app style guide, changelog, and manual walkthrough before returning to review.

### 8. Shared Deep Steel Blue Reconciliation

- [x] 8.1 Adopt shared Deep Steel Blue `#3F6F99` for Dashboard's existing action, neutral-information, and focus role without changing semantic success, warning, danger, or Burnished Orange identity roles.
- [x] 8.2 Add semantic white action foreground usage for filled blue controls and update focused Storybook/E2E assertions.
- [x] 8.3 Run focused Storybook/E2E verification plus type/build and scoped SDD validation; record results without changing the Change lifecycle.

### 9. Replanned Intermediate Supporting Overlays

- [x] 9.1 Classify the inaccessible 761-1120px Context state as scope expansion and preserve existing Epic/Story ownership.
- [x] 9.2 Update `DASH-E001/DASH-012 R4-S3` and add `R4-S6` for collapsed-by-default, mutually exclusive intermediate Files and Context overlays.
- [x] 9.3 Implement explicit `desktop` / `intermediate` / `mobile` viewport presentation state without persisting responsive overlay state or overwriting desktop layout preferences.
- [x] 9.4 Add compact left Files and right Context edge triggers; slide each overlay from its owning edge, trap/return focus, support Escape/scrim dismissal, and keep only one open.
- [x] 9.5 Preserve the full-width combined mobile Files/Context drawer, desktop docked panes, selection/Settings behavior, Pi stream continuity, and single-mounted feature surfaces.
- [x] 9.6 Add deterministic E2E for intermediate access, opposite-edge geometry, mutual exclusion, focus, dismissal, breakpoint reset, no layout PUT, and unchanged desktop/mobile behavior.
- [x] 9.7 Reconcile style guide, Epic evidence, changelog, manual walkthrough, broad gates, and review readiness.

### 10. Replanned Raw/Readable Editor And Conflict-Safe Saves

- [x] 10.1 Classify the explicitly approved Dashboard/Coordinator editor convergence as scope expansion; inspect both current implementations without modifying Coordinator or creating a cross-repository package.
- [x] 10.2 Reconcile `DASH-E001/DASH-004` and `DASH-005` Story truth for Readable-default mode parity, exact source, active-line reveal, persistent view state, keyboard save, optimistic concurrency, reload recovery, unsupported syntax, long documents, read-only, and responsive/accessibility behavior.
- [x] 10.3 Add focused RED helper tests comparing parser-backed ranges with the current regex behavior, including nested/escaped standard Markdown, ordered/unordered/task markers, fenced code, active selections, and literal wiki/embed/callout/Dataview/plugin syntax.
- [x] 10.4 Implement one CodeMirror instance per selected note identity with mode/editability compartments, Readable-default/Raw controls, visible-range parser-backed decorations, exact active-line/selection reveal, and preserved undo/selection/caret/focus/scroll/draft/status state across mode changes.
- [x] 10.5 Consolidate mode, Save, dirty/saving/saved/read-only/conflict/error status, and confirmed Reload into one toolbar with parent-injected commands; route `Cmd+S` / `Ctrl+S` through the same explicit save guard and add no autosave.
- [x] 10.6 Add exact-content note versions and same-path compare-and-save behavior in vault-core; require `expectedVersion` at the local HTTP write boundary, return stable 409 conflict details, preserve read-only/root/symlink authority, and avoid index-success handling on conflict.
- [x] 10.7 Integrate version/draft/reload state in the Dashboard parent while preserving title rename, dirty navigation guards, YAML/frontmatter context, directory switching, search, Pi context, responsive sidebars, and the approximately 800px document column.
- [x] 10.8 Remove `MarkdownPreview`, `react-markdown`, `remark-gfm`, associated stories/styles/tests, and duplicate empty-state paths after production-reference inspection confirmed the single CodeMirror surface fully replaces them.
- [x] 10.9 Add production-component Storybook interaction/accessibility coverage and deterministic E2E for Readable default, mode/view-state preservation, supported and unsupported syntax, button/keyboard save parity, external-edit conflict, retained draft, canceled/accepted reload, read-only, long documents, title-version safety, and responsive layouts.
- [ ] 10.10 Run broad gates, manually compare representative Markdown against Coordinator on desktop/900px/390px, reconcile architecture/testing/style/changelog/Epic evidence, complete apply self-check, and return to `in_review` for fresh independent review.

## Implementation Ledger

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-07-15 | Promoted Change planning reconciliation | main agent using `/sdd-change --plan` | proposal, design, tasks, current Epics, implementation, tests, PRD, supporting docs | Confirmed visual-only scope, affected existing Stories, observable Scenario mapping, technical approach, evidence plan, and release communication | working tree on `develop` |
| 2026-07-15 | Experience convergence | main agent using `/sdd-design`, rendered fixture audit, app/shared visual guidance, and stable Stitch references | `design.md`, `tasks.md`, `docs/style-guide.md` | User-confirmed **Preserve The Workbench** direction recorded; structural prototype adoption explicitly excluded | working tree on `develop` |
| 2026-07-15 | Apply Discovery and branch gate | main agent using `/sdd-apply`, project policy, Context7, component accessibility/token guidance, and TDD guidance | Change artifacts, repo guidance, dependencies, current dirty state | Scoped validation passed with no findings; expected planning dirt retained; implementation branch created before runtime edits | `change/ui-cleanup-and-reconciliation` |
| 2026-07-15 | `DASH-E001/DASH-012` R4/R4-S1-R4-S4 foundation | delegated implementation using component accessibility/token guidance and TDD preservation checks; orchestrator-inspected diff | `apps/web/package.json`, `pnpm-lock.yaml`, `main.tsx`, `App.tsx`, `styles.css`, responsive E2E | Bundled Geist; named Lucide settings/disclosure icons; centralized Zinc/state tokens; shared geometry, focus, motion, and reduced-motion rules; exact pane order and 1120/760 composition preserved | `ad27e56` |
| 2026-07-15 | Affected component-state reconciliation | delegated implementation using existing public fixtures and production components; orchestrator-inspected diff | `App.stories.tsx`, `storyFixtures.ts`, `App.tsx`, `styles.css` | Added deterministic representative state stories and reconciled directory, editor, metadata, search, save, and Pi presentation without changing production state machines or APIs | `ad27e56` |
| 2026-07-15 | Epic and release reconciliation | main agent | affected Epic files, `CHANGELOG.md`, active Change ledger | Preserved existing Story and Scenario IDs; updated presentation clauses and evidence mappings; retained honest manual and live-provider gaps | `ad27e56` |
| 2026-07-15 | Apply self-check remediation | delegated read-only UI, accessibility, security, dependency, and artifact reviews; main-agent remediation | visual state tokens, responsive selectors/E2E, style guide, Epic evidence prose, Change ledger | Separated hover and selected states, preserved collapsed responsive layouts, removed machine-local paths, narrowed overclaimed evidence, and reconciled style-guide contradictions | `ad27e56` |
| 2026-07-15 | Sidebar width refinement | main agent using TDD | shared layout defaults/limits, browser fallbacks and fixtures, API/unit/E2E expectations, design/style/Epic truth | Set both desktop sidebars to a 320px default and a shared 260-480px range while preserving the persistence mechanism, collapse, and responsive behavior; legacy left widths below 260px normalize to 260px | `f30e285` |
| 2026-07-15 | Shared-foundation border reconciliation | main agent using the shared UI Foundations and component-design guidance | workbench CSS, deterministic visual-foundation E2E, style guide, Epic truth, changelog | Removed routine pane, section, property-row, read-only-value, transcript, and dialog outlines while retaining control, focus, resize, warning, and error boundaries | `f30e285` |
| 2026-07-15 | Editor width refinement | main agent with computed-layout tracer | editor/document geometry, deterministic E2E, style guide | Removed duplicate desktop horizontal inset and set the CodeMirror surface to 800px including its gutter; retained fluid narrow-layout padding | `f30e285` |
| 2026-07-15 | Stable sidebar toggle motion | main agent using component-design, current Lucide, accessibility, and TDD guidance | persistent toggle markup, panel-specific icons, grid/content/icon motion, pointer-resize bypass, E2E, style/Epic truth | Anchored each sidebar toggle across states, replaced directional chevrons with panel open/close icons, animated collapse/expand without adding resize lag, and retained accessible names/reduced-motion behavior | `f30e285` |
| 2026-07-15 | Sidebar toggle visual refinement | main agent using TDD | ghost-button styling, 20px panel icons, computed-style E2E, style guide and changelog | Removed persistent toggle border/fill and enlarged icons while retaining hover, focus, hit targets, anchoring, motion, and accessibility | `f30e285` |
| 2026-07-15 | Lucide affordance refinement | main agent using TDD and current Lucide guidance | note tree, directory browser, Pi chat submit, dialog close controls, responsive CSS, E2E, style guide and changelog | Replaced a custom note dot, directory type abbreviations, send text, and redundant close text with named icons while preserving accessible names and desktop/narrow hit targets | `f30e285` |
| 2026-07-15 | File-tree folder-state refinement | main agent using TDD and current Lucide guidance | directory-row icon states, semantic CSS naming, nested-tree E2E, style guide and changelog | Replaced disclosure chevrons with `Folder` / `FolderOpen` while retaining whole-row toggling, hierarchy, `aria-expanded`, accessible names, and ancestor auto-expansion | `f30e285` |
| 2026-07-15 | Cross-app comparison catalog | main agent using current Storybook composition guidance | stable `Comparison/Workbench` stories, fixture states, package script, README | Exposed production Dashboard desktop, mobile, file-browser, empty, and error states for app-owned testing and UI Foundations comparison without adding a shared runtime dependency | uncommitted review tooling |
| 2026-07-15 | Artifact-truth review remediation | delegated bounded `/sdd-apply` remediation | proposal, design, tasks, style guide, `DASH-E001` notes, affected-Epic proposal references | Recorded the intentional vault-core/API layout normalization and legacy clamp behavior, current lifecycle/review truth, accepted Lucide markers and production semantic tokens, current Storybook/Pi notes, and validator-visible affected Epics | `af37b0d` |
| 2026-07-15 | Clean-checkout E2E and legacy-layout remediation | delegated TDD slice; orchestrator-inspected diff | Playwright fixture paths/preflight/server wrapper, read/write E2E paths, vault-core and API tests, testing docs | Both suites now copy disposable vault/alternate-vault workspaces and build indexes before server startup; legacy 220-259px widths explicitly normalize to 260px through core and API evidence | `af37b0d` |
| 2026-07-15 | Observable UI-state remediation | delegated TDD and current Web Interface Guidelines; orchestrator-inspected diff | production app/CSS, Storybook preview and stories, responsive E2E | Disabled read-only Save with persistent warning, semantic save-failure alert surface, Storybook Geist parity, 44px narrow targets, and Pi hover/pressed states now match accepted Scenarios | `af37b0d` |
| 2026-07-15 | Independent rereview safe-fix batch | main agent using `/sdd-review` and TDD; delegated code/security, UI/evidence, and artifact regression passes | Playwright fixture preflight/tests, responsive Pi evidence, affected Epic indexes/metadata, historical rename design, testing guidance | Prevented disposable cleanup and indexing from deleting or mutating source fixtures through overlap/symlink pathologies; reconciled desktop-versus-390px and canonical artifact truth | `4832e7e` |
| 2026-07-15 | Mobile drawer replan and design revision | main agent using `/sdd-change --replan` then `/sdd-design --revise`; current implementation/tests and app style guide | proposal, design, tasks, app style guide; planned `DASH-012 R4-S3/R4-S5`, `DASH-002`, `DASH-003`, `DASH-011` reconciliation | Historical design input: classified post-review feedback as scope expansion and confirmed the editor-first <=760px drawer contract later implemented below | superseded planning state |
| 2026-07-15 | Mobile drawer apply Discovery and Epic-first reconciliation | main agent using `/sdd-apply`, TDD, and accessible-component guidance; delegated read-only component/state mapping | branch/status, Change artifacts, PRD, all active Epics, production app/CSS/stories/E2E | Scoped validation passed 4 Epics with 0 errors and 12 intentional legacy-ID warnings; selected single-mount conditional composition and reconciled `DASH-012 R4-S3/R4-S5`, Files/Settings, Properties, and Pi mobile truth before runtime edits | working tree; implementation in progress |
| 2026-07-15 | Mobile editor-first drawer implementation and remediation | delegated TDD implementation; main-agent accessibility and artifact remediation | `App.tsx`, `styles.css`, production-component stories, responsive E2E, affected Epics, changelog, Change artifacts | Added the ephemeral `Files` / `Context` modal drawer with single authoritative feature state; protected drafts, Settings layering, focus/inert semantics, breakpoint reset, reduced motion, and Pi stream continuity; independent review defects were remediated | `cd82497` |
| 2026-07-15 | Shared Deep Steel Blue role reconciliation | main agent using shared visual foundation and bounded token adoption | action/focus tokens, filled-control foregrounds, production Storybook/E2E assertions, style guide, active Change, `DASH-E001/DASH-012` | Replaced the prior action blue with canonical `#3F6F99`, used semantic white foregrounds on filled blue controls, preserved app identity plus semantic status colors, and retained secondary text for small technical values after Storybook measured only 3.73:1 for blue text on canvas | included in final apply gate wave |
| 2026-07-15 | Intermediate overlay replan | main agent using `/sdd-change --replan` and TDD | proposal, design, tasks, `DASH-E001/DASH-012 R4-S3/R4-S6`, app style guide, 900px browser tracer | Classified the inaccessible 761-1120px Context state as scope expansion, retained existing Story ownership, and recorded mutually exclusive opposite-edge overlays with ephemeral state | working tree on `change/ui-cleanup-and-reconciliation` |
| 2026-07-15 | `DASH-E001/DASH-012 R4-S3/R4-S6` intermediate overlay implementation | main agent using TDD | `App.tsx`, `styles.css`, responsive E2E, Epic and Change evidence | Added compact owning-edge triggers and modal Files/Context slideouts with focus/inertness, explicit/Escape/scrim dismissal, breakpoint reset, preserved desktop/mobile behavior, and no persisted-layout mutation | working tree on `change/ui-cleanup-and-reconciliation` |
| 2026-07-15 | Raw/Readable editor and conflict-safe save replan | main agent using `/sdd-change --replan`; Dashboard and Coordinator live-source comparison | proposal, design, tasks, `DASH-E001/DASH-004`, `DASH-005` | Selected an app-local persistent CodeMirror editor with parser-backed readable presentation, integrated parent-command toolbar, Readable default, explicit keyboard save, and versioned 409/reload recovery while preserving Dashboard product behavior | planning only on `change/ui-cleanup-and-reconciliation`; Coordinator untouched |
| 2026-07-15 | `DASH-E001/DASH-005 R2-S2/R3-S5` conflict-safe write boundary | delegated public-interface TDD; orchestrator-inspected diff and reran focused gates | vault-core note DTO/write serialization and server note-write API/tests | Added exact-content SHA-256 versions, mandatory expected-version writes, typed content-free 409 conflicts, one-success/one-conflict same-path serialization, mode-preserving atomic replacement, temp cleanup, and conflict-safe index behavior | `ff009b7` |
| 2026-07-15 | `DASH-E001/DASH-004 R1-R4` persistent Raw/Readable editor | parser-backed TDD, building-components accessibility/composition guidance, orchestrator integration | `MarkdownEditor`, Markdown presentation helper/tests, styles, Storybook | Replaced mode-specific/regex-led surfaces with one compartment-reconfigured CodeMirror view, Readable default, visible-range syntax-tree presentation, active-line reveal, literal frontmatter/unsupported syntax, integrated semantic toolbar, and no second renderer | pending implementation commit |
| 2026-07-15 | `DASH-E001/DASH-005 R2-R3` parent save/conflict integration | orchestrator integration plus delegated deterministic browser tracer | App draft/version lifecycle, Storybook fixtures, read-only/write E2E | Added non-color-only dirty state, shared button/keyboard save, retained-draft 409 conflict, cancel/confirmed reload, dirty-rename version retention, read-only behavior, and preserved responsive/YAML/Pi/navigation workflows | pending implementation commit |

## Verification Ledger

| Date | Check | Evidence Type | What It Proves | Result |
|---|---|---|---|---|
| 2026-07-15 | Fixture-scoped read-only desktop and 390px Playwright screenshots of the pre-replan app | rendered UI audit | Historical input only: established desktop/intermediate behavior and showed why the former stacked mobile composition needed replacement | superseded design input |
| 2026-07-15 | Current source, Storybook, E2E, style guide, shared foundation, PRD, Epic, and stable prototype-ID inspection | artifact and implementation audit | Planned presentation scope maps to existing UI-bearing Stories plus bounded shared vault-core/API layout normalization, with no new route, payload shape, filesystem authority, note-data, auth, storage-schema, or migration work | passing design input |
| 2026-07-15 | Context7 official Lucide, Geist, and Fontsource guidance plus current package-registry checks | dependency design evidence | Named Lucide React imports are tree-shakeable; Fontsource variable packages support bundled Vite imports; current packages exist | passing design input |
| 2026-07-15 | `sdd validate dashboard --repo spaces/code/dashboard-spike --change 2026-07-14-ui-cleanup-and-reconciliation --workspace "$WORKSPACE_ROOT" --json` | deterministic structural gate | Active Change core shape before implementation; directory-only proposal references did not place affected Epics in validator scope | passed core shape with 0 errors, 0 warnings, and `epics: 0`; insufficient affected-Epic evidence |
| 2026-07-15 | `pnpm --filter @dashboard/web typecheck` | broad supporting gate | Foundation imports, Lucide components, and production UI compile under the web TypeScript contract | passed |
| 2026-07-15 | `pnpm --filter @dashboard/web test:storybook` | focused browser component gate | Existing Ready, ReadOnly, ServiceUnavailable, editor, and preview production-component stories remain accessible after the foundation change | passed; 8 tests in 3 files |
| 2026-07-15 | `pnpm exec playwright test --grep "preserves the three-pane, intermediate, and stacked responsive workbench"` | deterministic E2E | Historical evidence for the superseded stacked mobile composition; does not cover the current drawer | superseded by mobile-drawer evidence |
| 2026-07-15 | raw-color scan plus `git diff --check` | source inspection / hygiene | Raw colors remain centralized in the global token layer and the implementation diff has no whitespace errors | passed |
| 2026-07-15 | `pnpm --filter @dashboard/web test:storybook` | browser component gate | Ready, read-only, unavailable, editor/preview, no-selection, search, invalid-YAML, save-failure, and Pi state stories render through production components | passed; 16 tests in 3 files |
| 2026-07-15 | `pnpm test:e2e` and `pnpm test:e2e:write` | deterministic browser regression gates | All 32 read-only and 7 write-fixture scenarios preserve navigation, editing, persistence, responsive behavior, local fonts, focus, and reduced motion | passed |
| 2026-07-15 | `pnpm test`, `pnpm typecheck`, `pnpm build`, and `pnpm build-storybook` | broad supporting gates | Package tests, workspace contracts, production bundle, local font assets, and static Storybook remain healthy | passed; Vite reported only its non-blocking 500 kB chunk advisory |
| 2026-07-15 | fixture-backed desktop and 390px screenshot inspection before the mobile replan | rendered UI audit | Historical evidence for the original visual pass; does not establish current mobile-drawer acceptance | superseded; Taylor confirmation pending |
| 2026-07-15 | delegated implementation self-check and focused regression rerun | independent review plus deterministic browser gates | UI/accessibility, dependency/security, and artifact findings were validated and remediated; collapsed intermediate/narrow layouts and distinct hover/selected states remain sound | passed; focused responsive E2E, 16 Storybook tests, typecheck, and build rerun clean |
| 2026-07-15 | pre-review scoped `sdd validate` | deterministic structural gate | Active Change core shape parsed before independent review; it did not validate the declared affected Epics | passed core shape with 0 errors, 0 warnings, and `epics: 0`; insufficient affected-Epic evidence |
| 2026-07-15 | sidebar default/range TDD tracer and broad regression | unit, API, type, Storybook, E2E, build, and SDD gates | Missing/invalid layout values recover to 320px defaults, both sides clamp to 260-480px, and persisted resize/collapse/reload remains functional | passed; unit/API 99, Storybook 16, read-only E2E 32, write E2E 7, typecheck, build, scoped validation 0/0 |
| 2026-07-15 | visual-foundation boundary tracer and desktop before/after inspection | computed-style E2E plus rendered UI audit | Routine workbench/pane/section borders are absent while the search input retains an identifiable control boundary and functional focus treatment | passed; Storybook 16, read-only E2E 32, write E2E 7, typecheck, build, scoped validation 0/0 |
| 2026-07-15 | 800px editor geometry tracer and broad regression | computed-layout E2E plus Storybook/build gates | At a 1440px desktop with 320px sidebars, `.markdown-editor` and CodeMirror measure exactly 800px including a nonzero gutter; narrow layouts remain overflow-safe | passed; Storybook 16, read-only E2E 32, write E2E 7, build, scoped validation 0/0 |
| 2026-07-15 | stable sidebar-toggle position, icon, and motion tracers | write-fixture and computed-style E2E | Left/right toggles keep identical viewport coordinates through collapse, use matching panel open/close icon states, animate the grid track, bypass animation while pointer-resizing, and remove nonessential motion under reduced-motion preference | passed; unit/API 99, Storybook 16, read-only E2E 32, write E2E 7, typecheck, build, scoped validation 0/0 |
| 2026-07-15 | ghost sidebar-toggle appearance tracer and broad regression | computed-style E2E, Storybook, write-path E2E, build, and SDD gates | The persistent sidebar toggle has no default border or fill and its active panel icon measures 20px without reducing the control hit area | passed; Storybook 16, read-only E2E 32, write E2E 7, build, scoped validation 0/0 |
| 2026-07-15 | Lucide affordance tracers and broad regression | rendered-control E2E, Storybook, type, write-path E2E, build, and SDD gates | Markdown notes and directory entries expose the intended icons; icon-only Send and dialog Close controls retain accessible names; narrow close targets remain compact and touch-safe | passed; Storybook 16, read-only E2E 32, write E2E 7, typecheck, build, scoped validation 0/0 |
| 2026-07-15 | file-tree closed/open folder-state tracer and broad regression | nested-tree E2E, Storybook, type, write-path E2E, build, and SDD gates | A directory presents `Folder` when collapsed and `FolderOpen` when expanded without changing navigation or selected-note behavior | passed; Storybook 16, read-only E2E 32, write E2E 7, typecheck, build, scoped validation 0/0 |
| 2026-07-15 | `pnpm --filter @dashboard/web typecheck`; `test:storybook`; `build-storybook` after matched comparison stories | production-component interaction, accessibility, type, and static catalog gates | The five comparison states use the real app with deterministic fixtures and remain independently buildable for composition and screenshots | passed; 21 Storybook tests across 4 files; static catalog built and was consumed by the live UI Foundations hub and ten-image cross-app report |
| 2026-07-15 | scoped `sdd validate` after artifact-truth remediation | deterministic structural gate | The active Change and each affected Epic path declared under `Epic Actions` are in validation scope | passed; `epics: 4`, 0 errors, 12 expected `LEGACY_STORY_ID` warnings retained for referenced DASH Story IDs |
| 2026-07-15 | combined remediation worktree gates: `pnpm test`, `pnpm typecheck`, `pnpm test:storybook`, `pnpm test:e2e`, `pnpm test:e2e:write`, `pnpm build`, `pnpm build-storybook`, scoped `sdd validate`, and `git diff --check` | unit/API, type, component/a11y, browser, build, structural, and hygiene evidence | The remediated implementation and disposable fixture startup pass together; bundled Geist assets are emitted and all four affected Epics remain in validation scope | passed; unit/API 101, Storybook 21 including retained comparison work, read-only E2E 34, write E2E 7, builds/typecheck clean, `epics: 4`, 0 errors, 12 expected legacy-ID warnings; only existing chunk-size advisory |
| 2026-07-15 | exact-commit clean-worktree verification at `af37b0d` | offline install, unit/API, type, committed component/a11y, read/write browser, production/static builds, SDD validation, and diff hygiene | The committed remediation is reproducible without ignored warm state or the retained comparison catalog | passed; offline frozen install, unit/API 101, Storybook 16, read-only E2E 34, write E2E 7, typecheck and both builds clean, `epics: 4`, 0 errors, 12 expected legacy-ID warnings; only existing chunk-size advisory |
| 2026-07-15 | exact-commit clean-worktree verification and regression rereview at `4832e7e` | offline install, unit/API, type, committed component/a11y, read/write browser, production/static builds, dependency audit, SDD validation, diff/merge hygiene, and three fresh-context rereview passes | The safe fixture remediation and evidence corrections are reproducible without retained comparison work and introduce no blocking or required regression | passed; unit/API 105, Storybook 16, read-only E2E 34, write E2E 7, typecheck and both builds clean, production audit clean, `epics: 4`, 0 errors, 12 expected legacy-ID warnings, merge-tree clean; only existing chunk-size advisory |
| 2026-07-15 | scoped `sdd validate` after mobile drawer replan/design revision | deterministic structural gate | The active planned Change retains all four affected Epics and coherent lifecycle/artifact structure before implementation resumes | passed; `epics: 4`, 0 errors, 12 expected `LEGACY_STORY_ID` warnings |
| 2026-07-15 | focused mobile drawer RED/GREEN and post-remediation reruns | deterministic 390px browser and component/a11y evidence | The old stacked mobile behavior failed first; the current editor-first drawer, focus/tab behavior, accepted selection, Settings layering, Pi continuity, reduced motion, and production states pass after remediation | passed; focused E2E, web typecheck, and 28 Storybook tests |
| 2026-07-15 | final mobile-drawer apply gate wave | unit/API, type, component/a11y, read/write browser, build, dependency, structural, and hygiene evidence | The reconciled implementation and affected artifact truth pass together without backend, config, auth, or filesystem-authority changes | passed; unit/API 105, Storybook 28, read-only E2E 37, write E2E 7, typecheck and both builds clean, production audit clean, `epics: 4`, 0 errors, 12 expected legacy-ID warnings; only the existing chunk advisory |
| 2026-07-15 | intermediate overlay RED/GREEN and broad regression wave | deterministic 900px browser, unit/API, type, component/a11y, read/write browser, production/static builds, structural validation, and hygiene evidence | The old intermediate shell failed the missing-trigger tracer; the implemented left Files/right Context overlays are reachable, modal, dismissed safely, reset at breakpoints, preserve desktop/mobile behavior, and do not persist responsive state | passed; unit/API 105, Storybook 28, read-only E2E 38, write E2E 7, typecheck and both builds clean; only the existing chunk-size advisory |
| 2026-07-15 | scoped `sdd validate` after editor/concurrency replan | deterministic structural gate | The planned scope expansion, all four affected Epics, revised `DASH-004/DASH-005` truth, and apply handoff are structurally coherent before application code changes resume | passed; `epics: 4`, 0 errors, 12 expected `LEGACY_STORY_ID` warnings |
| 2026-07-15 | focused conflict-safe write RED/GREEN and orchestrator rerun | public HTTP integration, vault-core concurrency/safety tests, focused typechecks, and diff hygiene | A stale opened version cannot overwrite external content or refresh the index; successful writes return a new version; concurrent same-version writes produce one success and one conflict; atomic replacement preserves mode and cleans temporary files | passed; vault-core 58, server 51, both focused typechecks and `git diff --check` clean |

## Manual Feedback

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|
| 2026-07-15 | Preserve Dashboard's current flow, responsive behavior, navigation, and interactions; reconcile only the visual system; use Stitch as visual reference, not structural redesign | requirement refinement / scope boundary / experience direction | proposal.md, design.md, tasks.md, `docs/style-guide.md` | incorporated |
| 2026-07-15 | Set both sidebar defaults to 320px and both resize ranges to 260-480px | in-scope visual geometry refinement | design.md, tasks.md, `docs/style-guide.md`, `DASH-E001/DASH-012`, implementation and tests | incorporated; saved widths within 260-480px remain authoritative, while legacy left widths from 220-259px clamp to 260px |
| 2026-07-15 | Remove extraneous borders in accordance with the shared UI Foundations | in-scope visual hierarchy refinement | tasks.md, `docs/style-guide.md`, `DASH-E001/DASH-012`, CSS, E2E, changelog | incorporated; semantic control/state boundaries retained |
| 2026-07-15 | Make the Markdown editor 800px wide including the line-number gutter | in-scope visual geometry refinement | tasks.md, `docs/style-guide.md`, CSS, deterministic E2E | incorporated; narrow layouts remain fluid |
| 2026-07-15 | Eliminate the jarring sidebar-toggle jump and use clearer icons/motion | in-scope interaction-presentation refinement | design.md, tasks.md, `docs/style-guide.md`, `DASH-E001/DASH-012`, implementation and E2E | incorporated; behavior and persistence unchanged |
| 2026-07-15 | Replace additional generic markers, type abbreviations, and redundant compact-action text with Lucide icons | in-scope iconography refinement | tasks.md, `docs/style-guide.md`, implementation, E2E and changelog | incorporated; semantic labels remain available to assistive technology |
| 2026-07-15 | Replace file-tree toggle chevrons with closed/open folder icons | in-scope iconography refinement | tasks.md, `docs/style-guide.md`, implementation, E2E and changelog | incorporated; row interaction and accessibility semantics unchanged |
| 2026-07-15 | Remove the sidebar icon's visible button chrome and enlarge the icon | in-scope control-presentation refinement | tasks.md, `docs/style-guide.md`, CSS, deterministic E2E, changelog | incorporated; hover/focus and accessible hit target retained |
| 2026-07-15 | On mobile, replace the left sidebar with a surface that slides in from the left and add tabs for the current left- and right-sidebar content | scope expansion / responsive interaction revision | `/sdd-change --replan`; proposal.md, design.md, tasks.md, `docs/style-guide.md`; existing-Epic reconciliation and implementation | implemented as an editor-first `Files` / `Context` modal drawer at <=760px; manual confirmation pending |
| 2026-07-15 | From 761px through 1120px, keep both sidebars active but collapsed by default and expose them as slideout overlays | scope expansion / responsive access revision | `/sdd-change --replan`; proposal.md, design.md, tasks.md, `DASH-012 R4-S3/R4-S6`, implementation and deterministic E2E | implemented as independent left Files and right Context overlays with compact edge triggers, mutually exclusive ephemeral state, modal focus/dismissal, and no persisted-layout mutation; manual confirmation pending |

## Planning Updates

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|---|
| 2026-07-15 | Promoted draft contained visual tokens but no accepted outcome, Story ownership, Requirements, Scenarios, or structural boundary | in-scope refinement | Rewrote proposal/design/tasks around existing Story owners and the visual-only contract; created no new Epic or Story | `/sdd-apply` enabling dependencies, then `DASH-E001/DASH-012` R4/R4-S1-R4-S4 |
| 2026-07-15 | Post-review mobile feedback invalidated the accepted stacked narrow layout and right-sidebar hiding at <=760px | scope expansion | Returned `in_review -> proposed`; revised proposal/design/tasks and app style guide; planned `DASH-012 R4-S3` replacement plus new `R4-S5`; retained existing Epic/Story ownership and all backend/data/safety boundaries | `/sdd-apply` start with mobile drawer behavior and focused 390px TDD, then reconcile `DASH-002`, `DASH-003`, and `DASH-011` evidence |
| 2026-07-15 | Manual feedback exposed that Context remained completely inaccessible from 761px through 1120px | scope expansion | Returned `in_review -> proposed`; revised proposal/design/tasks; retained `DASH-E001/DASH-012` ownership, desktop persistence/API shape, mobile drawer, and all feature/data/safety boundaries | implemented and verified through `DASH-012 R4-S3/R4-S6` plus a deterministic 900px RED/GREEN tracer |
| 2026-07-15 | User approved convergence on the best Dashboard and Coordinator editor patterns, strongly biased toward Coordinator's architecture and interaction model | scope expansion | Returned `in_review -> proposed`; inspected both live implementations; revised proposal/design/tasks and `DASH-E001/DASH-004/DASH-005`; selected a parser-backed persistent editor plus optimistic note-write concurrency without changing Coordinator or creating a shared package | `/sdd-apply` start with `DASH-005 R3-S5/R3-S6` vault-core/API stale-version RED, then `DASH-004` parser-helper and persistent-editor RED/GREEN |

## Manual UI Confirmation

- Status: pending user
- App URL / route: `http://127.0.0.1:5175/`
- Required setup or test data: the same representative Markdown opened in Dashboard and Coordinator, covering headings, nested emphasis, code, links, quotes, rules, ordered/unordered/task lists, frontmatter, wiki links, embeds, callouts, and Dataview/plugin syntax; use a disposable write fixture for conflict/reload
- Steps for the user: compare Raw/Readable switching, active-line syntax reveal, list/task readability, toolbar/status hierarchy, keyboard save, conflict/reload recovery, long-document scrolling, and desktop/900px/390px layout; also confirm Dashboard title/YAML/Pi/sidebar context remains product-specific
- Expected result: Dashboard adopts Coordinator's strongest editor interaction model without its developer-workbench chrome or domain; exact source and view state remain stable, external edits cannot be overwritten silently, and the accepted responsive workbench remains coherent
- Feedback that would change artifacts: any desired route, pane, breakpoint, control-placement, navigation, workflow, or prototype-structure change requires replan

## Blockers / Open Questions

- Open before closeout: collect Taylor's representative Markdown desktop/900px/390px comparison and run a fresh `/sdd-review`.
- No planning question remains open. Stop and route to `/sdd-change --replan` if implementation would add autosave, a third mode, cross-repository packaging, automatic conflict merge/overwrite, persisted mode preference, new routes beyond the versioned note write contract, changed breakpoints/pane behavior, or broader product workflows.

## Closeout

- Change status: `in_progress`; implementation and apply self-check are being reconciled before transition to `in_review`
- Epic files updated: responsive truth remains current; `DASH-004` and `DASH-005` now map the implemented Raw/Readable and conflict-safe-save contract, evidence, and remaining manual gap
- Story labels/references and Requirement/Scenario IDs current: yes; no component-shaped Story added
- Implemented By maps current: yes; persistent editor, parser helper, parent lifecycle, HTTP, vault-core, Storybook, and E2E responsibilities are current
- Scenario-mapped Verified By maps current: yes for automated evidence; representative manual comparison remains pending user
- Superseded earlier Epic truth reconciled: yes
- ADR status: not required; reconsider if source versions become a public multi-client contract or cross-process write coordination is introduced
- Release communication current: yes; `CHANGELOG.md` covers responsive overlays, Raw/Readable, keyboard save, and conflict recovery
- `sdd-review` verdict: prior changes-requested review is historical and superseded for integration readiness by this replan; fresh review required
- Review record: `docs/changes/2026-07-14-ui-cleanup-and-reconciliation/review.md`; it is historical and does not cover the editor/concurrency expansion
- `review.md` findings resolved: prior findings were resolved through `4832e7e`; the record is explicitly historical and does not cover the implemented mobile drawer
- Planning updates resolved: yes; replan was validated, implementation applied, and fresh independent review remains required
- Manual UI confirmation status: pending user
- PR / merge state: local implementation branch `change/ui-cleanup-and-reconciliation`; apply handoff is not ready to merge until manual confirmation and fresh review
- Deferred scope accepted: yes
- Change moved to `docs/changes/closed/`: no
