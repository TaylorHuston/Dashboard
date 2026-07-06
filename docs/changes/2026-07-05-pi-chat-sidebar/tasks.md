# Tasks: Pi Chat Sidebar

## Resume Here

- Current state: implemented, committed, and `/sdd-review` returned `ready`
- Last completed action: reran `/sdd-review` against committed `change/pi-chat-sidebar` and updated `review.md` to `ready`
- Next action: merge-and-close into `develop` when authorized
- Active branch/ref: `change/pi-chat-sidebar`
- Expected dirty files: Pi chat implementation, tests, README/CHANGELOG, Epic, ADRs, and this change folder; unrelated pre-existing `.llm/epic-template-backups/...bak` deletion remains outside this change
- Known blockers: none; provider/model choice for live playtest can remain an implementation assumption

## Task Checklist

### 1. Planning Quality

- [x] 1.1 Summarize the proposed scope boundary and confirm any unresolved decisions.
- [x] 1.2 Challenge each proposed Story for user-path fit, Epic ownership, and unnecessary UI-task fragmentation.
- [x] 1.3 Refine Requirements and Scenarios into observable behavior, including relevant happy path, empty state, failure mode, permission/validation case, recovery path, integration boundary, or security-sensitive condition.
- [x] 1.4 Record assumptions, open questions, candidate Stories, and deferred scope instead of silently promoting uncertain behavior into accepted Requirements.
- [x] 1.5 Confirm the planned `Verified By` sections can become scenario-mapped evidence indexes.

### 2. Epic Artifacts

- [x] 2.1 Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.
- [x] 2.2 Add Story `DASH-011: Core Plugin Pi Chat Agent`.
- [x] 2.3 Confirm Story `DASH-011` has local Requirement IDs, local Scenario IDs, Implemented By, Verified By, and Verification Gaps.
- [x] 2.4 Reconcile `DASH-E001` Deferred Scope so read-only Pi chat is accepted while write-capable AI editing remains deferred.

### 3. Architecture Decisions

- [x] 3.1 Confirm `design.md` compares viable technical options or records why only one path is reasonable.
- [x] 3.2 Draft ADR `docs/adrs/2026-07-05-core-plugin-registry.md`.
- [x] 3.3 Draft ADR `docs/adrs/2026-07-05-dashboard-mediated-pi-agent-access.md`.
- [x] 3.4 Confirm ADR statuses are accurate after implementation/review: proposed / accepted / superseded / not applicable.

### 4. Implementation

- [x] 4.1 Implement `DASH-E001/DASH-011` Requirements through BDD/TDD phases.
  - [x] Story: `DASH-E001/DASH-011` - Core Plugin Pi Chat Agent
    - [x] Requirement R1: Core Plugin Registration And Enablement
      - [x] Scenario R1-S1: Pi Chat Registers As Core Plugin
      - [x] Scenario R1-S2: Plugin Enablement Comes From Dashboard Config
      - [x] Scenario R1-S3: Disabled Plugin Does Not Contribute UI Or Server Agent Routes
    - [x] Requirement R2: Right Sidebar Chat Surface
      - [x] Scenario R2-S1: Chat Appears Below Properties
      - [x] Scenario R2-S2: No Selected Note Still Allows General Chat State
      - [x] Scenario R2-S3: Narrow Layout Does Not Break Editing
    - [x] Requirement R3: Prompt And Streaming Lifecycle
      - [x] Scenario R3-S1: Submit Prompt Streams Response
      - [x] Scenario R3-S2: Abort Running Response
      - [x] Scenario R3-S3: Prompt Queueing Is Explicit
      - [x] Scenario R3-S4: Latest Message Stays Visible
      - [x] Scenario R3-S5: Enter Sends Prompt
    - [x] Requirement R4: Dashboard-Mediated Vault Context
      - [x] Scenario R4-S1: Agent Can Read Selected Note Through Dashboard
      - [x] Scenario R4-S2: Agent Can Search Through Dashboard Index
      - [x] Scenario R4-S3: Agent Cannot Use Raw Vault Tools By Default
    - [x] Requirement R5: Safety, Locality, And Failure Recovery
      - [x] Scenario R5-S1: Read-Only Mode Still Allows Read-Only Chat
      - [x] Scenario R5-S2: Agent Unavailable Is Recoverable
      - [x] Scenario R5-S3: Root Switch Rebinds Agent Context
      - [x] Scenario R5-S4: Chat Does Not Mutate Unsaved Drafts
      - [x] Scenario R5-S5: External Calls Are Agent-Only
