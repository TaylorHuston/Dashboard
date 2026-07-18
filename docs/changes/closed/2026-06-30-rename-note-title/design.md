# Design: Rename Note Title

## Context

Dashboard is a filesystem-first Markdown workbench. The selected note title shown in the editor header is currently derived from the selected note's path via `noteTitleFromPath`, and the server exposes read/write note content operations but no rename operation. The left file tree also displays derived filenames and must keep long names identifiable without causing horizontal overflow.

The PRD supports explicit local writes and filesystem transparency. The app style guide already says to keep the title directly editable and to truncate long paths and filenames, so this change brings the implementation closer to the intended workbench behavior.

## Goals / Non-Goals

**Goals:**

- Let the user rename the selected Markdown note from the editor title.
- Keep rename behavior scoped to Markdown files under the active directory root.
- Preserve read-only/read-write safety, collision recovery, and unsaved-draft protection.
- Keep long note titles and file-tree names readable without horizontal layout breakage.

**Non-Goals:**

- Update note body headings.
- Update links, backlinks, embeds, or references to the old note name.
- Add broader file creation, move, delete, or folder rename workflows.
- Add hosted, multi-user, or external-service rename behavior.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: added scope

#### Story Changes

- Added: `DASH-006: Rename Note From Title`
- Modified: Deferred Scope should no longer imply all rename behavior is deferred; broader file-management workflows remain deferred.
- Removed: none.

#### Story DASH-006: Rename Note From Title

As a user, I want to rename the selected note from its title, so that I can correct or clarify note names without leaving the Dashboard editor.

##### R1: Editable Selected Note Title

The system SHALL let the user edit the selected note title from the editor header and submit or cancel the rename without editing note body content.

###### Scenario R1-S1: Submit A New Title

- WHEN a Markdown note is selected
- AND the user changes the note title to a valid different name
- THEN Dashboard renames the selected `.md` file under the active directory
- AND keeps the renamed note selected.

###### Scenario R1-S2: Cancel Title Editing

- WHEN the user starts editing the selected note title
- AND cancels the edit
- THEN Dashboard keeps the existing filename and selected note unchanged.

###### Scenario R1-S3: No-Op Title Edit Does Not Write

- WHEN the user submits a title that normalizes to the current filename
- THEN Dashboard leaves the file unchanged
- AND does not call the rename write operation.

##### R2: Rename Safety And Recovery

The system SHALL reject unsafe or unavailable rename targets while preserving the current note selection and draft state.

###### Scenario R2-S1: Read-Only Mode Blocks Rename

- WHEN the server is in read-only mode
- AND the user attempts to rename a selected note
- THEN Dashboard blocks the rename
- AND shows a clear read-only message
- AND leaves the original note selected.

###### Scenario R2-S2: Collision Fails Recoverably

- WHEN the submitted title maps to a Markdown file path that already exists
- THEN the local API rejects the rename
- AND Dashboard keeps the current note selected
- AND keeps the attempted title available for correction.

###### Scenario R2-S3: Invalid Title Fails Before Unsafe Write

- WHEN the submitted title is empty, includes a path separator, escapes the active directory, or is not a Markdown note filename
- THEN Dashboard rejects the title with a visible error
- AND no filesystem rename occurs.

##### R3: Rename State Coherence

The system SHALL keep selected-note, file-tree, draft, metadata, and save-state behavior coherent after rename attempts.

###### Scenario R3-S1: Successful Rename Refreshes Navigation

- WHEN a rename succeeds
- THEN the file tree shows the new note name in sorted position
- AND the old file name no longer appears as a selectable note
- AND selected note metadata and save state still refer to the renamed note.

###### Scenario R3-S2: Unsaved Draft Is Protected

- WHEN the selected note has unsaved body edits
- AND the user attempts to rename the note
- THEN Dashboard either preserves the draft across the rename or requires an explicit user choice before discarding it
- AND does not silently lose unsaved content.

##### R4: Long Note Name Readability

The system SHALL present long note names without incoherent clipping, overlap, or horizontal page overflow in the editor header and file browser.

###### Scenario R4-S1: Long Editor Title Wraps Safely

- WHEN the selected note has a very long title
- THEN the editor title remains readable across desktop and narrow viewports
- AND it does not overlap metadata, controls, or editor content.

###### Scenario R4-S2: Long File Tree Name Remains Identifiable

