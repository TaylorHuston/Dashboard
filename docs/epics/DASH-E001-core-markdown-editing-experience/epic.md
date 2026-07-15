---
id: DASH-E001
status: active
created: 2026-06-12
modified: 2026-07-15
last_verified: 2026-07-15
stories:
  - DASH-001
  - DASH-002
  - DASH-004
  - DASH-005
  - DASH-006
  - DASH-007
  - DASH-008
  - DASH-010
  - DASH-012
---

# DASH-E001 Core Markdown Editing Experience

## Product Context

- PRD: Private Dashboard Product Brief / PRD (resolved through workspace topology)
- Related Epics: `DASH-E002` Typed Metadata; `DASH-E003` Relations And Discovery; `DASH-E004` LLM-Assisted Knowledge Work

The product direction frames Dashboard as a filesystem-first editor for structured Markdown knowledge bases. This Epic owns the source-preserving editing foundation shared by the peer metadata, discovery, and LLM-assisted capabilities.

Naming note: historical Story IDs, test names, implementation identifiers, environment variables, and the `.dashboard/` runtime namespace remain unchanged for compatibility and traceability.

Description:

A user chooses a local Markdown directory, browses its Markdown files, opens a note, switches between readable live-preview and raw Markdown source, edits and renames notes safely, explicitly saves local changes, and adjusts the workbench without losing Markdown source fidelity.

## Outcome

Users can complete the foundational Markdown editing loop in Dashboard while preserving the local directory as the source of truth and keeping writes explicit, scoped, and safe.

## Current Scope

This Epic covers selecting an active directory from Settings, navigating Markdown files as a tree, adjusting the left navigation and right context sidebars, switching between rendered and raw Markdown views, editing note content, protecting unsaved drafts, renaming the selected note, saving through the local API when write mode is explicitly enabled, storing Dashboard state under the active root, and maintaining the disposable local index that supports current note state.

Typed metadata display and editing belong to `DASH-E002`. Search, relations, and discovery belong to `DASH-E003`. Core Plugin and LLM-assisted workflows belong to `DASH-E004`.

## Deferred Scope

- File creation, move, delete, folder rename, bulk rename, and broader file-management workflows beyond selected-note filename rename.
- Typed metadata display and editing, note-type definitions, schema validation, and other structured metadata behavior belong to `DASH-E002`.
- Indexed search, links, backlinks, typed relations, filters, facets, semantic retrieval, and other discovery behavior belong to `DASH-E003`.
- Core Plugins, provider onboarding, LLM assistance, agent context, and AI write authority belong to `DASH-E004`.
- Task-specific workflows such as task parsing, completion toggles, boards, or calendars.
- Richer dashboards, timelines, and workflow-specific views.
- Hosted sync, team collaboration, and mobile-first UX.

## Candidate Stories

Candidate Stories are planning signals only. They are not accepted Epic/Story truth until promoted into `## Stories`, and they do not receive `S#` labels until promotion.

| Candidate | Status | Story Shape | Acceptance Signals |
|---|---|---|---|
|  |  |  |  |

## Story Index

| Story | Status | Capability | Last Verified | Notes |
|---|---|---|---|---|
| DASH-001 | implemented | Choose Markdown Directory in UI | 2026-07-15 | Revised so active-directory visibility and directory changing live in Settings. |
| DASH-002 | verified | Browse Markdown Files as Directory Tree | 2026-07-15 |  |
| DASH-004 | in progress | Edit In Readable And Raw Markdown | 2026-07-15 | Expanded by the active UI reconciliation Change; current rendered-mode evidence is baseline only. |
| DASH-005 | in progress | Edit And Conflict-Safely Save Markdown Notes | 2026-07-15 | Expanded by the active UI reconciliation Change; optimistic concurrency is not implemented yet. |
| DASH-006 | implemented | Rename Note From Title | 2026-07-15 |  |
| DASH-007 | implemented | Store Dashboard App State Under Root |  |  |
| DASH-008 | implemented | Keep Dashboard Index Current | 2026-06-30 |  |
| DASH-010 | implemented | Open Settings Panel | 2026-07-15 |  |
| DASH-012 | implemented | Adjustable Workbench Sidebars | 2026-07-15 | Left/right sidebar resize, collapse/expand, and root-scoped layout persistence. |

## Stories

### Story DASH-001: Choose Markdown Directory in UI

Status: implemented
Created: 2026-06-11
Modified: 2026-07-15
Last verified: 2026-07-15

As a user, I want to browse for and choose a local directory from the UI, so that Dashboard can surface the Markdown files in that directory without requiring a command-line restart or environment variable edit.

#### Requirements And Scenarios

##### Requirement R1: Active Directory Visibility

The system SHALL make the currently active local directory and read-only/read-write mode available from Settings before a Markdown file is opened.

###### Scenario R1-S1: Initial Fixture Root Is Visible

- WHEN Dashboard loads against the fixture vault
- THEN the Settings modal shows the active directory path before any note is selected
- AND the current read-only/read-write mode is visible in Settings.

###### Scenario R1-S2: Directory Path Stays Local

- WHEN Dashboard shows or changes the active directory
- THEN the selected directory path remains local to the user's machine
- AND the path is not sent to an external service.

##### Requirement R2: Modal Directory Browsing

The system SHALL let the user open an in-app directory browser, inspect local directories, and navigate without activating a new root until confirmation, using the shared dialog hierarchy, control geometry, and visible keyboard focus.

###### Scenario R2-S1: Open And Cancel Directory Browser

- WHEN the user opens Settings and activates Choose Directory
- THEN Dashboard shows a modal browser with the current directory context
- AND canceling the modal keeps the active directory unchanged
- AND focus returns to the Settings gear.

###### Scenario R2-S2: Navigate Without Activating

- WHEN the user navigates into or out of directories in the modal
- THEN Dashboard updates the browsed location inside the modal
- AND the active Markdown directory remains unchanged until the user confirms.

###### Scenario R2-S3: Confirm Readable Directory

- WHEN the user confirms a readable local directory
- THEN Dashboard reloads the Markdown file list, selected editor state, and summary from the confirmed directory
- AND read-only/read-write mode remains available in Settings and unchanged.

##### Requirement R3: Invalid Directory Recovery

The system SHALL reject invalid, missing, unreadable, or non-directory selections with a visible error while preserving the previously active directory.

###### Scenario R3-S1: Removed Directory Fails Safe

- WHEN the user confirms a browsed directory that no longer exists
- THEN the modal shows a visible filesystem error
- AND the error remains identifiable through text and boundary treatment rather than color alone
- AND the previously active directory remains active
- AND the previously loaded Markdown content remains visible.

###### Scenario R3-S2: Server Rejects Invalid Root

- WHEN the local API receives an invalid active-root request
- THEN it returns an error
- AND it keeps the previous active root.

##### Requirement R4: Root-Scoped File Access

The system SHALL validate selected directories before use and keep Markdown read/write operations scoped to the active directory root.

###### Scenario R4-S1: Root Switches Only After Validation

- WHEN a valid root switch request succeeds
- THEN subsequent note listing reads from the new root
- AND note operations stay scoped to that root.

###### Scenario R4-S2: Read-Only Mode Survives Root Switch

- WHEN the active directory changes
- THEN the server preserves the existing read-only/read-write mode
- AND does not silently enable writes.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/server/src/http.ts` | Primary support | Recheck when `GET /api/directories/browse`, active root switching, or note read/write endpoints change. |
| `packages/vault-core/src/index.ts` | Primary support | Recheck when directory browsing, local directory validation, path normalization, Markdown listing, or root-scoped read/write behavior changes. |
| `apps/server/src/http.test.ts` | Verification support | Recheck when API tests for directory listing, invalid directory handling, or active root switching change. |
| `packages/vault-core/src/index.test.ts` | Verification support | Recheck when directory validation, one-level browsing, Markdown eligibility, or Markdown-only file surfacing tests change. |
| `apps/web/src/App.tsx` | Primary | Recheck when Settings, the modal directory browser, confirm/cancel behavior, active directory state, or reload behavior changes. |
| `apps/web/src/styles.css` | Supporting | Recheck when Settings layout, modal layout, directory rows, path breadcrumbs, focus states, or validation states change. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Exercise ready, no-selection, read-only, and unavailable Settings/control states through fixture-only public APIs. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R4-S1 | `apps/server/src/http.test.ts` - `switches the active vault root after validating the path` | A valid submitted vault root becomes active and note listing reads from the new root. | Passing |
| R3-S2 | `apps/server/src/http.test.ts` - `rejects invalid vault roots without changing the active vault` | Invalid submitted roots return an error and preserve the previous active root. | Passing |
| R4-S2 | `apps/server/src/http.test.ts` - `keeps read-only mode unchanged when switching vaults` | Runtime vault switching does not change write safety mode. | Passing |
| R3-S2, R4 | `packages/vault-core/src/index.test.ts` - vault root validation cases | Vault root validation accepts an existing directory and rejects missing paths or files. | Passing |
| R2, R3 | `packages/vault-core/src/index.test.ts` - directory browsing cases | One-level browsing returns child directories and files with parent path, absolute paths, Markdown eligibility, directory-first sorting, non-recursive behavior, and invalid/unreadable root rejection. | Passing |
| R2, R3 | `apps/server/src/http.test.ts` - directory browser API cases | `GET /api/directories/browse?path=...` returns entries for valid directories, rejects missing or invalid paths with 400 errors, and does not change the active root while browsing. | Passing |
| R1-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `opens settings with local app state and closes back to the gear` | Settings shows the active directory path and read-only mode before selecting a note. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R2-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `opens and closes the directory chooser safely` | The user can open the `Choose Directory` modal from Settings, inspect the current directory and counts, cancel safely, and return focus to the Settings gear. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R2-S3, R4-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `changes active directory from settings and refreshes settings paths` | A confirmed directory switch from Settings reloads note state and summary from the new root. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R2-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when refreshing or changing directory` | A directory change request is guarded when unsaved edits exist, and keeping edits preserves the current draft. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R2-S3 | Manual `/` - choose a sibling temp directory through the modal browser | The user can confirm a sibling local directory and see active directory, Markdown list, note counter, selected editor state, and read-only mode reload from that directory. | Passing |
| R2-S1, R2-S2 | Manual `/` - cancel after browsing away from the active directory | Cancel closes the modal, restores focus to Choose, keeps the active directory unchanged, and keeps loaded Markdown content visible. | Passing |
| R3-S1 | Manual `/` - confirm a browsed directory that was removed before activation | The modal shows a visible filesystem error, stays open for correction, keeps the active directory unchanged, and preserves loaded Markdown content. | Passing |
| R1-S1 | `apps/web/src/App.stories.tsx` - `Ready`, `ReadOnly`, and `ServiceUnavailable` | Production Settings entry and workbench status surfaces retain accessible labels and visible read-only/unavailable presentation without changing activation behavior. | Passing via `pnpm test:storybook` |

#### Verification Gaps

