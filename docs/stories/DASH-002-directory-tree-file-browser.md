---
id: DASH-002
status: planned
created: 2026-06-11
modified: 2026-06-11
last_verified:
---

# Browse Markdown Files as Directory Tree

## Story

As a user,
I want the left sidebar file browser to show Markdown files in a directory tree,
so that I can understand which directory each file belongs to and expand or collapse directories as I navigate.

## Acceptance Criteria

- The left sidebar presents Markdown notes as a directory tree rooted at the active local directory.
- Directory nodes show their directory names and can be expanded or collapsed without changing the active Markdown file.
- File nodes appear under their containing directory so the user can tell where each file lives.
- Files within each directory are shown alphabetically by filename using a predictable, case-insensitive order.
- Directory expansion state remains stable while the user selects files, edits a note, or refreshes the active directory.
- When a Markdown file is selected, the editor loads the same note content as today and the file node is visibly selected in the tree.
- If the active selected file is inside a collapsed directory, that directory path is expanded enough to keep the selected file visible.
- Changing the active local directory rebuilds the tree from the new directory's Markdown files and clears stale expansion or selection state from the previous root.
- Keyboard and screen-reader users can identify expandable directories, toggle them, and activate file nodes with clear focus and selected states.
- Directories that contain no Markdown files do not need to appear in this file browser unless a later story expands the browser to all local files.

## Planned By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Planned primary | Recheck when the left sidebar file browser, directory tree model, selected file visibility, or expand/collapse state changes. |
| `apps/web/src/styles.css` | Planned supporting | Recheck when tree indentation, selected/focused file rows, directory toggle states, or responsive sidebar layout changes. |
| `packages/vault-core/src/index.ts` | Planned supporting | Recheck if note listing sort order, note path normalization, or reusable tree-building helpers are added outside the web app. |
| `packages/vault-core/src/index.test.ts` | Planned verification | Recheck if tree-building or note sorting helpers are added in `vault-core`. |
| `apps/web/src/App.test.tsx` | Planned verification | Recheck if a web component test harness is added for directory tree rendering and interaction. |

## Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Current partial primary | Current implementation renders a flat Markdown note list; recheck while replacing it with the directory tree. |
| `apps/web/src/styles.css` | Current partial supporting | Current styles support flat file rows; recheck while adding tree indentation, toggles, and focus states. |
| `packages/vault-core/src/index.ts` | Current supporting | Current `listMarkdownNotes` returns flat Markdown paths sorted by full relative path; recheck if the tree model depends on backend ordering. |

## Planned Verification

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated | `packages/vault-core/src/index.test.ts` - nested Markdown note ordering or tree helper cases | Nested notes can be grouped by directory and files within a directory sort alphabetically in a predictable order. | Planned |
| Automated | `apps/web/src/App.test.tsx` - directory tree render and interaction cases | The left sidebar renders directories, nests files under the correct directory, toggles expansion without selecting a file, and keeps selected ancestors expanded. | Planned |
| Manual | `/` with a fixture directory containing root and nested Markdown files | A user can expand/collapse folders, see alphabetized files under each folder, select nested files, refresh, and switch active directories without stale tree state. | Planned |

## Verified By

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated | `TBD` | No current automated verification proves the directory tree behavior. | Not run |
| Manual | `TBD` | No current manual verification proves the directory tree behavior. | Not run |

## Verification Gaps

- The current left sidebar is a flat Markdown note list, not a directory tree.
- No web component test harness currently exists for rendering or interacting with the file browser tree.
- Browser-level verification still needs a fixture with nested Markdown files and alphabetically checkable sibling files.

## Notes

- Planning signal: `frontend_developer` for the accessible directory tree UI, expand/collapse state, selected file visibility, and compact sidebar layout.
- Planning signal: `test_engineer` for tree model ordering, interaction tests, and browser verification with nested fixture content.
- Planning signal: `building-components` accessibility guidance for semantic controls, keyboard access, focus states, and `aria-expanded` or equivalent tree semantics.
- Keep the file browser scoped to Markdown notes for this story. Browsing arbitrary local non-Markdown files remains owned by the directory chooser story and future file-management stories.
