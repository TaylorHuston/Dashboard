# Dashboard Agent Guide

## Purpose

Dashboard is a local-first vault workbench for Markdown directories, including Obsidian vaults. It is a separate product from Coordinator-Local and is not a hosted SaaS app.

Treat the user's vault as private and write-sensitive. This repo intentionally defaults to Taylor's real vault for local development, so be explicit when a task should stay read-only or fixture-scoped.

## Read First

- `../../AGENTS.md` for shared `03-spaces` workspace rules.
- `../../developer-guide.md` for default development, branch, architecture, verification, CI/CD, and safety guidance.
- `README.md` for product shape, current features, local development defaults, and workspace layout.
- `package.json` for the current package scripts.
- `../../story-driven-development.md` when doing SDD planning, implementation, review, release, or Epic/Story reconciliation.
- `../../shared/visual-style-guide.md` before creating, reviewing, or materially changing app UI.

## Repo Boundaries

- Treat this directory as an independent implementation repository with its own Git history.
- Keep private product direction in `../../ideas/dashboard/prd.md`. App-repo planning docs should stay public-safe and summarize only what belongs in the implementation repo.
- The web app lives in `apps/web`; the local API lives in `apps/server`; shared vault logic lives in `packages/vault-core`.
- Dashboard owns `.dashboard/` as its app-state namespace under the active Markdown directory root. It is app state, not note content, and it is not compatible with `.obsidian/`.
- Do not copy private vault notes, raw user content, local indexes, `.dashboard/` state, env files, or generated caches into tracked repo docs unless Taylor explicitly approves the exact content.

## Branch Policy

Use the default branch policy from `../../developer-guide.md`.

- `main` is production.
- `develop` is integration.
- Short-lived work branches branch from `develop`.
- Use `change/`, `fix/`, or `misc/` branches before changing application code, tests, schemas, configuration, generated app artifacts, or runtime behavior.
- Planning and documentation-only edits may happen directly on `develop`, or on `main` only when Taylor explicitly allows that branch.
- Local commits are allowed when the active SDD workflow and branch policy authorize them.
- Do not push, amend, rebase, or otherwise rewrite/mutate existing Git history unless explicitly asked.

## Development Commands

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
```

`pnpm dev` starts the Vite web UI and local Node API:

- Web UI: `http://127.0.0.1:5173`
- Local API: `http://127.0.0.1:4317`
- Default vault root: `/Users/taylor/src/my-life/my-vault`
- Default mode: read-write

Use these environment variables when a task should stay fixture-scoped or read-only:

```bash
DASHBOARD_READONLY=true pnpm dev
DASHBOARD_VAULT_PATH=/path/to/vault pnpm dev
```

Automated Playwright runs provide their own fixture vault configuration unless a write test explicitly opts into write behavior.

## SDD Workflow

- Follow `../../story-driven-development.md` for Product Brief/PRD, Epic, Story, Requirement, Scenario, change, review, and release semantics.
- Durable Epic truth lives in `docs/epics/<epic-id>-<epic-name>/epic.md`, with Stories embedded inside the Epic file.
- Proposed or active changes live in `docs/changes/yyyy-mm-dd-change-name/` with `proposal.md`, `design.md`, and `tasks.md`; completed changes move to `docs/changes/closed/` when the repo's current workflow calls for archival.
- Do not create standalone `docs/stories/` files or generated Story indexes unless this repo adds a current embedded-Epic generator.
- Keep private product direction in `../../ideas/dashboard/prd.md`; do not move private PRD context into public-safe app docs without explicit approval.

## Verification

- Run the smallest relevant verification before calling work done.
- Use `pnpm test`, `pnpm typecheck`, and `pnpm build` for normal code-shape and package verification.
- Use `pnpm test:e2e` for fixture-backed browser behavior.
- Use `pnpm test:e2e:write` only when write-path coverage is required and the target vault is intentionally selected.
- Add or update path traversal tests for any new file access surface.
- Manually smoke the local UI when a change affects browsing, editing, saving, directory switching, Markdown rendering, or other user-visible behavior.
- If a relevant check cannot run, state exactly why.

## UI / Visual Guidance

- Follow `../../shared/visual-style-guide.md` and existing Dashboard UI conventions before introducing new visual patterns.
- Build the working app as the first screen.
- Keep controls dense, predictable, and keyboard-accessible.
- Avoid marketing copy, hero pages, decorative-only UI, oversized cards, nested cards, and low-information dashboard compositions.
- Preserve the app's local workbench model: navigation/tree on the left, editor or preview work surface in the center, and properties/context on the right when useful.

## Project-Specific Safety Rules

- Treat `/Users/taylor/src/my-life/my-vault` as private and write-sensitive. Do not perform destructive or broad write testing unless Taylor explicitly asks for it.
- Preserve raw Markdown, YAML frontmatter, wiki links, embeds, Dataview blocks, and Tasks syntax.
- Keep privileged filesystem operations in `apps/server` or `packages/vault-core`; the browser UI should call local API endpoints.
- Validate and confine all filesystem paths before reading, writing, renaming, indexing, or switching directories.
- Keep read-only mode working. Any write path should fail closed when `DASHBOARD_READONLY=true`.
- Do not log, print, or commit private note bodies, local vault indexes, secrets, environment values, or machine-local runtime state unless Taylor explicitly asks for a targeted diagnostic excerpt.
