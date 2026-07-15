# Design: UI Cleanup and Reconciliation

## Context

Dashboard already implements a resizable/collapsible file pane, flexible editor, and contextual properties/plugin pane on desktop; the right pane is removed at intermediate widths; and the file browser currently stacks above the editor on narrow screens. The visual reconciliation is implemented and independently reviewed. Post-review mobile feedback now replaces only that narrow-screen composition: the editor remains primary while supporting file and context surfaces move into a left-edge drawer.

The shared foundation now uses a darker three-level Zinc hierarchy, Geist Sans/Mono, named Lucide icons, semantic radii, a 4px spacing rhythm, explicit focus treatment, restrained motion, and consistent control/state roles. The promoted draft already recorded most of those values but did not define the user outcome, affected Stories, observable acceptance, or the boundary between visual reconciliation and structural redesign.

Rendered and deterministic inspection on 2026-07-15 confirmed that the existing desktop and intermediate layouts should be retained. The narrow stacked layout is functional but no longer accepted because it consumes editor space and hides Properties/Pi access. The Dashboard Stitch workbench still supplies only visual cues for density, hierarchy, editor primacy, and quiet note context; the accepted drawer comes from direct user feedback rather than prototype structure.

## Goals / Non-Goals

**Goals:**

- Reconcile the existing workbench to the shared Zinc, Geist, Lucide, geometry, focus, motion, and state foundation.
- Preserve Dashboard's desktop and intermediate information architecture, navigation, interactions, and safety semantics while revising the narrow-screen container and access pattern.
- Keep the editor continuously primary at or below 760px and make existing file and context surfaces available through a two-tab left-edge drawer.
- Make component states consistently readable across file browsing, editing, saving, renaming, Settings, metadata, search, sidebars, and Pi chat.
- Keep the app-owned style guide and affected Epic presentation truth aligned with the implementation.
- Establish repeatable Storybook, accessibility, responsive E2E, and manual visual evidence for the reconciled states.

**Non-Goals:**

- Add, remove, reorder, or relocate desktop/intermediate panes, routes, controls, data, or workflows beyond the accepted narrow-screen drawer.
- Adopt the Stitch top navigation, bottom status-bar anatomy, richer inspector, mobile routes/bottom navigation, or unimplemented product capabilities.
- Change filesystem behavior, route or payload shapes, application state transitions, the layout persistence mechanism or root scoping, search semantics, editor behavior, or Pi agent authority; the accepted sidebar default and clamp normalization is the only persistence-value compatibility change.
- Add light mode, authentication UI, metadata editing, relations, backlinks, new plugins, or new LLM workflows.
- Create a new Epic or Story solely for styling.

## Planning Interview / Story Refinement

