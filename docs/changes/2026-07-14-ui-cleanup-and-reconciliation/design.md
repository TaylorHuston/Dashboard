# Design: UI Cleanup and Reconciliation

## Context

At replan time, Dashboard already implemented the reconciled responsive workbench and a CodeMirror-backed exact-source editor. That editor still destroyed and recreated its view when switching modes, called the richer mode `Rendered`, decorated only a narrow regex-defined subset, split mode controls from save/recovery status, and wrote without an opened-source version. The approved replan expanded this Change to converge on Coordinator's stronger single-instance and explicit-conflict interaction model while retaining Dashboard's PKM workflows and surrounding workbench.

The shared foundation now uses a darker three-level Zinc hierarchy, Geist Sans/Mono, named Lucide icons, semantic radii, a 4px spacing rhythm, explicit focus treatment, restrained motion, and consistent control/state roles. The promoted draft already recorded most of those values but did not define the user outcome, affected Stories, observable acceptance, or the boundary between visual reconciliation and structural redesign.

Rendered and deterministic inspection on 2026-07-15 confirmed that the existing desktop layout should be retained. Later user feedback superseded the intermediate hidden-Context state and the narrow stacked layout because each prevented direct access to supporting content or consumed editor space. The Dashboard Stitch workbench still supplies only visual cues for density, hierarchy, editor primacy, and quiet note context; the accepted responsive overlays come from direct user feedback rather than prototype structure.

## Goals / Non-Goals

**Goals:**

- Reconcile the existing workbench to the shared Zinc, Geist, Lucide, geometry, focus, motion, and state foundation.
- Preserve Dashboard's desktop information architecture, navigation, interactions, and safety semantics while revising intermediate and mobile supporting-pane presentation.
- Keep the editor continuously primary at or below 760px and make existing file and context surfaces available through a two-tab left-edge drawer.
- From 761px through 1120px, keep the editor primary and make Files and Context available through independent left/right modal overlays that begin closed.
- Make component states consistently readable across file browsing, editing, saving, renaming, Settings, metadata, search, sidebars, and Pi chat.
- Keep the app-owned style guide and affected Epic presentation truth aligned with the implementation.
- Establish repeatable Storybook, accessibility, responsive E2E, and manual visual evidence for the reconciled states.
- Make Readable the default daily-writing mode over one exact canonical CodeMirror document, with Raw as a first-class source mode and no third preview.
- Preserve CodeMirror view state across mode reconfiguration and add conflict-safe explicit saves through parent-injected commands.

**Non-Goals:**

- Add, remove, reorder, or relocate desktop panes, routes, data, or workflows beyond the accepted responsive overlay presentation.
- Adopt the Stitch top navigation, bottom status-bar anatomy, richer inspector, mobile routes/bottom navigation, or unimplemented product capabilities.
- Change root scoping, general filesystem authority, sidebar persistence, search semantics, title/YAML/Pi behavior, or Pi agent authority. The note read/write DTO and conflict response intentionally evolve only for optimistic concurrency.
- Add light mode, authentication UI, metadata editing, relations, backlinks, new plugins, or new LLM workflows.
- Create a new Epic or Story solely for styling.

## Planning Interview / Story Refinement

- Scope boundary reviewed: the completed visual reconciliation and mobile drawer remain accepted, while direct responsive feedback expands the Change to repair supporting-pane access from 761px through 1120px.
- User decisions: preserve the desktop workbench; at intermediate widths make both sidebars collapsed-by-default slideout overlays from their owning edges; at mobile widths retain the full-width left drawer with Files and Context tabs; use Stitch only as a visual reference; modify existing Stories rather than create a responsive-navigation Epic.
- Assumptions: current feature state and MSW/Playwright fixtures can represent the required UI states; new state is client-local intermediate overlay selection plus mobile drawer open/closed and active-tab state only.
- Deferred scope: light mode, broader shell redesign, mobile routes/bottom navigation, swipe-only gestures, new inspector content, auth/provider onboarding, and new knowledge or LLM capabilities.
- Story boundaries challenged: one cross-cutting styling Story would duplicate the UI-bearing behavior already owned by ten existing Stories, so the Change instead adds presentation clauses and evidence to those owners.
- Requirements refined: `DASH-E001/DASH-004` now owns Raw/Readable parity, exact-source presentation, active-line reveal, state continuity, unsupported syntax, long documents, and editor accessibility; `DASH-005` owns the integrated explicit-save toolbar, keyboard save, opened-source versions, conflict/reload recovery, and retained write safety; `DASH-012 R4-S3/R4-S5/R4-S6` retains responsive shell ownership.
- Scenario gaps considered: intermediate overlay access/geometry/mutual exclusion, drawer open/closed state, Files/Context tab state, focus trap and return, Escape/scrim dismissal, selection-driven close, breakpoint transitions, streaming continuity, reduced motion, touch targets, overflow, and current empty/error/read-only states all require explicit evidence.
- Open questions that block implementation: none.

The Product Brief resolves the prior default-mode mismatch: Dashboard opens eligible notes in `Readable`, while `Raw` remains immediately available. Coordinator remains a read-only implementation reference and is not a target repository for this Change.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: modified presentation plus narrow-screen access requirements and evidence; no capability or Story ownership change.

#### Story Changes

