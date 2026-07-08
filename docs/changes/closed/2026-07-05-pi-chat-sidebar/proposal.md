# Proposal: Pi Chat Sidebar

## Why

Dashboard already has a local index, note reader, properties sidebar, and explicit filesystem safety model. The next useful step is a small, visible agent surface that can answer questions about the active note or local Markdown root without asking users to leave the editor.

The private PRD also frames AI assistance as optional future functionality and names Core Plugins as built-in optional workflows. Pi chat should therefore be Dashboard's first Core Plugin rather than a hardwired editor feature. Pi is a good candidate for the agent loop, but Pi's built-in filesystem and shell tools would bypass Dashboard's path confinement, read-only mode, `.dashboard/` exclusion, and inspectable-write principles if exposed directly. This proposal introduces the chat surface, a minimal internal Core Plugin registry, and the initial Dashboard-mediated Pi boundary together.

## What Changes

Add a built-in Core Plugin named `core.pi-chat`. When enabled, it contributes a right-side chat section under the existing note properties panel. The chat lets the user send prompts to a local Pi-backed agent session and see streamed responses in Dashboard.

The first version is read-only for Markdown content. Pi may use Dashboard-owned server tools for selected-note context, indexed search, and note reads. It must not receive raw vault filesystem, shell, write, or edit tools by default. The plugin architecture work is intentionally thin: static core-plugin registration, internal manifest metadata, `.dashboard/config.json` enable/disable state, and the contribution points needed for this plugin. Write proposals, patch application, agent memory, multi-session management, dynamic community plugins, and full coding-agent mode are deferred.

## Epic Actions

### New Epic Directories

- None proposed.

### Existing Epic Directory Updates

- Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.

## Epic Story Changes

- Add Story `DASH-011: Core Plugin Pi Chat Agent` to `DASH-E001`.
- Reclassify AI-assisted editing in `DASH-E001` from broadly deferred scope to a narrowly accepted optional read-only agent chat surface.
- Keep AI-assisted note editing, autonomous writes, shell access, raw filesystem access, dynamic community plugin loading, public plugin SDK, pluginized agent permissions, and full coding-agent mode deferred.

## Scope Decisions

- Confirmed:
  - The chat belongs in the right sidebar under Properties.
  - Pi chat should ship as a Core Plugin that can be enabled and disabled.
  - The first plugin architecture slice should be static and internal, not a public plugin SDK.
  - Core plugin enablement belongs in `.dashboard/config.json`, not SQLite.
  - Multi-surface Core Plugin code should live in one plugin-owned folder, `plugins/core/pi-chat/`, with `web/`, `server/`, and `shared/` entrypoints.
  - Dashboard should keep the current Vite web app plus local Node server architecture for this change instead of migrating to Next.js.
  - Pi should read Markdown through Dashboard-mediated tools by default, not through raw filesystem access.
  - The first version should be a visible user-initiated chat, not hidden automation.
  - The first version should be read-only for Markdown and compatible with Dashboard read-only mode.
- Deferred:
  - Applying agent-authored edits.
  - Exposing Pi `bash`, `write`, `edit`, or raw `read` tools to the vault.
  - Persistent multi-session browsing, branch trees, sharing/exporting sessions, and agent memory UI.
  - Provider setup UI beyond surfacing unavailable/misconfigured agent state.
  - Dynamic plugin loading, npm-installed plugins, community plugin directories, and public plugin SDK.
  - Next.js migration or framework consolidation.
  - Plugin permission model for third-party agents.
- Assumptions:
  - Static plugin code can live under `plugins/core/pi-chat/` while `apps/web` and `apps/server` import the plugin's web and server entrypoints.
  - Pi runs inside `apps/server` or a server-owned subprocess, never in the browser bundle.
  - Provider credentials come from existing Pi/auth environment behavior and are not stored in `.dashboard/`.
  - Initial chat context can include the active note path/title, selected note content when requested, and search results from the local index.
- User decisions that shaped the Story/Requirement split:
  - The user asked for a "chat sidebar" on the right side under properties.
  - The prior agent-boundary discussion established that Pi should access Markdown through Dashboard.
  - The user agreed this should be a Core Plugin and that Dashboard should define a minimal internal plugin format now.
  - The user agreed that the split `apps/web` / `apps/server` architecture is not itself a reason to migrate to Next.js.

## Change Folder

- Former active location: `docs/changes/2026-07-05-pi-chat-sidebar/`
- Current closed location: `docs/changes/closed/2026-07-05-pi-chat-sidebar/`

## Impact

- Product: Adds the first optional local agent interaction surface and first Core Plugin while preserving the editor-first Dashboard workbench.
- Code: Adds a minimal static Core Plugin registry, plugin-owned source layout under `plugins/core/pi-chat/`, plugin manifest shape, `.dashboard/config.json` plugin enablement, server-side Pi integration, Dashboard-owned read-only agent tools, streaming/prompt API endpoints, and right-sidebar UI contribution.
- Tests: Requires tests for plugin enable/disable state, contribution registration, agent route safety, chat states, read-only behavior, and context usage.
- Docs: Updates `DASH-E001`, README current features, architecture/data/testing docs as needed, and settings or safety docs if provider state is surfaced.
- ADRs: Adds `docs/adrs/2026-07-05-core-plugin-registry.md` and `docs/adrs/2026-07-05-dashboard-mediated-pi-agent-access.md`.

## Changelog Impact

- Required: yes
- Category: Added
- Public summary: Add an optional Core Plugin that provides a right-sidebar Pi chat surface for read-only local Markdown assistance.

## Open Questions

- Which provider/model should the development fixture use for live-provider playtesting, or should initial automated coverage use an injectable fake Pi session?
- Should chat history persist under `.dashboard/` in a later change, or remain process-local until a clearer session-management workflow exists?
