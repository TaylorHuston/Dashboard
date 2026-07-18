# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog 1.1.0.

## [Unreleased]

### Added

- Add URL-backed selected-note navigation with reload restoration and native Browser Back/Forward history across tree, search, and Rendered wikilink entry points.
- Add local note rename from the editor title and improve long note-name handling.
- Store Dashboard-owned local app configuration and the SQLite index database under `.dashboard/` at the active Markdown directory root.
- Keep the local `.dashboard/index.sqlite` Markdown file catalog current for creates, edits, deletes, moves, and renames while preserving Markdown files as the source of truth.
- Add sidebar search for indexed Markdown titles, paths, and body text using the disposable local SQLite index.
- Add optional `core.pi-chat` Core Plugin with a right-sidebar chat panel, config-backed enablement, an opt-in live Pi SDK adapter, and Dashboard-mediated read-only selected-note/index context.
- Add resizable and collapsible left and right workbench sidebars with root-scoped layout persistence.

### Changed

- Align repeated actions and fields on a Dashboard-owned semantic control foundation with clearer pending, disabled, invalid, focus, touch, loading, and failure states while preserving the existing workbench workflows.
- Keep the editor primary at responsive widths: use independent left Files and right Context slideouts from 761-1120px, then a full-width left-sliding `Files` / `Context` drawer on mobile.
- Reconcile Dashboard's dark workbench palette, typography, controls, icons, focus, motion, component states, and 320px default sidebars while preserving existing workflows and desktop composition.
- Remove routine pane, section, property-row, transcript, and dialog borders in favor of spacing and surface contrast while retaining semantic control and state boundaries.
- Expand the centered Markdown editing surface to 800px including its line-number gutter on sufficiently wide desktop layouts.
- Keep sidebar toggles anchored during collapse and expansion, use panel-specific open/close icons, and add reduced-motion-safe pane transitions without slowing pointer resizing.
- Present sidebar toggles as larger 20px ghost icons without persistent borders or filled button chrome.
- Replace custom note markers, directory type abbreviations, Pi send text, and redundant dialog-close text with accessible Lucide icons.
- Replace file-tree disclosure chevrons with closed and open folder icons while preserving the existing expand/collapse behavior.
- Present one source-preserving CodeMirror editor in Source or Rendered mode, default to Rendered, reveal exact syntax on active lines, and match the reconciled editor typography, gutter, spacing, list, code, and control geometry.
- Present valid GFM pipe tables as aligned rows in Rendered while preserving exact Markdown source, active-row syntax reveal, literal fallback, and editor-local overflow.
- Open complete note wikilinks from Rendered by pointer or keyboard when their target resolves exactly or uniquely, while retaining exact source and the existing autosave/discard protections.
- Autosave Markdown after a short pause, flush immediately with `Cmd+S` / `Ctrl+S`, queue edits made during an in-flight save, and retain local drafts with explicit Retry or conflict Reload recovery.
- Move active-directory controls into a Settings modal and expose the local Dashboard index database path.
- Refine Dashboard workbench density, sidebar icons, mobile touch targets, and selected-note title scale.

### Deprecated

### Removed

### Fixed

- Restore readable Markdown presentation when focus leaves the editor while retaining the caret, selection, and exact source.
- Render escaped table pipes as literal pipes in Rendered while retaining their exact Markdown source.
- Preserve escaped-pipe backslash parity, prevent collapsed table delimiter line numbers from overlapping visible rows, and reject stale prior-root note identity after a full reload.
- Protect dirty drafts with native browser confirmation when Back would leave Dashboard rather than traverse another Dashboard-owned note.
- Keep Browser Back/Forward behind the same autosave and confirmed-discard protections as other note transitions, and prevent old-root history entries from rebinding same-relative-path notes after a directory switch.
- Keep Dashboard startup responsive while ensuring the first writable search waits for a current index.
- Remove stale old-casing search rows after case-only note renames and keep watcher refreshes bound to their originating directory.
- Restore nested-note URL identity on Windows by normalizing inventory paths to forward slashes.
- Abort Pi streaming when the client disconnects and reserve live SDK runs before asynchronous setup so prompts cannot overlap.
- Reject delayed sidebar-layout writes from a previously active directory instead of redirecting them into the current one.
- Prevent stale tabs from redirecting note autosaves or title renames into a newly active directory, and keep closed responsive scrims out of the accessibility tree.
- Prevent an externally changed note from being renamed with a stale source version or silently overwritten by a later autosave.
- Resolve complete-note wikilinks consistently when the target file uses an uppercase `.MD` extension.
- Serialize directory switches with root-scoped note, plugin, and layout mutations so accepted work completes against one directory or fails closed, and return portable slash-normalized nested rename paths.
- Reconcile same-size Markdown edits even when external tools restore the prior timestamp, and recognize CR-only YAML frontmatter without rewriting source content.
- Abort and clear active Pi output when the plugin is disabled, retain aborted-run ownership until settlement, and require current reconciled search context before provider setup.
- Keep read-only search fully non-persistent with an ephemeral in-memory index, and serialize Pi prompt admission with plugin disablement and directory switches.

### Security

- Replace the machine-local startup vault fallback with the read-only repository fixture so unset configuration cannot target or write to a private developer vault.
- Block Dashboard app-configuration writes while the local server is in read-only mode.
- Bind search and Core Plugin configuration requests to their originating directory so concurrent root changes cannot redirect private snippets or config writes.
- Disable Pi project extensions, skills, templates, themes, context files, and all SDK tools; only Dashboard-built prompt context reaches the provider.
- Abort and generation-isolate Pi streams across client disconnects and directory changes, clearing old-root transcript state before adopting a new root.
- Reject stale-tab Pi prompts before selected-note or indexed-search context from a different active directory can reach the configured provider.
- Fail Pi provider setup when current root-bound index context cannot be reconciled instead of silently continuing with stale or missing search context.