- Modified: `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, `DASH-010`, and `DASH-012`.
- Added: none.
- Removed: none.

#### Supersedes / Reconciles

- Replaces warm-token, system-font, custom-action-icon, and inconsistent component-state assumptions in the current app style guide and implementation.
- Preserves all current Requirement/Scenario IDs while revising the meaning of `DASH-012 R4-S3` and adding genuinely new `R4-S5` for mobile drawer/tab behavior plus `R4-S6` for intermediate overlay access.
- Preserves desktop and mobile implementation confidence while replacing the superseded intermediate responsive evidence.

### Update Epic: DASH-E002 Typed Metadata

- Target Epic: `docs/epics/DASH-E002-typed-metadata/epic.md`
- Change Type: modified presentation, mobile `Context` placement, and evidence for `DASH-003`; no metadata behavior change.

### Update Epic: DASH-E003 Relations And Discovery

- Target Epic: `docs/epics/DASH-E003-relations-and-discovery/epic.md`
- Change Type: modified presentation requirements and evidence for `DASH-009`; no query, indexing, or result-selection change.

### Update Epic: DASH-E004 LLM-Assisted Knowledge Work

- Target Epic: `docs/epics/DASH-E004-llm-assisted-knowledge-work/epic.md`
- Change Type: modified presentation, mobile `Context` placement, and evidence for `DASH-011`; no plugin, provider, prompt, context, or tool-authority change.

## Observable Requirement And Scenario Reconciliation

Existing Requirement and Scenario IDs remain stable. Implementation updates their text only where necessary to make these observable presentation expectations durable.

| Story | Existing Requirement / Scenarios | Observable reconciliation |
|---|---|---|
| `DASH-E001/DASH-001` | R2 / R2-S1, R2-S2; R3 / R3-S1 | Directory dialog, navigation rows, confirm/cancel actions, validation, disabled controls, and recovery messages use the shared hierarchy and visible keyboard focus without changing activation behavior. |
| `DASH-E001/DASH-002` | R1 / R1-S1; R2 / R2-S1; R4 / R4-S1, R4-S2 | Tree rows retain wrapped names, the compact marker column, `Folder` / `FolderOpen` directory states, `FileText` note markers, and 12px depth indentation; selection is tonal, keyboard focus remains independently visible, and the same browse/search surface appears under the mobile `Files` tab. |
| `DASH-E001/DASH-004` | R1-R4 | One persistent CodeMirror document provides Readable-default and Raw modes, exact source preservation, parser-backed supported presentation, active-line/selection syntax reveal, literal unsupported syntax, long-document bounds, and accessible responsive state continuity. |
| `DASH-E001/DASH-005` | R1-R4 | One integrated editor toolbar presents mode, dirty/save/read-only/conflict/error state and parent-injected Save/Reload commands; button and `Mod-s` share explicit save, stale versions return recoverable conflicts, and all existing draft/write guards remain. |
| `DASH-E001/DASH-006` | R1 / R1-S1, R1-S2; R2 / R2-S1, R2-S2, R2-S3; R4 / R4-S1, R4-S2 | Title editing, cancel, invalid, collision, and read-only states use consistent input/action/error treatment; long titles and tree names remain identifiable without horizontal overflow. |
| `DASH-E001/DASH-010` | R1 / R1-S1, R1-S2; R2 / R2-S1; R3 / R3-S1, R3-S2 | Settings keeps its existing modal flow while labels, technical values, plugin enablement, actions, disabled/read-only states, focus order, and close recovery use the shared contract; its mobile entry point remains in `Files`. |
| `DASH-E001/DASH-012` | R1 / R1-S1-R1-S3; R2 / R2-S1-R2-S3; R4 / R4-S1-R4-S6 | Pane surfaces, resize handles, rails, controls, icons, focus, touch targets, and reduced motion retain the shared foundation; both desktop sidebars default to 320px and share a 260-480px resize range; from 761-1120px ephemeral left Files and right Context overlays begin closed and remain accessible; at or below 760px the editor remains primary and a modal left-edge drawer exposes `Files` and `Context` tabs without horizontal overflow. |
| `DASH-E002/DASH-003` | R1 / R1-S1, R1-S2; R2 / R2-S1, R2-S2 | Property labels use interface typography; keys and structured values use technical typography; normal, empty, and invalid-YAML states remain distinct and readable in the desktop right pane and mobile `Context` tab. |
| `DASH-E003/DASH-009` | R1 / R1-S1-R1-S3; R3 / R3-S1, R3-S2; R4 / R4-S3 | Search input and flat result mode retain title/path/snippet anatomy while loading, selected, no-result, and recoverable error states use the shared state contract. |
| `DASH-E004/DASH-011` | R1 / R1-S3; R2 / R2-S1-R2-S3; R3 / R3-S1-R3-S5; R5 / R5-S2 | Disabled, unavailable, ready, streaming, queued, abort, and error states remain subordinate to the note and visually distinct; on mobile the same Pi surface appears under `Context`, and closing the drawer does not cancel an active run or change prompt lifecycle. |

### Planned Implementation And Evidence Map

| Stories | Current implementation surface | Planned evidence |
|---|---|---|
| `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, `DASH-010`, `DASH-012`, `DASH-003`, `DASH-009`, `DASH-011` | `apps/web/src/App.tsx`, `apps/web/src/styles.css` | Updated `Implemented By` rows after implementation; Storybook state checks, fixture-backed Playwright, contrast/focus inspection, and manual desktop/mobile confirmation mapped to the affected Scenarios. |
| Editor-specific `DASH-004`, `DASH-005` | `apps/web/src/MarkdownEditor.tsx`, parser-backed presentation helper, `App.tsx`, vault-core note operations, local HTTP note routes, associated styles | Focused helper/component tests, production Storybook interactions/accessibility, deterministic mode/save/conflict/reload E2E, and manual Dashboard/Coordinator comparison. Remove the second preview surface when it has no production responsibility. |
| Shared workbench states | `apps/web/src/App.stories.tsx`, `apps/web/src/storyFixtures.ts`, `tests/e2e/dashboard-fixture.spec.ts` | Preserve Ready, ReadOnly, and ServiceUnavailable; add mobile drawer closed, Files open, Context open, no-selection, YAML-error, Pi-unavailable/streaming, breakpoint-transition, and reduced-motion states. |

