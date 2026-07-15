# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog 1.1.0.

## [Unreleased]

### Added

- Add local note rename from the editor title and improve long note-name handling.
- Store Dashboard-owned local app configuration and the SQLite index database under `.dashboard/` at the active Markdown directory root.
- Keep the local `.dashboard/index.sqlite` Markdown file catalog current for creates, edits, deletes, moves, and renames while preserving Markdown files as the source of truth.
- Add sidebar search for indexed Markdown titles, paths, and body text using the disposable local SQLite index.
- Add optional `core.pi-chat` Core Plugin with a right-sidebar chat panel, config-backed enablement, fake-agent test mode, an opt-in live Pi SDK adapter, and Dashboard-mediated read-only selected-note/index context.
- Add resizable and collapsible left and right workbench sidebars with root-scoped layout persistence.

### Changed

- Reconcile Dashboard's dark workbench palette, typography, controls, icons, focus, motion, and component states while preserving existing workflows and responsive composition.
- Move active-directory controls into a Settings modal and expose the local Dashboard index database path.
- Refine Dashboard workbench density, sidebar icons, mobile touch targets, and selected-note title scale.

### Deprecated

### Removed

### Fixed

- Avoid blocking Dashboard startup and search responsiveness on full-vault index reconciliation.

### Security

- Block Dashboard app-configuration writes while the local server is in read-only mode.