- [x] 4.2 Add a static Core Plugin registry and internal manifest shape.
- [x] 4.3 Add plugin-owned source folder `plugins/core/pi-chat/` with `manifest.ts`, `web/`, `server/`, and `shared/` entrypoints.
- [x] 4.4 Store plugin enable/disable state in `.dashboard/config.json`.
- [x] 4.5 Add a server-side agent adapter/service with injectable fake implementation for tests.
- [x] 4.6 Add Dashboard-owned read-only Pi tools for selected-note context, note reads, and indexed search.
- [x] 4.7 Add local API routes for plugin status/enablement and agent status, prompt, abort, and streamed prompt responses.
- [x] 4.8 Add right-sidebar chat UI contribution below Properties.
- [x] 4.9 Update Story-level Implemented By maps with current code locations.

### 5. Verification

- [x] 5.1 Add or update focused verification for each implemented Requirement and Scenario.
- [x] 5.2 Update Story-level Verified By maps with scenario-mapped evidence, not chronological command logs.
- [x] 5.3 Label evidence types: focused automated test, broad supporting gate, deterministic E2E, live-provider playtest, manual UI confirmation, or debug/log inspection.
- [x] 5.4 Verify ADR assumptions or record the remaining decision risk.
- [x] 5.5 Run broad supporting gates: `pnpm test`, `pnpm typecheck`, `pnpm build`, and relevant Playwright checks.
- [ ] 5.6 Run a live-provider Pi playtest only when provider credentials/model are intentionally configured.

### 6. Review And Closeout

- [x] 6.1 Update root `CHANGELOG.md` under `Unreleased` / `Added`.
- [x] 6.2 Update README and relevant docs for the chat feature and safety boundary.
- [x] 6.3 Run `sdd-review` as the local PR gate for Requirements, Scenarios, Epic truth, tests, security, docs, changelog, ADR consistency, and branch readiness.
- [x] 6.4 Record review outcome as a `review.md` path, a clean review recorded in this ledger, or an explicit user-approved review waiver.
- [ ] 6.5 Address any `review.md` findings or explicitly defer accepted non-blocking risks.
- [x] 6.6 Record manual UI confirmation status as `not applicable`, `pending Taylor`, `Taylor confirmed`, or `accepted gap`.
- [x] 6.7 Confirm proposal/design/tasks/review artifacts do not still claim completed work is not implemented, not verified, pending, or accepted under obsolete manual status vocabulary.
- [x] 6.8 Confirm closeout state has no contradictory Resume Here, checklist, review, manual confirmation, changelog, ADR, PR/merge, deferred-gap, or folder-location claims.
- [ ] 6.9 Create a PR or merge only after `sdd-review` is ready and the app branch policy plus user authorization allow it.
- [ ] 6.10 After review/PR/merge/acceptance is complete, move this change folder to `docs/changes/closed/`.

## Implementation Ledger

Record meaningful Requirement, Scenario, enabling, or delegated slices as they happen. Keep entries short.

