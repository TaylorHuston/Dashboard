# Dashboard

Dashboard is a local-first web workbench for Markdown directories, including Obsidian vaults. A Vite React interface works through a local Node API to browse, index, search, edit, and safely rename Markdown files within a configured directory root.

## Status

Dashboard currently implements the core Markdown editing workbench:

- Choose an active Markdown directory from Settings and browse its notes in an expandable, directory-first tree.
- Keep the selected vault-relative note path in the URL, restore valid note URLs on reload without rebinding stale prior-root identity, and use Browser Back/Forward to revisit notes without bypassing draft protection, including native leave confirmation at the outer history boundary.
- Inspect top-level YAML frontmatter and edit one exact Markdown draft in CodeMirror's Rendered or Source mode without changing the underlying source. Rendered presents valid GFM pipe tables as aligned, source-preserving rows; focused active rows reveal exact source and return to readable presentation when focus leaves the editor, while malformed, unsupported, or over-budget table-like source remains literal and editable. Complete note wikilinks open exact or uniquely resolved notes through the same guarded navigation lifecycle.
- Autosave about 750ms after editing stops, or flush immediately with `Cmd+S` / `Ctrl+S`, with single-flight versioned and opened-root-bound writes, explicit Retry or conflict reload recovery, read-only enforcement, rename collision handling, and draft-safe transitions across selection, refresh, rename, and root changes.
- Search the local SQLite catalog by title, relative path, and body text, with snippets and draft-safe result selection.
- Keep the catalog current through startup and periodic reconciliation, API write hooks, and filesystem watcher hints for Markdown creates, edits, deletes, moves, and renames.
- Inspect the active directory, mode, note count, and index location in Settings.
- Resize, collapse, expand, and reload both sidebars, with root-scoped layout state stored in Dashboard configuration.
- Enable the optional `core.pi-chat` Core Plugin for read-only, note-adjacent assistance through a provider-backed or deterministic fake agent.

The current Epics explicitly defer broader file management beyond selected-note rename; backlinks, relations, typed metadata editing, embeddings, graphs, and richer dashboards; dedicated task workflows; provider onboarding and broader plugin ecosystems; hosted sync, collaboration, and mobile-first UX; and AI-assisted editing, autonomous writes, shell access, raw filesystem access, or full coding-agent behavior. See the [canonical Epics](docs/epics/) for detailed behavior and scope.

## Product Boundaries

- Dashboard is a local application, not a hosted SaaS product. Configured Markdown directories should be treated as private and write-sensitive.
- Markdown files remain the source of truth. Dashboard preserves raw Markdown, YAML frontmatter, wiki links, embeds, Dataview blocks, and Tasks syntax; readable wikilink actions are projections over unchanged source, not rewritten links.
- The browser does not receive unrestricted filesystem access. Privileged path validation, reads, writes, renames, indexing, and root switching stay in the local API and shared vault package.
- Read-only mode must fail closed for note and app-configuration writes; local search may still create and reconcile the disposable `.dashboard/index.sqlite` without persisting app configuration. Read-write note autosaves and title renames compare the opened source version and root before mutating a file, while app-configuration changes remain explicit.
- Pi chat receives saved-note context and indexed search results only through Dashboard-mediated operations. Prompt requests carry the browser's opened directory root, and stale-root requests are rejected before context reaches the provider. Its built-in shell, write, edit, and raw filesystem tools are disabled for this surface.

Dedicated task management is not part of the Dashboard surface.

## Architecture

```text
apps/web                       Vite React workbench, CodeMirror editor, and API client
apps/server                    Local Node HTTP API and privileged filesystem boundary
packages/vault-core            Path safety, Markdown access, YAML parsing, indexing, and tree helpers
test/fixtures/vault            Default fixture for read-only browser verification
test/fixtures/alternate-vault  Fixture for directory-switching verification
tests/e2e                      Playwright browser workflows
docs                           Architecture, testing, UI guidance, Epics, and change artifacts
```

The browser calls the local API for directory, note, search, summary, plugin, and app-state operations. The server validates and confines requested paths to the active root before shared logic reads or changes local data.

## Requirements

- Node.js 22.19.0 or newer
- pnpm 11.5.2, as declared by the repository's `packageManager` field
- Corepack for the documented pnpm activation command

## Getting Started

Install dependencies:

```bash
corepack enable
pnpm install
```

For a safe first run, start Dashboard against the repository fixture in read-only mode:

```bash
DASHBOARD_VAULT_PATH="$PWD/test/fixtures/vault" DASHBOARD_READONLY=true pnpm dev
```

Then open `http://127.0.0.1:5175`.

## Configuration

Set the active Markdown root explicitly rather than relying on the safe repository fixture fallback:

```bash
DASHBOARD_VAULT_PATH=/absolute/path/to/markdown-root pnpm dev
```

The server starts read-only by default. Enable write mode explicitly only when writes are intentional:

```bash
DASHBOARD_VAULT_PATH=/absolute/path/to/markdown-root DASHBOARD_READONLY=false pnpm dev
```

