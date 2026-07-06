# Review: Pi Chat Sidebar

## Verdict

changes-requested

The implementation, SDD artifacts, Epic truth, focused tests, broad checks, docs, changelog, and security boundary are acceptable after review-time artifact fixes. Integration readiness is blocked because the feature is still entirely uncommitted on `change/pi-chat-sidebar`, so `develop...change/pi-chat-sidebar` is empty, and because an unrelated app-repo deletion remains in the working tree.

## Gate Scorecard

| Gate | Result | Notes |
|---|---|---|
| Change artifacts | pass | `proposal.md`, `design.md`, and `tasks.md` match the implemented scope after review fixed stale R3/design/runtime wording. |
| Epic truth | pass | `DASH-E001/DASH-011` is implemented with scenario-mapped `Implemented By`, `Verified By`, and explicit gaps. |
| Requirements and Scenarios | pass | R1-R5 are implemented or explicitly deferred; manual feedback added R3-S4 and R3-S5 and both have evidence. |
| Story reference traceability | pass | `DASH-E001/DASH-011` uses stable local Requirement and Scenario IDs; no duplicate `DASH-011` references found. |
| Tests and verification | pass | Focused server/vault-core/E2E evidence plus broad `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:e2e`, install, and diff checks passed. |
| Manual UI confirmation | pass with pending status | `tasks.md` has a useful walkthrough and accepted status vocabulary: `pending Taylor`. |
| Code review | pass | Working-tree implementation is scoped to plugin config, server agent routes/tools, web chat UI, tests, and docs. No blocking correctness issue found. |
| Visual / UX consistency | pass | Right-sidebar panel is compact, under Properties, responsive, keyboard usable, auto-scrolls, and does not expose manual textarea resizing. |
| Security review | pass | Browser does not receive Pi credentials; raw Pi filesystem/shell/write/edit tools are disabled; note context uses Dashboard path-confined tools; `.dashboard/` note reads are rejected. |
| Documentation | pass | README, ADR index, two ADRs, Epic, and change artifacts are current after review fixes. |
| Changelog | pass | `CHANGELOG.md` has a public-safe `Added` entry under `Unreleased`. |
| Branch and merge readiness | changes-requested | Source branch has no committed feature diff against `develop`; working tree also contains unrelated `.llm/epic-template-backups/...bak` deletion. |
| PRD alignment | pass | Scope follows the private PRD direction already summarized in the proposal: optional Core Plugin, not mandatory core editor behavior. |

## Findings

### BLOCKING

- [ ] Branch state - `change/pi-chat-sidebar` currently points at the same commit as `develop`, so the PR-style source-vs-target diff is empty even though the working tree contains the implemented feature. Impact: this branch is not merge-ready and cannot be reviewed as a stable integration branch until the intended Pi chat files are committed. Recommendation: commit the intended Pi chat implementation/docs/tests on `change/pi-chat-sidebar`, excluding unrelated dirty state, then rerun `/sdd-review`.

### REQUIRED

- [ ] Working tree state - `.llm/epic-template-backups/DASH-E001-core-markdown-editing-experience.epic.md.bak` is deleted in the app repo but is outside the Pi chat change. Impact: this unrelated deletion can be accidentally included in the feature commit or carried into merge/closeout. Recommendation: restore it, intentionally commit it separately, or explicitly keep it unstaged and verify it is not part of the Pi chat commit before integration.

### SUGGESTION

- [ ] Live-provider validation - The live Pi SDK path is intentionally opt-in and not provider-tested in deterministic review. Impact: deterministic coverage proves Dashboard's boundary and fake-agent UI, but not provider-specific behavior. Recommendation: run one manual live-provider prompt after the provider/model environment is intentionally configured, or keep the current explicit gap.

## Review-Time Fixes

- Updated `docs/changes/2026-07-05-pi-chat-sidebar/design.md` so `DASH-011` is marked implemented, includes R3-S4/R3-S5, and describes streamed prompt responses instead of the stale event-route wording.
- Updated `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` so `DASH-011` modification/verification dates reflect 2026-07-06 and the older Node runtime note matches the current `>=22.19.0` engine floor.
- No review-fix commit was created because the safe artifact fixes are in files that also contain the uncommitted feature changes; a review-fix-only commit cannot be isolated cleanly before the feature commit exists.

