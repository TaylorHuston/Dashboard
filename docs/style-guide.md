# Dashboard Style Guide

Dashboard should feel like a local power-user workbench for an Obsidian vault: quiet, dense, file-native, and precise. The initial visual direction is based on `docs/mockups/20260611-1436-note-editor-6.html`.

## Design Principles

- Put the editor first. Navigation, properties, backlinks, and commands support the note, not the other way around.
- Keep the interface flat. Use borders, spacing, and tone shifts instead of floating cards, heavy shadows, or rounded panels.
- Preserve the sense of working with files. The left sidebar is a file browser, not a product navigation hub.
- Make privileged state visible. Read-only, read-write, save state, vault path, and API state should be visible without being loud.
- Design for repeated use. Favor compact controls, predictable placement, and stable pane dimensions.

## Layout

The primary note editing layout uses three panes:

```text
270px file browser | flexible centered editor | 300px properties sidebar
```

- Left pane: file browser only.
- Center pane: note title, metadata line, and Markdown editing surface.
- Right pane: properties, backlinks, and note-scoped commands.
- Top bar: current file path, mode, and primary actions.
- Bottom status bar: save state, cursor/line state, encoding, read-only/read-write mode.

Responsive behavior:

- Under roughly `1120px`, hide the right properties sidebar.
- Under roughly `760px`, hide the file browser and keep the editor primary.
- Avoid horizontal scroll. Truncate long paths and filenames.

## Color Tokens

Use a dark warm-neutral base with restrained accents.

```css
:root {
  color-scheme: dark;
  --bg: #111214;
  --sidebar: #15171a;
  --surface: #191b1f;
  --editor: #1d1f23;
  --line: #30333a;
  --line-soft: #272a30;
  --text: #eee9df;
  --muted: #9d9a93;
  --dim: #72706b;
  --accent: #c7a15e;
  --blue: #8faee6;
  --green: #8bc9a4;
}
```

Usage:

- `--bg`: app background and center editor frame.
- `--sidebar`: left/right sidebars.
- `--surface`: buttons and low-emphasis controls.
- `--editor`: editor body or note surface when a distinct editor fill is needed.
- `--line`: main borders.
- `--line-soft`: internal separators.
- `--text`: primary text.
- `--muted`: secondary labels and metadata.
- `--dim`: low-emphasis inline metadata.
- `--accent`: focus rings, primary save state, selected affordances.
- `--blue`: wiki links and note references.
- `--green`: safe/active local state.

## Shape And Elevation

- Default border radius: `2px` to `3px`.
- Avoid card-like panels inside the editor.
- Avoid drop shadows for persistent layout surfaces.
- Use 1px borders for pane boundaries and separators.
- Use background changes for active/hover rows.

Examples:

```css
.file-row {
  border-radius: 2px;
  background: transparent;
}

.file-row:hover {
  background: #202328;
}

.file-row.active {
  background: #272a30;
}
```

## Typography

- Use system UI fonts for chrome.
- Use a monospace stack for raw Markdown/code editor content.
- Keep letter spacing at `0`.
- Use tabular numerals for status bars, counts, and line numbers.
- Keep section labels small and utilitarian.

Recommended scale:

- Note title: `42px`, `1.08` line-height, `font-weight: 760`.
- Body/editor text: `15px`, `1.7` to `1.75` line-height.
- Pane labels: `11px` to `12px`, uppercase.
- Metadata/status text: `12px` to `13px`.

## File Browser

The left sidebar is a file browser only.

- Include vault/folder tree, file rows, and search.
- Do not put properties, project summaries, or dashboard cards in the left pane.
- Keep row height compact.
- Show active file clearly.
- Truncate long filenames.
- Use folder disclosure indicators, but keep them visually quiet.

## Editor Surface

The editor should feel like a centered document without becoming a decorative page card.

- Center content with a max width around `780px`.
- Use horizontal padding instead of a bordered card.
- Keep the title directly editable.
- Show inline metadata beneath the title.
- Preserve raw Markdown semantics in implementation, even if the mockup shows rendered-like text.
- Use CodeMirror 6 as the primary editor component.

## Right Sidebar

The right sidebar contains note-scoped context:

- Properties
- Backlinks
- Outgoing links
- Commands related to the current note
- Save/write safety details when relevant

Keep panels flat:

- Separate sections with bottom borders.
- Avoid nested cards.
- Use two-column property rows where practical.

## Controls And Accessibility

- Use real `button` elements for actions.
- Use real links for navigation when a URL/state target exists.
- Inputs must have visible labels or `aria-label`.
- Icon-only buttons must have `aria-label`.
- Provide visible `:focus-visible` states.
- Do not remove outlines without replacing them.
- Keep hit targets usable without making the UI feel oversized.

Focus ring:

```css
button:focus-visible,
input:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
```

## States

Required persistent states:

- Read-only
- Read-write
- Unsaved changes
- Saving
- Saved
- Save failed
- Local API unavailable
- Real vault vs fixture vault

State copy should be short and direct:

- `Read-only fixture`
- `Read-write`
- `Saved 2 min ago`
- `Saving...`
- `Save failed`
- `API unavailable`

## Avoid

- Rounded card dashboards as the default editor shell.
- Decorative gradients, blobs, or glass effects.
- Hero layouts or marketing copy.
- Left sidebar mixing files, properties, and dashboards.
- One-note blue/purple palette.
- Heavy shadows on persistent work surfaces.
- Hidden write mode or ambiguous save state.