## Epic File Rules

- Do not create a new Epic or Story for the visual system.
- Preserve legacy Story IDs and existing Scenario IDs where their behavior remains recognizable; add only the new editor and conflict Scenarios required for genuinely new observable behavior.
- Update presentation clauses, narrow responsive access behavior, implementation maps, verification maps, and real gaps affected by the revision.
- Keep unrelated feature logic, persistence authority, and safety semantics unchanged; evolve only the note read/write version contract and conflict state transition described by this replan.

## Technical Options

### Option 1: Token-First Reconciliation In Place

- Summary: replace the global token layer, self-host Geist variable fonts, adopt named Lucide React icons, and reconcile existing component selectors/states without restructuring the app.
- User impact: coherent visual system with no workflow change.
- Implementation complexity: moderate, primarily browser presentation plus bounded shared vault-core layout normalization and supporting evidence/docs.
- Reversibility: high; tokens and icon/font dependencies can be changed independently of product behavior.
- Client surfaces: Dashboard web client plus the shared vault-core layout-config helper consumed by the existing local API.
- API / contract shape: existing routes and payload shape unchanged; default and clamped width values intentionally change to the accepted 320px / 260-480px policy.
- Frontend/backend boundary: unchanged.
- Data / schema impact: no schema change; existing `.dashboard/config.json` layout values are normalized under the new bounds, including legacy left widths from 220-259px clamping to 260px.
- Auth / security impact: none; fonts are bundled and no external font request is introduced.
- Testability: strong through Storybook, accessibility checks, deterministic Playwright, and manual screenshots.
- Operational risk: low; main risk is visual regression or state contrast loss.
- Fit with project conventions: strongest.

### Option 2: Adopt The Stitch Workbench Structure

- Summary: use the prototype's top navigation, status bar, inspector composition, and narrow-screen navigation model as the implementation target.
- User impact: substantial workflow and information-architecture change.
- Implementation complexity: high and behavior-bearing.
- Reversibility: moderate.
- Client surfaces: Dashboard web client and potentially new state/API presentation needs.
- API / contract shape: potentially expanded.
- Frontend/backend boundary: may change as unimplemented inspector data is introduced.
- Data / schema impact: possible for relations/backlinks not yet implemented.
- Auth / security impact: possible if prototype provider states are adopted.
- Testability: requires new Requirements and Scenarios beyond cleanup.
- Operational risk: high scope drift.
- Fit with project conventions: weak for this Change.

### Option 3: CSS-Only Restyle Without Font Or Icon Dependencies

- Summary: keep system fonts and custom inline SVGs while changing colors and spacing.
- User impact: partial reconciliation with persistent typography and icon drift.
- Implementation complexity: lowest.
- Reversibility: high.
- Client surfaces: Dashboard web client only.
- API / contract shape: unchanged.
- Frontend/backend boundary: unchanged.
- Data / schema impact: none.
- Auth / security impact: none.
- Testability: good but cannot prove the confirmed Geist/Lucide direction.
- Operational risk: low implementation risk, high design incompleteness risk.
- Fit with project conventions: insufficient.

### Mobile Revision Option A: Overlay Drawer With Files And Context Tabs

- Summary: below the existing 760px breakpoint, keep the editor in the page and move the existing left/right supporting surfaces into one modal drawer that slides from the left.
- User impact: the editor no longer shifts below a stacked browser, and mobile users can reach both file navigation and note context without a route change.
- Implementation complexity: moderate; requires client-local breakpoint, drawer, tab, focus, and dismissal state plus reuse of existing content surfaces.
- Reversibility: high; desktop layout, APIs, persistence, and feature state stay unchanged.
- Testability: strong through production-component stories and deterministic mobile E2E.
- Fit with user feedback: direct match; selected.

### Mobile Revision Option B: Keep The Stacked File Browser

- Summary: retain the current 34vh file-browser region above the editor and continue hiding the right sidebar.
- User impact: lowest implementation risk, but the editor remains displaced and Properties/Pi remain inaccessible on mobile.
- Fit with user feedback: rejected; this is the behavior the revision replaces.

### Mobile Revision Option C: Mobile Routes Or Bottom Navigation

- Summary: create separate full-screen destinations or persistent bottom navigation for Files, Editor, and Context.
- User impact: clearer full-screen destinations but a larger navigation and history model change.
- Implementation complexity: high; requires new routing/navigation Requirements and broader manual acceptance.
- Fit with user feedback: unnecessarily structural; deferred.

## Selected Approach

Retain completed Option 1 and Mobile Revision Option A, then add the accepted intermediate overlay revision. The Zinc/Geist/Lucide foundation, desktop sidebars, and current feature surfaces remain the baseline. From 761px through 1120px, render the editor as the persistent region with compact left/right edge triggers for independent Files and Context modal overlays. At or below 760px, retain the full-width combined left drawer with `Files` and `Context` tabs.

Retain existing feature state, event handlers, responsive breakpoints, layout persistence mechanism and root scoping, and API calls. The existing layout route and payload remain stable while desktop defaults and clamp policy remain 320px and 260-480px. Intermediate overlay selection and mobile drawer open/active-tab state are ephemeral browser state. Only one intermediate overlay opens at a time; reload and breakpoint transitions close it. Mobile first open defaults to `Files`, later opens restore the last tab during the current page session, and reload resets to `Files`. Do not persist responsive presentation state to `.dashboard/config.json`.

