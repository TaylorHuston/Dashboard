# Design: Settings Panel

## Context

Dashboard currently shows the active directory in a dedicated left-sidebar panel with a `Choose` button. The sidebar brand also shows a read-only/read-write text badge. The local API summary already returns app-state paths, including `.dashboard/index.sqlite`, but the web client type and UI do not expose those paths.

The requested change is primarily an information architecture and UI consolidation: put local app configuration and active-directory management behind a gear icon settings modal, while keeping note browsing, search, editing, and draft safety focused in the main workbench.

## Goals / Non-Goals

**Goals:**

- Add a gear icon button in the left sidebar that opens a Settings modal.
- Replace the persistent sidebar read-only/read-write badge with that gear icon.
- Display the active root, current mode, note count, and `.dashboard/index.sqlite` path in Settings.
- Move the existing active-directory change workflow into Settings.
- Preserve root validation, active-root switching, index rebinding/reconciliation, and unsaved-draft protection.

**Non-Goals:**

- Do not add editable settings beyond the existing active-directory change.
- Do not add an index rebuild, reset, delete, compact, or migration control.
- Do not make `.dashboard/config.json` editable from the UI.
- Do not change `.dashboard/` storage location, SQLite schema, or disposable-index semantics.
- Do not add command palette settings, plugin settings, sync settings, or source-control policy.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: added and modified scope

#### Story Changes

- Added:
  - `DASH-010: Open Settings Panel`
- Modified:
  - `DASH-001: Choose Markdown Directory in UI`
    - R1 should change from persistent sidebar visibility to settings-accessible active-directory and mode visibility.
    - R2 should keep modal directory browsing but make Settings the entry point for the Choose Directory workflow.
  - `DASH-007: Store Dashboard App State Under Root`
    - Add settings visibility for the derived index database path.
- Removed:
  - The active-directory panel as a persistent left-sidebar section.
  - The sidebar brand read-only/read-write text badge.

#### Supersedes / Reconciles

- Earlier Story, Requirement, Scenario, or boundary wording this change supersedes:
  - `DASH-001/R1` currently says the active directory path and read-only/read-write mode are visible before a Markdown file is opened. This should be reconciled so those details are available in Settings rather than always visible in the sidebar.
  - `DASH-001/R2-S1` currently names the Choose Directory control as the direct entry point. This should be reconciled so the gear opens Settings and Settings contains the directory-changing entry point.
  - Cross-story concern "Write clarity" should remain true by making mode visible in Settings and keeping write actions explicit.
- `Verified By` or `Verification Gaps` entries that must be rewritten or reclassified:
  - Existing E2E and Epic evidence for active-directory visibility and Choose Directory should be updated to the new Settings entry path.
  - Manual UI confirmation should be `pending Taylor` because this is a visible navigation/control change.
- Closed or active change artifacts likely to need lifecycle/status cleanup:
  - No closed change folders need mutation unless implementation reveals stale closeout claims. The active Epic must be authoritative.
- Manual confirmation status updates expected:
  - Add a manual walkthrough for opening Settings, reading the index DB path, and changing active directory from Settings.

#### Story DASH-010: Open Settings Panel

As a local Dashboard user, I want a settings panel for app-level local state and controls, so that browsing and editing stay focused while configuration details remain discoverable.

##### Requirement R1: Settings Entry Point

The system SHALL expose Settings from a gear icon in the left sidebar.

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

##### Implemented By

| Path | Role |
|---|---|
| `apps/web/src/App.tsx` | Settings gear, modal state, summary app-state display, focus handling, and Settings-to-directory-browser launch path. |
| `apps/web/src/styles.css` | Settings icon button, modal layout, read-only path rows, responsive path wrapping, and focus states. |
| `tests/e2e/dashboard-fixture.spec.ts` | Browser coverage for Settings open/close, app-state display, directory switch, fixture-root reset, and draft-guard continuity. |
| `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` | Durable Epic truth for `DASH-001`, `DASH-007`, and `DASH-010`. |
| `README.md` | Supporting user-facing documentation for Settings and active-directory management. |
| `CHANGELOG.md` | Public-safe release note under `Unreleased` / `Changed`. |

##### Verified By

