---
id: DASH-E001
status: active
created: 2026-06-12
modified: 2026-07-18
last_verified: 2026-07-18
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

A user chooses a local Markdown directory, browses its Markdown files, opens and revisits notes through URL-backed browser history, switches between Source and source-preserving Rendered Live Preview over one exact Markdown document, edits and renames notes safely, relies on guarded versioned autosave with explicit keyboard flush and recovery, and adjusts the workbench without losing Markdown source fidelity.

## Outcome

Users can complete the foundational Markdown editing loop in Dashboard while preserving the local directory as the source of truth and keeping writes versioned, scoped, recoverable, and safe.

## Current Scope

This Epic covers selecting an active directory from Settings, navigating Markdown files through the tree, search, deterministic complete-note wikilinks, URL restoration, and browser Back/Forward, adjusting the left navigation and right context sidebars, switching between Source and source-preserving Rendered presentation over one exact Markdown document, editing note content, protecting dirty drafts, renaming the selected note, conflict-safely autosaving through the versioned local API when write mode is enabled, storing Dashboard state under the active root, and maintaining the disposable local index that supports current note state.

Typed metadata display and editing belong to `DASH-E002`. Search, relations, and discovery belong to `DASH-E003`. Core Plugin and LLM-assisted workflows belong to `DASH-E004`.

## Deferred Scope

- File creation, move, delete, folder rename, bulk rename, and broader file-management workflows beyond selected-note filename rename.
- Typed metadata display and editing, note-type definitions, schema validation, and other structured metadata behavior belong to `DASH-E002`.
- Broader indexed discovery, backlinks, typed relations, filters, facets, semantic retrieval, wikilink authoring/autocomplete, embeds, and heading/block scrolling belong to `DASH-E003`; DASH-004 retains only deterministic navigation for existing complete note wikilinks.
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
| DASH-001 | implemented | Choose Markdown Directory in UI | 2026-07-18 | Revised so active-directory visibility and directory changing live in Settings; startup falls back to the repository fixture in read-only mode; URL/root isolation is independently reviewed. |
| DASH-002 | implemented | Browse Markdown Files as Directory Tree | 2026-07-18 | URL-backed selection, cross-platform deep-link restoration, guarded Browser Back/Forward, and reload-safe root isolation are implemented; the manual walkthrough is an accepted gap. |
| DASH-004 | implemented | Edit In Source And Rendered Markdown | 2026-07-17 | Persistent parser-backed Source/Rendered editor, background-parser refresh, deterministic complete-note wikilinks, and source-preserving GFM table presentation are implemented; the representative owner comparison is an accepted gap. |
| DASH-005 | implemented | Edit With Conflict-Safe Autosave | 2026-07-17 | Versioned authority, guarded single-flight autosave, keyboard flush, recovery, internal history guards, and dirty outer-history confirmation are independently reviewed. |
| DASH-006 | implemented | Rename Note From Title | 2026-07-17 | Rename is a primary action and Cancel is a secondary action; successful URL replacement is independently reviewed. |
| DASH-007 | implemented | Store Dashboard App State Under Root | 2026-07-18 | Root-scoped config/index state, non-creating read-only config reads, permitted disposable search initialization, portable defaults, and active-root switching are verified. |
| DASH-008 | implemented | Keep Dashboard Index Current | 2026-07-18 | Writable startup, serialized mutation/reconciliation, case-only rename repair, and root-bound watcher batches are verified. |
| DASH-010 | implemented | Open Settings Panel | 2026-07-18 | Settings exposes active-root state and keeps directory, plugin, and layout changes bound to the root the user opened. |
| DASH-012 | implemented | Adjustable Workbench Sidebars | 2026-07-18 | Left/right resize, collapse/expand, opened-root-bound persistence, responsive overlays, and single anchored tablet dismissal controls. |

## Stories

### Story DASH-001: Choose Markdown Directory in UI

Status: implemented
Created: 2026-06-11
Modified: 2026-07-18
Last verified: 2026-07-18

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
- AND replaces any selected-note URL identity from the previous root before resolving the new root's inventory
- AND read-only/read-write mode remains available in Settings and unchanged.

##### Requirement R3: Invalid Directory Recovery

The system SHALL reject invalid, missing, unreadable, or non-directory selections with a visible error while preserving the previously active directory.

###### Scenario R3-S1: Removed Directory Fails Safe

- WHEN the user confirms a browsed directory that no longer exists
- THEN the modal shows a visible filesystem error
- AND the error remains identifiable through text and boundary treatment rather than color alone
- AND the previously active directory remains active
- AND the previously selected note URL remains unchanged
- AND the previously loaded Markdown content remains visible.

###### Scenario R3-S2: Server Rejects Invalid Root

- WHEN the local API receives an invalid active-root request
- THEN it returns an error
- AND it keeps the previous active root
- AND the previously selected note URL remains unchanged.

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

###### Scenario R4-S3: Stale Client Cannot Redirect A Source Operation

- WHEN another browser tab changes the process-global active directory after a note was opened
- THEN source reload, autosave, and title rename requests from the stale tab remain bound to the directory root that was opened
- AND the local API rejects a root mismatch without reading, writing, renaming, or indexing a same-path note under the newly active root.

##### Requirement R5: Safe Startup Defaults

The system SHALL use a portable repository fixture and read-only mode when startup configuration is absent, while allowing an explicit configured root and write-mode opt-in.

###### Scenario R5-S1: Unconfigured Startup Is Fixture-Scoped And Read-Only

- WHEN Dashboard starts without `DASHBOARD_VAULT_PATH` or `DASHBOARD_READONLY`
- THEN the active root is the repository fixture vault
- AND write mode is disabled.

###### Scenario R5-S2: Write Mode Requires Explicit Opt-In

- WHEN Dashboard starts with `DASHBOARD_READONLY=false`
- THEN write mode is enabled
- AND the configured root remains authoritative when `DASHBOARD_VAULT_PATH` is supplied.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/server/src/http.ts` | Primary support | Recheck when `GET /api/directories/browse`, active root switching, or note read/write endpoints change. |
| `apps/server/src/config.ts` | Supporting | Defaults startup to the portable repository fixture while preserving explicit root and read-only/read-write environment configuration. |
| `apps/server/src/config.test.ts` | Verification support | Recheck when startup root or read-only/read-write defaults change. |
| `packages/vault-core/src/index.ts` | Primary support | Recheck when directory browsing, local directory validation, path normalization, Markdown listing, or root-scoped read/write behavior changes. |
| `apps/server/src/http.test.ts` | Verification support | Recheck when API tests for directory listing, invalid directory handling, or active root switching change. |
| `packages/vault-core/src/index.test.ts` | Verification support | Recheck when directory validation, one-level browsing, Markdown eligibility, or Markdown-only file surfacing tests change. |
| `apps/web/src/App.tsx` | Primary | Recheck when Settings, the modal directory browser, confirm/cancel behavior, active directory state, opaque history root epochs, URL canonicalization, or reload behavior changes. |
| `apps/web/src/browserHistory.ts` | Supporting | Preserves a session-global owned-entry index across root-epoch replacement so old-root Back/Forward can be guarded without rebinding its relative path. |
| `apps/web/src/styles.css` | Supporting | Recheck when Settings layout, modal layout, directory rows, path breadcrumbs, focus states, or validation states change. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Exercise ready, no-selection, read-only, and unavailable Settings/control states through fixture-only public APIs. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R4-S1 | `apps/server/src/http.test.ts` - `switches the active vault root after validating the path` | A valid submitted vault root becomes active and note listing reads from the new root. | Passing |
| R5-S1 | `apps/server/src/config.test.ts` - `defaults to the portable fixture vault in read-only mode` | Starting without explicit configuration uses the repository fixture rather than a private machine path and disables writes. | Passing via `pnpm --filter @dashboard/server test` |
| R5-S2 | `apps/server/src/config.test.ts` - `enables write mode only when explicitly requested` | Startup enables writes only for the documented explicit `DASHBOARD_READONLY=false` setting. | Passing via `pnpm --filter @dashboard/server test` |
| R3-S2 | `apps/server/src/http.test.ts` - `rejects invalid vault roots without changing the active vault` | Invalid submitted roots return an error and preserve the previous active root. | Passing |
| R4-S2 | `apps/server/src/http.test.ts` - `keeps read-only mode unchanged when switching vaults` | Runtime vault switching does not change write safety mode. | Passing |
| R4-S3 | `apps/server/src/http.test.ts` - `DASH-005 R3-S10 binds stale-client reads, writes, and renames to the opened vault root`; write E2E stale-tab case | Identical note paths and content versions in two roots cannot redirect a stale read, autosave, or rename after another client switches the active root. | Passing via `pnpm test` and `pnpm test:e2e:write` |
| R3-S2, R4 | `packages/vault-core/src/index.test.ts` - vault root validation cases | Vault root validation accepts an existing directory and rejects missing paths or files. | Passing |
| R2, R3 | `packages/vault-core/src/index.test.ts` - directory browsing cases | One-level browsing returns child directories and files with parent path, absolute paths, Markdown eligibility, directory-first sorting, non-recursive behavior, and invalid/unreadable root rejection. | Passing |
| R2, R3 | `apps/server/src/http.test.ts` - directory browser API cases | `GET /api/directories/browse?path=...` returns entries for valid directories, rejects missing or invalid paths with 400 errors, and does not change the active root while browsing. | Passing |
| R1-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `opens settings with local app state and closes back to the gear` | Settings shows the active directory path and read-only mode before selecting a note. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R2-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `opens and closes the directory chooser safely` | The user can open the `Choose Directory` modal from Settings, inspect the current directory and counts, cancel safely, and return focus to the Settings gear. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R2-S3, R4-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `changes active directory from settings and refreshes settings paths` | A confirmed directory switch from Settings reloads note state and summary from the new root. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R2-S3, R3-S1, R3-S2 | Root-switch, external-root-change, and old-root draft-guard E2E in `tests/e2e/dashboard-fixture.spec.ts` | Successful root changes replace the URL, prior-root entries cannot read or rebind a same-relative path under the new root, and a failed new-root draft is guarded before old-root traversal. | Passing via read-only and write Playwright suites |
| R2-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when refreshing or changing directory` | A directory change request is guarded when unsaved edits exist, and keeping edits preserves the current draft. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R2-S3 | Manual `/` - choose a sibling temp directory through the modal browser | The user can confirm a sibling local directory and see active directory, Markdown list, note counter, selected editor state, and read-only mode reload from that directory. | Passing |
| R2-S1, R2-S2 | Manual `/` - cancel after browsing away from the active directory | Cancel closes the modal, restores focus to Choose, keeps the active directory unchanged, and keeps loaded Markdown content visible. | Passing |
| R3-S1 | Manual `/` - confirm a browsed directory that was removed before activation | The modal shows a visible filesystem error, stays open for correction, keeps the active directory unchanged, and preserves loaded Markdown content. | Passing |
| R1-S1 | `apps/web/src/App.stories.tsx` - `Ready`, `ReadOnly`, and `ServiceUnavailable` | Production Settings entry and workbench status surfaces retain accessible labels and visible read-only/unavailable presentation without changing activation behavior. | Passing via `pnpm test:storybook` |

#### Verification Gaps

- The revised Settings hierarchy walkthrough is an accepted gap under Taylor's 2026-07-18 close-and-merge authorization; no manual inspection is claimed.
- Removed-directory recovery remains covered by earlier recorded manual browser evidence; add deterministic E2E if this recovery path changes again.

#### Story Notes

- Dashboard is local-first; this Story should not introduce hosted account state, telemetry, or cloud sync.
- Current implementation opens the directory browser from Settings. A native OS directory picker is out of scope for this Story.
- Historical `verified` status and `last_verified: 2026-06-12` recorded Taylor acceptance of the earlier modal directory chooser behavior before the entry point moved into Settings.

### Story DASH-002: Browse Markdown Files as Directory Tree

Status: implemented
Created: 2026-06-11
Modified: 2026-07-18
Last verified: 2026-07-18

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

##### Requirement R3: URL-Backed File Selection And Root Changes

The system SHALL represent the selected Markdown note with an encoded vault-relative URL path, create browser history for successful transitions to different notes, restore valid URL selection, and clear stale selection identity when the active directory changes.

###### Scenario R3-S1: Selecting A Nested File Loads The Note

- WHEN the user expands nested directories and selects a Markdown file
- THEN the editor loads that note's content
- AND the URL identifies the note by its encoded vault-relative Markdown path
- AND one browser-history entry is created when the note differs from the current selection
- AND the selected file row is marked current.
- AND on mobile the drawer closes so the editor becomes the active surface.

