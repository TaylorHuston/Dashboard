# Proposal: Rename Note Title

## Why

Dashboard currently derives the visible note title from the Markdown filename, but the title is only display text. A user who notices a bad note name must leave the editing workflow to rename the file, and long note names can overrun or be clipped in places where the user needs to identify the selected note.

This change makes the note title part of the local editing workflow while preserving Dashboard's filesystem-first model.

## What Changes

Users can rename the selected Markdown note by editing the note title in the editor header. The rename changes the local `.md` filename under the active directory, updates the selected note, refreshes the file tree, and keeps write safety visible. Long note names remain readable enough to identify in the editor title and file browser without breaking the workbench layout.

## Epic Actions

### New Epic Directories

- None proposed.

### Existing Epic Directory Updates

- Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` with Story `DASH-006`.

## Epic Story Changes

- Add Story `DASH-006: Rename Note From Title`.
- `DASH-006` belongs in `DASH-E001` because it extends the core local Markdown editing loop and resolves an existing deferred file-management gap narrowly for rename.
- No Story moves are proposed.

## Change Folder

- Active location: `docs/changes/2026-06-30-rename-note-title/`
- Closed location: `docs/changes/closed/2026-06-30-rename-note-title/`

## Impact

- Product: adds direct note rename behavior and improves long-title readability in the current editor/file-browser experience.
- Code: expected changes in vault-core file rename logic, local API routing, selected-note state, title editing UI, tree refresh behavior, and CSS overflow handling.
- Tests: focused unit/API tests for rename safety and Playwright coverage for title rename, read-only blocking, collision recovery, unsaved-draft interaction, and long-name layout.
- Docs: update the owning Epic Story and README feature list if implementation completes.

## Changelog Impact

- Required: yes
- Category: Added
- Public summary: Add local note rename from the editor title and improve long note-name handling.

## Questions And Readiness

### Blocking Questions

- None.

### Implementation-Discovery Questions

- What is the smallest accessible title-editing interaction that feels right in the current editor header?
  - Default path: start with a real text input or edit-on-focus title control in the existing title position, with explicit save/cancel rename behavior and visible status.
  - Evidence needed: browser verification that keyboard users can enter, submit, cancel, and recover from errors without losing the selected note.
  - Replan trigger: implementation shows that the interaction needs a broader command palette, modal rename flow, or persistent file-action toolbar beyond title editing.

### Deferred Scope

- Updating Markdown heading text inside the note body.
- Updating wiki links, embeds, backlinks, or other references to the renamed note.
- Rename, move, delete, or create behavior for arbitrary files or folders.
- Bulk rename or cross-vault rename operations.

## Apply Readiness

- Status: ready
- Reason: scope is limited to selected Markdown note filename rename and long-name readability; remaining uncertainty is implementation-discovery around the exact accessible title-control interaction.