Reuse the existing file/search/Settings and Properties/Pi render surfaces rather than cloning interactive DOM. At any viewport, each labeled control and form field must mount in only one active container so IDs, focus order, live regions, and streaming state are not duplicated. Breakpoint transitions close responsive overlays without writing desktop layout state. Selecting a file/search result closes the Files overlay or mobile drawer and returns the user to the editor; opening Settings closes the owning responsive overlay before presenting the existing modal. Closing Context while Pi is streaming hides presentation only and does not abort the run.

## Editor Convergence Replan

### Replan-Time Implementation Comparison

| Concern | Dashboard at replan time | Coordinator reference at replan time | Selected Dashboard direction |
|---|---|---|---|
| Canonical draft | One controlled Markdown string, but mode-specific React keys recreate the editor | One controlled Markdown string | Keep one exact controlled draft and one CodeMirror instance per opened note identity. |
| Mode change | Recreates `EditorView`, losing view-local history, selection, focus, and scroll | Reconfigures mode and editability with CodeMirror `Compartment` | Adopt compartment reconfiguration; never remount for a presentation-only mode change. |
| Readable syntax | Regex-led headings, strong, inline code, bullets, and tasks | Broader regex-led headings, emphasis, code, links, fences, lists, tasks, quotes, and rules with active-line reveal | Use the Markdown syntax tree for supported CommonMark boundaries and narrow lexical helpers only for task markers and literal Obsidian/plugin guards. |
| Toolbar | Mode group and save/status are separate App-owned regions | Editor toolbar receives parent-injected save/reload commands and status | Use one Dashboard-owned editor toolbar with parent-injected commands and no filesystem/fetch authority. |
| Save safety | Explicit path/content write; no opened-source version | Explicit expected-version save with HTTP 409 conflict and reload recovery | Add exact-content source versions, stale-write rejection, retained drafts, and confirmed reload/discard recovery. |
| Secondary renderer | `MarkdownPreview` plus `react-markdown`/`remark-gfm` remain primarily for empty/legacy preview states | None | Remove the second renderer and dependencies unless apply finds a real production path that cannot be served by the single CodeMirror surface. |

### Parser-Backed Versus Regex-Led Presentation

**Option A - expand the current regex decorator:** simple and locally familiar, but nested emphasis, escaped delimiters, link boundaries, ordered lists, fenced regions, and overlapping tokens become increasingly fragile. It also duplicates parsing already performed by `@codemirror/lang-markdown`.

**Option B - make the CodeMirror Markdown syntax tree authoritative:** materially improves standard Markdown boundary correctness and gives stable node ranges for headings, emphasis/strong, inline/fenced code, links, blockquotes, rules, and ordered/unordered list marks. The default grammar does not fully distinguish task markers and may partially parse wiki/embed forms as ordinary links, so using it blindly could hide unsupported source.

**Selected - bounded parser-backed hybrid:** traverse `syntaxTree(view.state)` for supported CommonMark nodes within visible and active ranges. Apply line-level recognition only for task checkbox markers/widgets and lexical guards that keep wiki links, embeds, callouts, Dataview/plugin blocks, HTML, and other unsupported syntax literal. Do not add a second Markdown parser or expand general-purpose regex parsing. Extract the decoration-range policy into pure testable helpers so nested/escaped/unsupported cases can be characterized without a browser.

### Editor Component And State Boundary

- `MarkdownEditor` owns the single `EditorView`, `Raw` / `Readable` local presentation state, mode and editability compartments, syntax decorations, accessible editor labeling, and the integrated toolbar presentation.
- The parent owns selected note identity, exact draft, opened/saved baseline, source version, dirty calculation, read-only state, save/conflict/error lifecycle, navigation guards, title rename coordination, and HTTP commands.
- The editor receives `value`, `onChange`, status/message, read-only/savable flags, and parent-injected `onSave` / `onReload` commands. It receives no path resolution, fetch, filesystem, index, Pi, or vault authority.
- One editor instance persists for the active note. A mode change reconfigures compartments only. A different selected note is a new source identity and may intentionally reset editor history so undo cannot cross note boundaries.
- External parent value replacement after an accepted reload or successful save updates the existing document deliberately; it must not fire a false dirty change. Mode changes must not dispatch document changes.

### Raw And Readable Interaction Contract

- Eligible notes open in `Readable`, matching the Dashboard Product Brief. `Raw` remains one action away and exposes every source character.
- `Readable` visually interprets headings, emphasis, strong text, inline and fenced code, ordinary links, blockquotes, horizontal rules, ordered/unordered lists, and task lists away from the caret.
- Every line touched by a caret or selection reveals its exact Markdown syntax. Multi-line selections reveal every intersected line. Moving the selection recomputes presentation without changing the document or history.
- Readable bullets and task markers are presentation widgets only; activating or editing their line restores exact `-`, `*`, `+`, numeric, and `[ ]` / `[x]` source. This Change does not add click-to-toggle behavior.
- Unsupported Obsidian and plugin syntax remains literal and editable in both modes. No decoration may reinterpret a partial wiki link, embed, callout, Dataview/query block, HTML block, diagram, or unknown extension as a supported construct.
- Mode switches preserve the exact draft, undo/redo history, selection ranges, caret, focus state, scroll position, dirty state, save/conflict/error state, selected note, YAML context, and Pi context. They do not save, reload, normalize, parse into a second document, or send content externally.
- Long documents decorate visible ranges plus active selections, avoid whole-document decoration churn on cursor movement, wrap safely, and retain the centered approximately 800px document measure including the gutter.