| Date | Slice | Agent / Guidance | Files / Areas | Result | Commit / Ref |
|---|---|---|---|---|---|
| 2026-07-05 | Proposal and ADR draft | main; `sdd-propose`; `sdd-adr` threshold applied | `docs/changes/2026-07-05-pi-chat-sidebar/`, `docs/adrs/` | Proposed right-sidebar Pi chat with Dashboard-mediated read-only context boundary. | `a2619ab` |
| 2026-07-05 | Core Plugin refinement | main; user agreed to Core Plugin architecture boundary | `docs/changes/2026-07-05-pi-chat-sidebar/`, `docs/adrs/` | Revised proposal so Pi chat is `core.pi-chat`; added minimal static Core Plugin registry and `.dashboard/config.json` enablement boundary. | `a2619ab` |
| 2026-07-05 | Plugin source layout refinement | main; user agreed Next.js migration is not needed | `docs/changes/2026-07-05-pi-chat-sidebar/`, `docs/adrs/` | Revised proposal so Pi chat source lives in `plugins/core/pi-chat/` with web/server/shared entrypoints while preserving Vite + local Node server architecture. | `a2619ab` |
| 2026-07-05 | Discovery and Epic reconciliation | main; `sdd-apply`; specialist routing loaded | `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `docs/changes/2026-07-05-pi-chat-sidebar/tasks.md` | Created `change/pi-chat-sidebar`, updated `DASH-E001` with proposed `DASH-011`, and reconciled Deferred Scope for static read-only Core Plugins. | `a2619ab` |
| 2026-07-05 | DASH-E001/DASH-011/R1 | main; explorer discovery | `plugins/core/pi-chat/manifest.ts`, `packages/vault-core/src/index.ts`, `apps/server/src/http.ts` | Added static Core Plugin manifest, config-backed plugin enablement, `/api/plugins`, and disabled agent route behavior. | `a2619ab` |
| 2026-07-05 | DASH-E001/DASH-011/R3-R5 server agent seam | main | `plugins/core/pi-chat/server/`, `apps/server/src/http.ts` | Added injectable fake/unavailable Pi agent service, streaming prompt route, abort route, queue rejection, and Dashboard-mediated read/search tools with raw tools disabled. | `a2619ab` |
| 2026-07-05 | DASH-E001/DASH-011/R2-R3 UI | main | `apps/web/src/App.tsx`, `apps/web/src/styles.css`, `playwright.config.ts`, `tests/e2e/dashboard-fixture.spec.ts` | Added Settings enable/disable control and right-sidebar Pi chat panel below Properties, with fake-agent browser coverage. | `a2619ab` |
| 2026-07-05 | Docs and Epic reconciliation | main | `README.md`, `CHANGELOG.md`, `docs/adrs/`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `docs/changes/2026-07-05-pi-chat-sidebar/tasks.md` | Marked ADRs accepted, documented fake-agent mode, added changelog entry, and updated Story Implemented By / Verified By / gaps. | `a2619ab` |
| 2026-07-05 | Apply self-check remediation | main; review agent findings validated | `plugins/core/pi-chat/server/agent.ts`, `apps/server/src/http.ts`, `apps/web/src/App.tsx`, `docs/changes/2026-07-05-pi-chat-sidebar/`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `package.json`, `CHANGELOG.md` | Added opt-in live Pi SDK adapter, removed undeclared events route, clarified saved-file context, added no-selected/narrow/abort/root-switch evidence, aligned ADR statuses, and raised Node engine to the Pi SDK requirement. | `a2619ab` |
| 2026-07-05 | Manual feedback: chat auto-scroll | main | `apps/web/src/App.tsx`, `tests/e2e/dashboard-fixture.spec.ts`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `docs/changes/2026-07-05-pi-chat-sidebar/tasks.md` | Added transcript auto-scroll to the newest message during appended and streamed chat updates; added deterministic E2E coverage and `R3-S4` Epic evidence. | `a2619ab` |
| 2026-07-06 | Manual feedback: Enter-to-send | main | `apps/web/src/App.tsx`, `tests/e2e/dashboard-fixture.spec.ts`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `docs/changes/2026-07-05-pi-chat-sidebar/tasks.md` | Added Enter-to-send from the Pi chat prompt while preserving Shift+Enter for newlines; added deterministic E2E coverage and `R3-S5` Epic evidence. | `a2619ab` |
| 2026-07-06 | Manual feedback: remove chat prompt resize | main | `apps/web/src/styles.css`, `tests/e2e/dashboard-fixture.spec.ts`, `docs/changes/2026-07-05-pi-chat-sidebar/tasks.md` | Disabled drag resize on the Pi chat prompt and added focused E2E style coverage. | `a2619ab` |
| 2026-07-06 | `/sdd-review` safe artifact fixes | main; no delegation due local subagent permission policy | `docs/changes/2026-07-05-pi-chat-sidebar/design.md`, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`, `docs/changes/2026-07-05-pi-chat-sidebar/review.md`, `docs/changes/2026-07-05-pi-chat-sidebar/tasks.md` | Fixed stale design/Epic runtime and scenario metadata during the first review pass. | `a2619ab` |
| 2026-07-06 | Commit cleanup | main; user requested | `.llm/epic-template-backups/DASH-E001-core-markdown-editing-experience.epic.md.bak` | Removed stale Epic backup in its own app-repo commit before feature commit. | `fea07f0` |
| 2026-07-06 | Commit Pi chat implementation | main; user requested | Pi chat implementation, tests, docs, ADRs, SDD artifacts | Committed the full Pi chat Core Plugin change. | `a2619ab` |
| 2026-07-06 | `/sdd-review` rerun | main; no delegation due local subagent permission policy | `docs/changes/2026-07-05-pi-chat-sidebar/review.md`, `docs/changes/2026-07-05-pi-chat-sidebar/tasks.md` | Reran review against committed `develop...HEAD`; review is ready for integration. | commit pending |

