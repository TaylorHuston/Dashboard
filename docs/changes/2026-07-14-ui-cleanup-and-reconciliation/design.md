# Design: UI Cleanup and Reconciliation

## Context

Dashboard now implements the reconciled responsive workbench, one persistent CodeMirror exact-source editor, parser-backed Source/Rendered presentation, defensive literal-syntax exclusions, bounded visible-range decoration, source-identity history reset, versioned atomic note writes with conflict recovery, and source-preserving complete-note wikilink navigation. Independent review additionally bound source reads, writes, renames, and Pi prompt context to the root from which the browser state was opened so a process-global root switch in another tab cannot redirect a stale operation or provider context, removed closed responsive scrims from the accessibility tree, preserved untouched source line separators through edits, and closed bounded parser/presentation gaps for Setext headings, nested emphasis/strong, empty tasks, inline HTML, and malformed nested wikilink openers. The approved cross-product editor comparison remains a visual and interaction baseline rather than a product merge: Dashboard uses Rendered default, guarded parent-owned autosave, Coordinator-aligned editor metrics/button grammar, background-parser-aware decoration updates, and parent-owned note resolution while retaining its stronger source, parser, filesystem, navigation, YAML, and Pi lifecycle protections. Complete note wikilinks now project as accessible navigation when exact or unique, while their source and all excluded forms remain canonical and editable.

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
- Make Rendered the default daily-writing mode over one exact canonical CodeMirror document, with Source as a first-class exact-source mode and no third preview.
- Replace the normal Save button with a parent-owned approximately 750ms autosave coordinator while preserving version conflicts, explicit recovery, navigation safety, and keyboard flush.
- Match Coordinator's current editor metrics and button grammar where Dashboard context permits, and update Rendered decorations when CodeMirror's background parser advances.
- Bind source reads, autosaves, title renames, and Pi prompt context to the opened root and keep closed responsive dismissal scrims out of assistive technology.
- Preserve untouched source line separators through edits and cover Setext, nested emphasis/strong, empty tasks, and inline HTML in the accepted bounded presentation model.
- Make complete note wikilinks readable and keyboard/pointer activatable in Rendered, resolving only deterministic targets and routing activation through the existing guarded note-selection lifecycle.

**Non-Goals:**

- Add, remove, reorder, or relocate desktop panes, routes, data, or workflows beyond the accepted responsive overlay presentation.
- Adopt the Stitch top navigation, bottom status-bar anatomy, richer inspector, mobile routes/bottom navigation, or unimplemented product capabilities.
- Expand Pi beyond its existing Dashboard-mediated read-only context or change general filesystem authority, sidebar persistence, search semantics, or title/YAML behavior. Note mutations and Pi prompts carry opened-root authority to preserve the accepted safety boundary.
- Add light mode, authentication UI, metadata editing, relations, backlinks, new plugins, or new LLM workflows.
- Create a new Epic or Story solely for styling.
- Implement full Obsidian semantic rendering, embeds, backlinks, wikilink authoring/autocomplete, heading/block scrolling, same-note heading navigation, cross-vault links, or rename-driven reference rewriting.

## Planning Interview / Story Refinement

- Scope boundary reviewed: the completed visual reconciliation and mobile drawer remain accepted, while direct responsive feedback expands the Change to repair supporting-pane access from 761px through 1120px.
- User decisions: preserve the desktop workbench; at intermediate widths make both sidebars collapsed-by-default slideout overlays from their owning edges; at mobile widths retain the full-width left drawer with Files and Context tabs; use Stitch only as a visual reference; modify existing Stories rather than create a responsive-navigation Epic.
- Assumptions: current feature state and MSW/Playwright fixtures can represent the required UI states; new state is client-local intermediate overlay selection plus mobile drawer open/closed and active-tab state only.
- Deferred scope: light mode, broader shell redesign, mobile routes/bottom navigation, swipe-only gestures, new inspector content, auth/provider onboarding, and new knowledge or LLM capabilities.
- Story boundaries challenged: one cross-cutting styling Story would duplicate the UI-bearing behavior already owned by ten existing Stories, so the Change instead adds presentation clauses and evidence to those owners.
- Requirements refined: `DASH-E001/DASH-004` owns Source/Rendered parity, exact-source Live Preview, active-line reveal, background-parser lifecycle, Coordinator-derived metrics, complete-note wikilink presentation/activation, state continuity, unsupported syntax, long documents, and editor accessibility; `DASH-005` owns guarded autosave, keyboard flush, opened-source versions, single-flight/queued-draft behavior, retry, conflict/reload recovery, and the transition safety reused by wikilink navigation; `DASH-012 R4-S3/R4-S5/R4-S6` retains responsive shell ownership.
- Scenario gaps considered: intermediate overlay access/geometry/mutual exclusion, drawer open/closed state, Files/Context tab state, focus trap and return, Escape/scrim dismissal, selection-driven close, breakpoint transitions, streaming continuity, reduced motion, touch targets, overflow, and current empty/error/read-only states all require explicit evidence.
- Open questions that block implementation: none.

The user resolves the mode, save, and wikilink model directly: Dashboard opens eligible notes in `Rendered`, `Source` remains immediately available, Rendered means source-preserving Live Preview rather than a WYSIWYG or second document, and activating a complete resolvable note wikilink should open that note. Coordinator remains a read-only implementation reference and is not a target repository for this Change.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: modified presentation plus narrow-screen access and complete-note wikilink navigation requirements/evidence; no Story ownership change.

#### Story Changes

