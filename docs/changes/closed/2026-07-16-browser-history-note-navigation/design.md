# Design: Browser History Note Navigation And Rendered Tables

## Context

Before the history implementation in this Change, `apps/web/src/App.tsx` owned `selectedPath` only as React state. Tree, search, and complete-wikilink activation converged on `requestNoteSelection`, but no code called `pushState`, `replaceState`, or listened for `popstate`, so all notes shared `/` and Browser Back returned to the prior page outside Dashboard. Commits `baa9a48` and `35f4427` now implement and record the approved browser-history behavior; that evidence remains current while the table expansion is applied.

The just-closed UI reconciliation explicitly classified URL-backed Back/Forward behavior as a separate Change. Before this Change, Dashboard had no URL-backed note identity or owned History API adapter. This Change extends the existing navigation and source-lifecycle Stories without reopening that historical Change.

During owner validation, the user identified that Markdown pipe tables remained literal in Dashboard's Rendered mode. Before the table expansion, Dashboard initialized CodeMirror with the default Markdown language but did not enable Lezer's GFM `Table` extension or produce table row/cell presentation ranges. Coordinator's current editor established the bounded parser-backed reference now implemented here: valid GFM tables are accepted and aligned from parser-owned table/delimiter nodes, bounded Dashboard-aware logical cells preserve complete wikilink aliases, exact source remains canonical, focused active rows reveal literal syntax and reproject when focus leaves, malformed tables stay literal, and wide tables overflow only inside the editor.

## Goals / Non-Goals

**Goals:**

- Give each selected note a stable, encoded, vault-relative URL identity.
- Make note-opening actions create useful browser history and make Back/Forward restore prior/next notes.
- Restore a valid URL-selected note after reload.
- Apply existing autosave/discard protections to browser-driven source changes.
- Keep rename, root switching, rapid navigation, and async source reads coherent.
- Avoid exposing absolute local paths or broadening browser filesystem authority.
- Present valid GFM pipe tables coherently in Rendered without creating a second document or renderer.
- Preserve exact table source, focus-scoped active-line/selection reveal with blur reprojection, bounded visible-range work, accessibility, and narrow-layout containment.
- Keep exactly one anchored panel-specific dismissal toggle visible at each intermediate overlay edge while retaining the established responsive pane model and mobile full-drawer X.

**Non-Goals:**

- A general client router, multi-page application shell, server route, or new HTTP API.
- Absolute filesystem paths, vault-root identifiers, note content, or credentials in URLs.
- History entries for Source/Rendered mode, selection, caret, scroll, panes, search text, dialogs, overlays, or sidebar state.
- Heading/block anchors, same-note anchor navigation, cross-vault links, hosted sharing, or offline navigation without the local Dashboard runtime.
- Changes to the editor architecture, autosave semantics, responsive pane model/breakpoints/content, YAML, Pi, search, or filesystem authority beyond the accepted parser-backed Rendered grammar and narrow intermediate close-control refinement.
- A WYSIWYG table editor, table toolbar, lossy HTML preview, full Obsidian/plugin table dialect support, or inferred rendering for malformed pipe text.

## Planning Interview / Story Refinement

