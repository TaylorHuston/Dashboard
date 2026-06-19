---
id: DASH-004
status: implemented
created: 2026-06-12
modified: 2026-06-18
last_verified:
---

# Toggle Rendered and Raw Markdown

## Story

As a user,
when I view a note,
I want to toggle between a rendered view and a raw Markdown view,
so that I can either read the note comfortably or inspect and edit the exact Markdown source.

## Acceptance Criteria

- When a Markdown note is selected, the editor area provides a clear toggle between rendered view and raw Markdown view.
- Raw Markdown view shows the note source exactly as loaded, including YAML frontmatter, wiki links, embeds, Dataview blocks, and task syntax.
- Rendered view presents the selected note as readable Markdown while preserving access to the raw source through the toggle.
- Switching between rendered and raw views does not change the selected file, discard draft content, or write to disk.
- If the raw Markdown has unsaved draft changes, rendered view reflects the current draft content rather than stale loaded content.
- Notes without a selected file show an appropriate empty state for both view modes.
- Invalid or unsupported Markdown syntax does not crash the editor area; raw Markdown remains available.
- The toggle is keyboard-accessible, exposes the active mode to assistive technology, and keeps focus behavior predictable when switching modes.
- The view mode is local UI state only and does not send note content to an external service.

## Planned By

No remaining planned implementation files are known.

## Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `apps/web/src/App.tsx` | Primary | Owns rendered/raw mode state, accessible mode controls, raw editor display, rendered preview display, draft-aware switching, and selected-note empty states. Recheck when editor layout, selected-note state, or mode switching changes. |
| `apps/web/src/MarkdownEditor.tsx` | Primary | Provides the CodeMirror-backed raw editor and rendered presentation mode decorations for headings, strong text, inline code, task checkboxes, frontmatter styling, and draft-preserving edits. Recheck when raw/rendered editor behavior changes. |
| `apps/web/src/MarkdownPreview.tsx` | Supporting | Provides the rendered-mode empty state when no note is selected. Recheck when empty-state rendering or preview fallback behavior changes. |
| `apps/web/src/styles.css` | Supporting | Styles the mode toggle, rendered Markdown typography, code blocks, task checkboxes, and empty states. Recheck when editor or preview layout changes. |
| `apps/web/package.json` | Supporting | Declares the local editor/rendering dependencies used by the web app. Recheck when editor or renderer package choices change. |
| `test/fixtures/vault/Dashboard.md` | Fixture support | Provides headings, YAML frontmatter, task syntax, wiki-link syntax, and embed syntax for rendered/raw browser verification. Recheck when fixture-backed rendered/raw scenarios change. |
| `test/fixtures/vault/Today.md` | Fixture support | Provides Dataview fenced-code syntax for unsupported Obsidian syntax verification. Recheck when fixture-backed unsupported-syntax scenarios change. |

## Planned Verification

No remaining planned verification.

## Verified By

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `shows a raw and rendered editor mode toggle with raw source active by default` | The selected note shows Raw and Rendered mode controls, Raw is active by default, and raw source includes YAML delimiters, wiki-link syntax, and embed syntax. | Passing |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `renders the selected note as readable Markdown` | Rendered mode shows readable Markdown headings and GFM task checkboxes, keeps wiki-link and embed syntax visible, and presents frontmatter with rendered-mode styling rather than hiding source access. | Passing |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `renders plain dash list items as bullets in rendered mode` | Rendered mode replaces plain dash list markers with bullet presentation while keeping list text readable and preserving source access through Raw mode. | Passing |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `renders unsaved raw draft changes without writing to disk` | Rendered mode reflects current draft content, switching back to raw preserves the draft, and no note write API request is made during mode switches. | Passing |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `keeps mode switching keyboard accessible and selected note stable` | The Rendered control can be focused and activated from the keyboard, exposes active state, keeps the selected file stable, and leaves YAML properties visible. | Passing |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `keeps unsupported Obsidian syntax readable and raw mode available` | Dataview fenced-code syntax stays readable in rendered mode and remains available as exact source in raw mode. | Passing |
| Automated browser | `tests/e2e/dashboard-fixture.spec.ts` - `shows empty states in both editor modes when no note is selected` | Raw and rendered modes both show a clear no-note-selected empty state when the Markdown list is empty. | Passing |

## Verification Gaps

- No known implementation-readiness gaps for DASH-004 after the rendered bullet-list repair.
- Wikilink linking/rendering remains intentionally out of scope for DASH-004 because current Story notes defer full Obsidian semantic rendering; create or revise a follow-up Story if wikilinks should become navigable/rendered links.

## Notes

- Planning signal: `frontend_developer` for the editor mode toggle, rendered Markdown presentation, draft-aware mode switching, and keyboard-accessible controls.
- Planning signal: `test_engineer` for browser verification covering mode switching, draft preservation, empty/error states, and accessibility checks.
- Planning signal: `building-components` for accessible segmented controls or equivalent toggle UI.
- This story should not add autosave or implicit writes; saving Markdown remains a separate editing/write-safety concern.
- Implementation note: rendered mode uses the local CodeMirror editor with presentation decorations over the current draft instead of replacing the editor with a separate rendered document. This keeps editing and source fidelity available while improving readability.
- Implementation note: `MarkdownPreview.tsx` remains as the rendered-mode empty-state fallback when no note is selected; selected-note rendered mode is owned by `MarkdownEditor.tsx`.
- Implementation note: rendered mode now presents plain dash list items with bullet markers while preserving the exact Markdown source in raw mode.
- Implementation note: Obsidian-specific wiki links, embeds, Dataview blocks, and YAML frontmatter remain visible/readable as source-like content; full Obsidian semantic rendering, including navigable wikilinks, is intentionally deferred.
- Implementation and automated verification evidence cover the current acceptance criteria; awaiting Taylor acceptance before promotion to `verified`.
