---
id: DASH-E004
status: active
created: 2026-07-14
modified: 2026-07-18
last_verified: 2026-07-18
stories:
  - DASH-011
---

# DASH-E004 LLM-Assisted Knowledge Work

## Product Context

- PRD: Private Dashboard Product Brief / PRD (resolved through workspace topology)
- Related docs: `DASH-E001` provides the shared source-preserving Markdown editing foundation.
- Related ADRs: `docs/adrs/2026-07-05-core-plugin-registry.md`; `docs/adrs/2026-07-05-dashboard-mediated-pi-agent-access.md`

Dashboard treats LLM assistance as a peer capability delivered through bundled Core Plugins. The editor remains fully usable when no provider is configured, and Dashboard mediates access to local knowledge rather than exposing raw filesystem or shell tools by default.

## Outcome

Users can optionally chat with a bundled local-agent surface beside their notes while Dashboard preserves explicit enablement, read-only context tools, root confinement, draft safety, and recoverable provider failure.

## Current Scope

This Epic currently owns static registration and config-backed enablement of the `core.pi-chat` Core Plugin, its right-sidebar chat surface, server-owned prompt streaming and abort lifecycle, Dashboard-mediated note and search context, and safe unavailable states. The accepted behavior is read-only with respect to Markdown.

## Deferred Scope

- Sign in with ChatGPT / Codex subscription, OAuth, protected credential ownership, account/session state, provider fallback, and provider-selection UX; these require a dedicated auth/security Change.
- Draft-aware context, editing proposals, synthesis, relationship suggestions, and any LLM write authority.
- Additional Core Plugins, dynamic plugin loading, third-party installation, plugin permission management, and a public plugin SDK.
- Autonomous writes, shell access, raw filesystem access, and coding-agent mode.

## Candidate Stories

Candidate Stories are planning signals only. They are not accepted Epic/Story truth until promoted into `## Stories`, and they do not receive `S#` labels until promotion.

| Candidate | Status | Story Shape | Acceptance Signals |
|---|---|---|---|
| `codex-subscription-onboarding` | deferred | As a Dashboard user, I want to use my Codex subscription, so that I can enable LLM assistance without separate API-key setup. | A dedicated auth/security Change accepts OAuth, credential, session, runtime-boundary, and failure-state Requirements. |
| `draft-aware-assistance` | proposed | As a knowledge worker, I want assistance grounded in my current draft, so that responses reflect unsaved work without mutating it. | Draft-consent, context disclosure, privacy, and stale-context behavior are accepted. |
| `llm-editing-proposals` | deferred | As a knowledge worker, I want reviewable editing proposals, so that AI assistance cannot silently overwrite my notes. | Write authority, diff/review UX, failure recovery, and audit expectations are accepted. |
| `additional-core-plugins` | deferred | As a knowledge worker, I want focused bundled LLM workflows, so that assistance fits note work rather than becoming a general coding agent. | A concrete user path, capability boundary, permissions, and provider behavior are accepted. |

## Story Index

| Story | Status | Capability | Last Verified | Notes |
|---|---|---|---|---|
| DASH-011 | implemented | Core Plugin Pi Chat Agent | 2026-07-18 | Optional read-only Pi chat with locked-down resources and root-bound lifecycle; UI acceptance is an accepted gap and live-provider testing remains optional. |

## Stories

### Story DASH-011: Core Plugin Pi Chat Agent

Status: implemented
Created: 2026-07-05
Modified: 2026-07-18
Last verified: 2026-07-18

As a Dashboard user, I want an optional built-in Pi chat plugin beside my note, so that I can ask a local agent about my Markdown workspace without leaving the editor or bypassing Dashboard's safety boundaries.

#### Requirements And Scenarios

##### Requirement R1: Core Plugin Registration And Enablement

The system SHALL register Pi chat as a statically shipped Core Plugin with explicit metadata, contribution points, and persisted enable/disable state.

###### Scenario R1-S1: Pi Chat Registers As Core Plugin

- WHEN Dashboard initializes its plugin registry
- THEN `core.pi-chat` is registered as a Core Plugin
- AND its manifest declares its name, version, default enablement, contribution points, and capabilities.

###### Scenario R1-S2: Plugin Enablement Comes From Dashboard Config

