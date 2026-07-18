---
id: DASH-E002
status: active
created: 2026-07-14
modified: 2026-07-18
last_verified: 2026-07-17
stories:
  - DASH-003
---

# DASH-E002 Typed Metadata

## Product Context

- PRD: Private Dashboard Product Brief / PRD (resolved through workspace topology)
- Related docs: `DASH-E001` provides the shared source-preserving Markdown editing foundation.
- Related ADRs: None currently specific to this Epic.

Dashboard treats structured note metadata as a peer capability while preserving Markdown and frontmatter as the source of truth. The accepted baseline is local, read-only inspection of a note's YAML properties.

## Outcome

Users can understand a selected note's structured YAML metadata without reading raw frontmatter first, while malformed or absent metadata remains recoverable and source-preserving.

## Current Scope

This Epic currently owns ordered top-level YAML property display, readable common YAML values, empty and invalid-frontmatter states, and the locality boundary that keeps note metadata out of external services. It does not currently own metadata writes.

## Deferred Scope

- Typed metadata editing, note-type definitions, schema ownership, validation rules, and source-preserving metadata write round trips.
- Bulk metadata operations, inferred metadata, and workflow-specific property editors.
- Links, backlinks, and typed relations belong to `DASH-E003`.

## Candidate Stories

Candidate Stories are planning signals only. They are not accepted Epic/Story truth until promoted into `## Stories`, and they do not receive `S#` labels until promotion.

| Candidate | Status | Story Shape | Acceptance Signals |
|---|---|---|---|
| `typed-metadata-editing` | proposed | As a knowledge worker, I want to edit typed note metadata, so that structured changes remain safe and source-preserving. | A note-type and schema model, write authority, validation behavior, and Markdown round-trip rules are accepted. |
| `note-type-definitions` | deferred | As a knowledge worker, I want notes to follow explicit types, so that metadata expectations are understandable. | The canonical note-type ownership and compatibility model is decided. |

## Story Index

| Story | Status | Capability | Last Verified | Notes |
|---|---|---|---|---|
| DASH-003 | verified | Show Note YAML Properties | 2026-07-17 | Read-only, source-ordered YAML property display; typed editing remains candidate scope. |

## Stories

### Story DASH-003: Show Note YAML Properties

Status: verified
Created: 2026-06-12
Modified: 2026-07-17
Last verified: 2026-07-17

As a user, when I navigate to a note, I want to see all of its YAML properties in the Dashboard editor properties section, so that I can understand the note's Obsidian metadata without reading the raw frontmatter block first.

#### Requirements And Scenarios

##### Requirement R1: Ordered YAML Property Display

The system SHALL list every top-level YAML property from the selected note's leading frontmatter block in source order in the desktop right pane or mobile `Context` drawer tab.

###### Scenario R1-S1: Frontmatter Note Shows Properties

- WHEN the selected Markdown note has YAML frontmatter
- THEN the Properties section lists every top-level YAML property from the block
- AND property names appear exactly as they appear in source
- AND compact interface labels remain visually distinct from technical property values.

###### Scenario R1-S2: Common YAML Values Are Readable

- WHEN YAML properties include strings, numbers, booleans, dates, nulls, arrays, or nested objects
- THEN Dashboard renders those values in a readable form
- AND keeps the property order aligned with the source frontmatter
- AND structured values use the technical typography role without disrupting wrapping.

##### Requirement R2: Empty And Invalid Frontmatter States

The system SHALL show a clear empty state for notes without frontmatter and a clear parsing error for invalid frontmatter without blocking note opening.

###### Scenario R2-S1: No Frontmatter Shows Empty State

- WHEN the selected note has no YAML frontmatter
- THEN the Properties section shows a clear empty state
- AND no stale properties from the previous note remain visible.

###### Scenario R2-S2: Invalid Frontmatter Keeps Note Open

- WHEN the selected note has invalid or unsupported YAML frontmatter
- THEN the editor still shows the raw Markdown
- AND the Properties section shows a visible, non-color-only parsing error.

###### Scenario R2-S3: Missing Closing Delimiter Does Not Parse Body Delimiters

- WHEN leading frontmatter starts but has no closing delimiter
- THEN Dashboard reports a parse error
- AND it does not treat later Markdown body delimiters as frontmatter.

