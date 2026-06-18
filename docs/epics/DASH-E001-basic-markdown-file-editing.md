---
id: DASH-E001
status: active
created: 2026-06-12
modified: 2026-06-17
---

# DASH-E001 Core Markdown Editing Experience

## Product Context

- PRD: [[06 Projects/Dashboard/prd|Dashboard Product Brief / PRD]]

The PRD frames Dashboard as a filesystem-first editor for structured Markdown knowledge bases. This Epic covers the core editing foundation for that direction: choosing a Markdown directory, browsing notes, opening a file, understanding its metadata, editing source-preserving Markdown, and saving changes explicitly.

## Description

A user starts by choosing a local Markdown directory, browses its Markdown files, opens a note, understands its frontmatter metadata, switches between readable live-preview and raw Markdown source, edits the note safely, and explicitly saves local changes without losing Markdown source fidelity.

## Outcome

Users can complete the basic Markdown editing loop in Dashboard while preserving the local directory as the source of truth and keeping writes explicit, scoped, and safe.

## Current Scope

This Epic covers the core local Markdown editing journey: selecting an active directory, navigating Markdown files as a tree, inspecting YAML properties, switching between rendered and raw Markdown views, editing note content, protecting unsaved drafts, and saving through the local API when write mode is explicitly enabled.

It intentionally focuses on the editor foundation before broader structured-knowledge features such as note types, relations, backlinks, search, dashboards, task workflows, or plugins.

## Stories

| Story | Status | Role |
|---|---|---|
| [[DASH-001-select-vault-path\|DASH-001 Choose Markdown Directory in UI]] | verified | Starts the journey by letting the user choose the local Markdown directory Dashboard operates on. |
| [[DASH-002-directory-tree-file-browser\|DASH-002 Browse Markdown Files as Directory Tree]] | verified | Lets the user understand and navigate Markdown files in their directory context. |
| [[DASH-003-note-yaml-properties\|DASH-003 Show Note YAML Properties]] | verified | Lets the user inspect selected-note frontmatter metadata without reading raw source first. |
| [[DASH-004-toggle-rendered-and-raw-markdown\|DASH-004 Toggle Rendered and Raw Markdown]] | implemented | Lets the user move between readable Markdown presentation and exact raw source for the selected note. |
| [[DASH-005-edit-and-save-markdown-notes\|DASH-005 Edit and Save Markdown Notes]] | implemented | Completes the core loop by letting the user edit Markdown, preserve drafts, and explicitly save local changes. |

## Deferred Scope

- File creation, rename, move, delete, and broader file-management workflows.
- Search, filtering, saved queries, backlinks, outgoing links, unresolved links, and relation-aware discovery.
- First-class note types, typed metadata editing, and relation editing beyond YAML property display.
- Task-specific workflows such as task parsing, completion toggles, boards, or calendars.
- Plugin runtime, Core Plugins, Community Plugins, and plugin permission management.
- Richer relation visualizations, dashboards, timelines, and workflow-specific views.
- Hosted sync, team collaboration, mobile-first UX, and AI-assisted editing.

## Completion Criteria

- Stories in this Epic are verified through user acceptance.
- Deferred Scope is explicitly accepted as outside this Epic outcome.
- Cross-story concerns have no unresolved blockers.
- The Epic Description and Outcome accurately reflect the verified Stories.
- The core editing loop remains local-first, source-preserving, and explicit about write behavior.

## Cross-Story Concerns

- **Source fidelity:** raw Markdown, YAML frontmatter, wiki links, embeds, Dataview/query blocks, and task syntax must remain inspectable and preserved when editing or saving.
- **Vault safety:** reads and writes must stay scoped to the active local directory; real-vault writes remain opt-in.
- **Write clarity:** read-only/read-write mode must remain explicit, and saving must be a visible user action rather than an implicit side effect.
- **Draft safety:** file selection, refresh, directory changes, mode switches, and save failures must not silently discard unsaved edits.
- **Accessibility:** directory navigation, mode switching, editing, save actions, status messages, and recovery paths should remain keyboard-accessible and screen-reader understandable.
- **Public-safe docs:** this Epic may reference the private PRD path, but should only summarize product direction that is safe to keep in the app repository.

## Notes

- This Epic is the editor foundation for the PRD's broader product model: excellent Markdown editing first, then structured knowledge features and extensibility.
- `DASH-004` and `DASH-005` have implementation and automated verification evidence and are marked `implemented`; they still require Taylor acceptance before promotion to `verified`.
- Search/filtering and plugin architecture are important Dashboard directions, but they should be separate Stories or Epics rather than completion blockers for the core Markdown editing journey.
