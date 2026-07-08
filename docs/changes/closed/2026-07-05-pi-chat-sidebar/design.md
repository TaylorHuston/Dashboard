# Design: Pi Chat Sidebar

## Context

Dashboard is a local-first Markdown workbench with a Vite React UI, a local Node API, shared vault logic, and Dashboard-owned state under `.dashboard/`. The right sidebar currently shows selected-note properties. The local API already owns privileged filesystem operations and enforces active-root confinement, read-only mode, and `.dashboard/` note-content exclusion.

The private PRD treats AI assistance as future optional functionality rather than a core editor promise. It also describes Core Plugins as built-in optional workflows that can ship with Dashboard without becoming mandatory core editor behavior. This proposal keeps the agent optional and visible, introduces the minimal Core Plugin registry needed to mount it, and uses the existing server boundary as the authority for Markdown access.

## Goals / Non-Goals

**Goals:**

- Add a chat panel under Properties in the right sidebar.
- Implement Pi chat as a built-in Core Plugin named `core.pi-chat`.
- Add a minimal static Core Plugin registry and internal manifest format.
- Store Core Plugin enable/disable state in `.dashboard/config.json`.
- Let the user prompt a Pi-backed local agent from Dashboard.
- Stream agent responses into the UI.
- Give the agent read-only Dashboard-mediated context tools for selected note, indexed search, and note reads.
- Preserve read-only mode, path confinement, `.dashboard/` exclusion, and local-only behavior.
- Surface unavailable/misconfigured agent state without breaking note editing.

**Non-Goals:**

- Agent-authored writes, patch application, note creation, rename, delete, or shell commands.
- Raw Pi access to vault filesystem tools by default.
- General coding-agent mode over the Dashboard repository or vault.
- Full provider/auth configuration UI.
- Persistent agent session browser, tree navigation, sharing, or export.
- Dynamic plugin loading, npm-installed plugins, root-level plugin packages, or a public plugin SDK.
- Next.js migration or framework consolidation.
- Plugin permission model for third-party agents.

## Planning Interview / Story Refinement

- Scope boundary reviewed: right-sidebar chat under Properties; read-only Markdown assistance; Dashboard-mediated Pi tools only; minimal static Core Plugin registry.
- User decisions: the chat belongs in the right side of Dashboard under properties; Pi should read Markdown through Dashboard rather than directly; Pi chat should be a Core Plugin; Dashboard should define a thin internal plugin format now; plugin-owned source should stay together under `plugins/core/pi-chat/`; Next.js migration is not needed for this change.
- Assumptions: the server can depend on `@earendil-works/pi-coding-agent` in a later live-provider binding; tests can inject a fake agent session; provider credentials remain outside `.dashboard/`; `apps/web` and `apps/server` can statically import plugin entrypoints from `plugins/core/pi-chat/`.
- Deferred scope: writes, raw filesystem/shell tools, persistent session management, provider setup UI, dynamic/community plugin loading, public plugin SDK, framework migration, and broader plugin permissions.
- Story boundaries challenged: this is one capability Story, not separate UI/API/tool Stories, because the user path is "enable the Pi Core Plugin and chat with the local agent from the note context."
- Requirements refined: cover plugin registration/enablement, placement, prompt/stream lifecycle, Dashboard-mediated context tools, safety/failure states, and verification.
- Scenario gaps considered: empty/unavailable agent, provider/auth failure, read-only mode, unsaved drafts, root switch, path escape attempts, and external-service leakage.
- Open questions that block implementation: none. Provider/model choice for live playtesting can be recorded as an implementation assumption.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: added scope

#### Story Changes

- Added: `DASH-011: Core Plugin Pi Chat Agent`
- Modified: `Deferred Scope` should narrow "AI-assisted editing" so this read-only optional chat surface is no longer excluded, while write-capable AI editing remains deferred.
- Removed: none.

#### Supersedes / Reconciles