##### Requirement R3: Note Metadata Only

The system SHALL keep the Properties section focused on note YAML properties, not Dashboard application state.

###### Scenario R3-S1: App Metadata Is Omitted

- WHEN a note is selected
- THEN save status, read/write mode, relative path, and filesystem updated time are not shown as note YAML properties.

###### Scenario R3-S2: YAML Display Is Local-Only

- WHEN Dashboard reads and displays note metadata
- THEN the metadata remains local
- AND is not sent to an external service.

#### Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Parses leading Markdown YAML frontmatter into ordered property entries and returns non-blocking parse errors from `readMarkdownNote`. Recheck when note reading, frontmatter parsing, YAML value normalization, or parse-error behavior changes. |
| `packages/vault-core/package.json` | Supporting | Declares the `yaml` parser dependency used by frontmatter parsing. Recheck when parser dependency choices or package boundaries change. |
| `apps/server/src/http.ts` | Supporting | `GET /api/notes/read` returns the extended `MarkdownNote` response from vault-core. Recheck when the note-read API response shape changes. |
| `apps/web/src/App.tsx` | Primary | Renders selected note YAML properties, empty state, parse-error state, and value formatting in the desktop right pane and mobile `Context` tab. Recheck when selected note state or Properties placement changes. |
| `apps/web/src/styles.css` | Supporting | Styles note YAML properties, wrapped values, empty states, parse-error states, and mobile `Context` placement. Recheck when the right sidebar or mobile drawer layout changes. |
| `apps/web/src/App.stories.tsx` and `apps/web/src/storyFixtures.ts` | Verification support | Provide deterministic production-component states for populated, selected-note empty, no-selection, and invalid YAML without reading a real vault. |
| `test/fixtures/vault/Broken-YAML.md` | Fixture support | Provides invalid frontmatter for local browser/manual verification. Recheck when fixture-backed Properties panel scenarios change. |

#### Verified By

| Requirement / Scenario | Evidence | Proves | Status |
|---|---|---|---|
| R1 | `packages/vault-core/src/index.test.ts` - `returns ordered YAML properties when reading a Markdown note` | Note reads return raw content plus ordered YAML properties with exact key spelling and common value types including string, quoted string, boolean, number, null, arrays, nested objects, and inline objects. | Passing |
| R2-S1 | `packages/vault-core/src/index.test.ts` - `returns an empty YAML property list for notes without frontmatter or with empty frontmatter` | Notes without frontmatter and notes with empty frontmatter return explicit empty YAML property state without parse errors. | Passing |
| R2-S2 | `packages/vault-core/src/index.test.ts` - `reports invalid YAML frontmatter without throwing` | Invalid YAML frontmatter returns a parse error and does not block Markdown content reads. | Passing |
| R2-S3 | `packages/vault-core/src/index.test.ts` - `reports missing frontmatter closing delimiters without parsing body delimiters` | Missing closing delimiters produce a parse error, and later Markdown body `---` blocks are not treated as frontmatter. | Passing |
| R1, R2-S1, R2-S3 | `packages/vault-core/src/index.test.ts` - `parses CR-only YAML frontmatter while preserving body-only delimiters` | Classic-Mac line endings are recognized for valid and missing-closing frontmatter without treating body-only delimiters as metadata; only the parsed projection is normalized and raw Markdown remains unchanged. | Passing |
| R1, R2 | `apps/server/src/http.test.ts` - `returns YAML properties and parse errors when reading notes` | `GET /api/notes/read` returns parsed YAML property data and parse-error metadata in the note response. | Passing |
| R1-S1 | `tests/e2e/dashboard-fixture.spec.ts` - `loads the fixture vault without touching the real vault` | Selecting `Dashboard.md` from the safe fixture vault shows `Note YAML` rows including `created` and `dashboard`, without using the real vault. | Passing |
| R1, R3 | `tests/e2e/dashboard-fixture.spec.ts` - `keeps mode switching keyboard accessible and selected note stable` | Switching editor modes keeps the selected note stable and keeps the `Note YAML` property panel visible for the selected note. | Passing |
| R1, R2 | Manual API smoke `GET /api/notes/read?path=Dashboard.md`, `Today.md`, and `Broken-YAML.md` against fixture dev server | Fixture-backed local API returns YAML rows, explicit empty properties, and parse-error metadata for the three UI states without touching the real vault. | Passing |
| R1, R2, R3 | Browser smoke `/` with `test/fixtures/vault` notes `Dashboard.md`, `Today.md`, and `Broken-YAML.md` | The Properties panel shows ordered YAML rows for a frontmatter note, replaces them with the empty state for a no-frontmatter note, shows a parse error for invalid YAML, keeps raw Markdown visible, and omits Dashboard app metadata from the panel. | Passing |
| R1, R2-S1, R2-S2 | `apps/web/src/App.stories.tsx` - `Ready`, `EmptyYaml`, `NoSelection`, and `InvalidYaml` | Production Properties presentation distinguishes populated, selected-note empty, no-selection, and invalid-YAML states; empty or invalid metadata never hides the note editor. | Passing via `pnpm test:storybook` |
| R1, R2, R3 | `apps/web/src/App.stories.tsx` - `MobileContextDrawer`, `MobileContextNoSelection`, and `MobileContextInvalidYaml`; `tests/e2e/dashboard-fixture.spec.ts` - `traps focus in the mobile drawer, supports keyboard tabs, and restores its session tab` | The same Properties states remain reachable in the mobile Context tab without duplicating note state or displacing the editor. | Passing via `pnpm test:storybook` and `pnpm test:e2e` |

