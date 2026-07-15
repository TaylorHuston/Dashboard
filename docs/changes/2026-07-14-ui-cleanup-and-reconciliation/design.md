# Design: UI Cleanup and Reconciliation

## Context

Dashboard already implements the intended workbench: a resizable/collapsible file pane, flexible editor, and contextual properties/plugin pane on desktop; the right pane is removed at intermediate widths; and the file browser stacks above the editor on narrow screens. The current interface uses warm near-black tokens, system UI fonts, custom inline SVG icons, and component-specific state styling.

The shared foundation now uses a darker three-level Zinc hierarchy, Geist Sans/Mono, named Lucide icons, semantic radii, a 4px spacing rhythm, explicit focus treatment, restrained motion, and consistent control/state roles. The promoted draft already recorded most of those values but did not define the user outcome, affected Stories, observable acceptance, or the boundary between visual reconciliation and structural redesign.

Rendered inspection on 2026-07-15 confirmed that the existing desktop and narrow layouts are functional and should be retained. The Dashboard Stitch workbench supplies useful visual cues for density, hierarchy, editor primacy, and quiet note context, but it also contains structural ideas that are not implemented behavior. This Change adopts only its compatible visual qualities.

## Goals / Non-Goals

**Goals:**

- Reconcile the existing workbench to the shared Zinc, Geist, Lucide, geometry, focus, motion, and state foundation.
- Preserve Dashboard's current information architecture, responsive behavior, navigation, interactions, and safety semantics.
- Make component states consistently readable across file browsing, editing, saving, renaming, Settings, metadata, search, sidebars, and Pi chat.
- Keep the app-owned style guide and affected Epic presentation truth aligned with the implementation.
- Establish repeatable Storybook, accessibility, responsive E2E, and manual visual evidence for the reconciled states.

**Non-Goals:**

- Add, remove, reorder, or relocate panes, routes, navigation, controls, or workflows.
- Adopt the Stitch top navigation, bottom status-bar anatomy, richer inspector, mobile drawer model, or unimplemented product capabilities.
- Change filesystem behavior, route or payload shapes, application state transitions, the layout persistence mechanism or root scoping, search semantics, editor behavior, or Pi agent authority; the accepted sidebar default and clamp normalization is the only persistence-value compatibility change.
- Add light mode, authentication UI, metadata editing, relations, backlinks, new plugins, or new LLM workflows.
- Create a new Epic or Story solely for styling.

## Planning Interview / Story Refinement

- Scope boundary reviewed: visual-led UI reconciliation with no workflow or structure change, plus the accepted shared sidebar default/bounds normalization needed to implement the confirmed geometry.
- User decisions: preserve the existing three-pane flow, responsive behavior, navigation, and interactions; use Stitch only as a visual reference; modify existing Stories rather than create a styling Epic.
- Assumptions: current component state and MSW/Playwright fixtures can represent the required UI states; semantic markup may change only where accessibility or icon integration requires it.
- Deferred scope: light mode, shell redesign, mobile drawers/tabs, new inspector content, auth/provider onboarding, and new knowledge or LLM capabilities.
- Story boundaries challenged: one cross-cutting styling Story would duplicate the UI-bearing behavior already owned by ten existing Stories, so the Change instead adds presentation clauses and evidence to those owners.
- Requirements refined: existing functional Requirements remain stable; visual acceptance attaches to the existing Scenarios listed below.
- Scenario gaps considered: keyboard focus, touch target, selected-versus-focused state, reduced motion, read-only/disabled, loading, empty, error, save lifecycle, service unavailable, and narrow-viewport states all require explicit evidence.
- Open questions that block implementation: none.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: modified presentation requirements and evidence; no capability or Story ownership change.

#### Story Changes