- Earlier Story, Requirement, Scenario, or boundary wording this change supersedes: `DASH-E001` currently lists AI-assisted editing in Deferred Scope. The Epic should be reconciled to allow `DASH-011` while keeping write-capable AI editing deferred.
- `Verified By` or `Verification Gaps` entries that must be rewritten or reclassified: none in existing Stories.
- Closed or active change artifacts likely to need lifecycle/status cleanup: none.
- Manual confirmation status updates expected: Taylor manual UI confirmation should be pending after implementation.

### Story DASH-011: Core Plugin Pi Chat Agent

Status: implemented
Created: 2026-07-05
Modified: 2026-07-06
Last verified: 2026-07-06

As a Dashboard user, I want an optional built-in Pi chat plugin beside my note, so that I can ask a local agent about my Markdown workspace without leaving the editor or bypassing Dashboard's safety boundaries.

#### Requirement R1: Core Plugin Registration And Enablement

The system SHALL register Pi chat as a statically shipped Core Plugin with explicit metadata, contribution points, and persisted enable/disable state.

##### Scenario R1-S1: Pi Chat Registers As Core Plugin

- WHEN Dashboard initializes its plugin registry
- THEN `core.pi-chat` is registered as a Core Plugin
- AND its manifest declares its name, version, default enablement, contribution points, and capabilities.

##### Scenario R1-S2: Plugin Enablement Comes From Dashboard Config

- WHEN Dashboard loads `.dashboard/config.json`
- THEN the Pi chat plugin enablement is resolved from plaintext Dashboard app config
- AND missing plugin config falls back to the manifest default.

##### Scenario R1-S3: Disabled Plugin Does Not Contribute UI Or Server Agent Routes

- WHEN `core.pi-chat` is disabled
- THEN the right sidebar does not show the Pi chat panel
- AND Pi-specific prompt, abort, streaming, and tool routes are unavailable or return a clear disabled response.

#### Requirement R2: Right Sidebar Chat Surface

The system SHALL provide a chat section under the selected note's Properties panel in the right sidebar.

##### Scenario R2-S1: Chat Appears Below Properties

- WHEN Dashboard is wide enough to show the right sidebar
- THEN the sidebar shows note Properties first
- AND shows a Pi chat section below Properties without replacing the editor.

##### Scenario R2-S2: No Selected Note Still Allows General Chat State

- WHEN no note is selected
- THEN the chat section remains visible as a local agent surface
- AND it clearly indicates that selected-note context is unavailable.

##### Scenario R2-S3: Narrow Layout Does Not Break Editing

- WHEN the viewport hides or collapses the right sidebar under existing responsive rules
- THEN the editor remains usable
- AND the chat surface does not cause horizontal page overflow.

#### Requirement R3: Prompt And Streaming Lifecycle

The system SHALL let the user submit prompts to a server-owned Pi agent session and see response progress.

##### Scenario R3-S1: Submit Prompt Streams Response

- WHEN the user enters a prompt and submits it
- THEN Dashboard sends the prompt to the local API
- AND appends streamed assistant response text to the chat transcript.

##### Scenario R3-S2: Abort Running Response

- WHEN an agent response is running
- AND the user activates Abort
- THEN Dashboard asks the local API to stop the current agent run
- AND the UI returns to a state that accepts a later prompt.

##### Scenario R3-S3: Prompt Queueing Is Explicit

- WHEN the user submits a prompt while a response is already running
- THEN Dashboard either blocks the second prompt with visible state or explicitly queues it through a defined server contract
- AND the UI does not silently drop the prompt.

##### Scenario R3-S4: Latest Message Stays Visible

- WHEN new user or assistant messages are appended to the chat transcript
- THEN the transcript scrolls to the latest message
- AND streamed response text remains visible as it arrives.

##### Scenario R3-S5: Enter Sends Prompt