- Taylor manual UI acceptance is pending for the revised Settings entry path and reconciled dialog hierarchy, focus, disabled, and recovery presentation.
- Removed-directory recovery remains covered by earlier recorded manual browser evidence; add deterministic E2E if this recovery path changes again.

#### Story Notes

- Dashboard is local-first; this Story should not introduce hosted account state, telemetry, or cloud sync.
- Current implementation opens the directory browser from Settings. A native OS directory picker is out of scope for this Story.
- Historical `verified` status and `last_verified: 2026-06-12` recorded Taylor acceptance of the earlier modal directory chooser behavior before the entry point moved into Settings.

### Story DASH-002: Browse Markdown Files as Directory Tree

Status: verified
Created: 2026-06-11
Modified: 2026-07-15
Last verified: 2026-07-15

As a user, I want the file browser to show Markdown files in a directory tree, so that I can understand which directory each file belongs to and expand or collapse directories as I navigate.

#### Requirements And Scenarios

##### Requirement R1: Directory-First Markdown Tree

The system SHALL present Markdown notes as a compact directory tree rooted at the active local directory, with 28px desktop rows, touch-safe mobile rows, quiet markers, wrapped labels, and 12px depth indentation in the desktop left sidebar or mobile `Files` drawer tab.

###### Scenario R1-S1: Nested Markdown Files Render As A Tree

- WHEN the active directory contains nested Markdown files
- THEN the left sidebar shows expandable directory nodes
- AND file nodes appear under their containing directories.

###### Scenario R1-S2: Markdown-Only Browser Scope

- WHEN a directory contains no Markdown descendants
- THEN the file browser does not need to show that directory
- AND arbitrary non-Markdown files remain outside this Story's browser scope.

##### Requirement R2: Stable Ordering And Expansion

The system SHALL sort directory nodes before files and preserve useful expansion state while users navigate.

###### Scenario R2-S1: Predictable Directory Ordering

- WHEN a directory contains child directories and Markdown files
- THEN child directories appear first
- AND each group is sorted alphabetically using a predictable case-insensitive order.

###### Scenario R2-S2: Refresh Preserves Selected Ancestors

- WHEN the user refreshes the active directory after selecting a nested file
- THEN the selected file remains visible
- AND its required ancestor directories remain expanded.

###### Scenario R2-S3: Manual Collapse Remains Respected

- WHEN the user manually collapses a selected file's parent directory
- THEN the collapsed directory hides its children
- AND Dashboard does not force the directory open again until another file selection requires it.

##### Requirement R3: File Selection And Root Changes

The system SHALL update selected-note state from tree file selection and clear stale tree state when the active directory changes.

###### Scenario R3-S1: Selecting A Nested File Loads The Note

- WHEN the user expands nested directories and selects a Markdown file
- THEN the editor loads that note's content
- AND the selected file row is marked current.
- AND on mobile the drawer closes so the editor becomes the active surface.

###### Scenario R3-S2: Unsaved Draft Guard Blocks Silent File Switches

- WHEN the user selects another file while the current draft has unsaved changes
- THEN Dashboard asks before discarding the draft
- AND preserves the active file when the user keeps editing.

###### Scenario R3-S3: Active Directory Change Resets Stale Tree State

- WHEN the active local directory changes
- THEN Dashboard rebuilds the tree from the new root
- AND stale expansion or selection state from the previous root is cleared.

##### Requirement R4: Accessible Tree Controls

The system SHALL expose directory expansion, file selection, focus, and selected state clearly for keyboard and screen-reader users.

###### Scenario R4-S1: Directory Controls Expose Expansion State

- WHEN a directory row can expand or collapse
- THEN the control exposes its expansion state
- AND the user can toggle it from the keyboard.

###### Scenario R4-S2: Selected File Is Programmatically Discernible

- WHEN a Markdown file is selected
- THEN the selected state is visible
- AND keyboard focus remains independently visible from the tonal selected state
- AND assistive technology can identify the current file.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Primary | Renders the expandable/collapsible Markdown directory tree, desktop/sidebar and mobile `Files` placement, selected-file visibility, selection-triggered ancestor expansion, mobile selection close, manual collapse behavior, and active-directory reset behavior. |
| `apps/web/src/styles.css` | Supporting | Styles tree indentation, selected/focused file rows, directory toggle states, compact sidebar layout, and touch-safe mobile drawer rows. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Exercise ready, no-selection, and search-adjacent production tree states with accessibility checks. |
| `apps/web/package.json` | Supporting | Declares the web app dependency on the browser-safe vault-core tree helper subpath. |
| `packages/vault-core/src/markdown-note-tree.ts` | Supporting | `buildMarkdownNoteTree` converts flat Markdown note paths into sorted directory and file nodes; recheck when note path normalization or tree grouping changes. |
| `packages/vault-core/src/index.ts` | Supporting | Re-exports the tree helper from the package root for existing server/test imports and skips dependency/generated directories during Markdown scans. |
| `packages/vault-core/package.json` | Supporting | Exposes the browser-safe `./markdown-note-tree` subpath used by the web app. |
| `packages/vault-core/src/index.test.ts` | Verification support | Recheck when tree grouping, sibling ordering, or Markdown-descendant-only directory behavior changes. |
| `test/fixtures/vault/Areas/Alpha.md` | Fixture support | Recheck when browser smoke fixture ordering changes. |
| `test/fixtures/vault/Areas/beta.md` | Fixture support | Recheck when browser smoke fixture ordering changes. |
| `test/fixtures/vault/Areas/Deep/Roadmap.md` | Fixture support | Recheck when nested selected-file visibility fixtures change. |
| `test/fixtures/alternate-vault/Other.md` | Fixture support | Recheck when active-directory switch reset fixtures change. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1, R2 | `packages/vault-core/src/index.test.ts` - `markdown note tree` cases | Flat Markdown note paths group into directory/file nodes, sibling nodes sort directories first and then files case-insensitively by displayed name, and directories only appear when they contain Markdown note paths. | Passing |
| R1-S2 | `packages/vault-core/src/index.test.ts` - `markdown notes` skip-directory cases | Markdown note scans ignore dependency/generated directories such as `node_modules` and `dist`, keeping full-vault file browser loads responsive. | Passing |
| R1-S1, R3-S1, R4 | `tests/e2e/dashboard-fixture.spec.ts` - `browses nested Markdown files from the directory tree` | Real fixture files render as a nested tree; directory nodes expose expansion state, nested files become visible after expansion, selecting `Roadmap.md` loads the note, and the selected file row is marked current. | Passing |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when selecting another file` | Selecting a different tree file goes through the unsaved-change guard, preserves the active file while editing is kept, and marks the new file selected after discard. | Passing |
| R3-S2, R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when refreshing or changing directory` | Refresh and active-directory change requests do not discard edited content without confirmation, preserving tree/editor state until the user chooses an action. | Passing |
| R1, R2, R3, R4 | Browser smoke `/` with mocked nested Markdown API responses | Directory rows expand/collapse with `aria-expanded`, nested file selection loads the editor, selected ancestors remain expanded after refresh, and sibling files display alphabetically. | Passing |
| R2-S1, R2-S2, R3-S3 | Browser smoke `/` with `test/fixtures/vault` and `test/fixtures/alternate-vault` | Real local API fixture files render as a tree, `Roadmap.md` loads from a nested directory, `Alpha.md` sorts before `beta.md`, Refresh preserves selected ancestor expansion, and switching roots through `Choose` clears stale directory expansion/selection. | Passing |
| R2-S3 | Browser smoke `/` after selecting `Areas/Deep/Roadmap.md` | A selected file's parent directory can still be collapsed manually; collapsed `Deep` hides `Roadmap.md`, and collapsed `Areas` hides its child files. | Passing |
| R1-S2 | Manual API smoke `PUT /api/vault/root` to a representative `<vault-root>`, then `GET /api/notes` by count only | Full-vault scans skip high-churn generated/dependency directories and return note metadata without dumping the response body. | Passing |
| R1, R4 | `apps/web/src/App.stories.tsx` - `Ready` and `NoSelection` | Production file navigation and its no-notes state remain readable and accessible under the reconciled compact visual foundation. | Passing via `pnpm test:storybook` |

#### Verification Gaps

- Taylor manual confirmation is pending for reconciled tree density, long-name wrapping, quiet markers, and selected-versus-focused distinction; accepted browse behavior remains automated and previously verified.

#### Story Notes

- Keep the file browser scoped to Markdown notes for this Story. Browsing arbitrary local non-Markdown files remains owned by the directory chooser Story and future file-management Stories.
- User-driven left-sidebar collapse from `DASH-012` is an intentional desktop/intermediate workbench state. At or below 760px the same Files content appears in the ephemeral mobile drawer; closing or switching its tab must not reset tree selection, search, or useful expansion state.
- The web app imports `@dashboard/vault-core/markdown-note-tree` instead of the package root so browser builds do not pull Node filesystem modules into the client bundle.
- Storybook now provides in-repo production-component coverage for representative file-browser states, while fixture-scoped Playwright remains the browser-workflow evidence for tree navigation, selection, draft safety, and responsive behavior.
- Historical `verified` status from 2026-06-12 records Taylor acceptance of the directory tree behavior. Automated presentation evidence was refreshed on 2026-07-15; manual acceptance of the reconciled visuals remains the gap above.

### Story DASH-004: Edit In Readable And Raw Markdown

Status: in progress
Created: 2026-06-12
Modified: 2026-07-15
Last verified: 2026-07-15

As a user, I want one source-preserving Markdown editor with Readable and Raw modes, so that I can write comfortably without losing access to or fidelity of the exact Markdown document.

#### Requirements And Scenarios

##### Requirement R1: One Editor With Two Presentation Modes

The system SHALL provide one persistent CodeMirror editor over one exact Markdown draft with named `Readable` and `Raw` controls and no third preview mode.

###### Scenario R1-S1: Readable Is The Default Writing Surface

- WHEN an eligible Markdown note is opened
- THEN one editor exposes Readable and Raw controls
- AND Readable is active by default
- AND Raw remains immediately available as a first-class source mode.

###### Scenario R1-S2: No Selection Uses One Honest Empty State

- WHEN no Markdown note is selected
- THEN Dashboard shows one clear no-note-selected editor state
- AND does not mount or retain a second Markdown renderer solely for that state.

##### Requirement R2: Source-Preserving Raw Mode

The system SHALL keep the exact loaded and edited Markdown document canonical in both modes, including YAML frontmatter, wiki links, embeds, Dataview blocks, task syntax, line endings, and unsupported extension syntax.

###### Scenario R2-S1: Obsidian Syntax Remains Inspectable

- WHEN a selected note contains YAML frontmatter, wiki-link syntax, embed syntax, task syntax, or Dataview fenced code
- THEN raw mode keeps that source text inspectable
- AND Readable does not remove or normalize access to raw source.

###### Scenario R2-S2: Mode Round Trip Preserves Exact Source

- WHEN the user edits in either mode and switches Readable -> Raw -> Readable
- THEN the underlying Markdown text remains byte-for-byte equivalent to the current draft
- AND the mode switch does not invoke a document change, save, reload, or external service.

