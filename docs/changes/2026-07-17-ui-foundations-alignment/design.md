# Design: UI Foundations Alignment

## Context

Dashboard is already a production-shaped local workbench rather than a blank-slate consumer. Its current web client uses React, global semantic CSS variables, Geist fonts, Lucide icons, CodeMirror, native controls, custom modal/drawer focus behavior, MSW-backed Storybook stories, and fixture-backed Playwright coverage. The app has stronger domain behavior than the generic Foundation examples: a server-backed file tree and search, source-preserving editing, guarded autosave/conflict recovery, persisted resizable panes, responsive Files/Context overlays, note properties, and Pi chat lifecycle states.

UI Foundations is a pre-release executable reference. It provides semantic CSS roles, copyable controls, behavior-heavy primitives, workbench patterns, focused tests, and a comparison hub. Its accepted ownership model is copy and adapt: consuming applications own adopted source and do not import UI Foundations as a component package. Its current workbench examples intentionally leave data, routing, persistence, editor engines, pane persistence, and product-specific mobile navigation to consumers. Light-mode implementation is explicitly deferred there as well.

Dashboard already exposes `Application/Workbench`, `Markdown/Editor`, and `Comparison/Workbench` Storybook groups. The comparison adapter supplies the stable `desktop`, `mobile`, `file-browser`, `empty`, and `error` IDs consumed by the UI Foundations capture script at port `6006`. The stored comparison images are historical evidence, not proof of current health. The `App.stories.tsx` parser repair is integrated on `develop` at `c4cb41b`; the live index, 35 Storybook tests, static compilation, and typecheck are the verified baseline for this Change.

## Goals / Non-Goals

**Goals:**

- Align shared foundational controls, states, semantic token roles, accessibility behavior, density, and dark-mode behavior where the Foundation reference improves Dashboard.
- Preserve Dashboard-specific information architecture, filesystem transparency, editor primacy, source/write safety, PKM context, and responsive pane behavior.
- Establish clear app ownership and reference-lifecycle classifications for every materially affected pattern.
- Keep component work bounded to repeated semantic behavior rather than using alignment as a reason for broad refactoring.
- Make app-owned Storybook and cross-app comparison evidence durable enough to detect future drift.

**Non-Goals:**

- Make Dashboard visually identical to UI Foundations, Coordinator, or another application.
- Import UI Foundations as a runtime package or synchronize adopted code automatically.
- Replace Dashboard's file browser, editor, pane persistence, mobile drawer, search, properties, or Pi behavior with generic reference implementations.
- Add a light theme, theme control, new product workflow, API contract, data model, filesystem operation, or provider capability.
- Edit UI Foundations or claim a Dashboard pattern is standardized through this Change.

## Planning Interview / Story Refinement

- Scope boundary reviewed: app-owned visual and interaction foundation plus Storybook/comparison evidence; no product-flow or backend expansion.
- User decisions: preserve Dashboard identity, classify material patterns, keep app-owned Storybook coverage, participate in the comparison hub, and avoid runtime coupling or blind homogenization.
- Assumptions: the browser-history/editor Change is closed at `861cb02`, the Storybook repair is integrated at `c4cb41b`, and fixture seams remain stable.
- Deferred scope: light mode, runtime packaging, Foundation promotion, and unrelated component or CSS decomposition.
- Story boundaries challenged: alignment modifies existing user paths and cross-cutting workbench Requirements; it does not justify a new styling or component Story.
- Requirements refined: semantic control states, focus and motion, intentional dark-mode behavior, retained responsive composition, readable populated/empty/error states, and stable app-owned evidence.
- Scenario gaps considered: disabled and pending controls, empty/no-selection states, invalid YAML, search failure, autosave failure/conflict, Pi unavailable/streaming/abort, reduced motion, narrow touch targets, and comparison-story drift.
- Open questions that block implementation: none.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: modified scope

#### Story Changes