## Specialist Checkpoint

| Date | Slice | Touched Surface / Risk | Specialist Guidance Selected | Loaded / Delegated? | Consequence |
|---|---|---|---|---|---|
| 2026-07-05 | Discovery and Epic reconciliation | SDD artifacts / branch policy / future UI and agent boundary | `sdd-apply` specialist routing | loaded; explorer delegated | Updated Epic truth before code; delegated codebase discovery for route/config/sidebar/test seams. |
| 2026-07-05 | DASH-E001/DASH-011/R1 | monorepo app config / plugin registry / server route gating | `turborepo` considered via routing; no separate skill loaded because existing workspace scripts and TS project references are enough for this narrow static registry slice | skipped | Keep imports local and verify through existing package tests/typecheck before broader plugin or agent wiring. |
| 2026-07-05 | DASH-E001/DASH-011/R2-R5 | browser-visible UI / local API / agent boundary / private note safety | `ai-sdk` considered but skipped because this slice uses a local Pi adapter seam and no AI SDK; security review deferred to `/sdd-review`; browser verification selected through Playwright | skipped / local verification | Kept provider credentials out of browser and `.dashboard`, added fake-agent mode for deterministic browser coverage, and recorded live-provider/manual gaps. |
| 2026-07-05 | Apply self-check remediation | live SDK dependency / route contract / UI evidence / runtime metadata | review agent delegated; local source inspection and broad verification | delegated / verified locally | Replaced fake-only integration with unavailable-by-default plus `DASHBOARD_PI_AGENT=true` adapter, removed stale `/api/agent/events` contract, added deterministic edge coverage, and aligned Node engine with SDK requirements. |
| 2026-07-05 | DASH-E001/DASH-011/R3-S4 | browser-visible chat transcript behavior / streaming readability | browser verification selected through Playwright; no separate specialist skill needed for small React effect | skipped / local verification | Added a transcript ref and effect that keeps the chat scrolled to the newest content as messages stream. |
| 2026-07-06 | DASH-E001/DASH-011/R3-S5 | browser-visible chat keyboard behavior / prompt ergonomics | browser verification selected through Playwright; no separate specialist skill needed for small React textarea handler | skipped / local verification | Added Enter-to-send from the chat prompt and kept Shift+Enter as the multiline escape hatch. |
| 2026-07-06 | Pi chat prompt resize feedback | compact browser-visible styling / prompt ergonomics | browser verification selected through Playwright; no separate specialist skill needed for CSS-only tweak | skipped / local verification | Removed manual drag resizing from the Pi chat prompt to keep the panel layout stable. |
| 2026-07-06 | `/sdd-review` | artifact truth / code review / security / docs / branch readiness | `sdd-review` main-thread pass; delegated review skipped because the currently exposed subagent tool policy requires an explicit subagent request | skipped / local review | Initial review fixed safe artifact drift and found branch-readiness blockers; rerun after commits returned ready. |