- WHEN Dashboard loads `.dashboard/config.json`
- THEN the Pi chat plugin enablement is resolved from plaintext Dashboard app config
- AND missing plugin config falls back to the manifest default.

###### Scenario R1-S3: Disabled Plugin Does Not Contribute UI Or Server Agent Routes

- WHEN `core.pi-chat` is disabled
- THEN the right sidebar does not show the Pi chat panel
- AND Pi-specific prompt, abort, streaming, and tool routes are unavailable or return a clear disabled response
- AND the disabled Settings control remains visibly unavailable without relying on color alone.

###### Scenario R1-S4: Disabling Pi Stops An Active Response

- WHEN the user disables `core.pi-chat` while an agent response is active
- THEN Dashboard serializes prompt admission with plugin configuration and persists the disabled admission state before aborting the active server run
- AND the browser invalidates the active stream generation and clears its Pi transcript
- AND a prompt queued behind disablement never starts, while disablement queued behind an admitted prompt aborts its reserved run
- AND the successful disable response cannot leave a provider run active or admit a later prompt while disabled.

##### Requirement R2: Context Chat Surface

The system SHALL provide a chat section under the selected note's Properties panel when the desktop right sidebar is expanded or the mobile `Context` drawer tab is active.

###### Scenario R2-S1: Chat Appears Below Properties

- WHEN Dashboard is wide enough to show the right sidebar
- THEN the sidebar shows note Properties first
- AND shows a visually subordinate Pi chat section below Properties without replacing the editor.

###### Scenario R2-S2: No Selected Note Still Allows General Chat State

- WHEN no note is selected
- THEN the chat section remains visible as a local agent surface
- AND it clearly indicates that selected-note context is unavailable.

###### Scenario R2-S3: Mobile Context Does Not Break Editing

- WHEN the viewport is at or below 760px
- THEN Pi chat is available in the modal drawer's `Context` tab while the editor remains the persistent primary surface
- AND closing or switching the drawer does not abort streaming, clear transcript or prompt lifecycle state, or cause horizontal page overflow.

##### Requirement R3: Prompt And Streaming Lifecycle

The system SHALL let the user submit prompts to a server-owned Pi agent session and see response progress.

###### Scenario R3-S1: Submit Prompt Streams Response

- WHEN the user enters a prompt and submits it
- THEN Dashboard sends the prompt to the local API
- AND appends streamed assistant response text to the chat transcript.

###### Scenario R3-S2: Abort Running Response

- WHEN an agent response is running
- AND the user activates Abort
- THEN Dashboard asks the local API to stop the current agent run
- AND the Abort action, disabled prompt controls, and recovery copy make the lifecycle visually explicit
- AND the UI returns to a state that accepts a later prompt.

###### Scenario R3-S3: Prompt Queueing Is Explicit

- WHEN the user submits a prompt while a response is already running
- THEN Dashboard either blocks the second prompt with visible state or explicitly queues it through a defined server contract
- AND the UI does not silently drop the prompt.

###### Scenario R3-S4: Latest Message Stays Visible

- WHEN new user or assistant messages are appended to the chat transcript
- THEN the transcript scrolls to the latest message
- AND streamed response text remains visible as it arrives.

###### Scenario R3-S5: Enter Sends Prompt

- WHEN focus is in the Pi chat prompt box
- AND the user presses Enter without a modifier
- THEN Dashboard submits the prompt
- AND Shift+Enter still inserts a newline for multi-line prompts.

##### Requirement R4: Dashboard-Mediated Vault Context

The system SHALL provide Pi with read-only context through Dashboard-owned tools instead of raw vault filesystem tools by default.

###### Scenario R4-S1: Agent Can Read Selected Note Through Dashboard

- WHEN the user asks about the selected note
- THEN the agent can access selected-note path, title, and Markdown content through a Dashboard server tool
- AND the note read follows the existing active-root path confinement and `.dashboard/` exclusion rules.

###### Scenario R4-S2: Agent Can Search Through Dashboard Index

- WHEN the user asks a question that requires finding related notes
- THEN the agent can search title, path, and body text through Dashboard's local index-backed search tool
- AND Dashboard reconciles the captured root's derived index immediately before constructing provider-bound search context
- AND results identify notes by relative path without granting raw filesystem traversal.

