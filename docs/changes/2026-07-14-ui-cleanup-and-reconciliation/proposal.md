# Proposal: UI Cleanup and Reconciliation

## Why

Dashboard already has the correct local-first three-pane workbench and the core interactions needed for daily Markdown work, but its visual implementation predates the current shared foundation. Warm-neutral tokens, system fonts, hand-authored icons, mixed control geometry, and uneven state treatments now diverge from the Zinc, Geist, Lucide, focus, motion, and density conventions used across Taylor's current workbenches.

The initial result was visual drift rather than a product-flow defect. Later approved expansions delivered the responsive overlays, one persistent parser-backed CodeMirror editor, and versioned conflict-safe note writes. The user then expanded the Change to finish the editor reconciliation: adopt Coordinator's current visual metrics and control grammar, rename the user-facing modes to `Source` / `Rendered`, replace explicit button saving with guarded Obsidian-like autosave, and update decorations when CodeMirror's background parser advances. Manual acceptance feedback then showed that the prior implementation was only partially reconciled: Dashboard used an effective Source line-height of `1.6` where Coordinator's CodeMirror content resolves to `1.4`, title Rename and Cancel still shared bordered styling, and product/planning truth retained superseded explicit-save vocabulary. The 2026-07-16 acceptance remediation corrected those gaps. Independent review then found two bounded safety defects: a stale tab could redirect an autosave or rename into a newly active root when path and content version matched, and closed responsive scrims remained named controls in the accessibility tree. The review remediation binds note reads/writes/renames to the root from which the source was opened and removes closed scrims from assistive technology while Dashboard remains the distinct PKM product with its stronger source, parser, filesystem, YAML, Pi, and navigation lifecycle protections. During the remaining owner walkthrough, literal `[[wikilinks]]` exposed one more product mismatch: complete note wikilinks must be readable navigation in Rendered and open their target note through Dashboard's existing guarded note-selection path, while their exact source remains canonical and directly editable. The fresh review of that navigation slice also closed two boundary defects: stale source content and a newly returned rename version could otherwise combine into a later silent overwrite, and uppercase `.MD` inventory entries did not follow the resolver's otherwise case-insensitive Markdown-extension contract.

## What Changes