- WHEN focus is in the Pi chat prompt box
- AND the user presses Enter without a modifier
- THEN Dashboard submits the prompt
- AND Shift+Enter still inserts a newline for multi-line prompts.

#### Requirement R4: Dashboard-Mediated Vault Context

The system SHALL provide Pi with read-only context through Dashboard-owned tools instead of raw vault filesystem tools by default.

##### Scenario R4-S1: Agent Can Read Selected Note Through Dashboard

- WHEN the user asks about the selected note
- THEN the agent can access selected-note path, title, and Markdown content through a Dashboard server tool
- AND the note read follows the existing active-root path confinement and `.dashboard/` exclusion rules.

##### Scenario R4-S2: Agent Can Search Through Dashboard Index

- WHEN the user asks a question that requires finding related notes
- THEN the agent can search title, path, and body text through Dashboard's local index-backed search tool
- AND results identify notes by relative path without granting raw filesystem traversal.

##### Scenario R4-S3: Agent Cannot Use Raw Vault Tools By Default

- WHEN the Pi session is created for Dashboard chat
- THEN Pi built-in shell, write, edit, and raw vault read tools are disabled by default
- AND enabled tools are limited to Dashboard-owned read-only context tools.

#### Requirement R5: Safety, Locality, And Failure Recovery

The system SHALL preserve Dashboard's local-first safety model while the chat feature is enabled.

##### Scenario R5-S1: Read-Only Mode Still Allows Read-Only Chat

- WHEN Dashboard is running in read-only mode
- THEN the chat can still answer using permitted read-only context
- AND it cannot perform Markdown writes.

##### Scenario R5-S2: Agent Unavailable Is Recoverable

- WHEN Pi is not installed, no provider credentials are available, or the agent session fails to initialize
- THEN the chat section shows a concise unavailable state
- AND note browsing, reading, editing, search, and saving continue to work.

##### Scenario R5-S3: Root Switch Rebinds Agent Context

- WHEN the active Markdown root changes
- THEN later agent context tools use the new active root
- AND stale selected-note context from the previous root is not sent as current context.

##### Scenario R5-S4: Chat Does Not Mutate Unsaved Drafts

- WHEN a selected note has unsaved edits
- AND the user chats with the agent
- THEN Dashboard does not save, discard, or overwrite the draft
- AND any selected-note context behavior is explicit about whether it uses saved file content or current draft content.

##### Scenario R5-S5: External Calls Are Agent-Only

- WHEN the user sends a chat prompt
- THEN external model calls, if configured, are limited to the Pi agent provider path
- AND Dashboard does not send note content to any other external service.

#### Implemented By

Implemented in the active change. Current code ownership is recorded in `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` under `DASH-E001/DASH-011`.

#### Verified By

Implemented evidence is recorded as a scenario-mapped evidence index in `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` and as chronological command evidence in `tasks.md`.

##### Verification Gaps

- Taylor manual UI acceptance is pending for placement, transcript readability, prompt ergonomics, and failure-state clarity.
- Live-provider testing depends on an intentionally configured Pi provider/model and should not be required for deterministic CI-style coverage.
- Additional deterministic browser coverage can still be added for abort interaction, no-selected-note state, narrow viewport overflow, root-switch rebinding, unsaved-draft preservation, and external-call boundaries.

## Technical Options

### Option 1: Browser Calls Pi Directly

- Summary: Bundle Pi or a browser-facing agent client into `apps/web`.
- User impact: Potentially simpler UI-to-agent mental model.
- Implementation complexity: High, because Pi is Node/server-oriented and agent credentials/tools do not belong in the browser.
- Reversibility: Poor once browser contracts assume direct provider/session access.
- Client surfaces: Browser becomes an agent runtime client with too much authority.
- API / contract shape: Weak local API boundary.
- Frontend/backend boundary: Violates current privileged-filesystem-in-server convention.
- Data / schema impact: Unclear session and auth storage behavior.
- Auth / security impact: High risk of leaking credentials or bypassing server safety.
- Testability: Harder to fake reliably without browser-side agent mocks.
- Operational risk: High.
- Fit with project conventions: Poor.

