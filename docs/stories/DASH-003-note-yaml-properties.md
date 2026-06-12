---
id: DASH-003
status: in_progress
created: 2026-06-12
modified: 2026-06-12
last_verified:
---

# Show Note YAML Properties

## Story

As a user,
when I navigate to a note,
I want to see all of its YAML properties in the Dashboard editor properties section,
so that I can understand the note's Obsidian metadata without reading the raw frontmatter block first.

## Acceptance Criteria

- When the selected Markdown note has a YAML frontmatter block, the Properties section lists every top-level YAML property from that block.
- Property names are shown exactly as they appear in the YAML frontmatter.
- Property values render in a readable form for common YAML values, including strings, numbers, booleans, dates, nulls, arrays, and nested objects.
- Properties appear in the same order as the YAML frontmatter so the panel matches the note's source.
- Navigating to a different note replaces the Properties section with that note's YAML properties and does not leave stale properties from the previous note.
- Notes without YAML frontmatter show a clear empty state in the Properties section.
- Invalid or unsupported YAML frontmatter does not prevent the note from opening; the Properties section shows a clear parsing error while the editor still shows the raw Markdown.
- The Properties section distinguishes note YAML properties from Dashboard app state such as save status, read/write mode, relative path, and filesystem updated time.
- YAML property display is local-only and does not send note metadata to any external service.

## Planned By

| Path | Role | Recheck Trigger |
|---|---|---|
| `TBD` | TBD | No remaining planned implementation files are known. |

## Implemented By

| Path | Role | Recheck Trigger |
|---|---|---|
| `packages/vault-core/src/index.ts` | Primary | Parses leading Markdown YAML frontmatter into ordered property entries and returns non-blocking parse errors from `readMarkdownNote`. Recheck when note reading, frontmatter parsing, YAML value normalization, or parse-error behavior changes. |
| `packages/vault-core/package.json` | Supporting | Declares the `yaml` parser dependency used by frontmatter parsing. Recheck when parser dependency choices or package boundaries change. |
| `apps/server/src/http.ts` | Supporting | `GET /api/notes/read` returns the extended `MarkdownNote` response from vault-core. Recheck when the note-read API response shape changes. |
| `apps/web/src/App.tsx` | Primary | Renders selected note YAML properties, empty state, parse-error state, value formatting, and separate app metadata in the Properties panel. Recheck when selected note state or the Properties panel changes. |
| `apps/web/src/styles.css` | Supporting | Styles grouped note YAML properties, app metadata, wrapped values, empty states, and parse-error states. Recheck when the right sidebar or Properties panel layout changes. |
| `test/fixtures/vault/Broken-YAML.md` | Fixture support | Provides invalid frontmatter for local browser/manual verification. Recheck when fixture-backed Properties panel scenarios change. |

## Planned Verification

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Manual | `/` - select notes with YAML frontmatter, no frontmatter, and invalid frontmatter | The Properties section updates on navigation, shows all note YAML properties, handles empty and error states, and keeps the editor usable. | Planned |

## Verified By

| Type | Test / Scenario | Proves | Status |
|---|---|---|---|
| Automated | `packages/vault-core/src/index.test.ts` - `returns ordered YAML properties when reading a Markdown note` | Note reads return raw content plus ordered YAML properties with exact key spelling and common value types including string, quoted string, boolean, number, null, arrays, nested objects, and inline objects. | Passing |
| Automated | `packages/vault-core/src/index.test.ts` - `returns an empty YAML property list for notes without frontmatter or with empty frontmatter` | Notes without frontmatter and notes with empty frontmatter return explicit empty YAML property state without parse errors. | Passing |
| Automated | `packages/vault-core/src/index.test.ts` - `reports invalid YAML frontmatter without throwing` | Invalid YAML frontmatter returns a parse error and does not block Markdown content reads. | Passing |
| Automated | `packages/vault-core/src/index.test.ts` - `reports missing frontmatter closing delimiters without parsing body delimiters` | Missing closing delimiters produce a parse error, and later Markdown body `---` blocks are not treated as frontmatter. | Passing |
| Automated | `apps/server/src/http.test.ts` - `returns YAML properties and parse errors when reading notes` | `GET /api/notes/read` returns parsed YAML property data and parse-error metadata in the note response. | Passing |
| Manual API smoke | `GET /api/notes/read?path=Dashboard.md`, `Today.md`, and `Broken-YAML.md` against fixture dev server | Fixture-backed local API returns YAML rows, explicit empty properties, and parse-error metadata for the three UI states without touching the real vault. | Passing |

## Verification Gaps

- Browser automation was unavailable in the current session after the in-app browser plugin refreshed and reported `Browser is not available: iab`. UI behavior still needs browser verification for selected-note navigation, visible YAML rows, empty state, parse-error state, value wrapping, and app metadata separation.

## Notes

- Planning signal: `backend_developer` for parsing frontmatter safely inside local Markdown note reads and exposing structured metadata through the local API.
- Planning signal: `frontend_developer` for Properties panel rendering, empty/error states, and separating note metadata from Dashboard app state.
- Planning signal: `test_engineer` for parser fixtures, API response coverage, and browser verification of note navigation updates.
- This story should preserve raw Markdown content exactly; displaying YAML properties must not rewrite frontmatter.
- Implementation note: selected note YAML properties are returned by the local note-read API and rendered separately from Dashboard app metadata in the right sidebar.
- `promotion_pending: implemented` - code and API verification support the current acceptance criteria, but browser-level UI verification remains pending before verified promotion.