- Modified: `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, `DASH-010`, and `DASH-012`.
- Added: none.
- Removed: none.

#### Supersedes / Reconciles

- Replaces warm-token, system-font, custom-action-icon, and inconsistent component-state assumptions in the current app style guide and implementation.
- Preserves all current Requirement/Scenario IDs while revising the meaning of `DASH-012 R4-S3` and adding genuinely new `R4-S5` for mobile drawer/tab behavior plus `R4-S6` for intermediate overlay access.
- Revises `DASH-004 R3-S4` so unsupported extension syntax remains literal except for the deliberately supported complete-note wikilink subset, and adds a genuinely new `DASH-004 R3-S6` for deterministic, guarded wikilink activation. `DASH-005` gains no new capability boundary; its existing guarded transition Scenarios are extended with wikilink-origin evidence.
- Preserves desktop and mobile implementation confidence while replacing the superseded intermediate responsive evidence.

### Update Epic: DASH-E002 Typed Metadata

- Target Epic: `docs/epics/DASH-E002-typed-metadata/epic.md`
- Change Type: modified presentation, mobile `Context` placement, and evidence for `DASH-003`; no metadata behavior change.

### Update Epic: DASH-E003 Relations And Discovery

- Target Epic: `docs/epics/DASH-E003-relations-and-discovery/epic.md`
- Change Type: modified presentation requirements and evidence for `DASH-009`; no query, indexing, or result-selection change.

### Update Epic: DASH-E004 LLM-Assisted Knowledge Work

- Target Epic: `docs/epics/DASH-E004-llm-assisted-knowledge-work/epic.md`
- Change Type: modified presentation and mobile `Context` placement plus a root-authority correction for `DASH-011 R5-S3`; no plugin, provider, context type, or tool-capability expansion.

## Observable Requirement And Scenario Reconciliation

Existing Requirement and Scenario IDs remain stable. Implementation updates their text only where necessary to make these observable presentation expectations durable.

| Story | Existing Requirement / Scenarios | Observable reconciliation |
|---|---|---|
| `DASH-E001/DASH-001` | R2 / R2-S1, R2-S2; R3 / R3-S1 | Directory dialog, navigation rows, confirm/cancel actions, validation, disabled controls, and recovery messages use the shared hierarchy and visible keyboard focus without changing activation behavior. |
| `DASH-E001/DASH-002` | R1 / R1-S1; R2 / R2-S1; R4 / R4-S1, R4-S2 | Tree rows retain wrapped names, the compact marker column, `Folder` / `FolderOpen` directory states, `FileText` note markers, and 12px depth indentation; selection is tonal, keyboard focus remains independently visible, and the same browse/search surface appears under the mobile `Files` tab. |
| `DASH-E001/DASH-004` | R1-R4; revise R3-S4 and add R3-S6 | One persistent CodeMirror document provides Rendered-default and Source modes, exact source preservation, parser-backed supported Live Preview, active-line/selection syntax reveal, deterministic complete-note wikilink presentation and activation, literal remaining unsupported syntax, background-parser updates, Coordinator-derived editor metrics, long-document bounds, and accessible responsive state continuity. |
| `DASH-E001/DASH-005` | R1-R4 plus autosave/transition Scenarios | The parent-owned coordinator debounces approximately 750ms, permits one in-flight save per source, queues newer drafts, lets `Mod-s` flush, pauses for read-only/conflict/error/unavailable/invalid state, exposes Retry or Reload recovery, binds every request to the opened root, and coordinates file-tree, search, and wikilink source transitions without weakening the versioned API or existing discard guards. The normal Save button is absent. |
| `DASH-E001/DASH-006` | R1 / R1-S1, R1-S2; R2 / R2-S1, R2-S2, R2-S3; R4 / R4-S1, R4-S2 | Title editing, cancel, invalid, collision, and read-only states use consistent input/action/error treatment; long titles and tree names remain identifiable without horizontal overflow. |
| `DASH-E001/DASH-010` | R1 / R1-S1, R1-S2; R2 / R2-S1; R3 / R3-S1, R3-S2 | Settings keeps its existing modal flow while labels, technical values, plugin enablement, actions, disabled/read-only states, focus order, and close recovery use the shared contract; its mobile entry point remains in `Files`. |
| `DASH-E001/DASH-012` | R1 / R1-S1-R1-S3; R2 / R2-S1-R2-S3; R4 / R4-S1-R4-S6 | Pane surfaces, resize handles, rails, controls, icons, focus, touch targets, and reduced motion retain the shared foundation; both desktop sidebars default to 320px and share a 260-480px resize range; from 761-1120px ephemeral left Files and right Context overlays begin closed and remain accessible; at or below 760px the editor remains primary and a modal left-edge drawer exposes `Files` and `Context` tabs without horizontal overflow. |
| `DASH-E002/DASH-003` | R1 / R1-S1, R1-S2; R2 / R2-S1, R2-S2 | Property labels use interface typography; keys and structured values use technical typography; normal, empty, and invalid-YAML states remain distinct and readable in the desktop right pane and mobile `Context` tab. |
| `DASH-E003/DASH-009` | R1 / R1-S1-R1-S3; R3 / R3-S1, R3-S2; R4 / R4-S3 | Search input and flat result mode retain title/path/snippet anatomy while loading, selected, no-result, and recoverable error states use the shared state contract. |
| `DASH-E004/DASH-011` | R1 / R1-S3; R2 / R2-S1-R2-S3; R3 / R3-S1-R3-S5; R5 / R5-S2-R5-S3 | Disabled, unavailable, ready, streaming, queued, abort, and error states remain subordinate to the note and visually distinct; on mobile the same Pi surface appears under `Context`; closing the drawer does not cancel an active run; stale-root prompt context is rejected before agent/provider work. |

### Planned Implementation And Evidence Map

| Stories | Current implementation surface | Planned evidence |
|---|---|---|
| `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, `DASH-010`, `DASH-012`, `DASH-003`, `DASH-009`, `DASH-011` | `apps/web/src/App.tsx`, `apps/web/src/styles.css` | Updated `Implemented By` rows after implementation; Storybook state checks, fixture-backed Playwright, contrast/focus inspection, and manual desktop/mobile confirmation mapped to the affected Scenarios. |
| Editor-specific `DASH-004`, `DASH-005` | `apps/web/src/MarkdownEditor.tsx`, parser-backed presentation and pure wikilink helpers, `App.tsx`, vault-core note operations, local HTTP note routes, associated styles | Focused parser-progress, wikilink parser/resolver, and autosave-coordinator tests; production Storybook interactions/accessibility; deterministic Source/Rendered autosave/conflict/retry/wikilink-transition E2E; responsive geometry assertions; and manual Dashboard/Coordinator comparison. |
| Shared workbench states | `apps/web/src/App.stories.tsx`, `apps/web/src/storyFixtures.ts`, `tests/e2e/dashboard-fixture.spec.ts` | Preserve Ready, ReadOnly, and ServiceUnavailable; add mobile drawer closed, Files open, Context open, no-selection, YAML-error, Pi-unavailable/streaming, breakpoint-transition, and reduced-motion states. |

