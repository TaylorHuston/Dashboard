# Proposal: Settings Panel

## Why

Dashboard now has visible app-owned state under `.dashboard/`, including file-based config and the disposable SQLite index database. The UI still exposes the active directory as a prominent sidebar panel and shows read/write mode as a text badge in the sidebar brand area. As Dashboard grows more app configuration, those controls need a single settings surface instead of scattering operational details through the main note-browsing chrome.

This change proposes a settings pop-up modal opened from a gear icon in the left sidebar. The modal should expose current app configuration details from `.dashboard/`, starting with the local index database path as read-only information, and it should become the home for changing the active directory.

## What Changes

- Replace the sidebar brand read-only/read-write text badge with a gear icon button that opens Settings.
- Add a settings modal that displays current local Dashboard state, including the path to `.dashboard/index.sqlite`.
- Move the active-directory display and directory-changing control from the left sidebar into Settings.
- Preserve the existing local directory browser, validation, root-switch, draft-discard, and read-only/read-write semantics.
- Keep all settings shown in this change read-only except the existing active-directory selection workflow.

## Epic Actions

### New Epic Directories

- None proposed.

### Existing Epic Directory Updates

- Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.

## Epic Story Changes

- Added:
  - `DASH-010: Open Settings Panel` under `DASH-E001`, preserving the repo's existing legacy app-wide Story ID convention.
- Modified:
  - `DASH-001: Choose Markdown Directory in UI` should be reconciled so active-directory visibility and the Choose Directory entry point live in Settings instead of the persistent sidebar directory panel.
  - `DASH-007: Store Dashboard App State Under Root` should add user-visible read-only exposure of `.dashboard/index.sqlite` through Settings, without changing the app-state storage contract.
- Removed:
  - Persistent left-sidebar Active Directory panel.
  - Persistent read-only/read-write text badge in the sidebar brand area.

## Change Folder

- Original active location: `docs/changes/2026-07-02-settings-panel/`
- Closed location: `docs/changes/closed/2026-07-02-settings-panel/`

## Impact

- Product: Settings becomes the canonical UI home for local app configuration and active-directory management.
- Code: `apps/web/src/App.tsx` and `apps/web/src/styles.css` need modal and sidebar chrome changes; the web `VaultSummary` type should include the existing `appState.indexDatabasePath` value returned by the server.
- Tests: E2E coverage should verify the gear opens Settings, index DB path is displayed, active directory can be changed from Settings, and draft protection still applies.
- Docs: README, Epic truth, and this change ledger should describe Settings and the relocation of active-directory controls.
- ADRs: Not required. This change uses the existing `.dashboard/` app-state and disposable-index decisions.

## Changelog Impact

- Required: yes
- Category: Changed
- Public summary: Move active-directory controls into a Settings modal and expose the local Dashboard index database path.

## Open Questions

- None blocking. Future editable settings, index rebuild controls, source-control guidance for `.dashboard/`, and broader plugin/config management are deferred.