###### Scenario R3-S2: Every Note Entry Point Uses The Same URL History

- WHEN the user opens a different note from the file tree, search results, or a resolved Rendered wikilink
- THEN Dashboard uses the same vault-relative URL and browser-history behavior for every entry point.

###### Scenario R3-S3: Browser Back And Forward Restore Notes

- WHEN Dashboard-owned history contains previously opened notes and the user activates Browser Back or Forward
- THEN the corresponding note and encoded URL are restored
- AND the selected tree state, editor source identity, title, YAML, and Pi context follow that note
- AND navigation beyond Dashboard-owned entries retains the browser's normal history behavior.

###### Scenario R3-S4: Valid Note URL Restores After Reload

- WHEN Dashboard loads or reloads with a URL containing a valid note path from the active root's loaded inventory
- THEN the exact inventory note is selected after root and note-list initialization
- AND no duplicate history entry is added for that restoration.

###### Scenario R3-S5: Invalid URL Note Fails Closed

- WHEN a URL note value is absent, malformed, unsafe, missing, deleted, or not an exact member of the active root's loaded Markdown inventory
- THEN Dashboard does not issue an arbitrary note read for that value
- AND selects and canonicalizes the first inventory note when one exists
- AND otherwise replaces the URL with the canonical no-note state.

###### Scenario R3-S6: Same Note And Outer History Stay Conventional

- WHEN the user activates the already selected note
- THEN Dashboard does not create a duplicate history entry
- AND Browser Back beyond the current root epoch's Dashboard-owned entries retains normal browser behavior when the current draft is clean
- AND a dirty draft receives the browser's native leave confirmation before an outer entry can replace Dashboard.

###### Scenario R3-S7: Active Directory Change Resets Stale Navigation State

- WHEN the active local directory changes
- THEN Dashboard rebuilds the tree from the new root
- AND stale expansion or selection state from the previous root is cleared
- AND the previous root's note URL is cleared or replaced before resolving the new inventory
- AND a same-relative-path note in the new root is not selected merely because it matched the old URL
- AND an older history entry from the previous opaque root epoch is canonicalized without reading its path under the new root
- AND a full reload compares the loaded root with tab-scoped prior-root identity before resolving the URL, failing closed when that identity cannot be verified.

###### Scenario R3-S8: Note URL Preserves Local Privacy

- WHEN Dashboard represents a selected note in the browser URL or `history.state`
- THEN it stores only the encoded vault-relative Markdown path and minimal Dashboard-owned entry metadata
- AND does not expose the absolute active root, note content, source version, credentials, or a `file://` URL.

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
| `apps/web/src/App.tsx` | Primary | Renders the tree and responsive Files placement, routes tree/search/wikilink selection through URL-backed history, initializes from inventory-validated URL state, guards pop transitions, and isolates active-directory epochs. |
| `apps/web/src/browserHistory.ts` | Primary navigation policy | Parses and canonicalizes `note`, validates exact inventory membership, creates minimal Dashboard-owned history state, and plans push/replace/restore/replay behavior. |
| `apps/web/src/browserHistory.test.ts` | Verification support | Covers encoded nested paths, invalid input, exact membership, private-state exclusions, push/replace/de-duplication, owned deltas, restore/replay/cancel, stale intents, and root epochs. |
| `apps/web/src/styles.css` | Supporting | Styles tree indentation, selected/focused file rows, directory toggle states, compact sidebar layout, and touch-safe mobile drawer rows. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Exercise ready, no-selection, and search-adjacent production tree states with accessibility checks. |
| `apps/web/package.json` | Supporting | Declares the web app dependency on the browser-safe vault-core tree helper subpath. |
| `packages/vault-core/src/markdown-note-tree.ts` | Supporting | `buildMarkdownNoteTree` converts flat Markdown note paths into sorted directory and file nodes; recheck when note path normalization or tree grouping changes. |
| `packages/vault-core/src/index.ts` | Supporting | Re-exports the tree helper from the package root for existing server/test imports and skips dependency/generated directories during Markdown scans. |
| `packages/vault-core/package.json` | Supporting | Exposes the browser-safe `./markdown-note-tree` subpath used by the web app. |
| `packages/vault-core/src/index.test.ts` | Verification support | Recheck when inventory path normalization, tree grouping, sibling ordering, or Markdown-descendant-only directory behavior changes. |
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
| R3-S1, R3-S3, R3-S6 | `tests/e2e/dashboard-fixture.spec.ts` - `uses URL-backed browser history to revisit selected notes`, `protects a dirty draft before Browser Back leaves Dashboard`; `apps/web/src/browserHistory.test.ts` | Different-note selection pushes, same-note activation does not duplicate, native Back/Forward restores exact selected note/tree state, and outer traversal retains native behavior without silently discarding a dirty draft. | Passing |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - tree, search, resolved-wikilink, intermediate, and mobile selection journeys | Every supported entry point selects an exact inventory note and writes the full vault-relative note identity without changing responsive pane behavior. | Passing |
| R3-S4, R3-S5 | `tests/e2e/dashboard-fixture.spec.ts` - `restores a deep-linked note and canonicalizes unsafe URL input without reading it`; `apps/web/src/browserHistory.test.ts` | Valid nested deep links survive reload; malformed, unsafe, missing, and empty-inventory candidates canonicalize without arbitrary reads. | Passing |
| R3-S4 | `packages/vault-core/src/index.test.ts` - `normalizes Windows inventory paths to forward slashes` | Windows filesystem separators are normalized to the URL-compatible vault-relative note identity used by deep-link restoration. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R3-S7 | `tests/e2e/dashboard-fixture.spec.ts` - root-switch, mounted/reloaded external-root-change, and old-root draft-guard journeys; `apps/web/src/browserHistory.test.ts` | Root changes replace stale URL identity, preserve a session-global traversal index, reject same-path rebinding across refresh or full reload, and canonicalize old-root entries without reading them under the new root. | Passing |
| R3-S8 | `apps/web/src/browserHistory.test.ts`; `tests/e2e/dashboard-fixture.spec.ts` - deep-link history-state inspection | URL/history contain only vault-relative note identity and minimal opaque metadata, not the absolute root, source content, version, credentials, or `file://`. | Passing |
| R1, R2, R3, R4 | Browser smoke `/` with mocked nested Markdown API responses | Directory rows expand/collapse with `aria-expanded`, nested file selection loads the editor, selected ancestors remain expanded after refresh, and sibling files display alphabetically. | Passing |
| R2-S1, R2-S2, R3-S7 | Browser smoke `/` with `test/fixtures/vault` and `test/fixtures/alternate-vault` | Real fixture files render and sort correctly; Refresh preserves useful expansion; switching roots clears stale directory expansion, selection, URL identity, and root-epoch authority. | Passing |
| R2-S3 | Browser smoke `/` after selecting `Areas/Deep/Roadmap.md` | A selected file's parent directory can still be collapsed manually; collapsed `Deep` hides `Roadmap.md`, and collapsed `Areas` hides its child files. | Passing |
| R1-S2 | Manual API smoke `PUT /api/vault/root` to a representative `<vault-root>`, then `GET /api/notes` by count only | Full-vault scans skip high-churn generated/dependency directories and return note metadata without dumping the response body. | Passing |
| R1, R4 | `apps/web/src/App.stories.tsx` - `Ready` and `NoSelection` | Production file navigation and its no-notes state remain readable and accessible under the reconciled compact visual foundation. | Passing via `pnpm test:storybook` |

#### Verification Gaps

- Reconciled tree-density and selected/focused-state confirmation is an accepted gap under Taylor's 2026-07-18 close-and-merge authorization; browse behavior remains covered by automated evidence.
- Mixed-entry Back/Forward feel and focus confirmation is part of the accepted manual-walkthrough gap; no manual inspection is claimed.

#### Story Notes

- Keep the file browser scoped to Markdown notes for this Story. Browsing arbitrary local non-Markdown files remains owned by the directory chooser Story and future file-management Stories.
- User-driven left-sidebar collapse from `DASH-012` is an intentional desktop/intermediate workbench state. At or below 760px the same Files content appears in the ephemeral mobile drawer; closing or switching its tab must not reset tree selection, search, or useful expansion state.
- The web app imports `@dashboard/vault-core/markdown-note-tree` instead of the package root so browser builds do not pull Node filesystem modules into the client bundle.
- Storybook now provides in-repo production-component coverage for representative file-browser states, while fixture-scoped Playwright remains the browser-workflow evidence for tree navigation, selection, draft safety, and responsive behavior.
- Historical `verified` status from 2026-06-12 records Taylor acceptance of the directory tree behavior. Automated presentation evidence was refreshed on 2026-07-15; manual acceptance of the reconciled visuals remains the gap above.

### Story DASH-004: Edit In Source And Rendered Markdown

Status: implemented
Created: 2026-06-12
Modified: 2026-07-17
Last verified: 2026-07-17

As a user, I want one source-preserving Markdown editor with Source and Rendered modes, so that I can write comfortably in Live Preview without losing access to or fidelity of the exact Markdown document.

#### Requirements And Scenarios

##### Requirement R1: One Editor With Two Presentation Modes

The system SHALL provide one persistent CodeMirror editor over one exact Markdown draft with named `Source` and `Rendered` controls and no third preview mode.

###### Scenario R1-S1: Rendered Is The Default Writing Surface

- WHEN an eligible Markdown note is opened
- THEN one editor exposes Source and Rendered controls
- AND Rendered is active by default
- AND Source remains immediately available as a first-class exact-source mode
- AND Rendered remains source-preserving Live Preview rather than a separate WYSIWYG or lossy document.

###### Scenario R1-S2: No Selection Uses One Honest Empty State

- WHEN no Markdown note is selected
- THEN Dashboard shows one clear no-note-selected editor state
- AND does not mount or retain a second Markdown renderer solely for that state.

##### Requirement R2: Source-Preserving Source Mode

The system SHALL keep the exact loaded and edited Markdown document canonical in both modes, including YAML frontmatter, wiki links, embeds, Dataview blocks, task syntax, line endings, and unsupported extension syntax.

###### Scenario R2-S1: Obsidian Syntax Remains Inspectable

- WHEN a selected note contains YAML frontmatter, wiki-link syntax, embed syntax, task syntax, or Dataview fenced code
- THEN Source mode keeps that source text inspectable
- AND Rendered does not remove or normalize access to exact source.

###### Scenario R2-S2: Mode Round Trip Preserves Exact Source

- WHEN the user edits in either mode and switches Rendered -> Source -> Rendered
- THEN the underlying Markdown text remains byte-for-byte equivalent to the current draft
- AND a local edit preserves every untouched CRLF, CR, LF, or mixed source separator while newly inserted line breaks follow the adjacent source separator
- AND the mode switch does not invoke a document change, save, reload, or external service.

##### Requirement R3: Source-Preserving Rendered Presentation

The system SHALL visually interpret supported Markdown syntax-tree constructs and the deliberately supported complete-note wikilink extension away from the caret while keeping the exact source directly editable.

###### Scenario R3-S1: Supported Markdown Renders Readably In Place

- WHEN Rendered displays headings, emphasis, strong text, inline or fenced code, ordinary links, blockquotes, horizontal rules, ordered or unordered lists, or task lists
- THEN those constructs receive readable typography, spacing, markers, or code treatment
- AND Setext headings, nested emphasis plus strong text, and task markers with or without trailing item text retain the same readable treatment
- AND their source remains in the same CodeMirror document.

###### Scenario R3-S2: Active Lines Reveal Exact Syntax

- WHEN the focused editor's caret or any selection intersects a line in Rendered
- THEN every intersected line reveals its exact Markdown delimiters and markers
- AND activating either line of a Setext heading reveals both its text and underline source
- AND moving the caret or selection changes presentation only
- AND when focus leaves the editor, the retained caret or selection no longer keeps that source literal, so the line returns to its readable presentation without changing the draft or selection.

###### Scenario R3-S3: List And Task Markers Restore Source

- WHEN an ordered, unordered, or task-list line is away from the caret
- THEN Rendered presents a readable bullet, number, or task marker
- AND activating that line restores its exact source marker, including the original list delimiter and `[ ]` or `[x]` text.

###### Scenario R3-S4: Remaining Unsupported Syntax Remains Literal

