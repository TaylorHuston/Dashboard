# Dashboard Agent Guide

## Purpose

Local-first workbench for Markdown directories, including Obsidian vaults. It is separate from Coordinator-Local and is not a hosted SaaS product. Treat every configured vault as private and write-sensitive.

## Operating Order

1. Inspect the current branch, worktree status, and relevant diff. Preserve unrelated changes.
2. Read `README.md` and the root `package.json` scripts.
3. When this repo is inside an initialized SDD workspace, run `sdd context . --json`; read `<workspaceRoot>/.sdd/story-driven-development.md`, applicable workspace guidance, and the resolved idea PRD when product scope matters.
4. Before changing behavior, read the matching `docs/changes/<change>/` artifacts and affected `docs/epics/**/epic.md` files. Epic/Story truth must remain aligned with implementation.
5. Read `docs/architecture.md`, `docs/testing.md`, and `docs/style-guide.md` before changing those surfaces.

Default to fixture-scoped or read-only verification. Stop before any broad or destructive vault write, ambiguous path operation, unconfined filesystem access, wrong-branch edit, or behavior change absent from Epic truth.

## Git And Mutation Policy

- `main` is production.
- `develop` is integration.
- Short-lived work branches branch from `develop`.
- Use `change/`, `fix/`, or `misc/` branches before changing application code, tests, schemas, configuration, generated app artifacts, or runtime behavior.
- Planning-only edits may land on `develop`; documentation accompanying implementation travels with its implementation branch.
- Local commits require explicit user authorization or an invoked workflow that explicitly authorizes policy-compliant commits. Never stage unrelated files.
- Push, merge, deploy, rebase, amend, tag, publish, branch deletion, production migration, and other remote or destructive mutations require explicit user authorization.

## Repository Map

- `apps/web`: browser workbench.
- `apps/server`: privileged local HTTP API and process boundary.
- `packages/vault-core`: shared vault parsing, path, and mutation behavior.
- `docs/`: public-safe architecture guidance and canonical SDD artifacts.
- `.dashboard/`: Dashboard-owned app state under the selected Markdown root; never treat it as note content or as compatible with `.obsidian/`.

## Invariants

- Keep private product direction and raw vault content outside this public repository. Never copy note bodies, local indexes, `.dashboard/` state, env files, generated caches, or machine-local paths into tracked files without explicit approval of the exact content.
- Preserve raw Markdown, YAML frontmatter, wiki links, embeds, Dataview blocks, and Tasks syntax.
- Validate and confine every filesystem path before reading, writing, renaming, indexing, or switching roots.
- Keep read-only mode working; every write path must fail closed when `DASHBOARD_READONLY=true`.
- Keep privileged filesystem behavior in `apps/server` or `packages/vault-core`; the browser calls the local API and does not own filesystem or product rules.
- Keep local API contracts explicit and tested. Follow OpenAPI for stable reusable HTTP boundaries when practical; document an intentional typed-contract alternative when OpenAPI does not fit.
- Follow `docs/style-guide.md` and existing workbench conventions. Keep controls dense, predictable, responsive, and keyboard-accessible; avoid marketing surfaces, decorative-only composition, oversized cards, and nested cards.

## Commands

Use `pnpm` and the existing package scripts:

```bash
pnpm install
pnpm dev
pnpm dev:server
pnpm dev:web
pnpm test
pnpm typecheck
pnpm build
pnpm test:e2e
pnpm test:e2e:write
pnpm test:storybook
```

Use explicit environment configuration for fixture-scoped or read-only work:

```bash
DASHBOARD_READONLY=true pnpm dev
DASHBOARD_VAULT_PATH=/path/to/vault pnpm dev
```

Automated Playwright runs provide their own fixture vault configuration unless a write test explicitly opts into write behavior.

## Completion Gate

- Run the smallest relevant verification before calling work done.
- Use `pnpm test`, `pnpm typecheck`, and `pnpm build` for normal code-shape and package verification.
- Use `pnpm test:e2e` for fixture-backed browser behavior.
- Use `pnpm test:e2e:write` only when write-path coverage is required and the target vault is intentionally selected.
- Run `pnpm test:storybook` for changed production-component stories or shared UI states.
- Add or update path traversal tests for any new file access surface.
- Manually smoke the local UI when a change affects browsing, editing, saving, directory switching, Markdown rendering, or other user-visible behavior.
- Update affected Epic `Implemented By`, scenario-mapped `Verified By`, and `Verification Gaps`; record chronological command results in the active `tasks.md`.
- If a relevant check cannot run, state exactly why.
