# Testing

## Strategy

Dashboard should prove filesystem safety and Markdown behavior below the UI when possible, use pure tests for bounded parser-backed presentation, GFM table ranges, wikilink parsing, URL/history state, and deterministic inventory resolution, use fake-timer unit tests for autosave coordination, then use Storybook and Playwright for user-visible workflows such as directory selection, URL restoration, native Back/Forward, guarded history replay, source-preserving table presentation, accessible inline and wikilink composition, editing, autosave, Retry/conflict recovery, renaming, read-only blocking, and write-path confirmation.

## Commands

```bash
pnpm test
pnpm typecheck
pnpm build
pnpm test:storybook
pnpm build-storybook
pnpm test:e2e
pnpm test:e2e:write
```

## What They Cover

| Command | Use When |
|---|---|
| `pnpm test` | Shared vault logic, bounded GFM table and wikilink projection, fake-timer autosave coordination, exact line-ending changes, parser-backed Markdown presentation, root-bound Pi prompt context, or server behavior changes. |
| `pnpm typecheck` | TypeScript shape changes anywhere in the workspace. |
| `pnpm build` | Release readiness or changes to app/package build behavior. |
| `pnpm test:storybook` | Production-component stories, source-preserving table and inline interactions, responsive overflow, fixture-backed states, and automated accessibility checks. |
| `pnpm build-storybook` | Static Storybook configuration and bundle integrity. |
| `pnpm test:e2e` | Fixture-backed browser behavior that should avoid writes, including deep-link restoration, unsafe URL recovery, native Back/Forward, read-only discard guards, root-epoch isolation, responsive note entry points, exact active-row reveal, literal table fallback, and editor-local table overflow. |
| `pnpm test:e2e:write` | Intentional write-path coverage for autosave timing/flush, exact table-source round trips, queued generations, Retry, external-edit and cross-root stale-tab conflicts, transitions including wikilink and Browser Back during an in-flight save, version-bound clean/dirty rename plus URL replacement, writable search-result navigation, and app-state behavior. |

## Fixtures And Write Safety

- Automated Playwright tests copy fixture sources into ignored `.playwright-vault/` workspaces, build disposable indexes before server startup, and never run against the source directory in place. Fixture preparation rejects symlinked source roots, symlinked disposable workspace paths, and any source that overlaps the disposable workspace before cleanup.
- Storybook uses MSW fixtures and does not connect to the local Dashboard API or a real Markdown directory.
- Use `DASHBOARD_READONLY=true` when a task should stay read-only.
- Use `PLAYWRIGHT_FIXTURE_SOURCE_PATH=/path/to/non-private-fixture-source` only when a Playwright run should copy a different explicit test fixture into its disposable workspace. Playwright ignores the general runtime `DASHBOARD_VAULT_PATH` to prevent ambient real-vault configuration from entering test artifacts.
- Do not run broad write tests against a real vault unless Taylor explicitly asks.

## Manual Verification

Manually smoke the UI when a change affects browsing, editing, saving, conflict recovery, directory switching, Markdown presentation, root-level `.dashboard/` state, or read-only/write-mode behavior.

For tracked SDD changes, record manual UI confirmation status in the active `docs/changes/**/tasks.md`.

## Safety Rules

- Add or update path traversal tests for any new file access surface.
- Keep CRLF and mixed-line-ending coverage for editor-source changes, plus a writable browser tracer proving a small autosave does not normalize the rest of a CRLF file.
- Keep two-root same-path coverage for any Pi prompt/context authority change so stale tabs cannot redirect provider context.
- Keep raw private note bodies out of logs, review artifacts, and durable docs unless explicitly requested.
- Verify read-only mode fails closed for new write paths.
- Keep complete-note wikilink coverage split across pure target resolution, Storybook pointer/keyboard/unavailable states, and disposable-vault E2E for clean and dirty guarded navigation. Include case-insensitive `.md` extension handling because vault discovery accepts `.md` and `.MD`; missing, ambiguous, embedded, same-note, malformed, external, and unsafe targets must never navigate by guess.
- Keep GFM table coverage split across focused parser-range tests, production-component Storybook, and disposable-vault E2E. Prove parser-validated rows, Dashboard-aware logical cells that ignore escaped and complete-wikilink pipes, one/three/five-backslash visual parity while exact Source/active-row/accessibility source remains escaped, declared alignment, supported inline Markdown and complete wikilinks, malformed/unsupported/over-budget literal fallback, background-parser advancement, visible-range bounds, read-only behavior, exact autosave round trips, and scroller-local overflow without page-level widening. Browser acceptance must assert same-row cell top coordinates, fixed compact track width, row height matching its CodeMirror line box, aligned column starts, visible trailing cells, no CodeMirror-owned buffer inside the grid root, and no visible gutter-number overlap around a collapsed delimiter; inspect desktop and mobile screenshots after those geometry checks pass. CSS declarations or `scrollWidth > clientWidth` alone are not visual evidence.
- Keep browser-history coverage split between pure URL/owned-entry state tests and disposable-vault Playwright. Prove exact inventory validation, nested/Unicode/reserved-character encoding, push/replace/no-op semantics, root-epoch isolation across mounted refresh and full reload, restore/Keep Editing/one-time Discard replay, dirty outer-history leave confirmation, deep-link reload, read-failure canonicalization, in-flight autosave waiting, rename replacement, and desktop/mobile entry points without putting absolute fixture roots or note bodies into URL/history state.
- Keep stale-version rename coverage at vault-core, HTTP, and disposable-vault browser boundaries. A canonical edit before a clean rename or between a dirty flush and rename must reject the move, retain the local title/source state, and leave a later body save version-guarded.