- Reconcile Dashboard dark mode to the shared three-level Zinc surface hierarchy.
- Use Geist Sans for interface text and Geist Mono for paths, code, IDs, timestamps, and other technical metadata.
- Normalize spacing, radii, control heights, touch targets, borders, and pane density around the shared 4px rhythm.
- Replace familiar hand-authored action icons with named Lucide React icons while preserving accessible control names.
- Make focus, hover, active, selected, disabled, read-only, loading, empty, error, saving, saved, and unavailable states visually consistent and distinguishable.
- Standardize direct-control motion, panel motion, and reduced-motion behavior.
- Reconcile the file tree and flat search-result presentation while preserving their current density, wrapping, hierarchy, and behavior.
- At or below the existing 760px breakpoint, replace the stacked file-browser region with a left-edge overlay drawer containing `Files` and `Context` tabs. `Files` contains the current left-sidebar content; `Context` contains the current Properties and Pi surfaces.
- From 761px through 1120px, keep the editor primary and expose Files and Context as independently triggered left/right slideout overlays. Both begin closed, only one opens at a time, and their ephemeral presentation does not overwrite persisted desktop collapse or width preferences.
- Rename the persistent CodeMirror editor's user-facing modes from `Raw` / `Readable` to `Source` / `Rendered`, with Rendered as Dashboard's default source-preserving Live Preview surface over the same exact Markdown document.
- Reconfigure presentation through CodeMirror compartments so mode changes preserve draft text, undo history, selection, caret, focus, scroll position, dirty state, and conflict/error state.
- Use a bounded parser-backed presentation model for supported CommonMark constructs, with narrow lexical handling only for task markers, complete-note wikilink tokens, and protection of unsupported Obsidian/plugin syntax from accidental interpretation.
- Treat complete note wikilinks as one deliberately supported Obsidian extension in Rendered: show `[[Target]]` as `Target` and `[[Target|Alias]]` as `Alias` away from the active line, reveal the exact source when active, and let pointer or keyboard activation open the deterministically resolved target through the parent-owned guarded navigation command.
- Resolve wikilink targets only against the already loaded note inventory: a target containing `/` uses an exact normalized vault-relative path with optional `.md`; an unqualified target resolves only when its filename stem is unique across the inventory. Missing or ambiguous targets remain readable but unavailable and never navigate by guess.
- Keep incomplete wikilinks, embeds (`![[...]]`), same-note heading/block wikilinks, and all other unsupported Obsidian/plugin syntax literal and editable in this Change. A cross-note fragment may open its target note, but this Change does not scroll to the heading or block.
- Recompute Rendered decorations when CodeMirror's background syntax parser advances, not only after document, selection, or viewport updates.
- Replace the normal Save button with parent-owned autosave debounced approximately 750ms after the latest edit; keep at most one request in flight per source and queue newer drafts safely.
- Make `Cmd+S` / `Ctrl+S` immediately flush the same guarded autosave operation, including a pending newer draft behind an in-flight request.
- Pause autosave for read-only, conflicted, unavailable, invalid, and failed-save states; retain the exact draft and expose persistent `Reload source` for conflicts and explicit `Retry` for failures without an uncontrolled retry loop.
- Reconcile source switching, navigation, refresh, directory changes, and rename with the autosave coordinator so transitions flush and wait when safe or retain Dashboard's existing confirmed-discard guard.
- Adopt Coordinator's current compact segmented mode control, borderless filled Deep Steel Blue primary actions with white foregrounds, restrained surface secondary actions, border restraint, and touch-safe narrow-screen controls.
- Match Coordinator's current editor typography and geometry where Dashboard context permits and record the concrete source, Rendered, gutter, measure, padding, wrapping, and responsive metrics in this Change design.
- Correct the effective Source content line-height to Coordinator's `1.4` while preserving Dashboard's Rendered default and Rendered `1.68` line-height.
- Finish the semantic action grammar around the editor: Rename and Retry are primary filled Deep Steel Blue actions with white foregrounds; Cancel, Reload source, and non-destructive supporting actions are restrained borderless surface actions; destructive confirmation remains semantically danger-styled.
- Retain the implemented optimistic-concurrency note reads/writes so an autosave or keyboard flush with a stale version returns a conflict, retains the local draft, stops autosave, and offers explicit confirmed reload/discard recovery.
- Bind source reads, autosaves, title renames, and Pi prompt context to the opened directory root so another tab's process-global root switch cannot redirect a stale operation or provider context into a different directory; reject mismatches with a stable content-free conflict.
- Preserve untouched CRLF, CR, LF, and mixed line separators through edits, and close parser/presentation gaps for Setext headings, nested emphasis/strong, empty task markers, and inline HTML literal handling.
- Keep closed intermediate/mobile scrims out of the accessibility tree and expose their named dismissal action only while the corresponding overlay is open.
- Remove `MarkdownPreview`, `react-markdown`, and `remark-gfm` if implementation confirms they have no remaining production responsibility; a no-selection state alone does not justify a second renderer.
- Update Dashboard's app-owned style guide, affected Epic Requirements/Scenarios and evidence maps, Storybook states, deterministic E2E coverage, and user-facing changelog entry during implementation.
- Reconcile the private Dashboard PRD and retire the superseded conflict-safe-saving planned Change so Source/Rendered, autosave, and implemented versioned atomic persistence have one non-competing product truth.