### Integrated Toolbar And Save Lifecycle

- One toolbar immediately above CodeMirror contains the named `Raw` / `Readable` pressed-state group, concise dirty/saving/saved/read-only/conflict/error status, explicit recovery action when applicable, and the primary Save action.
- `Cmd+S` / `Ctrl+S` and the Save button invoke the same parent command. Both are inert when clean, saving, read-only, or no note is selected. The key binding prevents the browser save dialog but never bypasses the parent guard.
- Saving remains explicit. No debounce, blur save, mode-switch save, navigation save, or autosave is introduced.
- Conflict and save errors retain the exact local draft and current editor/view state. Conflict copy is non-color-only and stale overwrite is unavailable.
- `Reload source` is a destructive recovery command only while a local draft exists: confirm discard, re-read the canonical note, replace draft/baseline/version together, clear conflict/error state, and retain the selected note/workbench context. Cancel keeps the draft untouched.

### Optimistic Concurrency Contract

- Add an opaque `version` to `MarkdownNote`, derived from the exact UTF-8 Markdown content (SHA-256 is the selected app-local representation).
- `GET /api/notes/read` returns the version that becomes the opened source baseline. `PUT /api/notes/write` requires `{ path, content, expectedVersion }`.
- Vault-core serializes same-path save/rename operations within the process, re-reads the current content under that lock, rejects a mismatched version, and uses a same-directory temporary file plus a second version check immediately before atomic replacement. Existing root confinement, symlink rejection, UTF-8 source fidelity, permissions, and read-only HTTP enforcement remain mandatory. Arbitrary external editors do not honor Dashboard's lock, and POSIX filesystems provide no portable cross-process conditional rename; a write landing in the final compare/rename interval remains a documented residual race rather than an overstated atomic-CAS guarantee.
- A version mismatch maps to HTTP `409` with stable code `note_version_conflict`, the expected version, and current version. It does not return or overwrite canonical content and does not refresh the index as if a save succeeded.
- A successful save returns the saved note with its new version, updates the browser baseline, and refreshes the derived index through the existing API hook.
- If title rename occurs while a draft is dirty, preserve the draft's opened source version across the path change so an external edit cannot become silently accepted merely because rename returned a newer note DTO. A clean rename may adopt the returned current content/version.

### Dependency Reassessment

- `@codemirror/lang-markdown`, `codemirror`, `@codemirror/view`, and direct `@codemirror/state` / `@codemirror/language` imports remain app-local editor dependencies as needed for compartments and syntax-tree traversal.
- Applied outcome: production-reference inspection found no remaining responsibility, so `MarkdownPreview.tsx`, its stories/styles, `react-markdown`, and `remark-gfm` were removed; no-selection now uses a lightweight single-editor empty state.
- Do not create a Dashboard/Coordinator package. Coordinator source is comparison evidence only.

### Verification Plan

- Focused helpers/components: parser-range tests for nested/escaped supported syntax, ordered/unordered/task markers, fenced regions, unsupported Obsidian/plugin guards, active-line/selection reveal, and decoration bounds; component tests for persistent view identity, mode continuity, undo, selection/focus/scroll, keyboard save, read-only, conflict, reload, and long-document behavior.
- Vault-core/API: exact version stability, successful compare-and-save, stale and concurrent save rejection, atomic replacement cleanup, root/symlink/read-only enforcement, stable 409 response, and no index-success path after conflict.
- Storybook: Raw, Readable, active syntax reveal, full supported syntax, unsupported syntax, dirty, saving, saved, read-only, conflict, recoverable error, long document, no selection, desktop, 900px, and 390px interaction/accessibility states using production components.
- Deterministic E2E: Readable-default open; exact source and view-state preservation across Raw/Readable switches; button and `Mod-s` save parity; external fixture edit followed by 409; retained draft; canceled and accepted reload; read-only blocking; dirty navigation guards; title rename/version safety; YAML/search/Pi/sidebar regressions.
- Broad gates: `pnpm test`, `pnpm typecheck`, `pnpm test:storybook`, `pnpm test:e2e`, `pnpm test:e2e:write`, `pnpm build`, `pnpm build-storybook`, dependency audit when packages change, scoped SDD validation, and diff hygiene.
- Manual comparison: open the same representative Markdown in Dashboard and Coordinator and compare mode switching, active syntax reveal, list/task readability, toolbar hierarchy, keyboard save, conflict/reload recovery, long-document scrolling, and narrow layout. Dashboard should retain its centered document, title/YAML/Pi/sidebar context and need not copy Coordinator chrome.

## Client And API Boundary

- Current clients: Dashboard Vite React web client backed by the existing local Node API.
- Plausible future clients: another Dashboard client may eventually consume versioned note reads/writes, but no additional client is implemented here.
- Reusable product capabilities: existing directory browsing, editing, metadata, search, sidebars, Settings, and Pi chat workflows remain reusable; only responsive presentation containers change.
- API or typed contract: sidebar routes remain unchanged; `MarkdownNote` gains opaque `version`, note write requires `expectedVersion`, and stale writes return stable HTTP 409 conflict fields.
- OpenAPI plan, if HTTP-facing: update the existing app-local typed/documented note contract during apply; a standalone OpenAPI artifact remains deferred unless Dashboard formalizes this API for additional clients.
- Backend platform exposed directly to clients?: no; the browser continues through the local API and the editor component receives injected commands rather than transport authority.
- Client-specific presentation or local state: CSS tokens, bundled fonts, icon components, existing root-scoped desktop layout values, ephemeral intermediate overlay selection, and mobile drawer open/active-tab state.
- Rationale: the revised responsive access patterns do not require new backend authority, routes, payloads, schema, or persisted config; they reuse the same browser-owned feature state in different presentation containers.

