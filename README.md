# Dashboard

Dashboard is a local-first web workbench for Markdown directories, including Obsidian vaults. It runs as a Vite React UI plus a local Node API that reads, indexes, and safely writes Markdown files under a configured local directory root.

The app defaults to a small fixture vault under `test/fixtures/vault` so development and tests do not touch a real vault unless explicitly configured.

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

Run against a real Markdown directory only when intentional:

```bash
DASHBOARD_VAULT_PATH=/Users/taylor/src/my-life/my-vault pnpm dev
```

You can also change the active directory at runtime from the `Choose` control in the left sidebar. The server opens an in-app modal directory browser, validates the confirmed directory before switching, keeps read-only/read-write mode unchanged, and leaves the previous directory active if the selection is invalid.

The server is read-only by default. Enable writes explicitly:

```bash
DASHBOARD_READONLY=false DASHBOARD_VAULT_PATH=/path/to/vault pnpm dev
```

## Verification

```bash
pnpm test
pnpm typecheck
pnpm build
```

## Workspace Shape

```text
apps/web             Vite React UI with CodeMirror
apps/server          Local Node API for vault access
packages/vault-core  Vault path safety, Markdown notes, and task parsing
test/fixtures/vault  Safe development fixture vault
```