The user-facing outcome is visual reconciliation plus explicit responsive access to both supporting panes. Dashboard's three-pane desktop flow remains unchanged. From 761px through 1120px, Files and Context are collapsed presentation overlays available from opposite edge triggers; at 760px and below, the editor remains persistent while the full-width combined Files/Context drawer slides from the left. Existing route paths, filesystem authority, feature workflows, desktop sidebar persistence, and product authority remain unchanged. The opaque source-version contract remains authoritative, and note writes plus title renames require the opened source version and directory root so a stale source or tab cannot silently overwrite or redirect an operation. The accepted sidebar geometry refinement still normalizes shared layout config: both desktop sidebars default to 320px and clamp to 260-480px through the existing vault-core helper and layout API. Saved left widths from the former 220-259px range therefore reload at 260px; saved widths already within 260-480px remain authoritative. The Dashboard Stitch workbench remains a visual reference rather than a structural specification; the responsive overlays are driven by direct user feedback, not structural prototype adoption.

## Target Repositories

- This repository (role: local-web-app).

## Epic Actions

### New Epic Directories

- None. Styling is not a new capability.

### Existing Epic Directory Updates

- `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- `docs/epics/DASH-E002-typed-metadata/epic.md`
- `docs/epics/DASH-E003-relations-and-discovery/epic.md`
- `docs/epics/DASH-E004-llm-assisted-knowledge-work/epic.md`

## Epic Story Changes

- Modify `DASH-E001/DASH-001` to make directory-dialog normal, focus, validation, disabled, recovery presentation, and stale-client root isolation explicit without changing directory selection.
- Modify `DASH-E001/DASH-002` to reconcile file-tree density, hierarchy, wrapping, selected state, keyboard focus, and mobile placement inside the `Files` drawer tab without changing browse behavior.
- Modify `DASH-E001/DASH-004` to rename the user-facing modes to Source/Rendered, keep Rendered as the default source-preserving Live Preview, adopt the exact Coordinator-derived typography/geometry baseline, make decorations react to background parse-tree advancement, and add source-preserving complete-note wikilink presentation and activation while retaining the existing single-view, source-identity, visible-range, long-document, and accessibility guarantees.
- Modify `DASH-E001/DASH-005` to replace explicit button saving with a guarded approximately 750ms autosave coordinator, keyboard flush, single-flight/queued-draft semantics, retry and conflict recovery, transition coordination, opened-root binding, restrained status feedback, and reuse of the same flush/wait/discard transition path for wikilink navigation while preserving read-only enforcement, rename safety, directory switching, search, YAML, and Pi-context behavior.
- Modify `DASH-E001/DASH-006` to reconcile title-edit, validation, collision, read-only, long-name, and stale-root rejection states without changing rename behavior.
- Modify `DASH-E001/DASH-010` to reconcile Settings hierarchy, controls, technical values, disabled/read-only states, and its mobile entry point within the `Files` tab without changing Settings behavior.
- Modify `DASH-E001/DASH-012` to own the shared workbench surface, typography, control, focus, motion, icon, touch-target, and revised responsive overlay contracts, including closed-scrim accessibility-tree exclusion under existing Requirement R4.
- Modify `DASH-E002/DASH-003` to reconcile property rows, technical values, empty state, invalid-YAML state, and mobile placement inside the `Context` drawer tab without changing metadata behavior.
- Modify `DASH-E003/DASH-009` to reconcile search input, loading, result, selected, no-result, and error states without changing query or result-selection behavior.
- Modify `DASH-E004/DASH-011` to reconcile plugin-disabled, provider-unavailable, streaming, queued, abort, error, and mobile `Context` tab states, then preserve its existing stale-context safety requirement by binding prompt context to the browser's opened root.
- Preserve every existing Story ID and keep the work in `DASH-E001`. Retain the responsive additions in `DASH-012 R4-S5/R4-S6`, and revise or add observable `DASH-004/DASH-005` Scenarios where the approved editor and conflict contracts materially changed; do not invent a component-shaped or styling Story.

## Scope Decisions

- Confirmed:
  - Preserve Dashboard's current three-pane desktop flow, navigation, interactions, and information architecture.
  - From 761px through 1120px, replace the inaccessible hidden-right-pane state with independent left Files and right Context overlays that begin closed and leave the editor primary.
  - At or below 760px, keep the editor continuously available and replace the stacked file-browser region with a left-edge overlay drawer containing `Files` and `Context` tabs.
  - Keep current file search/tree/Settings content in `Files`; keep current Properties and enabled Pi chat content in `Context`; do not add routes, inspector content, or capabilities.
  - Treat the Dashboard Stitch workbench as a visual reference only; do not import its top navigation, inspector content, or status-bar anatomy. The accepted drawer follows direct user feedback and Dashboard's existing content ownership.
  - Preserve current file-tree sizing, wrapping, quiet directory/file markers, tonal selected row, and flat search-result mode.
  - Use `#09090B` for the canvas, `#18181B` for primary work surfaces, and `#27272A` for raised, selected, interactive, or overlay surfaces.
  - Use the shared Deep Steel Blue (`#3F6F99`) for actions, links, focus, and neutral information; filled blue controls use semantic white (`#FFFFFF`) text and icons. Use Burnished Orange (`#E58A3A`) sparingly for emphasis and identity detail; do not retain Verdigris as a product accent or alter semantic success, warning, and danger roles.
  - Use Geist Sans for controls and prose, Geist Mono for genuinely technical content, named Lucide icons for familiar actions, semantic radii, a 4px rhythm, and the shared control-height taxonomy.
  - Preserve existing navigation, filesystem confinement, read-only enforcement, note-data fidelity, auth, storage-schema, and safety boundaries; retain the implemented note-version DTO and content-free conflict response while requiring the opened version and root on note writes and renames, plus the opened root on Pi prompt context.
  - Keep Dashboard and Coordinator as separate products. Adapt Coordinator's app-local editor architecture and interaction model without importing its SDD/Git/workflow product model or modifying Coordinator.
  - Keep one exact Markdown document canonical, make Rendered the default Dashboard writing mode, and retain Source as a polished first-class exact-source mode. `Rendered` names source-preserving Live Preview, not a second renderer, WYSIWYG document, or lossy representation.
  - Support complete note wikilinks as source-preserving Rendered navigation. The editor may present an accessible link affordance, but target resolution and navigation remain parent-injected and must use the same guarded transition path as file-tree and search selection.
  - Resolve a qualified path containing `/` relative to the vault root, accepting an optional `.md` suffix; resolve every unqualified target only when exactly one loaded note has the matching filename stem, even when one duplicate sits at the vault root. Never select an arbitrary target when a stem is missing or ambiguous.
  - Keep filesystem and HTTP authority outside the editor component; the editor receives controlled draft state and parent-injected flush/retry/reload commands only.
  - Keep the versioned local API authoritative while a parent-owned autosave coordinator debounces approximately 750ms, permits one request in flight per source, queues newer drafts, pauses after conflict/failure or when writes are unavailable, and exposes explicit recovery.
  - Preserve Dashboard title rename, YAML/frontmatter context, unsaved-draft guards, directory switching, search, Pi context, responsive sidebars, and centered approximately 800px document column.
  - Normalize the existing sidebar layout defaults and width bounds in vault-core and through the existing layout API: both sides default to 320px and clamp to 260-480px; legacy saved left widths from 220-259px clamp to 260px on read.