- Scope boundary reviewed: the original URL-backed selected-note navigation scope remains intact, and the user explicitly approved the adjacent source-preserving Rendered-table expansion; other workbench state remains ephemeral or governed by existing persistence.
- User decisions: Browser Back and Forward should work as expected, probably by including the full note link in the URL.
- Assumptions: "full link" means the complete vault-relative Markdown path, encoded in a query parameter; exposing a machine-local absolute path would be unnecessary and privacy-sensitive.
- Deferred scope: anchors, cross-vault identity, shareable hosted URLs, and general routing.
- Story boundaries challenged: a new routing Story would describe an implementation mechanism. `DASH-002` already owns selecting and navigating notes, while `DASH-005`, `DASH-006`, and `DASH-001` own the affected lifecycle edges.
- Requirements refined: direct URL restoration, push/replace semantics, Back/Forward, invalid URL recovery, guard cancellation/replay, rename, root switch, rapid navigation, and privacy.
- Scenario gaps considered: no note, same-note selection, URL encoding, deleted/missing note, unsafe traversal input, in-flight autosave, read-only/failed/conflicted draft, late reads, rapid Back/Forward, rename, and directory switch.
- Scope expansion classification: approved adjacent capability added to the active Change at the user's explicit `--replan` request. It modifies existing `DASH-004 R3` observable truth and does not justify a new Epic or component-shaped Story.
- Late responsive-control classification: owner feedback refined existing `DASH-012 R4-S6` without changing pane content, breakpoints, persistence, or navigation. The tablet overlay's owning edge trigger becomes its only open/close control, desktop-only persistent controls stay hidden at that breakpoint, and mobile retains its combined-drawer X.
- Coordinator comparison: adopt its Lezer GFM `Table` extension, parser-owned table validity/alignment, whole-active-row reveal, exact-source assertions, malformed fallback, and editor-local overflow. Preserve Dashboard's bounded logical-cell reconciliation for complete wikilink aliases plus its Rendered default, 800px document measure, typography, YAML/Pi context, autosave, wikilink navigation, and surrounding workbench.
- Table Scenario gaps considered: leading/trailing pipes, alignment markers, escaped pipes, empty/interior cells, inline supported Markdown, short/excess rows, malformed delimiters, tables inside parser-valid containers, active row/selection, whole-document selection, long tables outside the initial parse viewport, read-only mode, and narrow/wide geometry.
- Open questions that block implementation: none.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: modified scope

#### Story Changes

- Added: no Story.
- Modified: `DASH-002`, `DASH-005`, `DASH-006`, and `DASH-001` Requirements/Scenarios, implementation maps, verification maps, and gaps.
- Modified: `DASH-004` Requirement R3, implementation map, verification map, and gaps for source-preserving GFM table presentation.
- Modified: `DASH-012` Requirement R4-S6 and verification map for one anchored panel-specific intermediate overlay toggle with no duplicate desktop control or generic X.
- Removed: no accepted capability.

#### Observable Truth

##### DASH-002 Requirement R3: URL-Backed File Selection And Root Changes

The system SHALL keep the selected Markdown note represented by an encoded vault-relative URL path, create history for successful transitions to different notes, restore valid URL selection, and clear stale selection when the active root changes.

- `R3-S1`: selecting a different note from the tree loads it and pushes one history entry containing its encoded vault-relative path.
- `R3-S2`: selecting a different note from search or a resolved Rendered wikilink uses the same URL/history behavior as tree selection.
- `R3-S3`: Browser Back or Forward restores the corresponding Dashboard note and URL while a Dashboard-owned note entry exists.
- `R3-S4`: loading or reloading a URL with a valid note path restores that exact inventory note after the root and note list are ready.
- `R3-S5`: an absent, malformed, unsafe, missing, or non-inventory note path fails closed, does not request an arbitrary file, and canonicalizes the first loaded inventory note when one exists or the no-note state when it does not. An inventory-valid destination whose read later fails is replaced with the canonical no-note/error state rather than leaving a stale note URL.
- `R3-S6`: selecting the already active note does not create a duplicate history entry; navigating beyond Dashboard-owned history retains normal browser behavior for clean state, while a dirty draft receives native browser leave confirmation.
- `R3-S7`: changing the active root clears/replaces note URL state before resolving notes under the new inventory, including after a full reload, so a relative path from the old root cannot be redirected to a same-path note in the new root.
- `R3-S8`: URL state contains only the encoded vault-relative Markdown path and does not expose the absolute active root or note content.

##### DASH-005 Requirement R3: Browser-History Draft Safety

