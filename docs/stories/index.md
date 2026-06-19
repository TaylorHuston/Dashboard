# Story Index

Generated from canonical story files. Do not edit by hand; update `docs/stories/*.md` and regenerate this index.

## Stories

| Story | Status | Source | Implemented Paths | Planned Paths | Verification Artifacts | Planned Verification |
|---|---|---|---:|---:|---:|---:|
| [`DASH-001`](DASH-001-select-vault-path.md) Choose Markdown Directory in UI | `verified` | `docs/stories/DASH-001-select-vault-path.md` | 6 | 0 | 3 | 0 |
| [`DASH-002`](DASH-002-directory-tree-file-browser.md) Browse Markdown Files as Directory Tree | `verified` | `docs/stories/DASH-002-directory-tree-file-browser.md` | 12 | 0 | 8 | 0 |
| [`DASH-003`](DASH-003-note-yaml-properties.md) Show Note YAML Properties | `verified` | `docs/stories/DASH-003-note-yaml-properties.md` | 6 | 0 | 7 | 0 |
| [`DASH-004`](DASH-004-toggle-rendered-and-raw-markdown.md) Toggle Rendered and Raw Markdown | `implemented` | `docs/stories/DASH-004-toggle-rendered-and-raw-markdown.md` | 7 | 0 | 1 | 0 |
| [`DASH-005`](DASH-005-edit-and-save-markdown-notes.md) Edit and Save Markdown Notes | `implemented` | `docs/stories/DASH-005-edit-and-save-markdown-notes.md` | 10 | 0 | 3 | 0 |

## File To Stories

| Path | Stories |
|---|---|
| `/` | `DASH-001` role: verified; status: verified<br>`DASH-002` role: verified; status: verified<br>`DASH-003` role: verified; status: verified |
| `Alpha.md` | `DASH-002` role: verified; status: verified |
| `apps/server/src/http.test.ts` | `DASH-001` role: implemented; status: verified<br>`DASH-001` role: verified; status: verified<br>`DASH-003` role: verified; status: verified<br>`DASH-005` role: verified; status: implemented |
| `apps/server/src/http.ts` | `DASH-001` role: implemented; status: verified<br>`DASH-003` role: implemented; status: verified<br>`DASH-005` role: implemented; status: implemented |
| `apps/web/package.json` | `DASH-002` role: implemented; status: verified<br>`DASH-004` role: implemented; status: implemented |
| `apps/web/src/App.tsx` | `DASH-001` role: implemented; status: verified<br>`DASH-002` role: implemented; status: verified<br>`DASH-003` role: implemented; status: verified<br>`DASH-004` role: implemented; status: implemented<br>`DASH-005` role: implemented; status: implemented |
| `apps/web/src/MarkdownEditor.tsx` | `DASH-004` role: implemented; status: implemented<br>`DASH-005` role: implemented; status: implemented |
| `apps/web/src/MarkdownPreview.tsx` | `DASH-004` role: implemented; status: implemented<br>`DASH-005` role: implemented; status: implemented |
| `apps/web/src/styles.css` | `DASH-001` role: implemented; status: verified<br>`DASH-002` role: implemented; status: verified<br>`DASH-003` role: implemented; status: verified<br>`DASH-004` role: implemented; status: implemented<br>`DASH-005` role: implemented; status: implemented |
| `Areas/Deep/Roadmap.md` | `DASH-002` role: verified; status: verified |
| `beta.md` | `DASH-002` role: verified; status: verified |
| `Broken-YAML.md` | `DASH-003` role: verified; status: verified |
| `Dashboard.md` | `DASH-003` role: verified; status: verified |
| `markdown-note-tree` | `DASH-002` role: implemented; status: verified |
| `package.json` | `DASH-005` role: implemented; status: implemented |
| `packages/vault-core/package.json` | `DASH-002` role: implemented; status: verified<br>`DASH-003` role: implemented; status: verified |
| `packages/vault-core/src/index.test.ts` | `DASH-001` role: implemented; status: verified<br>`DASH-001` role: verified; status: verified<br>`DASH-002` role: implemented; status: verified<br>`DASH-002` role: verified; status: verified<br>`DASH-003` role: verified; status: verified<br>`DASH-005` role: verified; status: implemented |
| `packages/vault-core/src/index.ts` | `DASH-001` role: implemented; status: verified<br>`DASH-002` role: implemented; status: verified<br>`DASH-003` role: implemented; status: verified<br>`DASH-005` role: implemented; status: implemented |
| `packages/vault-core/src/markdown-note-tree.ts` | `DASH-002` role: implemented; status: verified |
| `playwright.config.ts` | `DASH-005` role: implemented; status: implemented |
| `README.md` | `DASH-005` role: implemented; status: implemented |
| `Roadmap.md` | `DASH-002` role: verified; status: verified |
| `test/fixtures/alternate-vault` | `DASH-002` role: verified; status: verified |
| `test/fixtures/alternate-vault/Other.md` | `DASH-002` role: implemented; status: verified |
| `test/fixtures/vault` | `DASH-002` role: verified; status: verified<br>`DASH-003` role: verified; status: verified |
| `test/fixtures/vault/Areas/Alpha.md` | `DASH-002` role: implemented; status: verified |
| `test/fixtures/vault/Areas/beta.md` | `DASH-002` role: implemented; status: verified |
| `test/fixtures/vault/Areas/Deep/Roadmap.md` | `DASH-002` role: implemented; status: verified |
| `test/fixtures/vault/Broken-YAML.md` | `DASH-003` role: implemented; status: verified |
| `test/fixtures/vault/Dashboard.md` | `DASH-004` role: implemented; status: implemented |
| `test/fixtures/vault/Today.md` | `DASH-004` role: implemented; status: implemented |
| `tests/e2e/dashboard-fixture.spec.ts` | `DASH-004` role: verified; status: implemented<br>`DASH-005` role: implemented; status: implemented<br>`DASH-005` role: verified; status: implemented |
| `Today.md` | `DASH-003` role: verified; status: verified |

