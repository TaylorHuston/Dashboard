# Proposal: UI Cleanup and Reconciliation

## Why

Dashboard already has the correct local-first three-pane workbench and the core interactions needed for daily Markdown work, but its visual implementation predates the current shared foundation. Warm-neutral tokens, system fonts, hand-authored icons, mixed control geometry, and uneven state treatments now diverge from the Zinc, Geist, Lucide, focus, motion, and density conventions used across Taylor's current workbenches.

The initial result was visual drift rather than a product-flow defect. After the visual and responsive reconciliation reached review, the user explicitly expanded the Change again: Dashboard's current raw/rendered editor still recreates CodeMirror during mode changes, exposes incomplete regex-led presentation, splits editing controls from save/recovery state, and allows stale writes to overwrite an external edit. This Change now also converges Dashboard's editor on the strongest current Dashboard and Coordinator patterns while preserving Dashboard's PKM product boundary and filesystem authority model.

## What Changes

- Reconcile Dashboard dark mode to the shared three-level Zinc surface hierarchy.
- Use Geist Sans for interface text and Geist Mono for paths, code, IDs, timestamps, and other technical metadata.
- Normalize spacing, radii, control heights, touch targets, borders, and pane density around the shared 4px rhythm.
- Replace familiar hand-authored action icons with named Lucide React icons while preserving accessible control names.
- Make focus, hover, active, selected, disabled, read-only, loading, empty, error, saving, saved, and unavailable states visually consistent and distinguishable.
- Standardize direct-control motion, panel motion, and reduced-motion behavior.
- Reconcile the file tree and flat search-result presentation while preserving their current density, wrapping, hierarchy, and behavior.
- At or below the existing 760px breakpoint, replace the stacked file-browser region with a left-edge overlay drawer containing `Files` and `Context` tabs. `Files` contains the current left-sidebar content; `Context` contains the current Properties and Pi surfaces.
- From 761px through 1120px, keep the editor primary and expose Files and Context as independently triggered left/right slideout overlays. Both begin closed, only one opens at a time, and their ephemeral presentation does not overwrite persisted desktop collapse or width preferences.
- Replace `Raw` / `Rendered` with one persistent CodeMirror 6 editor offering `Raw` / `Readable`, with Readable as Dashboard's default writing surface and exact source remaining canonical in both modes.
- Reconfigure presentation through CodeMirror compartments so mode changes preserve draft text, undo history, selection, caret, focus, scroll position, dirty state, and conflict/error state.
- Use a bounded parser-backed presentation model for supported CommonMark constructs, with narrow lexical handling only for task markers and for protecting unsupported Obsidian/plugin syntax from accidental interpretation.
- Consolidate mode controls, explicit Save, save status, conflict recovery, and reload into one editor toolbar whose save/reload commands remain parent-injected.
- Add `Cmd+S` / `Ctrl+S` through the same explicit save command; do not add autosave.
- Add optimistic concurrency to note reads/writes so a stale save returns a conflict, retains the local draft, and offers explicit confirmed reload/discard recovery.
- Remove `MarkdownPreview`, `react-markdown`, and `remark-gfm` if implementation confirms they have no remaining production responsibility; a no-selection state alone does not justify a second renderer.
- Update Dashboard's app-owned style guide, affected Epic Requirements/Scenarios and evidence maps, Storybook states, deterministic E2E coverage, and user-facing changelog entry during implementation.

