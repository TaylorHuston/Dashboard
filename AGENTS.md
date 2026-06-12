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

## Branch Policy

- `main` is the stable integration branch.
- Do not do feature or bug-fix implementation work directly on `main` unless the user explicitly asks for a direct commit.
- Work branches branch from `main`.
- Use `feature/<story-or-feature-slug>` for story or user-facing feature work.
- Use `bug/<issue-or-fix-slug>` for defect fixes.
- Use `task/<maintenance-slug>` for maintenance, docs, tooling, process, infrastructure, and other non-feature work.
- Do not use `codex/` branches unless the user explicitly asks for that branch name.

## Vault Safety

- Keep `/Users/taylor/src/my-life/my-vault` read-only unless the user explicitly asks for real-vault write testing.
- Preserve raw Markdown, YAML frontmatter, wiki links, embeds, Dataview blocks, and Tasks syntax.
- Add path traversal tests for any new file access surface.
- Keep privileged filesystem operations in `apps/server` or `packages/vault-core`; the browser UI should call local API endpoints.

## UI Guidance

- Build the working app as the first screen.
- Keep controls dense, predictable, and keyboard-accessible.
- Avoid marketing copy, hero pages, and decorative-only UI.
