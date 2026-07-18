# Dashboard Style Guide

Dashboard is a local power-user workbench for an Obsidian vault: quiet, dense, file-native, and precise. Its visual language follows the shared dark workbench foundation while preserving Dashboard's own three-pane information architecture and interactions.

The Dashboard Stitch workbench is a visual reference for palette, typography, spacing, controls, icon treatment, and component states. It is not a structural specification. Stable references: project `projects/9409162749108374739`, design system `assets/c1c7d650535844b293325040175e01d8`, screen `0d0280858a384ab5ab1a23d4741bcd43`.

## Design Principles

- Put the editor first. Navigation, properties, backlinks, and commands support the note.
- Keep persistent surfaces flat. Use spacing and restrained tone shifts instead of cards, gradients, glass, routine borders, or heavy shadows.
- Preserve the sense of working with files. The left pane remains a file browser rather than product navigation.
- Make privileged and lifecycle state legible. Read-only, read-write, save, vault, service, validation, and selection states should be visible without becoming loud.
- Design for repeated use. Favor compact controls, stable placement, and predictable pane dimensions.
- Reconcile visual treatment in place. Do not derive routes, pane order, breakpoints, navigation, or interaction changes from a visual reference. The accepted mobile drawer is a Dashboard-specific user decision, not a prototype import.

## Layout

The primary note editing layout retains three panes:

```text
320px file browser | flexible centered editor | 320px properties sidebar
```

- Left pane: file search and folder tree.
- Center pane: note title, metadata, integrated editor toolbar, one Markdown editor, and save lifecycle.
- Right pane: properties, note-scoped context, and Pi chat.
- Both desktop sidebars default to `320px` and resize within a shared `260px` to `480px` range.
- Existing pane resizing, collapse controls, navigation, state persistence, and interaction placement remain stable.

Responsive behavior is part of the product contract:

- Above `1120px`, render the established three-pane workbench.
- From `761px` through `1120px`, keep the editor primary and expose Files and Context through compact opposite-edge triggers and mutually exclusive slideout overlays.
- At intermediate widths, each owning edge trigger remains the only visible sidebar control while its overlay is open; hide desktop-only persistent toggles and do not add a generic header X.
- At or below `760px`, keep the editor as the persistent primary surface and move supporting navigation/context into a modal drawer that slides from the left.
- The mobile drawer uses two tabs: `Files` contains the current Dashboard/Settings, search, refresh, and tree/results content; `Context` contains the current Properties and enabled Pi chat content.
- Size the drawer to the full viewport width. Keep the scrim as a dismissal layer for transition states, retain the explicit close action and `Escape`, and do not resize or shift the editor while it opens.
- Preserve desktop pane order and existing breakpoints. Avoid horizontal overflow and truncate or wrap long paths, titles, and filenames within their active region.
- Mobile drawer state is ephemeral: first open defaults to `Files`, later opens restore the current-session tab, and reload resets to `Files`. It does not belong in `.dashboard/config.json`.
- Intermediate overlay state is also ephemeral: both overlays begin closed, only one may open, and reload or breakpoint transitions close it without changing saved desktop layout.

## Color Tokens

Use a neutral Zinc foundation with Steel Blue for action, information, and focus and Burnished Orange as a sparse accent. Semantic colors remain conventional and must not be the only signal for state.

```css
:root {
  color-scheme: dark;
  --color-canvas: #09090b;
  --color-surface: #18181b;
  --color-raised: #27272a;
  --color-border: #3f3f46;
  --color-control-boundary: #71717a;
  --color-text-primary: #f4f4f5;
  --color-text-secondary: #d4d4d8;
  --color-text-muted: #a1a1aa;
  --color-action: #3f6f99;
  --color-action-foreground: #ffffff;
  --color-emphasis: #e58a3a;
  --color-success: #72a98f;
  --color-warning-surface: #332516;
  --color-warning-border: #8a5a26;
  --color-warning-text: #f2c68d;
  --color-danger: #e18b98;
  --color-danger-surface: #351b20;
  --color-danger-border: #8f4652;
}
```

Usage:

