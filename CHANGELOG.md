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

- Keep the editor primary on mobile and move file navigation, Settings, Properties, and Pi chat into an accessible left-sliding `Files` / `Context` drawer.
- Reconcile Dashboard's dark workbench palette, typography, controls, icons, focus, motion, component states, and 320px default sidebars while preserving existing workflows and desktop/intermediate composition.
- Remove routine pane, section, property-row, transcript, and dialog borders in favor of spacing and surface contrast while retaining semantic control and state boundaries.
- Expand the centered Markdown editing surface to 800px including its line-number gutter on sufficiently wide desktop layouts.
- Keep sidebar toggles anchored during collapse and expansion, use panel-specific open/close icons, and add reduced-motion-safe pane transitions without slowing pointer resizing.
- Present sidebar toggles as larger 20px ghost icons without persistent borders or filled button chrome.
- Replace custom note markers, directory type abbreviations, Pi send text, and redundant dialog-close text with accessible Lucide icons.
- Replace file-tree disclosure chevrons with closed and open folder icons while preserving the existing expand/collapse behavior.
- Move active-directory controls into a Settings modal and expose the local Dashboard index database path.
- Refine Dashboard workbench density, sidebar icons, mobile touch targets, and selected-note title scale.

### Deprecated

### Removed

### Fixed

- Avoid blocking Dashboard startup and search responsiveness on full-vault index reconciliation.

### Security

- Block Dashboard app-configuration writes while the local server is in read-only mode.