- Revise `R3-S3` to include Browser Back/Forward alongside tree, search, and wikilink source transitions.
- Add a Scenario stating that an eligible dirty source flushes and waits before the requested history transition commits.
- Add a Scenario stating that blocked transitions restore the currently active owned history entry while the discard dialog is open; Keep Editing leaves source and forward/back stacks coherent, while confirmed discard replays the original requested history delta exactly once.
- Extend `R3-S9` so rapid or superseded Back/Forward reads cannot project a stale source, URL, draft, version, title, YAML, or Pi context.

##### DASH-006 Requirement R3: Rename URL Coherence

- Add a Scenario stating that a successful rename replaces the current history entry with the new encoded path and does not append a stale old-path entry; failed/canceled rename leaves URL and history unchanged.

##### DASH-001 Requirement R2/R3: Root-Switch URL Coherence

- Extend successful root switching and failure recovery so a confirmed switch canonicalizes note URL identity for the new root, while cancel/failure preserves the original root, note, and URL.

##### DASH-004 Requirement R3: Source-Preserving Rendered Presentation

- Add `R3-S7`: in Source, valid and invalid table syntax remains exact literal Markdown; in Rendered, a valid GFM pipe table away from the active line or selection presents its header and body rows as a consistent aligned grid using delimiter-declared left, center, and right alignment.
- Refine existing `R3-S2` and add `R3-S8`: while the editor is focused, a caret or selection intersecting a supported line or table row reveals its exact source; when focus leaves the editor, the retained caret/selection no longer suppresses readable presentation. The transition never moves selection, creates a second representation, or changes the canonical draft.
- Add `R3-S9`: escaped pipes read visually according to backslash parity while their escape source remains exact, and escaped pipes, empty cells, supported inline Markdown, omitted trailing cells, and parser-valid container tables retain parser-owned validity/alignment plus bounded Dashboard-aware logical-cell placement; malformed/incomplete/column-invalid tables and unsupported table-like/plugin syntax remain literal and editable.
- Add `R3-S10`: table projection remains bounded to visible parser-backed ranges and refreshes as the background parser advances; long tables become readable as parsed, and wide tables scroll within the editor without causing page-level horizontal overflow or changing Dashboard's centered approximately 800px measure.
- Add `R3-S11`: Rendered table presentation preserves the editor's accessible exact-source contract and visible caret/focus behavior in writable and read-only desktop, intermediate-overlay, and mobile layouts.

#### Implemented By

History is implemented by `apps/web/src/browserHistory.ts` for URL resolution and the owned-entry state machine, and by `apps/web/src/App.tsx` for inventory-bound initialization, shared selection commands, guarded pop restoration/replay, native dirty-draft leave confirmation, rename replacement, opaque root epochs, and a tab-scoped prior-root check that makes reload fail closed after an external root switch. Table presentation is implemented by the direct `@lezer/markdown` dependency in `apps/web/package.json` plus `apps/web/src/MarkdownEditor.tsx`, `apps/web/src/markdownPresentation.ts`, and `apps/web/src/styles.css` with one shared GFM parser configuration, bounded parser-owned table acceptance/alignment, Dashboard-aware logical cells, exact active-row reveal, accessible presentation widgets, collapsed-delimiter line-number suppression, and editor-local overflow while retaining parent-owned source lifecycle and one exact CodeMirror document.

#### Verified By

History remains verified by `apps/web/src/browserHistory.test.ts` and `tests/e2e/dashboard-fixture.spec.ts`. Table evidence includes 21 focused parser/source-range tests plus three editor-lifecycle tests, the `RenderedReprojectsAfterEditorBlur`, `RenderedTables`, and `RenderedTableNarrowOverflow` production-component Storybook interactions within the 35-test accessibility suite, and disposable-fixture Playwright covering presentation, escaped-pipe visual text with exact source retained, focused active-row reveal followed by blur reprojection, fallback, background parsing, autosave continuity, and responsive overflow.

#### Verification Gaps

- Owner manual confirmation is pending for real Back/Forward feel, deep-link reload, discard cancellation/replay, desktop/intermediate/mobile entry points, and representative table presentation/source reveal.

