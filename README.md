# Dashboard

Dashboard is a local-first web workbench for Markdown directories, including Obsidian vaults. It runs as a Vite React UI plus a local Node API that reads, indexes, and can safely write Markdown files under a configured local directory root.

The app defaults to Taylor's local vault at `/Users/taylor/src/my-life/my-vault` in read-write mode. Automated Playwright runs still provide their own fixture vault configuration.

## Current Features

- Browse Markdown notes in a directory-first expandable tree.
- Switch the active Markdown directory from Settings with the `Choose Directory` browser.
- View and edit the selected note's Markdown draft in CodeMirror.
- Toggle between raw Markdown and a source-preserving rendered edit mode.
- Save changed notes explicitly through the local API when the server is running in read-write mode.
- Rename the selected note by editing its title, with read-only blocking and collision recovery.
- Store Dashboard-owned app configuration and the local SQLite index database under `.dashboard/` at the active Markdown directory root.
- Open Settings from the sidebar gear to inspect the active directory, read-only/read-write mode, note count, and local SQLite index database path.
- Enable or disable the optional `core.pi-chat` Core Plugin from Settings.
- Use the optional Pi chat panel below Properties for read-only note-adjacent assistance when an agent provider is available, or deterministic fake-agent testing is enabled.
- Resize, collapse, expand, and reload the left navigation sidebar and right properties/plugin sidebar with layout state stored in `.dashboard/config.json`.
- Keep the local SQLite file catalog current for Markdown creates, edits, deletes, moves, and renames through rebuildable source reconciliation, API write hooks, and watcher hints.
- Search indexed Markdown notes by title, relative path, and body text from the sidebar, with local snippets and draft-safe result selection.
- Keep unsaved drafts protected when selecting another file, refreshing, or changing the active directory.
- Inspect top-level YAML frontmatter properties in the right properties panel.
- Preserve Obsidian-oriented syntax such as wiki links, embeds, Dataview blocks, and task checkbox lines as raw Markdown.

Dedicated task management is not part of the Dashboard surface.

## Planning Docs

- Product direction lives outside this repo in the private Dashboard PRD; do not copy private planning context into public docs without explicit approval.
- App SDD truth lives under `docs/epics/*/epic.md` with Stories embedded inside each Epic.
- Proposed and active changes live under `docs/changes/yyyy-mm-dd-change-name/`.
- Legacy standalone `docs/stories/` files are not part of the current planning-doc standard.

## Install

```bash
corepack enable
pnpm install
```

## Local Development

```bash
pnpm dev
```

This starts:

- Web UI: `http://127.0.0.1:5173`
- Local API: `http://127.0.0.1:4317`
- Vault root: `/Users/taylor/src/my-life/my-vault`
- Mode: read-write

Run against another Markdown directory when intentional:

```bash
DASHBOARD_VAULT_PATH=/path/to/vault pnpm dev
```

You can also change the active directory at runtime from Settings. Open the sidebar gear, choose `Choose Directory`, and use the in-app modal directory browser. The server validates the confirmed directory before switching, keeps read-only/read-write mode unchanged, and leaves the previous directory active if the selection is invalid.

Dashboard keeps app-owned local state in the `.dashboard/` namespace under the active Markdown directory root. This follows the inspectable root-level app-directory pattern familiar from Obsidian, but `.dashboard/` is Dashboard-owned and is not compatible with `.obsidian/`. The directory contains files such as `config.json` and `index.sqlite`; Dashboard excludes it from note browsing and note read/write/rename operations. Settings displays the current `.dashboard/index.sqlite` path as read-only local app-state information. Workbench sidebar widths and collapsed states are optional config values under `.dashboard/config.json`; invalid or missing layout values fall back to safe defaults.

The SQLite database is disposable derived state. Markdown files and Dashboard-owned plaintext config are the source of truth. Dashboard can use an existing local index immediately at startup, while root switch, API writes/renames, targeted watcher hints, periodic reconciliation, and explicit rebuilds reconcile or refresh a Markdown catalog with path, title, size, modified time, content hash, and derived full-text search rows for title, path, and Markdown body content. Deleting `.dashboard/index.sqlite` should only require Dashboard to rebuild the catalog and search rows from source files.

The server is read-write by default. Enable read-only mode explicitly:

```bash
DASHBOARD_READONLY=true pnpm dev
```

Use a deterministic fake Pi chat agent for local UI or E2E checks without provider credentials:

```bash
DASHBOARD_FAKE_PI_AGENT=true pnpm dev
```

Use the live Pi SDK adapter only when provider credentials and local Pi settings are intentionally configured:

```bash
DASHBOARD_PI_AGENT=true pnpm dev
```

Live Pi chat still receives Markdown context only through Dashboard-mediated saved-note reads and index search. Built-in Pi shell, write, edit, and raw filesystem tools are disabled for this chat surface.

## Verification

```bash
pnpm test
pnpm typecheck
pnpm build
pnpm test:storybook
pnpm build-storybook
pnpm test:e2e
pnpm test:e2e:write
```

## Storybook

Storybook catalogs production Dashboard components and representative workbench states without starting the local API or reading from a real Markdown directory. All API-backed stories use deterministic MSW fixtures.

```bash
pnpm storybook
```

Open `http://127.0.0.1:6006`. Use `pnpm test:storybook` for Chromium interaction and accessibility checks, and `pnpm build-storybook` to verify the static workshop build.

## Workspace Shape

```text
apps/web                  Vite React UI with CodeMirror and local Markdown editing
apps/server               Local Node API for vault access
packages/vault-core       Vault path safety, Markdown note access, YAML parsing, and tree helpers
test/fixtures/vault       Safe development fixture vault
test/fixtures/alternate-vault  Safe fixture for directory-switching checks
tests/e2e                 Playwright fixture-backed browser tests
```