## Epic File Rules

- Do not create a new Epic or Story for the visual system.
- Preserve legacy Story IDs and existing Scenario IDs where their behavior remains recognizable; add only the new editor and conflict Scenarios required for genuinely new observable behavior.
- Update presentation clauses, narrow responsive access behavior, implementation maps, verification maps, and real gaps affected by the revision.
- Keep unrelated feature logic, persistence authority, and safety semantics unchanged; retain the implemented note-version contract while changing only the client save scheduling/recovery lifecycle and editor presentation described by this replan.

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
| Readable syntax | Regex-led headings, strong, inline code, bullets, and tasks | Broader regex-led headings, emphasis, code, links, fences, lists, tasks, quotes, and rules with active-line reveal | Use the Markdown syntax tree for supported CommonMark boundaries and narrow lexical helpers only for task markers, complete-note wikilink tokens, and literal Obsidian/plugin guards. |
| Toolbar | Mode group and save/status are separate App-owned regions | Editor toolbar receives parent-injected save/reload commands and status | Use one Dashboard-owned editor toolbar with parent-injected commands and no filesystem/fetch authority. |
| Save safety | Explicit path/content write; no opened-source version | Explicit expected-version save with HTTP 409 conflict and reload recovery | Add exact-content source versions, stale-write rejection, retained drafts, and confirmed reload/discard recovery. |
| Secondary renderer | `MarkdownPreview` plus `react-markdown`/`remark-gfm` remain primarily for empty/legacy preview states | None | Remove the second renderer and dependencies unless apply finds a real production path that cannot be served by the single CodeMirror surface. |

### Parser-Backed Versus Regex-Led Presentation

**Option A - expand the current regex decorator:** simple and locally familiar, but nested emphasis, escaped delimiters, link boundaries, ordered lists, fenced regions, and overlapping tokens become increasingly fragile. It also duplicates parsing already performed by `@codemirror/lang-markdown`.

**Option B - make the CodeMirror Markdown syntax tree authoritative:** materially improves standard Markdown boundary correctness and gives stable node ranges for headings, emphasis/strong, inline/fenced code, links, blockquotes, rules, and ordered/unordered list marks. The default grammar does not fully distinguish task markers and may partially parse wiki/embed forms as ordinary links, so using it blindly could hide unsupported source.

**Selected - bounded parser-backed hybrid:** traverse `syntaxTree(view.state)` for supported CommonMark nodes within visible and active ranges. Apply line-level recognition only for task checkbox markers/widgets, the deliberately supported complete-note wikilink form, and lexical guards that keep embeds, incomplete wikilinks, callouts, Dataview/plugin blocks, HTML, and other unsupported syntax literal. Do not add a second Markdown parser or expand general-purpose regex parsing. Extract the decoration-range and wikilink-token policies into pure testable helpers so nested/escaped/unsupported cases can be characterized without a browser.

### Editor Component And State Boundary

- `MarkdownEditor` owns the single `EditorView`, `Source` / `Rendered` local presentation state, mode and editability compartments, syntax decorations, accessible editor labeling, keyboard-flush dispatch, and toolbar presentation.
- The parent owns selected note identity, exact draft, opened/saved baseline, source version, dirty calculation, read-only and validity state, autosave timer/queue/in-flight lifecycle, save/conflict/error state, navigation guards, title rename coordination, and HTTP commands.
- The editor receives `value`, `onChange`, status/message, read-only flags, and parent-injected `onFlush`, `onRetry`, `onReload`, `resolveWikilink`, and `onOpenWikilink` commands. The parent-owned resolver derives classifications from the loaded note inventory; a resolved widget captures the returned path, and activation sends that path through `onOpenWikilink` without resolving or guessing again. The editor receives no debounce timer, filesystem/path authority, fetch, index, Pi, or vault authority.
- One editor instance persists for the active note. A mode change reconfigures compartments only. A different selected note is a new source identity and may intentionally reset editor history so undo cannot cross note boundaries.
- External parent value replacement after an accepted reload or successful save updates the existing document deliberately; it must not fire a false dirty change. Mode changes must not dispatch document changes.

### Source And Rendered Interaction Contract

- Eligible notes open in `Rendered`. `Source` remains one action away and exposes every source character.
- `Rendered` is Source-preserving Live Preview over the same CodeMirror document. It visually interprets headings, emphasis, strong text, inline and fenced code, ordinary links, blockquotes, horizontal rules, ordered/unordered lists, and task lists away from the caret; it is not a second renderer, WYSIWYG document, or lossy representation.
- Every line touched by a caret or selection reveals its exact Markdown syntax. Multi-line selections reveal every intersected line. Moving the selection recomputes presentation without changing the document or history.
- Rendered bullets and task markers are presentation widgets only; activating or editing their line restores exact `-`, `*`, `+`, numeric, and `[ ]` / `[x]` source. This Change does not add click-to-toggle behavior.
- Complete note wikilinks are the one supported Obsidian extension in this slice. Away from the active line, `[[Target]]` presents `Target` and `[[Target|Alias]]` presents `Alias`; activating the line reveals the exact token like every other source-backed construct.
- Other unsupported Obsidian and plugin syntax remains literal and editable in both modes. No decoration may reinterpret an incomplete wikilink, embed, callout, Dataview/query block, HTML block, diagram, or unknown extension as a supported construct.
- Mode switches preserve the exact draft, undo/redo history, selection ranges, caret, focus state, scroll position, dirty/autosave/conflict/error state, selected note, YAML context, and Pi context. They do not flush, reload, normalize, parse into a second document, or send content externally.
- Long documents decorate visible ranges plus active selections, avoid whole-document decoration churn on cursor movement, wrap safely, and retain the centered approximately 800px document measure including the gutter.
- The decoration `ViewPlugin` recomputes when the document, selection, or viewport changes and when `syntaxTree(update.startState) !== syntaxTree(update.state)` indicates that CodeMirror's background parse advanced. The comparison is bounded to the already selected visible-range projection; it does not authorize whole-document rescans.