## Alternatives Considered

- Structural prototype adoption:
  - Why not: the accepted drawer is deliberately bounded to current content; adopting the prototype's broader shell would still change flows and require additional product Requirements.
- CSS-only partial restyle:
  - Why not: it contradicts the confirmed Geist and Lucide direction and would leave known drift unresolved.
- Permanent stacked mobile browser:
  - Why not: it displaces the editor and prevents mobile access to current right-sidebar content.
- Separate mobile routes or bottom navigation:
  - Why not: it expands navigation/history semantics beyond the requested slide-in two-tab surface.

## Why This Approach

The current app has the correct feature and desktop product shape. Bounded intermediate and mobile overlays keep the editor primary, make both supporting surfaces reachable, and avoid new routes, persistence, backend work, or duplicated capability state. This is the smallest design that directly satisfies the revised user feedback and remains practical to verify through Storybook and Playwright.

## Experience Design

- Applicability: required.
- Confirmed direction: **Preserve The Workbench; Keep Responsive Editing Primary** — retain the accepted desktop shell and visual foundation, expose both intermediate supporting panes as opposite-edge overlays, and use a full-width left-edge `Files` / `Context` drawer on mobile.
- User confirmation: 2026-07-15; the user retained the existing workbench overall, revised the mobile left sidebar into a slide-in two-tab surface, and then selected collapsed-by-default intermediate overlays for both supporting sidebars.
- Reference artifacts: `docs/style-guide.md`; Dashboard Stitch project `projects/9409162749108374739`, design system `assets/c1c7d650535844b293325040175e01d8`, and screen `0d0280858a384ab5ab1a23d4741bcd43` as visual reference only; Taylor UI Foundations dark asset `assets/65a071701fc24ebeaf695d1a226d5c36` as the shared mode reference.

### User Flow And Information Architecture

- Preserve the desktop file-browser -> selected-note editor -> note-context reading order.
- At intermediate widths, keep the editor continuously present while compact opposite-edge triggers open either Files from the left or Context from the right.
- On mobile, keep the selected-note editor continuously present. A single persistent trigger opens the supporting drawer; `Files` contains Dashboard/Settings, search, refresh, and the current tree/results; `Context` contains Properties followed by enabled Pi chat.
- First drawer open defaults to `Files`; later opens restore the last selected tab during the current page session. Reload resets to `Files`.
- Selecting a file or search result closes the drawer and reveals the selected note. Opening Settings closes the drawer before the existing Settings dialog opens.
- Closing the drawer preserves search input, expanded folders, selected note, Properties state, chat transcript, and any active Pi stream; it changes visibility only.
- Preserve directory selection, search, Raw/Readable switching, explicit save, rename, desktop sidebar resize/collapse, properties, and Pi chat behavior.
- Do not add prototype navigation, commands, inspector sections, status-bar fields, or routes.
- Keep the editor visually primary and Pi chat subordinate to selected-note work.

### Responsive Composition

- Standard desktop: preserve the current constrained left pane, flexible editor, and constrained right pane, including user-resized widths and collapsed rails.
- From 761px through 1120px: show compact left Files and right Context edge triggers; keep both panels out of document flow until invoked, slide them from their owning edges at the saved/default desktop width bounded by the viewport, and allow only one modal overlay at a time.
- At or below the existing 760px breakpoint: remove the file browser from document flow, keep the editor as the persistent one-track surface, and expose a full-height modal drawer from the left.
- Size the drawer to the full viewport width so Files and Context have the complete mobile canvas; retain the scrim as a transition-state dismissal layer plus the explicit close action and `Escape`.
- Drawer closed: translate fully off-canvas and remove its contents from keyboard/screen-reader interaction. Drawer open: place it above the editor with a subdued canvas scrim; do not resize or horizontally shift the editor.
- Preserve existing no-horizontal-overflow, wrapped-name, 44px narrow-screen targets, dialog stacking, and status-row stacking. Settings/directory dialogs remain above the drawer layer.
- At 761-1120px, responsive overlay open/closed state is presentation-only and must not mutate saved desktop collapse or width preferences.

### Component And State Contract

- Surfaces: `#09090B` canvas; `#18181B` persistent primary work surfaces; `#27272A` raised, selected, interactive, and overlay surfaces. Use borders only for controls or same-tone boundaries that need separation; use no shadows.
- Typography: Geist Sans for interface labels and prose; Geist Mono for paths, IDs, code, timestamps, structured values, debug output, and technical metadata.
- Geometry: 4px rhythm; 2px rows, 4px controls/inputs, maximum 6px dialogs; 28px dense rows, 32px icon/toolbar controls, 36px standard inputs/buttons; preserve 44px touch hit areas.
- File tree: preserve 28px desktop row minimum, `4px 6px` row padding, 18px marker column, 5px internal gap, 12px depth indentation, wrapped labels, `Folder` / `FolderOpen` directory states, `FileText` note markers, and tonal selected state.
- Search: preserve 36px input, 12px input-to-results spacing, flat result mode, and title/path/snippet anatomy.
- Mobile drawer: one header row with the accessible drawer title and close action, followed by a two-item tablist. `Files` is first; `Context` is second. Each tab panel scrolls independently within the remaining drawer height.
- Drawer states: closed, opening, open-Files, open-Context, dismissing, breakpoint-closed, and reduced-motion-immediate. Tab panels retain the current loading, empty, selected, error, invalid-YAML, disabled, unavailable, streaming, and complete states of their content.
- State hierarchy: normal, hover, active/pressed, selected, keyboard focus, disabled/read-only, loading/saving/streaming, success/saved, warning/dirty, error/failure, empty/no-result, and unavailable states must remain distinguishable by text, icon/shape, or control semantics as well as color.
- Icons: use named Lucide imports for familiar settings, refresh, collapse/expand, close, save, abort, and disclosure actions; use `Folder` / `FolderOpen` for directory state and `FileText` for Markdown-note markers. Preserve the marker column, hierarchy, wrapping, row interaction, and accessible labels; reserve bespoke markers for future domain semantics that generic icons cannot express.