### Option 2: Hardwire Pi Chat Into Existing App Code

- Summary: Add Pi routes and right-sidebar UI directly to the current server and React app without a plugin registry.
- User impact: Similar first-screen result.
- Implementation complexity: Low initially.
- Reversibility: Worse, because plugin boundaries have to be extracted later.
- Client surfaces: Browser uses Dashboard API only.
- API / contract shape: Agent endpoints exist, but not as plugin contributions.
- Frontend/backend boundary: Server authority remains intact.
- Data / schema impact: Enable/disable behavior is ad hoc or absent.
- Auth / security impact: Agent boundary can still be enforced, but optionality is weaker.
- Testability: Good for Pi, weaker for future plugin seams.
- Operational risk: Moderate.
- Fit with project conventions: Partial; conflicts with PRD's Core Plugin direction.

### Option 3: Static Core Plugin Registry With Single Plugin-Owned Folder

- Summary: Add `plugins/core/pi-chat/` with `manifest.ts`, `web/`, `server/`, and `shared/` entrypoints; statically import those entrypoints from `apps/web` and `apps/server`; create a server-owned agent adapter seam; and expose only Dashboard-owned read-only tools to Pi. The first implementation uses fake and unavailable adapters, while the live `@earendil-works/pi-coding-agent` binding remains a provider-configured follow-up.
- User impact: Chat appears inside Dashboard while preserving local editor behavior.
- Implementation complexity: Moderate.
- Reversibility: Good; the plugin stays product-owned in one folder and the agent service remains isolated behind server endpoints.
- Client surfaces: Browser uses Dashboard API only.
- API / contract shape: Prompt, abort, streamed prompt response, and status endpoints.
- Frontend/backend boundary: Fits current server authority model.
- Data / schema impact: No required durable state in the first version.
- Auth / security impact: Strongest default because raw Pi tools are disabled.
- Testability: Good with injectable fake agent sessions.
- Operational risk: Moderate, mostly dependency/provider/runtime risk.
- Fit with project conventions: Strong.

### Option 4: Spawn Pi RPC Subprocess Behind A Core Plugin

- Summary: Start `pi --mode rpc` as a child process and communicate over JSONL.
- User impact: Similar to Option 3.
- Implementation complexity: Moderate to high because process lifecycle, JSONL framing, and stderr/stdout handling become app concerns.
- Reversibility: Good if wrapped behind an agent service.
- Client surfaces: Browser still uses Dashboard API.
- API / contract shape: Dashboard API plus internal RPC client.
- Frontend/backend boundary: Fits server authority model.
- Data / schema impact: No required durable state in the first version.
- Auth / security impact: Better process isolation than SDK, but raw tool configuration still must be controlled.
- Testability: Good with a fake subprocess, weaker for typed SDK behavior.
- Operational risk: Higher process-management risk.
- Fit with project conventions: Acceptable, but less direct for a TypeScript Node server.

## Selected Approach

Use Option 3: a static Core Plugin registry with a single plugin-owned folder, a server-owned Pi agent adapter, and Dashboard-owned tools. Add `plugins/core/pi-chat/` as the source home for `core.pi-chat`, with:

```text
plugins/core/pi-chat/
  manifest.ts
  web/
  server/
  shared/
```

`apps/web` should statically import the plugin's web contribution, and `apps/server` should statically import the plugin's server contribution. The manifest should declare the plugin's right-sidebar panel, settings/status section, server routes, server tools, and capability declarations. The current implementation uses direct app imports plus minimal plugin entrypoints; a fuller contribution registry remains future work when a second plugin proves the seam.