- `--color-canvas`: app background and deepest editor frame.
- `--color-surface`: persistent panes, dialogs, menus, and primary work surfaces.
- `--color-raised`: selected rows, active controls, hover treatments, and raised interactive regions.
- `--color-border`: control boundaries, state indicators, and exceptional same-tone separators.
- `--color-control-boundary`: input and control edges that need stronger affordance.
- `--color-text-primary`: primary content and active labels.
- `--color-text-secondary`: supporting labels and metadata.
- `--color-text-muted`: placeholders and low-emphasis context; verify contrast before use on interactive text.
- `--color-action`: links, primary actions, information, focus rings, and active interactive emphasis.
- `--color-action-foreground`: text and icons on filled action-blue controls.
- `--color-emphasis`: rare attention cues, not a competing primary-action color.
- `--color-success`, the warning surface/border/text trio, and the danger text/surface/border trio: lifecycle and validation states paired with text or icon cues.
- Filled `--color-action` controls use `--color-action-foreground`; semantic success, warning, and danger colors do not inherit the action role.
- Small technical values use `--color-text-secondary` rather than action blue so normal-text contrast remains at least 4.5:1 on the canvas.

## Typography

- Use bundled Geist Sans Variable for application chrome and Rendered prose.
- Use bundled Geist Mono Variable for Source Markdown, code, line-oriented metadata, counts, and status text.
- Do not require a runtime font network request.
- Use tabular numerals for status bars, counts, and line numbers.
- Keep section labels small and utilitarian; avoid decorative tracking and oversized marketing typography.

Recommended scale:

- Note title: `32px` to `40px`, `1.1` line-height, `650` to `700` weight.
- Rendered/body prose: `15px` to `16px`, `1.6` to `1.75` line-height; Source uses the exact `1.4` CodeMirror content baseline below.
- Pane and group labels: `11px` to `12px`, medium weight.
- Metadata/status text: `12px` to `13px`.

## Spacing, Shape, And Elevation

- Use a `4px` spacing rhythm. Prefer `4`, `8`, `12`, `16`, `20`, `24`, and `32px` values.
- Use `2px` radii for compact rows, `4px` for controls, and `6px` for dialogs or grouped floating surfaces.
- Use compact `28px`, standard `32px`, and prominent `36px` control heights.
- Preserve a minimum `44px` touch target for discrete controls at narrow widths without visually inflating every control. Inline note links retain the standard inline-text target exception so their hit areas do not overlap adjacent source-backed lines; keep them underlined, visibly focused, and supported by the Rendered body line height instead of imposing a 44px inline box.
- Do not use borders as routine pane or section scaffolding. Reserve restrained 1px boundaries for controls, state indicators, or adjacent same-tone regions that genuinely need separation.
- Avoid shadows throughout the workbench, including dialogs and popovers; use boundary contrast and surface hierarchy instead.
- Communicate hover, selected, active, and pressed states with controlled surface changes and sparse state indicators.

## File Browser And Search

- The left pane remains a file browser with search, folder disclosure, and file rows.
- Keep rows compact, filenames legible, nesting clear, and disclosure icons visually quiet.
- Distinguish hover, keyboard focus, selected file, expanded folder, disabled, loading, no-result, and error states.
- Preserve the marker column, hierarchy, wrapping, and whole-row interaction. Use Lucide `FileText` for Markdown notes and `Folder` / `FolderOpen` for directory state; reserve bespoke markers for future domain semantics that generic icons cannot express.
- Wrap long filenames without hiding the selected state, path meaning, or disclosure hierarchy.
- Search must retain visible query, clear, loading, result, no-result, and failure states without changing its workflow.

## Editor Surface