### Accessibility And Interaction

- Use a 2px shared Deep Steel Blue (`#3F6F99`) `:focus-visible` ring with 2px offset; focus must remain distinct from selection and active state.
- Preserve accessible names on every icon-only control; decorative icons remain hidden from assistive technology.
- Keep normal text at 4.5:1 and meaningful boundaries/icons at 3:1 or better against adjacent surfaces.
- Preserve keyboard operation and focus return for Settings and directory dialogs, tree disclosure, mode switching, sidebars, save, rename, and Pi chat.
- Treat the mobile drawer as a modal dialog with an accessible name. While open, trap focus within it, make the editor/background inert, close on the explicit close action, `Escape`, or scrim activation, and return focus to the mobile drawer trigger.
- Treat each intermediate overlay as a named modal dialog with the same inert-background, focus-trap, explicit-close, `Escape`, scrim-dismissal, and owning-trigger focus-return behavior; only one intermediate overlay may be open.
- Use real `tablist`, `tab`, and `tabpanel` semantics. Left/Right arrows move and activate the adjacent tab; Home/End move to the first/last tab. Hidden panels are removed from sequential focus and the accessibility tree.
- After file or search-result activation closes the drawer, move focus to the selected note title when practical; if no selected note title exists, return focus to the drawer trigger.
- Use 150ms direct-control/tab transitions and a 200ms ease-out drawer transform/scrim fade. Reduced motion opens and closes immediately without a slide or fade.
- Do not require swipe gestures. Pointer/touch users use the trigger, close action, tabs, and scrim; keyboard and assistive-technology users receive equivalent operation.
- Do not rely on hover or color alone for any required state.

### Visual Direction

- Dark, precise, and utilitarian rather than warm, decorative, or SaaS-like.
- Neutral Zinc surfaces dominate; shared Deep Steel Blue (`#3F6F99`) carries action/focus/information, and filled blue controls use semantic white foregrounds; Burnished Orange appears only as sparse attention or identity detail. Success, warning, and danger keep their existing semantic colors.
- Preserve Dashboard's compact file-native feel, flat panels, document-like editor, and restrained markers.
- Use the Stitch reference for density, quiet hierarchy, and editor primacy only; do not copy its drawer anatomy or unimplemented content.

### Open Design Questions

- None. The user confirmed the intermediate overlay sides, mobile drawer side, tab count, and content ownership. Light mode, swipe gestures, mobile routes/bottom navigation, and broader structural prototype ideas are explicitly deferred.

## ADRs

- Required: no.
- ADR path: not applicable.
- Decision summary: retain the app-local visual and responsive architecture, converge the editor on one persistent CodeMirror source surface, and add opaque content-version optimistic concurrency at the existing local note boundary without changing filesystem authority or creating a shared package.
- Reconsider when: source versions become a public multi-client protocol, writes require cross-process coordination or merging, Dashboard adds theming or mobile routes, or a cross-product component package becomes an explicit product decision.

## Implementation Constraints

- Keep existing route paths, product workflows, desktop pane order, breakpoints, resize/collapse persistence, and root scoping. The only approved API-contract expansion is the opaque note version on reads/successful writes, required `expectedVersion` on note writes, and stable stale-write conflict response; the accepted 320px defaults and 260-480px normalization bounds remain intentional.
- From 761px through 1120px, mount each supporting surface in its owning modal overlay, keep only one overlay open, and close responsive presentation state without writing persisted desktop layout.
- At or below 760px, mount file and context content in one mobile drawer rather than duplicating hidden desktop forms, IDs, live regions, or Pi state. Breakpoint transitions must close the drawer without persisting or overwriting desktop sidebar state.
- Keep drawer open/closed and active-tab state ephemeral. Do not add it to `.dashboard/config.json`, the layout API, or vault-core.
- Preserve current file/search/Settings and Properties/Pi content ownership. Do not make the drawer a new route, plugin host, data boundary, or feature state owner.
- Preserve all existing filesystem confinement, symlink, permission, UTF-8, and read-only protections while strengthening note writes with same-path optimistic concurrency and atomic replacement.
- Use semantic tokens in component CSS; raw colors belong only in the global token layer or documented exceptional state rules.
- Bundle fonts locally through Fontsource; do not add runtime font-CDN requests.
- Use named Lucide imports, not a dynamic icon loader or whole-library import.
- Preserve text or `aria-label` on icon-only controls and hide decorative icons from assistive technology.
- Do not rewrite the app into a new styling architecture as part of visual cleanup; reconcile the existing CSS in bounded slices.
- Preserve the file-tree marker column, hierarchy, wrapped labels, whole-row interaction, and accessible names while using accepted Lucide `FileText`, `Folder`, and `FolderOpen` states; reserve bespoke markers for future domain semantics.
- Keep Storybook fixture-only and Playwright fixture-scoped; do not use the real vault for automated visual verification.