### Complete-Note Wikilink Navigation

**Option A - intercept clicks on literal editor text:** avoids a widget but depends on DOM-coordinate and token reconstruction, offers weak keyboard semantics, and is fragile when active-line syntax reveal changes spans.

**Option B - resolve and navigate inside `MarkdownEditor`:** is locally direct but would give a presentation component the loaded note inventory, navigation guards, source transition state, and potentially transport/filesystem authority.

**Selected - pure token/resolution helpers plus parent-injected resolver and navigation commands:** a bounded helper recognizes a complete non-embed wikilink and returns its exact source range, target text, optional alias, and optional fragment. A separate pure resolver receives the loaded `NoteSummary[]` inventory and produces `resolved`, `missing`, or `ambiguous`; `App` injects that resolver. `MarkdownEditor` renders the classification as a CodeMirror widget/decoration, captures the resolved path when one exists, and dispatches only that path to the parent. `App` then performs guarded navigation through the same `requestDraftDiscard` and source-open state machine used by the file tree and search, without a second resolution pass.

Resolution is deterministic and vault-local:

1. Trim surrounding target whitespace but never rewrite the canonical token.
2. For a target containing `/`, match a normalized vault-relative Markdown path exactly, accepting either `path/to/Note` or `path/to/Note.md`.
3. For an unqualified target, match the filename stem case-sensitively and navigate only when exactly one loaded note matches.
4. A `#heading` or `^block` fragment on a cross-note link does not affect target-note resolution in this slice: open the target note but do not scroll within it.
5. Missing or ambiguous targets present their readable label with an unavailable state and explanatory accessible text; activation performs no navigation. Do not guess, search the filesystem, or issue a new HTTP request to resolve them.
6. `[[#Heading]]`, `![[Embed]]`, incomplete openers, external URLs, and unknown extension forms remain literal and non-navigable.

The widget must expose native link-like keyboard behavior and a descriptive accessible name such as `Open note Target`; Enter activates it, visible focus remains distinct, and pointer activation must not first move the editor caret onto the line and destroy the intended action. Source mode and active Rendered lines show only the exact editable token. The widget is a projection: it must not mutate Markdown, enter undo history, mark the note dirty, trigger autosave, or rewrite links after title rename.

Wikilink navigation is a source transition, not a shortcut around lifecycle protections. The parent calls the same transition coordinator used by file-tree/search selection: a writable valid draft flushes and waits; a conflict, failure, read-only dirty state, or unavailable source retains the existing discard guard; cancel leaves the current note and draft intact. Successful activation updates `selectedPath`, closes any responsive overlay if one is open, and lets the existing source loader establish the next `sourceIdentity`, opened root, version, YAML, and Pi context.

### Autosave Orchestration Options

**Option A - editor-owned debounce and writes:** keeps timing close to keystrokes, but gives a presentation component source identity, transport, conflict, navigation, and retry responsibilities it should not own. It would also make title/directory transitions harder to coordinate.

**Option B - parent-owned generation-aware coordinator:** keeps the controlled draft, opened version, source identity, navigation guards, rename lifecycle, and local API command in one authority boundary. A timer plus captured generations can serialize one request, reject late cross-source responses, and preserve newer edits without moving filesystem authority into CodeMirror.

**Option C - server-side periodic/background save:** could centralize writes but would require a new draft/session contract, change when local text becomes authoritative, and weaken the current explicit versioned request boundary. It is unnecessary for a single local browser client.

**Selected - Option B:** implement or extract a focused parent-owned autosave coordinator that is independently fake-timer testable. `MarkdownEditor` reports draft changes and keyboard flush intent; the parent schedules and invokes the existing versioned note write.

### Autosave And Recovery Lifecycle

- One toolbar immediately above CodeMirror contains the compact named `Source` / `Rendered` pressed-state group, restrained dirty/saving/saved/read-only/unavailable/conflict/error feedback, and only contextually valid recovery actions. The normal Save button is removed.
- Every eligible edit records a monotonically increasing draft generation and schedules a save for approximately 750ms after the latest edit. Mode changes, selection changes, blur, and parser progress do not schedule a save.
- The parent allows at most one note-write request in flight for a source identity. A request captures source identity, opened vault root, path, draft text, draft generation, and expected version. Editing during that request preserves the newer draft, marks a later generation pending, and never lets the older response replace newer local text.
- On successful response, the returned version becomes the next authoritative expected version and only the captured generation becomes saved. If a newer generation remains dirty, it is queued and flushes after the in-flight request settles once its debounce deadline has elapsed; otherwise it waits for the remaining debounce interval.
- `Cmd+S` / `Ctrl+S` prevents the browser save dialog and asks the parent to flush immediately. If no request is active, it saves the latest eligible dirty generation now. If one is active, it marks the latest generation for immediate follow-up after that request settles. Clean, no-selection, read-only, conflicted, unavailable, or invalid state issues no request.
- A conflict stops the timer and queued autosave, retains the exact draft and view state, and exposes persistent `Reload source`; stale overwrite and automatic retry remain unavailable. Reload retains Dashboard's confirmed-discard step, then replaces source, baseline, version, and history together.
- A non-conflict failure stops automatic saving, retains the exact latest draft, and exposes a persistent `Retry` primary action. Further edits remain dirty but do not create an automatic retry loop. Retry explicitly flushes the latest eligible generation through the same single-flight operation.
- Read-only, no-note, loading, invalid-source, directory-unavailable, conflicted, and failed-save states do not autosave. Status copy is calm and transition-based: do not announce each keystroke; show `Saving…` while active, `Saved` briefly or until the next edit, and persistent concise failure/conflict/read-only feedback when action is required.
- File selection, refresh, directory switching, and other guarded transitions first flush and wait when the current dirty draft is writable and valid. A successful flush continues the pending transition. Conflict, failure, read-only, unavailable, or invalid state retains the existing confirmed-discard guard; cancel keeps the source and draft. Transition requests must not abort an authoritative in-flight write or permit a late response to mutate a newly selected source.
- Rename and autosave continue to share Dashboard's ordered per-path mutation boundary. A rename waits for the active save or is guarded when a dirty generation cannot be flushed, then submits the coordinator's current opened version; source identity and version remain coherent across an accepted path change.
- Note reads used for source open/reload, note writes, and title renames carry the root captured when the source was opened. The server compares that root against a synchronous snapshot of its current active root before mutation, performs accepted filesystem work against the captured root rather than later mutable state, and returns `409 vault_root_conflict` without touching either root when a stale tab no longer matches.

