---
id: DASH-002
status: in_progress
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
| `TBD` | TBD | No remaining planned implementation files are known. |

## Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Primary | Renders the expandable/collapsible Markdown directory tree, selected-file visibility, ancestor auto-expansion, and active-directory reset behavior. |
| `apps/web/src/styles.css` | Supporting | Styles tree indentation, selected/focused file rows, directory toggle states, and compact sidebar layout. |
| `apps/web/package.json` | Supporting | Declares the web app dependency on the browser-safe vault-core tree helper subpath. |
| `packages/vault-core/src/markdown-note-tree.ts` | Supporting | `buildMarkdownNoteTree` converts flat Markdown note paths into sorted directory and file nodes; recheck when note path normalization or tree grouping changes. |
| `packages/vault-core/src/index.ts` | Supporting | Re-exports the tree helper from the package root for existing server/test imports. |
| `packages/vault-core/package.json` | Supporting | Exposes the browser-safe `./markdown-note-tree` subpath used by the web app. |
| `packages/vault-core/src/index.test.ts` | Verification support | Recheck when tree grouping, sibling ordering, or Markdown-descendant-only directory behavior changes. |
| `test/fixtures/vault/Areas/Alpha.md` | Fixture support | Recheck when browser smoke fixture ordering changes. |
| `test/fixtures/vault/Areas/beta.md` | Fixture support | Recheck when browser smoke fixture ordering changes. |
| `test/fixtures/vault/Areas/Deep/Roadmap.md` | Fixture support | Recheck when nested selected-file visibility fixtures change. |
| `test/fixtures/alternate-vault/Other.md` | Fixture support | Recheck when active-directory switch reset fixtures change. |

## Planned Verification

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| `TBD` | `TBD` | `TBD` | No remaining planned verification. |

## Verified By

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated | `packages/vault-core/src/index.test.ts` - `markdown note tree` cases | Flat Markdown note paths group into directory/file nodes, sibling nodes sort case-insensitively by displayed name, and directories only appear when they contain Markdown note paths. | Passing |
| Browser smoke | `/` with mocked nested Markdown API responses | Directory rows expand/collapse with `aria-expanded`, nested file selection loads the editor, selected ancestors remain expanded after refresh, and sibling files display alphabetically. | Passing |
| Browser smoke | `/` with `test/fixtures/vault` and `test/fixtures/alternate-vault` | Real local API fixture files render as a tree, `Roadmap.md` loads from a nested directory, `Alpha.md` sorts before `beta.md`, Refresh preserves selected ancestor expansion, and switching roots through `Choose` clears stale directory expansion/selection. | Passing |

## Verification Gaps

- None remaining for DASH-002 behavior. Story lifecycle remains `in_progress` until the user explicitly confirms promotion to `implemented` or `verified`.

## Notes

- Planning signal: `frontend_developer` for the accessible directory tree UI, expand/collapse state, selected file visibility, and compact sidebar layout.
- Planning signal: `test_engineer` for tree model ordering, interaction tests, and browser verification with nested fixture content.
- Planning signal: `building-components` accessibility guidance for semantic controls, keyboard access, focus states, and `aria-expanded` or equivalent tree semantics.
- Keep the file browser scoped to Markdown notes for this story. Browsing arbitrary local non-Markdown files remains owned by the directory chooser story and future file-management stories.
- The web app imports `@dashboard/vault-core/markdown-note-tree` instead of the package root so browser builds do not pull Node filesystem modules into the client bundle.
- No in-repo web component test harness exists yet; browser-level Playwright smoke checks covered the required UI interaction behavior for this story.
