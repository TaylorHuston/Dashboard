# Proposal: Migrate SDD Planning Docs

## Why

Dashboard's app planning docs still used the earlier split model: one flat Epic file under `docs/epics/`, standalone Story files under `docs/stories/`, and a generated `docs/stories` index. The current SDD standard makes Epic files the durable source of truth and embeds Stories, Requirements, Scenarios, `Implemented By`, `Verified By`, and `Verification Gaps` inside `docs/epics/<epic-id>-<epic-name>/epic.md`.

This change exists to remove the planning-doc mismatch before further Dashboard implementation work builds on stale artifact shapes.

## What Changes

- Move `DASH-E001` into `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.
- Embed `DASH-001` through `DASH-005` inside the Epic.
- Preserve existing Story IDs, statuses, acceptance notes, implementation maps, and verification evidence.
- Convert legacy acceptance criteria into local SDD Requirements and concrete Scenarios.
- Retire the standalone `docs/stories/` files and generated `docs/stories` index artifacts.
- Add local repo guidance that future SDD planning should use embedded Epic Stories and `docs/changes/`.

## Epic Actions

### New Epic Directories

- `docs/epics/DASH-E001-core-markdown-editing-experience/`

### Existing Epic Directory Updates

- None. The existing migration-era flat file `docs/epics/DASH-E001-basic-markdown-file-editing.md` is replaced by the new Epic directory.

## Epic Story Changes

- Migrate `DASH-001 Choose Markdown Directory in UI` from `docs/stories/DASH-001-select-vault-path.md` into `DASH-E001`.
- Migrate `DASH-002 Browse Markdown Files as Directory Tree` from `docs/stories/DASH-002-directory-tree-file-browser.md` into `DASH-E001`.
- Migrate `DASH-003 Show Note YAML Properties` from `docs/stories/DASH-003-note-yaml-properties.md` into `DASH-E001`.
- Migrate `DASH-004 Toggle Rendered and Raw Markdown` from `docs/stories/DASH-004-toggle-rendered-and-raw-markdown.md` into `DASH-E001`.
- Migrate `DASH-005 Edit and Save Markdown Notes` from `docs/stories/DASH-005-edit-and-save-markdown-notes.md` into `DASH-E001`.
- No Story IDs are renamed or moved to a different capability Epic.

## Change Folder

- Active location: `docs/changes/2026-06-30-migrate-sdd-planning-docs/`
- Closed location: `docs/changes/closed/2026-06-30-migrate-sdd-planning-docs/`

## Impact

- Product: no user-facing product behavior changes.
- Code: no runtime code changes.
- Tests: no product tests required; docs verification should confirm the new artifact shape and absence of active legacy Story files.
- Docs: high impact. Canonical SDD planning truth moves to the current Epic directory format.

## Changelog Impact

- Required: not required
- Category: N/A
- Public summary: N/A. This is internal planning-doc maintenance and does not change user-facing app behavior.

## Questions And Readiness

### Blocking Questions

- None. The scope is a conservative migration that preserves existing IDs and evidence.

### Implementation-Discovery Questions

- None.

### Deferred Scope

- Generating a new optional `docs/epics/index.md` or `docs/epics/story-index.json`.
- Running a full `/sdd-review` after Taylor decides whether this docs-only migration should be treated as enough review evidence or go through the normal local gate.
- Creating separate Epics for search, typed metadata editing, relations, plugins, task workflows, or file-management capabilities.

## Apply Readiness

- Status: ready
- Reason: no blocking questions remain; the migration is documentation-only and preserves existing Story IDs, statuses, and evidence.