- Added: no new Story.
- Modified: `DASH-012` gains one app-wide foundational Requirement; `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, and `DASH-010` receive only the wording and evidence reconciliation required by that contract.
- Removed: none.

#### Planned Requirement R5 Under DASH-012: App-Owned Interface Foundation

The system SHALL present Dashboard's workbench through app-owned semantic controls, tokens, interaction states, and responsive behavior while preserving the existing PKM information architecture and product-specific workflows.

##### Scenario R5-S1: Operate A Foundational Control

- WHEN a user encounters a button, icon action, field, mode control, menu-like action set, tab, or dialog in a supported state
- THEN its role, accessible name, default boundary, hover or active feedback, visible keyboard focus, disabled or pending state, and action hierarchy are understandable without relying on color alone
- AND repeated control roles use the same app-owned semantic contract across the file browser, editor, Settings, recovery actions, and contextual panes.

##### Scenario R5-S2: Retain Dashboard Workbench Identity

- WHEN the aligned workbench is used on desktop, intermediate, or mobile viewports
- THEN the file browser, primary editor, properties, search, and Pi surfaces retain their current Dashboard-owned roles and state
- AND resizable desktop panes, intermediate overlays, and the mobile Files/Context drawer remain the responsive model instead of being replaced by the generic Foundation shell reflow.

##### Scenario R5-S3: Use The Intentional Dark Theme Boundary

- WHEN Dashboard renders any supported workbench or recovery state
- THEN it uses the declared dark Zinc surfaces, app-owned Steel Blue action/focus role, sparse orange editor emphasis, conventional semantic state colors, and explicit dark color-scheme behavior
- AND it does not expose an incomplete light mode or rely on browser auto-inversion.

##### Scenario R5-S4: Respect Touch And Reduced Motion

- WHEN the workbench is used at a narrow viewport or with reduced motion enabled
- THEN actionable targets retain at least a 44px effective touch area, content does not overlap or create page-level horizontal overflow, and nonessential transitions are removed without hiding state changes.

##### Implemented By

- `apps/web/src/components/{Button,IconButton,TextField,Textarea}` and `apps/web/src/styles.css` own the semantic control grammar and workbench integration.
- `apps/web/src/App.tsx` and `apps/web/src/MarkdownEditor.tsx` preserve Dashboard's product-specific workflows and editor boundary.

##### Verified By

- `apps/web/src/components/Controls.stories.tsx`, `apps/web/src/App.stories.tsx`, and `apps/web/src/MarkdownEditor.stories.tsx` cover component and integrated states.
- `apps/web/src/comparison/Workbench.stories.tsx` and `tests/e2e/dashboard-fixture.spec.ts` cover comparison, responsive, and workflow behavior.

##### Verification Gaps

- Taylor's final side-by-side visual confirmation remains pending.

#### Existing Scenario Reconciliation

- `DASH-001 R2`, `DASH-006 R1`, and `DASH-010 R1` retain directory, rename, and Settings behavior while adopting the shared field, action, dialog, focus, and disabled grammar.
- `DASH-002 R1/R4` retain Dashboard's server-backed directory tree, flat indexed-search transition, folder/file icon language, selected state, wrapping, and keyboard semantics rather than copying the simpler Foundation FileBrowser data model.
- `DASH-004 R1/R4` retain the persistent CodeMirror Source/Rendered contract and Dashboard editor metrics while adopting the useful EditorToolbar control grammar and app-owned status/action slots.
- `DASH-005 R2/R3` retain guarded autosave, Retry, Reload, Keep Editing, Discard Changes, and conflict authority while reconciling visual hierarchy and state announcements.
- `DASH-012 R1-R4` retain pane persistence, collapse/resize behavior, responsive overlays/drawer, focus trapping, and state continuity.

#### Supersedes / Reconciles

- Earlier Story, Requirement, Scenario, or boundary wording this change supersedes: wording that treats shared visual values as scattered one-off CSS rather than an app-owned semantic foundation.
- `Verified By` or `Verification Gaps` entries that must be rewritten or reclassified: current manual-acceptance gaps and Storybook/browser evidence for controls, file browsing, editing, recovery, Settings, and responsive panes.
- Closed or active Change artifacts likely to need status cleanup: none are rewritten; the closed UI cleanup and browser-history Changes remain historical.
- Manual confirmation status updates expected: `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, `DASH-010`, and `DASH-012` visual gaps become scenario-mapped evidence or remain explicit accepted gaps.

