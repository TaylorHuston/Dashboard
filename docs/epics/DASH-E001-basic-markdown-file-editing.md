---
id: DASH-E001
status: active
created: 2026-06-12
modified: 2026-06-12
stories:
  - DASH-001
  - DASH-002
  - DASH-003
  - DASH-004
  - DASH-005
potential_stories:
  - TBD
---

# Basic Markdown File Editing Experience

## Outcome

Dashboard should let a user choose a local Markdown directory, understand its file structure, open a Markdown file, switch between readable rendered Markdown and raw source, edit raw Markdown safely, and save explicit local changes without losing Obsidian-oriented syntax or write-safety guarantees.

## Stories

| Story | Status | Role |
|---|---|---|
| [[DASH-001-select-vault-path\|DASH-001 Choose Markdown Directory in UI]] | verified | Lets the user choose the local Markdown directory that the editing experience operates on. |
| [[DASH-002-directory-tree-file-browser\|DASH-002 Browse Markdown Files as Directory Tree]] | verified | Lets the user find and open Markdown files in their directory context. |
| [[DASH-003-note-yaml-properties\|DASH-003 Show Note YAML Properties]] | verified | Lets the user inspect selected note frontmatter metadata from the editor Properties section. |
| [[DASH-004-toggle-rendered-and-raw-markdown\|DASH-004 Toggle Rendered and Raw Markdown]] | in_progress | Lets the user switch between readable rendered Markdown and raw Markdown source for the selected note. |
| [[DASH-005-edit-and-save-markdown-notes\|DASH-005 Edit and Save Markdown Notes]] | in_progress | Lets the user edit Markdown in raw or rendered edit modes and explicitly save local note changes. |

## Potential Stories

| Candidate | Status | Story Shape | Acceptance Signals |
|---|---|---|---|
| `TBD` | Proposed | As a user, I want protection from losing unsaved Markdown edits when switching files, refreshing, or changing directories, so that draft changes are not discarded unexpectedly. | File switches, refreshes, and directory changes warn or require confirmation when a draft has unsaved edits; the user can cancel navigation and keep editing. |
| `TBD` | Needs decision | As a user, I want basic file discovery controls such as search or filtering, so that I can quickly find a Markdown file in a large directory. | Search/filter behavior is real, keyboard-accessible, and scoped to Markdown files under the active directory. |

## Current Scope

- Local-first operation against a user-selected directory on the same machine.
- Markdown-only file browsing rooted at the active directory.
- Directory-first file tree navigation with explicit expand/collapse behavior.
- Raw Markdown editor loading, rendered/raw viewing, note metadata inspection, and explicit save flows tracked by canonical editing stories.
- Read-only mode remains visible and respected.

## Deferred Scope

- Native operating-system directory picker.
- Creating, renaming, moving, or deleting files and directories.
- Split view, WYSIWYG editing, or rendered preview beyond the explicit rendered/raw toggle story.
- Revision history, diff view, or restore support.
- Opening the current file directly in Obsidian.
- Dedicated checkbox/workflow management features.
- Cross-device sync, hosted accounts, telemetry, or cloud storage.

## Cross-Story Concerns

- Vault safety: every file read and write must stay scoped to the active directory root.
- Write safety: read-only mode should remain the default development posture and must be obvious in the UI.
- Obsidian compatibility: raw Markdown, frontmatter, wiki links, embeds, Dataview blocks, and Tasks syntax must be preserved.
- Draft safety: directory changes, file selection, refreshes, and save failures all interact with unsaved editor state.
- Large vault performance: file browsing and search/filter behavior need to avoid generated or dependency directories.

## Open Decisions

- Whether DASH-005's rendered editing requirement should be implemented with CodeMirror extensions, a Markdown editor package, or a custom composition over the current preview.
- Whether unsaved-change protection should remain inside DASH-005 or split into a separate draft-safety story if it grows beyond edit/save scope.
- Whether file search/filtering belongs to the basic editing experience or a later navigation Epic.
- What Markdown rendering scope is required for Obsidian-specific syntax in the rendered/raw toggle story.

## Notes

- Stories remain the authoritative source for implemented behavior, verification evidence, and remaining story-level gaps.
- This Epic remains active because DASH-005 is in progress, core save behavior is not implemented, and DASH-004 lifecycle promotion is pending explicit confirmation.
- Included foundation stories are verified; use DASH-004 for rendered/raw viewing and DASH-005 for edit mode, explicit save, rendered editing, and unsaved-change protection.