## Verification Evidence

| Command / Scenario | Evidence Type | Requirement / Scenario | Result | What It Proves |
|---|---|---|---|---|
| `pnpm install --frozen-lockfile` | broad supporting gate | dependency metadata | pass | Lockfile and package metadata are installable with the Pi SDK dependency. |
| `pnpm test` | broad supporting gate | R1, R3, R4, R5 plus existing protections | pass | Vault-core 53 tests and server 37 tests pass, including plugin config and agent route/tool tests. |
| `pnpm typecheck` | broad supporting gate | R1-R5 | pass | Workspace TypeScript checks pass across vault-core, server, web, and plugin imports. |
| `pnpm build` | broad supporting gate | R1-R5 | pass | Server/web production checks and Vite build pass; Vite still reports the existing large chunk warning. |
| `pnpm test:e2e` | deterministic E2E | R2, R3, R5 plus existing UI flows | pass | Full read-only fixture suite passes with 29 tests, including Pi chat placement, streaming, Enter-to-send, auto-scroll, no-selected state, unsaved-draft disclosure, and narrow viewport behavior. |
| `git diff --check` | broad supporting gate | repo hygiene | pass | Working diff has no whitespace errors. |
| Source inspection | security review | R4, R5 | pass | Pi status/prompt/abort routes are server-owned; raw tools are disabled; Dashboard note/search tools preserve path confinement and `.dashboard/` exclusion. |

## Review Bundle

- Source branch/ref: `change/pi-chat-sidebar`
- Target branch/ref: `develop`
- Merge base: `2496327375b09bb119eb0f0bfc0a86f57a2b6493`
- Source-only commits: none
- Target-only commits: none
- Changed files in `develop...HEAD`: none
- Working-tree changed files: Pi chat source/docs/tests/config plus unrelated `.llm/epic-template-backups/DASH-E001-core-markdown-editing-experience.epic.md.bak` deletion
- Working-tree diff stat: 17 tracked files changed, plus untracked `plugins/`, two ADRs, and `docs/changes/2026-07-05-pi-chat-sidebar/`
- Conflict check: `git merge-tree --write-tree develop HEAD` returned tree `c53be433f7afebcd6763f3a21f3767ab918ebfed`
- Dirty state: app repo dirty with intended Pi chat implementation and unrelated backup deletion; root vault also has unrelated dirty state outside this app repo
- Branch policy: code changes are correctly on `change/pi-chat-sidebar` branched from `develop`; local merge target is `develop` after clean review and committed change

## Delegated Review Passes

| Pass | Reviewer | Result | Notes |
|---|---|---|---|
| Artifact truth | main thread | pass after fix | Safe stale artifact wording was fixed during review. |
| Code diff | main thread | pass | Reviewed working-tree implementation because committed branch diff is empty. |
| Verification coverage | main thread | pass | Focused and broad evidence covers all accepted scenarios except the explicit live-provider gap. |
| Security | main thread | pass | No raw Pi filesystem/shell/write/edit tools; no browser provider credentials; no private note bodies in docs/logging. |
| UI / visual identity | main thread | pass | Compact workbench pattern preserved; no layout overflow in E2E. |
| Docs / changelog / PRD | main thread | pass after fix | README/changelog/ADRs/Epic/change artifacts aligned. |
| Integration readiness | main thread | changes-requested | Commit state and unrelated deletion block readiness. |

## PR / Merge Readiness

- Source branch: `change/pi-chat-sidebar`
- Target branch: `develop`
- Conflict check: clean for committed branch state, but source has no committed feature diff
- Commit state: not ready; feature is uncommitted
- PR status: not created
- Merge status: blocked until intended feature files are committed and unrelated deletion is resolved/excluded

## Review Log

- 2026-07-06: Review created with `changes-requested`; safe artifact drift fixed; branch readiness remains blocked by uncommitted feature state and unrelated deletion.