The user-facing outcome is visual reconciliation plus explicit responsive access to both supporting panes. Dashboard's three-pane desktop flow remains unchanged. From 761px through 1120px, Files and Context are collapsed presentation overlays available from opposite edge triggers; at 760px and below, the editor remains persistent while the full-width combined Files/Context drawer slides from the left. Existing route paths, filesystem authority, feature workflows, desktop sidebar persistence, and product authority remain unchanged; the note DTO and existing write payload expand only with the opaque source version required for conflict-safe saves. The accepted sidebar geometry refinement still normalizes shared layout config: both desktop sidebars default to 320px and clamp to 260-480px through the existing vault-core helper and layout API. Saved left widths from the former 220-259px range therefore reload at 260px; saved widths already within 260-480px remain authoritative. The Dashboard Stitch workbench remains a visual reference rather than a structural specification; the responsive overlays are driven by direct user feedback, not structural prototype adoption.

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
- Modify `DASH-E001/DASH-004` to replace raw/rendered with one source-preserving Raw/Readable editor, Readable-default behavior, active-line syntax reveal, parser-backed supported syntax, exact unsupported syntax, state continuity, long-document safety, and responsive/accessibility behavior.
- Modify `DASH-E001/DASH-005` to consolidate explicit-save controls, add keyboard save and versioned write conflicts/reload recovery, and preserve read-only, draft guards, rename, directory switching, search, YAML, and Pi-context behavior.
- Modify `DASH-E001/DASH-006` to reconcile title-edit, validation, collision, read-only, and long-name states without changing rename behavior.
- Modify `DASH-E001/DASH-010` to reconcile Settings hierarchy, controls, technical values, disabled/read-only states, and its mobile entry point within the `Files` tab without changing Settings behavior.
- Modify `DASH-E001/DASH-012` to own the shared workbench surface, typography, control, focus, motion, icon, touch-target, and revised responsive overlay contracts, including new intermediate-overlay and mobile-drawer Scenarios under existing Requirement R4.
- Modify `DASH-E002/DASH-003` to reconcile property rows, technical values, empty state, invalid-YAML state, and mobile placement inside the `Context` drawer tab without changing metadata behavior.
- Modify `DASH-E003/DASH-009` to reconcile search input, loading, result, selected, no-result, and error states without changing query or result-selection behavior.
- Modify `DASH-E004/DASH-011` to reconcile plugin-disabled, provider-unavailable, streaming, queued, abort, error, and mobile `Context` tab states without changing Pi chat behavior.
- Preserve every existing Story ID and keep the work in `DASH-E001`. Retain the responsive additions in `DASH-012 R4-S5/R4-S6`, and revise or add observable `DASH-004/DASH-005` Scenarios where the approved editor and conflict contracts materially changed; do not invent a component-shaped or styling Story.

## Scope Decisions

- Confirmed:
  - Preserve Dashboard's current three-pane desktop flow, navigation, interactions, and information architecture.
  - From 761px through 1120px, replace the inaccessible hidden-right-pane state with independent left Files and right Context overlays that begin closed and leave the editor primary.
  - At or below 760px, keep the editor continuously available and replace the stacked file-browser region with a left-edge overlay drawer containing `Files` and `Context` tabs.
  - Keep current file search/tree/Settings content in `Files`; keep current Properties and enabled Pi chat content in `Context`; do not add routes, inspector content, or capabilities.
  - Treat the Dashboard Stitch workbench as a visual reference only; do not import its top navigation, inspector content, or status-bar anatomy. The accepted drawer follows direct user feedback and Dashboard's existing content ownership.
  - Preserve current file-tree sizing, wrapping, quiet directory/file markers, tonal selected row, and flat search-result mode.
  - Use `#09090B` for the canvas, `#18181B` for primary work surfaces, and `#27272A` for raised, selected, interactive, or overlay surfaces.
  - Use the shared Deep Steel Blue (`#3F6F99`) for actions, links, focus, and neutral information; filled blue controls use semantic white (`#FFFFFF`) text and icons. Use Burnished Orange (`#E58A3A`) sparingly for emphasis and identity detail; do not retain Verdigris as a product accent or alter semantic success, warning, and danger roles.
  - Use Geist Sans for controls and prose, Geist Mono for genuinely technical content, named Lucide icons for familiar actions, semantic radii, a 4px rhythm, and the shared control-height taxonomy.
  - Preserve existing navigation, filesystem confinement, read-only enforcement, note-data fidelity, auth, storage-schema, and safety boundaries; evolve only the note read/write DTO and conflict response needed for optimistic concurrency.
  - Keep Dashboard and Coordinator as separate products. Adapt Coordinator's app-local editor architecture and interaction model without importing its SDD/Git/workflow product model or modifying Coordinator.
  - Keep one exact Markdown document canonical, make Readable the default Dashboard writing mode per the Product Brief, and retain Raw as a polished first-class source mode.
  - Keep filesystem and HTTP authority outside the editor component; the editor receives controlled draft state and parent-injected save/reload commands only.
  - Preserve Dashboard title rename, YAML/frontmatter context, unsaved-draft guards, directory switching, search, Pi context, responsive sidebars, and centered approximately 800px document column.
  - Normalize the existing sidebar layout defaults and width bounds in vault-core and through the existing layout API: both sides default to 320px and clamp to 260-480px; legacy saved left widths from 220-259px clamp to 260px on read.