| Requirement / Scenario | Evidence | Status |
|---|---|---|
| `DASH-010/R1-S1`, `DASH-010/R1-S2`, `DASH-010/R2-S1`, `DASH-010/R3-S1`, `DASH-010/R3-S2`, `DASH-010/R4-S2` | `tests/e2e/dashboard-fixture.spec.ts` - `opens settings with local app state and closes back to the gear` | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| `DASH-010/R2-S2`, `DASH-010/R3-S3` | `tests/e2e/dashboard-fixture.spec.ts` - `changes active directory from settings and refreshes settings paths` | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| `DASH-010/R3-S2` | `tests/e2e/dashboard-fixture.spec.ts` - `opens and closes the directory chooser safely` | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| `DASH-010/R4-S1` | `tests/e2e/dashboard-fixture.spec.ts` - `protects unsaved edits when refreshing or changing directory` | Passing via `pnpm exec playwright test --grep "settings\|directory chooser\|refreshing or changing directory"` |
| `DASH-010/R1-R4` | `pnpm typecheck`; `pnpm --filter @dashboard/web typecheck` | Passing |

##### Verification Gaps

- Taylor manual UI confirmation is required because the change relocates visible navigation and settings controls.

## Epic File Rules

- Stories live inside the Epic `epic.md` file.
- Do not create `docs/stories/` or individual Story files.
- Preserve legacy app-wide Story IDs because this Epic already uses `DASH-001` through `DASH-009`.
- Use `DASH-010` as the next app-wide Story ID unless implementation discovers a conflicting accepted Story.
- Restart Requirement IDs inside `DASH-010`: `R1`, `R2`, `R3`, `R4`.
- Scope Scenario IDs to their Requirement: `R1-S1`, `R1-S2`, `R2-S1`, etc.

## Technical Options

### Option 1: Settings Modal Reuses Existing Directory Browser In-Place

- Summary: Add a Settings modal opened by the gear icon. Inside that modal, show read-only settings and host the existing directory browser flow as a settings subview when the user chooses to change directories.
- User impact: One settings surface; no nested modals; active-directory management feels like part of Settings.
- Implementation complexity: Medium; requires separating directory browser state/rendering enough to live under Settings.
- Reversibility: High; mostly UI composition and tests.
- Client surfaces: Web UI only, using existing local API routes.
- API / contract shape: Reuse `GET /api/vault/summary`, `GET /api/directories/browse`, and `PUT /api/vault/root`; update web summary type for `appState.indexDatabasePath`.
- Frontend/backend boundary: Browser remains a local API client; filesystem validation stays in server/vault-core.
- Data / schema impact: None.
- Auth / security impact: Must not show private note content or raw config contents in Settings.
- Testability: Strong through E2E and existing server tests.
- Operational risk: Low; root switch remains the existing correctness path.
- Fit with project conventions: Best fit; keeps privileged filesystem behavior out of React.

### Option 2: Gear Opens Settings, Choose Opens Existing Separate Directory Modal

- Summary: Add a lightweight Settings modal that closes or stays behind while the existing directory browser modal opens separately.
- User impact: Faster to implement, but the user experiences two modal surfaces for one settings task.
- Implementation complexity: Low to medium.
- Reversibility: High.
- Client surfaces: Web UI only, using existing API routes.
- API / contract shape: Same as Option 1.
- Frontend/backend boundary: Same as Option 1.
- Data / schema impact: None.
- Auth / security impact: Same as Option 1.
- Testability: Good, but modal focus and escape behavior needs extra care.
- Operational risk: Medium UI risk from stacked or sequential modals.
- Fit with project conventions: Acceptable, but less polished.

### Option 3: Add A Dedicated Settings API Endpoint

- Summary: Add `GET /api/settings` or similar to return a settings view model separate from vault summary.
- User impact: No immediate visible difference.
- Implementation complexity: Medium; introduces another API surface for information already available in summary.
- Reversibility: Medium.
- Client surfaces: Web UI and possible future clients.
- API / contract shape: New settings endpoint.
- Frontend/backend boundary: Clean, but likely premature.
- Data / schema impact: None.
- Auth / security impact: Must avoid exposing raw config/private content.
- Testability: Strong route-level tests.
- Operational risk: Low, but creates contract churn.
- Fit with project conventions: Reasonable later when settings become editable; too much for this read-only first settings view.

## Selected Approach

Use Option 1 as the product shape, with the allowed sequential modal fallback for implementation. Add a Settings modal opened by a gear icon in the left sidebar brand area. Remove the sidebar brand read-only/read-write badge and remove the persistent Active Directory panel from the left sidebar. Settings displays the active directory, current mode, note count, and the `.dashboard/index.sqlite` path from the active summary. The directory-changing workflow is reachable from Settings and reuses the existing directory browse/confirm logic and `requestDraftDiscard` guard. To avoid stacked modal focus traps, activating `Choose Directory` closes Settings and opens the existing directory browser, then returns focus to the Settings gear when canceled.