#### Supersedes / Reconciles

- Earlier wording that selected-note state comes only from tree/search/wikilink selection is broadened to include URL initialization and browser history.
- `DASH-005 R3-S3/R3-S9` evidence now distinguishes browser-history guard and race proof from existing source-transition proof.
- `DASH-006 R3` and `DASH-001 R2/R3` explicitly describe URL replacement behavior.
- Existing `DASH-004 R3-S4` literal fallback remains authoritative for unsupported Obsidian/plugin syntax; new table Scenarios narrowly move parser-valid GFM pipe tables into the supported grammar without weakening that fallback.
- The closed `2026-07-14-ui-cleanup-and-reconciliation` record remains historical and unchanged; its deferred browser-history note becomes the provenance for this Change rather than stale implementation truth.
- Manual confirmation status updates expected: new Change remains `pending user` until the implemented browser workflow is confirmed.

## Technical Options

### Option 1: Native History API With A Note Query Parameter

- Summary: encode the vault-relative note path in `?note=...`; use `pushState`, `replaceState`, `popstate`, and Dashboard-owned entry metadata.
- User impact: conventional URLs, reload restoration, and native Back/Forward behavior.
- Implementation complexity: moderate because guarded pop navigation needs an explicit restore/replay state machine.
- Reversibility: high; browser-local adapter can be removed without changing server contracts or stored data.
- Client surfaces: App selected-note lifecycle plus a focused URL/history helper.
- API / contract shape: no HTTP change; a documented browser URL convention and internal `history.state` schema.
- Frontend/backend boundary: browser owns navigation state; server continues validating all note reads against the opened root.
- Data / schema impact: none.
- Auth / security impact: validate decoded paths against the loaded inventory and expose no absolute root or content.
- Testability: pure helper tests plus deterministic Playwright Back/Forward and reload.
- Operational risk: incorrect pop cancellation can corrupt history or loop; owned entry indices and replay suppression bound the risk.
- Fit with project conventions: strong; minimal dependency and parent-owned navigation.

### Option 2: Hash-Based Note URLs

- Summary: store the encoded note path after `#` and listen for `hashchange`.
- User impact: Back/Forward and reload can work, but the URL conflates note identity with future same-note anchors.
- Implementation complexity: similar guard/replay complexity.
- Reversibility: high.
- Client surfaces: same as Option 1.
- API / contract shape: no HTTP change.
- Frontend/backend boundary: unchanged.
- Data / schema impact: none.
- Auth / security impact: same validation requirement.
- Testability: good.
- Operational risk: anchor semantics become harder to add cleanly later.
- Fit with project conventions: acceptable but weaker URL semantics.

### Option 3: Add A Client Router

- Summary: introduce React Router or an equivalent and model note selection as a route.
- User impact: could support future pages, but provides no immediate benefit beyond the selected note.
- Implementation complexity: highest; expands App composition, tests, dependencies, and deployment fallback concerns.
- Reversibility: lower because routing tends to spread through components.
- Client surfaces: broad workbench shell changes.
- API / contract shape: potentially requires Vite/server fallback routing.
- Frontend/backend boundary: risk of unnecessary server coupling.
- Data / schema impact: none.
- Auth / security impact: same path validation requirement.
- Testability: good but with more setup.
- Operational risk: unnecessary structural churn.
- Fit with project conventions: weak for the current single-route need.

### Table Option A: Enable Lezer GFM Table Nodes In The Existing Projection

- Summary: add a direct `@lezer/markdown` dependency, initialize CodeMirror Markdown with the GFM `Table` extension, and project parser-owned rows, cells, delimiters, and alignment through the existing bounded Rendered decorations.
- User impact: valid tables become readable while the exact draft, caret, selection, history, autosave, and Source mode remain unchanged.
- Implementation complexity: moderate; row-level grid treatment and exact-source widgets must compose with current inline decorations and active-line exclusion.
- Reversibility: high; confined to parser configuration, presentation ranges/decorations, and CSS.
- Testability: strong through pure range tests, Storybook computed styles/source checks, and deterministic E2E.
- Risk: sparse/container tables and background parser progress require explicit evidence; wide rows must not create page overflow.
- Fit: strongest; it matches Dashboard's current syntax-tree architecture and Coordinator's proven implementation.