### Coordinator Editor Metric Baseline

These values are copied from Coordinator's current working-tree editor and CodeMirror 6 defaults as inspected on 2026-07-15. Dashboard SHALL use them where its existing document context permits; the 800px measure includes the gutter.

| Surface | Baseline metric |
|---|---|
| Document measure | `width: min(100%, 800px)` with `margin-inline: auto`; toolbar, title context, and CodeMirror share the same measure. The parent workbench supplies narrow-screen outer padding rather than shrinking an internal fixed width. |
| Source type | Geist Mono Variable stack; `0.78rem` (12.48px at a 16px root), weight `400`, effective CodeMirror content line-height `1.4`; CodeMirror tab size `4`; line wrapping enabled with `break-spaces`, `break-word`, and `overflow-wrap: anywhere`. Coordinator's editor shorthand still declares `1.6`, but its `.cm-content` override is the effective rendered baseline and is authoritative for reconciliation. |
| Source spacing | `.cm-content` padding `14px 4px`; CodeMirror line padding `0 2px 0 6px`; transparent editor/workbench canvas with no page border or shadow. |
| Rendered body | Geist Variable sans stack; `0.96rem` (15.36px), weight `400`, line-height `1.68`; source blank lines provide paragraph spacing and no synthetic paragraph margins are added. |
| Rendered headings | Foreground, weight `720`; H1 `1.75em`, H2 `1.45em`, H3 `1.22em`; H4-H6 retain body size with heading weight unless Coordinator's baseline changes before apply. |
| Rendered lists | Preserve canonical source indentation. Presentation marker tracks: unordered width `1em` plus `0.35em` end margin; ordered `0.45em` end margin; task width `1.1em` plus `0.45em` end margin. No independent checkbox state is introduced. |
| Rendered code | Geist Mono; inline code `0.9em`, `1px 3px` padding, `2px` radius, restrained raised/subtle surface; fenced-code lines remain source-backed and use the same mono treatment. |
| Gutter | Transparent and borderless; muted-soft numbers, tabular/right-aligned; CodeMirror line-number cell minimum `20px` with `0 3px 0 5px` padding and intrinsic growth for additional digits. Active gutter remains a restrained tonal state, not a divider. |
| Editor height | Base minimum `500px`; contextual height may follow Dashboard's existing workbench, but Source and Rendered must share identical height and scroll ownership. |
| Mode control | Surface-subtle segmented container, `2px` padding, `4px` radius; buttons minimum `32px`, `6px 10px` padding, transparent inactive state, raised active state, visible pressed state, and restrained Burnished Orange active indicator. At narrow/touch layouts, each mode target is at least `44px`. |
| Primary action | Borderless Deep Steel Blue `#3F6F99`, white text/icons, `36px` minimum height, `9px 14px` padding, `4px` radius, Geist Sans `700 0.82rem/1`; hover `#365F83`, active `#2F5474`. |
| Secondary action | Borderless restrained surface button with foreground text, raised hover, the same focus ring and compact geometry. Use for Cancel, Reload source, Keep Editing, and other non-destructive supporting actions. At narrow/touch layouts the target is at least `44px`. |
| Inline note action | Underlined text in the Rendered line with visible hover and focus treatment. It follows the standard inline-text target exception rather than creating an overlapping 44px box across adjacent source-backed lines; discrete editor and workbench controls still retain 44px narrow targets. |
| Editor-adjacent semantic actions | Rename and Retry are primary; Cancel and Reload source are secondary; Use Directory remains primary; Discard Changes remains danger-styled rather than being collapsed into primary/secondary. Primary and secondary controls must not share the same bordered appearance. |

### Optimistic Concurrency Contract

- Add an opaque `version` to `MarkdownNote`, derived from the exact UTF-8 Markdown content (SHA-256 is the selected app-local representation).
- `GET /api/notes/read` returns the version that becomes the opened source baseline and accepts the browser's opened-root guard for source open/reload. `PUT /api/notes/write` requires `{ path, content, expectedVersion, expectedVaultRoot }`; `PUT /api/notes/rename` requires `{ path, title, expectedVersion, expectedVaultRoot }`.
- Vault-core serializes same-path save/rename operations within the process, re-reads the current content under that lock, and rejects a mismatched version before mutation; writes additionally use a same-directory temporary file plus a second version check immediately before atomic replacement. Existing root confinement, symlink rejection, UTF-8 source fidelity, permissions, and read-only HTTP enforcement remain mandatory. Arbitrary external editors do not honor Dashboard's lock, and POSIX filesystems provide no portable cross-process conditional rename; a write landing in the final compare/rename interval remains a documented residual race rather than an overstated atomic-CAS guarantee.
- A version mismatch maps to HTTP `409` with stable code `note_version_conflict`, the expected version, and current version. It does not return or overwrite canonical content and does not refresh the index as if a save succeeded.
- An opened-root mismatch maps to content-free HTTP `409 vault_root_conflict`. It does not read, write, rename, or refresh an unintended root; the browser retains the draft and reports that the active directory changed.
- `POST /api/agent/prompt` requires `{ prompt, selectedNotePath, expectedVaultRoot }`. The server captures one request root, rejects a mismatch with content-free `409 vault_root_conflict` before plugin/provider work, and binds selected-note reads, index search, and agent session setup to that captured root.
- CodeMirror positions remain normalized internally, but parent draft updates are applied against the exact prior source string. Untouched line separators remain byte-for-byte stable; inserted line breaks use the adjacent source separator, with LF as the single-line fallback.
- A successful save returns the saved note with its new version, advances the browser baseline only through the captured draft generation, and refreshes the derived index through the existing API hook without overwriting a newer local generation.
- Every title rename uses the coordinator's current opened source version after any required dirty flush. A stale clean rename or an external edit landing between a successful flush and rename returns a version conflict without moving the file; the later body save remains version-guarded and cannot silently overwrite the external content.

