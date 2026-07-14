---
id: DASH-E001
status: active
created: 2026-06-12
modified: 2026-07-07
last_verified:
stories:
  - DASH-001
  - DASH-002
  - DASH-003
  - DASH-004
  - DASH-005
  - DASH-006
  - DASH-007
  - DASH-008
  - DASH-009
  - DASH-010
  - DASH-011
  - DASH-012
---

# DASH-E001 Core Markdown Editing Experience

## Product Context
- PRD: [[spaces/ideas/dashboard/prd|Dashboard Product Brief / PRD]]

The PRD frames Dashboard as a filesystem-first editor for structured Markdown knowledge bases. This Epic covers the core editing foundation for that direction: choosing a Markdown directory, browsing notes, opening a file, understanding its metadata, editing source-preserving Markdown, and saving changes explicitly.

Naming note: historical Story IDs, test names, implementation identifiers, environment variables, and the `.dashboard/` runtime namespace remain unchanged for compatibility and traceability.

Description:

A user starts by choosing a local Markdown directory, browses its Markdown files, opens a note, understands its frontmatter metadata, switches between readable live-preview and raw Markdown source, edits the note safely, and explicitly saves local changes without losing Markdown source fidelity.

## Outcome
Users can complete the basic Markdown editing loop in Dashboard while preserving the local directory as the source of truth and keeping writes explicit, scoped, and safe.

## Current Scope
This Epic covers the core local Markdown editing journey: selecting an active directory from Settings, navigating Markdown files as a tree, inspecting YAML properties, adjusting the left navigation and right context sidebars, switching between rendered and raw Markdown views, editing note content, protecting unsaved drafts, and saving through the local API when write mode is explicitly enabled.

It intentionally focuses on the editor foundation before broader structured-knowledge features such as note types, relations, backlinks, dashboards, task workflows, or broad plugin ecosystems. A narrow optional Core Plugin surface is accepted only where it directly supports the note-adjacent editing workbench.

## Deferred Scope
- File creation, move, delete, folder rename, bulk rename, and broader file-management workflows beyond selected-note filename rename.
- Filtering, saved queries, backlinks, outgoing links, unresolved links, and relation-aware discovery beyond basic indexed title/path/body search.
- First-class note types, typed metadata editing, and relation editing beyond YAML property display.
- Backlink graphs, chunking, embeddings, and relation-aware indexes beyond local indexed title/path/body search.
- Task-specific workflows such as task parsing, completion toggles, boards, or calendars.
- Dynamic plugin runtime, Community Plugins, public plugin SDK, third-party plugin installation, and plugin permission management beyond statically shipped Core Plugins.
- Richer relation visualizations, dashboards, timelines, and workflow-specific views.
- Hosted sync, team collaboration, mobile-first UX, AI-assisted note editing, autonomous writes, shell access, raw filesystem access, and full coding-agent mode.

## Candidate Stories
Candidate Stories are planning signals only. They are not accepted Epic/Story truth until promoted into `## Stories`, and they do not receive `S#` labels until promotion.

| Candidate | Status | Story Shape | Acceptance Signals |
|---|---|---|---|
|  |  |  |  |

## Story Index
| Story | Status | Capability | Last Verified | Notes |
|---|---|---|---|---|
| DASH-001 | implemented | Choose Markdown Directory in UI | 2026-07-02 | Revised so active-directory visibility and directory changing live in Settings. |
| DASH-002 | verified | Browse Markdown Files as Directory Tree | 2026-06-12 |  |
| DASH-003 | verified | Show Note YAML Properties | 2026-06-12 |  |
| DASH-004 | implemented | Toggle Rendered and Raw Markdown |  |  |
| DASH-005 | implemented | Edit and Save Markdown Notes |  |  |
| DASH-006 | implemented | Rename Note From Title |  |  |
| DASH-007 | implemented | Store Dashboard App State Under Root |  |  |
| DASH-008 | implemented | Keep Dashboard Index Current | 2026-06-30 |  |
| DASH-009 | implemented | Search Indexed Markdown Files | 2026-07-01 |  |
| DASH-010 | implemented | Open Settings Panel | 2026-07-02 |  |
| DASH-011 | implemented | Core Plugin Pi Chat Agent | 2026-07-05 | Read-only optional agent chat; write-capable AI editing remains deferred. |
| DASH-012 | implemented | Adjustable Workbench Sidebars | 2026-07-07 | Left/right sidebar resize, collapse/expand, and root-scoped layout persistence. |

## Stories
### Story DASH-001: Choose Markdown Directory in UI

Status: implemented
Created: 2026-06-11
Modified: 2026-07-02
Last verified: 2026-07-02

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

The system SHALL let the user open an in-app directory browser, inspect local directories, and navigate without activating a new root until confirmation.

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

#### Verification Gaps

- Taylor manual UI acceptance is pending for the revised Settings entry path.
- Removed-directory recovery remains covered by earlier recorded manual browser evidence; add deterministic E2E if this recovery path changes again.

#### Story Notes

- Dashboard is local-first; this Story should not introduce hosted account state, telemetry, or cloud sync.
- Current implementation opens the directory browser from Settings. A native OS directory picker is out of scope for this Story.
- Historical `verified` status and `last_verified: 2026-06-12` recorded Taylor acceptance of the earlier modal directory chooser behavior before the entry point moved into Settings.

### Story DASH-002: Browse Markdown Files as Directory Tree

Status: verified
Created: 2026-06-11
Modified:
Last verified: 2026-06-12

As a user, I want the left sidebar file browser to show Markdown files in a directory tree, so that I can understand which directory each file belongs to and expand or collapse directories as I navigate.

#### Requirements And Scenarios

##### Requirement R1: Directory-First Markdown Tree

The system SHALL present Markdown notes as a directory tree rooted at the active local directory.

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
- AND assistive technology can identify the current file.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Primary | Renders the expandable/collapsible Markdown directory tree, selected-file visibility, selection-triggered ancestor expansion, manual collapse behavior, and active-directory reset behavior. |
| `apps/web/src/styles.css` | Supporting | Styles tree indentation, selected/focused file rows, directory toggle states, and compact sidebar layout. |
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
| R1-S2 | Manual API smoke `PUT /api/vault/root` to `/Users/taylor/src/my-life/my-vault`, then `GET /api/notes` by count only | Full-vault scans skip high-churn generated/dependency directories and return note metadata without dumping the response body. | Passing |

#### Verification Gaps

- No known verification gaps for accepted DASH-002 behavior. Current automated E2E covers nested tree browsing, selected-file loading, selected-state visibility, and unsaved-edit guards; recorded browser smoke covers root-switch reset behavior and manual collapse of selected-file ancestors.

#### Story Notes

- Keep the file browser scoped to Markdown notes for this Story. Browsing arbitrary local non-Markdown files remains owned by the directory chooser Story and future file-management Stories.
- User-driven left-sidebar collapse from `DASH-012` is an intentional workbench state. This Story requires the tree to be available when the file browser is expanded, and collapse/expand must not reset tree selection or useful expansion state.
- The web app imports `@dashboard/vault-core/markdown-note-tree` instead of the package root so browser builds do not pull Node filesystem modules into the client bundle.
- No in-repo web component test harness exists yet; browser-level Playwright smoke checks covered the required UI interaction behavior for this Story.
- `verified` status and `last_verified: 2026-06-12` record Taylor acceptance of the current directory tree file browser behavior. A separate acceptance walkthrough report was not found during the 2026-06-17 Story verification fix pass.

### Story DASH-003: Show Note YAML Properties

Status: verified
Created: 2026-06-12
Modified:
Last verified: 2026-06-12

