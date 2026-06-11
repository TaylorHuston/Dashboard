# Story Index

Generated from canonical story files. Do not edit by hand; update `docs/stories/*.md` and regenerate this index.

## Stories

| Story | Status | Source | Implemented Paths | Planned Paths | Verification Artifacts | Planned Verification |
|---|---|---|---:|---:|---:|---:|
| [`DASH-001`](DASH-001-select-vault-path.md) Select Vault Path | `in_progress` | `docs/stories/DASH-001-select-vault-path.md` | 6 | 0 | 3 | 0 |

## File To Stories

| Path | Stories |
|---|---|
| `/` | `DASH-001` role: verified; status: in_progress |
| `apps/server/src/http.test.ts` | `DASH-001` role: implemented; status: in_progress<br>`DASH-001` role: verified; status: in_progress |
| `apps/server/src/http.ts` | `DASH-001` role: implemented; status: in_progress |
| `apps/web/src/App.tsx` | `DASH-001` role: implemented; status: in_progress |
| `apps/web/src/styles.css` | `DASH-001` role: implemented; status: in_progress |
| `packages/vault-core/src/index.test.ts` | `DASH-001` role: implemented; status: in_progress<br>`DASH-001` role: verified; status: in_progress |
| `packages/vault-core/src/index.ts` | `DASH-001` role: implemented; status: in_progress |

## Routes To Stories

| Route | Stories |
|---|---|
| `/tmp/dashboard-alt-vault` | `DASH-001` role: verified; status: in_progress |
| `/tmp/dashboard-missing-vault` | `DASH-001` role: verified; status: in_progress |

## Verification Entries To Stories

| Test Entry | Stories |
|---|---|
| `keeps read-only mode unchanged when switching vaults` | `DASH-001` role: verified; status: in_progress |
| `rejects invalid vault roots without changing the active vault` | `DASH-001` role: verified; status: in_progress |
| `switches the active vault root after validating the path` | `DASH-001` role: verified; status: in_progress |