- Deferred:
  - Light-mode reconciliation.
  - Top navigation, bottom status-bar redesign, mobile routes or bottom navigation, new inspector sections, swipe-only navigation, and any other structural ideas shown by prototypes beyond the accepted two-tab drawer.
  - Authentication and provider-onboarding UI.
  - New metadata, relation, backlink, or LLM workflows.
  - A third preview mode, a normal Save button, WYSIWYG document conversion, full Obsidian semantic rendering beyond complete note wikilink navigation, cross-repository component packaging, automatic conflict merge/overwrite, uncontrolled automatic retries, and persisted editor-mode preference.
  - Embed rendering, wikilink creation/autocomplete, backlinks, cross-vault or external-URL resolution, heading/block scrolling, same-note heading navigation, alias indexing, and automatic wikilink rewriting after title rename.
- Assumptions:
  - Existing feature state and handlers are sufficient apart from the accepted shared sidebar default/bounds normalization and client-local responsive overlay state; implementation may adjust semantic markup for dialogs, tabs, focus management, icons, and accessibility.
  - Font and icon packages remain browser-only dependencies and introduce no network calls at runtime.
  - Existing Storybook MSW fixtures and fixture-backed Playwright environment can represent the required visual states safely.
  - The already loaded `NoteSummary[]` inventory is sufficient for deterministic note-target resolution; this refinement needs no filesystem scan, index-schema change, or new HTTP route.
  - Content-derived source versions can remain transport-safe opaque strings and need no database migration.