As a user, when I navigate to a note, I want to see all of its YAML properties in the Dashboard editor properties section, so that I can understand the note's Obsidian metadata without reading the raw frontmatter block first.

#### Requirements And Scenarios

##### Requirement R1: Ordered YAML Property Display

The system SHALL list every top-level YAML property from the selected note's leading frontmatter block in source order.

###### Scenario R1-S1: Frontmatter Note Shows Properties

- WHEN the selected Markdown note has YAML frontmatter
- THEN the Properties section lists every top-level YAML property from the block
- AND property names appear exactly as they appear in source.

###### Scenario R1-S2: Common YAML Values Are Readable

- WHEN YAML properties include strings, numbers, booleans, dates, nulls, arrays, or nested objects
- THEN Dashboard renders those values in a readable form
- AND keeps the property order aligned with the source frontmatter.

##### Requirement R2: Empty And Invalid Frontmatter States

The system SHALL show a clear empty state for notes without frontmatter and a clear parsing error for invalid frontmatter without blocking note opening.

###### Scenario R2-S1: No Frontmatter Shows Empty State

- WHEN the selected note has no YAML frontmatter
- THEN the Properties section shows a clear empty state
- AND no stale properties from the previous note remain visible.

###### Scenario R2-S2: Invalid Frontmatter Keeps Note Open

- WHEN the selected note has invalid or unsupported YAML frontmatter
- THEN the editor still shows the raw Markdown
- AND the Properties section shows a visible parsing error.

###### Scenario R2-S3: Missing Closing Delimiter Does Not Parse Body Delimiters

- WHEN leading frontmatter starts but has no closing delimiter
- THEN Dashboard reports a parse error
- AND it does not treat later Markdown body delimiters as frontmatter.

##### Requirement R3: Note Metadata Only

The system SHALL keep the Properties section focused on note YAML properties, not Dashboard application state.

###### Scenario R3-S1: App Metadata Is Omitted

- WHEN a note is selected
- THEN save status, read/write mode, relative path, and filesystem updated time are not shown as note YAML properties.

###### Scenario R3-S2: YAML Display Is Local-Only

