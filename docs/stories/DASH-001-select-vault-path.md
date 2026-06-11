---
id: DASH-001
status: in_progress
created: 2026-06-11
modified: 2026-06-11
last_verified:
---

# Choose Markdown Directory in UI

## Story

As a user,
I want to browse for and choose a local directory from the UI,
so that Dashboard can surface the Markdown files in that directory without requiring a command-line restart or environment variable edit.

## Acceptance Criteria

- The UI shows the currently active local directory before a Markdown file is opened.
- The user can open a modal file browser from the UI to inspect local directories.
- The modal lets the user navigate into and out of directories without activating a new root until they explicitly confirm a directory.
- The user can choose any readable local directory, whether or not it is an Obsidian vault.
- After a valid directory is confirmed, the app reloads the Markdown file list, task list, selected editor state, and summary from that directory.
- Invalid, missing, unreadable, or non-directory selections produce a clear error and leave the previously active directory unchanged.
- The server validates selected directories before use and keeps Markdown read/write operations scoped to the active directory root.
- Read-only/read-write mode remains explicit and visible after changing vaults.
- The selected directory path is local to the user's machine and is not sent to any external service.

## Planned By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Planned primary | Recheck when the sidebar path form is replaced with the modal directory browser, confirm/cancel behavior, active directory state, or reload behavior. |
| `apps/web/src/styles.css` | Planned supporting | Recheck when modal layout, directory rows, path breadcrumbs, focus states, or validation states change. |
| `apps/server/src/http.ts` | Planned primary | Recheck when directory browsing, directory validation, or active root switching endpoints change. |
| `packages/vault-core/src/index.ts` | Planned primary | Recheck when local directory validation, safe directory listing, path normalization, or root-scoped Markdown access changes. |
| `apps/server/src/http.test.ts` | Planned verification support | Recheck when API tests for directory listing, invalid directory handling, or active root switching are added. |
| `packages/vault-core/src/index.test.ts` | Planned verification support | Recheck when directory validation and Markdown-only file surfacing tests are added. |

## Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/server/src/http.ts` | Partial support | Recheck when the current manual root switching endpoint changes before the modal directory browser is implemented. |
| `packages/vault-core/src/index.ts` | Partial support | Recheck when current root validation, path normalization, Markdown listing, or root-scoped read/write behavior changes. |
| `apps/web/src/App.tsx` | Partial support | Recheck when current active directory state, Markdown list reload behavior, or manual path entry changes before the modal directory browser is implemented. |
| `apps/web/src/styles.css` | Partial support | Recheck when current directory/path selection layout changes before the modal directory browser is implemented. |

## Planned Verification

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated | `packages/vault-core/src/index.test.ts` - directory browsing and Markdown surfacing cases | Directory listing exposes readable directories and Markdown files while keeping non-Markdown files out of the app file list. | Planned |
| Automated | `apps/server/src/http.test.ts` - directory browser API cases | The server returns navigable directory entries, rejects invalid selections, and keeps the previous active root after failed confirmation. | Planned |
| Manual | `/` - choose a directory through the modal browser | The user can open the modal, navigate local directories, confirm a directory, and see Markdown files/tasks/editor state reload from it. | Planned |
| Manual | `/` - cancel or fail directory selection | Cancel leaves the active directory unchanged; invalid/unreadable selections show visible feedback and preserve the previous app state. | Planned |

## Verified By

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated | `apps/server/src/http.test.ts` - `switches the active vault root after validating the path` | A valid submitted vault root becomes active and note listing reads from the new root. | Passing |
| Automated | `apps/server/src/http.test.ts` - `rejects invalid vault roots without changing the active vault` | Invalid submitted roots return an error and preserve the previous active root. | Passing |
| Automated | `apps/server/src/http.test.ts` - `keeps read-only mode unchanged when switching vaults` | Runtime vault switching does not change write safety mode. | Passing |
| Automated | `packages/vault-core/src/index.test.ts` - vault root validation cases | Vault root validation accepts an existing directory and rejects missing paths or files. | Passing |
| Manual | `/` - apply the alternate fixture directory path from the current manual path UI | The visible path, file browser, task list, selected note, note counters, and read-only state reload from the chosen directory without query-string navigation. | Passing for current manual-path behavior only |
| Manual | `/` - enter a missing fixture directory path in the current manual path UI | The UI shows an inline error and keeps the previous active directory's note, task, and path state visible. | Passing for current manual-path behavior only |

## Verification Gaps

- The modal directory browser does not exist yet.
- Automated tests do not yet cover directory browsing entries, parent navigation, modal confirm/cancel behavior, or Markdown-only surfacing for arbitrary local directories.
- Browser verification has not yet proven the modal chooser flow.

## Notes

- Planning signal: `frontend_developer` for the modal directory browser UI, visible active-directory state, and error presentation.
- Planning signal: `backend_developer` for local directory browsing, API state management, and server-side directory validation.
- Planning signal: `test_engineer` for directory browsing, Markdown-only surfacing, path validation, switching behavior, and browser verification.
- Dashboard is local-first; this story should not introduce hosted account state, telemetry, or cloud sync.
- Current implementation uses explicit local path entry. The desired implementation is a modal file browser for choosing a local directory.
