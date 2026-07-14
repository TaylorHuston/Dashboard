# Proposal: Dashboard Revival Reconciliation

## Why

Dashboard has been revived as a product separate from Coordinator. Its current Product Brief / PRD defines four peer capabilities: source-preserving Markdown editing, typed metadata, relations and discovery, and LLM-assisted knowledge work through bundled Core Plugins. The repository still records all implemented behavior under `DASH-E001`, including YAML property display, indexed search, and Pi chat, while describing the broader versions of those capabilities as deferred editing scope.

This change reconciles the durable SDD record with the revived product boundary. It does not change application behavior or settle the product and security decisions needed for Codex-subscription authentication.

## What Changes

- Narrow `DASH-E001` to the existing Markdown editing foundation.
- Create one capability Epic each for typed metadata, relations and discovery, and LLM-assisted knowledge work.
- Move the existing implemented or verified baseline Stories into the owning capability Epics without changing their legacy IDs, requirements, scenarios, evidence, or status:
  - `DASH-E001/DASH-003` to `DASH-E002/DASH-003`.
  - `DASH-E001/DASH-009` to `DASH-E003/DASH-009`.
  - `DASH-E001/DASH-011` to `DASH-E004/DASH-011`.
- Rewrite `DASH-E001` scope, Story index, completion criteria, and deferred-scope wording so that the four Epics have complementary ownership.
- Record future metadata, relation, LLM, and provider-onboarding work as candidate or deferred scope rather than inventing accepted behavior before those decisions are made.
- Verify directly affected supporting documentation, including the already-present private Dashboard folder-note correction for Storybook, without claiming unrelated root-vault edits or rewriting historical closed Change records.

## Target Repositories

- `.` - canonical Epic and active Change artifacts in the Dashboard application repository.

The private Dashboard planning surface is resolved through workspace topology and is inspected read-only for consistency; these Change artifacts do not link back to that private planning surface. Pre-existing machine-local paths elsewhere in the repository are outside this reconciliation.

## Epic Actions

### New Epic Directories

- `docs/epics/DASH-E002-typed-metadata/`
- `docs/epics/DASH-E003-relations-and-discovery/`
- `docs/epics/DASH-E004-llm-assisted-knowledge-work/`

### Existing Epic Directory Updates

- `docs/epics/DASH-E001-core-markdown-editing-experience/`

## Epic Story Changes

- Move `DASH-003: Show Note YAML Properties` from `DASH-E001` to `DASH-E002`.
  - Old full Story reference: `DASH-E001/DASH-003`.
  - New full Story reference: `DASH-E002/DASH-003`.
  - Affected scope: R1-R3 and all scenarios, Implemented By, Verified By, Verification Gaps, status, dates, and Story notes move intact.
- Move `DASH-009: Search Indexed Markdown Files` from `DASH-E001` to `DASH-E003`.
  - Old full Story reference: `DASH-E001/DASH-009`.
  - New full Story reference: `DASH-E003/DASH-009`.
  - Affected scope: R1-R4 and all scenarios, Implemented By, Verified By, Verification Gaps, status, dates, and Story notes move intact.
- Move `DASH-011: Core Plugin Pi Chat Agent` from `DASH-E001` to `DASH-E004`.
  - Old full Story reference: `DASH-E001/DASH-011`.
  - New full Story reference: `DASH-E004/DASH-011`.
  - Affected scope: R1-R5 and all scenarios, Implemented By, Verified By, Verification Gaps, status, dates, and Story notes move intact.
- Preserve the legacy `DASH-###` labels because tests, ADRs, closed Changes, commits, and verification history depend on them.
- Do not add speculative Stories to the new Epics. Future candidate journeys remain explicitly unaccepted until refined by a later Change.

## Scope Decisions

- Confirmed:
  - Dashboard remains a PKM-focused web Markdown editor and is not folded into the Coordinator developer workbench.
  - The four PRD pillars are peer product capabilities and receive distinct Epic ownership.
  - Existing behavior and evidence are preserved; this is a documentation-only semantic move.
  - Codex-subscription authentication is intentionally a follow-up Change.
- Deferred:
  - Sign in with ChatGPT / Codex OAuth, credential storage, provider-session lifecycle, and fallback provider configuration.
  - LLM write authority, draft-aware context policy beyond existing Pi behavior, and broader Core Plugin capabilities.
  - Typed metadata editing, note-type definitions, schema ownership, and validation UX.
  - Links, backlinks, typed relations, relation model, graph-like navigation, and advanced retrieval.
  - Runtime, API, UI, schema, or test changes.
- Assumptions:
  - A Story's move between Epics changes its full reference but not its accepted behavior, implementation, verification, or historical identity.
  - Closed Change artifacts remain immutable historical evidence. The current Epic files contain an explicit migration record so old full references remain interpretable.
  - New capability Epics may be active because each receives an already implemented baseline Story; future scope is recorded as candidate or deferred, not as accepted unimplemented Stories.
- User decisions that shaped the Story/Requirement split:
  - The user confirmed moving the existing metadata, search, and Pi chat Stories into capability Epics and deferring Codex authentication to a dedicated auth/security Change.

## Change Folder

- Planned location: not applicable
- Active location: `docs/changes/2026-07-14-dashboard-revival-reconciliation/`
- Closed location: `docs/changes/closed/2026-07-14-dashboard-revival-reconciliation/`

## Impact

- Product: clarifies capability ownership and the next planning boundaries; no user-visible behavior changes.
- Code: none.
- Tests: no implementation tests change; verification is limited to artifact consistency, SDD health, and diff hygiene.
- Docs: one existing Epic is reconciled, three capability Epics are created, and directly affected supporting documentation is verified current.
- ADRs: none for this Change. The future authentication Change should assess an ADR for OAuth flow, protected credential ownership, provider state, and runtime boundaries.

## Release Communication Impact

- Required: no
- Record / section: not applicable
- Public summary: not applicable; this is planning and traceability reconciliation only.

## Open Questions

- None block this reconciliation.
- The first post-reconciliation LLM workflow, LLM write authority, metadata model, relation model, editor maturity bar, and provider fallback policy remain open product questions for later Changes.