### Dependency Reassessment

- `@codemirror/lang-markdown`, `codemirror`, `@codemirror/view`, and direct `@codemirror/state` / `@codemirror/language` imports remain app-local editor dependencies as needed for compartments and syntax-tree traversal.
- Applied outcome: production-reference inspection found no remaining responsibility, so `MarkdownPreview.tsx`, its stories/styles, `react-markdown`, and `remark-gfm` were removed; no-selection now uses a lightweight single-editor empty state.
- Do not create a Dashboard/Coordinator package. Coordinator source is comparison evidence only.

### Verification Plan

- Focused helpers/components: parser-range tests for nested/escaped supported syntax, ordered/unordered/task markers, fenced regions, active-line/selection reveal, decoration bounds, and background parse-tree advancement; pure wikilink tests for target/alias parsing, optional `.md`, exact path, unique stem, fragment handling, missing/ambiguous targets, embeds, incomplete forms, and remaining unsupported Obsidian/plugin guards; component tests for persistent view identity, Source/Rendered labels/default, wikilink widget focus/activation/unavailable state, mode continuity, undo, selection/focus/scroll, keyboard flush, read-only, conflict, retry/reload, Coordinator metric hooks, and long-document behavior.
- Focused visual assertions: Storybook and Playwright must both inspect the effective Source content line-height as `1.4`; production-component or E2E evidence must inspect primary Rename versus secondary Cancel background, foreground, and border treatment, including Deep Steel Blue/white contrast.
- Autosave coordinator: fake-timer tests for the approximately 750ms debounce, reset-after-edit timing, immediate keyboard flush, one in-flight request per source, edits during an in-flight request, stale-response isolation, queued follow-up generations, failure pause plus explicit Retry, conflict pause plus Reload, read-only/unavailable/invalid blocking, and source-switch flush/wait/discard behavior.
- Vault-core/API: exact version stability, successful compare-and-save, stale and concurrent save rejection, two-root stale-client rejection for reads/writes/renames, atomic replacement cleanup, root/symlink/read-only enforcement, stable content-free 409 responses, and no index-success path after conflict.
- Storybook: Source, Rendered, active syntax reveal, full supported syntax, resolved target/alias wikilinks, missing/ambiguous wikilinks, remaining unsupported syntax, dirty/pending, saving, saved, read-only, unavailable, conflict, failed-save Retry, long document, no selection, desktop, 900px, and 390px interaction/accessibility states using production components; assert keyboard/pointer activation, visible focus, unavailable semantics, exact active-line source, button foregrounds, target sizes, segmented pressed state, and editor geometry.
- Deterministic E2E: Rendered-default open; exact source and view-state preservation across Source/Rendered switches; pointer and keyboard wikilink activation opening the intended target; alias display; missing/ambiguous non-navigation; dirty wikilink transition flush/wait/discard behavior; approximately 750ms autosave and `Mod-s` immediate flush; edits during a delayed in-flight write; failure/Retry; external fixture edit followed by 409 and persistent Reload; two-tab/two-root stale autosave rejection; retained draft; canceled and accepted reload; read-only blocking; other source-switch flush/wait/guard; writable search-result flush; title rename/version/root safety; closed/open scrim accessibility; YAML/search/Pi/sidebar regressions.
- Broad gates: `pnpm test`, `pnpm typecheck`, `pnpm test:storybook`, `pnpm test:e2e`, `pnpm test:e2e:write`, `pnpm build`, `pnpm build-storybook`, dependency audit when packages change, scoped SDD validation, and diff hygiene.
- Manual comparison: open the same representative Markdown in Dashboard and Coordinator and compare Source/Rendered typography, content/gutter geometry, list/task/code treatment, segmented controls, action grammar, active syntax reveal, autosave feedback, keyboard flush, conflict/retry/reload recovery, long-document scrolling, and narrow layout. Dashboard should retain its title/YAML/Pi/sidebar context and need not copy Coordinator chrome.

## Client And API Boundary

- Current clients: Dashboard Vite React web client backed by the existing local Node API.
- Plausible future clients: another Dashboard client may eventually consume versioned note reads/writes, but no additional client is implemented here.
- Reusable product capabilities: existing directory browsing, note-inventory loading, editing, metadata, search, sidebars, Settings, and Pi chat workflows remain reusable; autosave is client orchestration over the same note-write capability, and wikilink activation reuses the existing guarded note-selection capability rather than adding a server capability.
- API or typed contract: the implemented `MarkdownNote.version`, required `expectedVersion`, required note-mutation `expectedVaultRoot`, optional guarded-read `expectedVaultRoot`, and stable content-free HTTP 409 conflict fields remain authoritative.
- OpenAPI plan, if HTTP-facing: no autosave-specific route or payload is added. A standalone OpenAPI artifact remains deferred unless Dashboard formalizes this local API for additional clients.
- Backend platform exposed directly to clients?: no; the browser continues through the local API and the editor component receives injected commands rather than transport authority.
- Client-specific presentation or local state: CSS tokens, bundled fonts, icon components, Source/Rendered mode, wikilink presentation/resolution results, autosave timer/generation/queue/in-flight state, existing root-scoped desktop layout values, ephemeral intermediate overlay selection, and mobile drawer open/active-tab state.
- Rationale: responsive presentation, wikilink resolution over the loaded note inventory, and autosave scheduling are browser-owned coordination concerns. They reuse the same controlled draft, guarded note-selection path, and versioned note-write route, while the opened-root field prevents mutable process-global root state from redirecting an accepted source operation. No new route, schema, persisted config, filesystem scan, or editor-owned authority is introduced.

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
- Preserve directory selection, search, Source/Rendered switching, guarded autosave/keyboard flush, rename, desktop sidebar resize/collapse, properties, and Pi chat behavior.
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
- Decision summary: retain the app-local visual and responsive architecture, one persistent CodeMirror source surface, and opaque content-version boundary; add a reversible parent-owned autosave state machine and parser-progress-aware decoration trigger without changing filesystem authority or creating a shared package.
- Reconsider when: source versions become a public multi-client protocol, writes require cross-process coordination or merging, Dashboard adds theming or mobile routes, or a cross-product component package becomes an explicit product decision.