The server plugin code should own the agent session boundary with raw built-in vault filesystem and shell/write/edit tools disabled by default. Register custom read-only tools that call existing Dashboard logic for selected-note context, note reads, and indexed search. The browser should call local API endpoints for agent status, prompt submission, abort, and streaming. The UI contribution should render a compact chat section below Properties in the right sidebar and keep existing editor state authoritative. The implementation uses an injectable fake adapter for deterministic tests, an unavailable adapter for default local runs without provider setup, and an opt-in live Pi SDK adapter through `DASHBOARD_PI_AGENT=true`.

Core Plugin enablement should persist in `.dashboard/config.json`, for example:

```json
{
  "version": 1,
  "plugins": {
    "core.pi-chat": {
      "enabled": false
    }
  }
}
```

The manifest should remain internal and minimal:

```ts
interface DashboardPluginManifest {
  id: string;
  name: string;
  kind: "core";
  version: string;
  defaultEnabled: boolean;
  capabilities: string[];
  contributes: {
    rightSidebarPanels?: string[];
    serverRoutes?: string[];
    serverTools?: string[];
    settingsSections?: string[];
  };
}
```

## Client And API Boundary

- Current clients: `apps/web` browser UI.
- Plausible future clients: desktop wrapper, local mobile browser, plugin panels, command palette, or automation clients.
- Reusable product capabilities: agent session lifecycle, read-only selected-note context, local indexed search context, streamed response events, abort.
- Plugin contribution points: right sidebar panels, settings/status sections, server routes, and server tools.
- Plugin source layout: `plugins/core/pi-chat/{manifest.ts,web/,server/,shared/}`.
- API or typed contract:
  - `GET /api/plugins`
  - `PUT /api/plugins/core.pi-chat/enabled`
  - `GET /api/agent/status`
  - `POST /api/agent/prompt`
  - `POST /api/agent/abort`
  - streamed response body from `POST /api/agent/prompt`.
- OpenAPI plan, if HTTP-facing: not required yet; keep TypeScript request/response types close to server tests.
- Backend platform exposed directly to clients?: no. The browser should never call Pi or model providers directly.
- Client-specific presentation or local state: chat composer text, transcript rendering, scroll/focus behavior, and collapsed/empty UI state.
- Rationale: this preserves Dashboard's existing local API authority and keeps the agent replaceable.

## Alternatives Considered

- Raw Pi built-in tools over the vault:
  - Why not: it bypasses Dashboard path confinement, read-only mode, `.dashboard/` exclusion, and future auditability.
- Full agent writes in the first version:
  - Why not: write approval, patch preview, conflict handling, unsaved draft interaction, and read-only enforcement deserve a separate proposal.
- Persist chat sessions immediately:
  - Why not: the first question is whether the sidebar interaction is useful; durable session storage can follow after the workflow proves itself.
- Dynamic community plugins:
  - Why not: arbitrary local JS execution, installation, packaging, permissions, versioning, and trust require a separate architecture pass.
- App-local split plugin folders:
  - Why not: putting one plugin under both `apps/web/src/plugins/...` and `apps/server/src/plugins/...` makes product ownership harder to see and increases the chance that manifests or behavior drift.
- Next.js migration:
  - Why not: the current Vite web app plus local Node server split is appropriate for a local-first app with file watchers, SQLite, and agent process orchestration; moving to Next.js would be a broad migration with limited payoff for this plugin slice.

## Why This Approach

The selected approach gives Dashboard a working local agent surface while keeping the trust boundary consistent with the rest of the app. It also starts the plugin architecture in the smallest useful form. If Pi changes or another agent runtime becomes preferable, the browser can keep the same Dashboard API and plugin contribution point while the server adapter changes.

## ADRs

- Required: yes
- ADR path: `docs/adrs/2026-07-05-core-plugin-registry.md`
  - Decision summary: Dashboard starts with a static internal Core Plugin registry, single plugin-owned Core Plugin folders, manifest metadata, and `.dashboard/config.json` enablement before any dynamic community plugin SDK.
  - Reconsider when: a second plugin needs shared packaging, community plugin installation is accepted scope, or plugin permissions need runtime enforcement.
