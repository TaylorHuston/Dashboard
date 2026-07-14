# Design: Dashboard Revival Reconciliation

## Context

The live Dashboard topology is healthy under Space ID `dashboard`, with one active local-web-app repository and a private planning surface resolved by the workspace. The revived PRD treats editing, typed metadata, relations/discovery, and LLM assistance as peer capabilities. The repository currently has one active Epic, `DASH-E001`, whose twelve legacy Stories include the implemented baselines for all four capabilities.

The reconciliation must improve current ownership without erasing useful implementation and verification history. It therefore changes only SDD and supporting documentation. It does not change runtime behavior, rename application code paths, or answer unresolved provider/authentication questions.

## Goals / Non-Goals

**Goals:**

- Give each revived PRD pillar a durable Epic boundary.
- Preserve the exact accepted Requirements, Scenarios, implementation maps, verification maps, gaps, statuses, and dates for moved Stories.
- Make old and new full Story references unambiguous.
- Keep uncertain future behavior visibly candidate or deferred.
- Leave the repository ready for a focused follow-up Change for Codex-subscription authentication.

**Non-Goals:**

- Implement or modify application behavior.
- Design OAuth, provider credentials, account/session state, or an authentication API.
- Define typed metadata schemas, note types, relation types, LLM write authority, or a final Core Plugin API.
- Rewrite closed Change artifacts, ADR history, test names, or commit history to use the new Epic references.
- Promote `implemented` Stories to `verified` or change existing verification gaps.

## Planning Interview / Story Refinement

- Scope boundary reviewed: the reconciliation covers Epic ownership and directly affected documentation only.
- User decisions: Dashboard remains separate from Coordinator; the three baseline Stories move to capability Epics; Codex-subscription authentication is a separate next Change.
- Assumptions: legacy Story IDs and all Story-local IDs remain stable; only the Epic-qualified references change.
- Deferred scope: all runtime work and the unresolved PRD decisions listed in `proposal.md`.
- Story boundaries challenged: leaving the baseline Stories in `DASH-E001` would make the new capability Epics empty and preserve the ownership ambiguity; splitting any of the three baseline Stories would fragment already accepted behavior without product benefit.
- Requirements refined: no Requirement text changed; apply moved the complete Story blocks intact.
- Scenario gaps considered: no new behavior is introduced. Existing gaps, including pending Taylor UI acceptance for `DASH-009` and `DASH-011`, remain attached to their Stories.
- Open questions that block implementation: none.

## Epic Changes

### Update Epic: Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: modified and removed scope

#### Story Changes

- Added: none.
- Modified: the Epic narrative, scope boundaries, Story index, completion criteria, deferred scope, and migration notes.
- Removed by move:
  - `DASH-E001/DASH-003` in full, becoming `DASH-E002/DASH-003`.
  - `DASH-E001/DASH-009` in full, becoming `DASH-E003/DASH-009`.
  - `DASH-E001/DASH-011` in full, becoming `DASH-E004/DASH-011`.

#### Supersedes / Reconciles

- Earlier boundary wording that describes broader typed metadata, relations/discovery, or LLM work as deferred sub-scope of the editing Epic.
- The single-Epic Story index and completion criteria.
- No Story-level `Verified By` or `Verification Gaps` entries were rewritten or reclassified; they moved intact.
- Closed Change artifacts retain historical old references. A current migration table records their new owners.
- Manual confirmation statuses remain unchanged.

### Create Epic: Typed Metadata

- Current directory: `docs/epics/DASH-E002-typed-metadata/`
- Current file: `docs/epics/DASH-E002-typed-metadata/epic.md`

#### Epic

Dashboard exposes and eventually edits structured note metadata without sacrificing Markdown/frontmatter source ownership. The implemented baseline is read-only, source-ordered YAML property display; future typed editing, note-type, and validation behavior remains candidate scope.

#### Story DASH-003: Show Note YAML Properties

The complete existing Story moved from `DASH-E001` to `DASH-E002` without textual or status changes.

- Requirements and Scenarios: R1-R3 and every current scenario moved intact.
- Implemented By: preserve the current six-row map covering vault-core parsing, YAML dependency, note-read API, Properties UI/styles, and fixture support.
- Verified By: preserve the current scenario-mapped unit, API, deterministic E2E, and recorded smoke evidence.
- Verification Gaps: preserve the current statement that no accepted `DASH-003` gaps are known.
- Migration: record `DASH-E001/DASH-003` -> `DASH-E002/DASH-003` while preserving legacy Story ID `DASH-003`.

#### Candidate Scope

- Typed metadata editing, note-type definitions, schema ownership, validation, and source-preserving round trips require later Story refinement.
- These candidates are not accepted Requirements or Scenarios in this Change.

### Create Epic: Relations And Discovery