- WHEN a note contains embeds, callouts, Dataview or plugin blocks, HTML, diagrams, unknown syntax, an incomplete wikilink, or a same-note heading/block wikilink
- THEN Rendered leaves that unsupported syntax literal and editable
- AND partial parser matches do not hide or reinterpret it as supported Markdown
- AND an incomplete wiki-link or embed opener remains literal through the end of its line.

###### Scenario R3-S5: Background Parser Advancement Refreshes Presentation

- WHEN CodeMirror's background Markdown parser advances its syntax tree without a document, selection, or viewport change
- THEN Rendered recomputes the affected visible-range decorations from the newer tree
- AND exact source, history, selection, focus, and scroll remain unchanged.

###### Scenario R3-S6: Complete Note Wikilinks Open Deterministic Targets

- WHEN Rendered shows a complete non-embed `[[Target]]` or `[[Target|Alias]]` away from the active line
- THEN it presents the target or alias as an accessible keyboard- and pointer-activatable note action while the exact token remains canonical and returns when its line is active
- AND activation opens an exact normalized qualified vault-relative target path containing `/`, accepting an optional case-insensitive `.md` extension, or a unique unqualified filename-stem match from the loaded note inventory regardless of that note's `.md` extension casing
- AND an unqualified target stays ambiguous when duplicate stems exist even if one duplicate is at the vault root
- AND a cross-note heading or block fragment opens only the target note without scrolling within it
- AND missing or ambiguous targets remain unavailable and never navigate by guess
- AND activation does not itself mutate source, history, dirty state, or autosave state.

###### Scenario R3-S7: Valid GFM Tables Render Readably In Place

- WHEN Source or Rendered displays a valid GFM pipe table
- THEN Source keeps the complete literal table syntax
- AND Rendered presents header and body rows away from the caret as a consistent aligned grid
- AND delimiter-declared left, center, and right alignment is reflected in the corresponding cells
- AND the exact table source remains in the same CodeMirror document.

###### Scenario R3-S8: Active Table Rows Reveal Exact Source

- WHEN the focused editor's caret or any selection intersects a table header, delimiter, or body row in Rendered
- THEN the whole intersected logical row reveals its exact pipes, escapes, inline markers, delimiter text, and alignment markers
- AND moving focus outside the editor restores the readable row presentation without moving the caret or changing the retained selection
- AND switching modes, selecting the document, editing, autosaving, reloading, or resolving a conflict does not create a second representation or change the canonical draft.

###### Scenario R3-S9: Table Edges Preserve Parser-Owned Meaning

- WHEN a valid table contains escaped pipes, empty cells, supported inline Markdown, omitted trailing cells, excess cells, or parser-valid blockquote or list containers
- THEN Rendered presents an escaped pipe as a literal visual pipe while retaining its exact escape source, parser-owned table validity and alignment, bounded Dashboard-aware logical-cell placement, and supported inline treatment for the valid cells
- AND malformed, incomplete, column-invalid, plugin-owned, or otherwise unsupported table-like syntax remains literal and editable rather than being guessed from pipe characters.

###### Scenario R3-S10: Long And Wide Tables Stay Bounded

- WHEN a long table becomes available as CodeMirror's background parser advances
- THEN newly parsed visible rows become readable without changing exact source, history, selection, focus, or scroll
- AND table projection remains bounded to visible parser-backed ranges
- AND a table wider than the approximately 800px document column scrolls inside the editor without causing page-level horizontal overflow.

###### Scenario R3-S11: Table Presentation Remains Accessible And Read-Only Safe

- WHEN a keyboard or assistive-technology user reads or edits a table in writable or read-only Dashboard at desktop, intermediate, or mobile width
- THEN the editor retains its mode-specific accessible exact-source contract, visible caret, and focus behavior
- AND presentation-only table decorations do not issue a document change or save request
- AND read-only enforcement and responsive pane behavior remain unchanged.

##### Requirement R4: Mode Continuity, Performance, And Accessibility

The system SHALL reconfigure presentation without recreating the active editor and SHALL keep long-document editing responsive and keyboard/screen-reader understandable.

###### Scenario R4-S1: Mode Switch Preserves Editor And Workbench State

- WHEN the user switches between Rendered and Source
- THEN the same CodeMirror instance preserves draft content, undo/redo history, selection, caret, focus, and scroll position
- AND dirty, saving, conflict, error, selected-note, title, YAML, and Pi-context state remain unchanged.

###### Scenario R4-S2: Long Documents Stay Responsive

- WHEN a long Markdown document is edited or its caret moves in Rendered
- THEN Dashboard decorates visible line ranges plus active selections without expanding a syntax-tree node across offscreen content
- AND does not force horizontal page overflow
- AND the approximately 800px document column and editor scrolling remain usable.

###### Scenario R4-S3: Modes Are Keyboard And Assistive-Technology Accessible

- WHEN a keyboard or assistive-technology user reaches the editor toolbar
- THEN the named mode group exposes pressed state distinct from visible focus
- AND the CodeMirror content has a mode-specific accessible name over the same source
- AND desktop, intermediate, and mobile controls remain reachable and touch-safe
- AND discrete controls retain 44px narrow targets while inline note actions keep visible underline/focus treatment and the standard inline-text target exception so adjacent source-backed lines do not receive overlapping hit areas.

###### Scenario R4-S4: Mode State Is Local Only

- WHEN the user switches editor modes
- THEN mode state remains local UI state
- AND note content is not sent to an external service.

###### Scenario R4-S5: Editor Metrics Match The Accepted Baseline