- WHEN Dashboard reads and displays note metadata
- THEN the metadata remains local
- AND is not sent to an external service.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Parses leading Markdown YAML frontmatter into ordered property entries and returns non-blocking parse errors from `readMarkdownNote`. Recheck when note reading, frontmatter parsing, YAML value normalization, or parse-error behavior changes. |
| `packages/vault-core/package.json` | Supporting | Declares the `yaml` parser dependency used by frontmatter parsing. Recheck when parser dependency choices or package boundaries change. |
| `apps/server/src/http.ts` | Supporting | `GET /api/notes/read` returns the extended `MarkdownNote` response from vault-core. Recheck when the note-read API response shape changes. |
| `apps/web/src/App.tsx` | Primary | Renders selected note YAML properties, empty state, parse-error state, and value formatting in the Properties panel. Recheck when selected note state or the Properties panel changes. |
| `apps/web/src/styles.css` | Supporting | Styles note YAML properties, wrapped values, empty states, and parse-error states. Recheck when the right sidebar or Properties panel layout changes. |
| `test/fixtures/vault/Broken-YAML.md` | Fixture support | Provides invalid frontmatter for local browser/manual verification. Recheck when fixture-backed Properties panel scenarios change. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1 | `packages/vault-core/src/index.test.ts` - `returns ordered YAML properties when reading a Markdown note` | Note reads return raw content plus ordered YAML properties with exact key spelling and common value types including string, quoted string, boolean, number, null, arrays, nested objects, and inline objects. | Passing |
| R2-S1 | `packages/vault-core/src/index.test.ts` - `returns an empty YAML property list for notes without frontmatter or with empty frontmatter` | Notes without frontmatter and notes with empty frontmatter return explicit empty YAML property state without parse errors. | Passing |
| R2-S2 | `packages/vault-core/src/index.test.ts` - `reports invalid YAML frontmatter without throwing` | Invalid YAML frontmatter returns a parse error and does not block Markdown content reads. | Passing |
| R2-S3 | `packages/vault-core/src/index.test.ts` - `reports missing frontmatter closing delimiters without parsing body delimiters` | Missing closing delimiters produce a parse error, and later Markdown body `---` blocks are not treated as frontmatter. | Passing |
| R1, R2 | `apps/server/src/http.test.ts` - `returns YAML properties and parse errors when reading notes` | `GET /api/notes/read` returns parsed YAML property data and parse-error metadata in the note response. | Passing |
| R1-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `loads the fixture vault without touching the real vault` | Selecting `Dashboard.md` from the safe fixture vault shows `Note YAML` rows including `created` and `dashboard`, without using the real vault. | Passing |
| R1, R3 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps mode switching keyboard accessible and selected note stable` | Switching editor modes keeps the selected note stable and keeps the `Note YAML` property panel visible for the selected note. | Passing |
| R1, R2 | Manual API smoke `GET /api/notes/read?path=Dashboard.md`, `Today.md`, and `Broken-YAML.md` against fixture dev server | Fixture-backed local API returns YAML rows, explicit empty properties, and parse-error metadata for the three UI states without touching the real vault. | Passing |
| R1, R2, R3 | Browser smoke `/` with `test/fixtures/vault` notes `Dashboard.md`, `Today.md`, and `Broken-YAML.md` | The Properties panel shows ordered YAML rows for a frontmatter note, replaces them with the empty state for a no-frontmatter note, shows a parse error for invalid YAML, keeps raw Markdown visible, and omits Dashboard app metadata from the panel. | Passing |

#### Verification Gaps

- No known verification gaps for accepted DASH-003 behavior. Current automated unit/API/E2E evidence covers parsing, API transport, fixture-backed visible YAML rows, and selected-note stability; recorded manual API/browser smoke covers no-frontmatter and invalid-frontmatter UI states.

#### Story Notes

- This Story should preserve raw Markdown content exactly; displaying YAML properties must not rewrite frontmatter.
- Implementation note: selected note YAML properties are returned by the local note-read API and rendered in the right sidebar without the previous App Metadata group.
- User-driven right-sidebar collapse from `DASH-012` is an intentional workbench state. This Story requires Properties to remain the right-sidebar content when expanded, while responsive or user-driven collapse may temporarily hide the panel.
- `verified` status and `last_verified: 2026-06-12` record Taylor acceptance of the current YAML properties behavior. A separate acceptance walkthrough report was not found during the 2026-06-18 Story verification fix pass.

### Story DASH-004: Toggle Rendered and Raw Markdown

Status: implemented
Created: 2026-06-12
Modified:
Last verified:

As a user, when I view a note, I want to toggle between a rendered view and a raw Markdown view, so that I can either read the note comfortably or inspect and edit the exact Markdown source.

#### Requirements And Scenarios

##### Requirement R1: Mode Toggle Availability

The system SHALL provide clear raw Markdown and rendered Markdown mode controls when a Markdown note is selected.

###### Scenario R1-S1: Raw Mode Is Available By Default

- WHEN a Markdown note is selected
- THEN the editor area shows Raw and Rendered mode controls
- AND Raw mode is active by default.

###### Scenario R1-S2: Empty State Exists In Both Modes

- WHEN no Markdown note is selected
- THEN Raw mode shows a clear no-note-selected state
- AND Rendered mode shows a clear no-note-selected state.

##### Requirement R2: Source-Preserving Raw Mode

The system SHALL show exact loaded Markdown source in raw mode, including YAML frontmatter, wiki links, embeds, Dataview blocks, and task syntax.

###### Scenario R2-S1: Obsidian Syntax Remains Inspectable

- WHEN a selected note contains YAML frontmatter, wiki-link syntax, embed syntax, task syntax, or Dataview fenced code
- THEN raw mode keeps that source text inspectable
- AND rendered mode does not remove access to raw source.

##### Requirement R3: Draft-Aware Rendered Mode

The system SHALL present a readable Markdown view that reflects the current draft content without writing to disk.

###### Scenario R3-S1: Rendered Mode Shows Readable Markdown

- WHEN the user switches to rendered mode
- THEN Markdown headings and task checkbox syntax are presented readably
- AND source-like Obsidian syntax remains visible when semantic rendering is out of scope.

###### Scenario R3-S2: Unsaved Draft Renders Without Writing

- WHEN the user changes the raw draft and switches to rendered mode
- THEN rendered mode reflects the current draft
- AND no note write API request is made by the mode switch.

###### Scenario R3-S3: Plain Dash Lists Render As Bullets

- WHEN the current Markdown draft contains plain dash list items
- THEN rendered mode presents them as readable bullet items
- AND Raw mode still preserves the exact dash list source.

##### Requirement R4: Mode Switching Safety And Accessibility

The system SHALL preserve selected file, draft content, focus predictability, and assistive-technology state when switching modes.

###### Scenario R4-S1: Keyboard Mode Switch Keeps Note Stable

- WHEN the Rendered control is focused and activated from the keyboard
- THEN the selected file stays stable
- AND the active mode is exposed
- AND selected-note YAML properties remain visible.

###### Scenario R4-S2: Unsupported Markdown Does Not Crash

- WHEN a selected note contains unsupported or Obsidian-specific Markdown syntax
- THEN rendered mode remains readable
- AND raw mode remains available as exact source.

###### Scenario R4-S3: Mode State Is Local Only

- WHEN the user switches editor modes
- THEN mode state remains local UI state
- AND note content is not sent to an external service.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Primary | Owns rendered/raw mode state, accessible mode controls, raw editor display, rendered preview display, draft-aware switching, and selected-note empty states. Recheck when editor layout, selected-note state, or mode switching changes. |
| `apps/web/src/MarkdownEditor.tsx` | Primary | Provides the CodeMirror-backed raw editor and rendered presentation mode decorations for headings, strong text, inline code, task checkboxes, frontmatter styling, and draft-preserving edits. Recheck when raw/rendered editor behavior changes. |
| `apps/web/src/MarkdownPreview.tsx` | Supporting | Provides the rendered-mode empty state when no note is selected. Recheck when empty-state rendering or preview fallback behavior changes. |
| `apps/web/src/styles.css` | Supporting | Styles the mode toggle, rendered Markdown typography, code blocks, task checkboxes, and empty states. Recheck when editor or preview layout changes. |
| `apps/web/src/MarkdownEditor.stories.tsx` | Verification support | Exercises raw and rendered production editor states with browser accessibility checks. |
| `apps/web/src/MarkdownPreview.stories.tsx` | Verification support | Exercises rendered note, empty-note, and no-selection production preview states. |
| `apps/web/src/App.stories.tsx` | Verification support | Exercises the production workbench against deterministic ready, read-only, and unavailable API fixtures. |
| `apps/web/package.json` | Supporting | Declares the local editor/rendering dependencies used by the web app. Recheck when editor or renderer package choices change. |
| `test/fixtures/vault/Dashboard.md` | Fixture support | Provides headings, YAML frontmatter, task syntax, wiki-link syntax, and embed syntax for rendered/raw browser verification. Recheck when fixture-backed rendered/raw scenarios change. |
| `test/fixtures/vault/Today.md` | Fixture support | Provides Dataview fenced-code syntax for unsupported Obsidian syntax verification. Recheck when fixture-backed unsupported-syntax scenarios change. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1, R2-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `shows a raw and rendered editor mode toggle with raw source active by default` | The selected note shows Raw and Rendered mode controls, Raw is active by default, and raw source includes YAML delimiters, wiki-link syntax, and embed syntax. | Passing |
| R3-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `renders the selected note as readable Markdown` | Rendered mode shows readable Markdown headings and GFM task checkboxes, keeps wiki-link and embed syntax visible, and presents frontmatter with rendered-mode styling rather than hiding source access. | Passing |
| R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `renders plain dash list items as bullets in rendered mode` | Rendered mode replaces plain dash list markers with bullet presentation while keeping list text readable and preserving source access through Raw mode. | Passing |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `renders unsaved raw draft changes without writing to disk` | Rendered mode reflects current draft content, switching back to raw preserves the draft, and no note write API request is made during mode switches. | Passing |
| R4-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps mode switching keyboard accessible and selected note stable` | The Rendered control can be focused and activated from the keyboard, exposes active state, keeps the selected file stable, and leaves YAML properties visible. | Passing |
| R4-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps unsupported Obsidian syntax readable and raw mode available` | Dataview fenced-code syntax stays readable in rendered mode and remains available as exact source in raw mode. | Passing |
| R1-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `shows empty states in both editor modes when no note is selected` | Raw and rendered modes both show a clear no-note-selected empty state when the Markdown list is empty. | Passing |
| R1, R3, R4 | `pnpm test:storybook` - `Application/Workbench`, `Markdown/Editor`, and `Markdown/Preview` stories | Production raw/rendered surfaces and fixture-backed workbench states render in Chromium, expose named editing controls and task states, pass interaction assertions, and pass automated accessibility checks. | Passing |

#### Verification Gaps

- No known implementation-readiness gaps for DASH-004 after the rendered bullet-list repair.
- Taylor acceptance is still pending before this Story can move from `implemented` to `verified`.
- Wikilink linking/rendering remains intentionally out of scope for DASH-004 because current Story notes defer full Obsidian semantic rendering; create or revise a follow-up Story if wikilinks should become navigable/rendered links.

#### Story Notes

- This Story should not add autosave or implicit writes; saving Markdown remains a separate editing/write-safety concern.
- Implementation note: rendered mode uses the local CodeMirror editor with presentation decorations over the current draft instead of replacing the editor with a separate rendered document. This keeps editing and source fidelity available while improving readability.
- Implementation note: `MarkdownPreview.tsx` remains as the rendered-mode empty-state fallback when no note is selected; selected-note rendered mode is owned by `MarkdownEditor.tsx`.
- Implementation note: Obsidian-specific wiki links, embeds, Dataview blocks, and YAML frontmatter remain visible/readable as source-like content; full Obsidian semantic rendering, including navigable wikilinks, is intentionally deferred.
- Implementation and automated verification evidence cover the current acceptance criteria; awaiting Taylor acceptance before promotion to `verified`.

### Story DASH-005: Edit and Save Markdown Notes

Status: implemented
Created: 2026-06-12
Modified:
Last verified:

As a user, I want to open a note in edit mode, edit its Markdown content, and explicitly save my changes, so that I can update local Markdown notes from Dashboard without leaving the app.

#### Requirements And Scenarios

##### Requirement R1: Source-Preserving Editing

The system SHALL let the user edit the selected note's Markdown draft in raw and rendered modes while preserving the same draft content across mode switches.

###### Scenario R1-S1: Raw Edit Preserves Markdown Source

- WHEN a Markdown note is selected in raw mode
- THEN the user can type and edit exact Markdown source
- AND YAML frontmatter, wiki links, embeds, Dataview blocks, and task checkbox syntax remain editable as source.

###### Scenario R1-S2: Rendered Edit Preserves Raw Source

- WHEN the user edits Markdown in rendered mode
- THEN the editor presents live Markdown affordances while editing
- AND switching back to raw mode preserves the exact underlying Markdown draft.

###### Scenario R1-S3: Mode Switch Does Not Save

- WHEN the user switches between raw and rendered edit modes
- THEN Dashboard preserves the current draft
- AND does not write to disk by itself.

##### Requirement R2: Explicit Save Flow

The system SHALL show a visible save action when the current draft differs from the saved baseline and update that baseline after a successful local API save.

###### Scenario R2-S1: Dirty Draft Shows Save Action

- WHEN the user changes the selected note draft
- THEN Dashboard shows a visible save action
- AND the save action is associated with the selected Markdown file.

###### Scenario R2-S2: Successful Save Persists Draft

- WHEN the server is in read-write mode and the user saves
- THEN the current draft is written through the local API
- AND the saved baseline updates
- AND the saved content remains visible after reload.

###### Scenario R2-S3: Post-Save State Stays Coherent

- WHEN a save succeeds
- THEN the selected file remains selected
- AND the YAML properties panel and raw/rendered mode state remain coherent for the saved note.

##### Requirement R3: Write Safety And Recovery

The system SHALL block unsafe writes, preserve unsaved drafts on failures, and avoid silently discarding edits.

###### Scenario R3-S1: Read-Only Mode Blocks Save

- WHEN the server is read-only and the user tries to save
- THEN Dashboard blocks the write before a note write request occurs
- AND shows a clear read-only message
- AND keeps the local draft visible.

###### Scenario R3-S2: Save Failure Keeps Draft

- WHEN a local API save fails
- THEN Dashboard leaves the draft visible
- AND keeps the save action available
- AND shows a recoverable error.

###### Scenario R3-S3: File Selection Protects Unsaved Draft

- WHEN the user selects another file while the current draft has unsaved changes
- THEN Dashboard prompts before discarding the draft
- AND proceeds only after explicit discard.

###### Scenario R3-S4: Refresh Or Directory Change Protects Unsaved Draft

- WHEN the user refreshes the directory or changes the active directory while unsaved changes exist
- THEN Dashboard prompts before discarding the draft
- AND preserves the draft when the user cancels.

##### Requirement R4: Local-Only Editing

The system SHALL keep editing and saving local to the selected Markdown directory and avoid sending note content to external services.

###### Scenario R4-S1: Save Uses Local API Only

- WHEN the user saves a note
- THEN Dashboard writes through the local API under the active root
- AND does not send note content to an external service.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Current primary | Owns selected-note draft state, saved-content baseline, dirty-state derivation, save action wiring, API save success handling, and raw/rendered mode switching. |
| `apps/web/src/MarkdownEditor.tsx` | Current primary | Allows controlled raw CodeMirror draft edits and rendered live-preview editing using source-preserving decorations. |
| `apps/web/src/styles.css` | Current supporting | Styles the compact save action and save state messaging. |
| `package.json` | Current supporting | Provides `test:e2e:write` for isolated write-mode browser tests. |
| `playwright.config.ts` | Current supporting | Copies the fixture vault to an ignored temporary write-mode root when `DASHBOARD_READONLY=false`. |
| `apps/web/src/MarkdownPreview.tsx` | Current supporting | Provides rendered empty states when no note is selected. |
| `apps/web/src/MarkdownEditor.stories.tsx` | Current verification support | Exercises accessible raw and rendered production editor states in Chromium. |
| `apps/web/src/App.stories.tsx` | Current verification support | Exercises ready and read-only editing surfaces without a live API or real vault. |
| `apps/server/src/http.ts` | Current partial support | Existing `PUT /api/notes/write` endpoint can save Markdown when the server is not read-only. |
| `packages/vault-core/src/index.ts` | Current partial support | Existing `writeMarkdownNote` preserves raw content writes under the active directory root. |
| `tests/e2e/dashboard-fixture.spec.ts` | Current verification support | Covers raw edit dirty-state save, explicit local API write, post-save baseline reset, and persistence after reload in write mode. |
| `README.md` | Current supporting | Documents the implemented edit, save, draft-protection, and write-mode test workflows. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1, R2-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `raw edit and explicit save persists through the local API @write` | Raw Markdown edits can be typed, saved explicitly through the local API, hidden again after the saved baseline updates, and remain visible after reload. | Passing via `pnpm test:e2e:write` |
| R3-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `blocks save in read-only mode without writing` | Read-only mode blocks explicit saves before any write request while preserving the local draft. | Passing via `pnpm exec playwright test --grep "read-only"` |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps unsaved draft visible after save failure @write` | Failed local API saves keep the draft visible, leave the save action available, and show the server error. | Passing via `DASHBOARD_READONLY=false pnpm exec playwright test --grep "save failure|raw edit"` |
| R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when selecting another file` | File selection prompts before discarding an unsaved draft, supports cancel, and proceeds only after explicit discard. | Passing via `pnpm exec playwright test --grep "protects unsaved"` |
| R3-S4 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when refreshing or changing directory` | Refresh and active-directory changes prompt before discarding an unsaved draft and preserve the draft when canceled. | Passing via `pnpm exec playwright test --grep "protects unsaved"` |
| R1-S2, R1-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `edits rendered Markdown presentation while preserving raw source` | Rendered mode remains editable, shows live Markdown presentation affordances, preserves exact raw source after switching back to raw, and does not write on mode switch. | Passing via `pnpm exec playwright test --grep "rendered|unsupported"` |
| R3-S1, R2-S2 | `apps/server/src/http.test.ts` - `blocks writes in read-only mode`, `allows writes when read-write mode is explicit` | The local API enforces read-only mode and returns saved note content in write mode. | Passing via `pnpm test` |
| R1-S1, R4-S1 | `packages/vault-core/src/index.test.ts` - `preserves frontmatter when writing raw content` | Vault-core writes exact raw Markdown content under the active root. | Passing via `pnpm test` |
| R1-R4 | Full read-only browser suite | Existing directory selection, tree browsing, properties, rendered/raw behavior, read-only blocking, draft protection, and empty states still pass. | Passing via `pnpm test:e2e` |
| R2, R3 | Full write-mode browser suite | Write-mode save success and save failure recovery pass against an isolated fixture copy. | Passing via `pnpm test:e2e:write` |
| R1, R3, R4 | `pnpm test:storybook` - raw/rendered editor and workbench stories | Production editors expose accessible names, rendered task controls expose readable state labels, low-contrast editor metadata is rejected by the automated gate, and ready/read-only fixtures pass in Chromium. | Passing |

