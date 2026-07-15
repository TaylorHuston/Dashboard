# Proposal: UI Cleanup and Reconciliation

## Why

Dashboard already has the correct local-first three-pane workbench and the core interactions needed for daily Markdown work, but its visual implementation predates the current shared foundation. Warm-neutral tokens, system fonts, hand-authored icons, mixed control geometry, and uneven state treatments now diverge from the Zinc, Geist, Lucide, focus, motion, and density conventions used across Taylor's current workbenches.

The result is visual drift rather than a product-flow defect. This Change reconciles the existing interface so its hierarchy, controls, and states feel deliberate and consistent without turning a cleanup into a navigation or shell redesign.

## What Changes

- Reconcile Dashboard dark mode to the shared three-level Zinc surface hierarchy.
- Use Geist Sans for interface text and Geist Mono for paths, code, IDs, timestamps, and other technical metadata.
- Normalize spacing, radii, control heights, touch targets, borders, and pane density around the shared 4px rhythm.
- Replace familiar hand-authored action icons with named Lucide React icons while preserving accessible control names.
- Make focus, hover, active, selected, disabled, read-only, loading, empty, error, saving, saved, and unavailable states visually consistent and distinguishable.
- Standardize direct-control motion, panel motion, and reduced-motion behavior.
- Reconcile the file tree and flat search-result presentation while preserving their current density, wrapping, hierarchy, and behavior.
- Update Dashboard's app-owned style guide, affected Epic Requirements/Scenarios and evidence maps, Storybook states, deterministic E2E coverage, and user-facing changelog entry during implementation.

The user-facing outcome remains visual-only reconciliation. Dashboard's existing three-pane flow, responsive composition, navigation, content hierarchy, route and payload shapes, filesystem behavior, and interaction model remain unchanged. The accepted sidebar geometry refinement does intentionally normalize shared layout config: both sidebars now default to 320px and clamp to 260-480px through the existing vault-core helper and existing layout API. Saved left widths from the former 220-259px range therefore reload at 260px; saved widths already within 260-480px remain authoritative. The Dashboard Stitch workbench remains a visual reference rather than a structural specification.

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
- Modify `DASH-E001/DASH-002` to reconcile file-tree density, hierarchy, wrapping, selected state, and keyboard focus without changing browse behavior.
- Modify `DASH-E001/DASH-004` to reconcile raw/rendered toggle and empty-state presentation without changing editor-mode behavior.
- Modify `DASH-E001/DASH-005` to make dirty, saving, saved, read-only, and save-failed states visually distinct without changing write authority or save behavior.
- Modify `DASH-E001/DASH-006` to reconcile title-edit, validation, collision, read-only, and long-name states without changing rename behavior.
- Modify `DASH-E001/DASH-010` to reconcile Settings hierarchy, controls, technical values, and disabled/read-only states without changing Settings behavior.
- Modify `DASH-E001/DASH-012` to own the shared workbench surface, typography, control, focus, motion, icon, touch-target, and responsive-preservation contract.
- Modify `DASH-E002/DASH-003` to reconcile property rows, technical values, empty state, and invalid-YAML state without changing metadata behavior.
- Modify `DASH-E003/DASH-009` to reconcile search input, loading, result, selected, no-result, and error states without changing query or result-selection behavior.
- Modify `DASH-E004/DASH-011` to reconcile plugin-disabled, provider-unavailable, streaming, queued, abort, and error states without changing Pi chat behavior.
- Preserve every existing Story ID and Requirement/Scenario ID. Planning adds observable presentation clauses to existing Requirements and Scenarios rather than inventing a styling Story.

## Scope Decisions

- Confirmed:
  - Preserve Dashboard's current three-pane desktop flow, two-pane intermediate layout, stacked narrow layout, navigation, interactions, and information architecture.
  - Treat the Dashboard Stitch workbench as a visual reference only; do not import its top navigation, inspector content, status-bar anatomy, or mobile drawer model.
  - Preserve current file-tree sizing, wrapping, quiet directory/file markers, tonal selected row, and flat search-result mode.
  - Use `#09090B` for the canvas, `#18181B` for primary work surfaces, and `#27272A` for raised, selected, interactive, or overlay surfaces.
  - Use Steel Blue (`#5D8DB8`) for actions, links, focus, and neutral information; use Burnished Orange (`#E58A3A`) sparingly for emphasis and identity detail; do not retain Verdigris as a product accent.
  - Use Geist Sans for controls and prose, Geist Mono for genuinely technical content, named Lucide icons for familiar actions, semantic radii, a 4px rhythm, and the shared control-height taxonomy.
  - Preserve existing workflow, route, payload-shape, filesystem, note-data, auth, storage-schema, and safety boundaries.
  - Normalize the existing sidebar layout defaults and width bounds in vault-core and through the existing layout API: both sides default to 320px and clamp to 260-480px; legacy saved left widths from 220-259px clamp to 260px on read.
- Deferred:
  - Light-mode reconciliation.
  - Top navigation, bottom status-bar redesign, mobile drawers or tabs, new inspector sections, and any other structural ideas shown by prototypes.
  - Authentication and provider-onboarding UI.
  - New metadata, relation, backlink, or LLM workflows.
- Assumptions:
  - Existing application state and handlers are sufficient apart from the accepted shared sidebar default/bounds normalization; implementation may adjust semantic markup only where required for icons, focus, or accessibility.
  - Font and icon packages remain browser-only dependencies and introduce no network calls at runtime.
  - Existing Storybook MSW fixtures and fixture-backed Playwright environment can represent the required visual states safely.
- User decisions that shaped the Story/Requirement split:
  - On 2026-07-15, the user selected visual-only reconciliation, explicitly preserved the existing flow and interactions, rejected structural prototype adoption, and directed planning to modify existing Epic Stories rather than create a styling Epic.

## Change Folder

- Planned location: promoted; private draft removed.
- Active location: `docs/changes/2026-07-14-ui-cleanup-and-reconciliation/`
- Closed location: `docs/changes/closed/2026-07-14-ui-cleanup-and-reconciliation/`

## Impact

- Product: a more coherent, readable, accessible, and durable Dashboard workbench with unchanged workflows plus the accepted 320px defaults and 260-480px sidebar range.
- Code: browser UI styling, semantic icon components, font/icon dependencies, narrowly necessary presentation markup, and shared vault-core layout normalization consumed by the existing layout API.
- Tests: Storybook state coverage, accessibility/contrast checks, fixture-backed responsive E2E, existing behavioral regression suites, and focused vault-core/API layout-normalization coverage.
- Docs: app style guide, affected Epic presentation truth and evidence maps, this Change ledger, and `CHANGELOG.md`.
- ADRs: none; the decisions are app-level visual conventions and reversible implementation choices.

## Release Communication Impact

- Required: yes.
- Record / section: `CHANGELOG.md` under `Unreleased / Changed`.
- Public summary: Reconcile Dashboard's dark workbench styling, typography, controls, icons, and interaction states while preserving its existing workflows and responsive layout.

## Open Questions

- None block planning or experience design.