## Verification Ledger

Record proof as it happens. Keep chronological command output here; summarize only durable scenario-mapped evidence into Epic `Verified By`. Do not blur deterministic E2E, live-provider playtests, manual UI confirmation, broad gates, and debug/log inspection into one evidence bucket.

| Date | Check | Evidence Type | What It Proves | Result |
|---|---|---|---|---|
| 2026-07-05 | Artifact self-check | planning review | Proposal, design, tasks, and ADR draft exist and are internally consistent. | pass |
| 2026-07-05 | Core Plugin refinement self-check | planning review | Revised proposal/design/tasks and two ADR drafts consistently describe `core.pi-chat`, static plugin registration, config-backed enablement, and Dashboard-mediated agent access. | pass |
| 2026-07-05 | Plugin source layout self-check | planning review | Revised proposal/design/tasks and Core Plugin ADR consistently describe `plugins/core/pi-chat/` and no Next.js migration for this change. | pass |
| 2026-07-05 | `pnpm --filter @dashboard/vault-core test` | focused automated test | `DASH-E001/DASH-011/R1-S2` plugin defaults and config persistence, plus existing vault-core path/app-state safety. | pass |
| 2026-07-05 | `pnpm --filter @dashboard/server exec vitest run src/http.test.ts --testNamePattern "DASH-011"` | focused automated test | `DASH-E001/DASH-011/R1`, `R3`, `R4`, and `R5` server registry, enablement, disabled route, fake streaming, queue rejection, unavailable state, and Dashboard-mediated tools. | pass |
| 2026-07-05 | `pnpm --filter @dashboard/server typecheck` | broad supporting gate | Server route and plugin imports compile. | pass |
| 2026-07-05 | `pnpm --filter @dashboard/web typecheck` | broad supporting gate | Settings plugin UI and right-sidebar chat UI compile. | pass |
| 2026-07-05 | `pnpm exec playwright test --grep "Pi chat"` | deterministic E2E | `DASH-E001/DASH-011/R2-S1` and `R3-S1`: Settings enables Pi chat, Properties remains first, Pi Chat appears below it, and fake-agent response renders in the transcript. | pass |
| 2026-07-05 | `pnpm test` | broad supporting gate | All package tests pass, including `DASH-011` focused server/config tests and existing vault/index/editor protections. | pass |
| 2026-07-05 | `pnpm typecheck` | broad supporting gate | All package TypeScript checks pass. | pass |
| 2026-07-05 | `pnpm build` | broad supporting gate | Server and web production build/type checks pass; Vite reports the existing large chunk warning. | pass |
| 2026-07-05 | `pnpm test:e2e` | deterministic E2E | Fixture-backed browser suite passes with fake Pi agent enabled and plugin state reset between tests. | pass |
| 2026-07-05 | `pnpm install --frozen-lockfile` | broad supporting gate | Lockfile remains current after moving the Pi SDK dependency to the workspace root and aligning package metadata. | pass |
| 2026-07-05 | `pnpm test` | broad supporting gate | Full package test suite after live SDK adapter and route/UI remediation: vault-core 53 tests, server 37 tests. | pass |
| 2026-07-05 | `pnpm typecheck` | broad supporting gate | All workspace TypeScript checks pass after plugin source, root dependency, and Node engine changes. | pass |
| 2026-07-05 | `pnpm build` | broad supporting gate | Server and web production checks/build pass after live SDK adapter changes; Vite still reports the existing large chunk warning. | pass |
| 2026-07-05 | `pnpm test:e2e` | deterministic E2E | Full read-only fixture browser suite passes with 27 tests, including Pi chat enablement, no-selected state, saved-file unsaved-draft copy, and narrow viewport behavior. | pass |
| 2026-07-05 | `git diff --check` | broad supporting gate | Working diff has no whitespace errors. | pass |
| 2026-07-05 | `pnpm --filter @dashboard/web typecheck` | broad supporting gate | Pi chat transcript ref/effect compiles in the web app. | pass |
| 2026-07-05 | `pnpm exec playwright test --grep "Pi chat"` | deterministic E2E | Pi chat focused browser suite passes with 5 tests, including latest-message auto-scroll after repeated fake-agent prompts. | pass |
| 2026-07-06 | `pnpm --filter @dashboard/web typecheck` | broad supporting gate | Pi chat Enter key handler compiles in the web app. | pass |
| 2026-07-06 | `pnpm exec playwright test --grep "Pi chat"` | deterministic E2E | Pi chat focused browser suite passes with 6 tests, including Enter-to-send and Shift+Enter newline behavior. | pass |
| 2026-07-06 | `pnpm --filter @dashboard/web typecheck` | broad supporting gate | Pi chat prompt resize styling change leaves the web app compiling. | pass |
| 2026-07-06 | `pnpm exec playwright test --grep "Pi chat"` | deterministic E2E | Pi chat focused browser suite passes with 6 tests, including `resize: none` on the prompt textarea. | pass |
| 2026-07-06 | `pnpm install --frozen-lockfile` | broad supporting gate | Dependency metadata remains installable after Pi SDK and Node engine changes. | pass |
| 2026-07-06 | `pnpm test` | broad supporting gate | Full package test suite passes during `/sdd-review`: vault-core 53 tests and server 37 tests. | pass |
| 2026-07-06 | `pnpm typecheck` | broad supporting gate | Workspace TypeScript checks pass during `/sdd-review`. | pass |
| 2026-07-06 | `pnpm build` | broad supporting gate | Production build/type checks pass during `/sdd-review`; Vite reports the existing large chunk warning. | pass |
| 2026-07-06 | `pnpm test:e2e` | deterministic E2E | Full read-only fixture browser suite passes during `/sdd-review` with 29 tests. | pass |
| 2026-07-06 | `git diff --check` | broad supporting gate | Working diff has no whitespace errors during `/sdd-review`. | pass |
| 2026-07-06 | `pnpm install --frozen-lockfile` | broad supporting gate | Dependency metadata remains installable during committed-branch review rerun. | pass |
| 2026-07-06 | `pnpm test` | broad supporting gate | Full package test suite passes during committed-branch review rerun: vault-core 53 tests and server 37 tests. | pass |
| 2026-07-06 | `pnpm typecheck` | broad supporting gate | Workspace TypeScript checks pass during committed-branch review rerun. | pass |
| 2026-07-06 | `pnpm build` | broad supporting gate | Production build/type checks pass during committed-branch review rerun; Vite reports the existing large chunk warning. | pass |
| 2026-07-06 | `pnpm test:e2e` | deterministic E2E | Full read-only fixture browser suite passes during committed-branch review rerun with 29 tests. | pass |
| 2026-07-06 | `git diff --check develop...HEAD`; `git diff --check` | broad supporting gate | Committed branch diff and working tree have no whitespace errors. | pass |