- WHEN Source or Rendered is shown at desktop, intermediate, or mobile width
- THEN typography, content and line padding, wrapping, gutter treatment, list marker tracks, heading scale, paragraph rhythm, code styling, and the inclusive 800px maximum measure match the Coordinator-derived metric baseline recorded by the active Change where Dashboard context permits
- AND Source resolves to an effective CodeMirror content line-height of `1.4` while Rendered retains `1.68`
- AND the selected-note title, rename controls, metadata, and editor toolbar align with the actual CodeMirror text column rather than the line-number/fold gutter
- AND the editor remains borderless, transparent, non-overflowing, and touch-safe.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Primary parent boundary | Owns selected-note identity, exact draft, autosave/conflict state, title/YAML/Pi context, parent-injected flush/retry/reload commands, note-inventory wikilink resolution, guarded opening of resolved paths, and application of the editor-reported text inset to selected-note header geometry. |
| `apps/web/src/MarkdownEditor.tsx` | Primary editor surface | Owns one persistent CodeMirror view, Source/Rendered compartment reconfiguration, visible-range decorations, non-atomic source-backed table-row presentation, focus-scoped active-line/table-row reveal, focus/parser-progress refresh, accessible wikilink/table source, toolbar semantics, live text-inset measurement, and keyboard dispatch without transport authority. |
| `apps/web/src/wikilinks.ts` | Primary pure helper | Parses bounded complete-note tokens and resolves only exact qualified paths or unique case-sensitive filename stems from parent-loaded inventory, treating the optional final `.md` extension case-insensitively. |
| `apps/web/src/markdownSource.ts` | Primary source-fidelity helper | Applies normalized CodeMirror changes to exact source strings while retaining untouched LF, CRLF, CR, and mixed separators. |
| `apps/web/package.json` | Supporting | Owns the direct `@lezer/markdown` dependency used by the shared production/test GFM table parser configuration. |
| `apps/web/src/markdownPresentation.ts` | Primary presentation helper | Defines the shared GFM parser extension and projects supported Markdown, complete-note wikilinks, parser-validated rows/alignment, and bounded Dashboard-aware logical cells while guarding frontmatter, code, HTML, over-budget rows, and unsupported Obsidian/plugin syntax. |
| `apps/web/src/styles.css` | Supporting | Provides the integrated toolbar and Coordinator-derived editor typography, markers, focus, row-widget-owned borderless table tracks, editor-local wide-table overflow, long-document/responsive treatment, and button grammar. |
| `apps/web/src/markdownSource.test.ts` | Verification support | Covers small edits and inserted lines across CRLF, CR, LF, and mixed source separators. |
| `apps/web/src/wikilinks.test.ts` and `apps/web/src/markdownPresentation.test.ts` | Verification support | Cover bounded token parsing, exact/unique/ambiguous/missing resolution, syntax-tree ranges, complete-token projection, table alignment and edge cases, active reveal, literal/over-budget exclusions, background-parser advancement, and non-overlap. |
| `apps/web/src/MarkdownEditor.stories.tsx` | Verification support | Exercises Source/Rendered, flush dispatch, recovery buttons, read-only, Setext headings, nested emphasis/strong, lists/tasks, literal inline HTML, long documents, resolved/unavailable wikilinks, and valid/narrow table presentation, Source parity, focus, and overflow in Chromium with accessibility checks. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Exercise the integrated production workbench, including conflict/reload and responsive states, against deterministic API fixtures. |
| `test/fixtures/vault/Table-Fixtures.md` and `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Prove Rendered default, Source exactness, CRLF and table autosave fidelity, one editor DOM, focus/selection/scroll/undo continuity, Setext/nested/list/HTML/table presentation, resolved/unavailable wikilinks, guarded clean/dirty navigation, exact metrics, malformed/over-budget fallback, and responsive editor-local overflow/accessibility. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1, R1-S2 | `apps/web/src/MarkdownEditor.stories.tsx` (`RenderedAndSource`); `tests/e2e/dashboard-fixture.spec.ts` - `opens one source-preserving editor in Rendered mode by default` | Rendered opens by default over one editor, Source remains available, labels are consistent, and no second renderer exists for empty state. | Passing |
| R2-S1, R2-S2 | `apps/web/src/MarkdownEditor.stories.tsx`; `apps/web/src/markdownSource.test.ts`; exact-source and CRLF journeys in `tests/e2e/dashboard-fixture.spec.ts` | Editable YAML, wiki/embed/task/Dataview source remains exact across mode round trips; untouched CRLF, CR, LF, and mixed separators survive edits, and a CRLF file remains CRLF after autosave. | Passing |
| R3-S1 through R3-S4 | `apps/web/src/markdownPresentation.test.ts`; `apps/web/src/MarkdownEditor.stories.tsx` (`RenderedListsAndTasks`, `RenderedReprojectsAfterEditorBlur`); presentation journeys in `tests/e2e/dashboard-fixture.spec.ts` | Parser-backed ATX/Setext presentation, nested emphasis/strong computed styling, exact text and empty task markers, focused active-line source reveal, blur-triggered readable reprojection, and literal frontmatter/inline HTML/unsupported syntax including incomplete wiki/embed openers. | Passing |
| R3-S5 | `apps/web/src/markdownEditorLifecycle.test.ts` - `refreshes decorations when background parsing advances without another editor update`; `apps/web/src/MarkdownEditor.stories.tsx` (`BackgroundParserProgress`) | The production ViewPlugin observes real background parser advancement and refreshes visible decorations without document, selection, or viewport input. | Passing |
| R3-S6 | `apps/web/src/wikilinks.test.ts`; `apps/web/src/markdownPresentation.test.ts`; `apps/web/src/MarkdownEditor.stories.tsx` (`WikilinkNavigation`); clean/dirty/in-flight wikilink journeys in `tests/e2e/dashboard-fixture.spec.ts` | Exact and unique targets resolve without guessing across case-insensitive `.md` extension forms; alias, focus, pointer, Enter, missing/ambiguous state, active-line source reveal, responsive geometry, and guarded transitions preserve the canonical draft. | Passing |
| R3-S7 | `apps/web/src/markdownPresentation.test.ts`, `apps/web/src/MarkdownEditor.stories.tsx` (`RenderedTables`), and `tests/e2e/dashboard-fixture.spec.ts` production bounding-box assertions | Parser-valid rows retain declared alignment; header/body cells share one compact baseline and aligned starts, fixed 8rem tracks avoid unnecessary expansion, and each source-backed widget occupies exactly one CodeMirror line box with zero buffer-created row gaps. | Passing |
| R3-S8 | `apps/web/src/markdownPresentation.test.ts`, `apps/web/src/MarkdownEditor.stories.tsx` (`RenderedReprojectsAfterEditorBlur`, `RenderedTables`), and read-only/write table assertions in `tests/e2e/dashboard-fixture.spec.ts` | Source and focused active header, delimiter, body, or selected rows expose exact canonical Markdown; moving focus outside the editor restores readable presentation without changing selection or source; mode changes issue no save, and guarded autosave persists exact table source. | Passing; focus/blur source-reveal regression coverage retained during remediation |
| R3-S9 | `apps/web/src/markdownPresentation.test.ts`, `apps/web/src/MarkdownEditor.stories.tsx` (`RenderedTables`), and `tests/e2e/dashboard-fixture.spec.ts` (`renders valid GFM tables without changing read-only source or issuing writes`) | Escaped pipes visually read as literal pipes while exact source remains escaped; complete wikilink alias pipes remain cell content; later and empty cells retain their declared columns and activation targets; incomplete/plugin/over-budget rows remain literal. | Passing |
| R3-S10 | `apps/web/src/markdownEditorLifecycle.test.ts`, `apps/web/src/MarkdownEditor.stories.tsx` (`RenderedTableNarrowOverflow`), and long/wide assertions in `tests/e2e/dashboard-fixture.spec.ts` | Late visible rows project within bounded work; all 12 wide cells exist and the final header/body cells are reachable by editor-local scrolling at desktop, intermediate, and mobile widths without widening the page. | Passing |
| R3-S11 | `apps/web/src/MarkdownEditor.stories.tsx` interaction/accessibility assertions and responsive read-only/write journeys in `tests/e2e/dashboard-fixture.spec.ts` | Named exact-source row groups, focus/caret reveal after shifted edits, empty-cell pointer activation, read-only zero writes, responsive geometry, and versioned write protections remain coherent. | Passing |
| R4-S1 | `keeps the same focused editor, draft, selection, scroll, and undo history across modes` | The same CodeMirror DOM retains focus, selection, scroll, draft, and undo history across compartment reconfiguration. | Passing via `pnpm test:e2e` |
| R4-S2 | `apps/web/src/MarkdownEditor.stories.tsx` (`LongSource`); `apps/web/src/markdownPresentation.test.ts`; responsive journeys in `tests/e2e/dashboard-fixture.spec.ts` | Long source remains usable in the centered 800px column; projection clips syntax-tree nodes to visible line bounds without horizontal page overflow. | Passing |
| R4-S3, R4-S4 | `apps/web/src/MarkdownEditor.stories.tsx`; mode-continuity and visual-foundation journeys in `tests/e2e/dashboard-fixture.spec.ts` | Named pressed-state controls, mode-specific editor labels, keyboard focus, semantic page/editor landmarks, skip navigation, and local-only mode switching remain accessible. | Passing |
| R4-S5 | `apps/web/src/MarkdownEditor.stories.tsx` (`RenderedAndSource`); `tests/e2e/dashboard-fixture.spec.ts` - `applies the bundled visual foundation, keyboard focus, and reduced motion` | Source resolves to the Coordinator-effective `1.4`, Rendered remains `1.68`, gutter/segmented-control/wrapping/inclusive 800px metrics remain exact, and title/actions/metadata/toolbar share the live text-column inset across desktop, intermediate, and mobile widths. | Passing; manual comparison accepted as an unperformed gap |

#### Verification Gaps

- Representative manual comparison against Coordinator is an accepted gap; automated source-preservation and presentation evidence remains authoritative for this release.

#### Story Notes

- This Story does not add a third preview, WYSIWYG conversion, click-to-toggle tasks, or full Obsidian semantic rendering.
- Rendered is Dashboard's default writing surface; Source remains polished and first-class. Both are presentation modes over one canonical document.
- The active Change selects CodeMirror's Markdown syntax tree for supported constructs plus bounded lexical helpers for task markers, complete-note wikilink tokens, and unsupported-syntax guards, not a growing general regex renderer.
- `DASH-005` owns autosave, keyboard flush, conflict/retry/reload recovery, and write authority; this Story owns presentation and editor-state continuity.

### Story DASH-005: Edit With Conflict-Safe Autosave

Status: implemented
Created: 2026-06-12
Modified: 2026-07-16
Last verified: 2026-07-17

As a user, I want my exact Markdown draft saved automatically with external-edit protection and explicit recovery, so that local notes stay current without interrupting writing or silently overwriting canonical changes.

#### Requirements And Scenarios

##### Requirement R1: Source-Preserving Editing

The system SHALL let the user edit the selected note's one exact Markdown draft in Source and Rendered while preserving content and editor state across presentation changes.

###### Scenario R1-S1: Source Edit Preserves Markdown Source

- WHEN a Markdown note is selected in Source mode
- THEN the user can type and edit exact Markdown source
- AND YAML frontmatter, wiki links, embeds, Dataview blocks, and task checkbox syntax remain editable as source.

###### Scenario R1-S2: Rendered Edit Preserves Exact Source

- WHEN the user edits Markdown in Rendered
- THEN the editor presents source-preserving readable affordances while editing
- AND switching to Source preserves the exact underlying Markdown draft and undo history.

###### Scenario R1-S3: Mode Switch Does Not Flush

- WHEN the user switches between Source and Rendered
- THEN Dashboard preserves the current draft
- AND the mode change alone does not start, flush, cancel, or retry a note write.

##### Requirement R2: Guarded Autosave Flow

The system SHALL debounce eligible note writes approximately 750ms after the latest edit, permit at most one request in flight per source, preserve newer dirty generations, and update the saved baseline only from a successful versioned local API response.

###### Scenario R2-S1: Latest Edit Resets The Autosave Debounce

- WHEN the user changes an eligible writable selected-note draft
- THEN Dashboard marks it dirty and schedules one save approximately 750ms after the latest edit
- AND another edit before the deadline replaces the pending deadline rather than issuing an earlier write.

###### Scenario R2-S2: Keyboard Save Flushes Pending Work

- WHEN an eligible dirty note has editor focus and the user presses `Cmd+S` or `Ctrl+S`
- THEN Dashboard prevents the browser save dialog and immediately flushes the latest pending draft through the same guarded operation
- AND if a save is already in flight the latest generation is queued for immediate follow-up instead of starting concurrently.

###### Scenario R2-S3: Editing During A Save Queues The Newer Draft

- WHEN a versioned save is in flight and the user continues editing the same source
- THEN the in-flight response may advance the saved baseline and expected version only for its captured generation
- AND the newer draft remains visible and dirty
- AND exactly one follow-up save is queued after the active request settles and the latest debounce requirement is satisfied.

###### Scenario R2-S4: Successful Autosave Preserves Workbench State

- WHEN the latest dirty generation saves successfully
- THEN the local API returns the exact submitted content paired with its exact-content version
- AND that returned version becomes authoritative, the matching baseline becomes clean, and saved content remains visible after reload
- AND selected file, title, YAML properties, Source/Rendered mode, Pi context, caret, focus, and scroll remain coherent.

###### Scenario R2-S5: Toolbar Uses Restrained Status Without A Save Button

- WHEN the editor is clean, dirty/pending, saving, saved, read-only, unavailable, conflicted, or failed
- THEN the toolbar communicates only the concise state and contextually valid Retry or Reload recovery through text plus non-color treatment
- AND no normal Save button is shown
- AND primary, secondary, segmented, focus, and narrow-screen target treatments follow the accepted Coordinator-derived button grammar.
- AND Retry uses borderless filled Deep Steel Blue with a white foreground while Reload source uses a restrained borderless surface.

##### Requirement R3: Write Safety And Recovery

The system SHALL block unsafe writes, preserve unsaved drafts on failures, and avoid silently discarding edits.

###### Scenario R3-S1: Read-Only Mode Blocks Autosave

- WHEN the server is read-only and the draft changes locally
- THEN Dashboard blocks the write before a note write request occurs
- AND shows a clear, non-color-only read-only message
- AND keeps the local draft visible.

###### Scenario R3-S2: Save Failure Pauses Until Explicit Retry

- WHEN a local API save fails
- THEN Dashboard leaves the draft visible
- AND stops automatic retry and queued timers for that source
- AND shows a persistent recoverable error with an explicit `Retry` action
- AND Retry submits the latest eligible draft through the same single-flight versioned operation
- AND if a confirmed source reload fails, later draft edits retain the durable reload recovery instead of replacing it with an unsafe save retry
- AND retrying that reload requires a fresh discard confirmation for the latest draft before canonical source can replace it.

###### Scenario R3-S3: Note Selection And Browser History Flush Or Protect The Draft

- WHEN the user selects another note from the file tree, search results, a Rendered wikilink, or Browser Back/Forward while the current source has dirty autosave work
- THEN Dashboard flushes and waits when the draft is writable and valid, then proceeds after success
- AND conflict, failure, read-only, unavailable, or invalid state retains the existing confirmed-discard guard
- AND cancel preserves the original source and draft.

###### Scenario R3-S4: Refresh Or Directory Change Flushes Or Protects The Draft

- WHEN the user refreshes the directory or changes the active directory while dirty autosave work exists
- THEN Dashboard flushes and waits when safe or retains the confirmed-discard guard when saving is blocked or fails
- AND preserves the source and draft when the user cancels.

###### Scenario R3-S5: External Edit Produces A Recoverable Conflict

- WHEN the canonical note changes after Dashboard opens its source version and autosave or keyboard flush submits a local draft
- THEN the local API rejects the stale write with a version conflict
- AND Dashboard retains the exact local draft, editor mode, undo history, selection, caret, focus, scroll, dirty state, title, YAML, and Pi context
- AND stale overwrite is unavailable.

###### Scenario R3-S6: Conflict Reload Requires Explicit Draft Discard

- WHEN a conflict offers `Reload source` while the local draft is dirty
- THEN Dashboard asks for explicit confirmation before discarding the draft
- AND cancel leaves the draft and conflict state unchanged
- AND confirmation reloads canonical content, baseline, and version together and clears the conflict/error state.

###### Scenario R3-S7: Dirty Rename Retains Autosave And Conflict Protection

- WHEN the selected note is renamed while its local draft is dirty
- THEN Dashboard waits for the active save or uses the existing guard when the draft cannot be flushed
- AND preserves coherent source identity and the draft's authoritative expected version across the accepted path change
- AND a canonical external edit still causes the next save to conflict rather than becoming silently overwritable.

###### Scenario R3-S8: Invalid Or Unavailable Source Does Not Autosave

- WHEN no note is selected or the selected source is loading, invalid, unavailable, conflicted, failed, or otherwise ineligible for writing
- THEN Dashboard issues no autosave request
- AND retains any local draft and exposes only the recovery action valid for that state.

###### Scenario R3-S9: Late Async Response Cannot Cross Sources

- WHEN navigation or source replacement completes while an earlier note read or save response is still pending or queued
- THEN each response is reconciled only to its captured source identity and generation
- AND an obsolete note read is aborted or ignored
- AND rapid or superseded Back/Forward requests cannot project a stale URL or history entry
- AND a failed newly selected note read clears the prior source and failed selection so the same note can be retried
- AND no late response can replace the new source's draft, version, status, selection, YAML, or Pi context.

###### Scenario R3-S10: Active Root Change Cannot Redirect A Stale Save

- WHEN a note is opened from one directory root
- AND another browser tab changes the server's active root before autosave, keyboard flush, Retry, or Reload runs
- THEN the request carries the opened root alongside the captured source identity, path, generation, and version
- AND the local API returns a content-free `vault_root_conflict` instead of applying the operation to a same-path note in the newly active root
- AND an accepted root-scoped mutation already in flight settles against its captured root before the root switch can activate
- AND an old-root write, rename, plugin toggle, or layout update queued behind the root switch fails with `vault_root_conflict` before mutating either root
- AND Dashboard retains the local draft and shows a persistent active-directory conflict message.

###### Scenario R3-S11: Blocked Browser Navigation Restores And Replays Safely

- WHEN Browser Back or Forward requests a different note while autosave cannot safely complete the source transition
- THEN Dashboard restores the currently active Dashboard-owned history entry while the discard dialog is open
- AND Keep Editing preserves the source plus Back/Forward stacks without adding an entry
- AND confirmed discard replays the original history direction exactly once and adopts its destination
- AND Dashboard does not loop on its own restore or replay events.

##### Requirement R4: Local-Only Editing

The system SHALL keep editing and saving local to the selected Markdown directory and avoid sending note content to external services.

###### Scenario R4-S1: Autosave Uses Local API Only

- WHEN autosave, keyboard flush, or Retry saves a note
- THEN Dashboard writes through the local API under the active root
- AND does not send note content to an external service.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/autosaveCoordinator.ts` | Primary lifecycle policy | Owns the approximately 750ms timer, captured opened-root/source/path/version/generations, per-source single-flight/queued writes, eligibility, failure/conflict pause, Retry, transition preparation, and source-response isolation. |
| `apps/web/src/App.tsx` | Primary parent boundary | Owns selected-note projection, opened-root-bound HTTP, shared tree/search/wikilink/history transitions, restore-before-guard pop handling, confirmed one-time replay, rename/path retention, and editor-injected recovery commands. |
| `apps/web/src/browserHistory.ts` and `apps/web/src/browserHistory.test.ts` | Supporting policy and verification | Model owned pop restoration, cancel/replay, stale intent suppression, session-global indices, and opaque root epochs without transport or source authority. |
| `apps/web/src/MarkdownEditor.tsx` | Primary editor surface | Presents Source/Rendered controls, restrained autosave state, contextual Retry/Reload, and shared `Mod-s` flush dispatch without transport authority or a normal Save button. |
| `apps/web/src/styles.css` | Supporting | Provides Coordinator-derived segmented, primary/secondary, status, touch-target, typography, gutter, and responsive editor treatment. |
| `package.json` | Supporting | Provides `test:e2e:write` for isolated write-mode browser tests. |
| `playwright.config.ts`, `playwright.server.ts`, `playwright.global-setup.ts`, and `playwright.paths.ts` | Current supporting | Prepare ignored disposable read-only and write fixture workspaces, build their derived indexes before local-server startup, and keep source fixtures untouched. |
| `apps/web/src/autosaveCoordinator.test.ts`, `MarkdownEditor.stories.tsx`, `App.stories.tsx`, and `storyFixtures.ts` | Verification support | Exercise debounce/flush/single-flight/generation/recovery/source-isolation policy plus Source/Rendered, read-only, conflict/reload, failed-save Retry, and responsive production states without a real vault. |
| `apps/server/src/http.ts` | Primary HTTP boundary | Requires `expectedVersion` plus `expectedVaultRoot` for writes and renames, guards browser source reads/reloads, captures immutable request root authority, maps stale mutations/root changes to stable content-free 409 conflicts, and skips unintended index refresh. |
| `packages/vault-core/src/index.ts` | Primary filesystem boundary | Derives exact-content versions, performs serialized compare-and-save through same-directory atomic replacement, and version-checks title renames under the source-path lock while preserving existing safety checks and file mode. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers autosave persistence, keyboard flush, delayed in-flight edits, external-edit and cross-root stale-tab conflict retention, Retry/no-loop behavior, canceled/accepted reload, read-only blocking, tree/search/wikilink source transitions including clean, dirty, and in-flight cases, writable search selection, clean/dirty/version-stale rename, and exact persistence. |
| `README.md` | Supporting | Documents Source/Rendered editing, versioned autosave, conflict/Retry recovery, draft protection, and write-mode test workflows. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1 through R1-S3 | `apps/web/src/MarkdownEditor.stories.tsx`; persistent-view journey in `tests/e2e/dashboard-fixture.spec.ts` | Source/Rendered share one exact draft and history; mode switching alone does not flush. | Passing |
| R2-S1 through R2-S5 | `apps/web/src/autosaveCoordinator.test.ts`; `packages/vault-core/src/index.test.ts`; `apps/web/src/MarkdownEditor.stories.tsx`; write journeys in `tests/e2e/dashboard-fixture.spec.ts` | Approximately 750ms debounce, keyboard flush, one in-flight request, queued newer generation, exact submitted content/version pairing, baseline/version advancement, no normal Save button, restrained status, and button accessibility. | Passing |
| R3-S1, R3-S2, R3-S8 | `apps/web/src/autosaveCoordinator.test.ts`; `apps/web/src/MarkdownEditor.stories.tsx` (`ReadOnly`); read-only/failure journeys in `tests/e2e/dashboard-fixture.spec.ts` | Ineligible sources issue no autosave; save or reload failures retain the latest draft and durable valid recovery without an uncontrolled loop. | Passing |
| R3-S3, R3-S4, R3-S9 | `apps/web/src/autosaveCoordinator.test.ts`; reordered/failed/retried note-read, tree/search, and wikilink journeys in `tests/e2e/dashboard-fixture.spec.ts` | Tree, search, and Rendered wikilink selection plus refresh/directory transitions flush or wait when safe, retain discard guards when blocked, abort/ignore obsolete reads, fail closed on a newly selected read failure while permitting same-note retry, and reject cross-source late responses. | Passing |
| R3-S5, R3-S6 | `packages/vault-core/src/index.test.ts`; `apps/server/src/http.test.ts`; conflict/reload journeys in `tests/e2e/dashboard-fixture.spec.ts` | A stale write returns 409 without overwrite/index refresh, stops autosave, retains the draft, and confirmed Reload adopts canonical content/version. | Passing |
| R3-S10, R4-S1 | `apps/server/src/http.test.ts` - `DASH-005 R3-S10 binds stale-client reads, writes, and renames to the opened vault root`, `DASH-005 R3-S10 lets an active note write settle before switching roots`, `DASH-005 R3-S10 rejects old-root mutations queued behind a root switch`; `rejects a stale-tab autosave after another tab switches the active vault root @write` | Source reads, autosaves, renames, plugin config, and layout updates remain bound to their opened root; root switching is linearized with accepted mutations; identical path/content in another active root produces a content-free conflict and retains the draft without mutating either file. | Passing via `pnpm test` and `pnpm test:e2e:write` |
| R3-S7 | `tests/e2e/dashboard-fixture.spec.ts` - dirty/conflict, clean-stale, and post-flush external-edit rename journeys | Rename waits for autosave, submits the current opened version, retains coherent identity/version/path, and rejects external edits without moving the file or enabling a later stale overwrite. | Passing |
| R3-S3, R3-S9, R3-S11 | `tests/e2e/dashboard-fixture.spec.ts` - blocked Back, in-flight autosave Back, outer-history dirty guard, and failed/reloaded root guard journeys; `apps/web/src/browserHistory.test.ts` | Browser traversal restores the active entry before waiting, flushes eligible drafts, retains blocked drafts, protects outer traversal, cancels without stack mutation, replays once after discard, and ignores stale settlements. | Passing |
| R4-S1 | Full server/vault-core suites and browser request inspection | Save stays within the local API and confined vault-core boundary; no editor operation sends source externally. | Passing via `pnpm test` and Playwright |

