# ADR: Disposable SQLite Index And Plaintext Source Of Truth

- Status: Accepted
- Date: 2026-06-30
- Related change: `docs/changes/closed/2026-06-30-dashboard-root-app-state/`
- Related Epics / Stories: `DASH-E001` / `DASH-007`

## Context

Dashboard stores app-owned local state under `.dashboard/` at the active Markdown root. The first implemented state files are `.dashboard/config.json` and `.dashboard/index.sqlite`.

Future Dashboard work will need index freshness, search, backlinks, parsed metadata, generated read models, and possibly local work queues. These features can make SQLite look like application state if the boundary is not explicit. That would weaken Dashboard's local-first model and make deletion, corruption, or rebuilds risky.

The durable rule is that Markdown and other plaintext files are the source of truth. SQLite exists to make reads fast and workflows convenient.

## Decision

Dashboard SHALL treat `.dashboard/index.sqlite` as a disposable derived database. Markdown notes and Dashboard-owned plaintext files are canonical. Deleting `.dashboard/index.sqlite` must not lose user-authored content, application configuration, durable workflow decisions, generated Markdown output, or any work state that cannot be safely recomputed.

Dashboard MAY store parsed note metadata, full-text-search tables, backlinks, file metadata, cached errors, transient indexing jobs, scan progress, and other rebuildable read models in SQLite. Any SQLite state that must survive database deletion SHALL be recoverable from Markdown/plaintext files or moved into a plaintext source file.

Index freshness SHOULD be maintained by startup reconciliation, root-switch reconciliation, live filesystem watcher hints while the app is running, and periodic self-healing scans. Watcher events are optimization hints, not authority.

If Dashboard later runs as a Next.js app, Route Handlers, Server Actions, or other framework request handlers SHALL remain orchestration surfaces. They must not become the canonical owner of index state.

## Options Considered

### Option 1: SQLite As Canonical Application State

- Summary: Store index state, job queues, progress, and possibly workflow decisions primarily in SQLite.
- Pros: Fast queries, simple local transactions, easy queue processing, and fewer plaintext sidecar formats.
- Cons: Database deletion or corruption can lose meaningful state; source-control and sync behavior become harder to reason about; app behavior becomes less inspectable and less aligned with Markdown-first workflows.

### Option 2: Markdown/Plaintext As Source Of Truth With Disposable SQLite

- Summary: Store durable content and decisions in Markdown or plaintext files, then rebuild SQLite as a derived index.
- Pros: Preserves local-first inspectability, makes database rebuilds safe, supports app-closed edits, and keeps the source-of-truth boundary clear.
- Cons: Requires reconciliation logic, careful derivation rules, and potentially slower cold starts until incremental rebuilds are optimized.

### Option 3: Hybrid Durable SQLite Plus Export

- Summary: Allow SQLite to hold durable workflow state while periodically exporting snapshots to plaintext.
- Pros: Keeps fast local workflow mechanics while providing some recovery path.
- Cons: Creates two sources of truth, introduces sync/conflict ambiguity, and makes recovery dependent on export timing.

## Consequences

- Positive: Users can delete or rebuild `.dashboard/index.sqlite` without losing canonical Dashboard or vault state.
- Positive: Edits made outside Dashboard, including while Dashboard is not running, can be reconciled from source files on the next launch.
- Positive: Review can reject future indexing changes that introduce non-recoverable SQLite-only state.
- Negative: Some workflows need explicit plaintext markers or deterministic recomputation instead of relying on SQLite queues alone.
- Negative: Initial indexing and root switching may require visible rebuilding or stale-index states until incremental reconciliation is mature.
- Follow-up: Future index freshness changes should define which plaintext sources reconstruct each SQLite table and how rebuild correctness is verified.

## Validation

Implementation and review should prove this decision with focused checks:

- Delete `.dashboard/index.sqlite`, restart Dashboard, and verify the database is recreated from Markdown/plaintext sources without losing notes or app configuration.
- Edit, create, rename, and delete Markdown files outside Dashboard while the app is stopped; restart Dashboard and verify reconciliation updates the derived index.
- Edit files outside Dashboard while the app is running; verify watcher hints enqueue or apply updates, and verify a later reconciliation repairs missed events.
- Verify `.dashboard/` remains excluded from note browsing and note read/write/rename operations except through explicit app-state code paths.
- Review future SQLite tables for a stated rebuild source and reject tables whose meaningful state exists only in SQLite.

## Reconsider When

- Dashboard intentionally adds encrypted, binary, or remote-backed state that cannot reasonably be represented as Markdown/plaintext.
- Multi-device sync or collaboration requires a canonical database or service with explicit conflict semantics.
- Rebuild times become unacceptable after incremental reconciliation and caching optimizations have been exhausted.
- A future storage engine replaces SQLite while preserving the same disposable-derived-index rule.