##### Requirement R3: Source-Preserving Readable Presentation

The system SHALL visually interpret the supported Markdown syntax tree away from the caret while keeping the exact source directly editable.

###### Scenario R3-S1: Supported Markdown Reads Naturally

- WHEN Readable displays headings, emphasis, strong text, inline or fenced code, ordinary links, blockquotes, horizontal rules, ordered or unordered lists, or task lists
- THEN those constructs receive readable typography, spacing, markers, or code treatment
- AND their source remains in the same CodeMirror document.

###### Scenario R3-S2: Active Lines Reveal Exact Syntax

- WHEN the caret or any selection intersects a line in Readable
- THEN every intersected line reveals its exact Markdown delimiters and markers
- AND moving the caret or selection changes presentation only.

###### Scenario R3-S3: List And Task Markers Restore Source

- WHEN an ordered, unordered, or task-list line is away from the caret
- THEN Readable presents a readable bullet, number, or task marker
- AND activating that line restores its exact source marker, including the original list delimiter and `[ ]` or `[x]` text.

###### Scenario R3-S4: Unsupported Syntax Remains Literal

- WHEN a note contains wiki links, embeds, callouts, Dataview or plugin blocks, HTML, diagrams, or unknown syntax
- THEN Readable leaves that unsupported syntax literal and editable
- AND partial parser matches do not hide or reinterpret it as supported Markdown.

##### Requirement R4: Mode Continuity, Performance, And Accessibility

The system SHALL reconfigure presentation without recreating the active editor and SHALL keep long-document editing responsive and keyboard/screen-reader understandable.

###### Scenario R4-S1: Mode Switch Preserves Editor And Workbench State

- WHEN the user switches between Readable and Raw
- THEN the same CodeMirror instance preserves draft content, undo/redo history, selection, caret, focus, and scroll position
- AND dirty, saving, conflict, error, selected-note, title, YAML, and Pi-context state remain unchanged.

###### Scenario R4-S2: Long Documents Stay Responsive

- WHEN a long Markdown document is edited or its caret moves in Readable
- THEN Dashboard decorates visible ranges plus active selections without forcing horizontal page overflow
- AND the approximately 800px document column and editor scrolling remain usable.

###### Scenario R4-S3: Modes Are Keyboard And Assistive-Technology Accessible

- WHEN a keyboard or assistive-technology user reaches the editor toolbar
- THEN the named mode group exposes pressed state distinct from visible focus
- AND the CodeMirror content has a mode-specific accessible name over the same source
- AND desktop, intermediate, and mobile controls remain reachable and touch-safe.

###### Scenario R4-S4: Mode State Is Local Only

- WHEN the user switches editor modes
- THEN mode state remains local UI state
- AND note content is not sent to an external service.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Current primary / planned parent boundary | Currently owns raw/rendered mode and split save state; the active Change will retain selected-note/draft/status authority while injecting commands and moving presentation state into one editor surface. |
| `apps/web/src/MarkdownEditor.tsx` | Current partial primary | Currently creates mode-specific CodeMirror views and regex-led decorations. Recheck for the planned persistent compartments, parser-backed helper, active-line reveal, integrated toolbar, and state continuity. |
| `apps/web/src/MarkdownPreview.tsx` | Current legacy supporting | Currently supplies a second renderer/empty state. Remove during apply if production-reference inspection confirms it has no remaining responsibility. |
| `apps/web/src/styles.css` | Current supporting | Currently styles raw/rendered presentation. Recheck for Raw/Readable typography, toolbar, active syntax reveal, long documents, and responsive controls. |
| `apps/web/src/MarkdownEditor.stories.tsx` | Current verification support | Current raw/rendered stories are baseline evidence and must be replaced or reconciled with Raw/Readable interaction/accessibility states. |
| `apps/web/src/MarkdownPreview.stories.tsx` | Current legacy verification support | Remove with the second renderer when it no longer represents production behavior. |
| `apps/web/src/App.stories.tsx` | Verification support | Exercises the production workbench against deterministic ready, read-only, and unavailable API fixtures. |
| `apps/web/package.json` | Supporting | Declares the local editor/rendering dependencies used by the web app. Recheck when editor or renderer package choices change. |
| `test/fixtures/vault/Dashboard.md` | Fixture support | Provides headings, YAML frontmatter, task syntax, wiki-link syntax, and embed syntax for rendered/raw browser verification. Recheck when fixture-backed rendered/raw scenarios change. |
| `test/fixtures/vault/Today.md` | Fixture support | Provides Dataview fenced-code syntax for unsupported Obsidian syntax verification. Recheck when fixture-backed unsupported-syntax scenarios change. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R2-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `shows a raw and rendered editor mode toggle with raw source active by default` | Current baseline keeps YAML delimiters, wiki-link syntax, and embed syntax available in Raw. | Passing baseline; does not prove Raw/Readable parity |
| R3-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `renders the selected note as readable Markdown` | Current baseline provides partial heading/task/frontmatter presentation over the editable source. | Passing baseline; expanded supported syntax unverified |
| R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `renders plain dash list items as bullets in rendered mode` | Current baseline can replace one dash-list marker while preserving source access. | Passing baseline; ordered/task/source-restore behavior unverified |
| R2-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `renders unsaved raw draft changes without writing to disk` | Current baseline preserves draft text and avoids writes during a mode switch. | Passing baseline; exact persistent-view continuity unverified |
| R4-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps mode switching keyboard accessible and selected note stable` | Current controls expose pressed state and keep selected-note/YAML context stable. | Passing baseline; new toolbar/accessibility contract unverified |
| R3-S4 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps unsupported Obsidian syntax readable and raw mode available` | Current Dataview source remains available across modes. | Passing baseline; parser partial-match guards unverified |
| R1-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `shows empty states in both editor modes when no note is selected` | Current no-selection copy is readable. | Passing baseline; single-renderer removal unverified |
| R1-R4 | Existing `pnpm test:storybook` editor/preview/workbench stories | Current raw/rendered surfaces pass their existing interaction and accessibility assertions. | Passing baseline; replacement Raw/Readable stories required |

#### Verification Gaps

- R1-S1 through R4-S4 expanded behavior is not implemented or verified yet. The current editor recreates CodeMirror across mode changes, defaults to Raw, and lacks complete active-line/selection reveal and parser-backed coverage.
- Current passing raw/rendered E2E and Storybook rows above remain baseline evidence only; they do not prove persistent view identity, undo/selection/focus/scroll continuity, Readable-default behavior, long-document bounds, or the full supported/unsupported syntax contract.
- Manual representative-Markdown comparison against Coordinator remains `pending user` after implementation.

#### Story Notes

- This Story does not add autosave, a third preview, WYSIWYG conversion, click-to-toggle tasks, or full Obsidian semantic rendering.
- Readable is Dashboard's default writing surface per the Product Brief; Raw remains polished and first-class.
- The active Change selects CodeMirror's Markdown syntax tree for supported constructs plus bounded task/unsupported-syntax guards, not a growing general regex renderer.
- `DASH-005` owns explicit save, keyboard save, conflict/reload recovery, and write authority; this Story owns presentation and editor-state continuity.

### Story DASH-005: Edit And Conflict-Safely Save Markdown Notes

Status: in progress
Created: 2026-06-12
Modified: 2026-07-15
Last verified: 2026-07-15

As a user, I want to edit one exact Markdown draft and save it explicitly with external-edit protection, so that I can update local notes without silently overwriting canonical changes.

#### Requirements And Scenarios

##### Requirement R1: Source-Preserving Editing

The system SHALL let the user edit the selected note's one exact Markdown draft in Raw and Readable while preserving content and editor state across presentation changes.

###### Scenario R1-S1: Raw Edit Preserves Markdown Source

- WHEN a Markdown note is selected in raw mode
- THEN the user can type and edit exact Markdown source
- AND YAML frontmatter, wiki links, embeds, Dataview blocks, and task checkbox syntax remain editable as source.

###### Scenario R1-S2: Readable Edit Preserves Raw Source

- WHEN the user edits Markdown in Readable
- THEN the editor presents source-preserving readable affordances while editing
- AND switching to Raw preserves the exact underlying Markdown draft and undo history.

###### Scenario R1-S3: Mode Switch Does Not Save

- WHEN the user switches between Raw and Readable
- THEN Dashboard preserves the current draft
- AND does not write to disk by itself.

##### Requirement R2: Integrated Explicit Save Flow

The system SHALL present mode controls, visible save action, dirty/saving/saved/read-only/conflict/error status, and recovery in one coherent editor toolbar, and SHALL update the saved baseline only after a successful versioned local API save.

###### Scenario R2-S1: Dirty Draft Shows Save Action

- WHEN the user changes the selected note draft
- THEN Dashboard's editor toolbar shows a visible enabled save action and non-color-only dirty state
- AND the save action is associated with the selected Markdown file.

###### Scenario R2-S2: Successful Save Persists Draft

- WHEN the server is in read-write mode and the user saves
- THEN the current draft and opened source version are submitted through the local API
- AND the saved baseline and source version update from the successful response
- AND the saved content remains visible after reload.

###### Scenario R2-S3: Post-Save State Stays Coherent

- WHEN a save succeeds
- THEN the selected file remains selected
- AND the YAML properties panel and Raw/Readable mode state remain coherent for the saved note.

###### Scenario R2-S4: Keyboard Save Uses The Same Explicit Command

- WHEN a dirty, writable selected note has editor focus and the user presses `Cmd+S` or `Ctrl+S`
- THEN Dashboard prevents the browser save dialog and invokes the same guarded save command as the toolbar button
- AND clean, saving, read-only, or no-selection state does not issue a write.

##### Requirement R3: Write Safety And Recovery

The system SHALL block unsafe writes, preserve unsaved drafts on failures, and avoid silently discarding edits.

###### Scenario R3-S1: Read-Only Mode Blocks Save

- WHEN the server is read-only and the user tries to save
- THEN Dashboard blocks the write before a note write request occurs
- AND shows a clear, non-color-only read-only message and unavailable action state
- AND keeps the local draft visible.

###### Scenario R3-S2: Save Failure Keeps Draft

- WHEN a local API save fails
- THEN Dashboard leaves the draft visible
- AND keeps the save action available
- AND shows a recoverable error through text and error boundary treatment.

###### Scenario R3-S3: File Selection Protects Unsaved Draft

- WHEN the user selects another file while the current draft has unsaved changes
- THEN Dashboard prompts before discarding the draft
- AND proceeds only after explicit discard.

###### Scenario R3-S4: Refresh Or Directory Change Protects Unsaved Draft

- WHEN the user refreshes the directory or changes the active directory while unsaved changes exist
- THEN Dashboard prompts before discarding the draft
- AND preserves the draft when the user cancels.

###### Scenario R3-S5: External Edit Produces A Recoverable Conflict

