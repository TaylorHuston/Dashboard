# Proposal: Indexed Search UI

## Why

Dashboard now maintains a current, disposable SQLite catalog of Markdown files under `.dashboard/index.sqlite`, but the UI still depends on browsing the directory tree to find notes. Once a real vault has thousands of notes, tree browsing alone is too slow for common lookup work. The next useful index-backed capability is a local search surface that can quickly find notes by title, path, and body text without making SQLite canonical.

## What Changes

Add a fast local search workflow to Dashboard:

- Extend the derived index with rebuildable full-text search data for Markdown note titles, paths, and body content.
- Expose a local API for querying the active root's index.
- Add a search input/results surface to the web UI that opens matching notes through the existing note-read path and unsaved-draft guard.
- Keep `.dashboard/index.sqlite` disposable and rebuildable from Markdown files.

## Epic Actions

### New Epic Directories

- None proposed.

### Existing Epic Directory Updates

- Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.

## Epic Story Changes

- Add `DASH-009: Search Indexed Markdown Files` to `DASH-E001`.
- Move search out of the Epic's Deferred Scope only for local indexed note search by title, path, and Markdown body content.
- Keep saved queries, backlinks, outgoing links, unresolved links, semantic search, embeddings, relation-aware discovery, and advanced query syntax deferred.

## Change Folder

- Active location: `docs/changes/2026-07-01-indexed-search-ui/`
- Closed location: `docs/changes/closed/2026-07-01-indexed-search-ui/`

## Impact

- Product: users can find notes quickly from the Dashboard UI instead of navigating the tree manually.
- Code: requires vault-core index/search functions, a server search endpoint, web UI search state/results, and tests across those layers.
- Tests: requires focused vault-core search tests, server API tests, and browser/E2E coverage for search result selection and empty/error states.
- Docs: requires Epic Story updates, README feature documentation, and changelog entry.
- ADRs: no new ADR proposed; this change follows the accepted rule that SQLite is disposable derived state and Markdown/plaintext files are the source of truth.

## Changelog Impact

- Required: yes
- Category: Added
- Public summary: Add local indexed Markdown search in the Dashboard UI.

## Open Questions

- Should the first UI search be limited to the left sidebar, or should implementation also add a keyboard-focused command/search palette? The proposed MVP is sidebar search only, with command palette deferred unless Taylor asks to include it.
- Should search snippets include raw Markdown body excerpts in the first implementation? The proposed behavior includes short local snippets when available, but does not require rich highlighting or rendered Markdown snippets.