- Keep the CodeMirror editing surface centered within the existing flexible editor region at a readable maximum width of `800px`, including its line-number gutter.
- Use padding and surface hierarchy rather than a decorative bordered page card.
- Keep the title directly editable and preserve title validation and long-name behavior.
- Keep one persistent CodeMirror 6 editor over the exact Markdown draft, with named `Source` and `Rendered` controls and no third preview surface.
- Open in Rendered, visually interpret supported Markdown away from the focused caret, and reveal exact syntax on every active or selected line while the editor has focus. When focus leaves the editor, restore readable presentation without moving the retained caret or selection. Treat both lines of a Setext heading as one reveal scope, preserve combined italic/bold styling for nested emphasis and strong text, and render task markers even when the item has no trailing text. Complete non-embed note wikilinks may appear as underlined accessible note actions when exact or uniquely resolved; unavailable targets use a dotted noninteractive treatment. Embeds, same-note fragments, incomplete/unsafe links, remaining Obsidian/plugin syntax, and line-start or inline HTML stay literal and editable.
- Present parser-valid GFM pipe tables as source-preserving rows within the same CodeMirror document. Keep Lezer authoritative for table validity and delimiter alignment, then use one bounded cell scan that ignores escaped pipes and pipes inside complete note wikilinks. Away from the focused active row, pair preceding backslashes so one, three, or five backslashes display as zero, one, or two literal backslashes before the escaped pipe; retain every backslash in the exact row source, Source mode, and focused active-row reveal. Preserve supported inline Markdown and complete wikilink treatment inside cells. Malformed, unsupported, or over-budget table-like source stays literal and editable.
- Keep CodeMirror-owned `.cm-line` elements out of the table grid. One non-atomic source-backed row widget owns each inactive row's internal grid and disappears when the focused caret or selection enters its source, then returns when focus leaves the editor. Use an `inline-grid` with fixed `8rem` tracks and row width `columns * 8rem`; the inline layout keeps CodeMirror cursor buffers in the same line box instead of adding phantom space above and below every row. Give cells `3px 10px` padding and headers weight `700`. Avoid outer and per-cell grid borders; use at most a quiet header separator, collapse the delimiter row away from the caret, suppress its gutter number only while collapsed, and keep wide-table overflow inside the CodeMirror scroller without changing the inclusive 800px editor measure or widening the page.
- Preserve untouched LF, CRLF, CR, and mixed source separators through local edits; newly inserted line breaks follow the separator adjacent to the edit rather than normalizing the whole note.
- Use this concrete editor baseline: an inclusive `min(100%, 800px)` centered measure and `500px` minimum height; Source uses Geist Mono at `0.78rem`, weight `400`, effective CodeMirror content line-height `1.4`, tab size `4`; Rendered uses Geist Sans at `0.96rem`, weight `400`, line-height `1.68`. Coordinator's editor shorthand declares `1.6`, but its `.cm-content` override resolves to the authoritative effective Source rhythm of `1.4`.
- Give CodeMirror content `14px 4px` padding and each line `0 2px 0 6px`; keep the gutter transparent and borderless with `20px` minimum cells, `0 3px 0 5px` cell padding, muted right-aligned tabular numbers, and no separate divider.
- Align the selected-note title, rename actions, metadata, and editor toolbar to CodeMirror's measured text inset (gutter plus content/line padding), not to the outer edge of the line-number/fold gutter. Recompute that inset when CodeMirror geometry changes without changing the inclusive `800px` editor measure.
- Render headings at `1.75em`, `1.45em`, and `1.22em` for h1-h3 with weight `720`; keep h4-h6 at body size. Use `1em` unordered markers with `.35em` trailing space, `1em` ordered markers with `.45em`, `1.1em` task markers with `.45em`, and inline code at `.9em` with `1px 3px` padding and a `2px` radius.
- Keep mode controls, autosave status, Retry, and conflict Reload in one coherent toolbar. Autosave waits about `750ms` after the last edit; `Cmd+S` / `Ctrl+S` immediately flushes pending work, and there is no normal Save button. Mode changes and saves must preserve undo, selection, caret, focus, scroll, dirty state, and error/conflict state.
- Use semantic action hierarchy consistently: Rename and Retry are borderless filled Deep Steel Blue primary actions with white foregrounds; Cancel, Reload source, and Keep Editing use restrained borderless surfaces; Use Directory remains primary and Discard Changes remains destructive. Preserve visible focus and 44px narrow-screen targets.
- Reconcile no-selection, empty note, dirty, saving, saved, conflict, failed, read-only, validation, and service-unavailable states as first-class component states.

## Right Pane

The desktop right pane retains its existing note-scoped content, including properties and Pi chat. From 761px through 1120px, it appears in the right-edge Context overlay; at or below 760px, the same content appears under the mobile drawer's `Context` tab. Do not turn any responsive container into a new inspector structure.

- Separate sections with spacing, alignment, and surface contrast rather than nested cards or routine dividers.
- Preserve current collapse, resize, read-only property inspection, and chat interactions.
- Closing a responsive Context overlay or the mobile drawer hides presentation only; it must not clear Properties, the chat transcript, or an active Pi run.
- Reconcile empty, loading, streaming, complete, disabled, invalid, and unavailable states with the same token and control system.

## Controls, Icons, And Accessibility

Dashboard owns a bounded foundational control layer under `apps/web/src/components/`: `Button`, `IconButton`, `TextField`, and `Textarea`. These components own repeated semantic variants, default non-submit behavior, pending/disabled/invalid state, accessible labeling and descriptions, and compact geometry. They are copied-and-adapted application source, not a UI Foundations runtime dependency.