- Modified: `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, `DASH-010`, and `DASH-012`.
- Added: none.
- Removed: none.

#### Supersedes / Reconciles

- Replaces warm-token, system-font, custom-action-icon, and inconsistent component-state assumptions in the current app style guide and implementation.
- Preserves all current Requirement/Scenario IDs, implementation behavior, verification confidence, and existing gaps.
- Adds presentation-specific `Implemented By`, scenario-mapped `Verified By`, and honest visual/manual gaps during implementation.

### Update Epic: DASH-E002 Typed Metadata

- Target Epic: `docs/epics/DASH-E002-typed-metadata/epic.md`
- Change Type: modified presentation requirements and evidence for `DASH-003`; no metadata behavior change.

### Update Epic: DASH-E003 Relations And Discovery

- Target Epic: `docs/epics/DASH-E003-relations-and-discovery/epic.md`
- Change Type: modified presentation requirements and evidence for `DASH-009`; no query, indexing, or result-selection change.

### Update Epic: DASH-E004 LLM-Assisted Knowledge Work

- Target Epic: `docs/epics/DASH-E004-llm-assisted-knowledge-work/epic.md`
- Change Type: modified presentation requirements and evidence for `DASH-011`; no plugin, provider, prompt, context, or tool-authority change.

## Observable Requirement And Scenario Reconciliation

Existing Requirement and Scenario IDs remain stable. Implementation updates their text only where necessary to make these observable presentation expectations durable.

| Story | Existing Requirement / Scenarios | Observable reconciliation |
|---|---|---|
| `DASH-E001/DASH-001` | R2 / R2-S1, R2-S2; R3 / R3-S1 | Directory dialog, navigation rows, confirm/cancel actions, validation, disabled controls, and recovery messages use the shared hierarchy and visible keyboard focus without changing activation behavior. |
| `DASH-E001/DASH-002` | R1 / R1-S1; R2 / R2-S1; R4 / R4-S1, R4-S2 | Tree rows retain wrapped names, the compact marker column, `Folder` / `FolderOpen` directory states, `FileText` note markers, and 12px depth indentation; selection is tonal, while keyboard focus remains independently visible. |
| `DASH-E001/DASH-004` | R1 / R1-S1, R1-S2; R4 / R4-S1 | Raw/rendered controls expose pressed, hover, focus, and disabled states with shared control geometry; empty states remain quiet and readable in both modes. |
| `DASH-E001/DASH-005` | R2 / R2-S1, R2-S2, R2-S3; R3 / R3-S1, R3-S2 | Dirty, saving, saved, read-only, and save-failed presentation is textually and visually distinct, preserves the draft, and never relies on color alone. |
| `DASH-E001/DASH-006` | R1 / R1-S1, R1-S2; R2 / R2-S1, R2-S2, R2-S3; R4 / R4-S1, R4-S2 | Title editing, cancel, invalid, collision, and read-only states use consistent input/action/error treatment; long titles and tree names remain identifiable without horizontal overflow. |
| `DASH-E001/DASH-010` | R1 / R1-S1, R1-S2; R2 / R2-S1; R3 / R3-S1, R3-S2 | Settings keeps its existing modal flow while labels, technical values, plugin enablement, actions, disabled/read-only states, focus order, and close recovery use the shared contract. |
| `DASH-E001/DASH-012` | R1 / R1-S1-R1-S3; R2 / R2-S1-R2-S3; R4 / R4-S1-R4-S4 | Pane surfaces, resize handles, rails, controls, icons, focus, touch targets, and reduced motion adopt the shared foundation while current desktop/intermediate/narrow composition remains unchanged; both desktop sidebars default to 320px and share a 260-480px resize range; persistent panel-specific toggles stay anchored while the grid track and icon state transition. |
| `DASH-E002/DASH-003` | R1 / R1-S1, R1-S2; R2 / R2-S1, R2-S2 | Property labels use interface typography; keys and structured values use technical typography; normal, empty, and invalid-YAML states remain distinct and readable. |
| `DASH-E003/DASH-009` | R1 / R1-S1-R1-S3; R3 / R3-S1, R3-S2; R4 / R4-S3 | Search input and flat result mode retain title/path/snippet anatomy while loading, selected, no-result, and recoverable error states use the shared state contract. |
| `DASH-E004/DASH-011` | R1 / R1-S3; R2 / R2-S1-R2-S3; R3 / R3-S1-R3-S5; R5 / R5-S2 | Disabled, unavailable, ready, streaming, queued, abort, and error states remain subordinate to the note and visually distinct without changing prompt lifecycle or narrow-layout behavior. |

### Planned Implementation And Evidence Map

| Stories | Current implementation surface | Planned evidence |
|---|---|---|
| `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, `DASH-010`, `DASH-012`, `DASH-003`, `DASH-009`, `DASH-011` | `apps/web/src/App.tsx`, `apps/web/src/styles.css` | Updated `Implemented By` rows after implementation; Storybook state checks, fixture-backed Playwright, contrast/focus inspection, and manual desktop/mobile confirmation mapped to the affected Scenarios. |
| Editor-specific `DASH-004`, `DASH-005` | `apps/web/src/MarkdownEditor.tsx`, `apps/web/src/MarkdownPreview.tsx`, associated styles | Existing editor/preview Storybook stories plus targeted focus, empty, dirty, and failure coverage where the production components expose those states. |
| Shared workbench states | `apps/web/src/App.stories.tsx`, `apps/web/src/storyFixtures.ts`, `tests/e2e/dashboard-fixture.spec.ts` | Preserve Ready, ReadOnly, and ServiceUnavailable; add or extend representative no-selection, dirty/save-failure, search, YAML-error, Pi-unavailable, and narrow-layout states as needed. |