- Current directory: `docs/epics/DASH-E003-relations-and-discovery/`
- Current file: `docs/epics/DASH-E003-relations-and-discovery/epic.md`

#### Epic

Dashboard helps users find and traverse knowledge through local discovery and, later, explicit note relationships. The implemented baseline is disposable-index title/path/body search; backlinks, typed relations, and richer retrieval remain candidate scope.

#### Story DASH-009: Search Indexed Markdown Files

The complete existing Story moved from `DASH-E001` to `DASH-E003` without textual or status changes.

- Requirements and Scenarios: R1-R4 and every current scenario moved intact.
- Implemented By: preserve the current map covering vault-core indexing, local search API, sidebar UI/styles, verification files, README, and changelog.
- Verified By: preserve the current scenario-mapped unit, API, E2E, and typecheck evidence.
- Verification Gaps: preserve pending Taylor manual UI acceptance and the explicitly deferred advanced discovery capabilities.
- Migration: record `DASH-E001/DASH-009` -> `DASH-E003/DASH-009` while preserving legacy Story ID `DASH-009`.

#### Candidate Scope

- Links, backlinks, typed relations, graph-like navigation, filters, facets, semantic retrieval, and the canonical relation model require later Story refinement.
- These candidates are not accepted Requirements or Scenarios in this Change.

### Create Epic: LLM-Assisted Knowledge Work

- Current directory: `docs/epics/DASH-E004-llm-assisted-knowledge-work/`
- Current file: `docs/epics/DASH-E004-llm-assisted-knowledge-work/epic.md`

#### Epic

Dashboard provides optional LLM-assisted knowledge workflows through bundled Core Plugins while preserving local-first boundaries and a fully usable editor when no provider is configured. The implemented baseline is the optional Pi chat Core Plugin; broader workflows and provider onboarding remain candidate scope.

#### Story DASH-011: Core Plugin Pi Chat Agent

The complete existing Story moved from `DASH-E001` to `DASH-E004` without textual or status changes.

- Requirements and Scenarios: R1-R5 and every current scenario moved intact.
- Implemented By: preserve the current map covering the Core Plugin manifest, agent adapter, config, local routes, UI/styles, and verification support.
- Verified By: preserve the current scenario-mapped config, API, deterministic E2E, and typecheck evidence.
- Verification Gaps: preserve pending Taylor UI acceptance and live-provider testing dependency.
- Migration: record `DASH-E001/DASH-011` -> `DASH-E004/DASH-011` while preserving legacy Story ID `DASH-011`.

#### Candidate Scope

- Sign in with ChatGPT / Codex, provider fallback, draft-aware assistance, editing proposals, synthesis, relationship suggestions, write authority, and additional Core Plugins require later Story refinement.
- Codex-subscription authentication is specifically reserved for a dedicated auth/security Change.
- These candidates are not accepted Requirements or Scenarios in this Change.

## Epic File Rules

- Stories live inside the Epic `epic.md` file.
- Do not create `docs/stories/` or individual Story files.
- Preserve the Epic directory as the future home for supporting artifacts such as mockups, screenshots, research, or design notes.
- The three moved Stories retain their legacy app-wide IDs because existing tests, reviews, ADRs, commits, and migration history depend on them.
- Requirement and Scenario IDs remain Story-local and unchanged.
- Each new Epic must contain the complete moved Story's Implemented By, Verified By, Verification Gaps, and Story Notes sections.

## Technical Options

### Option 1: Keep One Implementation Epic

- Summary: leave all current Stories in `DASH-E001` and express the revived pillars only in the PRD.
- User impact: no runtime change, but future work remains hard to place and the SDD model contradicts the peer-capability product model.
- Implementation complexity: lowest.
- Reversibility: high.
- Client surfaces: none.
- API / contract shape: none.
- Frontend/backend boundary: unchanged.
- Data / schema impact: none.
- Auth / security impact: none.
- Testability: artifact checks only.
- Operational risk: low, with continued planning ambiguity.
- Fit with project conventions: weak because the active Epic remains broader than the revived product journey.

### Option 2: Create Empty Capability Epics

- Summary: create three future-facing Epics but leave `DASH-003`, `DASH-009`, and `DASH-011` in `DASH-E001`.
- User impact: no runtime change, but baseline and future ownership split across Epics.
- Implementation complexity: low.
- Reversibility: high.
- Client surfaces: none.
- API / contract shape: none.
- Frontend/backend boundary: unchanged.
- Data / schema impact: none.
- Auth / security impact: none.
- Testability: artifact checks only.
- Operational risk: duplicate or ambiguous scope.
- Fit with project conventions: weak because capability Epics would not own their existing baseline behavior.

### Option 3: Move Baseline Stories To Capability Epics