###### Scenario R4-S3: Agent Cannot Use Raw Vault Tools By Default

- WHEN the Pi session is created for Dashboard chat
- THEN Pi built-in shell, write, edit, and raw vault read tools are disabled by default
- AND project extensions, skills, prompt templates, themes, and context files are not discovered or loaded
- AND enabled context is limited to Dashboard-owned read-only prompt construction.

##### Requirement R5: Safety, Locality, And Failure Recovery

The system SHALL preserve Dashboard's local-first safety model while the chat feature is enabled.

###### Scenario R5-S1: Read-Only Mode Still Allows Read-Only Chat

- WHEN Dashboard is running in read-only mode
- THEN the chat can still answer using permitted read-only context
- AND it cannot perform Markdown writes.

###### Scenario R5-S2: Agent Unavailable Is Recoverable

- WHEN Pi is not installed, no provider credentials are available, or the agent session fails to initialize
- THEN the chat section shows a concise unavailable state
- AND a context or session setup failure before streaming returns a non-success response rather than a successful stopped transcript
- AND the prompt and send controls are visibly disabled
- AND note browsing, reading, editing, search, and saving continue to work.

###### Scenario R5-S3: Root Switch Rebinds Agent Context

- WHEN the active Markdown root changes
- THEN a stale browser prompt carrying the previous opened root is rejected before agent or provider work begins
- AND an active old-root response is aborted and its transcript is cleared before the browser adopts the new root
- AND a later prompt opened against the new root binds selected-note reads, index search, and the agent session to that one captured root
- AND stale selected-note or search context from either root is not sent as current context for the other.

###### Scenario R5-S4: Chat Does Not Mutate Unsaved Drafts

- WHEN a selected note has unsaved edits
- AND the user chats with the agent
- THEN Dashboard does not save, discard, or overwrite the draft
- AND any selected-note context behavior is explicit about whether it uses saved file content or current draft content.

###### Scenario R5-S5: External Calls Are Agent-Only

