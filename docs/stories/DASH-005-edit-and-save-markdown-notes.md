---
id: DASH-005
status: in_progress
created: 2026-06-12
modified: 2026-06-12
last_verified:
---

# Edit and Save Markdown Notes

## Story

As a user,
I want to open a note in edit mode, edit its Markdown content, and explicitly save my changes,
so that I can update local Markdown notes from Dashboard without leaving the app.

## Acceptance Criteria

- When a Markdown note is selected, the editor provides an explicit edit mode where the note content can be changed.
- In raw edit mode, the user can type and edit exact Markdown source, including YAML frontmatter, wiki links, embeds, Dataview blocks, and task checkbox syntax.
- In rendered edit mode, the user can type Markdown syntax while the editor renders the Markdown presentation as the user types, similar to an Obsidian-style editing experience.
- Switching between raw and rendered edit modes preserves the current draft content and does not write to disk by itself.
- A visible save action is available when the current draft differs from the last loaded or last saved content.
- Saving writes the current draft to the selected Markdown file through the local API and then updates the editor's saved baseline.
- When the server is read-only, editing may still be allowed as a local draft, but saving is blocked with a clear read-only message and no file write occurs.
- Save failures leave the draft visible, preserve the unsaved changes, and show a clear error that the user can recover from.
- Selecting another file, refreshing the directory, or changing the active directory does not silently discard unsaved edits.
- The editor keeps the selected file, YAML properties panel, and rendered/raw mode state coherent after a successful save.
- Editing and saving remain local-only and do not send note content to any external service.

## Planned By

| Path | Role | Recheck Trigger |
|---|---|---|
| `TBD` | `TBD` | No planned implementation files remain for this story. |

## Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Current primary | Owns selected-note draft state, saved-content baseline, dirty-state derivation, save action wiring, API save success handling, and raw/rendered mode switching. |
| `apps/web/src/MarkdownEditor.tsx` | Current primary | Allows controlled raw CodeMirror draft edits and rendered live-preview editing using source-preserving decorations. |
| `apps/web/src/styles.css` | Current supporting | Styles the compact save action and save state messaging. |
| `package.json` | Current supporting | Provides `test:e2e:write` for isolated write-mode browser tests. |
| `playwright.config.ts` | Current supporting | Copies the fixture vault to an ignored temporary write-mode root when `DASHBOARD_READONLY=false`. |
| `apps/web/src/MarkdownPreview.tsx` | Current supporting | Provides rendered empty states when no note is selected. |
| `apps/server/src/http.ts` | Current partial support | Existing `PUT /api/notes/write` endpoint can save Markdown when the server is not read-only. |
| `packages/vault-core/src/index.ts` | Current partial support | Existing `writeMarkdownNote` preserves raw content writes under the active directory root. |
| `tests/e2e/dashboard-fixture.spec.ts` | Current verification support | Covers raw edit dirty-state save, explicit local API write, post-save baseline reset, and persistence after reload in write mode. |
| `README.md` | Current supporting | Documents the implemented edit, save, draft-protection, and write-mode test workflows. |

## Planned Verification

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - raw edit and save scenario | Raw Markdown edits can be typed, saved explicitly, and remain visible after reload. | Implemented |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - rendered edit scenario | Rendered edit mode accepts Markdown syntax and renders the current typed content while editing. | Implemented |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - read-only save blocked scenario | Read-only mode blocks writes clearly while preserving the draft. | Implemented |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - save failure scenario | Failed saves preserve unsaved edits and show a recoverable error. | Implemented |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - unsaved navigation protection scenario | File changes, refreshes, and directory changes cannot silently discard unsaved drafts. | Implemented |
| Automated | `apps/server/src/http.test.ts` - note write cases | The local API saves Markdown only when write mode is enabled and blocks writes in read-only mode. | Implemented |
| Automated | `packages/vault-core/src/index.test.ts` - Markdown write preservation cases | Saved content preserves Markdown syntax and remains scoped to the active root. | Implemented |

## Verified By

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `raw edit and explicit save persists through the local API @write` | Raw Markdown edits can be typed, saved explicitly through the local API, hidden again after the saved baseline updates, and remain visible after reload. | Passing via `pnpm test:e2e:write` |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `blocks save in read-only mode without writing` | Read-only mode blocks explicit saves before any write request while preserving the local draft. | Passing via `pnpm exec playwright test --grep "read-only"` |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `keeps unsaved draft visible after save failure @write` | Failed local API saves keep the draft visible, leave the save action available, and show the server error. | Passing via `DASHBOARD_READONLY=false pnpm exec playwright test --grep "save failure|raw edit"` |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when selecting another file` | File selection prompts before discarding an unsaved draft, supports cancel, and proceeds only after explicit discard. | Passing via `pnpm exec playwright test --grep "protects unsaved"` |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when refreshing or changing directory` | Refresh and active-directory changes prompt before discarding an unsaved draft and preserve the draft when canceled. | Passing via `pnpm exec playwright test --grep "protects unsaved"` |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `edits rendered Markdown presentation while preserving raw source` | Rendered mode remains editable, shows live Markdown presentation affordances, preserves exact raw source after switching back to raw, and does not write on mode switch. | Passing via `pnpm exec playwright test --grep "rendered|unsupported"` |
| Automated | `apps/server/src/http.test.ts` - `blocks writes in read-only mode`, `allows writes when read-write mode is explicit` | The local API enforces read-only mode and returns saved note content in write mode. | Passing via `pnpm test` |
| Automated | `packages/vault-core/src/index.test.ts` - `preserves frontmatter when writing raw content` | Vault-core writes exact raw Markdown content under the active root. | Passing via `pnpm test` |
| Automated browser | Full read-only browser suite | Existing directory selection, tree browsing, properties, rendered/raw behavior, read-only blocking, draft protection, and empty states still pass. | Passing via `pnpm test:e2e` |
| Automated browser | Full write-mode browser suite | Write-mode save success and save failure recovery pass against an isolated fixture copy. | Passing via `pnpm test:e2e:write` |

## Verification Gaps

- No known verification gaps remain. Lifecycle promotion to `implemented` is pending explicit user confirmation.

## Notes

- Planning signal: `frontend_developer` for edit mode UX, raw/rendered editing behavior, dirty-state indicators, save controls, and unsaved-change protection.
- Planning signal: `backend_developer` for write API behavior, read-only enforcement, local file write safety, and post-save note parsing.
- Planning signal: `test_engineer` for browser coverage across save success, read-only blocking, save failure, rendered editing, and unsaved navigation protection.
- Planning signal: `building-components` for accessible editor controls, save button states, and keyboard-friendly editing workflows.
- This story extends DASH-004. DASH-004 owns viewing and toggling between raw/rendered modes; DASH-005 owns edit mode, explicit save, rendered editing, and draft-loss protection.
- Implementation started on `feature/dash-005-edit-and-save-markdown`.
- Raw edit dirty-state and save success are implemented and covered by write-mode Playwright against an isolated fixture copy.
- Read-only save blocking and failed-save recovery are implemented and covered by Playwright.
- Unsaved-change protection is implemented for file selection, refresh, and active-directory changes and covered by Playwright.
- Rendered edit mode uses CodeMirror live-preview decorations instead of a separate rich-text editor stack, preserving the raw Markdown source as the single draft.
- promotion_pending: implemented - implementation and automated verification are complete; lifecycle promotion is awaiting explicit user confirmation.