### Update Epic: DASH-E002 Typed Metadata

- Target Epic: `docs/epics/DASH-E002-typed-metadata/epic.md`
- Change Type: modified scope

#### Story Changes

- Added: none.
- Modified: `DASH-003 R1-S1`, `R1-S2`, `R2-S1`, and `R2-S2` presentation and evidence wording.
- Removed: none.

#### Observable Scenario Refinement

- WHEN a selected note has ordered YAML properties, no frontmatter, or invalid frontmatter
- THEN the Context surface uses the app-owned label/value hierarchy and semantic populated, empty, or non-color-only error treatment
- AND the selected note and exact Markdown remain available without stale metadata or a new card-heavy inspector structure.

##### Implemented By

- `apps/web/src/App.tsx`, `apps/web/src/styles.css`, and the app-owned controls render the Context surface without changing YAML ownership.

##### Verified By

- `apps/web/src/App.stories.tsx` covers populated, empty, invalid-YAML, no-selection, and responsive Context states.

##### Verification Gaps

- Taylor's final visual confirmation of Context density and hierarchy remains pending.

#### Supersedes / Reconciles

- Earlier Story, Requirement, Scenario, or boundary wording this change supersedes: no behavior is superseded; only presentation and evidence wording is refined.
- `Verified By` or `Verification Gaps` entries that must be rewritten or reclassified: current Storybook and manual visual gaps for Properties states.
- Closed or active Change artifacts likely to need status cleanup: none.
- Manual confirmation status updates expected: property density, value wrapping, empty state, and invalid-YAML clarity.

### Update Epic: DASH-E003 Relations And Discovery

- Target Epic: `docs/epics/DASH-E003-relations-and-discovery/epic.md`
- Change Type: modified scope

#### Story Changes

- Added: none.
- Modified: `DASH-009 R1-S1`, `R1-S2`, `R1-S3`, and `R4-S3` presentation and evidence wording.
- Removed: none.

#### Observable Scenario Refinement

- WHEN search is empty, loading, populated, has no results, or fails recoverably
- THEN the file-browser area keeps a stable search field and clear local result hierarchy, selection, empty copy, and non-color-only failure state
- AND clearing search returns to the richer app-owned directory tree without losing the selected note or introducing a second navigation model.

##### Implemented By

- `apps/web/src/App.tsx`, `apps/web/src/components/TextField/TextField.tsx`, and `apps/web/src/styles.css` apply the app-owned search grammar while preserving indexed-search behavior.

##### Verified By

- `apps/web/src/App.stories.tsx` covers loading, results, no-results, and error states; `tests/e2e/dashboard-fixture.spec.ts` covers navigation and responsive continuity.

##### Verification Gaps

- Taylor's final visual confirmation of search hierarchy remains pending.

#### Supersedes / Reconciles

- Earlier Story, Requirement, Scenario, or boundary wording this change supersedes: no search behavior is superseded.
- `Verified By` or `Verification Gaps` entries that must be rewritten or reclassified: search result/no-result/error presentation evidence and manual acceptance gap.
- Closed or active Change artifacts likely to need status cleanup: none.
- Manual confirmation status updates expected: result hierarchy, empty state, and error clarity.

### Update Epic: DASH-E004 LLM-Assisted Knowledge Work

- Target Epic: `docs/epics/DASH-E004-llm-assisted-knowledge-work/epic.md`
- Change Type: modified scope

#### Story Changes

- Added: none.
- Modified: `DASH-011 R2-S1`, `R2-S3`, `R3-S1`, `R3-S2`, and `R5-S2` presentation and evidence wording.
- Removed: none.

#### Observable Scenario Refinement

- WHEN Pi chat is disabled, unavailable, ready, streaming, aborted, failed, or temporarily hidden by responsive presentation
- THEN its app-specific prompt, transcript, status, and action states use the same semantic control and feedback grammar as the rest of Dashboard
- AND the editor remains visually primary, active runs and transcript state survive pane/drawer visibility changes, and unavailable provider state does not resemble an editor failure.