#### Verification Gaps

- No known implementation-readiness gaps remain.
- Taylor acceptance is still pending before this Story can move from `implemented` to `verified`.

#### Story Notes

- This Story extends DASH-004. DASH-004 owns viewing and toggling between raw/rendered modes; DASH-005 owns edit mode, explicit save, rendered editing, and draft-loss protection.
- Implementation started on `feature/dash-005-edit-and-save-markdown`.
- Raw edit dirty-state and save success are implemented and covered by write-mode Playwright against an isolated fixture copy.
- Read-only save blocking and failed-save recovery are implemented and covered by Playwright.
- Unsaved-change protection is implemented for file selection, refresh, and active-directory changes and covered by Playwright.
- Rendered edit mode uses CodeMirror live-preview decorations instead of a separate rich-text editor stack, preserving the raw Markdown source as the single draft.
- Implementation and automated verification are complete; awaiting Taylor acceptance before promotion to `verified`.

### Story DASH-006: Rename Note From Title

Status: implemented
Created: 2026-06-30
Modified: 2026-07-02
Last verified: 2026-07-02

As a user, I want to rename the selected note from its title, so that I can correct or clarify note names without leaving the Dashboard editor.

#### Requirements And Scenarios

##### Requirement R1: Editable Selected Note Title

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
- THEN Dashboard rejects the title with a visible error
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