Keep product mechanics at their existing boundaries. Tree and search-result rows, Source/Rendered mode controls, mobile tabs, pane toggles, scrims, resize separators, directory-entry rows, and the title editor remain application-specific controls because their roles, focus, persistence, or source lifecycle exceed the foundational API.

- Use real `button`, link, label, input, and dialog semantics.
- Use borderless filled Deep Steel Blue primary actions with white text/icons, restrained borderless surface secondary actions, and a compact `32px` segmented mode control with a raised pressed state and sparse orange indicator. Preserve `44px` targets at narrow widths.
- Inputs must have a visible label or an accessible name.
- Use named Lucide React imports for general interface actions. The parent control owns the accessible label for icon-only actions.
- Use 20px `PanelLeftClose` / `PanelLeftOpen` and `PanelRightClose` / `PanelRightOpen` icons for sidebar controls. Present them as ghost icon buttons without persistent border or fill, retain hover/focus feedback and the full hit target, and keep each toggle anchored to one viewport position across states rather than remounting it inside different layouts.
- Use `Folder` / `FolderOpen` for collapsed and expanded file-tree directories, `FileText` for Markdown-note markers, `Folder` / `FileText` / `File` for directory-browser entry types, `SendHorizontal` for the compact Pi submit action, and `X` for compact dialog dismissal. Preserve bespoke domain symbols only when a generic icon would lose meaning.
- Do not use emoji or mismatched text glyphs as interface icons.
- Provide a clearly visible `:focus-visible` treatment on every interactive element.
- Treat the mobile drawer as a named modal dialog with focus trap and focus return to its trigger. Use `tablist`, `tab`, and `tabpanel` semantics; support Left/Right and Home/End tab navigation; remove hidden tab panels from focus and the accessibility tree.
- Provide an explicit close action and support `Escape` and scrim dismissal. File/search-result selection closes the drawer and returns the user to the editor; opening Settings closes the drawer before the dialog opens.
- Keep state, validation, and save meaning available through text or iconography as well as color.
- Maintain contrast across default, muted, disabled, hover, selected, focus, error, and read-only states.

Focus treatment:

```css
:where(button, a, input, textarea, select, [tabindex]):focus-visible {
  outline: 2px solid var(--color-action);
  outline-offset: 2px;
}
```

## Motion

- Use approximately `150ms` for hover, press, focus, and compact control transitions.
- Use up to `200ms` for existing pane, dialog, disclosure, and state transitions.
- Animate sidebar grid tracks with the shared panel duration and a restrained ease-out; crossfade panel open/close icons with the control duration, keep pointer resizing immediate, and avoid moving the toggle itself.
- Animate the mobile drawer transform and scrim opacity for up to `200ms` with a restrained ease-out. Do not require swipe gestures.
- Animate opacity, color, border, and small transforms only when motion clarifies causality.
- Do not add ambient animation or restructure interactions to showcase motion.
- Under `prefers-reduced-motion: reduce`, remove non-essential transitions and preserve immediate, understandable state changes.

## Component State Contract

Every affected component should define and verify the states it can actually enter:

- Default, hover, focus-visible, active/pressed, selected, disabled, and read-only controls.
- No vault, loading vault, ready vault, fixture vault, real vault, and service-unavailable shell states.
- No selection, empty note, populated note, invalid title, long title, dirty, saving, saved, and save-failed editor states.
- Empty, populated, malformed, editing, and validation-failed property states.
- Empty query, loading, results, no results, and failed search states.
- Empty, ready, streaming, complete, cancelled, disabled, and unavailable Pi states.
- Closed, opening, open, dismissing, breakpoint-closed, and reduced-motion-immediate intermediate overlay states.
- Closed, opening, Files-active, Context-active, dismissing, breakpoint-closed, and reduced-motion-immediate mobile drawer states.

State copy should be brief and direct, for example `Read-only fixture`, `Read-write`, `Saving…`, `Saved`, `Save failed`, and `API unavailable`.

## Avoid

- Structural adoption of the Stitch workbench, including new pane roles, routes, bottom navigation, prototype-specific drawer anatomy, or unimplemented content. The accepted Dashboard-owned responsive `Files` / `Context` overlays are explicit exceptions driven by direct feedback.
- Rounded card dashboards as the editor shell.
- Decorative gradients, blobs, glass effects, or heavy persistent shadows.
- A generic blue/purple AI-product palette.
- One-off icon sizes, arbitrary radii, and spacing outside the shared rhythm.
- Hidden write mode, ambiguous selection, or save state expressed by color alone.
- Runtime-hosted font dependencies.