##### Implemented By

- `apps/web/src/App.tsx`, `apps/web/src/components/{Button,IconButton,Textarea}`, and `apps/web/src/styles.css` apply the app-owned Pi control grammar without changing provider authority.

##### Verified By

- `apps/web/src/App.stories.tsx` covers disabled, unavailable, ready, streaming, failure, and responsive Pi states; `tests/e2e/dashboard-fixture.spec.ts` covers preserved workflow behavior.

##### Verification Gaps

- Taylor's final visual confirmation of Pi hierarchy remains pending.

#### Supersedes / Reconciles

- Earlier Story, Requirement, Scenario, or boundary wording this change supersedes: no provider, context, or safety behavior is superseded.
- `Verified By` or `Verification Gaps` entries that must be rewritten or reclassified: current Storybook and manual visual gaps for Pi states.
- Closed or active Change artifacts likely to need status cleanup: none.
- Manual confirmation status updates expected: editor primacy, transcript readability, prompt ergonomics, streaming/Abort distinction, and unavailable-state clarity.

## Epic File Rules

- Preserve all legacy Dashboard Story IDs and existing local Requirement/Scenario IDs.
- Add only `DASH-012 R5` and `R5-S1` through `R5-S4`; refine existing scenarios elsewhere.
- Update `Implemented By`, scenario-mapped `Verified By`, and real `Verification Gaps` only after implementation evidence exists.
- Do not create a component, styling, Storybook, or comparison Epic/Story.
- Reconcile current scope, cross-Story concerns, modified dates, and manual gaps in every affected Epic.

## Technical Options

### Option 1: Staged App-Owned Adoption

- Summary: compare current Dashboard patterns with Foundation references, copy or adapt only useful semantic pieces, and keep product-specific behavior in existing app-owned components.
- User impact: more coherent controls and states without changing familiar workflows.
- Implementation complexity: moderate and sliceable by foundational controls, shell/editor, then contextual states.
- Reversibility: high; adopted code is local and no package contract is introduced.
- Client surfaces: Dashboard web app, Storybook, and fixture-backed browser tests.
- API / contract shape: no HTTP or data contract change.
- Frontend/backend boundary: unchanged; UI remains a consumer of current local APIs.
- Data / schema impact: none.
- Auth / security impact: no new authority; existing read-only, root, version, and provider boundaries remain mandatory.
- Testability: strong through current unit, Storybook, MSW, and Playwright seams.
- Operational risk: temporary mixed component styles if slices are left incomplete; the Change checklist and Storybook state inventory bound that risk.
- Fit with project conventions: strongest.

### Option 2: Wholesale Reference Replacement

- Summary: replace Dashboard controls and workbench patterns with direct copies of every current Foundation component.
- User impact: faster superficial consistency but likely regressions in file browsing, pane behavior, editor lifecycle, and responsive navigation.
- Implementation complexity: high because generic APIs do not own Dashboard's integration behavior.
- Reversibility: moderate after widespread replacement.
- Client surfaces: Dashboard web app.
- API / contract shape: backend APIs remain, but frontend integration would be broadly rewritten.
- Frontend/backend boundary: risk of product behavior leaking into generic wrappers.
- Data / schema impact: none.
- Auth / security impact: regression risk around dialogs, draft recovery, and provider states.
- Testability: broad regression surface.
- Operational risk: high.
- Fit with project conventions: poor because it blindly homogenizes the app.

### Option 3: Shared Runtime Package

- Summary: import UI Foundations components directly and coordinate future upgrades.
- User impact: centralized visual changes but coupled app releases and reduced identity control.
- Implementation complexity: high due to package compatibility and migration ownership.
- Reversibility: low after adoption.
- Client surfaces: Dashboard and any future consumers.
- API / contract shape: introduces a cross-repository component API.
- Frontend/backend boundary: unchanged.
- Data / schema impact: none.
- Auth / security impact: dependency and upgrade risk without product benefit.
- Testability: requires both package and consumer integration matrices.
- Operational risk: release coupling and premature standardization.
- Fit with project conventions: explicitly rejected by the Foundation ADR and user direction.

## Selected Approach

