# Design: Migrate SDD Planning Docs

## Context

Dashboard currently has valid product and verification information, but it is stored in the previous SDD artifact shape. The current workspace standard defines Epic files as the durable product behavior source and treats standalone Story files under `docs/stories/` as migration inputs only.

The migration must preserve existing behavior truth while making future Dashboard work start from the new process: proposed work in `docs/changes/`, durable behavior in `docs/epics/<epic-id>-<epic-name>/epic.md`, and embedded Stories with local Requirements and Scenarios.

## Goals / Non-Goals

**Goals:**

- Create the canonical `DASH-E001` Epic directory and `epic.md` file.
- Embed `DASH-001` through `DASH-005` inside the Epic.
- Preserve current Story IDs, user-facing scope, implementation maps, verification evidence, and acceptance status.
- Replace acceptance-criteria-only Story text with SDD Requirements and concrete Scenarios.
- Retire legacy standalone Story files and generated Story index artifacts.
- Document the local Dashboard planning-doc convention for future agents.

**Non-Goals:**

- Change application behavior, tests, build configuration, or runtime code.
- Promote `DASH-004` or `DASH-005` to `verified` without Taylor acceptance.
- Add new product capabilities.
- Create optional generated Epic indexes.
- Rewrite private PRD direction.

## Epic Changes

### Create Epic Directory: DASH-E001 Core Markdown Editing Experience

- Proposed directory: `docs/epics/DASH-E001-core-markdown-editing-experience/`
- Proposed file: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Supporting artifacts may later live beside `epic.md` in the same Epic directory.

#### Epic

Users can complete the basic Markdown editing loop in Dashboard while preserving the local directory as the source of truth and keeping writes explicit, scoped, and safe.

#### Story DASH-001: Choose Markdown Directory in UI

As a user, I want to browse for and choose a local directory from the UI, so that Dashboard can surface the Markdown files in that directory without requiring a command-line restart or environment variable edit.

- Status remains `verified`.
- Requirements cover active-directory visibility, modal browsing, invalid-directory recovery, and root-scoped file access.
- `Implemented By`, `Verified By`, and `Verification Gaps` are migrated from the standalone Story file.

#### Story DASH-002: Browse Markdown Files as Directory Tree

As a user, I want the left sidebar file browser to show Markdown files in a directory tree, so that I can understand which directory each file belongs to and expand or collapse directories as I navigate.

- Status remains `verified`.
- Requirements cover directory-first tree display, ordering and expansion, file selection and root changes, and accessible tree controls.
- `Implemented By`, `Verified By`, and `Verification Gaps` are migrated from the standalone Story file.

#### Story DASH-003: Show Note YAML Properties

As a user, when I navigate to a note, I want to see all of its YAML properties in the Dashboard editor properties section, so that I can understand the note's Obsidian metadata without reading the raw frontmatter block first.

- Status remains `verified`.
- Requirements cover ordered YAML property display, empty and invalid frontmatter states, and note-metadata-only display.
- `Implemented By`, `Verified By`, and `Verification Gaps` are migrated from the standalone Story file.

#### Story DASH-004: Toggle Rendered and Raw Markdown

As a user, when I view a note, I want to toggle between a rendered view and a raw Markdown view, so that I can either read the note comfortably or inspect and edit the exact Markdown source.

- Status remains `implemented`.
- Requirements cover mode toggle availability, source-preserving raw mode, draft-aware rendered mode, and mode switching safety/accessibility.
- `Implemented By`, `Verified By`, and `Verification Gaps` are migrated from the standalone Story file.
- Taylor acceptance remains pending.

#### Story DASH-005: Edit and Save Markdown Notes

As a user, I want to open a note in edit mode, edit its Markdown content, and explicitly save my changes, so that I can update local Markdown notes from Dashboard without leaving the app.

- Status remains `implemented`.
- Requirements cover source-preserving editing, explicit save flow, write safety/recovery, and local-only editing.
- `Implemented By`, `Verified By`, and `Verification Gaps` are migrated from the standalone Story file.
- Taylor acceptance remains pending.