### Table Option B: Infer Tables With Regular Expressions

- Summary: detect pipe-delimited lines in the current document independently of the Markdown parser.
- User impact: simple examples could render, but escaped pipes, containers, malformed delimiters, inline syntax, and column validity become heuristic.
- Implementation complexity: initially low but correctness and maintenance cost grow quickly.
- Reversibility: high.
- Testability: possible but would duplicate Markdown grammar.
- Risk: false positives can hide editable source and violate literal fallback.
- Fit: weak; the editor already prefers parser-owned ranges over fragile regular expressions.

### Table Option C: Separate Rendered HTML Table Preview

- Summary: use a second Markdown renderer to produce semantic HTML tables outside CodeMirror.
- User impact: strong static rendering but breaks the accepted source-preserving Live Preview editing model and mode continuity.
- Implementation complexity: high because draft, selection, scroll, editing, focus, autosave, and conflict state would have two surfaces.
- Reversibility: lower.
- Testability: broad and duplicated.
- Risk: source drift and a second renderer with different syntax behavior.
- Fit: rejected by DASH-004 product truth.

## Selected Approach

Use Option 1. Introduce a small framework-free browser-history adapter that parses and serializes one `note` query parameter, validates decoded candidates through exact membership in the loaded Markdown inventory, and records Dashboard-owned history metadata with a stable entry key, monotonic index, session identifier, and opaque root epoch. The epoch contains no root path and rotates only after a successful root switch. A tab-scoped session record retains the last loaded absolute root outside URL/history state so a full reload can compare authority before resolving the note URL; missing or unavailable session storage with an existing owned entry fails closed.

User-requested transitions to a different note first pass the existing draft-transition coordinator. After transition approval, Dashboard pushes the destination URL and selects the source. Initial/default resolution, invalid URL canonicalization, successful rename, and root changes replace the current entry rather than adding navigation noise. No note read occurs solely because a decoded string resembles a path; the candidate must match the current loaded inventory.

`popstate` is modeled as a transition request, not an immediate source replacement. Because the browser changes URL first, Dashboard synchronously starts a suppressed restoration to the current owned entry before awaiting autosave transition preparation. A successful flush or confirmed discard replays the originally requested delta once; Keep Editing stays on the restored source and preserves the native forward/back stack. Suppression matches the expected entry identity/index rather than using a global boolean, and a newer external pop intent supersedes an older pending intent. An entry from a prior opaque root epoch is never resolved against the current inventory; it is canonicalized to the current root's no-note state without issuing a note read so a same-relative-path note cannot be rebound across roots. Traversal to an outer/unowned document remains native browser behavior, with `beforeunload` installed only while the canonical draft is dirty so pending, failed, conflicted, or read-only edits cannot disappear silently.

The browser URL never includes `summary.vaultRoot`, an absolute path, note content, or source version. Existing server-side root/path confinement remains authoritative.

For tables, retain Table Option A's parser-backed source model but replace its unsafe first-pass DOM mechanism. Export one Dashboard Markdown parser-extension configuration shared by the production editor and focused tests. Add Lezer's GFM `Table` extension without importing Coordinator code or creating a cross-repository package. Extend the current `ReadableMarkdownRange` union with table row, cell, syntax, and delimiter ranges derived from syntax-tree nodes. Cache delimiter alignment metadata per parsed table and continue to exclude active/selected whole-line intervals before decorations are built.