#### Verification Gaps

- Reconciled property typography, row density, empty state, and invalid-YAML confirmation is an accepted gap under Taylor's 2026-07-18 close-and-merge authorization; accepted metadata behavior remains automated and previously verified.

#### Story Notes

- This Story should preserve raw Markdown content exactly; displaying YAML properties must not rewrite frontmatter.
- Implementation note: selected note YAML properties are returned by the local note-read API and rendered in the right sidebar without the previous App Metadata group.
- User-driven right-sidebar collapse from `DASH-012` is an intentional desktop workbench state. This Story requires Properties to remain the right-sidebar content when expanded and the first surface in the mobile `Context` tab; responsive hiding, tab switching, or drawer dismissal may temporarily hide it without clearing selected-note metadata state.
- `verified` status records Taylor's 2026-06-12 acceptance of the current YAML properties behavior. `last_verified: 2026-07-17` records the automated presentation refresh; the later reconciled visual walkthrough is an accepted gap. A separate historical acceptance walkthrough report was not found during the 2026-06-18 Story verification fix pass.

## Cross-Story Concerns

- **Source fidelity:** metadata presentation and future edits must preserve raw frontmatter ordering, spelling, and unsupported content unless an accepted Story says otherwise.
- **Error isolation:** invalid YAML must not block opening or editing the Markdown note.
- **Locality:** metadata stays within Dashboard's local boundaries unless a later accepted Story explicitly authorizes provider context.
- **Capability boundary:** relation semantics belong to `DASH-E003`; LLM-derived metadata behavior belongs to `DASH-E004` unless promoted here as typed metadata workflow.

## Open Decisions

- What is the canonical note-type and metadata schema model?
- Which typed metadata writes are allowed, and how are validation failures represented without sacrificing source fidelity?

## Completion Criteria

This Epic is healthy when:

- The accepted typed-metadata journey remains source-preserving and local-first.
- Future metadata models stay candidate or deferred until their user paths and write semantics are accepted.
- Embedded Stories cover the accepted current scope.
- Requirements and Scenarios describe implemented behavior or intentional gaps.
- `Implemented By` points to the important starting files.
- `Verified By` maps concrete evidence to Requirements and Scenarios.
- `Verification Gaps` remain real, current, and explicit.
- Related changes, docs, indexes, reviews, and release communication do not contradict this Epic.

## Notes

### Migration Notes

- On 2026-07-14, `DASH-E001/DASH-003` moved to `DASH-E002/DASH-003` without changing runtime behavior, the legacy Story ID, Story text, status, dates, Requirements, Scenarios, implementation evidence, verification evidence, gaps, or Story Notes.
- Historical closed Change records, ADRs, tests, and commits may continue to use `DASH-E001/DASH-003`; `DASH-E002/DASH-003` is the current full Story reference.
