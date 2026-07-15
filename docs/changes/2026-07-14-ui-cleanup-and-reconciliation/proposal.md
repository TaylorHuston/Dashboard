# Proposal: UI Cleanup and Reconciliation

## Why

Dashboard already has the correct local-first three-pane workbench and the core interactions needed for daily Markdown work, but its visual implementation predates the current shared foundation. Warm-neutral tokens, system fonts, hand-authored icons, mixed control geometry, and uneven state treatments now diverge from the Zinc, Geist, Lucide, focus, motion, and density conventions used across Taylor's current workbenches.

The initial result was visual drift rather than a product-flow defect. After the visual reconciliation reached review, mobile feedback identified one bounded workflow problem: stacking the full file browser above the editor consumes the primary narrow-screen work surface, while the hidden right sidebar leaves Properties and Pi chat inaccessible. This Change now also reconciles that mobile access pattern without changing desktop or intermediate layout, routes, data, or authority.

## What Changes

- Reconcile Dashboard dark mode to the shared three-level Zinc surface hierarchy.
- Use Geist Sans for interface text and Geist Mono for paths, code, IDs, timestamps, and other technical metadata.
- Normalize spacing, radii, control heights, touch targets, borders, and pane density around the shared 4px rhythm.
- Replace familiar hand-authored action icons with named Lucide React icons while preserving accessible control names.
- Make focus, hover, active, selected, disabled, read-only, loading, empty, error, saving, saved, and unavailable states visually consistent and distinguishable.
- Standardize direct-control motion, panel motion, and reduced-motion behavior.
- Reconcile the file tree and flat search-result presentation while preserving their current density, wrapping, hierarchy, and behavior.
- At or below the existing 760px breakpoint, replace the stacked file-browser region with a left-edge overlay drawer containing `Files` and `Context` tabs. `Files` contains the current left-sidebar content; `Context` contains the current Properties and Pi surfaces.
- Update Dashboard's app-owned style guide, affected Epic Requirements/Scenarios and evidence maps, Storybook states, deterministic E2E coverage, and user-facing changelog entry during implementation.

The user-facing outcome is visual reconciliation plus this explicit mobile navigation refinement. Dashboard's existing three-pane desktop flow and two-pane intermediate flow remain unchanged. At narrow widths, the editor becomes the persistent primary surface and the supporting file/context surfaces move into the accepted drawer. Route and payload shapes, filesystem behavior, feature state, desktop sidebar persistence, and product authority remain unchanged. The accepted sidebar geometry refinement still normalizes shared layout config: both desktop sidebars default to 320px and clamp to 260-480px through the existing vault-core helper and layout API. Saved left widths from the former 220-259px range therefore reload at 260px; saved widths already within 260-480px remain authoritative. The Dashboard Stitch workbench remains a visual reference rather than a structural specification; the drawer is driven by direct user feedback, not structural prototype adoption.

## Target Repositories

- This repository (role: local-web-app).

## Epic Actions

### New Epic Directories

- None. Styling is not a new capability.

### Existing Epic Directory Updates