#### Verification Gaps

- Taylor manual UI confirmation is pending before this Story can move from `implemented` to `verified`.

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

### Story DASH-009: Search Indexed Markdown Files

Status: implemented
Created: 2026-07-01
Modified: 2026-07-01
Last verified: 2026-07-01

As a local Dashboard user, I want to search my indexed Markdown notes from the UI, so that I can quickly open the note I need without manually navigating the directory tree.

#### Requirements And Scenarios

##### Requirement R1: Search Input And Results

The system SHALL provide a local search UI for the active Markdown root.

###### Scenario R1-S1: Query Returns Matching Notes

- WHEN the user enters a non-empty search query
- THEN Dashboard shows matching Markdown notes from the active root
- AND each result identifies the note by title and relative path
- AND matching body content includes a short local snippet when available.

###### Scenario R1-S2: Empty Query Clears Search Results

- WHEN the search query is empty
- THEN Dashboard shows the normal browse tree without stale search results
- AND the selected note remains unchanged.

###### Scenario R1-S3: No Results State Is Recoverable

- WHEN a non-empty search query has no matches
- THEN Dashboard shows a no-results state
- AND the user can clear or change the query without changing the selected note.

##### Requirement R2: Local Indexed Search Source

The system SHALL answer search queries from the disposable local index for the active root.

###### Scenario R2-S1: Search Covers Title, Path, And Body Text

- WHEN an indexed Markdown note contains the query in its title, relative path, or Markdown body
- THEN the search API can return that note as a result
- AND the result preserves the note's relative path for the existing read API.

###### Scenario R2-S2: Rebuilt Database Restores Search

- WHEN `.dashboard/index.sqlite` is deleted and Dashboard rebuilds the index from source files
- THEN the same Markdown notes become searchable again
- AND no Markdown content is lost because the index is derived state.

###### Scenario R2-S3: Stale Paths Are Not Returned After Reconciliation

- WHEN a Markdown file is deleted, moved, or renamed outside Dashboard
- THEN a later reconciliation removes the old path from search results
- AND adds the new path when the file still exists under the active root.

##### Requirement R3: Search Result Selection

The system SHALL open search results through the existing note loading and draft-safety flow.

###### Scenario R3-S1: Selecting A Result Opens The Note

- WHEN the user selects a search result
- THEN Dashboard reads that note through the existing local note API
- AND the editor, title, selected path, and properties panel update to the selected note.

###### Scenario R3-S2: Unsaved Draft Guard Applies To Search Result Selection

- WHEN the user has unsaved edits in the current note
- AND the user selects a different search result
- THEN Dashboard asks for the same discard confirmation used by tree selection
- AND does not discard the draft unless the user confirms.

##### Requirement R4: Local Safety And Failure Recovery

The system SHALL keep search local, read-safe, and recoverable when the derived index is unavailable.

###### Scenario R4-S1: Search Does Not Mutate Markdown

- WHEN the user searches in read-write or read-only mode
- THEN Dashboard does not write Markdown files
- AND read-only mode does not block searching.

###### Scenario R4-S2: Search Remains Local

- WHEN the user searches
- THEN the query is handled by the local Dashboard API and local SQLite index
- AND Dashboard does not send note content or search queries to an external service.

###### Scenario R4-S3: Index Error Shows Recoverable UI State

