# Proposal: Browser History Note Navigation

## Why

Before this Change, Dashboard kept the selected note only in React state. Opening notes from the file tree, search, or a Rendered wikilink did not create a browser-history entry or identify the note in the URL, so Browser Back left Dashboard instead of returning to the previously opened note. Reloading or copying the current URL also lost the selected-note context.

## What Changes

- Represent the selected note in the browser URL as an encoded vault-relative Markdown path.
- Create one browser-history entry for each successful user-requested transition to a different note, regardless of whether it originated in the file tree, search, or a Rendered wikilink.
- Make Browser Back and Forward traverse previously opened Dashboard notes while in-app history exists, then retain normal browser behavior at the history boundary.
- Restore a valid URL-selected note on initial load or reload and fail safely when the URL path is missing, invalid, unsafe, or absent from the loaded note inventory.
- Route Back and Forward through the existing autosave flush, conflict/failure, read-only, and confirmed-discard transition policy.
- Replace rather than append history when a selected note is renamed, when Dashboard canonicalizes initial/default selection, or when the active directory changes.
- Preserve Dashboard's current editor, sidebar, search, YAML, Pi, Source/Rendered, autosave, rename, and local API behavior.

## Target Repositories

- This repository (role: local-web-app).

## Epic Actions

### New Epic Directories

- None proposed.

### Existing Epic Directory Updates

- Modify `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.

## Epic Story Changes

- Modify `DASH-E001/DASH-002` so selected-note navigation owns URL identity, deep-link restoration, and browser Back/Forward across tree, search, and wikilink entry points.
- Modify `DASH-E001/DASH-005` Requirement R3 so Back/Forward transitions use the same flush-or-protect lifecycle as other source switches, including cancel and late-response isolation.
- Modify `DASH-E001/DASH-006` Requirement R3 so a successful rename replaces the current note URL without creating a stale pre-rename history entry.
- Modify `DASH-E001/DASH-001` Requirement R2/R3 so a root switch clears or replaces URL-selected note identity and never resolves an old root's relative path against the new root.
- Do not add a component-shaped routing Story or a new Epic; this is part of the existing note-navigation journey.

## Scope Decisions

- Confirmed: Browser Back and Forward should navigate between opened notes as users expect, and the selected note should be represented by its full vault-relative Markdown path in the URL.
- Confirmed: URLs contain an encoded vault-relative path such as `Areas/Deep/Roadmap.md`, never a private absolute filesystem path, note body, root path, or `file://` URL.
- Confirmed: Browser-history transitions remain subject to Dashboard's existing guarded autosave and discard policy.
- Deferred: heading/block anchors, same-note history, browser history for editor mode, caret, search query, panes, overlays, or sidebar state; cross-vault URLs; hosted/shareable links; server-side routes; and navigation after Dashboard is no longer running.
- Assumptions: a query parameter is an acceptable URL representation; the exact parameter name may be implementation-local but must be documented and tested. The selected default is `?note=<encoded-vault-relative-path>`.
- Assumptions: Browser Back beyond Dashboard-owned note entries may leave the app normally. Dashboard does not trap the browser at the first in-app entry.
- User decisions that shaped the Story/Requirement split: the reported behavior is note navigation, not a general routing redesign, so existing Stories are reconciled rather than adding a new Story.

## Change Folder

- Planned location: promoted; private draft removed
- Active location: `docs/changes/2026-07-16-browser-history-note-navigation/`
- Closed location: `docs/changes/closed/2026-07-16-browser-history-note-navigation/`

## Impact

- Product: note navigation becomes reloadable and compatible with native Browser Back/Forward while retaining draft protection.
- Code: add a browser-only URL/history adapter and integrate it with parent-owned selected-note transitions, initial loading, rename, and directory switching. No filesystem or HTTP authority moves into the editor.
- Tests: focused history-state/helper tests, App integration/Storybook coverage where deterministic, and fixture-backed Playwright for deep links, Back/Forward, guard/recovery, rename, root switch, races, encoding, and responsive entry points.
- Docs: reconcile `DASH-E001`, README navigation summary, architecture/testing guidance where useful, and user-facing changelog.
- ADRs: not required; this is a reversible browser-local integration within the existing architecture.

## Release Communication Impact

- Required: yes.
- Record / section: repository `CHANGELOG.md`, `Unreleased` user-facing navigation entry.
- Public summary: Dashboard note URLs retain the selected note and Browser Back/Forward traverse previously opened notes without bypassing draft protection.

## Open Questions

- None. The product and safety boundaries are implementation-ready.
