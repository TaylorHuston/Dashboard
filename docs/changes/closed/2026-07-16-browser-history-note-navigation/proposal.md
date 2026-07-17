# Proposal: Browser History Note Navigation And Rendered Tables

## Why

Before this Change, Dashboard kept the selected note only in React state. Opening notes from the file tree, search, or a Rendered wikilink did not create a browser-history entry or identify the note in the URL, so Browser Back left Dashboard instead of returning to the previously opened note. Reloading or copying the current URL also lost the selected-note context.

## What Changes

- Represent the selected note in the browser URL as an encoded vault-relative Markdown path.
- Create one browser-history entry for each successful user-requested transition to a different note, regardless of whether it originated in the file tree, search, or a Rendered wikilink.
- Make Browser Back and Forward traverse previously opened Dashboard notes while in-app history exists, then retain normal browser behavior at the history boundary.
- Restore a valid URL-selected note on initial load or reload and fail safely when the URL path is missing, invalid, unsafe, or absent from the loaded note inventory.
- Route owned Back and Forward through the existing autosave flush, conflict/failure, read-only, and confirmed-discard transition policy, and protect dirty traversal beyond Dashboard with native browser leave confirmation.
- Replace rather than append history when a selected note is renamed, when Dashboard canonicalizes initial/default selection, or when the active directory changes; reject stale prior-root identity across mounted refresh and full reload.
- Extend the existing source-preserving Rendered grammar to valid GFM pipe tables so headers, body rows, cells, and declared column alignment read as a coherent table away from the focused active line or selection, including after focus leaves an editor line whose exact source was revealed.
- Keep the exact table source in the one persistent CodeMirror document: Source remains literal, escaped-pipe display follows backslash parity, the active/selected table row reveals its exact pipes and delimiter syntax, collapsed delimiter line numbers do not overlap visible rows, malformed or unsupported table-like text remains literal, and narrow layouts contain wide-table overflow within the editor.
- Refine only the existing intermediate overlay dismissal controls: keep one anchored Files/Context edge toggle, hide the desktop-only persistent toggle at tablet widths, omit generic overlay-header X controls, and retain the mobile full-drawer X.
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
- Modify `DASH-E001/DASH-004` Requirement R3 so Rendered includes parser-backed GFM tables with exact-source reveal, literal fallback, bounded projection, and responsive overflow while retaining one persistent editor document.
- Modify `DASH-E001/DASH-005` Requirement R3 so Back/Forward transitions use the same flush-or-protect lifecycle as other source switches, including cancel and late-response isolation.
- Modify `DASH-E001/DASH-006` Requirement R3 so a successful rename replaces the current note URL without creating a stale pre-rename history entry.
- Modify `DASH-E001/DASH-001` Requirement R2/R3 so a root switch clears or replaces URL-selected note identity and never resolves an old root's relative path against the new root.
- Modify `DASH-E001/DASH-012` Requirement R4-S6 so each intermediate overlay is dismissed by its one anchored panel-specific edge toggle without a duplicate desktop control or generic X; preserve the existing pane model, breakpoints, and mobile drawer.
- Do not add a component-shaped routing or table Story or a new Epic; history remains part of the existing note-navigation journey, while table presentation belongs to the existing `DASH-004` editing journey.

## Scope Decisions

- Confirmed: Browser Back and Forward should navigate between opened notes as users expect, and the selected note should be represented by its full vault-relative Markdown path in the URL.
- Confirmed: URLs contain an encoded vault-relative path such as `Areas/Deep/Roadmap.md`, never a private absolute filesystem path, note body, root path, or `file://` URL.
- Confirmed: Browser-history transitions remain subject to Dashboard's existing guarded autosave and discard policy.
- Confirmed scope expansion: valid GFM pipe tables should render properly in Rendered while preserving exact Markdown source and Dashboard's existing Live Preview interaction model.
- Confirmed baseline: use Coordinator's current parser-backed table presentation as a visual reference where Dashboard product geometry permits: enable the Lezer GFM `Table` extension, preserve its validity/alignment ownership, reveal the whole active or selected source row, and contain wide-table overflow in the CodeMirror scroller. Playwright remediation evidence showed Coordinator's grid-on-`.cm-line` DOM mechanism and Lezer's alias-pipe cell split were unsafe for Dashboard, so Dashboard retains the visual grammar with a source-backed row widget and bounded wikilink-aware cell segmentation.
- Confirmed: Source mode always shows literal table syntax; malformed, incomplete, column-invalid, plugin-owned, or otherwise unsupported table-like syntax stays literal and editable in Rendered rather than being guessed from pipe characters.
- Confirmed late responsive-control refinement: at intermediate widths, Files and Context retain one anchored panel-specific open/close toggle at their owning edge; desktop-only persistent controls are hidden at that breakpoint, overlay headers do not add generic X controls, and the mobile full-drawer X remains unchanged.
- Deferred: heading/block anchors, same-note history, browser history for editor mode, caret, search query, panes, overlays, or sidebar state; broader responsive-pane redesign beyond the accepted close-control refinement; cross-vault URLs; hosted/shareable links; server-side routes; navigation after Dashboard is no longer running; full Obsidian/plugin table dialects; table authoring commands; and a separate rendered document or WYSIWYG surface.
- Assumptions: a query parameter is an acceptable URL representation; the exact parameter name may be implementation-local but must be documented and tested. The selected default is `?note=<encoded-vault-relative-path>`.
- Assumptions: Browser Back beyond Dashboard-owned note entries may leave the app normally. Dashboard does not trap the browser at the first in-app entry.
- User decisions that shaped the Story/Requirement split: the reported behavior is note navigation, not a general routing redesign, so existing Stories are reconciled rather than adding a new Story.
- User decisions that shaped the table scope: the user explicitly requested this capability through `--replan`; it is reconciled into existing Story `DASH-004` rather than creating a component-shaped Story or new Epic.

## Change Folder

- Planned location: promoted; private draft removed
- Former active location: `docs/changes/2026-07-16-browser-history-note-navigation/`
- Closed location: `docs/changes/closed/2026-07-16-browser-history-note-navigation/`
- The retained folder slug records the original Change identity; the approved table expansion is explicit in this proposal, design, tasks ledger, and affected Epic truth.

## Impact

- Product: note navigation becomes reloadable and compatible with native Browser Back/Forward while retaining draft protection, and valid GFM tables become readable without leaving exact-source editing.
- Code: retain the browser-history integration and extend Dashboard's bounded CodeMirror syntax-tree projection with the GFM `Table` parser extension plus presentation-only row/cell decorations. No filesystem or HTTP authority moves into the editor.
- Tests: retain history coverage and add parser/helper tests, Storybook interaction/accessibility evidence, and fixture-backed Playwright for table alignment, exact-source preservation and reveal, malformed fallback, long/wide tables, and responsive overflow.
- Docs: reconcile `DASH-E001`, README navigation/editor summary, architecture/testing/style guidance where useful, and the user-facing changelog.
- ADRs: not required; both the browser-local integration and the bounded parser-extension/presentation change are reversible within the existing architecture.

## Release Communication Impact

- Required: yes.
- Record / section: repository `CHANGELOG.md`, existing `Unreleased` user-facing navigation entry plus the `Changed` entry for Rendered tables.
- Public summary: Dashboard note URLs retain the selected note, Browser Back/Forward traverse previously opened notes without bypassing draft protection, and valid Markdown tables are readable in Rendered while preserving exact source.

## Open Questions

- None. The product and safety boundaries were resolved before implementation and remain satisfied by the current evidence.