- WHEN a file tree row contains a very long note name
- THEN the row preserves stable tree layout
- AND the user can identify the full note name through wrapping, truncation plus tooltip, or another accessible affordance.

##### Implemented By

Implemented under the canonical `DASH-E001/DASH-006` Story map. The current vault-core rename operation, local API route, title-edit control, and source-preserving error handling are recorded there.

##### Verified By

Current scenario-mapped unit, API, and fixture-backed rename evidence is canonical under `DASH-E001/DASH-006`, including successful rename, collision/path validation, read-only blocking, selection continuity, and long-name presentation coverage.

##### Verification Gaps

- Taylor's manual UI confirmation remains pending for the reconciled title, validation, read-only, and long-name presentation. Implementation and automated verification are complete.

## Technical Approach

Add a vault-core rename operation that accepts the current relative Markdown note path and a target title or target relative path, validates both sides under the active vault root, requires Markdown extension semantics, rejects path traversal, rejects collisions, and uses filesystem rename for the local file. Expose it through a new local API route that follows existing read-only enforcement before any filesystem mutation.

In the web app, replace the static title display with an accessible title-edit control for the selected note. The control should derive its initial value from the selected note title, submit through the local API, refresh the note list/tree after success, set the selected path to the returned note path, and keep draft/save state coherent. On failure, it should keep the existing selected note and surface a recoverable error near the title/save status area. CSS should allow editor titles to wrap within the document column and constrain file-tree labels so long names do not resize or break panes.

The rename should be filename-only. It should not alter Markdown content, frontmatter, headings, links, embeds, or relation data.

## Alternatives Considered

- Option: make rename a modal or context-menu file action only.
  - Why not: the user's request is specifically to click into the note title, and the app style guide already expects the title to be directly editable.
- Option: update the first Markdown heading when renaming the file.
  - Why not: Dashboard currently treats the visible title as filename-derived, and changing note content would mix a file-management action with source edits and link/reference implications.
- Option: permit slash-separated paths from the title field to move files.
  - Why not: moving files is broader file-management scope and carries reference-update and directory-creation questions.

## Why This Approach

This approach preserves Dashboard's local filesystem model while making the current editor workflow more complete. Keeping rename as an explicit, filename-only write limits risk, keeps validation close to the server/vault-core boundary, and avoids silently mutating Markdown source or references.

## Implementation Constraints

- Read-only mode must block rename before filesystem mutation.
- Rename validation must stay scoped to the active vault root.
- The browser UI must not become the only enforcement layer for invalid paths, collisions, or write mode.
- Long-name layout fixes must preserve the dense workbench feel from the shared visual guide and `docs/style-guide.md`.
- Real-vault write testing should be avoided unless Taylor explicitly asks; automated write-mode tests should use isolated fixtures.

## Verification Strategy

- Add vault-core unit tests for successful Markdown rename, collision rejection, non-Markdown/empty/path-separator rejection, and path traversal rejection.
- Add server API tests for read-only blocking, successful read-write rename, collision/error responses, and post-rename note listing.
- Add Playwright coverage against fixture or isolated write-mode vaults for title edit submit/cancel/no-op, read-only blocking, collision recovery, selected-note/tree coherence, unsaved draft handling, and long-title layout.
- Run `pnpm test`, `pnpm typecheck`, and focused browser checks relevant to rename and title overflow.
- Record manual UI confirmation because the change is directly browser-visible and write-sensitive.

## Decisions

- Treat the editable Dashboard title as the Markdown filename stem, not the first Markdown heading.
- Keep link/reference updates deferred.
- Keep broader file-management actions deferred.
- Use planning artifacts on `develop`; implementation should create a short-lived branch before code/test/runtime edits.

## Risks / Trade-Offs

- Filename-only rename can leave note headings or links out of sync. This is explicit deferred scope rather than hidden behavior.
- Preserving unsaved body drafts across a file rename may require careful selected-path and saved-baseline handling.
- Case-only renames can behave differently across filesystems; implementation should either handle them deliberately or record a replan if the required behavior expands.

## Implementation-Discovery Questions

- What is the smallest accessible title-editing interaction that feels right in the current editor header?
  - Default path: start with a real text input or edit-on-focus title control in the existing title position, with explicit save/cancel rename behavior and visible status.
  - Evidence needed: browser verification that keyboard users can enter, submit, cancel, and recover from errors without losing the selected note.
  - Replan trigger: implementation shows that the interaction needs a broader command palette, modal rename flow, or persistent file-action toolbar beyond title editing.
