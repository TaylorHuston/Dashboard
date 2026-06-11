---
id: DASH-001
status: in_progress
created: 2026-06-11
modified: 2026-06-11
last_verified:
---

# Select Vault Path

## Story

As a user,
I want to select the path to the vault I want to use in the UI,
so that Dashboard can open the local Obsidian vault I choose without requiring a command-line restart or environment variable edit.

## Acceptance Criteria

- The UI shows the currently active vault path before a note is opened.
- The user can choose or enter a local vault directory path from the UI.
- After a valid vault path is selected, the app reloads vault summary, file browser, tasks, and editor state from that vault.
- Invalid, missing, unreadable, or non-directory paths produce a clear error and leave the previously active vault unchanged.
- The server validates selected paths before use and keeps note read/write operations scoped to the active vault root.
- Read-only/read-write mode remains explicit and visible after changing vaults.
- The selected path is local to the user's machine and is not sent to any external service.

## Planned By

| Path | Role | Recheck Trigger |
|---|---|---|
| `TBD` | TBD | No remaining planned implementation files are known. |

## Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/server/src/http.ts` | Primary | Recheck when vault selection, validation, or summary endpoints change. |
| `packages/vault-core/src/index.ts` | Primary | Recheck when vault root validation, path normalization, or directory checks change. |
| `apps/web/src/App.tsx` | Primary | Recheck when the vault selection control, active vault state, reload behavior, or error handling changes. |
| `apps/web/src/styles.css` | Supporting | Recheck when vault picker layout, current-path display, or validation states change. |
| `apps/server/src/http.test.ts` | Supporting | Recheck when API validation or active vault switching behavior changes. |
| `packages/vault-core/src/index.test.ts` | Supporting | Recheck when path safety, directory validation, or vault-scoped file access changes. |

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
| Manual | `/` - choose `/tmp/dashboard-alt-vault` from the UI | The visible vault path, file browser, task list, selected note, note counters, and read-only state reload from the chosen vault without query-string navigation. | Passing |
| Manual | `/` - enter `/tmp/dashboard-missing-vault` | The UI shows an inline error and keeps the previous active vault's note, task, and path state visible. | Passing |

## Verification Gaps

- None at this time; lifecycle promotion is pending explicit user confirmation.

## Notes

- Planning signal: `frontend_developer` for the file/path picker UI, visible active-vault state, and error presentation.
- Planning signal: `backend_developer` for local API state management and server-side vault validation.
- Planning signal: `test_engineer` for path validation, switching behavior, and browser verification.
- Dashboard is local-first; this story should not introduce hosted account state, telemetry, or cloud sync.
- Browser file picker support may vary by platform and permissions; implementation can start with explicit path entry if native directory selection is not reliable enough.