- WHEN the user sends a chat prompt
- THEN external model calls, if configured, are limited to the Pi agent provider path
- AND Dashboard does not send note content to any other external service.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `plugins/core/pi-chat/manifest.ts` | Primary | Recheck when `core.pi-chat` metadata, capabilities, contribution points, or default enablement changes. |
| `plugins/core/pi-chat/server/agent.ts` | Primary | Recheck when the agent adapter, empty resource loader, no-tools policy, synchronous active-run reservation, setup-time abort retention, fake-agent behavior, Dashboard-mediated context, tool policy, or unavailable state changes. |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` | Supporting | Recheck when Pi SDK dependency ownership or dependency build-script policy changes. |
| `packages/vault-core/src/index.ts` | Primary | Recheck when `.dashboard/config.json` loading, plugin enablement resolution, or config persistence changes. |
| `apps/server/src/http.ts` | Primary | Recheck when plugin status routes, disable admission/abort ordering, agent status/prompt/abort routes, pre-stream failure responses, root-bound forced index reconciliation, route disabled behavior, or agent tool wiring changes. |
| `apps/web/src/App.tsx` | Primary | Recheck when root-bound Settings plugin enablement, desktop/mobile Context Pi chat UI, prompt streaming, abort/generation behavior, root-switch transcript clearing, selected-note context display, drawer visibility independence, or unavailable state changes. |
| `apps/web/src/components/Button/Button.tsx` | Supporting | Provides semantic enable and Abort actions while Pi lifecycle authority remains in the application. |
| `apps/web/src/components/IconButton/IconButton.tsx` | Supporting | Provides the labeled Send action while Pi lifecycle authority remains in the application. |
| `apps/web/src/components/Textarea/Textarea.tsx` | Supporting | Provides the described compact prompt field while provider authority remains in the application. |
| `apps/web/src/styles.css` | Supporting | Recheck when desktop/mobile Context chat layout, settings plugin controls, transcript sizing, or responsive drawer behavior changes. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Provide deterministic disabled, ready, unavailable, streaming, Abort, disable-during-stream, failed-prompt, and recovery presentation states through public API fixtures. |
| `apps/web/src/components/Controls.stories.tsx` | Verification support | Verifies the reusable field and action semantics consumed by Pi without moving Pi state into the controls. |
| `tests/e2e/dashboard-fixture.spec.ts` | Verification support | Covers enabling Pi chat from Settings, fake-agent prompt/response, transcript auto-scroll, no-selected-note state, saved-file context disclosure, old-root stream clearing, and narrow viewport layout. |
| `apps/server/src/http.test.ts` | Verification support | Covers plugin registry, root-bound config enablement, disabled routes, unavailable state, live SDK status selection, fake-agent streaming, explicit/early client-disconnect abort, queue blocking, root rebinding, and Dashboard-mediated tools. |
| `apps/server/src/pi-chat-agent.test.ts` | Verification support | Covers the empty resource loader/no-tools session contract, provider suppression on context failure, synchronous live/fake-run reservation, deterministic concurrent rejection, and abort retention until the owning run settles. |
| `packages/vault-core/src/index.test.ts` | Verification support | Covers plugin enablement defaults and `.dashboard/config.json` persistence. |
| `playwright.config.ts` | Supporting | Enables deterministic fake-agent mode for fixture-backed browser checks. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1-S1 | `apps/server/src/http.test.ts` - `DASH-011 R1-S1 returns the statically registered Pi chat Core Plugin` | `core.pi-chat` is registered with Core Plugin metadata, default enablement, capabilities, and declared contribution points. | Passing |
| R1-S2 | `packages/vault-core/src/index.test.ts` - `DASH-011 R1-S2 resolves missing plugin config from manifest defaults` | Missing plugin config falls back to manifest defaults. | Passing |
| R1-S2 | `packages/vault-core/src/index.test.ts` - `DASH-011 R1-S2 persists plugin enablement in Dashboard config` | Plugin enablement is persisted under `.dashboard/config.json`. | Passing |
| R1-S2 | `apps/server/src/http.test.ts` - `DASH-011 R1-S2 updates Pi chat enablement in Dashboard config when writable` | The local API toggles `core.pi-chat` in write mode and later plugin reads reflect persisted config. | Passing |
| R1-S2 | `apps/server/src/http.test.ts` - `DASH-011 R1-S2 rejects Pi chat enablement updates in read-only mode`; `DASH-011 R1-S2 reads plugin defaults without creating config in read-only mode` | Read-only mode rejects plugin config writes with 403, while read-only plugin reads return manifest defaults without creating `.dashboard/config.json`. | Passing |
| R1-S3 | `apps/server/src/http.test.ts` - `DASH-011 R1-S3 returns a clear disabled response for Pi agent routes` | Disabled Pi chat returns a clear disabled response for agent routes. | Passing |
| R1-S3 | `apps/server/src/http.test.ts` - `DASH-011 R1-S3 does not expose an undeclared agent events route` | The manifest and API contract do not expose a stale `/api/agent/events` route. | Passing |
| R2-S1, R3-S1, R5-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `shows enabled Pi chat and streams a fake response below properties` | Properties remains first, Pi Chat appears below it, fake-agent response text streams into the transcript, and the browser sends the selected note plus its opened-root authority. | Passing |
| R2-S2 | `tests/e2e/dashboard-fixture.spec.ts` - `shows Pi chat no-selected state when there is no selected note` | Pi chat remains visible and clearly indicates when selected-note context is unavailable. | Passing |
| R2-S3 | `tests/e2e/dashboard-fixture.spec.ts` - `does not overflow the editor when Pi chat is enabled on narrow viewports`; `keeps a Pi response running while the mobile drawer is closed` | The editor remains overflow-free while Pi is available from the mobile Context tab, and closing/reopening the drawer does not cancel or reset an active response. | Passing via `pnpm test:e2e` |
| R3-S1 | `apps/server/src/http.test.ts` - `DASH-011 R3-S1 streams a fake Pi response with selected-note context` | The prompt route streams a fake agent response with selected-note context through the server-owned agent seam. | Passing |
| R1-S4, R3-S2 | `apps/server/src/http.test.ts` - `DASH-011 R3-S2 abort route stops the active agent run`, `DASH-011 R3-S2 aborts the active agent when the streaming client disconnects`, `DASH-011 R1-S4 persists disabled state before aborting an active Pi run`, `DASH-011 R1-S4 rejects a prompt queued behind plugin disablement`, `DASH-011 R1-S4 lets disablement abort a prompt reserved first`; `apps/server/src/pi-chat-agent.test.ts` - `retains an abort requested during setup until the owning run clears state`, `keeps the aborted run reserved until it settles and permits a later run`; `apps/web/src/App.stories.tsx` - `PiDisableWhileStreaming` | Explicit abort, response-stream disconnect, and plugin disablement stop or prevent the owning run; serialized admission proves either disablement closes admission before a prompt starts or aborts the already reserved run, invalidates browser output, and retains reservation until settlement. | Passing via server tests and `pnpm test:storybook` |
| R3-S3 | `apps/server/src/http.test.ts` - `DASH-011 R3-S3 rejects a prompt while the agent is already running`; `apps/server/src/pi-chat-agent.test.ts` - `reserves the active run before async setup and rejects a concurrent run` | Concurrent prompt submission is rejected from the start of asynchronous setup instead of silently overlapping or being dropped. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R3-S4 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps Pi chat scrolled to the latest message` | A long fake-agent chat transcript overflows its scroll container and remains pinned to the newest message after repeated prompts. | Passing |
| R3-S5 | `tests/e2e/dashboard-fixture.spec.ts` - `sends Pi chat prompts with Enter and keeps Shift Enter for new lines` | Enter submits the prompt from the chat box, while Shift+Enter keeps a newline in the prompt before submission. | Passing |
| R4-S1, R4-S2, R4-S3 | `apps/server/src/http.test.ts` - `DASH-011 R4 uses Dashboard-mediated read and search tools` | Agent tools read selected notes through Dashboard note logic, use the injected Dashboard index search boundary, and reject `.dashboard/` as note content. | Passing |
| R5-S1, R5-S2, R5-S5 | `apps/server/src/http.test.ts` - `DASH-011 R5-S2 returns recoverable unavailable state when Pi is not configured` | Read-only mode still returns read-only tool policy, raw filesystem/shell/write tools remain disabled, and missing Pi/provider setup returns recoverable unavailable state. | Passing |
| R5-S3 | `apps/server/src/http.test.ts` - `DASH-011 R5-S3 requires opened-root authority before starting a Pi prompt`; `DASH-011 R5-S3 rejects stale-root prompts and binds later context to the active root`; `DASH-011 R5-S3 rejects an old-root prompt whose body completes after a root switch` | Missing authority, stale two-root same-path prompts, and prompts delayed across a concurrent root switch fail before the agent runs or note bodies are returned; an accepted later prompt binds selected-note context to the captured active root. | Passing |
| R5-S3 | `apps/server/src/http.test.ts` - `DASH-011 R5-S3 rejects a stale plugin toggle after the active root changes`, `DASH-011 R5-S3 aborts an active agent before adopting a different vault root`, `DASH-011 R5-S3 aborts a prompt reserved before a root switch`; `tests/e2e/dashboard-fixture.spec.ts` - `aborts and clears old-root Pi output before adopting a new directory`, `clears an in-flight Pi response after an external root change is refreshed` | Stale plugin writes cannot redirect into a new root; serialized prompt admission reserves the run before a later root switch can abort it; and user-driven or externally detected root changes invalidate the browser generation and clear old-root output. | Passing via server tests and `pnpm test:e2e` |
| R5-S4 | `tests/e2e/dashboard-fixture.spec.ts` - `shows saved-file context for unsaved drafts in Pi chat` | Pi chat discloses that saved file context is used and unsaved draft edits are not sent. | Passing |
| R5-S5 | `apps/server/src/http.test.ts` - `DASH-011 R5-S5 exposes an opt-in Pi SDK agent status without prompting a provider` | Live Pi SDK mode is opt-in and reports the no-raw-tool policy without making a model call. | Passing |
| R4-S3, R5-S5 | `apps/server/src/pi-chat-agent.test.ts` - `reserves the active run before async setup and rejects a concurrent run` | The live SDK session receives an in-memory settings manager, empty resource loader, and all-tools-disabled policy, so vault/ancestor project resources are not discovered or executed. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R4-S2, R5-S2, R5-S3, R5-S5 | `apps/server/src/http.test.ts` - `DASH-011 R4-S2 reconciles the active index before Pi search context`, `DASH-011 R5-S2 returns a non-success response when Pi context setup fails`; `apps/server/src/pi-chat-agent.test.ts` - `does not create a provider session when Dashboard search context fails` | Every Pi prompt reconciles root-bound search context before use; an index failure stops the live adapter before provider-session creation and returns a non-success JSON response instead of a successful stopped transcript. | Passing via `pnpm --filter @dashboard/server test -- --runInBand` |
| R1-S3, R2-S1, R2-S2, R2-S3, R3-S1, R3-S2, R5-S2 | `apps/web/src/App.stories.tsx` - `NoSelection`, `PiReady`, `PiUnavailable`, `PiStreaming`, `PiFailure`, `MobileContextDrawer`, `MobileContextNoSelection`, `MobilePiUnavailable`, and `MobilePiStreaming`; `apps/web/src/components/Controls.stories.tsx` - `FieldContract` | Production UI keeps the editor primary while showing selected/no-selected context, labeled prompt state, concise provider unavailability, visible streaming/Abort lifecycle, and a non-color-only alert after failure that retains the draft and returns controls to a retryable state. | Passing via `pnpm test:storybook` |
| R1-R5 | `pnpm --filter @dashboard/server typecheck`; `pnpm --filter @dashboard/web typecheck` | Server and web implementation types compile across plugin imports, route contracts, and UI state. | Passing |