## Manual Feedback

Record the user's manual testing feedback after implementation starts.

| Date | Feedback | Classification | Action / Artifact Updates | Status |
|---|---|---|---|---|
| 2026-07-05 | Chat window should auto-scroll to the latest message. | requirement refinement | Added `DASH-E001/DASH-011/R3-S4`, implemented transcript auto-scroll, and verified with focused Playwright coverage. | handled |
| 2026-07-06 | Enter should send the message when focus is in the AI chat box. | requirement refinement | Added `DASH-E001/DASH-011/R3-S5`, implemented Enter-to-send with Shift+Enter newline preservation, and verified with focused Playwright coverage. | handled |
| 2026-07-06 | Remove the drag-to-resize option on the chat box. | defect | Set the Pi chat prompt textarea to `resize: none` and verified the computed style in the focused Pi chat browser suite. | handled |

## Planning Updates

Record `/sdd-propose --replan` updates when implementation or feedback discovers planning-level requirements.

| Date | Discovery | Classification | Planning Updates | Next Apply Starting Point |
|---|---|---|---|---|
| 2026-07-05 | Initial proposal | in-scope refinement | proposal.md / design.md / tasks.md / ADR draft | `/sdd-apply` from `DASH-E001/DASH-011` Epic update and server agent adapter |
| 2026-07-05 | Pi chat should be a Core Plugin | in-scope refinement | proposal.md / design.md / tasks.md / ADR drafts | `/sdd-apply` from static Core Plugin registry, `core.pi-chat` manifest, plugin config enablement, and server agent adapter |
| 2026-07-05 | Plugin code should not be split across app folders | in-scope refinement | proposal.md / design.md / tasks.md / Core Plugin ADR | `/sdd-apply` from `plugins/core/pi-chat/` source layout, static imports from `apps/web` and `apps/server`, and no framework migration |