## Verification Strategy

- Focused automated tests:
  - Storybook interaction/accessibility checks for Ready, ReadOnly, ServiceUnavailable, Raw/Readable editor/no-selection states, and added representative state fixtures.
  - Add production-component mobile states for drawer closed, Files open, Context open, invalid YAML, no selection, Pi unavailable, and Pi streaming.
  - Targeted assertions for dialog/tab semantics, accessible names, selected tab, focus trap/return, hidden-panel inertness, pressed/disabled states, focus visibility hooks, and state copy.
- Broad supporting gates:
  - `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:storybook`, and `pnpm build-storybook`.
- Deterministic E2E:
  - `pnpm test:e2e` for read-only fixture workflows and responsive behavior, including 390px drawer geometry, Files/Context switching, file selection close, Settings layering, Properties/Pi access, streaming continuity, Escape/scrim dismissal, breakpoint close, reduced motion, touch targets, and no overflow.
  - Include a deterministic 900px tracer for opposite-edge intermediate geometry, modal focus/inertness, explicit/Escape/scrim dismissal, mutual exclusion, breakpoint reset, and absence of layout persistence writes.
  - `pnpm test:e2e:write` only for existing fixture-scoped save, rename, and persisted-layout regressions when those surfaces change.
- Live-provider or external-service playtests:
  - Not required; Pi state presentation uses deterministic fake/unavailable fixtures.
- Manual UI confirmation:
  - Required at desktop for ready, read-only, no-selection, search, Settings/directory dialog, property, save-state, and Pi-state surfaces.
  - Required at 900px for compact edge triggers, left/right slide direction, reachability, modal focus/dismissal, editor primacy, and practical overlay width.
  - Required at 390px for drawer trigger, slide/scrim feel, Files/Context tabs, selection-driven close, Settings/dialog stacking, Properties/Pi states, focus return, touch targets, and overflow behavior.
  - Confirm editor primacy, hierarchy, density, focus visibility, state distinction, long-name wrapping, and absence of horizontal overflow.
- Debug/log inspection:
  - Browser console should contain no new errors; no private note bodies or runtime state should appear in durable evidence.

## Decisions

- Modify existing UI-bearing Stories; create no styling Epic or Story.
- Preserve desktop information architecture, navigation, interactions, route/payload shapes, and layout persistence mechanism while applying the accepted sidebar default/bounds normalization.
- From 761px through 1120px, expose Files and Context through independent left/right overlays with compact edge triggers and ephemeral mutually exclusive open state.
- Replace only the <=760px stacked browser with an editor-first left drawer using `Files` and `Context` tabs; keep drawer state ephemeral and current feature state authoritative.
- Use the shared Zinc/Geist/Lucide foundation with Steel Blue action/focus and sparse Burnished Orange emphasis.
- Keep Dashboard-specific file-tree density, wrapping, markers, selected state, and flat search results.
- Treat the Dashboard Stitch workbench as visual reference only.
- Require Storybook, fixture-backed responsive E2E, accessibility/contrast checks, and manual desktop/mobile confirmation.

## Risks / Trade-Offs

- Cross-cutting token changes can regress low-visibility states even when primary screens look correct; mitigate with explicit state fixtures and contrast checks.
- Adding font and icon dependencies increases the browser package surface slightly; mitigate with self-hosted variable font packages and named tree-shakeable icon imports.
- Existing custom CSS is broad, so an all-at-once rewrite would be hard to review; implement foundation and component states in bounded slices.
- The expanded editor work can invite incidental shell or API cleanup; treat any route beyond the versioned note read/write contract, tablet/desktop pane, breakpoint, persisted-layout, unrelated control-placement, or feature-workflow change as a new stop condition requiring replan.
- A modal drawer can lose focus, leave hidden controls reachable, or duplicate IDs/state when content is rendered twice; mitigate with one active mount per surface, tab/dialog semantics, inert background, focus trap/return, and deterministic accessibility checks.
- Closing the drawer during an active Pi stream could accidentally abort or remount the session; keep chat state above the responsive container and verify continuity through close/reopen.
- Responsive overlays can accidentally overwrite persisted desktop collapse state or duplicate feature DOM; keep their state ephemeral, render each feature surface once, and verify breakpoint transitions make no layout PUT.

## Design Updates

| Date | Feedback / Discovery | Preserve | Change | Non-Goals | Status |
|---|---|---|---|---|---|
| 2026-07-15 | Post-review user feedback: replace the mobile left sidebar with a left-sliding surface and provide tabs for current left- and right-sidebar content. | Desktop three-pane and then-current intermediate two-pane layouts; editor, file, Properties, Pi, Settings, routes, APIs, persistence, and safety behavior; accepted visual foundation. | At <=760px, make the editor persistent and move existing support surfaces into a modal left drawer with `Files` and `Context` tabs, accessible dismissal/focus behavior, and ephemeral tab/open state. | No routes, bottom navigation, swipe-only behavior, new inspector content, or backend/config changes. | implemented; intermediate behavior later revised by the following design update |
| 2026-07-15 | User confirmed that the 761-1120px hidden-Context state is unacceptable and selected collapsed-by-default slideout overlays for both sidebars. | Desktop three-pane behavior; full-width combined mobile drawer; Files, Context, editor, routes, APIs, persisted layout, and safety behavior. | From 761-1120px, compact edge triggers open mutually exclusive left Files and right Context modal overlays without changing saved desktop layout state. | No new routes, persistent responsive state, duplicate feature surfaces, tablet bottom navigation, or backend/config changes. | implemented; deterministic verification complete, manual confirmation pending |
