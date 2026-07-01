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

`pnpm dev` defaults to `/Users/taylor/src/my-life/my-vault` in read-write mode because Taylor explicitly approved real-vault local development for this repo. Use `DASHBOARD_READONLY=true` and/or `DASHBOARD_VAULT_PATH=...` when a task should stay fixture-scoped or read-only.

## Branch Policy

Use the default branch policy from `../../developer-guide.md`.

## Planning Docs

- Follow the current SDD process from the vault's `03-spaces/story-driven-development.md`.
- Durable Epic truth lives in `docs/epics/<epic-id>-<epic-name>/epic.md` with Stories embedded inside the Epic file.
- Proposed or active changes live in `docs/changes/yyyy-mm-dd-change-name/` with `proposal.md`, `design.md`, and `tasks.md`; completed changes move to `docs/changes/closed/`.
- Do not create standalone `docs/stories/` files or generated Story indexes unless this repo adds a current embedded-Epic generator.
- Keep private product direction in the vault's `03-spaces/spaces-docs/dashboard/prd.md`; app-repo planning docs should stay public-safe and summarize only what belongs in the implementation repo.

## Vault Safety

- Treat `/Users/taylor/src/my-life/my-vault` as private and write-sensitive. Do not perform destructive or broad write testing unless Taylor explicitly asks for it.
- Preserve raw Markdown, YAML frontmatter, wiki links, embeds, Dataview blocks, and Tasks syntax.
- Add path traversal tests for any new file access surface.
- Keep privileged filesystem operations in `apps/server` or `packages/vault-core`; the browser UI should call local API endpoints.

## UI Guidance

- Build the working app as the first screen.
- Keep controls dense, predictable, and keyboard-accessible.
- Avoid marketing copy, hero pages, and decorative-only UI.