- WHEN the search index is unavailable, stale, or fails to answer a query
- THEN Dashboard shows a recoverable search error or stale-index state
- AND the selected note and Markdown files remain unchanged.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Owns the derived FTS schema, title/path/body indexing, query normalization, snippets, rebuild behavior, stale-row deletion, targeted refresh, and `.dashboard/` exclusion through existing Markdown scan/path-safety rules. |
| `apps/server/src/http.ts` | Primary | Exposes the local `GET /api/search` endpoint against the active root and reports recoverable search/index failures without mutating Markdown files. |
| `apps/web/src/App.tsx` | Primary | Owns the sidebar search input, debounced local query flow, result rendering, loading/empty/error states, and search-result selection through the existing draft-discard guard. |
| `apps/web/src/styles.css` | Supporting | Keeps result titles, paths, and snippets legible in the sidebar without horizontal overflow. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers indexed title/path/body search, deleted database rebuild, stale path repair, write/rename refreshes, and empty/punctuation-only query safety. |
| `apps/server/src/http.test.ts` | Verification support | Covers the search endpoint contract, active-root scoping, read-only compatibility, empty query behavior, and index failure recovery. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers visible search results, result selection, no-results recovery, clearing search back to the tree, and unsaved-draft protection on result selection. |
| `README.md` | Supporting | Documents local indexed search and preserves the disposable-index/source-of-truth model. |
| `CHANGELOG.md` | Supporting | Records indexed Markdown search under `Unreleased` / `Added`. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R2-S1 | `packages/vault-core/src/index.test.ts` - `DASH-009 R2-S1 searches indexed title, path, and Markdown body text` | Search returns indexed notes by title, relative path, and Markdown body content with snippets and stable paths. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2-S2 | `packages/vault-core/src/index.test.ts` - `DASH-009 R2-S2 restores search after deleting the disposable database` | Deleting `.dashboard/index.sqlite` only requires rebuilding derived rows from Markdown source files. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2-S3 | `packages/vault-core/src/index.test.ts` - `DASH-009 R2-S3 reconciles stale search paths after external delete, move, and rename` | Source reconciliation removes old/deleted search paths and indexes new paths for moved or renamed Markdown files. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2, R4-S1 | `packages/vault-core/src/index.test.ts` - `DASH-009 R2 keeps search rows current after targeted write and rename refreshes` | API-style targeted refreshes update search rows after content writes and title/path renames without making SQLite canonical. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R4-S1, R4-S3 | `packages/vault-core/src/index.test.ts` - `DASH-009 R4 handles empty and punctuation-only search queries without mutation` | Empty and unsupported search queries return no results without changing Markdown or index content. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2-S1, R4-S1, R4-S2 | `apps/server/src/http.test.ts` - `DASH-009 R2-S1 returns indexed search results from the active root in read-only mode` | The local API searches the active root from the index in read-only mode and leaves Markdown content unchanged. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R1-S2 | `apps/server/src/http.test.ts` - `DASH-009 R1-S2 returns an empty result list for missing or empty search queries` | Missing or empty query parameters clear search state at the API boundary. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R4-S3 | `apps/server/src/http.test.ts` - `DASH-009 R4-S3 reports search index errors without changing selected content` | Search failures return a recoverable error and mark the derived index stale while preserving selected Markdown content. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R1-S1, R2-S1, R3-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `searches indexed note title, path, and body text then opens a result` | The UI finds fixture notes by title, relative path, and body text, shows title/path/snippet result data, and opens a selected result. | Passing via `pnpm exec playwright test --grep "search"` |
| R1-S2, R1-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `recovers from no search results and restores the file tree when cleared` | No-results state is visible and clearing the query restores the normal Markdown tree. | Passing via `pnpm exec playwright test --grep "search"` |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when selecting a search result` | Search result selection uses the same unsaved-change confirmation as tree selection. | Passing via `pnpm exec playwright test --grep "search"` |
| R1-R4 | `pnpm typecheck` | TypeScript remains valid across vault-core, server, and web packages after adding the search contract and UI. | Passing |

#### Verification Gaps

- Taylor manual UI acceptance is still pending before promotion from `implemented` to `verified`.
- Current search is basic local title/path/body full-text search only; command palette search, saved queries, filters/facets, backlinks, semantic search, embeddings, and relation-aware discovery remain deferred.

#### Story Notes

- SQLite search rows are disposable derived state. Markdown files remain the source of truth for note content, and `.dashboard/config.json` remains the source of truth for Dashboard app configuration.
- Snippets are local UI display only. Avoid printing real-vault snippets in diagnostics or logs.
- Search result selection intentionally reuses `selectedPath` and the existing note-read workflow instead of introducing a parallel editor loading path.

### Story DASH-010: Open Settings Panel

Status: implemented
Created: 2026-07-02
Modified: 2026-07-02
Last verified: 2026-07-02

As a local Dashboard user, I want a settings panel for app-level local state and controls, so that browsing and editing stay focused while configuration details remain discoverable.

#### Requirements And Scenarios

##### Requirement R1: Settings Entry Point

The system SHALL expose Settings from a gear icon in the left sidebar, including when the file browser content is collapsed.

###### Scenario R1-S1: Gear Opens Settings

- WHEN Dashboard has loaded the left sidebar
- THEN the sidebar brand area shows a gear icon button for Settings instead of a read-only/read-write text badge
- AND activating the gear opens the Settings modal.

###### Scenario R1-S2: Settings Modal Closes Recoverably

- WHEN the Settings modal is open
- THEN the user can dismiss it without changing the selected note, active directory, or Markdown draft
- AND focus returns to the Settings gear.

##### Requirement R2: Read-Only App State Visibility

The system SHALL display current Dashboard app-state paths in Settings without allowing direct edits.

###### Scenario R2-S1: Index Database Path Is Visible

- WHEN the user opens Settings
- THEN Settings shows the current `.dashboard/index.sqlite` path from the active root
- AND the path is displayed as read-only information.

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
| `apps/web/src/App.tsx` | Primary | Owns the Settings gear, modal state, focus handling, summary field display, and Settings-to-directory-browser launch path. |
| `apps/web/src/styles.css` | Supporting | Styles the Settings icon button, modal, read-only path rows, responsive layout, and focus states. |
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

#### Verification Gaps

- Taylor manual UI acceptance is pending because this Story relocates visible controls.

#### Story Notes

- Settings currently shows read-only app-state information plus the existing active-directory change flow. Editable `.dashboard` config fields, index rebuild/reset controls, plugin settings, and command-palette settings remain deferred.
- The directory browser is still the authoritative filesystem chooser and validation path; Settings is the entry point, not a new filesystem API.
- Settings intentionally shows local paths and summary metadata only. It does not show note bodies, search snippets, or raw `.dashboard/config.json` contents.
- `DASH-012` keeps the Settings gear available in the collapsed left-sidebar rail so app settings remain reachable when navigation is hidden.

### Story DASH-011: Core Plugin Pi Chat Agent

Status: implemented
Created: 2026-07-05
Modified: 2026-07-06
Last verified: 2026-07-06

As a Dashboard user, I want an optional built-in Pi chat plugin beside my note, so that I can ask a local agent about my Markdown workspace without leaving the editor or bypassing Dashboard's safety boundaries.

#### Requirements And Scenarios

##### Requirement R1: Core Plugin Registration And Enablement

The system SHALL register Pi chat as a statically shipped Core Plugin with explicit metadata, contribution points, and persisted enable/disable state.

###### Scenario R1-S1: Pi Chat Registers As Core Plugin

- WHEN Dashboard initializes its plugin registry
- THEN `core.pi-chat` is registered as a Core Plugin
- AND its manifest declares its name, version, default enablement, contribution points, and capabilities.

###### Scenario R1-S2: Plugin Enablement Comes From Dashboard Config

- WHEN Dashboard loads `.dashboard/config.json`
- THEN the Pi chat plugin enablement is resolved from plaintext Dashboard app config
- AND missing plugin config falls back to the manifest default.

###### Scenario R1-S3: Disabled Plugin Does Not Contribute UI Or Server Agent Routes

- WHEN `core.pi-chat` is disabled
- THEN the right sidebar does not show the Pi chat panel
- AND Pi-specific prompt, abort, streaming, and tool routes are unavailable or return a clear disabled response.

##### Requirement R2: Right Sidebar Chat Surface

The system SHALL provide a chat section under the selected note's Properties panel when the right sidebar is expanded.

###### Scenario R2-S1: Chat Appears Below Properties

- WHEN Dashboard is wide enough to show the right sidebar
- THEN the sidebar shows note Properties first
- AND shows a Pi chat section below Properties without replacing the editor.

###### Scenario R2-S2: No Selected Note Still Allows General Chat State

- WHEN no note is selected
- THEN the chat section remains visible as a local agent surface
- AND it clearly indicates that selected-note context is unavailable.

###### Scenario R2-S3: Narrow Layout Does Not Break Editing

- WHEN the viewport hides or collapses the right sidebar under existing responsive rules
- THEN the editor remains usable
- AND the chat surface does not cause horizontal page overflow.

##### Requirement R3: Prompt And Streaming Lifecycle

The system SHALL let the user submit prompts to a server-owned Pi agent session and see response progress.

###### Scenario R3-S1: Submit Prompt Streams Response

- WHEN the user enters a prompt and submits it
- THEN Dashboard sends the prompt to the local API
- AND appends streamed assistant response text to the chat transcript.

###### Scenario R3-S2: Abort Running Response

- WHEN an agent response is running
- AND the user activates Abort
- THEN Dashboard asks the local API to stop the current agent run
- AND the UI returns to a state that accepts a later prompt.

###### Scenario R3-S3: Prompt Queueing Is Explicit

- WHEN the user submits a prompt while a response is already running
- THEN Dashboard either blocks the second prompt with visible state or explicitly queues it through a defined server contract
- AND the UI does not silently drop the prompt.

###### Scenario R3-S4: Latest Message Stays Visible

- WHEN new user or assistant messages are appended to the chat transcript
- THEN the transcript scrolls to the latest message
- AND streamed response text remains visible as it arrives.

###### Scenario R3-S5: Enter Sends Prompt

- WHEN focus is in the Pi chat prompt box
- AND the user presses Enter without a modifier
- THEN Dashboard submits the prompt
- AND Shift+Enter still inserts a newline for multi-line prompts.

##### Requirement R4: Dashboard-Mediated Vault Context

The system SHALL provide Pi with read-only context through Dashboard-owned tools instead of raw vault filesystem tools by default.

###### Scenario R4-S1: Agent Can Read Selected Note Through Dashboard

- WHEN the user asks about the selected note
- THEN the agent can access selected-note path, title, and Markdown content through a Dashboard server tool
- AND the note read follows the existing active-root path confinement and `.dashboard/` exclusion rules.

###### Scenario R4-S2: Agent Can Search Through Dashboard Index

- WHEN the user asks a question that requires finding related notes
- THEN the agent can search title, path, and body text through Dashboard's local index-backed search tool
- AND results identify notes by relative path without granting raw filesystem traversal.

###### Scenario R4-S3: Agent Cannot Use Raw Vault Tools By Default

- WHEN the Pi session is created for Dashboard chat
- THEN Pi built-in shell, write, edit, and raw vault read tools are disabled by default
- AND enabled tools are limited to Dashboard-owned read-only context tools.

##### Requirement R5: Safety, Locality, And Failure Recovery

The system SHALL preserve Dashboard's local-first safety model while the chat feature is enabled.

###### Scenario R5-S1: Read-Only Mode Still Allows Read-Only Chat

- WHEN Dashboard is running in read-only mode
- THEN the chat can still answer using permitted read-only context
- AND it cannot perform Markdown writes.

###### Scenario R5-S2: Agent Unavailable Is Recoverable

- WHEN Pi is not installed, no provider credentials are available, or the agent session fails to initialize
- THEN the chat section shows a concise unavailable state
- AND note browsing, reading, editing, search, and saving continue to work.

###### Scenario R5-S3: Root Switch Rebinds Agent Context

- WHEN the active Markdown root changes
- THEN later agent context tools use the new active root
- AND stale selected-note context from the previous root is not sent as current context.

###### Scenario R5-S4: Chat Does Not Mutate Unsaved Drafts

- WHEN a selected note has unsaved edits
- AND the user chats with the agent
- THEN Dashboard does not save, discard, or overwrite the draft
- AND any selected-note context behavior is explicit about whether it uses saved file content or current draft content.

###### Scenario R5-S5: External Calls Are Agent-Only

- WHEN the user sends a chat prompt
- THEN external model calls, if configured, are limited to the Pi agent provider path
- AND Dashboard does not send note content to any other external service.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `plugins/core/pi-chat/manifest.ts` | Primary | Recheck when `core.pi-chat` metadata, capabilities, contribution points, or default enablement changes. |
| `plugins/core/pi-chat/server/agent.ts` | Primary | Recheck when the agent adapter, fake-agent behavior, Dashboard-mediated tools, tool policy, or unavailable state changes. |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` | Supporting | Recheck when Pi SDK dependency ownership or dependency build-script policy changes. |
| `packages/vault-core/src/index.ts` | Primary | Recheck when `.dashboard/config.json` loading, plugin enablement resolution, or config persistence changes. |
| `apps/server/src/http.ts` | Primary | Recheck when plugin status routes, enablement routes, agent status/prompt/abort routes, route disabled behavior, or agent tool wiring changes. |
| `apps/web/src/App.tsx` | Primary | Recheck when Settings plugin enablement, right-sidebar Pi chat UI, prompt streaming, abort behavior, selected-note context display, or unavailable state changes. |
| `apps/web/src/styles.css` | Supporting | Recheck when right-sidebar chat layout, settings plugin controls, transcript sizing, or responsive sidebar behavior changes. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers enabling Pi chat from Settings, fake-agent prompt/response, transcript auto-scroll, no-selected-note state, saved-file context disclosure for unsaved drafts, and narrow viewport layout. |
| `apps/server/src/http.test.ts` | Verification support | Covers plugin registry, config-backed enablement, disabled routes, unavailable state, live SDK status selection, fake-agent streaming, abort, queue blocking, root rebinding, and Dashboard-mediated tools. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers plugin enablement defaults and `.dashboard/config.json` persistence. |
| `playwright.config.ts` | Supporting | Enables deterministic fake-agent mode for fixture-backed browser checks. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1 | `apps/server/src/http.test.ts` - `DASH-011 R1-S1 returns the statically registered Pi chat Core Plugin` | `core.pi-chat` is registered with Core Plugin metadata, default enablement, capabilities, and declared contribution points. | Passing |
| R1-S2 | `packages/vault-core/src/index.test.ts` - `DASH-011 R1-S2 resolves missing plugin config from manifest defaults` | Missing plugin config falls back to manifest defaults. | Passing |
| R1-S2 | `packages/vault-core/src/index.test.ts` - `DASH-011 R1-S2 persists plugin enablement in Dashboard config` | Plugin enablement is persisted under `.dashboard/config.json`. | Passing |
| R1-S2 | `apps/server/src/http.test.ts` - `DASH-011 R1-S2 updates Pi chat enablement in Dashboard config when writable` | The local API toggles `core.pi-chat` in write mode and later plugin reads reflect persisted config. | Passing |
| R1-S2 | `apps/server/src/http.test.ts` - `DASH-011 R1-S2 rejects Pi chat enablement updates in read-only mode`; `DASH-011 R1-S2 reads plugin defaults without creating config in read-only mode` | Read-only mode rejects plugin config writes with 403, while read-only plugin reads return manifest defaults without creating `.dashboard/config.json`. | Passing |
| R1-S3 | `apps/server/src/http.test.ts` - `DASH-011 R1-S3 returns a clear disabled response for Pi agent routes` | Disabled Pi chat returns a clear disabled response for agent routes. | Passing |
| R1-S3 | `apps/server/src/http.test.ts` - `DASH-011 R1-S3 does not expose an undeclared agent events route` | The manifest and API contract do not expose a stale `/api/agent/events` route. | Passing |
| R2-S1, R3-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `enables Pi chat and streams a fake response below properties` | Settings can enable Pi chat, Properties remains first, Pi Chat appears below it, and fake-agent response text streams into the transcript. | Passing |
| R2-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `shows Pi chat no-selected state when there is no selected note` | Pi chat remains visible and clearly indicates when selected-note context is unavailable. | Passing |
| R2-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `does not overflow the editor when Pi chat is enabled on narrow viewports` | The responsive layout hides the right sidebar without horizontal overflow. | Passing |
| R3-S1 | `apps/server/src/http.test.ts` - `DASH-011 R3-S1 streams a fake Pi response with selected-note context` | The prompt route streams a fake agent response with selected-note context through the server-owned agent seam. | Passing |
| R3-S2 | `apps/server/src/http.test.ts` - `DASH-011 R3-S2 abort route stops the active agent run` | The abort route calls the active agent service and returns a recoverable aborted response. | Passing |
| R3-S3 | `apps/server/src/http.test.ts` - `DASH-011 R3-S3 rejects a prompt while the agent is already running` | Concurrent prompt submission is rejected explicitly instead of silently dropped. | Passing |
| R3-S4 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps Pi chat scrolled to the latest message` | A long fake-agent chat transcript overflows its scroll container and remains pinned to the newest message after repeated prompts. | Passing |
| R3-S5 | `tests/e2e/dashboard-fixture.spec.ts` - `sends Pi chat prompts with Enter and keeps Shift Enter for new lines` | Enter submits the prompt from the chat box, while Shift+Enter keeps a newline in the prompt before submission. | Passing |
| R4-S1, R4-S2, R4-S3 | `apps/server/src/http.test.ts` - `DASH-011 R4 uses Dashboard-mediated read and search tools` | Agent tools read selected notes through Dashboard note logic, use the injected Dashboard index search boundary, and reject `.dashboard/` as note content. | Passing |
| R5-S1, R5-S2, R5-S5 | `apps/server/src/http.test.ts` - `DASH-011 R5-S2 returns recoverable unavailable state when Pi is not configured` | Read-only mode still returns read-only tool policy, raw filesystem/shell/write tools remain disabled, and missing Pi/provider setup returns recoverable unavailable state. | Passing |
| R5-S3 | `apps/server/src/http.test.ts` - `DASH-011 R5-S3 uses the switched active root for later agent context` | Later agent prompts use the active root after a root switch and do not use stale selected-note context from the previous root. | Passing |
| R5-S4 | `tests/e2e/dashboard-fixture.spec.ts` - `shows saved-file context for unsaved drafts in Pi chat` | Pi chat discloses that saved file context is used and unsaved draft edits are not sent. | Passing |
| R5-S5 | `apps/server/src/http.test.ts` - `DASH-011 R5-S5 exposes an opt-in Pi SDK agent status without prompting a provider` | Live Pi SDK mode is opt-in and reports the no-raw-tool policy without making a model call. | Passing |
| R1-R5 | `pnpm --filter @dashboard/server typecheck`; `pnpm --filter @dashboard/web typecheck` | Server and web implementation types compile across plugin imports, route contracts, and UI state. | Passing |

#### Verification Gaps

- Taylor manual UI acceptance is pending for placement, transcript readability, prompt ergonomics, and failure-state clarity.
- Live-provider testing depends on an intentionally configured Pi provider/model and is not required for deterministic CI-style coverage.

#### Story Notes

- `DASH-012` covers user-driven right-sidebar collapse and expansion. Pi chat remains enabled while collapsed, but its panel is intentionally hidden until the right sidebar is expanded.

### Story DASH-012: Adjustable Workbench Sidebars

Status: implemented
Created: 2026-07-07
Modified: 2026-07-08
Last verified: 2026-07-08

As a Markdown knowledge-base maintainer, I want to resize and collapse the navigation and context sidebars, so that I can balance browsing, editing, and note context space for the task I am doing.

#### Requirements And Scenarios

##### Requirement R1: Sidebar Resize

The system SHALL let the user resize both desktop sidebars within safe width limits while preserving a usable editor area.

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
- AND accessible controls remain available to expand the sidebar and open Settings.

###### Scenario R2-S2: Collapse Right Sidebar

- WHEN the user collapses the right sidebar
- THEN Properties and enabled plugin panels are hidden
- AND the editor expands into the freed space
- AND an accessible control remains available to expand the sidebar again.

###### Scenario R2-S3: Expand Restores Useful Width

- WHEN the user expands a collapsed sidebar
- THEN Dashboard restores that sidebar to its last saved width when available
- AND falls back to the default sidebar width when no valid saved width exists.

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

The system SHALL keep sidebar layout controls accessible, visually consistent, motion-respectful, and safe on responsive viewports.

###### Scenario R4-S1: Controls Are Keyboard Accessible

- WHEN a keyboard user reaches sidebar layout controls
- THEN collapse/expand controls can be activated from the keyboard
- AND resize controls expose keyboard-supported width adjustments.

###### Scenario R4-S2: Sidebar State Is Discernible

- WHEN a sidebar is expanded, collapsed, or resizeable
- THEN assistive technology can identify the control purpose and expanded/collapsed state
- AND focus is not trapped inside hidden sidebar content.

###### Scenario R4-S3: Narrow Viewports Do Not Overflow

- WHEN the viewport is narrow enough for existing responsive shell rules to hide or stack sidebars
- THEN saved desktop sidebar widths do not create horizontal overflow
- AND the editor remains reachable without the file browser consuming the whole initial mobile viewport.

###### Scenario R4-S4: Compact Workbench Controls

- WHEN Dashboard renders sidebar controls, tree affordances, and the selected-note title
- THEN common actions use vector icons rather than text glyph symbols
- AND the selected-note title uses workbench-scale typography instead of hero-scale typography
- AND touch targets remain large enough for mobile use
- AND reduced-motion preferences are respected.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Defines default sidebar layout, width limits, layout normalization, and root-scoped `.dashboard/config.json` read/write helpers. |
| `apps/server/src/http.ts` | Primary | Exposes `GET /api/layout/sidebars` and `PUT /api/layout/sidebars` so the browser persists layout through the local API instead of direct filesystem access. |
| `apps/web/src/App.tsx` | Primary | Owns sidebar layout state, config loading after root changes, pointer and keyboard resize handlers, collapse/expand controls, vector icons, and hidden-content rendering. |
| `apps/web/src/styles.css` | Primary | Applies CSS grid variables, collapsed rails, resize handles, focus affordances, compact title scale, stronger separators, mobile touch targets, reduced-motion handling, and responsive overflow safety. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers layout normalization and `.dashboard/config.json` persistence. |
| `apps/server/src/http.test.ts` | Verification support | Covers local API persistence, root scoping, and invalid config recovery. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers visible resize, collapse/expand, reload persistence, Settings access while collapsed, compact mobile controls, selected-note title scale, and no horizontal overflow. |
| `README.md` | Supporting | Documents root-scoped sidebar layout state under `.dashboard/config.json`. |
| `CHANGELOG.md` | Supporting | Records the user-visible workbench layout behavior under `Unreleased` / `Added`. |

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
| R1, R2, R4 | `tests/e2e/dashboard-fixture.spec.ts` - `resizes, collapses, expands, and reloads both workbench sidebars` | Pointer-drag resizing changes both sidebars, keyboard resizing reaches safe bounds, both sidebars collapse and expand independently, the Settings gear stays reachable while the left sidebar is collapsed, saved collapsed states reload, expanded sidebars restore saved widths, and the page has no horizontal overflow while collapsed. | Passing |
| R4-S3, R4-S4 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps sidebar controls and note title usable on narrow viewports` | Narrow viewports keep the file browser compact, preserve 44px sidebar/tree touch targets, keep the selected-note title at workbench scale, and avoid horizontal overflow. | Passing |
| R1-R4 | `pnpm --filter @dashboard/vault-core test -- --runInBand`; `pnpm --filter @dashboard/server test -- --runInBand`; `pnpm typecheck` | Focused unit/API tests and all package TypeScript checks pass for the config, route, and UI contracts. | Passing |