Do not turn CodeMirror's `.cm-line` into a CSS grid: CodeMirror-owned cursor/widget buffers and nested replacement widgets are structural children, not logical cells. Replace each inactive logical table row with one non-atomic, source-backed row widget whose internal child owns the grid. Remove that widget whenever the caret or selection intersects the row so the exact canonical source and visible caret return in the same persistent EditorView. Build the widget with DOM APIs only, keep its exact source represented for the textbox accessibility contract, and render only the already-supported bounded inline presentation plus resolved complete-note wikilinks inside its logical cells. The delimiter row uses its own source-backed collapsed replacement.

Lezer remains authoritative for accepting a GFM table, but its block parser treats an unescaped pipe inside `[[Target|Alias]]` as a table delimiter before Dashboard's inline wikilink extension runs. For accepted rows only, derive logical cell boundaries with one bounded Dashboard-aware scan that ignores escaped pipes and complete wikilink intervals. Ambiguous, incomplete, over-budget, or plugin-owned syntax remains literal. Visual unescaping pairs preceding backslashes so odd runs of one, three, or five preserve zero, one, or two literal backslashes before the pipe without changing source. The compact visual baseline uses equal fixed `8rem` tracks, `3px 10px` cell padding, header weight `700`, no outer/per-cell grid, at most one quiet header separator, and a collapsed delimiter row whose line number is suppressed while collapsed to avoid overlapping the next visible number. The source-backed widget is `inline-grid` so CodeMirror cursor buffers share its line box rather than creating extra lines above and below it. The CodeMirror scroller owns horizontal overflow for tables wider than the centered 800px document column; the page/workbench must not acquire horizontal overflow. The existing background-parser advancement observer remains the refresh trigger, and projection traversal stays bounded to visible line intervals.

Treat a pathological single visible table row as literal rather than generating unbounded grid DOM. Table validity remains parser-owned, but presentation applies fixed defensive budgets for per-row source length, declared columns, and emitted cell/syntax decorations. The implementation records and tests the selected limits, avoids source-derived HTML or CSS, and uses only numeric bounded grid metadata. A long table with ordinary bounded rows remains eligible because projection work is still limited to visible lines.

## Experience Design

- Applicability: existing product conventions are sufficient; no separate `/sdd-design` pass is required.
- Confirmed direction: use native browser controls and the existing discard dialog/status behavior; add no new in-app navigation chrome.
- User confirmation: the user explicitly requested expected Back/Forward behavior and URL-backed file identity.
- Reference artifacts: current Dashboard workbench and its existing tree/search/wikilink source transitions.
- Table reference: Coordinator's current `MarkdownEditor`, parser-range helper, table Storybook interactions, and narrow-overflow behavior are comparison evidence only; Dashboard keeps its own component, default Rendered mode, product geometry, and lifecycle.

### User Flow And Information Architecture

Opening a note changes the URL. Back returns to the preceding opened note; Forward restores the next note. Reload restores the note named in the URL. The visible workbench structure does not change.

### Responsive Composition

Behavior is viewport-independent. Tree, search, and wikilink actions retain their existing desktop, intermediate-overlay, and mobile-drawer close/focus behavior. At intermediate width, each owning edge trigger remains anchored above its open overlay and changes from the panel's open icon to its left/right close icon; desktop-only persistent collapse controls are hidden so only one control occupies each edge, and the overlay header adds no generic X. The full-width mobile supporting drawer retains its explicit X dismissal because it closes the combined tabbed surface rather than one sidebar.

Table rows keep the same column tracks within one table at desktop width. On intermediate/mobile widths, a wide table overflows horizontally inside the editor scroller instead of shrinking text illegibly or widening the page.

### Component And State Contract

The parent App owns URL/history synchronization and injects no browser authority into CodeMirror. Existing selected-note loading, autosave, title, YAML, and Pi projections follow the adopted source identity.

The selected-note title/actions, metadata, and editor toolbar share CodeMirror's measured text inset rather than the outer edge of its line-number/fold gutter. The editor component reports that presentation-only geometry to its parent; the centered inclusive 800px editor measure, gutter ownership, document source, and responsive workbench remain unchanged.