- Scope boundary reviewed: the completed visual reconciliation remains accepted, while direct mobile feedback expands the Change to one bounded responsive interaction redesign at the existing 760px breakpoint.
- User decisions: preserve the existing desktop/intermediate workbench; at mobile widths, slide the supporting sidebar in from the left and provide one tab for current left-sidebar content and one for current right-sidebar content; use Stitch only as a visual reference; modify existing Stories rather than create a styling or mobile-navigation Epic.
- Assumptions: current feature state and MSW/Playwright fixtures can represent the required UI states; new state is client-local drawer open/closed and active-tab state only.
- Deferred scope: light mode, broader shell redesign, mobile routes/bottom navigation, swipe-only gestures, new inspector content, auth/provider onboarding, and new knowledge or LLM capabilities.
- Story boundaries challenged: one cross-cutting styling Story would duplicate the UI-bearing behavior already owned by ten existing Stories, so the Change instead adds presentation clauses and evidence to those owners.
- Requirements refined: existing functional Requirements remain stable; `DASH-E001/DASH-012 R4-S3` changes from stacked narrow layout to editor-first drawer behavior and new Scenario `R4-S5` owns the two-tab mobile access contract.
- Scenario gaps considered: drawer open/closed state, Files/Context tab state, focus trap and return, Escape/scrim dismissal, selection-driven close, breakpoint transitions, streaming continuity, reduced motion, touch targets, overflow, and current empty/error/read-only states all require explicit evidence.
- Open questions that block implementation: none.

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
- Preserves all current Requirement/Scenario IDs while revising the meaning of `DASH-012 R4-S3` and adding genuinely new `R4-S5` for the mobile drawer/tab behavior.
- Preserves desktop/intermediate implementation and verification confidence; narrow responsive evidence must be replaced during implementation.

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
| `DASH-E001/DASH-004` | R1 / R1-S1, R1-S2; R4 / R4-S1 | Raw/rendered controls expose pressed, hover, focus, and disabled states with shared control geometry; empty states remain quiet and readable in both modes. |
| `DASH-E001/DASH-005` | R2 / R2-S1, R2-S2, R2-S3; R3 / R3-S1, R3-S2 | Dirty, saving, saved, read-only, and save-failed presentation is textually and visually distinct, preserves the draft, and never relies on color alone. |
| `DASH-E001/DASH-006` | R1 / R1-S1, R1-S2; R2 / R2-S1, R2-S2, R2-S3; R4 / R4-S1, R4-S2 | Title editing, cancel, invalid, collision, and read-only states use consistent input/action/error treatment; long titles and tree names remain identifiable without horizontal overflow. |
| `DASH-E001/DASH-010` | R1 / R1-S1, R1-S2; R2 / R2-S1; R3 / R3-S1, R3-S2 | Settings keeps its existing modal flow while labels, technical values, plugin enablement, actions, disabled/read-only states, focus order, and close recovery use the shared contract; its mobile entry point remains in `Files`. |
| `DASH-E001/DASH-012` | R1 / R1-S1-R1-S3; R2 / R2-S1-R2-S3; R4 / R4-S1-R4-S5 | Pane surfaces, resize handles, rails, controls, icons, focus, touch targets, and reduced motion retain the shared foundation; both desktop sidebars default to 320px and share a 260-480px resize range; desktop and intermediate composition remain unchanged; at or below 760px the editor remains primary and a modal left-edge drawer exposes `Files` and `Context` tabs without horizontal overflow. |
| `DASH-E002/DASH-003` | R1 / R1-S1, R1-S2; R2 / R2-S1, R2-S2 | Property labels use interface typography; keys and structured values use technical typography; normal, empty, and invalid-YAML states remain distinct and readable in the desktop right pane and mobile `Context` tab. |
| `DASH-E003/DASH-009` | R1 / R1-S1-R1-S3; R3 / R3-S1, R3-S2; R4 / R4-S3 | Search input and flat result mode retain title/path/snippet anatomy while loading, selected, no-result, and recoverable error states use the shared state contract. |
| `DASH-E004/DASH-011` | R1 / R1-S3; R2 / R2-S1-R2-S3; R3 / R3-S1-R3-S5; R5 / R5-S2 | Disabled, unavailable, ready, streaming, queued, abort, and error states remain subordinate to the note and visually distinct; on mobile the same Pi surface appears under `Context`, and closing the drawer does not cancel an active run or change prompt lifecycle. |

### Planned Implementation And Evidence Map