#### Verification Gaps

- The local filesystem cannot provide a portable atomic compare-and-swap against non-cooperating external editors. Dashboard detects changes present at its final pre-replacement comparison and serializes its own save/rename operations, but an external write landing in the final compare/rename interval remains a residual race.
- Browser-tab close cannot reliably await an asynchronous autosave; Dashboard therefore uses native leave confirmation while dirty rather than claiming an unload-time save.
- Superseded pop intent is covered in the pure history controller and passed fresh rapid Back/Forward runtime probes, but a deterministic overlapping-pop browser integration test remains a low-risk evidence opportunity.
- Taylor's 2026-07-18 close-and-merge authorization accepts the representative-Markdown comparison as an unperformed gap; no visual inspection is claimed.
- Guarded Back/Forward feel and focus confirmation is included in that accepted manual-walkthrough gap.

#### Story Notes

- This Story extends DASH-004. DASH-004 owns Source/Rendered presentation and editor continuity; DASH-005 owns autosave, keyboard flush, optimistic concurrency, recovery, and draft-loss protection.
- The versioned API, read-only blocking, stale-write conflict retention, confirmed reload, dirty rename, and discard guards remain authoritative foundations; the implemented client autosave orchestration coordinates them without replacing server authority.
- Rendered remains CodeMirror presentation over the exact canonical source rather than a second rich-text or rendered document.
- Stale overwrite, automatic merge, uncontrolled retry, editor-owned HTTP/filesystem access, and external note-content services remain out of scope.

### Story DASH-006: Rename Note From Title

Status: implemented
Created: 2026-06-30
Modified: 2026-07-16
Last verified: 2026-07-17

As a user, I want to rename the selected note from its title, so that I can correct or clarify note names without leaving the Dashboard editor.

#### Requirements And Scenarios

##### Requirement R1: Editable Selected Note Title

The system SHALL let the user edit the selected note title from the editor header and submit or cancel the rename with shared input, action, focus, and disabled treatment without editing note body content; Rename is a borderless filled Deep Steel Blue primary action with a white foreground and Cancel is a restrained borderless secondary action.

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

###### Scenario R2-S4: Active Root Change Rejects A Stale Rename

- WHEN another browser tab changes the active directory after the selected note was opened
- AND the user submits a title rename from the stale tab
- THEN the rename request remains bound to the opened root
- AND the local API rejects the root mismatch without renaming a same-path note in either root
- AND Dashboard keeps the selected note and attempted title available for recovery.

###### Scenario R2-S5: External Source Change Rejects A Stale Rename

- WHEN the canonical note content changes after the source version used for title rename was opened or flushed
- THEN the local API rejects the rename with a version conflict without moving either path
- AND Dashboard keeps the local source and attempted title available while the external content remains authoritative
- AND a later body edit still uses the older opened version and conflicts instead of silently overwriting that external content.

##### Requirement R3: Rename State Coherence

The system SHALL keep selected-note, file-tree, draft, metadata, and save-state behavior coherent after rename attempts.

###### Scenario R3-S1: Successful Rename Refreshes Navigation

- WHEN a rename succeeds
- THEN the file tree shows the new note name in sorted position
- AND the old file name no longer appears as a selectable note
- AND selected note metadata and save state still refer to the renamed note.
- AND the returned nested note path uses canonical forward-slash vault-relative identity on every supported operating system.

###### Scenario R3-S2: Unsaved Draft Is Protected

- WHEN the selected note has unsaved body edits
- AND the user attempts to rename the note
- THEN Dashboard waits for eligible in-flight autosave, preserves the draft across the rename, or requires an explicit user choice before discarding it
- AND does not silently lose unsaved content.

###### Scenario R3-S3: Successful Rename Replaces The Current Note URL