### Accessibility And Interaction

Native browser controls need no duplicate buttons. Back/Forward does not deliberately move focus solely because history changed; existing source-loading behavior and accepted tree/search/wikilink mobile close behavior remain authoritative. The discard dialog retains its focus trap, Escape/Keep Editing cancellation, and explicit Discard action.

Rendered tables remain one editable textbox over exact Markdown, not a second document or atomic nested editor. A source-backed row presentation may contain a resolved wikilink action, but pointer or keyboard entry into the row must restore literal source and the visible caret without a focus jump. Replaced row/delimiter syntax remains represented in the editor accessibility source contract without duplicate inaccessible text.

### Visual Direction

No visual redesign or new controls. Table presentation uses restrained header emphasis, consistent cell gaps/alignment, no unnecessary outer grid border, and the existing Rendered typography.

### Open Design Questions

None.

## Client And API Boundary

- Current clients: the local Vite browser workbench.
- Plausible future clients: none affected; history is browser-specific state.
- Reusable product capabilities: canonical vault-relative note identity and existing guarded source transitions.
- API or typed contract: no HTTP change; define a narrow typed internal URL/history-state contract.
- OpenAPI plan, if HTTP-facing: not applicable.
- Backend platform exposed directly to clients?: no; existing local API remains the only filesystem boundary.
- Client-specific presentation or local state: URL, `history.state`, pending pop intent, and replay/restoration suppression.
- Rationale: browser history is client-local orchestration, while note existence and content authority remain in the loaded inventory and confined local API.

## Alternatives Considered

- Option: store the absolute file path in the URL.
  - Why not: it leaks private machine/root information, is unnecessary for selection, and weakens root-bound identity.
- Option: push history before autosave/guard approval.
  - Why not: failed or canceled transitions would leave URL and source inconsistent and create avoidable repair work.
- Option: cancel pop navigation by pushing the old note again.
  - Why not: it destroys or distorts the Forward stack. Owned indices allow restoration and exact replay instead.
- Option: use only `replaceState`.
  - Why not: reload would work but Back/Forward would still have no note trail.

## Why This Approach

It delivers the requested browser behavior with the smallest architectural surface, reuses Dashboard's strongest lifecycle protections, and keeps private filesystem identity out of the URL. The owned-index restore/replay model addresses the non-obvious fact that `popstate` fires after the browser changes entries without trapping normal history beyond Dashboard-owned note transitions.

## ADRs

- Required: no.
- ADR path: not applicable.
- Decision summary: use a browser-local query parameter and native History API adapter for selected-note state, plus the direct Lezer GFM `Table` extension in Dashboard's existing bounded source-preserving projection.
- Reconsider when: Dashboard gains multiple true routes, hosted/shareable URLs, cross-vault identities, same-note anchor navigation, a broader Markdown dialect, or a product requirement for shared cross-surface parser architecture.

## Implementation Constraints

- Preserve the exact existing source-transition policy and opened-root/sourceIdentity isolation.
- Validate URL paths by exact membership in the current note inventory before reading; do not rely on string normalization alone.
- Encode/decode Unicode, spaces, `#`, `?`, `%`, and nested separators without lossy round trips.
- Do not create duplicate entries for the current note or history entries for failed/canceled transitions.
- Do not intercept navigation beyond Dashboard-owned entries.
- Successful rename uses replace semantics; successful active-root replacement rotates an opaque root epoch and clears stale note identity before new-root resolution. Failed or canceled root changes preserve the existing epoch and URL.
- Keep history and pending-intent objects free of note bodies, versions, absolute roots, and other sensitive state.
- Do not add a routing dependency unless implementation evidence invalidates the selected option and triggers replan.
- Add the GFM `Table` parser extension as a direct dependency and share the same parser configuration between production and focused tests.
- Derive valid table structure from CodeMirror/Lezer syntax nodes; do not infer it from independent line regular expressions.
- Keep all table decorations source-exact, active-line/selection aware, background-parser aware, and bounded to visible ranges.
- Apply explicit per-row source-length, column-count, and decoration-count budgets; over-budget parser-valid rows remain literal and editable.
- Preserve supported inline Markdown within table cells and keep malformed, incomplete, column-invalid, plugin-owned, and unsupported table syntax literal.
- Structural rows/cells are excluded only by true literal contexts; supported complete-note wikilink intervals inside eligible cells must not suppress table structure.
- Keep table overflow inside `.cm-scroller`; do not change the centered approximately 800px editor measure or page-level responsive pane behavior.