- WHEN the canonical note changes after Dashboard opens its source version and the user attempts to save a local draft
- THEN the local API rejects the stale write with a version conflict
- AND Dashboard retains the exact local draft, editor mode, undo history, selection, caret, focus, scroll, dirty state, title, YAML, and Pi context
- AND stale overwrite is unavailable.

###### Scenario R3-S6: Reload Requires Explicit Draft Discard

- WHEN a conflict or recoverable save error offers `Reload source` while the local draft is dirty
- THEN Dashboard asks for explicit confirmation before discarding the draft
- AND cancel leaves the draft and conflict/error state unchanged
- AND confirmation reloads canonical content, baseline, and version together and clears the conflict/error state.

###### Scenario R3-S7: Dirty Rename Retains Conflict Protection

- WHEN the selected note is renamed while its local draft is dirty
- THEN Dashboard preserves the draft's opened source version across the path change
- AND a canonical external edit still causes the next save to conflict rather than becoming silently overwritable.

##### Requirement R4: Local-Only Editing

The system SHALL keep editing and saving local to the selected Markdown directory and avoid sending note content to external services.

###### Scenario R4-S1: Save Uses Local API Only

- WHEN the user saves a note
- THEN Dashboard writes through the local API under the active root
- AND does not send note content to an external service.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Current primary / planned parent boundary | Currently owns selected-note draft, baseline, dirty state, and split save wiring. Recheck for opened-version/conflict state and parent-injected save/reload commands while preserving title, YAML, Pi, navigation, and directory workflows. |
| `apps/web/src/MarkdownEditor.tsx` | Current partial primary | Currently supports editable raw/rendered source. Recheck for the integrated Raw/Readable toolbar, shared guarded save command, keyboard save, conflict/reload status, and persistent editor continuity. |
| `apps/web/src/styles.css` | Current supporting | Recheck for coherent toolbar status/action treatment across writable, dirty, saving, saved, read-only, conflict, and error states. |
| `package.json` | Current supporting | Provides `test:e2e:write` for isolated write-mode browser tests. |
| `playwright.config.ts`, `playwright.server.ts`, `playwright.global-setup.ts`, and `playwright.paths.ts` | Current supporting | Prepare ignored disposable read-only and write fixture workspaces, build their derived indexes before local-server startup, and keep source fixtures untouched. |
| `apps/web/src/MarkdownPreview.tsx` | Current legacy supporting | Remove during apply if production-reference inspection confirms it has no responsibility beyond the second renderer or empty state. |
| `apps/web/src/MarkdownEditor.stories.tsx` | Current verification support | Exercises accessible raw and rendered production editor states in Chromium. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Current verification support | Exercise ready, read-only, dirty draft, and save-failure production states without a live API or real vault. |
| `apps/server/src/http.ts` | Current partial support | Existing `PUT /api/notes/write` can save Markdown but does not require an opened source version or return a deterministic conflict. Recheck for versioned request/response and `409 note_version_conflict`. |
| `packages/vault-core/src/index.ts` | Current partial support | Existing `writeMarkdownNote` preserves raw content but writes directly without optimistic concurrency. Recheck for content versions, per-path serialization, compare-before-write, and atomic replacement. |
| `tests/e2e/dashboard-fixture.spec.ts` | Current verification support | Covers raw edit dirty-state save, explicit local API write, post-save baseline reset, and persistence after reload in write mode. |
| `README.md` | Current supporting | Documents the implemented edit, save, draft-protection, and write-mode test workflows. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1, R2-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `raw edit and explicit save persists through the local API @write` | Current baseline proves explicit raw save and persistence. | Passing baseline; opened-version submission and response version unverified |
| R3-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `blocks save in read-only mode without writing`; `apps/web/src/App.stories.tsx` - `ReadOnly` | Read-only mode keeps the local draft visible, disables the Save action, shows a persistent non-color-only unavailable treatment, and makes no write request. | Passing via `pnpm test:e2e` and `pnpm test:storybook` |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps unsaved draft visible after save failure @write`; `apps/web/src/App.stories.tsx` - `DirtySaveFailure` | Failed local API saves keep the draft visible, leave the Save action available, and expose the server error through alert text plus a semantic danger boundary and surface. | Passing via `pnpm test:e2e:write` and `pnpm test:storybook` |
| R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when selecting another file` | File selection prompts before discarding an unsaved draft, supports cancel, and proceeds only after explicit discard. | Passing via `pnpm exec playwright test --grep "protects unsaved"` |
| R3-S4 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when refreshing or changing directory` | Refresh and active-directory changes prompt before discarding an unsaved draft and preserve the draft when canceled. | Passing via `pnpm exec playwright test --grep "protects unsaved"` |
| R1-S2, R1-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `edits rendered Markdown presentation while preserving raw source` | Current baseline proves source-preserving editable presentation and no write on mode switch. | Passing baseline; Raw/Readable undo continuity unverified |
| R3-S1, R2-S2 | `apps/server/src/http.test.ts` - `blocks writes in read-only mode`, `allows writes when read-write mode is explicit` | The local API enforces read-only mode and returns saved note content in write mode. | Passing via `pnpm test` |
| R1-S1, R4-S1 | `packages/vault-core/src/index.test.ts` - `preserves frontmatter when writing raw content` | Vault-core writes exact raw Markdown content under the active root. | Passing via `pnpm test` |
| R1-R4 | Full read-only browser suite | Existing directory selection, tree browsing, properties, rendered/raw behavior, read-only blocking, draft protection, and empty states still pass. | Passing via `pnpm test:e2e` |
| R2, R3 | Full write-mode browser suite | Write-mode save success and save failure recovery pass against an isolated fixture copy. | Passing via `pnpm test:e2e:write` |
| R1, R3, R4 | `pnpm test:storybook` - raw/rendered editor and workbench stories | Production editors expose accessible names, rendered task controls expose readable state labels, low-contrast editor metadata is rejected by the automated gate, and ready/read-only fixtures pass in Chromium. | Passing |
| R2-S1, R3-S2 | `apps/web/src/App.stories.tsx` - `DirtySaveFailure` | Current dirty and save-failure states preserve draft and explicit recovery affordances. | Passing baseline; integrated-toolbar treatment unverified |

#### Verification Gaps

- R2-S2, R2-S4, and R3-S5 through R3-S7 are not implemented or verified. Current writes carry no opened source version, so an external edit can be silently overwritten.
- Current passing save, failure, read-only, and draft-guard evidence remains baseline evidence only; it does not prove one shared toolbar/keyboard command, deterministic conflict retention, confirmed reload/discard, or dirty-rename version continuity.
- Taylor acceptance and the representative-Markdown manual comparison against Coordinator remain `pending user` after implementation.

#### Story Notes

- This Story extends DASH-004. DASH-004 owns Raw/Readable presentation and editor continuity; DASH-005 owns explicit save, keyboard save, optimistic concurrency, recovery, and draft-loss protection.
- Implementation started on `feature/dash-005-edit-and-save-markdown`.
- Raw edit dirty-state and save success are implemented and covered by write-mode Playwright against an isolated fixture copy.
- Read-only save blocking and failed-save recovery are implemented and covered by Playwright.
- Unsaved-change protection is implemented for file selection, refresh, and active-directory changes and covered by Playwright.
- Readable remains CodeMirror presentation over the exact canonical source rather than a second rich-text or rendered document.
- Autosave, stale overwrite, automatic merge, and external note-content services remain out of scope.

### Story DASH-006: Rename Note From Title

Status: implemented
Created: 2026-06-30
Modified: 2026-07-15
Last verified: 2026-07-15

As a user, I want to rename the selected note from its title, so that I can correct or clarify note names without leaving the Dashboard editor.

#### Requirements And Scenarios

##### Requirement R1: Editable Selected Note Title

The system SHALL let the user edit the selected note title from the editor header and submit or cancel the rename with shared input, action, focus, and disabled treatment without editing note body content.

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

##### Requirement R2: Rename Safety And Recovery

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
- THEN Dashboard rejects the title with a visible, non-color-only error
- AND no filesystem rename occurs.

##### Requirement R3: Rename State Coherence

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

##### Requirement R4: Long Note Name Readability

The system SHALL present long note names without incoherent clipping, overlap, or horizontal page overflow in the editor header and file browser.

###### Scenario R4-S1: Long Editor Title Wraps Safely

- WHEN the selected note has a very long title
- THEN the editor title remains readable across desktop and narrow viewports
- AND it does not overlap metadata, controls, or editor content.

###### Scenario R4-S2: Long File Tree Name Remains Identifiable

- WHEN a file tree row contains a very long note name
- THEN the row preserves stable tree layout
- AND the user can identify the full note name through wrapping, truncation plus tooltip, or another accessible affordance.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Owns root-scoped Markdown note rename validation, title normalization, collision checks, case-only rename handling, and filesystem rename. |
| `apps/server/src/http.ts` | Primary | Exposes `PUT /api/notes/rename` and enforces read-only mode before mutation. |
| `apps/web/src/App.tsx` | Primary | Owns editable title state, submit/cancel/no-op behavior, read-only client blocking, recoverable errors, selected-path refresh, and unsaved draft preservation after rename. |
| `apps/web/src/styles.css` | Supporting | Styles the editable title control, title status messages, and long-name overflow treatment. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Exercise ready and read-only production title controls under the reconciled visual foundation. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers rename success, collisions, invalid titles, path separators, non-Markdown paths, and preservation of the original note on failure. |
| `apps/server/src/http.test.ts` | Verification support | Covers API read-only blocking, read-write rename success, post-rename listing, and collision 400 responses. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers browser title rename, cancel/no-op/read-only behavior, collision recovery, unsaved draft preservation, selected tree refresh, and long-name layout. |
| `README.md` | Supporting | Documents the implemented title-rename feature in the current feature list. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1, R3-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `renames the selected note from the title and refreshes the tree @write` | A selected fixture note can be renamed from the editor title, the tree refreshes to the new filename, the renamed note remains selected, and the old row disappears. | Passing via `pnpm test:e2e:write` |
| R1-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `cancels title editing without renaming the selected note` | Cancel restores the current title, keeps the original file selected, and does not call the rename API. | Passing via `pnpm test:e2e` |
| R1-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `does not call rename for a title no-op` | A submitted title that normalizes to the current filename leaves the note selected and does not call `/api/notes/rename`. | Passing via `pnpm test:e2e` |
| R2-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `blocks title rename in read-only mode without calling the API` | Read-only mode blocks rename in the browser with a visible message before the rename API is called. | Passing via `pnpm test:e2e` |
| R2-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps a colliding rename recoverable @write` | A collision error leaves the current note selected and keeps the attempted title available for correction. | Passing via `pnpm test:e2e:write` |
| R2-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `rejects invalid title input before unsafe rename` | A title with a path separator shows a visible validation error, leaves the current note selected, and does not call the rename API. | Passing via `pnpm test:e2e` |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `preserves unsaved draft content while renaming the selected note @write` | Unsaved body draft content and the Save action survive a successful filename rename. | Passing via `pnpm test:e2e:write` |
| R4 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps long note names identifiable without horizontal overflow @write` | A long renamed title remains visible without textarea clipping, the tree row wraps without label clipping while exposing the full filename through `title`, and the page does not horizontally overflow at a narrow viewport. | Passing via `pnpm test:e2e:write` |
| R1, R2 | `packages/vault-core/src/index.test.ts` - rename cases | Vault-core renames Markdown files under the active root and rejects collisions, empty titles, path separators, and non-Markdown source paths before unsafe writes. | Passing via `pnpm test` |
| R2, R3 | `apps/server/src/http.test.ts` - rename API cases | The local API blocks rename in read-only mode, permits read-write rename, updates note listing after rename, and returns recoverable collision errors. | Passing via `pnpm test` |
| R1, R2-S1 | `apps/web/src/App.stories.tsx` - `Ready` and `ReadOnly` | The production title region retains shared geometry and visible read-only presentation without changing rename behavior. | Passing via `pnpm test:storybook` |

#### Verification Gaps

- Taylor manual UI confirmation is pending for reconciled title, validation, read-only, and long-name presentation before this Story can move from `implemented` to `verified`.

#### Story Notes

- Rename is filename-only. It intentionally does not update Markdown headings, wiki links, embeds, backlinks, or other references.
- Broader file creation, move, delete, folder rename, and bulk rename workflows remain deferred.
- Implementation preserves unsaved body drafts by carrying the local draft state across the selected-path rename instead of reloading saved disk content over the draft.

### Story DASH-007: Store Dashboard App State Under Root

Status: implemented
Created: 2026-06-30
Modified:
Last verified:

As a local Dashboard user, I want Dashboard-owned configuration and index files to live under the selected Markdown root, so that app state remains visible, portable, and separate from my note content.

#### Requirements And Scenarios

##### Requirement R1: Root-Level App-State Directory

The system SHALL create or use a `.dashboard/` directory at the active Markdown root for Dashboard-owned local state.

###### Scenario R1-S1: App State Directory Is Created For Writable Root

- WHEN Dashboard starts or needs app-owned state for a writable active root
- THEN `.dashboard/` exists directly under the active root
- AND Dashboard-owned config and index paths resolve inside that directory.

###### Scenario R1-S2: Existing App State Directory Is Reused

- WHEN the active root already contains `.dashboard/`
- THEN Dashboard reuses that directory for app-owned files
- AND it does not overwrite existing recognized configuration without an explicit write path.

##### Requirement R2: File-Based App Configuration

The system SHALL store Dashboard app configuration in files under `.dashboard/`.

###### Scenario R2-S1: Config File Loads With Defaults

- WHEN no Dashboard config file exists yet
- THEN Dashboard uses safe defaults
- AND the first persisted app config file is written under `.dashboard/`.

###### Scenario R2-S2: Config File Stays Root Scoped

- WHEN Dashboard reads or writes app configuration
- THEN all config paths stay within `<active-root>/.dashboard/`
- AND path traversal input cannot read or write outside the active root.

##### Requirement R3: SQLite Index Location

The system SHALL place the local SQLite index database under `.dashboard/` and expose that resolved path as read-only Settings information.

###### Scenario R3-S1: Index Database Path Is Under App State

- WHEN Dashboard initializes or opens the local index
- THEN the SQLite database path resolves under `<active-root>/.dashboard/`
- AND no local index database is created outside the active root.

###### Scenario R3-S2: Index Database Survives Server Restart

- WHEN Dashboard restarts against the same active root
- THEN it can reuse the existing SQLite index database under `.dashboard/`
- AND it does not require rebuilding solely because the server process restarted.

###### Scenario R3-S3: Index Database Path Is Visible In Settings

- WHEN the user opens Settings
- THEN Dashboard shows the current `.dashboard/index.sqlite` path for the active root
- AND the path is displayed as read-only information.

##### Requirement R4: App-State Directory Excluded From Notes

The system SHALL exclude `.dashboard/` from Markdown note browsing, scanning, and note read/write operations.

###### Scenario R4-S1: App State Files Do Not Appear As Notes

- WHEN `.dashboard/` contains config files, SQLite files, or Markdown-looking support files
- THEN Dashboard does not list those files in the note browser
- AND the Markdown tree does not render `.dashboard/` as a note directory.

###### Scenario R4-S2: Note Operations Cannot Target App State

- WHEN a note read, write, or rename request targets `.dashboard/`
- THEN Dashboard rejects the request as outside note-content scope
- AND it leaves app-owned files unchanged.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Owns `.dashboard/` path resolution, config loading/persistence, SQLite index database initialization, root containment, note-scan exclusion, and note-operation rejection for app-state paths. |
| `apps/server/src/http.ts` | Primary | Surfaces app-state paths through vault summary, initializes app state during validated root switches, and converts app-state note-operation rejections into recoverable 400 API responses. |
| `apps/web/src/App.tsx` | Primary | Displays the summary-provided `.dashboard/index.sqlite` path in Settings as read-only app-state information. |
| `apps/web/src/styles.css` | Supporting | Keeps long local Settings paths readable without implying direct editability. |
| `apps/server/src/server.ts` | Primary | Initializes Dashboard app state during normal server startup before the local API listens. |
| `apps/server/src/config.ts` | Supporting | Keeps startup root/read-only configuration that drives app-state initialization under the active root. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers app-state path creation, config reuse, traversal rejection, SQLite file creation/reuse, symlink and hard-link containment, browse/list exclusion, and note-operation rejection. |
| `apps/server/src/http.test.ts` | Verification support | Covers startup-initialized app-state paths, side-effect-free summary reads, root-switch app-state initialization, and 400 responses for app-state note API targets. |
| `README.md` | Supporting | Documents `.dashboard/` as Dashboard-owned local app state. |
| `CHANGELOG.md` | Supporting | Records the user-visible local app-state behavior under `Unreleased` / `Added`. |
| `package.json` | Supporting | Declares the Node runtime floor needed for built-in `node:sqlite` support. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1, R2-S1, R3-S1 | `packages/vault-core/src/index.test.ts` - `creates root-scoped app state paths, config, and SQLite index database` | `ensureDashboardAppState` creates `<root>/.dashboard/`, writes `.dashboard/config.json`, and creates `.dashboard/index.sqlite` as a local SQLite database under the active root. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R1-S2, R2-S1 | `packages/vault-core/src/index.test.ts` - `reuses an existing Dashboard config file without overwriting it` | Existing app config stays intact and is loaded rather than overwritten by defaults. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R3-S2 | `packages/vault-core/src/index.test.ts` - `reuses the existing SQLite index database across app-state initialization` | Reinitializing app state against the same root preserves an existing SQLite metadata marker instead of replacing the database. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R2-S2 | `packages/vault-core/src/index.test.ts` - `rejects app state path traversal` | App-state path helpers reject relative paths that escape `<root>/.dashboard/`. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R2-S2, R3-S1 | `packages/vault-core/src/index.test.ts` - `rejects symlinked Dashboard app-state directories`, `rejects symlinked Dashboard app-state files`, `rejects hard-linked Dashboard config files`, `rejects symlinked Dashboard index database files`, `rejects hard-linked Dashboard index database files` | App-state initialization rejects symlinked `.dashboard/` directories, symlinked config/index files, and hard-linked config/index files before app-owned writes can escape the active root. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R4-S1 | `packages/vault-core/src/index.test.ts` - `skips dependency, generated, and Dashboard app-state directories when listing Markdown notes`, `does not include the Dashboard app-state directory` | Markdown scans and directory browsing exclude `.dashboard/` even when it contains Markdown-looking files. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R4-S2 | `packages/vault-core/src/index.test.ts` - `rejects note operations that target Dashboard app-state files`, `rejects symlinked note operations that target Dashboard app-state files`, `rejects note writes through symlinked parent directories`, `rejects note writes through symlinked parent directories outside the vault`, `rejects note renames through symlinked parent directories`, `rejects hard-linked Markdown notes before reading, writing, or renaming` | Core note read, write, and rename operations reject direct `.dashboard/*.md` targets, symlink aliases into `.dashboard/`, symlinked parent directory escapes, and hard-linked note files while preserving app-state and outside files. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R1, R2, R3 | `apps/server/src/http.test.ts` - `returns Dashboard app state paths under the initialized active vault root`, `does not create Dashboard app state from the summary GET route` | Startup initialization establishes `.dashboard/`; summary GET returns app-state paths without creating config/index files itself. | Passing via `pnpm --filter @dashboard/server test` |
| R1-S1, R3-S1 | `apps/server/src/http.test.ts` - `switches the active vault root after validating the path` | Switching roots initializes and rebinds app-state paths to the newly active root before changing the active root. | Passing via `pnpm --filter @dashboard/server test` |
| R1, R2 | `apps/server/src/http.test.ts` - `preserves the active vault when app-state initialization fails during root switch` | A root switch with invalid app-state config fails recoverably before mutating the active root. | Passing via `pnpm --filter @dashboard/server test` |
| R4-S2 | `apps/server/src/http.test.ts` - `rejects note API requests that target Dashboard app-state files` | Read, write, and rename API requests for `.dashboard/*.md` return recoverable 400 responses while preserving the original app-state file and avoiding a renamed app-state note. | Passing via `pnpm --filter @dashboard/server test` |
| R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `opens settings with local app state and closes back to the gear` | Settings displays the active root's `.dashboard/index.sqlite` path as read-only app-state information. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `changes active directory from settings and refreshes settings paths` | Settings refreshes the displayed `.dashboard/index.sqlite` path after a successful root switch. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R1-R4 | `pnpm typecheck` | TypeScript remains valid across vault-core, server, and web packages, including the `node:sqlite` path. | Passing via `pnpm typecheck` |

#### Verification Gaps

- Taylor manual UI acceptance is pending for the new browser-visible Settings display of the index database path.

#### Story Notes

- Dashboard uses Obsidian's root-level app-directory pattern as inspiration, not as a compatibility target. `.dashboard/` is Dashboard-owned and separate from `.obsidian/`.
- App config currently starts with `.dashboard/config.json` containing a version marker and may grow through future tracked changes.
- The local SQLite database currently initializes `.dashboard/index.sqlite` with a metadata table so the database path and persistence contract exist before broader search/discovery indexing work.
- Read-only note mode still allows app-state initialization needed for read/index behavior; note writes and renames remain blocked by read-only mode and `.dashboard/` note-operation rejection.
- Dashboard requires Node `>=22.19.0` because it uses the built-in `node:sqlite` module and the Pi SDK dependency requires that runtime floor.

### Story DASH-008: Keep Dashboard Index Current

Status: implemented
Created: 2026-06-30
Modified:
Last verified: 2026-06-30

As a local Dashboard user, I want Dashboard's local index to reflect Markdown files as they are created, edited, moved, renamed, or deleted, so that index-backed views stay trustworthy while my Markdown files remain the source of truth.

#### Requirements And Scenarios

##### Requirement R1: Rebuildable File Catalog

The system SHALL store a derived Markdown file catalog in `.dashboard/index.sqlite` that can be rebuilt from Markdown/plaintext source files.

###### Scenario R1-S1: Initial Reconciliation Populates Catalog

- WHEN Dashboard starts against an active Markdown root
- THEN the local index contains one current file-catalog row for each indexed Markdown note under the root
- AND `.dashboard/` files are not indexed as note content.

###### Scenario R1-S2: Deleted Database Rebuilds From Source

- WHEN `.dashboard/index.sqlite` is deleted before Dashboard starts
- THEN Dashboard recreates the database
- AND rebuilds the file catalog from Markdown/plaintext source files
- AND no user-authored Markdown content or app configuration is lost.

##### Requirement R2: Source-File Reconciliation

The system SHALL reconcile the index from source files so file creation, edits, deletes, moves, and renames outside Dashboard are reflected in the derived catalog.

###### Scenario R2-S1: External Create And Edit Are Indexed

- WHEN a Markdown file is created or edited under the active root outside Dashboard
- THEN the next reconciliation records the new path, metadata, and content hash in the index
- AND existing stale metadata for that path is replaced.

###### Scenario R2-S2: External Delete Is Removed

- WHEN a previously indexed Markdown file no longer exists under the active root
- THEN the next reconciliation removes that file from the active file catalog
- AND later index reads do not report the deleted note as current.

###### Scenario R2-S3: External Move Or Rename Updates Paths

- WHEN a Markdown file is moved or renamed under the active root outside Dashboard
- THEN the next reconciliation indexes the new relative path
- AND removes the old relative path from the active file catalog.

##### Requirement R3: Running-App Freshness

The system SHALL keep the index current while Dashboard is running by combining direct app mutation hooks with debounced filesystem watcher hints.

###### Scenario R3-S1: Dashboard Write Refreshes Index

- WHEN Dashboard successfully writes Markdown content through the local API
- THEN the index refreshes the affected file entry or schedules it for prompt refresh
- AND the Markdown write remains the source-of-truth operation.

###### Scenario R3-S2: Dashboard Rename Refreshes Index

- WHEN Dashboard successfully renames a Markdown note through the local API
- THEN the index removes or updates the old relative path
- AND records the new relative path as current.

###### Scenario R3-S3: Watcher Hint Refreshes External Change

- WHEN the running app receives a filesystem change hint for a Markdown path under the active root
- THEN Dashboard debounces the hint and refreshes the relevant index entry or parent directory
- AND missed or duplicated watcher events remain repairable by reconciliation.

##### Requirement R4: Freshness State And Failure Recovery

The system SHALL make index freshness failures recoverable without treating SQLite as canonical application state.

###### Scenario R4-S1: Index Failure Does Not Roll Back Note Writes

- WHEN a Markdown write or rename succeeds but the index refresh fails
- THEN Dashboard preserves the filesystem change
- AND records or exposes that the derived index needs reconciliation.

###### Scenario R4-S2: Root Switch Rebinds Index Lifecycle

- WHEN the active root changes successfully
- THEN Dashboard stops indexing the previous root
- AND initializes, reconciles, and watches the new active root's `.dashboard/index.sqlite`.

###### Scenario R4-S3: Periodic Reconciliation Repairs Missed Events

- WHEN a watcher event is missed, duplicated, or delivered out of order
- THEN a later reconciliation compares the source files to indexed metadata
- AND repairs stale, missing, or deleted rows.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Owns `.dashboard/index.sqlite` schema initialization, rebuildable Markdown file catalog rows, source reconciliation, targeted entry refresh, content hashing, stale-row deletion, and `.dashboard/` exclusion through the existing Markdown scan/path-safety rules. |
| `apps/server/src/server.ts` | Supporting | Starts the local API without blocking on full-vault reconciliation so an existing disposable index can be used immediately. |
| `apps/server/src/http.ts` | Primary | Reconciles on active-root switch, refreshes index entries after successful write/rename API calls, records stale derived-index state after refresh failures, ignores Dashboard-owned watcher events, and owns the debounced targeted watcher-hint lifecycle. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers rebuildable catalog population, deleted database rebuild, source-file reconciliation for create/edit/delete/move/rename, unchanged-row preservation, and targeted refresh after Dashboard write/rename operations. |
| `apps/server/src/http.test.ts` | Verification support | Covers API write/rename index hooks, index failure recovery without write rollback, root-switch reconciliation, watcher-hint reconciliation, and `.dashboard/` watcher-event exclusion. |
| `README.md` | Supporting | Documents `.dashboard/index.sqlite` as a derived, rebuildable, file-level Markdown catalog. |
| `CHANGELOG.md` | Supporting | Records the index freshness behavior under `Unreleased` / `Added`. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1 | `packages/vault-core/src/index.test.ts` - `DASH-008 R1-S1 populates a file catalog from Markdown notes and excludes app state` | Reconciliation writes one catalog row per indexed Markdown note and excludes `.dashboard/` Markdown-looking files. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R1-S2 | `packages/vault-core/src/index.test.ts` - `DASH-008 R1-S2 rebuilds the disposable database from source files after deletion` | Deleted `.dashboard/index.sqlite` is recreated and repopulated from Markdown source files while `.dashboard/config.json` remains intact. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2-S1, R2-S2, R2-S3 | `packages/vault-core/src/index.test.ts` - `DASH-008 R2 reconciles external create, edit, delete, move, and rename changes` | Source reconciliation inserts new paths, updates content hashes after edits, removes deleted/old paths, and indexes moved/renamed files at their new paths. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R3-S1 | `packages/vault-core/src/index.test.ts` - `DASH-008 R3-S1 refreshes an affected entry after a Dashboard write`; `apps/server/src/http.test.ts` - `DASH-008 R3-S1 refreshes the index after API writes` | Core targeted refresh and the production write API hook update the catalog after successful Markdown writes. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` and `pnpm --filter @dashboard/server test -- --runInBand` |
| R3-S2 | `packages/vault-core/src/index.test.ts` - `DASH-008 R3-S2 refreshes old and new entries after a Dashboard rename`; `apps/server/src/http.test.ts` - `DASH-008 R3-S2 refreshes the index after API renames` | Core targeted refresh and the production rename API hook remove the old path and catalog the renamed Markdown note. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` and `pnpm --filter @dashboard/server test -- --runInBand` |
| R3-S3 | `apps/server/src/http.test.ts` - `DASH-008 R3-S3 treats watcher events as debounced reconciliation hints` | A running server watcher can observe a root-level external Markdown create and drive debounced reconciliation into the catalog. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R4-S1 | `apps/server/src/http.test.ts` - `DASH-008 R4-S1 keeps successful writes when index refresh fails and reports stale state` | Successful Markdown writes are preserved when derived index refresh fails, and summary reports `index.needsReconciliation: true`. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R4-S2 | `apps/server/src/http.test.ts` - `DASH-008 R4-S2 reconciles the index when switching vault roots` | Root switches initialize/reconcile the next root before activation while normal startup can serve immediately from the existing local index. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R4-S3 | `packages/vault-core/src/index.test.ts` - `DASH-008 R2 reconciles external create, edit, delete, move, and rename changes`; `packages/vault-core/src/index.test.ts` - `DASH-009 keeps unchanged search rows stable during repeated reconciliation`; `apps/server/src/http.test.ts` - `DASH-008 R3-S3 treats watcher events as debounced reconciliation hints`; `apps/server/src/http.test.ts` - `DASH-009 ignores Dashboard app-state watcher events` | Authoritative reconciliation repairs stale, missing, and deleted rows; repeated reconciliation does not rewrite unchanged search rows; watcher events refresh affected Markdown paths without full-vault reconciliation; Dashboard-owned index file changes do not cause self-triggered reconciliation. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` and `pnpm --filter @dashboard/server test -- --runInBand` |
| R1-R4 | `pnpm typecheck` | TypeScript remains valid across vault-core, server, and web packages after index catalog and server lifecycle changes. | Passing |

#### Verification Gaps

- No known implementation-readiness gaps remain. Manual UI confirmation is not applicable because this Story changes internal local index state and local API behavior without adding a browser-visible workflow.

#### Story Notes

- SQLite remains disposable derived state. Markdown notes and Dashboard-owned plaintext config remain the source of truth.
- File moves and renames are represented as old-path removal plus new-path insertion. Stable cross-rename file identity is deferred until a user-visible feature needs it.
- The index includes a file-level catalog plus derived local title/path/body full-text search rows. Backlinks, chunking, embeddings, and relation-aware discovery remain deferred.
- Watcher events are optimization hints and should refresh affected Markdown paths when the OS supplies a filename. Root-switch, explicit API hooks, periodic/source reconciliation, and explicit rebuilds remain the correctness path; startup must not block local API responsiveness on a full-vault reconciliation when an existing disposable index is available.

### Story DASH-010: Open Settings Panel

Status: implemented
Created: 2026-07-02
Modified: 2026-07-15
Last verified: 2026-07-15

As a local Dashboard user, I want a settings panel for app-level local state and controls, so that browsing and editing stay focused while configuration details remain discoverable.

#### Requirements And Scenarios

##### Requirement R1: Settings Entry Point

The system SHALL expose Settings from a named vector gear icon with a visible keyboard focus state in the desktop/intermediate left sidebar and the mobile `Files` drawer tab, including when desktop file-browser content is collapsed.

###### Scenario R1-S1: Gear Opens Settings

- WHEN Dashboard has loaded the left sidebar
- THEN the sidebar brand area shows a gear icon button for Settings instead of a read-only/read-write text badge
- AND the same entry point appears in the mobile `Files` drawer tab
- AND activating the gear opens the Settings modal.

###### Scenario R1-S2: Settings Modal Closes Recoverably

- WHEN the Settings modal is open
- THEN the user can dismiss it without changing the selected note, active directory, or Markdown draft
- AND the mobile drawer closes before the modal opens
- AND focus returns to the Settings gear or the mobile drawer trigger that launched the flow.

##### Requirement R2: Read-Only App State Visibility

The system SHALL display current Dashboard app-state paths in Settings without allowing direct edits.

###### Scenario R2-S1: Index Database Path Is Visible

- WHEN the user opens Settings
- THEN Settings shows the current `.dashboard/index.sqlite` path from the active root
- AND the path is displayed as read-only information using the technical typography role.

###### Scenario R2-S2: Settings Reflect Root Switches

- WHEN the user changes the active directory successfully
- THEN Settings and the app summary reflect the new active root's `.dashboard/index.sqlite` path
- AND stale paths from the previous root are not displayed as current.

##### Requirement R3: Active Directory Management In Settings

The system SHALL move active-directory display and changing into Settings.

###### Scenario R3-S1: Active Directory Is Shown In Settings

- WHEN the user opens Settings
- THEN Settings shows the currently active local directory
- AND it shows the current read-only/read-write mode and note count.

###### Scenario R3-S2: Choose Directory Starts From Settings

- WHEN the user chooses to change the active directory from Settings
- THEN Dashboard opens the existing local directory browser flow from the Settings context
- AND the persistent left sidebar no longer shows a separate Active Directory panel.

###### Scenario R3-S3: Confirmed Directory Switch Preserves Existing Safety

- WHEN the user confirms a readable local directory from the Settings directory flow
- THEN Dashboard validates the directory before activating it
- AND reloads notes, selected editor state, summary, and index state from the confirmed directory
- AND read-only/read-write mode remains unchanged.

##### Requirement R4: Draft Safety And Local Privacy

The system SHALL keep Settings local and preserve existing unsaved-draft protections.

###### Scenario R4-S1: Unsaved Draft Guard Applies To Directory Change

- WHEN the current note has unsaved edits
- AND the user tries to change the active directory from Settings
- THEN Dashboard uses the existing discard-confirmation flow
- AND does not switch directories unless the user confirms.

###### Scenario R4-S2: Settings Does Not Expose Private Content

- WHEN Settings displays app-state information
- THEN it shows local paths and summary metadata only
- AND it does not display note bodies, search snippets, or raw `.dashboard/config.json` contents.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Primary | Owns the desktop/sidebar and mobile `Files` Settings gear, modal and drawer coordination, focus handling, summary field display, and Settings-to-directory-browser launch path. |
| `apps/web/src/styles.css` | Supporting | Styles the Settings icon button, modal, read-only path rows, responsive drawer placement, and focus states. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Exercise ready, no-selection/plugin-disabled, read-only, and API-unavailable Settings states through deterministic public API fixtures. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers Settings open/close, local app-state display, root-switch path refresh, old sidebar control removal, and draft guard continuity. |
| `apps/server/src/http.ts` | Supporting | Provides `GET /api/vault/summary` and `PUT /api/vault/root`, including app-state paths consumed by Settings. |
| `packages/vault-core/src/index.ts` | Supporting | Resolves root-scoped `.dashboard/` app-state paths returned through the summary API. |
| `README.md` | Supporting | Documents Settings as the active-directory and app-state information surface. |
| `CHANGELOG.md` | Supporting | Records the user-visible Settings relocation under `Unreleased` / `Changed`. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1, R1-S2, R2-S1, R3-S1, R3-S2, R4-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `opens settings with local app state and closes back to the gear` | The gear opens Settings, the old sidebar mode badge and Active Directory panel are absent, Settings shows active directory, mode, note count, and the index DB path, and closing returns focus to the gear. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R2-S2, R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `changes active directory from settings and refreshes settings paths` | A successful root switch from Settings reloads the tree and displays the new root's `.dashboard/index.sqlite` path. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `opens and closes the directory chooser safely` | Choose Directory starts from Settings, opens the existing directory browser, canceling keeps the active root unchanged, and focus returns to the Settings gear. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R4-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when refreshing or changing directory` | Directory changes initiated from Settings use the existing unsaved-draft discard guard. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R1-R4 | `pnpm --filter @dashboard/web typecheck` | The web Settings UI and summary typing compile. | Passing |
| R1, R2-S1, R3 | `apps/web/src/App.stories.tsx` - `Ready`, `NoSelection`, `ReadOnly`, and `ServiceUnavailable` | Settings retains its accessible entry/close flow, technical path hierarchy, plugin disabled state, and disabled Choose Directory action when the summary service is unavailable. | Passing via `pnpm test:storybook` |

#### Verification Gaps

- Taylor manual UI acceptance is pending for the reconciled modal hierarchy, technical values, focus, and disabled/read-only controls.

#### Story Notes

- Settings currently shows read-only app-state information, the existing active-directory change flow, and the `core.pi-chat` enablement control owned by `DASH-E004/DASH-011`. Additional plugin configuration, editable `.dashboard` config fields, index rebuild/reset controls, and command-palette settings remain deferred.
- The directory browser is still the authoritative filesystem chooser and validation path; Settings is the entry point, not a new filesystem API.
- Settings intentionally shows local paths and summary metadata only. It does not show note bodies, search snippets, or raw `.dashboard/config.json` contents.
- `DASH-012` keeps the Settings gear available in the collapsed left-sidebar rail so app settings remain reachable when navigation is hidden.

### Story DASH-012: Adjustable Workbench Sidebars

Status: implemented
Created: 2026-07-07
Modified: 2026-07-15
Last verified: 2026-07-15

As a Markdown knowledge-base maintainer, I want to resize and collapse the navigation and context sidebars, so that I can balance browsing, editing, and note context space for the task I am doing.

#### Requirements And Scenarios

##### Requirement R1: Sidebar Resize

The system SHALL default both desktop sidebars to 320px and let the user resize either sidebar from 260px through 480px while preserving a usable editor area.

###### Scenario R1-S1: Resize Left Sidebar

- WHEN the user drags or keyboard-adjusts the left sidebar resize handle on a desktop-width viewport
- THEN the file browser width changes within the allowed minimum and maximum
- AND the editor area adjusts without horizontal overflow.

###### Scenario R1-S2: Resize Right Sidebar

- WHEN the user drags or keyboard-adjusts the right sidebar resize handle on a desktop-width viewport
- THEN the Properties/plugin sidebar width changes within the allowed minimum and maximum
- AND the editor area adjusts without covering the right sidebar.

###### Scenario R1-S3: Resize Clamps To Safe Bounds

- WHEN a resize would make a sidebar too narrow, too wide, or leave the editor below its minimum usable width
- THEN Dashboard clamps the layout to safe bounds
- AND no text, controls, or editor surface overlap incoherently.

##### Requirement R2: Collapse And Expand

The system SHALL let the user collapse and expand the left and right sidebars independently.

###### Scenario R2-S1: Collapse Left Sidebar

- WHEN the user collapses the left sidebar
- THEN the file browser/search content is hidden
- AND the editor expands into the freed space
- AND accessible controls remain available to expand the sidebar and open Settings
- AND the panel-specific toggle remains anchored rather than jumping between header and rail positions.

###### Scenario R2-S2: Collapse Right Sidebar

- WHEN the user collapses the right sidebar
- THEN Properties and enabled plugin panels are hidden
- AND the editor expands into the freed space
- AND an accessible control remains available to expand the sidebar again
- AND the panel-specific toggle remains anchored rather than jumping between header and rail positions.

###### Scenario R2-S3: Expand Restores Useful Width

- WHEN the user expands a collapsed sidebar
- THEN Dashboard restores that sidebar to its last saved width when available
- AND falls back to 320px when no valid saved width exists.

##### Requirement R3: Layout Persistence And Recovery

The system SHALL persist valid sidebar layout preferences as Dashboard-owned app state and recover from missing or invalid values.

###### Scenario R3-S1: Saved Layout Reloads

- WHEN the user resizes or collapses a sidebar and reloads Dashboard against the same active root
- THEN Dashboard restores the saved sidebar widths and collapsed states from Dashboard-owned app state.

###### Scenario R3-S2: Root Switch Uses That Root's App State

- WHEN the user switches the active root
- THEN Dashboard loads the sidebar layout state associated with the new root's `.dashboard` app state
- AND does not leak the previous root's layout config into the new root.

###### Scenario R3-S3: Invalid Layout Config Recovers

- WHEN `.dashboard/config.json` is missing layout values or contains invalid sidebar widths or collapsed-state values
- THEN Dashboard falls back to safe default layout values
- AND continues to load notes normally.

##### Requirement R4: Accessibility And Responsive Safety

The system SHALL keep the workbench and sidebar layout controls accessible, visually consistent with the Zinc, Geist, Lucide, shared Deep Steel Blue action/focus/information, 4px spacing, and compact-control foundation, motion-respectful, and safe on responsive viewports.

###### Scenario R4-S1: Controls Are Keyboard Accessible

- WHEN a keyboard user reaches sidebar layout controls
- THEN collapse/expand controls can be activated from the keyboard
- AND resize controls expose keyboard-supported width adjustments
- AND keyboard focus is independently visible with a 2px Steel Blue ring and 2px offset rather than relying on selected or active color.

###### Scenario R4-S2: Sidebar State Is Discernible

- WHEN a sidebar is expanded, collapsed, or resizeable
- THEN assistive technology can identify the control purpose and expanded/collapsed state
- AND familiar actions use named vector icons whose owning controls retain accessible names
- AND focus is not trapped inside hidden sidebar content.

###### Scenario R4-S3: Responsive Workbench Keeps Editing Primary

- WHEN the viewport crosses the established responsive shell breakpoints
- THEN viewports above 1120px retain three docked panes
- AND viewports from 761px through 1120px keep the editor primary while Files and Context remain reachable from compact opposite-edge triggers as collapsed-by-default overlays
- AND viewports at or below 760px keep the editor as the persistent primary surface while supporting content is absent until its modal drawer is opened
- AND saved desktop sidebar widths do not create horizontal overflow
- AND crossing a responsive breakpoint closes any open overlay without changing or persisting desktop sidebar layout.

###### Scenario R4-S4: Compact Workbench Controls

- WHEN Dashboard renders sidebar controls, tree affordances, and the selected-note title
- THEN common actions use vector icons rather than text glyph symbols
- AND interface text uses bundled Geist Sans while paths, code, status values, and other technical metadata use bundled Geist Mono
- AND persistent, raised, selected, focus, and status surfaces use the shared semantic token hierarchy and compact 28px, 32px, and 36px control geometry
- AND action, neutral information, and focus use Deep Steel Blue `#3F6F99`, filled blue controls use semantic white text and icons, and semantic success, warning, and danger roles retain their distinct colors
- AND the selected-note title uses workbench-scale typography instead of hero-scale typography
- AND touch targets remain large enough for mobile use
- AND direct-control motion remains near 150ms, panel motion remains at or below 200ms, and reduced-motion preferences remove nonessential motion.

###### Scenario R4-S5: Mobile Drawer Exposes Files And Context

- WHEN the viewport is at or below 760px and the user opens supporting content
- THEN a named modal drawer slides from the left over a dismissible scrim without shifting or resizing the editor
- AND the drawer defaults to `Files` on the first open of a page session and restores the last active `Files` or `Context` tab on later opens
- AND `Files` contains Dashboard/Settings, search, refresh, and the current tree or search results while `Context` contains Properties and enabled Pi chat
- AND only the active tab panel is mounted in the accessibility and focus trees
- AND Left Arrow, Right Arrow, Home, and End move and activate tab focus
- AND explicit Close, Escape, or scrim activation dismisses the drawer, focus returns to its trigger, and the editor/background remain inert while it is open
- AND selecting a file or search result closes the drawer while preserved search, tree, selected-note, property, and chat state remain available when reopened
- AND closing the drawer does not abort an active Pi response
- AND the drawer spans the full mobile viewport width, its controls meet 44px touch targets, its motion completes within 200ms, and reduced-motion preference makes dismissal and opening immediate.

###### Scenario R4-S6: Intermediate Overlays Keep Both Sidebars Reachable

- WHEN the viewport is from 761px through 1120px
- THEN compact left Files and right Context triggers remain visible while the editor occupies the persistent layout
- AND Files slides from the left and Context slides from the right at their saved or default desktop widths bounded by the viewport
- AND both overlays begin closed and only one can be open at a time
- AND explicit Close, Escape, or scrim activation dismisses the overlay, focus returns to its owning trigger, and the editor/background remain inert while it is open
- AND selecting a file/search result or opening Settings closes the Files overlay without clearing feature state
- AND closing Context does not abort an active Pi response
- AND reload or crossing either responsive breakpoint closes the overlay without issuing a layout persistence request or changing saved desktop collapsed/width preferences.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Defines default sidebar layout, width limits, layout normalization, and root-scoped `.dashboard/config.json` read/write helpers. |
| `apps/server/src/http.ts` | Primary | Exposes `GET /api/layout/sidebars` and `PUT /api/layout/sidebars` so the browser persists layout through the local API instead of direct filesystem access. |
| `apps/web/src/App.tsx` | Primary | Owns sidebar layout state, config loading after root changes, pointer and keyboard resize handlers, persistent desktop collapse/expand controls, panel-specific Lucide icon states, and the ephemeral intermediate overlay plus mobile drawer/tab/focus lifecycle. |
| `apps/web/src/main.tsx` | Supporting | Loads bundled Geist Sans and Geist Mono assets before the app-owned visual system. |
| `apps/web/src/styles.css` | Primary | Applies CSS grid variables, collapsed rails, resize handles, focus affordances, compact title scale, minimal semantic boundaries, intermediate opposite-edge overlays, mobile drawer/scrim/tabs, touch targets, reduced-motion handling, and responsive overflow safety. |
| `apps/web/package.json` and `pnpm-lock.yaml` | Supporting | Pin the browser-only Fontsource variable-font and Lucide React dependencies used by the visual foundation. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers layout normalization and `.dashboard/config.json` persistence. |
| `apps/server/src/http.test.ts` | Verification support | Covers local API persistence, root scoping, and invalid config recovery. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers visible resize, collapse/expand, reload persistence, Settings access while collapsed, mobile drawer/tab/focus/selection/breakpoint behavior, compact mobile controls, selected-note title scale, and no horizontal overflow. |
| `README.md` | Supporting | Documents root-scoped sidebar layout state under `.dashboard/config.json`. |
| `CHANGELOG.md` | Supporting | Records the original workbench layout behavior under `Unreleased / Added` and this visual reconciliation under `Unreleased / Changed`. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R3-S3 | `packages/vault-core/src/index.test.ts` - `DASH-012 R3-S3 normalizes missing or invalid sidebar layout values` | Missing and malformed layout config falls back to safe defaults or clamps invalid widths. | Passing |
| R3-S1 | `packages/vault-core/src/index.test.ts` - `DASH-012 R3-S1 persists sanitized sidebar layout in Dashboard config` | Valid sidebar widths and collapsed states persist under `.dashboard/config.json`. | Passing |
| R3-S1 | `apps/server/src/http.test.ts` - `DASH-012 R3-S1 saves and reloads sidebar layout config for the active root when writable` | The local API writes layout config in write mode and later reads the same active-root layout values. | Passing |
| R3-S1 | `apps/server/src/http.test.ts` - `DASH-012 R3-S1 rejects sidebar layout updates in read-only mode`; `DASH-012 R3-S1 reads sidebar layout defaults without creating config in read-only mode` | Read-only mode rejects layout config writes with 403, while read-only layout reads return defaults without creating `.dashboard/config.json`. | Passing |
| R3-S2 | `apps/server/src/http.test.ts` - `DASH-012 R3-S2 keeps sidebar layout config scoped to the active root` | Switching roots loads the new root's layout defaults instead of leaking the prior root's saved layout. | Passing |
| R3-S2 | `apps/server/src/http.test.ts` - `switches the active vault root after validating the path` | Read-only root switching validates and reads the new root without creating `.dashboard`, reconciling the SQLite index, or starting watcher writes. | Passing |
| R3-S3 | `apps/server/src/http.test.ts` - `DASH-012 R3-S3 returns sanitized sidebar layout values for invalid config` | The API returns safe values from invalid config while the app state remains loadable. | Passing |
| R1, R2, R4 | `tests/e2e/dashboard-fixture.spec.ts` - `resizes, collapses, expands, and reloads both workbench sidebars` | Pointer-drag resizing changes both sidebars without transition lag, keyboard resizing reaches safe bounds, both sidebars collapse and expand independently, persistent panel-specific toggles retain their viewport coordinates and icon state, the Settings gear stays reachable while the left sidebar is collapsed, saved collapsed states reload, expanded sidebars restore saved widths, and the page has no horizontal overflow while collapsed. | Passing |
| R4-S1, R4-S2 | `apps/web/src/App.stories.tsx` - `Ready`; Storybook accessibility checks | Named sidebar controls retain accessible purpose and expanded-state semantics in the production workbench. | Passing via `pnpm test:storybook` |
| R4-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `preserves desktop panes while intermediate and mobile use responsive overlays` | Desktop renders all three docked panes, 900px keeps the editor primary with both supporting overlays initially closed and reachable, and 390px keeps the editor primary while the modal drawer, scrim, dismissal controls, reduced-motion behavior, and overflow bounds remain coherent. | Passing via `pnpm test:e2e` |
| R4-S6 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps intermediate Files and Context reachable as opposite-edge overlays` | At 900px, Files and Context open from their owning edges one at a time, trap focus while the editor is inert, close through explicit, Escape, and scrim dismissal with focus return, reset at the mobile breakpoint, and issue no sidebar-layout persistence request. | Passing via `pnpm test:e2e` |
| R4-S3, R4-S4, R4-S5 | `tests/e2e/dashboard-fixture.spec.ts` - `traps focus in the mobile drawer, supports keyboard tabs, and restores its session tab`; `closes the mobile drawer only after accepted note selection and before Settings`; `keeps a Pi response running while the mobile drawer is closed`; `keeps sidebar controls and note title usable on narrow viewports` | The mobile drawer traps and restores focus, supports keyboard tab navigation, resets to Files after reload, closes at the wider breakpoint without persisting layout, protects dirty drafts, layers Settings correctly, closes accepted selection back to the note title, and preserves Pi streaming while hidden. Mobile geometry and controls remain touch-safe and overflow-free. | Passing via `pnpm test:e2e` |
| R4-S5 | `apps/web/src/App.stories.tsx` - `MobileFilesDrawer`, `MobileContextDrawer`, `MobileDrawerClosed`, `MobileContextNoSelection`, `MobileContextInvalidYaml`, `MobilePiUnavailable`, and `MobilePiStreaming` | Production components expose the closed, Files, Context, metadata, invalid-YAML, unavailable, and streaming mobile states through deterministic fixtures. | Passing via `pnpm test:storybook` |
| R4-S4 | Source and production-build inspection of `apps/web/src/main.tsx`, `apps/web/src/App.tsx`, and `apps/web/src/styles.css` | Fontsource assets are bundled locally, named Lucide imports replace familiar custom action SVGs, raw colors stay in the semantic token layer, compact control geometry is shared, and reduced-motion rules remove nonessential transitions. | Passing via focused source inspection and `pnpm build` |
| R1-R4 | `pnpm --filter @dashboard/vault-core test -- --runInBand`; `pnpm --filter @dashboard/server test -- --runInBand`; `pnpm typecheck` | Focused unit/API tests and all package TypeScript checks pass for the config, route, and UI contracts. | Passing |

#### Verification Gaps

- Taylor manual UI confirmation is pending for the reconciled desktop foundation, the intermediate overlays' triggers, direction, width, focus, and practical feel at 900px, and the mobile drawer's tabs, layering, motion, and practical feel at 390px.

#### Story Notes

- Sidebar layout state is optional Dashboard app config. The SQLite index remains disposable and is not involved in this Story.
- Responsive shell authority remains separate from persisted desktop layout: from 761px through 1120px both supporting surfaces are collapsed-by-default ephemeral overlays, while at or below 760px both are available through the combined drawer even when saved desktop layout says they are expanded.
- Collapsing a desktop sidebar or closing a responsive overlay hides content without disabling underlying feature state. File browsing, Properties, Settings, and Pi chat remain available again when their desktop sidebar, intermediate overlay, or mobile tab is opened.

## Cross-Story Concerns

- **Source fidelity:** raw Markdown, YAML frontmatter, wiki links, embeds, Dataview/query blocks, and task syntax must remain inspectable and preserved when editing or saving.
- **Vault safety:** reads and writes must stay scoped to the active local directory; real-vault writes remain opt-in.
- **Write clarity:** read-only/read-write mode must remain discoverable in Settings, and saving must be a visible user action rather than an implicit side effect.
- **Draft safety:** file selection, refresh, directory changes, mode switches, and save failures must not silently discard unsaved edits.
- **Shared foundation:** metadata, discovery, and LLM-assisted capabilities may reuse the editor, local API, root configuration, and disposable index, but their user-path truth belongs to `DASH-E002`, `DASH-E003`, and `DASH-E004`.
- **Accessibility:** directory navigation, mode switching, editing, save actions, status messages, and recovery paths should remain keyboard-accessible and screen-reader understandable.
- **Public-safe docs:** product context remains generic in this public repository; private planning paths and content are resolved through workspace topology.

## Open Decisions

- None recorded for the accepted editing foundation. Capability-specific decisions remain with `DASH-E002`, `DASH-E003`, and `DASH-E004`.

## Completion Criteria

This Epic is healthy when:

- Its embedded Stories accurately cover the source-preserving editing foundation.
- Deferred Scope and peer-Epic ownership remain explicit.
- Cross-story concerns have no unresolved blockers.
- The Epic Description and Outcome accurately reflect the accepted editing Stories.
- The core editing loop remains local-first, source-preserving, and explicit about write behavior.
- Current Story references and historical migration notes do not imply that metadata, discovery, or LLM-assisted behavior remains owned here.

## Notes

### Migration Notes

- This file replaces the migration-era flat Epic file at `docs/epics/DASH-E001-basic-markdown-file-editing.md`.
- The embedded Stories replace legacy standalone Story files under `docs/stories/`.
- `DASH-001` is revised back to `implemented` because its visible entry path moved from the persistent sidebar Active Directory panel into Settings.
- `DASH-004` and `DASH-005` return to `in progress` under the active editor-convergence replan; their prior automated evidence remains baseline-only until the expanded contracts are implemented and verified.
- `DASH-006` and `DASH-007` remain `implemented` until Taylor acceptance and normal SDD review/closeout decide whether to mark them verified.
- On 2026-07-14, capability ownership moved without changing runtime behavior, Story text, status, Requirements, Scenarios, or evidence:

| Historical Full Reference | Current Full Reference | Legacy Story ID |
|---|---|---|
| `DASH-E001/DASH-003` | `DASH-E002/DASH-003` | `DASH-003` |
| `DASH-E001/DASH-009` | `DASH-E003/DASH-009` | `DASH-009` |
| `DASH-E001/DASH-011` | `DASH-E004/DASH-011` | `DASH-011` |

- Closed Change records, ADRs, test names, and commit history may retain the historical full references; this table is the current ownership bridge.