#### Verification Gaps

- Taylor manual UI confirmation is pending for resize handle feel, collapsed rail orientation, and the practical default width bounds.

#### Story Notes

- Sidebar layout state is optional Dashboard app config. The SQLite index remains disposable and is not involved in this Story.
- Narrow viewport behavior keeps the existing responsive shell authority: the right sidebar can still be hidden by media queries even when saved layout says it is expanded.
- Collapsing a sidebar hides content without disabling the underlying feature state. File browsing, Properties, Settings, and Pi chat remain available again when the relevant sidebar is expanded.

## Cross-Story Concerns
- **Source fidelity:** raw Markdown, YAML frontmatter, wiki links, embeds, Dataview/query blocks, and task syntax must remain inspectable and preserved when editing or saving.
- **Vault safety:** reads and writes must stay scoped to the active local directory; real-vault writes remain opt-in.
- **Write clarity:** read-only/read-write mode must remain discoverable in Settings, and saving must be a visible user action rather than an implicit side effect.
- **Draft safety:** file selection, refresh, directory changes, mode switches, and save failures must not silently discard unsaved edits.
- **Accessibility:** directory navigation, mode switching, editing, save actions, status messages, and recovery paths should remain keyboard-accessible and screen-reader understandable.
- **Public-safe docs:** this Epic may reference the private PRD path, but should only summarize product direction that is safe to keep in the app repository.

## Open Decisions
- None recorded.

## Completion Criteria
- Stories in this Epic are verified through user acceptance.
- Deferred Scope is explicitly accepted as outside this Epic outcome.
- Cross-story concerns have no unresolved blockers.
- The Epic Description and Outcome accurately reflect the verified Stories.
- The core editing loop remains local-first, source-preserving, and explicit about write behavior.

## Notes
### Migration Notes

- This file replaces the migration-era flat Epic file at `docs/epics/DASH-E001-basic-markdown-file-editing.md`.
- The embedded Stories replace legacy standalone Story files under `docs/stories/`.
- `DASH-002` and `DASH-003` remain `verified` because their prior acceptance evidence is preserved.
- `DASH-001` is revised back to `implemented` because its visible entry path moved from the persistent sidebar Active Directory panel into Settings.
- `DASH-004` and `DASH-005` remain `implemented` because automated verification evidence is preserved but Taylor acceptance is still pending.
- `DASH-006` and `DASH-007` remain `implemented` until Taylor acceptance and normal SDD review/closeout decide whether to mark them verified.
- Search/filtering and plugin architecture are important Dashboard directions, but they should be separate Stories or Epics rather than completion blockers for the core Markdown editing journey.