## Implementation Constraints

- Keep existing route paths, product workflows, desktop pane order, breakpoints, resize/collapse persistence, and filesystem authority. The approved API-contract expansion is the opaque note version on reads/successful writes, required `expectedVersion` plus opened-root authority on note writes, optional opened-root guards on reads/reloads, opened-root authority on renames, and stable content-free stale-version/root conflict responses; the accepted 320px defaults and 260-480px normalization bounds remain intentional.
- From 761px through 1120px, mount each supporting surface in its owning modal overlay, keep only one overlay open, and close responsive presentation state without writing persisted desktop layout.
- At or below 760px, mount file and context content in one mobile drawer rather than duplicating hidden desktop forms, IDs, live regions, or Pi state. Breakpoint transitions must close the drawer without persisting or overwriting desktop sidebar state.
- Keep drawer open/closed and active-tab state ephemeral. Do not add it to `.dashboard/config.json`, the layout API, or vault-core.
- Preserve current file/search/Settings and Properties/Pi content ownership. Do not make the drawer a new route, plugin host, data boundary, or feature state owner.
- Preserve all existing filesystem confinement, symlink, permission, UTF-8, and read-only protections while strengthening note writes with same-path optimistic concurrency and atomic replacement.
- Keep autosave orchestration in the browser parent boundary and note writes authoritative in the existing versioned local API/vault-core boundary. Never let timers or late responses cross `sourceIdentity`, never run more than one save per source concurrently, and never retry automatically after an error or conflict.
- Keep wikilink parsing and inventory resolution pure and bounded. `MarkdownEditor` may request navigation through an injected command, but only `App` may resolve the target against loaded notes and enter the guarded source-transition lifecycle; no editor fetch, filesystem read, new route, or index query is permitted.
- Preserve Dashboard's history reset on source replacement/reload, exact `sourceIdentity` handling, defensive parser exclusions, bounded visible-range work, and ordered save/rename locks.
- Use semantic tokens in component CSS; raw colors belong only in the global token layer or documented exceptional state rules.
- Bundle fonts locally through Fontsource; do not add runtime font-CDN requests.
- Use named Lucide imports, not a dynamic icon loader or whole-library import.
- Preserve text or `aria-label` on icon-only controls and hide decorative icons from assistive technology.
- Do not rewrite the app into a new styling architecture as part of visual cleanup; reconcile the existing CSS in bounded slices.
- Preserve the file-tree marker column, hierarchy, wrapped labels, whole-row interaction, and accessible names while using accepted Lucide `FileText`, `Folder`, and `FolderOpen` states; reserve bespoke markers for future domain semantics.
- Keep Storybook fixture-only and Playwright fixture-scoped; do not use the real vault for automated visual verification.

## Verification Strategy

- Focused automated tests:
  - Storybook interaction/accessibility checks for Ready, ReadOnly, ServiceUnavailable, Source/Rendered editor/no-selection states, autosave pending/saving/saved/error/conflict states, and added representative state fixtures.
  - Pure and production-component coverage for target/alias wikilink parsing, exact-path/unique-stem resolution, active-line exact source, missing/ambiguous/unsupported states, and keyboard/pointer activation.
  - Add production-component mobile states for drawer closed, Files open, Context open, invalid YAML, no selection, Pi unavailable, and Pi streaming.
  - Targeted assertions for dialog/tab semantics, accessible names, selected tab, focus trap/return, hidden-panel inertness, pressed/disabled states, focus visibility hooks, and state copy.
- Broad supporting gates:
  - `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:storybook`, and `pnpm build-storybook`.
- Deterministic E2E:
  - `pnpm test:e2e` for read-only fixture workflows and responsive behavior, including 390px drawer geometry, Files/Context switching, file selection close, Settings layering, Properties/Pi access, streaming continuity, Escape/scrim dismissal, breakpoint close, reduced motion, touch targets, and no overflow.
  - Include a deterministic 900px tracer for opposite-edge intermediate geometry, modal focus/inertness, explicit/Escape/scrim dismissal, mutual exclusion, breakpoint reset, and absence of layout persistence writes.
  - `pnpm test:e2e:write` for fixture-scoped autosave timing, keyboard flush, queued in-flight edits, retry, conflict/reload, transition safety, rename, and persisted-layout regressions.
  - Include fixture-scoped read/write tracers showing that a resolved wikilink opens the intended note, keyboard activation works, ambiguous/missing targets do not navigate, and a dirty-draft activation uses the same flush/wait/discard rules as file-tree/search selection.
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
- Use Source/Rendered user-facing labels, default to source-preserving Rendered Live Preview, and retain one persistent editor with Dashboard's source-identity/parser safeguards.
- Present complete resolvable note wikilinks as accessible Rendered navigation while preserving exact source, active-line reveal, deterministic inventory-based resolution, and parent-owned guarded transitions.
- Replace the normal Save button with an approximately 750ms parent-owned single-flight autosave coordinator, immediate `Mod-s` flush, explicit Retry/Reload recovery, and the existing versioned local API authority.
- Adopt the documented Coordinator editor metric baseline and border-restrained button grammar without importing Coordinator's product chrome or changing Dashboard's 800px document ownership.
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
- Autosave introduces timer, generation, response-order, and source-transition races; model them explicitly, capture source identity/version/generation per request, serialize one in-flight write per source, and cover delayed responses with fake timers and deterministic E2E.
- Process-global root switching can make another tab stale; bind source reads and mutations to the opened root, capture the accepted root before asynchronous work, and verify identical path/content across two roots cannot redirect a stale operation.
- Pausing after failure can leave a visibly dirty draft longer than explicit save did; persistent Retry and calm error copy make recovery intentional without an uncontrolled loop.
- Background parser progress can trigger extra decoration work; compare syntax-tree identity and retain visible-range bounds so correctness does not become whole-document churn.
- Wikilink widgets can steal editor focus, activate the wrong ambiguous note, or bypass dirty-draft protection; mitigate with pure deterministic resolution, unavailable ambiguous/missing states, native keyboard/focus semantics, active-line source reveal, and reuse of the existing guarded transition coordinator.

