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
| `TBD` | TBD | No remaining planned implementation files are known. |

## Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/server/src/http.ts` | Primary support | Recheck when `GET /api/directories/browse`, current manual root switching, or note read/write endpoints change. |
| `packages/vault-core/src/index.ts` | Primary support | Recheck when directory browsing, local directory validation, path normalization, Markdown listing, or root-scoped read/write behavior changes. |
| `apps/server/src/http.test.ts` | Verification support | Recheck when API tests for directory listing, invalid directory handling, or active root switching change. |
| `packages/vault-core/src/index.test.ts` | Verification support | Recheck when directory validation, one-level browsing, Markdown eligibility, or Markdown-only file surfacing tests change. |
| `apps/web/src/App.tsx` | Primary | Recheck when the modal directory browser, confirm/cancel behavior, active directory state, or reload behavior changes. |
| `apps/web/src/styles.css` | Supporting | Recheck when modal layout, directory rows, path breadcrumbs, focus states, or validation states change. |

## Planned Verification

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| `TBD` | `TBD` | `TBD` | No remaining planned verification. |

## Verified By

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated | `apps/server/src/http.test.ts` - `switches the active vault root after validating the path` | A valid submitted vault root becomes active and note listing reads from the new root. | Passing |
| Automated | `apps/server/src/http.test.ts` - `rejects invalid vault roots without changing the active vault` | Invalid submitted roots return an error and preserve the previous active root. | Passing |
| Automated | `apps/server/src/http.test.ts` - `keeps read-only mode unchanged when switching vaults` | Runtime vault switching does not change write safety mode. | Passing |
| Automated | `packages/vault-core/src/index.test.ts` - vault root validation cases | Vault root validation accepts an existing directory and rejects missing paths or files. | Passing |
| Automated | `packages/vault-core/src/index.test.ts` - directory browsing cases | One-level browsing returns child directories and files with parent path, absolute paths, Markdown eligibility, directory-first sorting, non-recursive behavior, and invalid/unreadable root rejection. | Passing |
| Automated | `apps/server/src/http.test.ts` - directory browser API cases | `GET /api/directories/browse?path=...` returns entries for valid directories, rejects missing or invalid paths with 400 errors, and does not change the active root while browsing. | Passing |
| Manual | `/` - apply the alternate fixture directory path from the current manual path UI | The visible path, file browser, task list, selected note, note counters, and read-only state reload from the chosen directory without query-string navigation. | Passing for current manual-path behavior only |
| Manual | `/` - enter a missing fixture directory path in the current manual path UI | The UI shows an inline error and keeps the previous active directory's note, task, and path state visible. | Passing for current manual-path behavior only |
| Manual | `/` - choose a sibling temp directory through the modal browser | The user can open the modal, navigate to a sibling local directory, confirm it, and see the active directory, Markdown file list, task list, note counter, selected editor state, and read-only mode reload from that directory without URL navigation. | Passing |
| Manual | `/` - cancel after browsing away from the active directory | Cancel closes the modal, restores focus to the Choose button, keeps the active directory unchanged, and keeps the previously loaded Markdown content visible. | Passing |
| Manual | `/` - confirm a browsed directory that was removed before activation | The modal shows a visible filesystem error, stays open for correction, keeps the active directory unchanged, and preserves the previously loaded Markdown content. | Passing |

## Verification Gaps

- None remaining for DASH-001 verification. Story lifecycle remains `in_progress` until the user confirms promotion to `implemented` or `verified`.

## Notes

- Planning signal: `frontend_developer` for the modal directory browser UI, visible active-directory state, and error presentation.
- Planning signal: `backend_developer` for local directory browsing, API state management, and server-side directory validation.
- Planning signal: `test_engineer` for directory browsing, Markdown-only surfacing, path validation, switching behavior, and browser verification.
- Dashboard is local-first; this story should not introduce hosted account state, telemetry, or cloud sync.
- Current implementation uses an in-app modal file browser for choosing a local directory. A native OS directory picker is out of scope for this story.