| Stories | Current implementation surface | Planned evidence |
|---|---|---|
| `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, `DASH-010`, `DASH-012`, `DASH-003`, `DASH-009`, `DASH-011` | `apps/web/src/App.tsx`, `apps/web/src/styles.css` | Updated `Implemented By` rows after implementation; Storybook state checks, fixture-backed Playwright, contrast/focus inspection, and manual desktop/mobile confirmation mapped to the affected Scenarios. |
| Editor-specific `DASH-004`, `DASH-005` | `apps/web/src/MarkdownEditor.tsx`, `apps/web/src/MarkdownPreview.tsx`, associated styles | Existing editor/preview Storybook stories plus targeted focus, empty, dirty, and failure coverage where the production components expose those states. |
| Shared workbench states | `apps/web/src/App.stories.tsx`, `apps/web/src/storyFixtures.ts`, `tests/e2e/dashboard-fixture.spec.ts` | Preserve Ready, ReadOnly, and ServiceUnavailable; add mobile drawer closed, Files open, Context open, no-selection, YAML-error, Pi-unavailable/streaming, breakpoint-transition, and reduced-motion states. |

## Epic File Rules

- Do not create a new Epic or Story for the visual system.
- Preserve all legacy Story, Requirement, and Scenario IDs; add only new `DASH-012 R4-S5` for genuinely new behavior.
- Update presentation clauses, narrow responsive access behavior, implementation maps, verification maps, and real gaps affected by the revision.
- Keep feature logic, server state transitions, route/payload contracts, persistence authority, and safety semantics unchanged.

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

Retain completed Option 1 and add Mobile Revision Option A. The Zinc/Geist/Lucide foundation, desktop sidebars, and current feature surfaces remain the implementation baseline. At or below 760px, render the editor as the only persistent layout region and present supporting content in a modal left-edge drawer with `Files` and `Context` tabs.

Retain existing feature state, event handlers, responsive breakpoints, layout persistence mechanism and root scoping, and API calls. The existing layout route and payload remain stable while desktop defaults and clamp policy remain 320px and 260-480px. Mobile drawer open/closed and active-tab state are ephemeral browser state: first open defaults to `Files`, later opens restore the last tab during the current page session, and reload resets to `Files`. Do not persist this state to `.dashboard/config.json`.

Reuse the existing file/search/Settings and Properties/Pi render surfaces rather than cloning interactive DOM. At any viewport, each labeled control and form field must mount in only one active container so IDs, focus order, live regions, and streaming state are not duplicated. Crossing above 760px closes the mobile drawer without writing desktop layout state. Selecting a file or search result closes the drawer and returns the user to the editor; opening Settings closes the drawer before presenting the existing modal. Closing the drawer while Pi is streaming hides presentation only and does not abort the run.

## Client And API Boundary

- Current clients: Dashboard Vite React web client backed by the existing local Node API.
- Plausible future clients: unchanged and out of scope.
- Reusable product capabilities: existing directory browsing, editing, metadata, search, sidebars, Settings, and Pi chat workflows remain reusable; only the mobile presentation container changes.
- API or typed contract: route and payload shape unchanged; the layout response and persisted config normalize widths to the accepted bounds.
- OpenAPI plan, if HTTP-facing: not applicable; no endpoint or payload-shape changes.
- Backend platform exposed directly to clients?: unchanged; the browser continues through the local API.
- Client-specific presentation or local state: CSS tokens, bundled fonts, icon components, existing root-scoped desktop layout values, and new ephemeral mobile drawer open/active-tab state.
- Rationale: the revised mobile access pattern does not require new backend authority, routes, payloads, schema, or persisted config; it reuses the same browser-owned feature state in a different responsive container.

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

The current app has the correct feature and desktop product shape. A bounded mobile overlay keeps the editor primary, makes both supporting surfaces reachable, and avoids new routes, persistence, backend work, or duplicated capability state. It is the smallest design that directly satisfies the revised user feedback and remains practical to verify through Storybook and Playwright.

## Experience Design

- Applicability: required.
- Confirmed direction: **Preserve The Workbench; Make Mobile Editor-First** — retain the accepted desktop/intermediate shell and visual foundation, while replacing the narrow stacked browser with a left-edge `Files` / `Context` drawer.
- User confirmation: 2026-07-15; the user retained the existing workbench overall and explicitly revised the mobile left sidebar into a slide-in two-tab surface containing the current left- and right-sidebar content.
- Reference artifacts: `docs/style-guide.md`; Dashboard Stitch project `projects/9409162749108374739`, design system `assets/c1c7d650535844b293325040175e01d8`, and screen `0d0280858a384ab5ab1a23d4741bcd43` as visual reference only; Taylor UI Foundations dark asset `assets/65a071701fc24ebeaf695d1a226d5c36` as the shared mode reference.

### User Flow And Information Architecture

- Preserve the desktop file-browser -> selected-note editor -> note-context reading order.
- On mobile, keep the selected-note editor continuously present. A single persistent trigger opens the supporting drawer; `Files` contains Dashboard/Settings, search, refresh, and the current tree/results; `Context` contains Properties followed by enabled Pi chat.
- First drawer open defaults to `Files`; later opens restore the last selected tab during the current page session. Reload resets to `Files`.
- Selecting a file or search result closes the drawer and reveals the selected note. Opening Settings closes the drawer before the existing Settings dialog opens.
- Closing the drawer preserves search input, expanded folders, selected note, Properties state, chat transcript, and any active Pi stream; it changes visibility only.
- Preserve directory selection, search, raw/rendered switching, save, rename, desktop sidebar resize/collapse, properties, and Pi chat behavior.
- Do not add prototype navigation, commands, inspector sections, status-bar fields, or routes.
- Keep the editor visually primary and Pi chat subordinate to selected-note work.

### Responsive Composition

- Standard desktop: preserve the current constrained left pane, flexible editor, and constrained right pane, including user-resized widths and collapsed rails.
- Below the existing 1120px breakpoint: preserve the current left-pane/editor composition and hide the right pane.
- At or below the existing 760px breakpoint: remove the file browser from document flow, keep the editor as the persistent one-track surface, and expose a full-height modal drawer from the left.
- Size the drawer to `min(360px, calc(100vw - 48px))` so a visible scrim remains available for dismissal even on narrow devices.
- Drawer closed: translate fully off-canvas and remove its contents from keyboard/screen-reader interaction. Drawer open: place it above the editor with a subdued canvas scrim; do not resize or horizontally shift the editor.
- Preserve existing no-horizontal-overflow, wrapped-name, 44px narrow-screen targets, dialog stacking, and status-row stacking. Settings/directory dialogs remain above the drawer layer.
- At 761-1120px, retain the existing two-pane behavior; this revision does not introduce a tablet drawer or expose the right pane there.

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

- None. The user confirmed the drawer side, tab count, and content ownership. Light mode, tablet drawer behavior, swipe gestures, mobile routes/bottom navigation, and broader structural prototype ideas are explicitly deferred.

## ADRs

- Required: no.
- ADR path: not applicable.
- Decision summary: adopt app-level visual dependencies and tokens plus a bounded client-local mobile drawer without changing backend architecture, routes, authority, or persisted config.
- Reconsider when: Dashboard adds theming, multiple visual modes, a component package, tablet context access, mobile routes, bottom navigation, or a broader structural navigation redesign.

## Implementation Constraints

- Do not change routes, payload shapes, API call sites, feature state transitions, desktop/intermediate pane order, breakpoints, the resize/collapse persistence mechanism, or root scoping; the accepted 320px defaults and 260-480px normalization bounds remain intentional.
- At or below 760px, mount file and context content in one mobile drawer rather than duplicating hidden desktop forms, IDs, live regions, or Pi state. Breakpoint transitions must close the drawer without persisting or overwriting desktop sidebar state.
- Keep drawer open/closed and active-tab state ephemeral. Do not add it to `.dashboard/config.json`, the layout API, or vault-core.
- Preserve current file/search/Settings and Properties/Pi content ownership. Do not make the drawer a new route, plugin host, data boundary, or feature state owner.
- Keep all filesystem and write-safety behavior untouched.
- Use semantic tokens in component CSS; raw colors belong only in the global token layer or documented exceptional state rules.
- Bundle fonts locally through Fontsource; do not add runtime font-CDN requests.
- Use named Lucide imports, not a dynamic icon loader or whole-library import.
- Preserve text or `aria-label` on icon-only controls and hide decorative icons from assistive technology.
- Do not rewrite the app into a new styling architecture as part of visual cleanup; reconcile the existing CSS in bounded slices.
- Preserve the file-tree marker column, hierarchy, wrapped labels, whole-row interaction, and accessible names while using accepted Lucide `FileText`, `Folder`, and `FolderOpen` states; reserve bespoke markers for future domain semantics.
- Keep Storybook fixture-only and Playwright fixture-scoped; do not use the real vault for automated visual verification.

## Verification Strategy

- Focused automated tests:
  - Storybook interaction/accessibility checks for Ready, ReadOnly, ServiceUnavailable, editor/preview states, and added representative state fixtures.
  - Add production-component mobile states for drawer closed, Files open, Context open, invalid YAML, no selection, Pi unavailable, and Pi streaming.
  - Targeted assertions for dialog/tab semantics, accessible names, selected tab, focus trap/return, hidden-panel inertness, pressed/disabled states, focus visibility hooks, and state copy.
- Broad supporting gates:
  - `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:storybook`, and `pnpm build-storybook`.
- Deterministic E2E:
  - `pnpm test:e2e` for read-only fixture workflows and responsive behavior, including 390px drawer geometry, Files/Context switching, file selection close, Settings layering, Properties/Pi access, streaming continuity, Escape/scrim dismissal, breakpoint close, reduced motion, touch targets, and no overflow.
  - `pnpm test:e2e:write` only for existing fixture-scoped save, rename, and persisted-layout regressions when those surfaces change.
- Live-provider or external-service playtests:
  - Not required; Pi state presentation uses deterministic fake/unavailable fixtures.
- Manual UI confirmation:
  - Required at desktop for ready, read-only, no-selection, search, Settings/directory dialog, property, save-state, and Pi-state surfaces.
  - Required at 390px for drawer trigger, slide/scrim feel, Files/Context tabs, selection-driven close, Settings/dialog stacking, Properties/Pi states, focus return, touch targets, and overflow behavior.
  - Confirm editor primacy, hierarchy, density, focus visibility, state distinction, long-name wrapping, and absence of horizontal overflow.
- Debug/log inspection:
  - Browser console should contain no new errors; no private note bodies or runtime state should appear in durable evidence.

## Decisions

- Modify existing UI-bearing Stories; create no styling Epic or Story.
- Preserve desktop/intermediate information architecture, navigation, interactions, route/payload shapes, and layout persistence mechanism while applying the accepted sidebar default/bounds normalization.
- Replace only the <=760px stacked browser with an editor-first left drawer using `Files` and `Context` tabs; keep drawer state ephemeral and current feature state authoritative.
- Use the shared Zinc/Geist/Lucide foundation with Steel Blue action/focus and sparse Burnished Orange emphasis.
- Keep Dashboard-specific file-tree density, wrapping, markers, selected state, and flat search results.
- Treat the Dashboard Stitch workbench as visual reference only.
- Require Storybook, fixture-backed responsive E2E, accessibility/contrast checks, and manual desktop/mobile confirmation.

## Risks / Trade-Offs

- Cross-cutting token changes can regress low-visibility states even when primary screens look correct; mitigate with explicit state fixtures and contrast checks.
- Adding font and icon dependencies increases the browser package surface slightly; mitigate with self-hosted variable font packages and named tree-shakeable icon imports.
- Existing custom CSS is broad, so an all-at-once rewrite would be hard to review; implement foundation and component states in bounded slices.
- The accepted mobile expansion can invite incidental shell cleanup; treat any route, tablet/desktop pane, breakpoint, persisted-layout, unrelated control-placement, or feature-workflow change as a new stop condition requiring replan.
- A modal drawer can lose focus, leave hidden controls reachable, or duplicate IDs/state when content is rendered twice; mitigate with one active mount per surface, tab/dialog semantics, inert background, focus trap/return, and deterministic accessibility checks.
- Closing the drawer during an active Pi stream could accidentally abort or remount the session; keep chat state above the responsive container and verify continuity through close/reopen.
- The accepted mobile-only drawer creates an intentional asymmetry: Context is available at <=760px and >1120px but remains hidden at 761-1120px. Keep that boundary explicit and revisit tablet access separately if it proves confusing.

## Design Updates

| Date | Feedback / Discovery | Preserve | Change | Non-Goals | Status |
|---|---|---|---|---|---|
| 2026-07-15 | Post-review user feedback: replace the mobile left sidebar with a left-sliding surface and provide tabs for current left- and right-sidebar content. | Desktop three-pane and intermediate two-pane layouts; editor, file, Properties, Pi, Settings, routes, APIs, persistence, and safety behavior; accepted visual foundation. | At <=760px, make the editor persistent and move existing support surfaces into a modal left drawer with `Files` and `Context` tabs, accessible dismissal/focus behavior, and ephemeral tab/open state. | No tablet drawer, routes, bottom navigation, swipe-only behavior, new inspector content, or backend/config changes. | user confirmed; implementation-ready after `/sdd-change --replan` |