- User decisions that shaped the Story/Requirement split:
  - On 2026-07-15, the user selected visual-only reconciliation, explicitly preserved the existing flow and interactions, rejected structural prototype adoption, and directed planning to modify existing Epic Stories rather than create a styling Epic.
  - On 2026-07-15, after independent review, the user explicitly revised the narrow-screen contract: the left sidebar should slide in from the left and provide tabs for the current left- and right-sidebar content.
  - On 2026-07-15, the user explicitly revised the intermediate contract: both supporting sidebars remain available as collapsed-by-default overlays from their owning edges.
  - On 2026-07-15, the user explicitly approved an editor-architecture scope expansion biased toward Coordinator's single-instance Raw/Readable editor, integrated toolbar, keyboard save, and optimistic conflict recovery while retaining Dashboard-specific product behavior.
  - On 2026-07-15, the user explicitly expanded the active Change again to finish reconciliation against Coordinator's current visual implementation: Source/Rendered labels, Rendered default, guarded autosave, current button grammar and exact editor metrics, and background-parser lifecycle updates, while preserving Dashboard's stronger lifecycle protections.
  - On 2026-07-16, the user rejected the implementation as fully reconciled until Dashboard adopts Coordinator's effective Source `1.4` line-height, completes semantic primary/secondary action styling, and removes competing explicit-save/future-versioning product truth.
  - On 2026-07-16, the user explicitly expanded the Change after manual inspection: a wikilink should open its target note rather than remain inert literal text in Rendered.

## Change Folder

- Planned location: promoted; private draft removed.
- Active location: `docs/changes/2026-07-14-ui-cleanup-and-reconciliation/`
- Closed location: `docs/changes/closed/2026-07-14-ui-cleanup-and-reconciliation/`

## Impact

- Product: a coherent responsive Dashboard workbench plus a daily-writing-quality, source-preserving Source/Rendered editor with guarded conflict-safe autosave and complete-note wikilink navigation.
- Code: existing visual/responsive and concurrency work plus an app-local autosave coordinator, parser-progress-aware Rendered decorations, a pure bounded wikilink parser/resolver, a parent-injected guarded note-navigation command, Coordinator-aligned editor metrics/control grammar, root-bound source mutation authority, and retained source-versioned HTTP/vault-core ownership.
- Tests: focused autosave/state-machine, parser-lifecycle, wikilink parsing/resolution, and guarded navigation coverage; two-root stale-client HTTP and browser evidence; Storybook interaction/accessibility states; deterministic autosave/conflict/retry/transition, wikilink activation, and mode-preservation E2E; closed-scrim accessibility assertions; responsive geometry checks; broad regressions; and manual Dashboard/Coordinator comparison.
- Docs: app style guide, affected Epic presentation truth and evidence maps, this Change ledger, `CHANGELOG.md`, the private Dashboard PRD, and retirement of the competing conflict-safe-saving planned Change.
- ADRs: none required for this Change; the editor composition and source-version DTO are app-local and reversible. Reconsider an ADR if note versions become a public multi-client contract or cross-process write coordination is introduced.

## Release Communication Impact

- Required: yes.
- Record / section: `CHANGELOG.md` under `Unreleased / Changed`.
- Public summary: Reconcile Dashboard's responsive dark workbench and add a source-preserving Source/Rendered Markdown editor with guarded autosave, keyboard flush, external-edit recovery, and clickable note wikilinks.

## Open Questions

- None block planning or experience design.