Use Option 1. Begin with a semantic-role inventory of Dashboard's current CSS and repeated native controls. Establish a bounded app-owned token and foundational-control layer that preserves Dashboard's accepted palette and geometry while adopting useful Foundation APIs and state behavior. Extract or adapt semantic controls only where repetition or accessibility complexity justifies ownership; leave CodeMirror presentation, workbench geometry, tree data/navigation, pane persistence, responsive drawers, and integration state near their existing application boundaries.

Use native controls for straightforward behavior. Treat Foundation Base UI wrappers as inspectable references, not an automatic dependency; existing Dashboard dialogs, tabs, overlays, and focus behavior stay in place unless focused tests demonstrate a real mechanics gap that copying a compatible behavior primitive resolves. Do not import from the UI Foundations repository.

Implement in capability slices: foundational tokens and controls; shell/file-browser/editor controls and recovery states; Properties/search/Pi state reconciliation; app-owned Storybook state coverage; comparison-hub verification; Epic/docs/changelog reconciliation. Preserve the five comparison story IDs and the `storybook:compare` port contract.

## Experience Design

- Applicability: required and resolved by existing accepted direction.
- Confirmed direction: retain Dashboard's dense, dark-first, file-native PKM workbench and align only the reusable foundational grammar.
- User confirmation: the user explicitly confirmed deliberate alignment, app identity preservation, classification, app-owned Storybook, comparison participation, and no runtime dependency.
- Reference artifacts: `spaces/code/dashboard-spike/docs/style-guide.md`; `spaces/ideas/dashboard/.stitch/DESIGN.md` as non-authoritative identity context; UI Foundations Storybook groups `Components/Controls`, `Components/Behavior`, and `Patterns/Workbench`; Dashboard Storybook groups `Application/Workbench`, `Markdown/Editor`, and `Comparison/Workbench`; comparison viewports `1440x900`, `390x844`, `1000x800`, and `1000x700`.

### User Flow And Information Architecture

- Desktop remains Files, editor, and Context with persisted independent sidebars.
- Intermediate widths retain separate edge-triggered Files and Context overlays.
- Mobile retains one modal supporting-panel drawer with Files and Context tabs while the editor remains persistent.
- Settings remains app-level configuration; note Properties and Pi remain note/context surfaces.
- No Foundation reference may introduce a new route, pane role, top navigation, card dashboard, or second editor model.

### Responsive Composition

- Preserve existing desktop widths and resize/collapse persistence.
- Preserve the accepted 761-1120px overlays and 760px-and-below drawer behavior.
- Keep dense desktop controls at their accepted 28/32/36px sizes while preserving 44px effective touch targets on narrow viewports.
- Prevent page-level horizontal overflow; editor-local overflow remains allowed only where existing Markdown presentation Requirements permit it.

### Component And State Contract

- Foundational controls expose semantic intent, size, disabled, pending, invalid, pressed/selected, and accessible-name behavior where applicable.
- Repeated state treatments use semantic roles for action, warning, danger, success, information, focus, selection, boundaries, surfaces, and text.
- Product-specific state machines remain authoritative: autosave and conflict, Source/Rendered editor, file selection/search, responsive pane visibility, YAML parsing, and Pi lifecycle.
- Required preview inventory includes ready, read-only, no selection, invalid YAML, search results/no-results/error, autosave failure, conflict recovery, Pi unavailable/streaming/abort, desktop, intermediate, mobile Files, mobile Context, and comparison desktop/mobile/file-browser/empty/error.

### Component Strategy

