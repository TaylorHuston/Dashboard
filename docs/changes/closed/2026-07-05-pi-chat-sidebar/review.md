# Review: Pi Chat Sidebar

## Verdict

ready

The committed `change/pi-chat-sidebar` branch is ready to integrate into `develop`. The prior branch-readiness findings are resolved: the Pi chat implementation is committed, the stale epic backup deletion is committed separately by explicit user request, the app repo worktree is clean, and the source-vs-target review diff is now meaningful.

## Gate Scorecard

| Gate | Result | Notes |
|---|---|---|
| Change artifacts | pass | `proposal.md`, `design.md`, `tasks.md`, and this review record agree with the implemented scope and lifecycle state. |
| Epic truth | pass | `DASH-E001/DASH-011` is implemented with scenario-mapped `Implemented By`, `Verified By`, and explicit gaps. |
| Requirements and Scenarios | pass | R1-R5 are implemented or explicitly deferred; manual feedback added R3-S4 and R3-S5 and both have evidence. |
| Story reference traceability | pass | `DASH-E001/DASH-011` uses stable local Requirement and Scenario IDs; no duplicate `DASH-011` references found. |
| Tests and verification | pass | Focused server/vault-core/E2E evidence plus broad `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:e2e`, and diff checks passed. |
| Manual UI confirmation | pass with pending status | `tasks.md` has a useful walkthrough and accepted status vocabulary: `pending Taylor`. |
| Code review | pass | The committed diff is scoped to plugin config, server agent routes/tools, web chat UI, tests, docs, dependency metadata, and the explicitly requested stale-backup cleanup. |
| Visual / UX consistency | pass | Right-sidebar panel is compact, under Properties, responsive, keyboard usable, auto-scrolls, and does not expose manual textarea resizing. |
| Security review | pass | Browser does not receive Pi credentials; raw Pi filesystem/shell/write/edit tools are disabled; note context uses Dashboard path-confined tools; `.dashboard/` note reads are rejected. |
| Documentation | pass | README, ADR index, two ADRs, Epic, and change artifacts are current. |
| Changelog | pass | `CHANGELOG.md` has a public-safe `Added` entry under `Unreleased`. |
| Branch and merge readiness | pass | Source branch has committed changes, app repo is clean, and `git merge-tree --write-tree develop HEAD` reports a clean merge tree. |
| PRD alignment | pass | Scope follows the private PRD direction summarized in the proposal: optional Core Plugin, not mandatory core editor behavior. |

## Findings

### BLOCKING

- None.

### REQUIRED

- None.

### SUGGESTION

- Live-provider validation remains optional. The live Pi SDK path is intentionally opt-in and not provider-tested in deterministic review. Deterministic coverage proves Dashboard's boundary and fake-agent UI, but not provider-specific behavior. Run one manual live-provider prompt after provider/model environment is intentionally configured, or keep the current explicit gap.

## Verification Evidence

| Command / Scenario | Evidence Type | Requirement / Scenario | Result | What It Proves |
|---|---|---|---|---|
| `pnpm install --frozen-lockfile` | broad supporting gate | dependency metadata | pass | Lockfile and package metadata are installable with the Pi SDK dependency. |
| `pnpm test` | broad supporting gate | R1, R3, R4, R5 plus existing protections | pass | Vault-core 53 tests and server 37 tests pass, including plugin config and agent route/tool tests. |
| `pnpm typecheck` | broad supporting gate | R1-R5 | pass | Workspace TypeScript checks pass across vault-core, server, web, and plugin imports. |
| `pnpm build` | broad supporting gate | R1-R5 | pass | Server/web production checks and Vite build pass; Vite still reports the existing large chunk warning. |
| `pnpm test:e2e` | deterministic E2E | R2, R3, R5 plus existing UI flows | pass | Full read-only fixture suite passes with 29 tests, including Pi chat placement, streaming, Enter-to-send, auto-scroll, no-selected state, unsaved-draft disclosure, and narrow viewport behavior. |
| `git diff --check develop...HEAD`; `git diff --check` | broad supporting gate | repo hygiene | pass | Committed diff and working tree have no whitespace errors. |
| Source inspection | security review | R4, R5 | pass | Pi status/prompt/abort routes are server-owned; raw tools are disabled; Dashboard note/search tools preserve path confinement and `.dashboard/` exclusion. |

## Review Bundle

- Source branch/ref: `change/pi-chat-sidebar`
- Target branch/ref: `develop`
- Merge base: `2496327375b09bb119eb0f0bfc0a86f57a2b6493`
- Source-only commits:
  - `fea07f0 Remove stale epic backup`
  - `a2619ab Add Pi chat core plugin`
- Target-only commits: none
- Changed files in `develop...HEAD`: stale `.llm/epic-template-backups/...bak` deletion, Pi chat implementation/docs/tests/dependency metadata
- Diff stat: 28 files changed, 3870 insertions, 1049 deletions
- Conflict check: `git merge-tree --write-tree develop HEAD` returned tree `cf8387a76193420e25786e3a353de1ce4b9a070e`
- Dirty state: app repo clean; root vault has unrelated dirty state outside this app repo
- Branch policy: code changes are correctly on `change/pi-chat-sidebar` branched from `develop`; local merge target is `develop`

## Delegated Review Passes

| Pass | Reviewer | Result | Notes |
|---|---|---|---|
| Artifact truth | main thread | pass | Existing artifacts and review state reconciled to committed branch reality. |
| Code diff | main thread | pass | Reviewed committed `develop...HEAD` implementation diff. |
| Verification coverage | main thread | pass | Focused and broad evidence covers all accepted scenarios except the explicit live-provider gap. |
| Security | main thread | pass | No raw Pi filesystem/shell/write/edit tools; no browser provider credentials; no private note bodies in docs/logging. |
| UI / visual identity | main thread | pass | Compact workbench pattern preserved; no layout overflow in E2E. |
| Docs / changelog / PRD | main thread | pass | README/changelog/ADRs/Epic/change artifacts aligned. |
| Integration readiness | main thread | pass | Source branch is committed, merge check is clean, and app repo worktree is clean. |

## PR / Merge Readiness

- Source branch: `change/pi-chat-sidebar`
- Target branch: `develop`
- Conflict check: clean
- Commit state: ready
- PR status: not created; remote PR not required for routine non-production integration by local policy
- Merge status: ready for policy-defined local merge-and-close when authorized

## Review Log

- 2026-07-06: Initial review fixed safe artifact drift and identified branch-readiness blockers before the feature and cleanup commits existed.
- 2026-07-06: Review rerun after commits `fea07f0` and `a2619ab`; verdict updated to `ready`.