#### Verification Gaps

- Reconciled placement, transcript readability, prompt ergonomics, streaming/Abort distinction, and unavailable-state confirmation is an accepted gap under Taylor's 2026-07-18 close-and-merge authorization; no manual inspection is claimed.
- Live-provider testing depends on an intentionally configured Pi provider/model and is not required for deterministic CI-style coverage.

#### Story Notes

- `DASH-012` covers desktop right-sidebar collapse/expansion and the mobile drawer. Pi chat remains enabled and its active run continues while its desktop sidebar, mobile drawer, or `Context` tab is hidden.

## Cross-Story Concerns

- **Optionality:** Dashboard's editing and discovery paths must remain usable when the plugin is disabled or no provider is configured.
- **Safety:** Dashboard-owned tools mediate note reads and search; raw shell, write, edit, and filesystem tools remain disabled by default.
- **Context clarity:** selected-note and unsaved-draft context must be disclosed accurately, especially across root switches.
- **Auth and secrets:** subscription authentication, credentials, sessions, and provider state are outside this Change and require explicit security design.
- **Capability boundary:** editor behavior belongs to `DASH-E001`; metadata belongs to `DASH-E002`; local discovery belongs to `DASH-E003`.

## Open Decisions

- How should Codex-subscription authentication divide OAuth, credential, session, and provider state across client and server boundaries?
- What is the first accepted LLM-assisted knowledge workflow beyond read-only chat?
- When, if ever, may an LLM receive unsaved drafts or propose writes, and what review authority is required?

## Completion Criteria

This Epic is healthy when:

- LLM assistance remains optional, recoverable, and constrained by Dashboard-owned context boundaries.
- Provider onboarding and write-capable workflows remain candidate or deferred until dedicated Stories define their auth, privacy, and safety behavior.
- Taylor UI acceptance and live-provider evidence gaps remain explicit until resolved.
- Embedded Stories cover the accepted current scope.
- Requirements and Scenarios describe implemented behavior or intentional gaps.
- `Implemented By` points to the important starting files.
- `Verified By` maps concrete evidence to Requirements and Scenarios.
- `Verification Gaps` remain real, current, and explicit.
- Related changes, docs, indexes, reviews, and release communication do not contradict this Epic.

## Notes

### Migration Notes

- On 2026-07-14, `DASH-E001/DASH-011` moved to `DASH-E004/DASH-011` without changing runtime behavior, the legacy Story ID, Story text, status, dates, Requirements, Scenarios, implementation evidence, verification evidence, gaps, or Story Notes.
- Historical closed Change records, ADRs, tests, and commits may continue to use `DASH-E001/DASH-011`; `DASH-E004/DASH-011` is the current full Story reference.