## Routes To Stories

| Route | Stories |
|---|---|
| `/Users/taylor/src/my-life/my-vault` | `DASH-002` role: verified; status: verified |

## Verification Entries To Stories

| Test Entry | Stories |
|---|---|
| `---` | `DASH-003` role: verified; status: verified |
| `allows writes when read-write mode is explicit` | `DASH-005` role: verified; status: implemented |
| `Areas` | `DASH-002` role: verified; status: verified |
| `aria-expanded` | `DASH-002` role: verified; status: verified |
| `blocks save in read-only mode without writing` | `DASH-005` role: verified; status: implemented |
| `blocks writes in read-only mode` | `DASH-005` role: verified; status: implemented |
| `Choose` | `DASH-002` role: verified; status: verified |
| `DASHBOARD_READONLY=false pnpm exec playwright test --grep "save failure\|raw edit"` | `DASH-005` role: verified; status: implemented |
| `Deep` | `DASH-002` role: verified; status: verified |
| `dist` | `DASH-002` role: verified; status: verified |
| `edits rendered Markdown presentation while preserving raw source` | `DASH-005` role: verified; status: implemented |
| `GET /api/directories/browse?path=...` | `DASH-001` role: verified; status: verified |
| `GET /api/notes` | `DASH-002` role: verified; status: verified |
| `GET /api/notes/read` | `DASH-003` role: verified; status: verified |
| `GET /api/notes/read?path=Dashboard.md` | `DASH-003` role: verified; status: verified |
| `keeps mode switching keyboard accessible and selected note stable` | `DASH-004` role: verified; status: implemented |
| `keeps read-only mode unchanged when switching vaults` | `DASH-001` role: verified; status: verified |
| `keeps unsaved draft visible after save failure @write` | `DASH-005` role: verified; status: implemented |
| `keeps unsupported Obsidian syntax readable and raw mode available` | `DASH-004` role: verified; status: implemented |
| `markdown note tree` | `DASH-002` role: verified; status: verified |
| `markdown notes` | `DASH-002` role: verified; status: verified |
| `node_modules` | `DASH-002` role: verified; status: verified |
| `preserves frontmatter when writing raw content` | `DASH-005` role: verified; status: implemented |
| `protects unsaved edits when refreshing or changing directory` | `DASH-005` role: verified; status: implemented |
| `protects unsaved edits when selecting another file` | `DASH-005` role: verified; status: implemented |
| `PUT /api/vault/root` | `DASH-002` role: verified; status: verified |
| `raw edit and explicit save persists through the local API @write` | `DASH-005` role: verified; status: implemented |
| `rejects invalid vault roots without changing the active vault` | `DASH-001` role: verified; status: verified |
| `renders plain dash list items as bullets in rendered mode` | `DASH-004` role: verified; status: implemented |
| `renders the selected note as readable Markdown` | `DASH-004` role: verified; status: implemented |
| `renders unsaved raw draft changes without writing to disk` | `DASH-004` role: verified; status: implemented |
| `reports invalid YAML frontmatter without throwing` | `DASH-003` role: verified; status: verified |
| `reports missing frontmatter closing delimiters without parsing body delimiters` | `DASH-003` role: verified; status: verified |
| `returns an empty YAML property list for notes without frontmatter or with empty frontmatter` | `DASH-003` role: verified; status: verified |
| `returns ordered YAML properties when reading a Markdown note` | `DASH-003` role: verified; status: verified |
| `returns YAML properties and parse errors when reading notes` | `DASH-003` role: verified; status: verified |
| `shows a raw and rendered editor mode toggle with raw source active by default` | `DASH-004` role: verified; status: implemented |
| `shows empty states in both editor modes when no note is selected` | `DASH-004` role: verified; status: implemented |
| `switches the active vault root after validating the path` | `DASH-001` role: verified; status: verified |