Implementation updates the web `VaultSummary` type to include the already-returned `appState` object rather than adding a new server endpoint. The directory browser remains a separate dialog launched from Settings because this keeps the existing file-browse flow intact while preserving focus, cancellation, and draft safety.

## Client And API Boundary

- Current clients: Vite React web UI.
- Plausible future clients: local desktop shell, CLI diagnostics, settings export/import, plugin/config UI.
- Reusable product capabilities: active-root summary, app-state path summary, directory browsing, root switching.
- API or typed contract: `GET /api/vault/summary` should be typed in the web client with `appState.directoryPath`, `appState.configPath`, and `appState.indexDatabasePath`; existing directory browse and root switch routes remain authoritative.
- OpenAPI plan, if HTTP-facing: No OpenAPI document exists in this repo. This change should keep server tests as the contract evidence.
- Backend platform exposed directly to clients?: No. The browser receives local summary strings from the local API; filesystem validation and path resolution stay server-side.
- Client-specific presentation or local state: Settings modal open/closed state, settings subview state, focus return, and directory-browser UI state.
- Rationale: The summary route already exposes app-state paths, so duplicating that shape through a settings route would add contract surface before there are editable settings.

## Alternatives Considered

- Option: Keep Active Directory in the sidebar and add Settings only for index DB path.
  - Why not: It leaves app-level controls scattered and does not satisfy the request to move active-directory control into Settings.
- Option: Add editable config fields now.
  - Why not: The current request explicitly says no option to change anything for `.dashboard` settings yet.
- Option: Hide read-only/read-write mode entirely.
  - Why not: The repo's existing safety model says write mode should remain explicit; Settings can contain it while removing the sidebar badge.

## Why This Approach

This is the smallest change that creates a durable Settings home without changing storage, indexing, or write semantics. It keeps the browser focused on presentation and state transitions, reuses existing local API paths, and avoids prematurely designing a full settings schema or endpoint.

## ADRs

- Required: no
- ADR path: not applicable
- Decision summary: This change follows existing decisions that `.dashboard/config.json` is app-owned source configuration and `.dashboard/index.sqlite` is disposable derived state.
- Reconsider when: Settings becomes editable beyond active-root selection, introduces a new persisted settings schema, or exposes settings to non-web clients.

## Implementation Constraints

- Use an icon button for Settings; prefer an existing icon library if the app already has one, otherwise keep a simple accessible button without adding a dependency solely for one icon.
- The gear button needs an accessible label such as `Open settings`.
- Avoid nested modal traps if the directory browser remains a separate dialog.
- The index DB path must be read-only display text, not an input that implies editability.
- Long local paths must wrap or scroll without breaking the modal layout.
- Do not show note bodies, raw config JSON, search snippets, or private vault content in Settings.
- Keep read-only mode behavior unchanged: note writes/renames stay blocked, search and directory browsing stay available, and app-state initialization behavior remains as already implemented.

## Verification Strategy

- Focused automated tests:
  - Server test only if the summary contract changes materially; otherwise existing summary tests should be updated for the web-consumed `appState.indexDatabasePath` contract.
- Broad supporting gates:
  - `pnpm test`
  - `pnpm typecheck`
  - `pnpm build`
- Deterministic E2E:
  - Gear opens and closes Settings.
  - Settings displays active directory, mode, note count, and `.dashboard/index.sqlite`.
  - Active directory can be changed from Settings using the fixture alternate vault.
  - Unsaved draft guard applies when changing active directory from Settings.
  - Sidebar no longer shows the persistent Active Directory panel or read-write text badge.
- Live-provider or external-service playtests:
  - Not applicable.
- Manual UI confirmation:
  - Pending Taylor: confirm the settings modal placement, gear affordance, path readability, and relocated directory flow feel right.
- Debug/log inspection:
  - Not required unless implementation reveals summary/path issues.

## Decisions

- Settings starts as a modal, not a route or persistent side panel.
- `.dashboard/index.sqlite` is shown read-only.
- Active-directory change is the only settings action in this change.
- No ADR is needed for this proposal.

## Risks / Trade-Offs

- Moving mode text behind Settings reduces persistent write-mode visibility. The mitigation is to keep mode clearly visible inside Settings and preserve explicit save/write affordances.
- Reusing the directory browser inside Settings may require careful focus management. If this becomes fragile, implementation should choose the simplest accessible single-modal flow and record the final behavior in the Epic.
- Local paths can be long. The modal must handle wrapping without cutting off important path text.
