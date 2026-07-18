# Proposal: Resizable Collapsible Sidebars

## Why

Dashboard is now a three-pane workbench: file/search navigation on the left, the Markdown editor in the center, and note properties plus optional plugin panels on the right. The current desktop shell uses fixed sidebar widths, so long note trees, property values, or Pi chat content compete with the editor instead of adapting to the user's current task.

Users should be able to resize either sidebar when they need more space, collapse either sidebar when they want a focused editor, and expand them back without losing the useful prior widths.

## What Changes

Add user-controlled resize, collapse, and expand behavior for both desktop sidebars:

- Left file browser/search sidebar can be resized, collapsed, and expanded.
- Right properties/plugin sidebar can be resized, collapsed, and expanded.
- The editor area expands into freed space without horizontal overflow.
- Dashboard remembers the user's last sidebar widths and collapsed states for the active Dashboard app state, with invalid values sanitized back to safe defaults.

This is a shell/layout refinement only. It does not change note browsing, search, editing, saving, Settings, Properties content, plugin enablement, or Pi agent behavior beyond making their sidebars resizable/collapsible.

## Epic Actions

### New Epic Directories

- None proposed.

### Existing Epic Directory Updates

- Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.

## Epic Story Changes

- Add Story `DASH-012: Adjustable Workbench Sidebars` to `DASH-E001`.
- Reconcile existing left-sidebar and right-sidebar Stories so their Requirements remain true when a user intentionally collapses a sidebar:
  - `DASH-002: Browse Markdown Files as Directory Tree`
  - `DASH-003: Show Note YAML Properties`
  - `DASH-010: Open Settings Panel`
  - `DASH-011: Core Plugin Pi Chat Agent`

## Scope Decisions

- Confirmed:
  - Both the left file browser/search sidebar and right properties/plugin sidebar should support resize.
  - Both sidebars should support collapse and expand.
  - This belongs in the current Dashboard workbench shell, not a separate plugin.
  - The behavior should preserve the editor-first working surface and avoid layout overlap or text clipping.
- Deferred:
  - Mobile drawer navigation or mobile-specific pane management beyond preserving existing responsive behavior.
  - Full workspace layout presets, multiple saved layouts, command palette actions, or per-note layout state.
  - Arbitrary panel rearrangement, drag-to-dock, split editors, or Obsidian-style workspace tabs.
  - Plugin APIs for contributing custom pane containers.
- Assumptions:
  - Sidebar layout state should be persisted with Dashboard-owned local app configuration under `.dashboard/config.json`, consistent with current local app-state direction.
  - User-driven collapsed state may hide sidebar content without disabling the underlying feature; expanding the sidebar restores access.
  - Desktop pointer resizing is the primary interaction, with keyboard-accessible collapse/expand controls and keyboard-adjustable resize handles planned where practical.
  - Existing narrow viewport rules remain authoritative; if the viewport is too narrow for the right sidebar, responsive hiding may supersede the user's saved right-sidebar state until the viewport widens.
- User decisions that shaped the Story/Requirement split:
  - The user explicitly requested the ability to resize and collapse/expand both sidebars.
  - Prior Dashboard direction established the left navigation, center editor, and right properties/plugin workbench layout as the core shell.
  - Prior Settings and `.dashboard` work established Dashboard-owned local config as the place for app settings.

## Change Folder

- Former active location: `docs/changes/2026-07-07-resizable-collapsible-sidebars/`
- Current closed location: `docs/changes/closed/2026-07-07-resizable-collapsible-sidebars/`

## Impact

- Product: Improves daily editing ergonomics by letting users tune navigation/context space versus editor focus.
- Code: Updates the web shell layout, sidebar controls, persisted layout config, config validation, and likely the local API/config path that stores Dashboard app settings.
- Tests: Requires focused config validation tests, browser tests for resize/collapse/expand behavior, and regression coverage that the editor does not overflow at desktop or narrow widths.
- Docs: Updates `DASH-E001`, README current features/local app-state notes as needed, and changelog.
- ADRs: None required. This is a reversible UI shell and local config extension within existing Dashboard app-state conventions.

## Changelog Impact

- Required: yes
- Category: Added
- Public summary: Add resizable and collapsible left and right sidebars for the Dashboard workbench.

## Resolved Questions

- Collapsed sidebars use compact rails with accessible controls for the first implementation. Taylor manual UI confirmation can still refine the rail feel without changing the resize/collapse behavior contract.