## Epic File Rules

- Do not create a new Epic or Story for the visual system.
- Preserve all legacy Story, Requirement, and Scenario IDs.
- Update only presentation clauses, implementation maps, verification maps, and real gaps affected by the cleanup.
- Keep behavioral logic, state transitions, and safety semantics unchanged.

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

## Selected Approach

Use Option 1. Establish semantic CSS custom properties for the shared Zinc surfaces, text, action, accent, status, boundary, geometry, and motion roles. Add `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, and `lucide-react` to the web package; Fontsource imports keep both fonts bundled locally, and named Lucide imports keep unused icons tree-shakeable. Replace familiar action SVGs while preserving text or `aria-label` on the owning controls.

Retain existing component hierarchy, state, event handlers, responsive breakpoints, layout persistence mechanism and root scoping, and API calls. The existing layout route and payload remain stable while the shared defaults and clamp policy adopt 320px and 260-480px. Markup may change only where needed for semantic grouping, icon replacement, expanded touch hit areas, or accessibility. Reconcile bounded surfaces in a Requirement/Scenario-driven sequence and update Storybook states before broad visual rollout claims.

## Client And API Boundary

- Current clients: Dashboard Vite React web client backed by the existing local Node API.
- Plausible future clients: unchanged and out of scope.
- Reusable product capabilities: existing directory browsing, editing, metadata, search, sidebars, Settings, and Pi chat workflows remain reusable; sidebar geometry follows the accepted normalized default/bounds policy.
- API or typed contract: route and payload shape unchanged; the layout response and persisted config normalize widths to the accepted bounds.
- OpenAPI plan, if HTTP-facing: not applicable; no endpoint or payload-shape changes.
- Backend platform exposed directly to clients?: unchanged; the browser continues through the local API.
- Client-specific presentation or local state: CSS tokens, bundled fonts, icon components, existing browser UI state, and existing root-scoped `.dashboard/config.json` layout values.
- Rationale: the visual outcome does not require new backend authority, route, payload, or schema work; the accepted sidebar geometry does require the shared vault-core normalizer used by the existing layout API to agree with the browser.

## Alternatives Considered

- Structural prototype adoption:
  - Why not: it changes flows and would require new product Requirements rather than satisfy visual cleanup.
- CSS-only partial restyle:
  - Why not: it contradicts the confirmed Geist and Lucide direction and would leave known drift unresolved.

## Why This Approach

The current app already has the correct product shape. A token-first in-place reconciliation produces the intended visual consistency while minimizing behavioral risk, retaining the strongest Dashboard-specific patterns, and making state verification practical through the existing Storybook and Playwright infrastructure.

## Experience Design

- Applicability: required.
- Confirmed direction: **Preserve The Workbench** — reconcile the existing Dashboard shell and components to the shared foundation without structural or behavioral change.
- User confirmation: 2026-07-15; the user explicitly selected visual-only reconciliation and rejected structural prototype adoption.
- Reference artifacts: `docs/style-guide.md`; Dashboard Stitch project `projects/9409162749108374739`, design system `assets/c1c7d650535844b293325040175e01d8`, and screen `0d0280858a384ab5ab1a23d4741bcd43` as visual reference only; Taylor UI Foundations dark asset `assets/65a071701fc24ebeaf695d1a226d5c36` as the shared mode reference.

### User Flow And Information Architecture

- Preserve the existing file-browser -> selected-note editor -> note-context reading order.
- Preserve Settings, directory selection, search, raw/rendered switching, save, rename, sidebar resize/collapse, properties, and Pi chat entry points and control placement.
- Do not add prototype navigation, commands, inspector sections, status-bar fields, or routes.
- Keep the editor visually primary and Pi chat subordinate to selected-note work.

### Responsive Composition

- Standard desktop: preserve the current constrained left pane, flexible editor, and constrained right pane, including user-resized widths and collapsed rails.
- Below the existing 1120px breakpoint: preserve the current left-pane/editor composition and hide the right pane.
- Below the existing 760px breakpoint: preserve the current one-track layout with the file browser stacked above the editor and capped near 34vh; do not introduce drawers, tabs, or route changes.
- Preserve existing no-horizontal-overflow, wrapped-name, 44px narrow-screen target, modal stacking, and status-row stacking behavior.

### Component And State Contract

- Surfaces: `#09090B` canvas; `#18181B` persistent primary work surfaces; `#27272A` raised, selected, interactive, and overlay surfaces. Use borders only for controls or same-tone boundaries that need separation; use no shadows.
- Typography: Geist Sans for interface labels and prose; Geist Mono for paths, IDs, code, timestamps, structured values, debug output, and technical metadata.
- Geometry: 4px rhythm; 2px rows, 4px controls/inputs, maximum 6px dialogs; 28px dense rows, 32px icon/toolbar controls, 36px standard inputs/buttons; preserve 44px touch hit areas.
- File tree: preserve 28px desktop row minimum, `4px 6px` row padding, 18px marker column, 5px internal gap, 12px depth indentation, wrapped labels, `Folder` / `FolderOpen` directory states, `FileText` note markers, and tonal selected state.
- Search: preserve 36px input, 12px input-to-results spacing, flat result mode, and title/path/snippet anatomy.
- State hierarchy: normal, hover, active/pressed, selected, keyboard focus, disabled/read-only, loading/saving/streaming, success/saved, warning/dirty, error/failure, empty/no-result, and unavailable states must remain distinguishable by text, icon/shape, or control semantics as well as color.
- Icons: use named Lucide imports for familiar settings, refresh, collapse/expand, close, save, abort, and disclosure actions; use `Folder` / `FolderOpen` for directory state and `FileText` for Markdown-note markers. Preserve the marker column, hierarchy, wrapping, row interaction, and accessible labels; reserve bespoke markers for future domain semantics that generic icons cannot express.