### Update Epic: Migration-Era DASH-E001 Flat File

- Target Epic: `docs/epics/DASH-E001-basic-markdown-file-editing.md`
- Change Type: removed / replaced scope

#### Story Changes

- Added: embedded Story sections for `DASH-001` through `DASH-005` in the new Epic file.
- Modified: acceptance criteria become local Requirements and Scenarios.
- Removed: the flat Epic summary and standalone Story file references.

## Epic File Rules

- Stories live inside the Epic `epic.md` file.
- Do not create `docs/stories/` or individual Story files for new SDD work.
- Preserve the Epic directory as the future home for supporting artifacts such as mockups, screenshots, research, or design notes.
- Epics and Stories are durable but revisable; Stories may be renamed, reordered, split, merged, or moved between Epics as the product matures.
- Treat Story moves as explicit Epic changes that name the source Epic, destination Epic, preserved or changed Story ID, and affected Requirements/Scenarios.
- Keep Story IDs stable even when Story titles change or Stories move between Epics.
- Keep Story IDs unique across active Epics in the app.
- Restart Requirement IDs inside each Story: `R1`, `R2`, `R3`.
- Scope Scenario IDs to their Requirement: `R1-S1`, `R1-S2`, `R2-S1`.

## Technical Approach

This is a documentation migration. Create the new Epic directory, write a canonical `epic.md` that embeds the existing Stories, convert each Story's acceptance criteria into concrete Requirements and Scenarios, preserve evidence tables, then remove the legacy flat Epic and standalone Story/index artifacts. Add local guidance to `AGENTS.md` and `README.md` so future agents start from `docs/epics/*/epic.md` and `docs/changes/*`.

## Alternatives Considered

- Option: keep `docs/stories/` for compatibility.
  - Why not: current SDD doctrine treats standalone Story files as migration inputs, and keeping them active would preserve parallel truth.
- Option: generate a new `docs/epics/story-index.json` immediately.
  - Why not: generated indexes are optional and no current generator exists for the new embedded format in this repo. Avoid hand-maintaining a fake generated artifact.
- Option: split `DASH-004` or `DASH-005` into new Epics during migration.
  - Why not: this change is a shape migration. Scope changes should be proposed separately after the current truth is canonical.

## Why This Approach

It removes the process mismatch with the least product risk: the existing IDs and evidence survive, no app behavior changes, and future SDD work has one canonical Epic file instead of parallel Epic and Story documents.

## Implementation Constraints

- Preserve user/work-in-progress dirty docs rather than reverting them.
- Do not edit runtime code, tests, schemas, configuration, generated app artifacts, or behavior.
- Do not mark `DASH-004` or `DASH-005` verified until Taylor accepts them.
- Do not add a hand-maintained generated Story index.

## Verification Strategy

- Confirm no active `docs/stories/` files remain.
- Confirm active Epic truth lives under `docs/epics/*/epic.md`.
- Confirm all five Story IDs are present exactly once in the active Epic file.
- Confirm Requirements use local `R#` IDs and Scenarios use local `R#-S#` IDs.
- Confirm `Implemented By`, `Verified By`, and `Verification Gaps` exist for each Story.
- Confirm `proposal.md`, `design.md`, and `tasks.md` exist in the change folder and reflect apply-ready docs-only scope.

## Decisions

- Preserve `DASH-001` through `DASH-005` Story IDs.
- Preserve `DASH-E001` as the Epic ID.
- Use `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md` as the canonical Epic path.
- Do not create optional generated indexes in this migration.
- Changelog impact is not required because this is internal planning-doc maintenance.

## Risks / Trade-Offs

- Removing `docs/stories/` can break any untracked local tooling that expects standalone Story files. That is acceptable for this migration because the current standard makes embedded Epic Stories canonical.
- The new Requirements and Scenarios are a careful translation of existing acceptance criteria, not new product scope. Future `/sdd-review` may still suggest wording refinements.

## Implementation-Discovery Questions

- None.