- `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- `docs/epics/DASH-E002-typed-metadata/epic.md`
- `docs/epics/DASH-E003-relations-and-discovery/epic.md`
- `docs/epics/DASH-E004-llm-assisted-knowledge-work/epic.md`

## Epic Story Changes

- Modify `DASH-E001/DASH-001` to make directory-dialog normal, focus, validation, disabled, and recovery presentation explicit without changing directory selection.
- Modify `DASH-E001/DASH-002` to reconcile file-tree density, hierarchy, wrapping, selected state, keyboard focus, and mobile placement inside the `Files` drawer tab without changing browse behavior.
- Modify `DASH-E001/DASH-004` to reconcile raw/rendered toggle and empty-state presentation without changing editor-mode behavior.
- Modify `DASH-E001/DASH-005` to make dirty, saving, saved, read-only, and save-failed states visually distinct without changing write authority or save behavior.
- Modify `DASH-E001/DASH-006` to reconcile title-edit, validation, collision, read-only, and long-name states without changing rename behavior.
- Modify `DASH-E001/DASH-010` to reconcile Settings hierarchy, controls, technical values, disabled/read-only states, and its mobile entry point within the `Files` tab without changing Settings behavior.
- Modify `DASH-E001/DASH-012` to own the shared workbench surface, typography, control, focus, motion, icon, touch-target, and revised narrow-screen drawer contract, including one new mobile-drawer Scenario under existing Requirement R4.
- Modify `DASH-E002/DASH-003` to reconcile property rows, technical values, empty state, invalid-YAML state, and mobile placement inside the `Context` drawer tab without changing metadata behavior.
- Modify `DASH-E003/DASH-009` to reconcile search input, loading, result, selected, no-result, and error states without changing query or result-selection behavior.
- Modify `DASH-E004/DASH-011` to reconcile plugin-disabled, provider-unavailable, streaming, queued, abort, error, and mobile `Context` tab states without changing Pi chat behavior.
- Preserve every existing Story ID and Requirement/Scenario ID. Add only the genuinely new `DASH-E001/DASH-012 R4-S5` mobile-drawer Scenario; do not invent a styling Story.

## Scope Decisions

- Confirmed:
  - Preserve Dashboard's current three-pane desktop flow and two-pane intermediate layout, navigation, interactions, and information architecture.
  - At or below 760px, keep the editor continuously available and replace the stacked file-browser region with a left-edge overlay drawer containing `Files` and `Context` tabs.
  - Keep current file search/tree/Settings content in `Files`; keep current Properties and enabled Pi chat content in `Context`; do not add routes, inspector content, or capabilities.
  - Treat the Dashboard Stitch workbench as a visual reference only; do not import its top navigation, inspector content, or status-bar anatomy. The accepted drawer follows direct user feedback and Dashboard's existing content ownership.
  - Preserve current file-tree sizing, wrapping, quiet directory/file markers, tonal selected row, and flat search-result mode.
  - Use `#09090B` for the canvas, `#18181B` for primary work surfaces, and `#27272A` for raised, selected, interactive, or overlay surfaces.
  - Use the shared Deep Steel Blue (`#3F6F99`) for actions, links, focus, and neutral information; filled blue controls use semantic white (`#FFFFFF`) text and icons. Use Burnished Orange (`#E58A3A`) sparingly for emphasis and identity detail; do not retain Verdigris as a product accent or alter semantic success, warning, and danger roles.
  - Use Geist Sans for controls and prose, Geist Mono for genuinely technical content, named Lucide icons for familiar actions, semantic radii, a 4px rhythm, and the shared control-height taxonomy.
  - Preserve existing workflow, route, payload-shape, filesystem, note-data, auth, storage-schema, and safety boundaries.
  - Normalize the existing sidebar layout defaults and width bounds in vault-core and through the existing layout API: both sides default to 320px and clamp to 260-480px; legacy saved left widths from 220-259px clamp to 260px on read.
- Deferred:
  - Light-mode reconciliation.
  - Top navigation, bottom status-bar redesign, mobile routes or bottom navigation, new inspector sections, swipe-only navigation, and any other structural ideas shown by prototypes beyond the accepted two-tab drawer.
  - Authentication and provider-onboarding UI.
  - New metadata, relation, backlink, or LLM workflows.
- Assumptions:
  - Existing feature state and handlers are sufficient apart from the accepted shared sidebar default/bounds normalization and new client-local mobile drawer/tab state; implementation may adjust semantic markup for the drawer, tabs, focus management, icons, and accessibility.
  - Font and icon packages remain browser-only dependencies and introduce no network calls at runtime.
  - Existing Storybook MSW fixtures and fixture-backed Playwright environment can represent the required visual states safely.
- User decisions that shaped the Story/Requirement split:
  - On 2026-07-15, the user selected visual-only reconciliation, explicitly preserved the existing flow and interactions, rejected structural prototype adoption, and directed planning to modify existing Epic Stories rather than create a styling Epic.
  - On 2026-07-15, after independent review, the user explicitly revised the narrow-screen contract: the left sidebar should slide in from the left and provide tabs for the current left- and right-sidebar content.

## Change Folder

- Planned location: promoted; private draft removed.
- Active location: `docs/changes/2026-07-14-ui-cleanup-and-reconciliation/`
- Closed location: `docs/changes/closed/2026-07-14-ui-cleanup-and-reconciliation/`

## Impact

- Product: a more coherent, readable, accessible, and durable Dashboard workbench with unchanged desktop/intermediate workflows, an editor-first two-tab mobile drawer, and the accepted 320px defaults and 260-480px desktop sidebar range.
- Code: browser UI styling, semantic icon components, font/icon dependencies, mobile drawer/tab/focus state, narrowly necessary presentation markup, and shared vault-core layout normalization consumed by the existing layout API.
- Tests: Storybook state coverage, accessibility/contrast checks, fixture-backed drawer/tab/responsive E2E, existing behavioral regression suites, and focused vault-core/API layout-normalization coverage.
- Docs: app style guide, affected Epic presentation truth and evidence maps, this Change ledger, and `CHANGELOG.md`.
- ADRs: none; the decisions are app-level visual conventions and reversible implementation choices.

## Release Communication Impact

- Required: yes.
- Record / section: `CHANGELOG.md` under `Unreleased / Changed`.
- Public summary: Reconcile Dashboard's dark workbench styling, typography, controls, icons, and interaction states, and make mobile editing primary through a slide-in Files/Context drawer.

## Open Questions

- None block planning or experience design.
