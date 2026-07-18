# ADR: Dashboard-Mediated Pi Agent Access

- Status: Accepted
- Date: 2026-07-05
- Related change: `docs/changes/2026-07-05-pi-chat-sidebar/`
- Related Epics / Stories: `DASH-E001` / `DASH-011`

## Context

Dashboard is a local-first Markdown workbench. The browser UI asks the local Node API to perform privileged work, and shared vault logic confines paths to the active root, excludes `.dashboard/` from note content, preserves read-only mode, and treats Markdown/plaintext files as source of truth.

Pi provides an agent runtime and SDK that can be embedded in Node applications. It can also expose built-in tools that read files, edit files, write files, and run shell commands with the permissions of the process. If Dashboard grants those tools over the active Markdown root by default, the agent can bypass Dashboard's safety boundaries and make future reviews ambiguous.

The first Dashboard agent surface is a right-sidebar chat for user-initiated, read-only assistance. It needs useful vault context, but it does not need direct filesystem authority.

## Decision

Dashboard SHALL integrate Pi through a server-owned agent service and Dashboard-owned tools by default. Pi may run the agent loop, model calls, event stream, and session state, but Markdown context access SHALL go through Dashboard server capabilities such as selected-note context, path-confined note reads, and local indexed search.

Dashboard SHALL NOT grant Pi raw vault filesystem, shell, write, or edit tools by default. Any future high-authority agent mode that exposes raw filesystem or shell capabilities SHALL require a separate proposal and review of permission, UI, logging, read-only, and sandbox boundaries.

Provider credentials SHALL remain outside `.dashboard/` unless a future credential-storage ADR supersedes this decision. Dashboard SHALL NOT store model API keys in app-state files as part of this chat integration.

## Options Considered

### Option 1: Raw Pi Tools Over The Vault

- Summary: Give Pi its built-in read, grep, write, edit, and bash tools with the active Markdown root as working directory.
- Pros: Fastest to implement; closest to normal Pi coding-agent behavior; powerful for advanced local automation.
- Cons: Bypasses Dashboard path confinement, read-only mode, `.dashboard/` exclusion, and inspectable-write model; makes private note access harder to audit; creates unclear ownership for future write safety.

### Option 2: Dashboard-Mediated Read-Only Tools

- Summary: Run Pi behind the local API and expose only custom Dashboard tools for selected-note context, indexed search, and path-confined note reads.
- Pros: Preserves existing safety boundaries; works in read-only mode; supports deterministic tests with fake agent sessions; keeps the browser simple; leaves write approval for a later explicit design.
- Cons: Less powerful than raw Pi; requires custom tool definitions; some Pi packages or skills may assume direct filesystem tools.

### Option 3: OS Or Container Sandbox With Raw Tools

- Summary: Run Pi with raw tools inside a sandbox, VM, or container mounted to only approved workspace paths.
- Pros: Can support more powerful coding-agent workflows while adding a stronger operating-system boundary.
- Cons: Larger operational dependency; still requires write approval semantics for Dashboard UX; harder to make portable in local development; not necessary for first read-only chat.

## Consequences

- Positive: The first agent integration fits Dashboard's existing local API authority model.
- Positive: Read-only mode remains meaningful for agent-assisted workflows.
- Positive: Future reviews can reject accidental raw tool exposure unless a later proposal changes the decision.
- Positive: Tests can verify agent context behavior without live provider credentials or private-note logging.
- Negative: The first agent will not be able to autonomously edit notes, run shell commands, or inspect arbitrary files.
- Negative: Custom Dashboard tools add implementation work and may limit compatibility with generic Pi skills that expect raw tools.
- Follow-up: A later write-proposal change can add patch preview and explicit user approval without weakening this default boundary.

## Validation

Implementation and review should prove this decision with focused checks:

- Verify the Dashboard Pi session is created without raw shell, write, edit, or raw vault read tools by default.
- Verify selected-note context and note reads call existing Dashboard path-confined note logic.
- Verify search context calls the local Dashboard index and returns relative-path results without raw filesystem traversal.
- Verify read-only mode allows read-only chat but rejects any write-capable future action.
- Verify `.dashboard/` files are not exposed as note context through agent tools.
- Verify normal server logs and durable docs do not record private note bodies, provider credentials, or raw prompt transcripts.

## Reconsider When

- Dashboard designs and implements an explicit high-authority agent mode.
- Dashboard has a formal plugin/agent permission system with user-visible grants.
- Dashboard runs Pi inside an OS-enforced sandbox, VM, container, or remote policy boundary that changes the trust model.
- Users need agent-authored edits enough to justify a separate patch-preview and approval workflow.
- Pi's SDK or tool model changes so Dashboard can enforce equivalent boundaries more directly.