## Design Updates

| Date | Feedback / Discovery | Preserve | Change | Non-Goals | Status |
|---|---|---|---|---|---|
| 2026-07-15 | Post-review user feedback: replace the mobile left sidebar with a left-sliding surface and provide tabs for current left- and right-sidebar content. | Desktop three-pane and then-current intermediate two-pane layouts; editor, file, Properties, Pi, Settings, routes, APIs, persistence, and safety behavior; accepted visual foundation. | At <=760px, make the editor persistent and move existing support surfaces into a modal left drawer with `Files` and `Context` tabs, accessible dismissal/focus behavior, and ephemeral tab/open state. | No routes, bottom navigation, swipe-only behavior, new inspector content, or backend/config changes. | implemented; intermediate behavior later revised by the following design update |
| 2026-07-15 | User confirmed that the 761-1120px hidden-Context state is unacceptable and selected collapsed-by-default slideout overlays for both sidebars. | Desktop three-pane behavior; full-width combined mobile drawer; Files, Context, editor, routes, APIs, persisted layout, and safety behavior. | From 761-1120px, compact edge triggers open mutually exclusive left Files and right Context modal overlays without changing saved desktop layout state. | No new routes, persistent responsive state, duplicate feature surfaces, tablet bottom navigation, or backend/config changes. | implemented; deterministic verification complete, manual confirmation pending |
| 2026-07-15 | User approved the first editor convergence toward Coordinator architecture. | Dashboard PKM context, one canonical Markdown document, YAML/Pi/sidebar workflows, and filesystem authority. | Added the persistent parser-backed Raw/Readable editor, source versions, explicit keyboard/button save, and conflict/reload recovery. | No shared package, WYSIWYG, third mode, automatic merge, or Coordinator modification. | implemented in `c535ffe` with guard hardening in `db737ad`; superseded interaction labels/save scheduling are replanned below |
| 2026-07-15 | User expanded the Change to finish reconciliation against Coordinator's current editor visuals and adopt Obsidian-like autosave. | Persistent CodeMirror, source identity/history reset, versioned atomic writes, defensive parser exclusions, visible-range bounds, Dashboard workbench and workflows. | Renamed user-facing modes to Source/Rendered, defaulted Rendered, added approximately 750ms single-flight autosave with queued generations and keyboard flush, failure Retry/conflict Reload, background-parser updates, and the documented Coordinator metrics/button grammar. | No third/WYSIWYG document, uncontrolled retry, API/filesystem authority in the editor, shared package, or Coordinator edits. | implemented and broadly verified; representative manual comparison and fresh review remain pending |
| 2026-07-16 | Owner acceptance feedback found the claimed Coordinator reconciliation incomplete. | Rendered default and `1.68` rhythm; exact-source/autosave lifecycle; Dashboard workbench, YAML/Pi, filesystem, and responsive behavior. | Correct effective Source line-height from `1.6` to `1.4`; make Rename/Retry primary and Cancel/Reload secondary; reconcile Epic/PRD vocabulary; retire the competing conflict-safe-saving private plan; strengthen computed-style evidence and Storybook reruns. | No redesign, Rendered-default change, authority change, new save contract, Coordinator edit, or planned source-limit/browser-unload implementation. | implemented and broadly verified; independent review remediation is automated and owner side-by-side confirmation remains pending |
| 2026-07-16 | Independent review reproduced cross-root stale-tab mutation and closed-scrim accessibility defects. | Existing routes, Rendered default, autosave timing, version conflicts, Dashboard workbench, YAML/Pi, and responsive pane behavior. | Require the opened root on note writes/renames, guard source reads/reloads, capture immutable request root authority, return `vault_root_conflict`, remove closed scrims from the accessibility tree, and reconcile supporting truth/evidence. | No per-tab server session, route redesign, cross-repository package, breakpoint change, or Coordinator modification. | review remediation implemented; broad regression verification and owner comparison remain |
| 2026-07-16 | Fresh review found stale-root Pi provider context plus exact-source/parser edge cases that the green suite did not cover. | Existing read-only Pi tools, Source/Rendered product model, provider behavior, transcript UX, and `DASH-004`/`DASH-011` requirements. | Require opened-root authority on prompts; retain untouched line separators through edits; add Setext, nested emphasis/strong, empty-task, and inline-HTML behavior plus evidence. | No new Pi capability, provider, write tool, raw filesystem access, preview mode, route, breakpoint, or Coordinator modification. | review remediation implemented; broad regression verification and owner comparison remain |
| 2026-07-16 | Owner inspection showed complete note wikilinks remain inert literal text in Rendered and requested that activation open the target note. | One canonical Markdown document, Source/Rendered modes, exact active-line reveal, bounded decoration, existing autosave/conflict/navigation guards, Dashboard workbench, and all remaining literal extension syntax. | Treat complete non-embed note wikilinks as a supported Rendered interaction; resolve exact paths or unique stems from the loaded note inventory; inject parent-owned guarded navigation; add parser/resolver, Storybook, accessibility, and deterministic E2E evidence. | No embed rendering, full Obsidian semantics, link creation/autocomplete, backlinks, external/cross-vault resolution, heading/block scrolling, rename rewriting, new route, filesystem scan, or Coordinator modification. | implemented and broadly verified under task 16; fresh independent review and owner confirmation remain pending |
| 2026-07-16 | Fresh independent review reproduced a stale-version rename overwrite chain and found uppercase `.MD` resolver drift plus an inline-action touch-target concern. | Parent-owned navigation and mutation authority, one exact source, Rendered inline link geometry, responsive workbench, and remaining literal extension syntax. | Require the current opened version for every rename and reject stale source under the vault mutation lock; resolve `.md` case-insensitively; explicitly retain the standard inline-text target exception for wikilinks while discrete controls remain 44px at narrow widths. | No autosave redesign, overlapping 44px inline boxes, route change, full Obsidian semantics, or Coordinator modification. | safe remediation implemented; broad regression verification and exact-commit rereview pending |