- WHEN the selected note is renamed successfully
- THEN Dashboard replaces the current browser-history entry with the renamed note's encoded vault-relative path
- AND does not append an entry that points back to the stale pre-rename path
- AND nested path separators remain portable forward slashes before URL encoding
- AND a canceled, failed, colliding, or conflicted rename leaves the current URL and history entry unchanged.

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
| `packages/vault-core/src/index.ts` | Primary | Owns root-scoped Markdown note rename validation, opened-version comparison under the source-path lock, title normalization, collision checks, case-only rename handling, and filesystem rename. |
| `apps/server/src/http.ts` | Primary | Exposes `PUT /api/notes/rename`, requires opened-version and opened-root authority, captures the accepted root before asynchronous mutation, maps version/root conflicts, and enforces read-only mode. |
| `apps/web/src/App.tsx` | Primary | Owns editable title state, submit/cancel/no-op behavior, opened-version/root propagation, read-only blocking, recoverable errors, selected-path refresh, unsaved draft preservation, and successful URL replacement without a stale history entry. |
| `apps/web/src/browserHistory.ts` | Supporting | Supplies replace semantics that retain the current entry identity/index while changing the canonical note path. |
| `apps/web/src/styles.css` | Supporting | Styles the editable title control, title status messages, and long-name overflow treatment. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Exercise ready and read-only production title controls under the reconciled visual foundation. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers rename success, opened-version conflicts, same-path save/rename serialization, collisions, invalid titles, path separators, non-Markdown paths, and preservation of the original note on failure. |
| `apps/server/src/http.test.ts` | Verification support | Covers required rename versions, stale-version 409 responses, read-only blocking, read-write rename success, post-rename listing, and collision 400 responses. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers browser title rename, cancel/no-op/read-only behavior, collision recovery, clean and post-flush external-edit conflicts, unsaved draft preservation, selected tree refresh, and long-name layout. |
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
| R2-S4 | `apps/server/src/http.test.ts` - `DASH-005 R3-S10 binds stale-client reads, writes, and renames to the opened vault root` | A stale client cannot rename an identical same-path note after another client switches the server to a different root. | Passing via `pnpm test` |
| R2-S5 | `packages/vault-core/src/index.test.ts`; `apps/server/src/http.test.ts`; `tests/e2e/dashboard-fixture.spec.ts` - clean-stale and post-flush external-edit rename journeys | Clean and just-flushed renames carry the opened version, reject canonical changes without moving the note, preserve the external content, and keep later autosave conflict-safe. | Passing via `pnpm test` and `pnpm test:e2e:write` |
| R3-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `flushes draft content before renaming the selected note @write` and conflict-before-rename journey | Body draft content is saved before rename when eligible; conflict blocks rename and retains source/version identity plus the local draft. | Passing |
| R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - successful rename, cancel/no-op, collision, and conflict journeys | Success replaces the current URL without growing history; canceled or rejected rename paths retain the current note identity. | Passing via read-only and write Playwright suites |
| R4 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps long note names identifiable without horizontal overflow @write` | A long renamed title remains visible without textarea clipping, the tree row wraps without label clipping while exposing the full filename through `title`, and the page does not horizontally overflow at a narrow viewport. | Passing via `pnpm test:e2e:write` |
| R3-S1, R3-S3 | `packages/vault-core/src/index.test.ts` - rename cases, including `returns a slash-normalized path when renaming a nested Markdown note` and `builds a canonical nested rename path under Windows separator semantics` | Vault-core renames only the opened source version under the active root, characterizes portable vault-relative nested paths under Windows and POSIX separator semantics, and rejects stale versions, collisions, empty titles, path separators, and non-Markdown source paths before unsafe mutation. | Passing via `pnpm test` |
| R2, R3 | `apps/server/src/http.test.ts` - rename API cases | The local API requires the opened version/root, blocks rename in read-only mode, permits read-write rename, updates note listing after rename, and returns recoverable version/collision errors. | Passing via `pnpm test` |
| R1, R2-S1 | `apps/web/src/App.stories.tsx` (`Ready`, `ReadOnly`); computed-style journey in `tests/e2e/dashboard-fixture.spec.ts` | The production title region retains shared geometry and visible read-only presentation; Rename computes to the contrast-safe blue/white primary treatment and Cancel to the borderless secondary surface without changing behavior. | Passing via `pnpm test:storybook` and Playwright |

#### Verification Gaps

- Reconciled title, validation, read-only, and long-name presentation confirmation is an accepted gap; the Story remains `implemented` because no manual inspection is claimed.
- Autosave/rename serialization and source-identity retention pass focused coordinator tests and deterministic write-mode E2E; title and long-name presentation are covered by the accepted manual gap.
- Browser Back/Forward feel after rename is included in the accepted Change-level manual gap.

#### Story Notes

- Rename is filename-only. It intentionally does not update Markdown headings, wiki links, embeds, backlinks, or other references.
- Broader file creation, move, delete, folder rename, and bulk rename workflows remain deferred.
- Implementation preserves unsaved body drafts by carrying the local draft state across the selected-path rename instead of reloading saved disk content over the draft.

### Story DASH-007: Store Dashboard App State

Status: implemented
Created: 2026-06-30
Modified: 2026-07-18
Last verified: 2026-07-18

As a local Dashboard user, I want Dashboard-owned configuration and index files to use a clear, configurable local boundary, so that app state remains separate from note content and can avoid burdening the selected Markdown system.

#### Requirements And Scenarios

##### Requirement R1: Resolved App-State Directory

The system SHALL create or use one resolved directory for Dashboard-owned local state, defaulting to `.dashboard/` at the active Markdown root unless startup configuration explicitly selects an external state directory.

###### Scenario R1-S1: App State Directory Is Created For Writable Root

- WHEN Dashboard starts or needs app-owned state for a writable active root
- THEN `.dashboard/` exists directly under the active root
- AND Dashboard-owned config and index paths resolve inside that directory.

###### Scenario R1-S2: Explicit External State Directory Is Used

- WHEN Dashboard starts with `DASHBOARD_STATE_PATH` set to a valid local directory path
- THEN Dashboard-owned config and index paths resolve inside that explicit directory
- AND Dashboard does not create `.dashboard/` under the active Markdown root.

###### Scenario R1-S3: Existing App State Directory Is Reused

- WHEN the active root already contains `.dashboard/`
- THEN Dashboard reuses that directory for app-owned files
- AND it does not overwrite existing recognized configuration without an explicit write path.

##### Requirement R2: File-Based App Configuration

The system SHALL store Dashboard app configuration inside the resolved app-state directory.

###### Scenario R2-S1: Config File Loads With Defaults

- WHEN no Dashboard config file exists yet
- THEN Dashboard uses safe defaults
- AND the first persisted app config file is written inside the resolved app-state directory.

###### Scenario R2-S2: Config File Stays State Scoped

- WHEN Dashboard reads or writes app configuration
- THEN all config paths stay within the resolved app-state directory
- AND path traversal input cannot read or write outside that directory.

##### Requirement R3: SQLite Index Location

The system SHALL place the local SQLite index database inside the resolved app-state directory and expose that resolved path as read-only Settings information.

###### Scenario R3-S1: Index Database Path Is Inside App State

- WHEN Dashboard initializes or opens the local index
- THEN the SQLite database path resolves inside the resolved app-state directory
- AND no local index database is created outside that directory.

###### Scenario R3-S2: Index Database Survives Server Restart

- WHEN Dashboard restarts against the same active root
- THEN it can reuse the existing SQLite index database in the resolved app-state directory
- AND it does not require rebuilding solely because the server process restarted.

###### Scenario R3-S3: Index Database Path Is Visible In Settings

- WHEN the user opens Settings
- THEN Dashboard shows the current resolved `index.sqlite` path
- AND the path is displayed as read-only information.

###### Scenario R3-S4: Read-Only Search Can Bootstrap The Disposable Index

- WHEN read-only note mode searches a root that does not yet contain Dashboard app state
- THEN Dashboard creates and reconciles the disposable SQLite index inside the resolved app-state directory before answering
- AND it does not create or persist `config.json`
- AND Markdown source remains unchanged and note writes or renames remain blocked.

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
| `packages/vault-core/src/index.ts` | Primary | Owns default and explicit app-state path resolution, config loading/persistence, SQLite index initialization, state-directory confinement, note-scan exclusion, and note-operation rejection for `.dashboard/` paths. |
| `apps/server/src/http.ts` | Primary | Threads the configured state root through summaries, config persistence, indexing, search, and validated root switches while preserving note-root isolation. |
| `apps/web/src/App.tsx` | Primary | Displays the summary-provided resolved index path in Settings as read-only app-state information. |
| `apps/web/src/styles.css` | Supporting | Keeps long local Settings paths readable without implying direct editability. |
| `apps/server/src/server.ts` | Primary | Initializes Dashboard app state during normal server startup before the local API listens. |
| `apps/server/src/config.ts` | Primary | Resolves optional `DASHBOARD_STATE_PATH` startup configuration while preserving the active-root default. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers app-state path creation, config reuse, traversal rejection, SQLite file creation/reuse, symlink and hard-link containment, browse/list exclusion, and note-operation rejection. |
| `apps/server/src/http.test.ts` | Verification support | Covers startup-initialized app-state paths, side-effect-free summary reads, root-switch app-state initialization, and 400 responses for app-state note API targets. |
| `README.md` | Supporting | Documents root-scoped default state and the optional explicit external state directory. |
| `CHANGELOG.md` | Supporting | Records the user-visible local app-state behavior under `Unreleased` / `Added`. |
| `package.json` | Supporting | Declares the Node runtime floor needed for built-in `node:sqlite` support. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1, R2-S1, R3-S1 | `packages/vault-core/src/index.test.ts` - `creates root-scoped app state paths, config, and SQLite index database` | `ensureDashboardAppState` creates `<root>/.dashboard/`, writes `.dashboard/config.json`, and creates `.dashboard/index.sqlite` as a local SQLite database under the active root. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R1-S2, R2-S1, R3-S1 | `packages/vault-core/src/index.test.ts` - `stores app state outside the vault when an explicit state root is provided` | Explicit app-state config and index paths resolve outside the Markdown root without creating root-local `.dashboard/`. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R1-S3, R2-S1 | `packages/vault-core/src/index.test.ts` - `reuses an existing Dashboard config file without overwriting it` | Existing app config stays intact and is loaded rather than overwritten by defaults. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R3-S2 | `packages/vault-core/src/index.test.ts` - `reuses the existing SQLite index database across app-state initialization` | Reinitializing app state against the same root preserves an existing SQLite metadata marker instead of replacing the database. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R2-S2 | `packages/vault-core/src/index.test.ts` - `rejects app state path traversal` | App-state path helpers reject relative paths that escape `<root>/.dashboard/`. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R1-S2, R2-S2 | `packages/vault-core/src/index.test.ts` - `confines paths to an explicit external state root` | Explicit external state paths retain the same child-path traversal protection as root-local state. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R2-S2, R3-S1 | `packages/vault-core/src/index.test.ts` - `rejects symlinked Dashboard app-state directories`, `rejects symlinked Dashboard app-state files`, `rejects hard-linked Dashboard config files`, `rejects symlinked Dashboard index database files`, `rejects hard-linked Dashboard index database files` | App-state initialization rejects symlinked `.dashboard/` directories, symlinked config/index files, and hard-linked config/index files before app-owned writes can escape the active root. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R4-S1 | `packages/vault-core/src/index.test.ts` - `skips dependency, generated, and Dashboard app-state directories when listing Markdown notes`, `does not include the Dashboard app-state directory` | Markdown scans and directory browsing exclude `.dashboard/` even when it contains Markdown-looking files. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R4-S2 | `packages/vault-core/src/index.test.ts` - `rejects note operations that target Dashboard app-state files`, `rejects symlinked note operations that target Dashboard app-state files`, `rejects note writes through symlinked parent directories`, `rejects note writes through symlinked parent directories outside the vault`, `rejects note renames through symlinked parent directories`, `rejects hard-linked Markdown notes before reading, writing, or renaming` | Core note read, write, and rename operations reject direct `.dashboard/*.md` targets, symlink aliases into `.dashboard/`, symlinked parent directory escapes, and hard-linked note files while preserving app-state and outside files. | Passing via `pnpm --filter @dashboard/vault-core test` |
| R1, R2, R3 | `apps/server/src/http.test.ts` - `returns Dashboard app state paths under the initialized active vault root`, `does not create Dashboard app state from the summary GET route` | Startup initialization establishes `.dashboard/`; summary GET returns app-state paths without creating config/index files itself. | Passing via `pnpm --filter @dashboard/server test` |
| R1-S2, R2-S1, R3-S1 | `apps/server/src/http.test.ts` - `returns and uses an explicitly configured external app-state root`; `apps/server/src/config.test.ts` - `enables write mode only when explicitly requested` | Startup configuration resolves an external directory and the server uses it for config/index state while leaving the Markdown root free of `.dashboard/`. | Passing via `pnpm --filter @dashboard/server test` |
| R3-S4 | `apps/server/src/http.test.ts` - `DASH-009 R4-S1 permits read-only search to initialize disposable app state` | First-run read-only search creates and reconciles the disposable SQLite database in the resolved state directory, returns current matches, leaves Markdown unchanged, and does not create `config.json`. | Passing via `pnpm --filter @dashboard/server test` |
| R1-S1, R3-S1 | `apps/server/src/http.test.ts` - `switches the active vault root after validating the path` | Switching roots initializes and rebinds app-state paths to the newly active root before changing the active root. | Passing via `pnpm --filter @dashboard/server test` |
| R1, R2 | `apps/server/src/http.test.ts` - `preserves the active vault when app-state initialization fails during root switch` | A root switch with invalid app-state config fails recoverably before mutating the active root. | Passing via `pnpm --filter @dashboard/server test` |
| R4-S2 | `apps/server/src/http.test.ts` - `rejects note API requests that target Dashboard app-state files` | Read, write, and rename API requests for `.dashboard/*.md` return recoverable 400 responses while preserving the original app-state file and avoiding a renamed app-state note. | Passing via `pnpm --filter @dashboard/server test` |
| R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `opens settings with local app state and closes back to the gear` | Settings displays the active root's `.dashboard/index.sqlite` path as read-only app-state information. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R3-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `changes active directory from settings and refreshes settings paths` | Settings refreshes the displayed `.dashboard/index.sqlite` path after a successful root switch. | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| R1-R4 | `pnpm typecheck` | TypeScript remains valid across vault-core, server, and web packages, including the `node:sqlite` path. | Passing via `pnpm typecheck` |

#### Verification Gaps

- Manual confirmation of the browser-visible Settings index path is an accepted gap under the 2026-07-18 close-and-merge authorization.

#### Story Notes

- Dashboard uses Obsidian's root-level app-directory pattern as the portable default, not as a compatibility target. `.dashboard/` is Dashboard-owned and separate from `.obsidian/`; advanced local deployments may select an external directory with `DASHBOARD_STATE_PATH`.
- App config currently starts with `.dashboard/config.json` containing a version marker and may grow through future tracked changes.
- The local SQLite database initializes `index.sqlite` inside the resolved app-state directory with a metadata table; it remains disposable and rebuildable.
- Read-only note mode still allows app-state initialization needed for read/index behavior; note writes and renames remain blocked by read-only mode and `.dashboard/` note-operation rejection.
- Dashboard requires Node `>=22.19.0` because it uses the built-in `node:sqlite` module and the Pi SDK dependency requires that runtime floor.

### Story DASH-008: Keep Dashboard Index Current

Status: implemented
Created: 2026-06-30
Modified: 2026-07-18
Last verified: 2026-07-18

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
| `apps/server/src/server.ts` | Supporting | Starts the local API while writable-mode index reconciliation proceeds through the server-owned lifecycle. |
| `apps/server/src/http.ts` | Primary | Serializes index mutation operations, starts writable reconciliation, makes search await prior mutation work, reconciles on active-root switch and case-only rename, treats rename-class watcher events as full-reconcile hints, refreshes other successful write/rename API mutations, records stale derived-index state after failures, ignores Dashboard-owned watcher events, and binds each debounced watcher batch to the root that produced it. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers rebuildable catalog population, deleted database rebuild, source-file reconciliation for create/edit/delete/move/rename including same-size/same-mtime edits, unchanged-row preservation, and targeted refresh after Dashboard write/rename operations. |
| `apps/server/src/http.test.ts` | Verification support | Covers first-search startup reconciliation, API write/rename index hooks including case-only rename, index failure recovery without write rollback, root-switch and in-flight watcher-root isolation, watcher-hint reconciliation, and `.dashboard/` watcher-event exclusion. |
| `README.md` | Supporting | Documents `.dashboard/index.sqlite` as a derived, rebuildable, file-level Markdown catalog. |
| `CHANGELOG.md` | Supporting | Records the index freshness behavior under `Unreleased` / `Added`. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1 | `packages/vault-core/src/index.test.ts` - `DASH-008 R1-S1 populates a file catalog from Markdown notes and excludes app state` | Reconciliation writes one catalog row per indexed Markdown note and excludes `.dashboard/` Markdown-looking files. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R1-S1 | `apps/server/src/http.test.ts` - `DASH-008 R1-S1 reconciles the writable index before the first search` | Writable startup begins reconciliation and an immediate first search observes the current Markdown source rather than stale or missing catalog rows. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R1-S2 | `packages/vault-core/src/index.test.ts` - `DASH-008 R1-S2 rebuilds the disposable database from source files after deletion` | Deleted `.dashboard/index.sqlite` is recreated and repopulated from Markdown source files while `.dashboard/config.json` remains intact. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2-S1, R2-S2, R2-S3 | `packages/vault-core/src/index.test.ts` - `DASH-008 R2 reconciles external create, edit, delete, move, and rename changes` | Source reconciliation inserts new paths, updates content hashes after edits, removes deleted/old paths, and indexes moved/renamed files at their new paths. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R2-S1, R4-S3 | `packages/vault-core/src/index.test.ts` - `DASH-008 R2 reconciles same-size external edits when the file mtime is restored` | Full reconciliation hashes source content before classifying an indexed row as unchanged, so external edits cannot remain stale solely because size and timestamp metadata match. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` |
| R3-S1 | `packages/vault-core/src/index.test.ts` - `DASH-008 R3-S1 refreshes an affected entry after a Dashboard write`; `apps/server/src/http.test.ts` - `DASH-008 R3-S1 refreshes the index after API writes`, `DASH-008 R3-S1 serializes startup reconciliation, API refresh, and immediate search` | Core targeted refresh and the production write API hook update the catalog after successful Markdown writes, while search cannot overtake an in-flight startup reconciliation plus accepted API refresh. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` and `pnpm --filter @dashboard/server test -- --runInBand` |
| R3-S2 | `packages/vault-core/src/index.test.ts` - `DASH-008 R3-S2 refreshes old and new entries after a Dashboard rename`; `apps/server/src/http.test.ts` - `DASH-008 R3-S2 refreshes the index after API renames`, `DASH-008 R3-S2 removes stale index casing after a watched case-only API rename` | Core targeted refresh and production rename hooks remove the old path, catalog the renamed note, and keep watcher-delivered old casing from recreating a duplicate row. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` and `pnpm --filter @dashboard/server test -- --runInBand` |
| R3-S3 | `apps/server/src/http.test.ts` - `DASH-008 R3-S3 treats watcher events as debounced reconciliation hints`, `DASH-008 R3-S3 fully reconciles a watched directory rename` | A running server watcher can observe a root-level external Markdown create and drive debounced reconciliation; directory rename events fully repair nested old/new catalog paths. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R4-S1 | `apps/server/src/http.test.ts` - `DASH-008 R4-S1 keeps successful writes when index refresh fails and reports stale state` | Successful Markdown writes are preserved when derived index refresh fails, and summary reports `index.needsReconciliation: true`. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R4-S2 | `apps/server/src/http.test.ts` - `DASH-008 R4-S2 reconciles the index when switching vault roots`, `DASH-008 R4-S2 keeps in-flight watcher reconciles bound to their original root` | Root switches initialize/reconcile the next root before activation, while watcher work already in flight cannot redirect remaining old-root work into the new root. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R4-S3 | `packages/vault-core/src/index.test.ts` - `DASH-008 R2 reconciles external create, edit, delete, move, and rename changes`; `packages/vault-core/src/index.test.ts` - `DASH-009 keeps unchanged search rows stable during repeated reconciliation`; `apps/server/src/http.test.ts` - `DASH-008 R3-S3 treats watcher events as debounced reconciliation hints`, `DASH-009 queues a follow-up full reconcile for rename-class watcher events`, `DASH-009 ignores Dashboard app-state watcher events` | Authoritative reconciliation repairs stale, missing, and deleted rows; repeated reconciliation leaves unchanged search rows stable; rename-class watcher events coalesce into full repair while Dashboard-owned index changes do not self-trigger reconciliation. | Passing via `pnpm --filter @dashboard/vault-core test -- --runInBand` and `pnpm --filter @dashboard/server test -- --runInBand` |
| R1-R4 | `pnpm typecheck` | TypeScript remains valid across vault-core, server, and web packages after index catalog and server lifecycle changes. | Passing |

#### Verification Gaps

- No known implementation-readiness gaps remain. Manual UI confirmation is not applicable because this Story changes internal local index state and local API behavior without adding a browser-visible workflow.

#### Story Notes

- SQLite remains disposable derived state. Markdown notes and Dashboard-owned plaintext config remain the source of truth.
- File moves and renames are represented as old-path removal plus new-path insertion. Stable cross-rename file identity is deferred until a user-visible feature needs it.
- The index includes a file-level catalog plus derived local title/path/body full-text search rows. Backlinks, chunking, embeddings, and relation-aware discovery remain deferred.
- Watcher events are optimization hints and should refresh affected Markdown paths when the OS supplies a filename. Root-switch, explicit API hooks, periodic/source reconciliation, and explicit rebuilds remain the correctness path; writable startup keeps the local API responsive while search waits for the shared reconciliation result before serving its first non-empty query.

### Story DASH-010: Open Settings Panel

Status: implemented
Created: 2026-07-02
Modified: 2026-07-18
Last verified: 2026-07-18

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

The system SHALL keep Settings local and preserve autosave plus existing dirty-draft protections.

###### Scenario R4-S1: Autosave Or Draft Guard Applies To Directory Change

- WHEN the current note has dirty autosave work
- AND the user tries to change the active directory from Settings
- THEN Dashboard flushes and waits when the draft is writable and valid
- AND otherwise uses the existing discard-confirmation flow
- AND does not switch directories until the write succeeds or the user explicitly confirms discard.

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
| R4-S1 | `apps/web/src/autosaveCoordinator.test.ts`; in-flight navigation and read-only Settings directory guard journeys in `tests/e2e/dashboard-fixture.spec.ts` | Directory changes initiated from Settings flush/wait when safe and retain the discard guard when saving is blocked or fails. | Passing |
| R1-R4 | `pnpm --filter @dashboard/web typecheck` | The web Settings UI and summary typing compile. | Passing |
| R1, R2-S1, R3 | `apps/web/src/App.stories.tsx` - `Ready`, `NoSelection`, `ReadOnly`, and `ServiceUnavailable` | Settings retains its accessible entry/close flow, technical path hierarchy, plugin disabled state, and disabled Choose Directory action when the summary service is unavailable. | Passing via `pnpm test:storybook` |

#### Verification Gaps

- Reconciled Settings modal hierarchy, technical values, focus, and disabled/read-only control confirmation is an accepted gap; no manual inspection is claimed.

#### Story Notes

- Settings currently shows read-only app-state information, the existing active-directory change flow, and the `core.pi-chat` enablement control owned by `DASH-E004/DASH-011`. Additional plugin configuration, editable `.dashboard` config fields, index rebuild/reset controls, and command-palette settings remain deferred.
- The directory browser is still the authoritative filesystem chooser and validation path; Settings is the entry point, not a new filesystem API.
- Settings intentionally shows local paths and summary metadata only. It does not show note bodies, search snippets, or raw `.dashboard/config.json` contents.
- `DASH-012` keeps the Settings gear available in the collapsed left-sidebar rail so app settings remain reachable when navigation is hidden.

### Story DASH-012: Adjustable Workbench Sidebars

Status: implemented
Created: 2026-07-07
Modified: 2026-07-18
Last verified: 2026-07-18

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
- AND the named scrim dismissal control is absent from the accessibility tree while the drawer is closed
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
- AND the named scrim dismissal control is absent from the accessibility tree while both overlays are closed
- AND each owning edge trigger remains anchored above its open overlay and changes to the Files left-sidebar or Context right-sidebar close icon rather than either header showing a generic X
- AND desktop-only persistent sidebar controls are hidden at this breakpoint so the owning overlay trigger is the only visible sidebar control at its edge
- AND the panel-specific close toggle, Escape, or scrim activation dismisses the overlay, focus returns to its owning trigger, and the editor/background remain inert while it is open
- AND selecting a file/search result or opening Settings closes the Files overlay without clearing feature state
- AND closing Context does not abort an active Pi response
- AND reload or crossing either responsive breakpoint closes the overlay without issuing a layout persistence request or changing saved desktop collapsed/width preferences.

##### Requirement R5: App-Owned Interface Foundation

The system SHALL present Dashboard's workbench through app-owned semantic controls, tokens, interaction states, and responsive behavior while preserving the existing PKM information architecture and product-specific workflows.

###### Scenario R5-S1: Operate A Foundational Control

- WHEN a user encounters a button, icon action, field, mode control, menu-like action set, tab, or dialog in a supported state
- THEN its role, accessible name, default boundary, hover or active feedback, visible keyboard focus, disabled or pending state, and action hierarchy are understandable without relying on color alone
- AND repeated control roles use the same app-owned semantic contract across the file browser, editor, Settings, recovery actions, and contextual panes.

###### Scenario R5-S2: Retain Dashboard Workbench Identity

- WHEN the aligned workbench is used on desktop, intermediate, or mobile viewports
- THEN the file browser, primary editor, properties, search, and Pi surfaces retain their current Dashboard-owned roles and state
- AND resizable desktop panes, intermediate overlays, and the mobile Files/Context drawer remain the responsive model instead of being replaced by a generic shell reflow.

###### Scenario R5-S3: Use The Intentional Dark Theme Boundary

- WHEN Dashboard renders any supported workbench or recovery state
- THEN it uses the declared dark Zinc surfaces, app-owned Steel Blue action/focus role, sparse orange editor emphasis, conventional semantic state colors, and explicit dark color-scheme behavior
- AND it does not expose an incomplete light mode or rely on browser auto-inversion.

###### Scenario R5-S4: Respect Touch And Reduced Motion

- WHEN the workbench is used at a narrow viewport or with reduced motion enabled
- THEN actionable targets retain at least a 44px effective touch area, content does not overlap or create page-level horizontal overflow, and nonessential transitions are removed without hiding state changes.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Defines default sidebar layout, width limits, layout normalization, and root-scoped `.dashboard/config.json` read/write helpers. |
| `apps/server/src/http.ts` | Primary | Exposes `GET /api/layout/sidebars` and opened-root-bound `PUT /api/layout/sidebars` so the browser persists layout through the local API without redirecting a stale request into another root. |
| `apps/web/src/App.tsx` | Primary | Owns sidebar layout state, sends the opened-root authority with persistence requests, loads config after root changes, and owns pointer/keyboard resize, persistent desktop collapse/expand controls, panel-specific Lucide icon states, and the ephemeral intermediate overlay plus mobile drawer/tab/focus lifecycle. |
| `apps/web/src/components/Button/Button.tsx` | Primary | Defines the app-owned semantic action variants, pending/busy behavior, and default non-submit semantics consumed by title and editor recovery actions. |
| `apps/web/src/components/Button/Button.module.css` | Primary | Defines the 28/32/36px Dashboard-owned Zinc/Steel Blue action presentation. |
| `apps/web/src/components/IconButton/IconButton.tsx` | Primary | Defines labeled icon actions with default non-submit semantics, native disabled behavior, and focus-return refs consumed by Settings, dialog close, and Pi Send actions. |
| `apps/web/src/components/IconButton/IconButton.module.css` | Primary | Defines borderless 32px/44px icon-action geometry and presentation. |
| `apps/web/src/components/TextField/TextField.tsx` | Primary | Defines labeled, described, invalid, disabled, and compact single-line field contracts consumed by search. |
| `apps/web/src/components/TextField/TextField.module.css` | Primary | Defines the app-owned field geometry, focus, description, and invalid presentation. |
| `apps/web/src/components/Textarea/Textarea.tsx` | Primary | Defines the labeled and described multiline field contract consumed by the Pi prompt while leaving the title editor application-specific. |
| `apps/web/src/components/Textarea/Textarea.module.css` | Primary | Defines the app-owned multiline field geometry, focus, description, and invalid presentation. |
| `apps/web/src/main.tsx` | Supporting | Loads bundled Geist Sans and Geist Mono assets before the app-owned visual system. |
| `apps/web/src/styles.css` | Primary | Applies CSS grid variables, collapsed rails, resize handles, focus affordances, compact title scale, minimal semantic boundaries, intermediate opposite-edge overlays, mobile drawer/scrim/tabs, touch targets, reduced-motion handling, and responsive overflow safety. |
| `apps/web/package.json` and `pnpm-lock.yaml` | Supporting | Pin the browser-only Fontsource variable-font and Lucide React dependencies used by the visual foundation. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers layout normalization and `.dashboard/config.json` persistence. |
| `apps/server/src/http.test.ts` | Verification support | Covers local API persistence, opened-root authority, stale-root rejection, root scoping, and invalid config recovery. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers visible resize, collapse/expand, reload persistence, Settings access while collapsed, mobile drawer/tab/focus/selection/breakpoint behavior, compact mobile controls, selected-note title scale, and no horizontal overflow. |
| `apps/web/src/components/Controls.stories.tsx` | Verification support | Exercises app-owned control contracts independently of product state while production App and MarkdownEditor stories prove real consumers. |
| `apps/web/src/comparison/Workbench.stories.tsx` | Verification support | Supplies the five stable matched comparison states and verifies that the intermediate error banner clears fixed overlay triggers. |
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
| R3-S2 | `apps/server/src/http.test.ts` - `DASH-012 R3-S2 rejects a stale sidebar layout write after the active root changes` | A delayed layout persistence request for the previous root returns a root conflict and does not overwrite the newly active root's config. | Passing |
| R3-S2 | `apps/server/src/http.test.ts` - `switches the active vault root after validating the path` | Read-only root switching validates and reads the new root without creating `.dashboard`, reconciling the SQLite index, or starting watcher writes. | Passing |
| R3-S3 | `apps/server/src/http.test.ts` - `DASH-012 R3-S3 returns sanitized sidebar layout values for invalid config` | The API returns safe values from invalid config while the app state remains loadable. | Passing |
| R1, R2, R4 | `tests/e2e/dashboard-fixture.spec.ts` - `resizes, collapses, expands, and reloads both workbench sidebars` | Pointer-drag resizing changes both sidebars without transition lag, keyboard resizing reaches safe bounds, both sidebars collapse and expand independently, persistent panel-specific toggles retain their viewport coordinates and icon state, the Settings gear stays reachable while the left sidebar is collapsed, saved collapsed states reload, expanded sidebars restore saved widths, and the page has no horizontal overflow while collapsed. | Passing |
| R4-S1, R4-S2 | `apps/web/src/App.stories.tsx` (`Ready`); accessibility and visual-foundation journeys in `tests/e2e/dashboard-fixture.spec.ts` | Named sidebar controls retain accessible purpose and expanded-state semantics, and keyboard users can bypass workbench chrome to the semantic editor landmark. | Passing via `pnpm test:storybook` and `pnpm test:e2e` |
| R4-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `preserves desktop panes while intermediate and mobile use responsive overlays` | Desktop renders all three docked panes, 900px keeps the editor primary with both supporting overlays initially closed and no closed scrim control in the accessibility tree, and 390px keeps the editor primary while the modal drawer, scrim, dismissal controls, reduced-motion behavior, and overflow bounds remain coherent. | Passing via `pnpm test:e2e` |
| R4-S6 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps intermediate Files and Context reachable as opposite-edge overlays` | At 900px, Files and Context open from their owning edges one at a time; each owning edge trigger remains anchored, receives focus, changes to its matching left/right close icon without a generic X, remains the only visible sidebar control at that edge while desktop-only persistent controls are hidden, traps focus with the editor inert, closes through the toggle, Escape, and scrim dismissal with focus return, resets at the mobile breakpoint, and issues no sidebar-layout persistence request. | Passing via `pnpm test:e2e` |
| R4-S3, R4-S4, R4-S5 | `tests/e2e/dashboard-fixture.spec.ts` - `traps focus in the mobile drawer, supports keyboard tabs, and restores its session tab`; `closes the mobile drawer only after accepted note selection and before Settings`; `keeps a Pi response running while the mobile drawer is closed`; `keeps sidebar controls and note title usable on narrow viewports` | The mobile drawer traps focus within only the active tab, restores focus, supports keyboard tab navigation, resets to Files after reload, closes at the wider breakpoint without persisting layout, protects dirty drafts, layers Settings correctly, closes accepted selection back to the note title after the destination source is ready, and preserves Pi streaming while hidden. Mobile geometry and controls remain touch-safe and overflow-free. | Passing via `pnpm test:e2e` |
| R4-S5 | `apps/web/src/App.stories.tsx` - `MobileFilesDrawer`, `MobileContextDrawer`, `MobileDrawerClosed`, `MobileContextNoSelection`, `MobileContextInvalidYaml`, `MobilePiUnavailable`, and `MobilePiStreaming` | Production components expose the closed, Files, Context, metadata, invalid-YAML, unavailable, and streaming mobile states through deterministic fixtures. | Passing via `pnpm test:storybook` |
| R5-S1 | `apps/web/src/components/Controls.stories.tsx` - `ButtonContract` and `IconButtonContract`; `apps/web/src/App.stories.tsx` - `Ready`; `apps/web/src/MarkdownEditor.stories.tsx` - `FailedAutosaveRetry` and `ConflictRecovery` | App-owned actions default to non-submit behavior, prevent activation while pending or disabled, expose busy/disabled and accessible-label state, distinguish primary and secondary hierarchy with the accepted blue/white and surface treatments, provide exact 32px/44px icon geometry, and delegate real title, recovery, Settings, dialog-close, and Pi Send actions to existing parent-owned commands. | Passing via focused Storybook interaction tests, full Storybook accessibility checks, and `pnpm --filter @dashboard/web typecheck` |
| R5-S2, R5-S4 | `apps/web/src/App.stories.tsx` - `IntermediateFilesOverlay` and `IntermediateContextOverlay`; `tests/e2e/dashboard-fixture.spec.ts` - `preserves desktop panes while intermediate and mobile use responsive overlays`, `keeps intermediate Files and Context reachable as opposite-edge overlays`, and `applies the bundled visual foundation, keyboard focus, and reduced motion` | At 900px the editor remains visible and overflow-free, exactly one owning edge control opens each named dialog overlay, the opposite trigger becomes unavailable while open, and Files/Properties/Pi content retains its Dashboard-owned composition; Playwright remains authoritative for reduced motion and touch geometry. | Passing via `pnpm test:storybook` and `pnpm test:e2e` |
| R5-S1, R5-S3 | `apps/web/src/components/Controls.stories.tsx` - `FieldContract`; `apps/web/src/App.stories.tsx` - `Ready`, `SearchLoading`, `SearchError`, `PiReady`, and `PiFailure` | App-owned fields retain programmatic labels and descriptions, 36px geometry, disabled and invalid semantics; production loading and failure feedback is announced, primary actions use the accepted Steel Blue/white hierarchy, and normal context remains a polite status under the explicit dark theme. | Passing via `pnpm test:storybook` and web typecheck |
| R5-S2, R5-S3, R5-S4 | Fresh `comparison-workbench--desktop`, `--mobile`, `--file-browser`, `--empty`, and `--error` captures at `1440x900`, `390x844`, `1000x800`, and `1000x700`; `apps/web/src/comparison/Workbench.stories.tsx` - `Error` | Dashboard retains its dense editor-first PKM identity while sharing the accepted dark control grammar; desktop, mobile, file-browser, empty, and error states remain legible, and the intermediate service alert clears both fixed edge triggers. | Passing via `npm run compare:capture` in UI Foundations and focused Storybook interaction coverage; captured against Dashboard `change/ui-foundations-alignment`, Coordinator `718bdf1`, and a dirty UI Foundations hub at `840ebca` |
| R4-S4 | Source and production-build inspection of `apps/web/src/main.tsx`, `apps/web/src/App.tsx`, and `apps/web/src/styles.css` | Fontsource assets are bundled locally, named Lucide imports replace familiar custom action SVGs, raw colors stay in the semantic token layer, compact control geometry is shared, and reduced-motion rules remove nonessential transitions. | Passing via focused source inspection and `pnpm build` |
| R1-R4 | `packages/vault-core/src/index.test.ts`; `apps/server/src/http.test.ts`; `apps/web/src/App.stories.tsx`; `tests/e2e/dashboard-fixture.spec.ts` | Focused unit/API/component/browser tests and all package TypeScript checks pass for the config, route, and UI contracts. | Passing via package tests, Storybook, E2E, and `pnpm typecheck` |

#### Verification Gaps

- `DASH-012 R5` automated component, production-story, responsive, and fresh matched-comparison evidence is current; Taylor accepted the unperformed manual walkthrough as a gap on 2026-07-18.
- Desktop/intermediate/mobile practical-feel confirmation remains intentionally unclaimed under that accepted gap.

#### Story Notes

- Sidebar layout state is optional Dashboard app config. The SQLite index remains disposable and is not involved in this Story.
- Responsive shell authority remains separate from persisted desktop layout: from 761px through 1120px both supporting surfaces are collapsed-by-default ephemeral overlays, while at or below 760px both are available through the combined drawer even when saved desktop layout says they are expanded.
- Collapsing a desktop sidebar or closing a responsive overlay hides content without disabling underlying feature state. File browsing, Properties, Settings, and Pi chat remain available again when their desktop sidebar, intermediate overlay, or mobile tab is opened.

## Cross-Story Concerns

- **Source fidelity:** raw Markdown, YAML frontmatter, wiki links, embeds, Dataview/query blocks, and task syntax must remain inspectable and preserved when editing or saving.
- **Vault safety:** reads and writes must stay scoped to the active local directory; real-vault writes remain opt-in.
- **Write clarity:** read-only/read-write mode must remain discoverable in Settings; autosave timing and Saving/Saved/error/conflict state must remain restrained but visible, and Retry/Reload recovery must be explicit.
- **Draft safety:** file selection, refresh, directory changes, mode switches, and save failures must not silently discard unsaved edits.
- **Shared foundation:** metadata, discovery, and LLM-assisted capabilities may reuse the editor, local API, root configuration, and disposable index, but their user-path truth belongs to `DASH-E002`, `DASH-E003`, and `DASH-E004`.
- **Accessibility:** directory navigation, mode switching, editing, keyboard flush, status messages, and recovery paths should remain keyboard-accessible and screen-reader understandable.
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
- `DASH-004` and `DASH-005` are implemented with fresh unit, Storybook, read-only browser, isolated write-path, and independent review-remediation evidence; representative owner comparison is an accepted gap.
- `DASH-006` and `DASH-007` remain `implemented` until Taylor acceptance and normal SDD review/closeout decide whether to mark them verified.
- On 2026-07-14, capability ownership moved without changing runtime behavior, Story text, status, Requirements, Scenarios, or evidence:

| Historical Full Reference | Current Full Reference | Legacy Story ID |
|---|---|---|
| `DASH-E001/DASH-003` | `DASH-E002/DASH-003` | `DASH-003` |
| `DASH-E001/DASH-009` | `DASH-E003/DASH-009` | `DASH-009` |
| `DASH-E001/DASH-011` | `DASH-E004/DASH-011` | `DASH-011` |

- Closed Change records, ADRs, test names, and commit history may retain the historical full references; this table is the current ownership bridge.