| Component Or Pattern | Strategy | Initial Owner Or Reference | Required Preview States | Follow-Up |
|---|---|---|---|---|
| Semantic tokens, Button, IconButton, TextField, and Textarea grammar | adopted reference | UI Foundations source copied/adapted into Dashboard ownership | default, hover, focus-visible, active, disabled, pending, invalid, dense, toolbar, standard, narrow touch | Keep Dashboard palette values and APIs local. |
| Settings, directory, discard, and recovery dialogs | existing application component | Dashboard's current modal and draft-safety behavior | closed, open, focus trap, Escape/cancel, pending discard, destructive confirm, focus return | Adopt semantic control styling without weakening guard behavior. |
| File tree and indexed-search navigation | existing application component | `DASH-002` and `DASH-009`; Foundation FileBrowser as comparison only | nested, collapsed/expanded, selected, long label, search loading/results/no-results/error, empty, mobile | Preserve server data, history, draft guards, folder icons, and richer state. |
| Source/Rendered editor, autosave, conflict, and title actions | application-specific | `DASH-004`, `DASH-005`, and `DASH-006`; Foundation EditorToolbar as grammar reference | Source, Rendered, dirty, saving, saved, read-only, failed, conflict, retry/reload, rename/cancel | Never move document or write authority into a generic component. |
| Properties and Pi Context surfaces | application-specific | `DASH-003` and `DASH-011` | populated, empty, invalid YAML, disabled, unavailable, ready, streaming, aborted, failed, hidden/reopened | Keep editor visually primary and state continuity intact. |
| Resizable three-pane shell plus intermediate overlays and mobile Files/Context drawer | reference candidate | Dashboard-owned `DASH-012`; compare with Foundation ThreePaneShell | expanded, collapsed, resized, intermediate Files, intermediate Context, mobile tabs, reduced motion | Record consumer evidence for a future Foundation candidate; no cross-repo edit now. |
| Shipped dark-only theme | deliberate divergence | Dashboard style guide and current Foundation dark implementation | all required states in dark mode; explicit dark color scheme | Defer light mode to a separate accepted Change. |

### Accessibility And Interaction

- Preserve semantic landmarks, labeled regions, real buttons/fields, and non-color-only state copy.
- Keep a visible 2px app-action `:focus-visible` ring with offset, distinct from hover, active, and selected states.
- Preserve dialog/drawer focus trapping, Escape and scrim dismissal, hidden-state accessibility exclusion, and focus return.
- Keep Source/Rendered pressed state, mobile tab semantics and keyboard navigation, tree expansion/selection semantics, and status announcements.
- Run WCAG-tagged Storybook accessibility checks and focused keyboard interaction tests; document optional best-practice findings separately from violations.

### Visual Direction

- Use Dashboard's current accepted dark Zinc surfaces, app-owned `#3f6f99` Steel Blue action/focus role, white filled-action foreground, sparse `#e58a3a` editor emphasis, and conventional success/warning/danger roles.
- Keep Geist Sans for interface/prose and Geist Mono for paths, source, status, and structured technical values.
- Preserve small radii, minimal structural borders, no shadows, no gradients, dense rows, and the centered document measure.
- Treat the older Stitch warm-gold palette as historical prototype context; do not reintroduce it through this alignment Change.

### Open Design Questions

- None. `/sdd-design --plan` is not required before implementation unless a fresh matched comparison reveals a material identity or responsive-direction conflict.

## Client And API Boundary

- Current clients: Dashboard's React web app and its Storybook fixture surface.
- Plausible future clients: Dashboard plugins, desktop packaging, or mobile browser surfaces that reuse product behavior but own presentation.
- Reusable product capabilities: semantic control grammar and potentially the proven responsive pane composition; neither becomes a shared package here.
- API or typed contract: app-local TypeScript component props only; existing local HTTP contracts are unchanged.
- OpenAPI plan, if HTTP-facing: not applicable because no HTTP behavior changes.
- Backend platform exposed directly to clients?: no; existing server and vault-core boundaries remain authoritative.
- Client-specific presentation or local state: all visual tokens, component state, pane state, editor state, and Storybook fixtures remain Dashboard-owned.
- Rationale: this preserves independent application releases and keeps filesystem, write, data, and provider rules outside reusable presentation components.

## Alternatives Considered

- Option: migrate all app styling to CSS Modules in one pass.
  - Why not: component-scoped modules are useful for newly bounded controls, but a wholesale migration would create churn across CodeMirror, responsive shell, and integration styles without changing accepted behavior.
- Option: copy every Base UI-backed Foundation primitive.
  - Why not: Dashboard already has verified product-specific dialog, tab, and overlay behavior; behavior dependencies should solve demonstrated gaps rather than become an alignment checklist.