- Deferred:
  - Light-mode reconciliation.
  - Top navigation, bottom status-bar redesign, mobile routes or bottom navigation, new inspector sections, swipe-only navigation, and any other structural ideas shown by prototypes beyond the accepted two-tab drawer.
  - Authentication and provider-onboarding UI.
  - New metadata, relation, backlink, or LLM workflows.
  - Autosave, a third preview mode, WYSIWYG document conversion, full Obsidian semantic rendering, cross-repository component packaging, automatic conflict merge/overwrite, and persisted editor-mode preference.
- Assumptions:
  - Existing feature state and handlers are sufficient apart from the accepted shared sidebar default/bounds normalization and client-local responsive overlay state; implementation may adjust semantic markup for dialogs, tabs, focus management, icons, and accessibility.
  - Font and icon packages remain browser-only dependencies and introduce no network calls at runtime.
  - Existing Storybook MSW fixtures and fixture-backed Playwright environment can represent the required visual states safely.
  - Content-derived source versions can remain transport-safe opaque strings and need no database migration.
- User decisions that shaped the Story/Requirement split:
  - On 2026-07-15, the user selected visual-only reconciliation, explicitly preserved the existing flow and interactions, rejected structural prototype adoption, and directed planning to modify existing Epic Stories rather than create a styling Epic.
  - On 2026-07-15, after independent review, the user explicitly revised the narrow-screen contract: the left sidebar should slide in from the left and provide tabs for the current left- and right-sidebar content.
  - On 2026-07-15, the user explicitly revised the intermediate contract: both supporting sidebars remain available as collapsed-by-default overlays from their owning edges.
  - On 2026-07-15, the user explicitly approved an editor-architecture scope expansion biased toward Coordinator's single-instance Raw/Readable editor, integrated toolbar, keyboard save, and optimistic conflict recovery while retaining Dashboard-specific product behavior.

## Change Folder

- Planned location: promoted; private draft removed.
- Active location: `docs/changes/2026-07-14-ui-cleanup-and-reconciliation/`
- Closed location: `docs/changes/closed/2026-07-14-ui-cleanup-and-reconciliation/`

## Impact

- Product: a coherent responsive Dashboard workbench plus a daily-writing-quality, source-preserving Raw/Readable editor with explicit conflict-safe saves.
- Code: existing visual/responsive changes plus an app-local persistent CodeMirror editor, parser-backed readable decorations, integrated editor toolbar, source-versioned vault-core note operations, and a typed HTTP 409 conflict path.
- Tests: focused presentation/editor-state helpers, vault-core and HTTP concurrency coverage, Storybook interaction/accessibility states, deterministic save/conflict/reload and mode-preservation E2E, broad regressions, and manual Dashboard/Coordinator comparison.
- Docs: app style guide, affected Epic presentation truth and evidence maps, this Change ledger, and `CHANGELOG.md`.
- ADRs: none required for this Change; the editor composition and source-version DTO are app-local and reversible. Reconsider an ADR if note versions become a public multi-client contract or cross-process write coordination is introduced.

## Release Communication Impact

- Required: yes.
- Record / section: `CHANGELOG.md` under `Unreleased / Changed`.
- Public summary: Reconcile Dashboard's responsive dark workbench and add a source-preserving Raw/Readable Markdown editor with explicit keyboard saves and external-edit conflict recovery.

## Open Questions

- None block planning or experience design.
