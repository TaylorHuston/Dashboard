# Architecture

Dashboard is a local-first web workbench for Markdown directories, including Obsidian vaults. It runs as a Vite React UI plus a local Node API that reads, indexes, and can safely write Markdown files under a configured directory root.

## System Boundaries

- `apps/web`: Vite React UI with one source-preserving CodeMirror editor, file tree, properties, and local API client calls.
- `apps/server`: local Node HTTP API for directory browsing, Markdown note reads/writes, root switching, indexed search, summary data, and Dashboard app state.
- `packages/vault-core`: path safety, Markdown note access, YAML parsing, file tree helpers, local index/search logic, and shared vault/domain logic.
- `.dashboard/`: Dashboard-owned app configuration and rebuildable local SQLite index under the active Markdown root.
- `test/fixtures/`: safe fixture roots for automated tests.

## Source Of Truth

- Markdown files in the active directory are the source of truth for note content.
- `.dashboard/config.json` is Dashboard-owned local app configuration.
- `.dashboard/index.sqlite` is disposable derived catalog and search state and must be rebuildable from Markdown files.
- `.obsidian/` belongs to Obsidian, not Dashboard.

## Data Flow

1. The browser UI requests directory, note, summary, or app-state data from the local API.
2. The server validates and confines requested paths to the active root.
3. Shared logic in `packages/vault-core` reads, parses, version-checks, atomically writes, renames, indexes, searches, or summarizes Markdown files.
4. Dashboard-owned state is stored under `.dashboard/`.
5. The UI renders local state without receiving unrestricted filesystem access.

## Important Boundaries

- Keep privileged filesystem operations in `apps/server` or `packages/vault-core`; the browser UI should call local API endpoints.
- Validate and confine all paths before reading, writing, renaming, indexing, or switching roots.
- Preserve Markdown, YAML frontmatter, wiki links, embeds, Dataview blocks, and Tasks syntax.
- Keep Source and Rendered as presentation modes over the same exact persistent CodeMirror document; Rendered is source-preserving Live Preview, and filesystem and HTTP authority remain outside the editor component.
- Configure GFM table parsing through the editor's shared Markdown parser extensions and derive accepted rows, delimiters, and alignment from parser-owned `Table` nodes. Within an accepted bounded row, derive logical cells with a Dashboard-aware scan that ignores escaped pipes and complete-wikilink alias pipes because Lezer's block parser splits those before inline extensions run. Keep projection bounded to visible parsed ranges, refresh it as the background parser or editor focus advances, reveal exact source for focused active rows, restore readable presentation on editor blur, and leave malformed, unsupported, or over-budget table-like text literal rather than introducing a second document renderer or general inferred table grammar.
- Compose supported inline Markdown and complete-note wikilinks inside a non-atomic source-backed row widget without changing their source or authority boundaries. The widget, not CodeMirror's `.cm-line`, owns the row grid and disappears whenever the caret or selection enters that row. Wide tables may overflow only inside the CodeMirror scroller; they must not widen the centered 800px document measure or the surrounding workbench.
- Parse complete note wikilinks only within bounded visible-line presentation work. Resolve them in the parent against the loaded note inventory, inject only resolution/navigation callbacks into CodeMirror, and route the resolved inventory path through the existing guarded source transition; the editor must never guess a path or gain API/filesystem authority.
- Keep browser note history in a framework-free client adapter: URLs contain only an encoded vault-relative path, candidates must match the loaded note inventory exactly before reads, and opaque session/root epochs plus entry indices coordinate native Back/Forward restoration and guarded replay without exposing the absolute root or moving filesystem authority into the browser. Retain the last loaded root only in tab-scoped session state so reload can reject stale prior-root URL identity before any note read, and use native `beforeunload` confirmation only while the exact draft is dirty at the outer history boundary.
- Keep the parent-owned autosave coordinator framework-free: debounce eligible edits for about 750ms, capture source identity/opened root/path/version/content/generation per request, allow one in-flight write per source, queue newer generations, and pause for explicit Retry or conflict Reload recovery.
- Require the opened root and source version for note autosaves and title renames, serialize Dashboard save/rename operations by path, and compare the version under the accepted source-path lock so ordinary external edits or another tab's root switch produce a recoverable conflict instead of redirecting or silently rebasing a mutation.
- Preserve loaded line separators outside edited ranges; newly inserted line breaks follow the adjacent source separator so ordinary edits do not normalize CRLF, CR, or mixed-line-ending notes.
- Require the browser's opened root on Pi prompt requests, reject stale-root prompts before agent or provider work begins, and bind selected-note reads, index search, and the provider session to one immutable request root.
- Keep read-only mode authoritative for every write path.
- Do not treat `.dashboard/index.sqlite` as canonical note content.

## Related Docs

- `docs/data-model.md`
- `docs/testing.md`
- `docs/style-guide.md`
- `docs/epics/`
