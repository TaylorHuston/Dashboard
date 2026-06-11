# Dashboard Agent Guide

Dashboard is a local-first vault workbench, not a hosted SaaS app. Treat the user's vault as private and write-sensitive.

## Stack

- Package manager: `pnpm`
- Web app: Vite + React in `apps/web`
- Local API: Node HTTP server in `apps/server`
- Shared vault logic: `packages/vault-core`
- Editor: CodeMirror 6

## Commands

```bash
pnpm install
pnpm dev
pnpm test
pnpm typecheck
pnpm build
```

`pnpm dev` defaults to `test/fixtures/vault`. Do not point the app at a real vault unless the user explicitly asks or the task requires it.

## Vault Safety

- Keep `/Users/taylor/src/my-life/my-vault` read-only unless the user explicitly asks for real-vault write testing.
- Preserve raw Markdown, YAML frontmatter, wiki links, embeds, Dataview blocks, and Tasks syntax.
- Add path traversal tests for any new file access surface.
- Keep privileged filesystem operations in `apps/server` or `packages/vault-core`; the browser UI should call local API endpoints.

## UI Guidance

- Build the working app as the first screen.
- Keep controls dense, predictable, and keyboard-accessible.
- Avoid marketing copy, hero pages, and decorative-only UI.