### Accessibility And Interaction

- Use a 2px Steel Blue (`#5D8DB8`) `:focus-visible` ring with 2px offset; focus must remain distinct from selection and active state.
- Preserve accessible names on every icon-only control; decorative icons remain hidden from assistive technology.
- Keep normal text at 4.5:1 and meaningful boundaries/icons at 3:1 or better against adjacent surfaces.
- Preserve keyboard operation and focus return for Settings and directory dialogs, tree disclosure, mode switching, sidebars, save, rename, and Pi chat.
- Use 150ms direct-control transitions and 200ms menu/disclosure/panel transitions; reduced motion removes nonessential transitions and animations.
- Do not rely on hover or color alone for any required state.

### Visual Direction

- Dark, precise, and utilitarian rather than warm, decorative, or SaaS-like.
- Neutral Zinc surfaces dominate; Steel Blue carries action/focus/information; Burnished Orange appears only as sparse attention or identity detail.
- Preserve Dashboard's compact file-native feel, flat panels, document-like editor, and restrained markers.
- Use the Stitch reference for density, quiet hierarchy, and editor primacy only.

### Open Design Questions

- None. Light mode and structural prototype ideas are explicitly deferred.

## ADRs

- Required: no.
- ADR path: not applicable.
- Decision summary: adopt app-level visual dependencies and tokens without changing architecture or product contracts.
- Reconsider when: Dashboard adds theming, multiple visual modes, a component package, or a structural navigation redesign.