## Verification Strategy

- Focused automated tests: retain history helper coverage; add parser-range cases for valid headers/body/alignment, escaped pipes and backslash parity, inline Markdown/wikilinks, sparse/empty/excess cells, parser-valid containers, malformed/column-invalid fallback, active-row exclusion, exact source slices, visible-range bounds, late background parsing, a long ordinary table, and an over-budget wide row that remains literal without excessive ranges.
- Browser safety tests: cover external root replacement across both mounted refresh and full reload, dirty traversal beyond Dashboard-owned history through native leave confirmation, and visible gutter-glyph separation around collapsed delimiter lines.
- Broad supporting gates: `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:storybook`, `pnpm build-storybook`, `git diff --check`, and scoped `sdd validate`.
- Storybook: add production-component Rendered table interaction, editor-blur reprojection, and narrow-overflow stories asserting same-baseline cell bounding boxes, compact row height, shared column starts, declared alignment, supported inline presentation, exact source, focused active-row/whole-selection reveal, readable reprojection after focus leaves, visible caret, accessible source, and no page-level overflow.
- Deterministic E2E: retain history journeys; add representative table source proving visible alias and trailing cells, row/cell bounding-box geometry, Rendered presentation, Source parity, focused active-row reveal followed by blur reprojection, read-only behavior, autosave round trip, mode preservation, long/background-parsed rows, desktop/intermediate/mobile editor-local overflow, and selected-note header alignment to the live CodeMirror text inset. Browser screenshots are inspected after geometry assertions pass; a green overflow flag alone is not visual evidence.
- Live-provider or external-service playtests: not applicable.
- Manual UI confirmation: retain the history walkthrough, then compare representative tables side by side with Coordinator for header/body rhythm, column alignment, active-row syntax reveal, escaped/inline content, long/wide behavior, and Source parity at desktop and narrow widths.
- Debug/log inspection: use request counts and source identities in deterministic tests; do not log private absolute paths or note bodies.

## Decisions

- Use `?note=<encoded-vault-relative-path>` as the canonical URL shape.
- Use native History API, not a router or hash route.
- Validate candidates through exact current-inventory membership.
- Push only successful transitions to a different note; replace for initialization, canonicalization, rename, and root changes.
- Restore/replay blocked pop transitions with owned indices rather than push-on-cancel.
- Use Lezer's GFM `Table` extension in Dashboard's existing bounded parser-backed projection; do not add regex inference, a separate renderer, or a shared Coordinator package.

## Risks / Trade-Offs

- History restoration is a small state machine with loop risk; pure controller tests and deterministic E2E are mandatory.
- A copied local URL is meaningful only when Dashboard is running against a compatible active root; it is not a portable share link.
- A note deleted after its history entry was created may be revisited later; the invalid/missing recovery path must canonicalize safely without arbitrary reads.
- Browser unload still cannot reliably await asynchronous autosave; this Change improves in-app history transitions but does not remove the existing unload limitation.
- CodeMirror line decorations cannot safely make `.cm-line` a grid because CodeMirror owns additional structural children. Keep grid layout inside one source-backed row widget, preserve the editable textbox/accessibility-source contract, and prove source reveal before accepting the mechanism.
- Very wide tables require local horizontal scrolling; this is preferable to lossy wrapping or page-level overflow but needs explicit narrow-layout evidence.