| Variable | Effect |
|---|---|
| `DASHBOARD_VAULT_PATH` | Sets the active Markdown directory root. Use an absolute path and set it explicitly for local development. |
| `DASHBOARD_STATE_PATH` | Optionally stores Dashboard configuration and the disposable SQLite index in this explicit app-state directory instead of `<active-root>/.dashboard/`. |
| `DASHBOARD_READONLY=true` | Blocks note, plugin-setting, and persisted layout writes. This is the default; set `false` explicitly to enable writes. Directory switches retain the current mode. |
| `DASHBOARD_FAKE_PI_AGENT=true` | Enables the deterministic fake Pi agent for local UI and E2E work without provider credentials. |
| `DASHBOARD_PI_AGENT=true` | Enables the live Pi SDK adapter when provider credentials and local Pi settings are intentionally configured. |
| `DASHBOARD_WEB_PORT` | Changes the Vite development-server port from Dashboard's default `5175`. |
| `DASHBOARD_HOST` | Changes the local API bind host from `127.0.0.1`. |
| `DASHBOARD_SERVER_PORT` | Changes the local API port from `4317`. |
| `DASHBOARD_API_URL` | Changes the API target used by the Vite development proxy. |

The `core.pi-chat` plugin must also be enabled in Settings. Changing its enabled state requires read-write mode. Live Pi chat remains read-only with respect to Markdown even when the main server is in read-write mode.

The active directory can also be changed at runtime from Settings. `Choose Directory` opens an in-app directory browser; the server validates the confirmed directory before switching, retains the current read-only/read-write mode, and leaves the previous directory active when validation fails.

## Development

Start the web UI and local API together:

```bash
pnpm dev
```

| Service | Local URL |
|---|---|
| Web UI | `http://127.0.0.1:5175` |
| Local API | `http://127.0.0.1:4317` |

Run either process independently when needed:

```bash
pnpm dev:server
pnpm dev:web
```

## Verification

| Command | Coverage |
|---|---|
| `pnpm test` | Unit tests for shared vault logic, server behavior, and package code. |
| `pnpm typecheck` | TypeScript checks across the workspace. |
| `pnpm build` | Package and application build verification. |
| `pnpm test:storybook` | Chromium interaction and accessibility checks for production-component stories. |
| `pnpm build-storybook` | Static Storybook configuration and bundle integrity. |
| `pnpm test:e2e` | Playwright browser behavior excluding write-tagged tests; defaults to the read-only fixture. |
| `pnpm test:e2e:write` | Intentional save, rename, and app-state write coverage. |

Playwright supplies fixture configuration automatically. Both read-only and write E2E copy their fixture source into ignored `.playwright-vault/` workspaces and build disposable indexes before the local server starts. A custom source is accepted only through the explicit `PLAYWRIGHT_FIXTURE_SOURCE_PATH` test override; the general runtime `DASHBOARD_VAULT_PATH` is intentionally ignored so an ambient real-vault setting cannot enter screenshots, traces, or videos. Never use a private Markdown directory as an automated-test fixture source.

Manually smoke the local UI when a change affects browsing, editing, saving, conflict recovery, directory switching, Markdown presentation, root-level app state, or read-only/read-write behavior. The [testing guide](docs/testing.md) describes the verification strategy in more detail.

## Storybook

Storybook catalogs production Dashboard components and representative workbench states without starting the local API or reading a real Markdown directory. API-backed stories use deterministic MSW fixtures.

```bash
pnpm storybook
```

Open `http://127.0.0.1:6006`. Use `pnpm test:storybook` for Chromium interaction and accessibility checks, and `pnpm build-storybook` to verify the static Storybook build.

`pnpm --filter @dashboard/web storybook:compare` serves the same catalog on the stable comparison port. The `Comparison/Workbench` stories expose desktop, mobile, file-browser, empty, and error states for composition and fixed-viewport comparison from UI Foundations.

## Local Data and Safety

Dashboard stores app-owned state in `.dashboard/` under the active Markdown root by default. Set `DASHBOARD_STATE_PATH` to an explicit directory when app-owned state should live outside the Markdown root:

- `.dashboard/config.json` contains Dashboard configuration, including optional plugin and sidebar layout state.
- `.dashboard/index.sqlite` contains the derived Markdown catalog and full-text search rows.

The `.dashboard/` namespace is excluded from note browsing and note read, write, and rename operations. It is Dashboard-owned and is not compatible with Obsidian's `.obsidian/` directory. An external state directory receives the same config/index file protections and does not become part of the Markdown tree.

Markdown and Dashboard-owned plaintext configuration are authoritative. The SQLite database is disposable derived state: deleting `.dashboard/index.sqlite` should require only a rebuild from source Markdown and configuration. Dashboard may use an existing index at startup, then reconcile it after root switches, API writes and renames, watcher hints, periodic checks, or an explicit rebuild.

Every note read, write, rename, browse, and root-switch path must remain confined to the active Markdown root. App-state reads and writes must remain confined to the resolved Dashboard state directory. Keep private note bodies, local indexes, `.dashboard/` state, credentials, and environment dumps out of tracked files and test or CI logs.

## Documentation

The [documentation index](docs/README.md) links the repository's supporting references:

- [Architecture](docs/architecture.md)
- [Data model and local state](docs/data-model.md)
- [Testing](docs/testing.md)
- [CI/CD posture](docs/ci-cd.md)
- [UI style guide](docs/style-guide.md)

Epics are the canonical source for implemented product behavior and accepted deferred scope:

- [Core Markdown editing](docs/epics/DASH-E001-core-markdown-editing-experience/epic.md)
- [Typed metadata](docs/epics/DASH-E002-typed-metadata/epic.md)
- [Relations and discovery](docs/epics/DASH-E003-relations-and-discovery/epic.md)
- [LLM-assisted knowledge work](docs/epics/DASH-E004-llm-assisted-knowledge-work/epic.md)

Proposed and active implementation work is recorded under [`docs/changes/`](docs/changes/); this README is an operational overview rather than a replacement for those artifacts.