- ADR path: `docs/adrs/2026-07-05-dashboard-mediated-pi-agent-access.md`
  - Decision summary: Dashboard Pi agents access Markdown through Dashboard-owned tools by default, not raw vault filesystem, shell, write, or edit tools.
  - Reconsider when: Dashboard has a formal plugin/agent permission system, a trusted high-authority agent mode, or OS/container sandboxing that can enforce the desired boundary.

## Implementation Constraints

- Keep Pi and provider credentials out of the browser bundle.
- Do not store provider API keys in `.dashboard/`.
- Store plugin enablement in `.dashboard/config.json`, not `.dashboard/index.sqlite`.
- Keep plugin loading static for this change; do not execute arbitrary local plugin code.
- Keep multi-surface plugin source together under `plugins/core/pi-chat/`; do not split one plugin's source across `apps/web/src/plugins` and `apps/server/src/plugins`.
- Keep the current Vite + local Node server architecture; do not migrate to Next.js as part of this change.
- Keep plugin manifests internal until a second plugin proves the seam.
- Do not log private note bodies or prompt transcripts in durable docs or normal server logs.
- Preserve read-only mode as authoritative for all write-capable future agent actions.
- Do not grant raw Pi filesystem/shell tools to the active vault by default.
- Keep `.dashboard/` excluded from note context tools unless a future explicit app-state diagnostic tool is proposed.
- Chat context must be explicit about saved file content versus current unsaved draft content.

## Verification Strategy

- Focused automated tests:
  - Core Plugin registry tests for manifest loading, contribution filtering, default enablement, config overrides, and disabled plugin behavior.
  - Server route tests with a fake agent adapter for prompt, stream/status, abort, initialization failure, read-only behavior, and root switching.
  - Vault-core or server tests proving Dashboard-mediated agent tools reuse existing note/search safety boundaries.
- Broad supporting gates:
  - `pnpm test`
  - `pnpm typecheck`
  - `pnpm build`
- Deterministic E2E:
  - Fake-agent browser flow for right-sidebar rendering, prompt submission, streamed response, abort, unavailable state, and narrow viewport overflow.
- Live-provider or external-service playtests:
  - One intentional local Pi provider prompt after credentials/model are configured; record as manual/live evidence, not a CI dependency.
- Manual UI confirmation:
  - Taylor confirms placement under Properties, transcript readability, prompt ergonomics, and failure-state clarity.
- Debug/log inspection:
  - Verify normal logs do not include private note bodies or raw provider credentials.

## Decisions

- Pi chat is a Core Plugin named `core.pi-chat`.
- Initial plugin loading is static and internal.
- Pi chat source lives under `plugins/core/pi-chat/` with web, server, and shared entrypoints.
- The app remains Vite + local Node server for this change.
- Plugin enablement is plaintext Dashboard config under `.dashboard/config.json`.
- Pi integration is server-owned.
- First chat version is read-only for Markdown content.
- Dashboard-mediated tools are the default access path for Markdown context.
- Deterministic tests should use a fake agent adapter instead of requiring live provider credentials.

## Risks / Trade-Offs

- The first version will be less powerful than a raw coding agent because it cannot edit or run shell commands.
- The initial plugin registry may need refactoring when Dashboard adds a second plugin or community plugin installation.
- Cross-package TypeScript/import configuration may need small adjustments so `apps/web` and `apps/server` can import from `plugins/core/pi-chat/` cleanly.
- Pi provider setup may fail locally; the UI needs a calm unavailable state rather than blocking Dashboard.
- Streaming endpoints add async lifecycle complexity to the simple current local API.
- Chat can increase the chance of private note content reaching an external model provider when the user prompts it; the UI and docs should make that boundary explicit.