## Manual UI Confirmation

- Status: pending Taylor
- App URL / route: `http://127.0.0.1:5173/`
- Required setup or test data: normal Dashboard dev server with fake-agent test mode or intentionally configured Pi provider for live playtest
- Steps for the user:
  - Open Dashboard with the right sidebar visible.
  - Confirm `core.pi-chat` can be enabled or disabled through the intended Settings path.
  - Select a note and confirm Properties still appears first.
  - Use the Pi chat section below Properties to submit a prompt.
  - Confirm streamed response readability, abort behavior, and unavailable-state copy.
- Expected result: the chat feels like a compact note-adjacent workbench panel and does not interfere with browsing, editing, saving, search, or Settings.
- Feedback that would change artifacts: chat placement should move, saved draft context should be used instead of current draft context, or write proposals should be included in this change.

## Blockers / Open Questions

- Which provider/model should the live-provider playtest use, if any?
- Should later chat sessions persist under `.dashboard/`, or remain process-local until the session-management workflow is clearer?

## Closeout

- Epic files updated: yes, `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Story labels/references and Requirement/Scenario IDs current: yes, `DASH-E001/DASH-011`
- Implemented By maps current: yes
- Scenario-mapped Verified By maps current: yes for focused automated tests and deterministic fake-agent E2E
- Superseded earlier Epic truth reconciled: yes, Deferred Scope now allows static read-only Core Plugins while deferring write-capable AI editing and raw tools
- ADR status: accepted for Core Plugin registry and Dashboard-mediated Pi access
- Changelog current: yes
- `sdd-review` verdict: ready
- Review record: `docs/changes/2026-07-05-pi-chat-sidebar/review.md`
- `review.md` findings resolved: yes
- Planning updates resolved: yes
- Manual UI confirmation status: pending Taylor
- PR / merge state: ready for local merge to `develop` when authorized
- Deferred scope accepted: writes, raw Pi tools, persistent sessions, provider setup UI, dynamic community plugins, public plugin SDK, Next.js migration, plugin permission model, and live-provider playtest deferred
- Change moved to `docs/changes/closed/`: no