- Summary: create three capability Epics and move each complete baseline Story to its durable owner, with explicit old/new reference migration.
- User impact: no runtime change; clearer product planning and traceability.
- Implementation complexity: moderate documentation work.
- Reversibility: high through a later SDD reconciliation.
- Client surfaces: none.
- API / contract shape: none.
- Frontend/backend boundary: unchanged.
- Data / schema impact: none.
- Auth / security impact: future authentication decisions remain isolated.
- Testability: deterministic artifact, topology, and diff checks.
- Operational risk: stale references if the move is partial; mitigated by a migration ledger and uniqueness checks.
- Fit with project conventions: strong because Epics own durable journeys and moved Stories are explicit.

## Selected Approach

Option 3 was applied. Each complete Story block was copied into its destination Epic and removed from `DASH-E001` in the same slice. Current Epic documentation now includes a migration table, `DASH-E001` boundaries and indexes are reconciled, and closed Change records remain untouched as historical evidence. The new Epics describe future work only as candidates or deferred decisions. No application, API, schema, test, dependency, or runtime files changed.

## Client And API Boundary

- Current clients: unchanged Dashboard web client and local Node API.
- Plausible future clients: not evaluated by this documentation-only Change.
- Reusable product capabilities: existing metadata display, indexed search, and Core Plugin Pi chat are reclassified, not redesigned.
- API or typed contract: unchanged.
- OpenAPI plan, if HTTP-facing: not applicable.
- Backend platform exposed directly to clients?: unchanged; no new exposure.
- Client-specific presentation or local state: unchanged.
- Rationale: the product boundary can be corrected without coupling it to runtime architecture decisions.

## Alternatives Considered

- Keep the monolithic Epic:
  - Why not: it preserves the exact ownership mismatch this Change exists to resolve.
- Create empty future Epics:
  - Why not: it separates future scope from its implemented baseline and creates duplicate capability boundaries.
- Rewrite all closed artifacts and test labels:
  - Why not: those records are historical evidence, and broad mechanical churn would reduce rather than improve traceability.

## Why This Approach

Moving complete Story units keeps accepted behavior and evidence coherent while aligning ownership with the revived product. Explicit migration references make historical artifacts interpretable, and deferring unresolved future behavior prevents the reconciliation from silently becoming an implementation design.

## ADRs

- Required: no
- ADR path: not applicable
- Decision summary: this Change revises planning ownership only and makes no durable runtime architecture decision.
- Reconsider when: the Codex-subscription authentication Change defines OAuth, protected credential ownership, provider/session state, or server/client runtime boundaries.

## Implementation Constraints

- Apply on `develop` under the repository's planning/docs-only branch exception.
- Preserve all existing Story text, status, dates, Requirements, Scenarios, implementation evidence, verification evidence, gaps, and notes during moves unless an actual contradiction is found and recorded before editing.
- Do not duplicate a moved Story across active Epics at the end of a slice.
- Do not renumber legacy Story, Requirement, or Scenario IDs.
- Do not rewrite closed Change artifacts, ADRs, test names, or commit history solely to replace old full Story references.
- Do not introduce application code, test, dependency, schema, API, or runtime changes.
- Keep release communication unchanged because this Change has no user-facing behavior impact.

## Verification Strategy

- Focused automated tests: not applicable; no runtime behavior changes.
- Broad supporting gates: run `sdd status dashboard --json`, `sdd doctor --json`, and `git diff --check`.
- Deterministic E2E: not applicable.
- Live-provider or external-service playtests: not applicable.
- Manual UI confirmation: not applicable.
- Debug/log inspection: not applicable.
- Artifact checks:
  - confirm each legacy Story ID appears in exactly one active Epic Story heading;
  - confirm the old/new full references appear in the migration record;
  - confirm every moved Story retains Implemented By, Verified By, Verification Gaps, and Story Notes;
  - confirm no accepted future Requirements or Scenarios were invented;
  - confirm the private folder note no longer claims Storybook is absent.

## Decisions

- `DASH-E001` owns the source-preserving Markdown editing foundation.
- `DASH-E002` owns typed metadata, beginning with `DASH-003`.
- `DASH-E003` owns relations and discovery, beginning with `DASH-009`.
- `DASH-E004` owns LLM-assisted knowledge work through Core Plugins, beginning with `DASH-011`.
- Codex-subscription authentication is a separate follow-up Change and likely ADR candidate.
- Historical references remain valid through an explicit migration ledger rather than bulk rewrites.

## Risks / Trade-Offs

- Full Story references change even though legacy IDs do not; reviewers must use the migration ledger when reading old artifacts.
- Copy/remove moves are susceptible to accidental evidence loss; tasks require block-level preservation and uniqueness checks.
- New Epics will intentionally contain broad candidate scope without accepted future Stories until later product refinement.
- The private folder note is outside the app-repository boundary. Its Storybook correction already exists in concurrent root-vault changes, so this Change verifies that state without editing or claiming those changes.