## Why This Approach

It applies the Foundation where it reduces repeated decisions and strengthens accessibility, while treating Dashboard's real workflows as the higher-fidelity consumer evidence. The app remains independently releasable, current safety boundaries do not move, and Storybook/comparison evidence can expose future drift without requiring identical components or palette values.

## ADRs

- Required: no.
- ADR path: not applicable.
- Decision summary: app-owned copying and no runtime dependency already follow `spaces/code/ui-foundations/docs/adrs/2026-07-17-copy-owned-reference-components.md`; this Change introduces no new durable Dashboard architecture decision.
- Reconsider when: multiple applications require synchronized fixes to the same proven API or Dashboard adopts a broader theming architecture.

## Implementation Constraints

- Begin from the closed browser-history/editor baseline at `861cb02` and the integrated Storybook repair at `c4cb41b`; preserve both behaviors throughout implementation.
- Do not edit, import, link, or depend on UI Foundations runtime source.
- Preserve read-only enforcement, opened-root authority, versioned writes/renames, exact Markdown, URL/history behavior, parser bounds, provider isolation, and private-fixture safety.
- Keep comparison story IDs `comparison-workbench--desktop`, `--mobile`, `--file-browser`, `--empty`, and `--error` stable.
- Keep Dashboard comparison Storybook on port `6006` unless both the app command and hub configuration are intentionally reconciled in a separately authorized cross-repository Change.
- Do not claim light-mode support or Foundation standardization.
- Limit refactoring to the component and token boundaries required by the accepted scenarios.

## Verification Strategy

- Focused automated tests: semantic control APIs and state behavior; dialog/drawer focus and dismissal; mode pressed state; disabled/pending/invalid semantics; recovery-action delegation; reduced-motion and theme-contract helpers where introduced.
- Broad supporting gates: `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:storybook`, and `pnpm build-storybook`.
- Deterministic E2E: fixture-backed desktop, intermediate, and mobile workflows proving file selection/search, Source/Rendered continuity, autosave recovery, Settings, Properties, Pi, touch targets, overflow, and focus behavior remain intact.
- Storybook evidence: app-owned foundational control stories plus the complete workbench state inventory; interaction tests and WCAG-tagged accessibility checks must pass from a clean index and static build.
- Comparison evidence: run Dashboard at `6006`, Coordinator at `6007`, and the UI Foundations hub at `6008`; run the hub's existing `npm run compare:capture`; inspect fresh matched desktop, mobile, file-browser, empty, and error captures. The generated report is review evidence, not Dashboard product truth.
- Live-provider or external-service playtests: not required; deterministic Pi fixtures cover UI lifecycle, and no provider behavior changes.
- Manual UI confirmation: compare the current app with Foundation controls and fresh cross-app captures at `1440x900`, `1000x800`, `900px` intermediate width, and `390x844`; confirm identity, density, hierarchy, focus, recovery, and editor primacy.
- Debug/log inspection: verify Storybook and browser consoles are free of unhandled fixture requests, accessibility violations, private paths, and note-body leakage.

## Decisions

- Use staged app-owned adoption and preserve product-specific patterns.
- Add no new Epic or Story; add `DASH-012 R5` and reconcile existing Story truth.
- Keep dark-only runtime behavior explicit and defer light mode.
- Preserve the current comparison adapter and five hub-consumed story IDs.
- Treat Dashboard's responsive pane model as a Foundation candidate backed by consumer evidence, not a standardized dependency.
- Skip `/sdd-design --plan` because current app guidance and the confirmed outcome resolve material experience direction.

## Risks / Trade-Offs

- A staged adoption can leave mixed control APIs temporarily; capability slices and the Storybook inventory must prevent partial handoff.
- Extracting controls from a large app component can disturb integration state; focused behavior characterization must precede replacement.
- Historical comparison captures can look authoritative while stale; only fresh captures from green Storybooks count as evidence.
- Dark-only behavior remains a real deferred accessibility/preference gap, but adding an unproven light palette here would broaden scope and diverge from the current executable Foundation.
- Candidate promotion can create cross-repository scope creep; this Change records evidence only.