## Implementation Constraints

- Do not change routes, payload shapes, API call sites, state transitions, pane order, breakpoints, the resize/collapse persistence mechanism or root scoping, or mobile composition; the accepted 320px defaults and 260-480px normalization bounds are intentional.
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
  - Targeted assertions for accessible names, pressed/disabled states, focus visibility hooks, and state copy where behavior is observable.
- Broad supporting gates:
  - `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:storybook`, and `pnpm build-storybook`.
- Deterministic E2E:
  - `pnpm test:e2e` for read-only fixture workflows and responsive behavior.
  - `pnpm test:e2e:write` only for existing fixture-scoped save, rename, and persisted-layout regressions when those surfaces change.
- Live-provider or external-service playtests:
  - Not required; Pi state presentation uses deterministic fake/unavailable fixtures.
- Manual UI confirmation:
  - Required at desktop for ready, read-only, no-selection, search, Settings/directory dialog, property, save-state, and Pi-state surfaces.
  - Required at 390px for the visible file-browser/editor states, dialogs, touch targets, and overflow behavior; the responsive contract intentionally hides the property and Pi sidebar.
  - Confirm hierarchy, density, focus visibility, state distinction, long-name wrapping, and absence of horizontal overflow.
- Debug/log inspection:
  - Browser console should contain no new errors; no private note bodies or runtime state should appear in durable evidence.

## Decisions

- Modify existing UI-bearing Stories; create no styling Epic or Story.
- Preserve current information architecture, responsive behavior, navigation, interactions, route/payload shapes, and layout persistence mechanism while applying the accepted sidebar default/bounds normalization.
- Use the shared Zinc/Geist/Lucide foundation with Steel Blue action/focus and sparse Burnished Orange emphasis.
- Keep Dashboard-specific file-tree density, wrapping, markers, selected state, and flat search results.
- Treat the Dashboard Stitch workbench as visual reference only.
- Require Storybook, fixture-backed responsive E2E, accessibility/contrast checks, and manual desktop/mobile confirmation.

## Risks / Trade-Offs

- Cross-cutting token changes can regress low-visibility states even when primary screens look correct; mitigate with explicit state fixtures and contrast checks.
- Adding font and icon dependencies increases the browser package surface slightly; mitigate with self-hosted variable font packages and named tree-shakeable icon imports.
- Existing custom CSS is broad, so an all-at-once rewrite would be hard to review; implement foundation and component states in bounded slices.
- Visual-only scope can tempt incidental layout cleanup; treat any route, pane, breakpoint, control-placement, or workflow change as a stop condition requiring replan.
