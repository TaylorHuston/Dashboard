# Design: Browser History Note Navigation

## Context

`apps/web/src/App.tsx` currently owns `selectedPath` as React state. Tree, search, and complete-wikilink activation converge on `requestNoteSelection`, which first invokes the autosave coordinator's transition preparation and confirmed-discard fallback. The selected-path effect then reads the note through the opened-root-bound local API and rejects obsolete responses. No code currently calls `pushState`, `replaceState`, or listens for `popstate`, so all notes share `/` and Browser Back returns to the prior page outside Dashboard.

The just-closed UI reconciliation explicitly classified URL-backed Back/Forward behavior as a separate Change. Before this Change, Dashboard had no URL-backed note identity or owned History API adapter. This Change extends the existing navigation and source-lifecycle Stories without reopening that historical Change.

## Goals / Non-Goals

**Goals:**

- Give each selected note a stable, encoded, vault-relative URL identity.
- Make note-opening actions create useful browser history and make Back/Forward restore prior/next notes.
- Restore a valid URL-selected note after reload.
- Apply existing autosave/discard protections to browser-driven source changes.
- Keep rename, root switching, rapid navigation, and async source reads coherent.
- Avoid exposing absolute local paths or broadening browser filesystem authority.

**Non-Goals:**

- A general client router, multi-page application shell, server route, or new HTTP API.
- Absolute filesystem paths, vault-root identifiers, note content, or credentials in URLs.
- History entries for Source/Rendered mode, selection, caret, scroll, panes, search text, dialogs, overlays, or sidebar state.
- Heading/block anchors, same-note anchor navigation, cross-vault links, hosted sharing, or offline navigation without the local Dashboard runtime.
- Changes to the editor architecture, autosave semantics, responsive panes, YAML, Pi, search, or filesystem authority.

## Planning Interview / Story Refinement

- Scope boundary reviewed: URL-backed selected-note navigation only; other workbench state remains ephemeral or governed by existing persistence.
- User decisions: Browser Back and Forward should work as expected, probably by including the full note link in the URL.
- Assumptions: "full link" means the complete vault-relative Markdown path, encoded in a query parameter; exposing a machine-local absolute path would be unnecessary and privacy-sensitive.
- Deferred scope: anchors, cross-vault identity, shareable hosted URLs, and general routing.
- Story boundaries challenged: a new routing Story would describe an implementation mechanism. `DASH-002` already owns selecting and navigating notes, while `DASH-005`, `DASH-006`, and `DASH-001` own the affected lifecycle edges.
- Requirements refined: direct URL restoration, push/replace semantics, Back/Forward, invalid URL recovery, guard cancellation/replay, rename, root switch, rapid navigation, and privacy.
- Scenario gaps considered: no note, same-note selection, URL encoding, deleted/missing note, unsafe traversal input, in-flight autosave, read-only/failed/conflicted draft, late reads, rapid Back/Forward, rename, and directory switch.
- Open questions that block implementation: none.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: modified scope

#### Story Changes

- Added: no Story.
- Modified: `DASH-002`, `DASH-005`, `DASH-006`, and `DASH-001` Requirements/Scenarios, implementation maps, verification maps, and gaps.
- Removed: no accepted capability.

#### Planned Observable Truth

##### DASH-002 Requirement R3: URL-Backed File Selection And Root Changes

The system SHALL keep the selected Markdown note represented by an encoded vault-relative URL path, create history for successful transitions to different notes, restore valid URL selection, and clear stale selection when the active root changes.

- `R3-S1`: selecting a different note from the tree loads it and pushes one history entry containing its encoded vault-relative path.
- `R3-S2`: selecting a different note from search or a resolved Rendered wikilink uses the same URL/history behavior as tree selection.
- `R3-S3`: Browser Back or Forward restores the corresponding Dashboard note and URL while a Dashboard-owned note entry exists.
- `R3-S4`: loading or reloading a URL with a valid note path restores that exact inventory note after the root and note list are ready.
- `R3-S5`: an absent, malformed, unsafe, missing, or non-inventory note path fails closed, does not request an arbitrary file, and canonicalizes the first loaded inventory note when one exists or the no-note state when it does not. An inventory-valid destination whose read later fails is replaced with the canonical no-note/error state rather than leaving a stale note URL.
- `R3-S6`: selecting the already active note does not create a duplicate history entry; navigating beyond Dashboard-owned history retains normal browser behavior.
- `R3-S7`: changing the active root clears/replaces note URL state before resolving notes under the new inventory, so a relative path from the old root cannot be redirected to a same-path note in the new root.
- `R3-S8`: URL state contains only the encoded vault-relative Markdown path and does not expose the absolute active root or note content.

##### DASH-005 Requirement R3: Browser-History Draft Safety

- Revise `R3-S3` to include Browser Back/Forward alongside tree, search, and wikilink source transitions.
- Add a Scenario stating that an eligible dirty source flushes and waits before the requested history transition commits.
- Add a Scenario stating that blocked transitions restore the currently active owned history entry while the discard dialog is open; Keep Editing leaves source and forward/back stacks coherent, while confirmed discard replays the original requested history delta exactly once.
- Extend `R3-S9` so rapid or superseded Back/Forward reads cannot project a stale source, URL, draft, version, title, YAML, or Pi context.

##### DASH-006 Requirement R3: Rename URL Coherence

- Add a Scenario stating that a successful rename replaces the current history entry with the new encoded path and does not append a stale old-path entry; failed/canceled rename leaves URL and history unchanged.

##### DASH-001 Requirement R2/R3: Root-Switch URL Coherence

- Extend successful root switching and failure recovery so a confirmed switch canonicalizes note URL identity for the new root, while cancel/failure preserves the original root, note, and URL.

#### Implemented By

Implemented by `apps/web/src/browserHistory.ts` for URL resolution and the owned-entry state machine, and by `apps/web/src/App.tsx` for inventory-bound initialization, shared selection commands, guarded pop restoration/replay, rename replacement, and opaque root-epoch isolation.

#### Verified By

Verified by `apps/web/src/browserHistory.test.ts` for URL/state/controller invariants and `tests/e2e/dashboard-fixture.spec.ts` for native Back/Forward, deep-link/reload, unsafe-input recovery, same-note de-duplication, entry-point URL parity, guarded replay, in-flight autosave, root isolation, and rename replacement. Broad unit, typecheck, build, Storybook, read-only/write browser, audit, diff, and scoped SDD gates pass; owner manual confirmation remains pending.

#### Verification Gaps

- Implementation and verification are pending.
- Owner manual confirmation is pending for real Back/Forward feel, deep-link reload, discard cancellation/replay, and desktop/intermediate/mobile entry points.

#### Supersedes / Reconciles

- Earlier wording that selected-note state comes only from tree/search/wikilink selection is broadened to include URL initialization and browser history.
- `DASH-005 R3-S3/R3-S9` evidence must be rewritten to distinguish browser-history guard and race proof from existing source-transition proof.
- `DASH-006 R3` and `DASH-001 R2/R3` must explicitly describe URL replacement behavior.
- The closed `2026-07-14-ui-cleanup-and-reconciliation` record remains historical and unchanged; its deferred browser-history note becomes the provenance for this Change rather than stale implementation truth.
- Manual confirmation status updates expected: new Change remains `pending user` until the implemented browser workflow is confirmed.

## Technical Options

### Option 1: Native History API With A Note Query Parameter

- Summary: encode the vault-relative note path in `?note=...`; use `pushState`, `replaceState`, `popstate`, and Dashboard-owned entry metadata.
- User impact: conventional URLs, reload restoration, and native Back/Forward behavior.
- Implementation complexity: moderate because guarded pop navigation needs an explicit restore/replay state machine.
- Reversibility: high; browser-local adapter can be removed without changing server contracts or stored data.
- Client surfaces: App selected-note lifecycle plus a focused URL/history helper.
- API / contract shape: no HTTP change; a documented browser URL convention and internal `history.state` schema.
- Frontend/backend boundary: browser owns navigation state; server continues validating all note reads against the opened root.
- Data / schema impact: none.
- Auth / security impact: validate decoded paths against the loaded inventory and expose no absolute root or content.
- Testability: pure helper tests plus deterministic Playwright Back/Forward and reload.
- Operational risk: incorrect pop cancellation can corrupt history or loop; owned entry indices and replay suppression bound the risk.
- Fit with project conventions: strong; minimal dependency and parent-owned navigation.

### Option 2: Hash-Based Note URLs

- Summary: store the encoded note path after `#` and listen for `hashchange`.
- User impact: Back/Forward and reload can work, but the URL conflates note identity with future same-note anchors.
- Implementation complexity: similar guard/replay complexity.
- Reversibility: high.
- Client surfaces: same as Option 1.
- API / contract shape: no HTTP change.
- Frontend/backend boundary: unchanged.
- Data / schema impact: none.
- Auth / security impact: same validation requirement.
- Testability: good.
- Operational risk: anchor semantics become harder to add cleanly later.
- Fit with project conventions: acceptable but weaker URL semantics.

### Option 3: Add A Client Router

- Summary: introduce React Router or an equivalent and model note selection as a route.
- User impact: could support future pages, but provides no immediate benefit beyond the selected note.
- Implementation complexity: highest; expands App composition, tests, dependencies, and deployment fallback concerns.
- Reversibility: lower because routing tends to spread through components.
- Client surfaces: broad workbench shell changes.
- API / contract shape: potentially requires Vite/server fallback routing.
- Frontend/backend boundary: risk of unnecessary server coupling.
- Data / schema impact: none.
- Auth / security impact: same path validation requirement.
- Testability: good but with more setup.
- Operational risk: unnecessary structural churn.
- Fit with project conventions: weak for the current single-route need.

## Selected Approach

Use Option 1. Introduce a small framework-free browser-history adapter that parses and serializes one `note` query parameter, validates decoded candidates through exact membership in the loaded Markdown inventory, and records Dashboard-owned history metadata with a stable entry key, monotonic index, session identifier, and opaque root epoch. The epoch contains no root path and rotates only after a successful root switch.

User-requested transitions to a different note first pass the existing draft-transition coordinator. After transition approval, Dashboard pushes the destination URL and selects the source. Initial/default resolution, invalid URL canonicalization, successful rename, and root changes replace the current entry rather than adding navigation noise. No note read occurs solely because a decoded string resembles a path; the candidate must match the current loaded inventory.

`popstate` is modeled as a transition request, not an immediate source replacement. Because the browser changes URL first, Dashboard synchronously starts a suppressed restoration to the current owned entry before awaiting autosave transition preparation. A successful flush or confirmed discard replays the originally requested delta once; Keep Editing stays on the restored source and preserves the native forward/back stack. Suppression matches the expected entry identity/index rather than using a global boolean, and a newer external pop intent supersedes an older pending intent. An entry from a prior opaque root epoch is never resolved against the current inventory; it is canonicalized to the current root's no-note state without issuing a note read so a same-relative-path note cannot be rebound across roots.

The browser URL never includes `summary.vaultRoot`, an absolute path, note content, or source version. Existing server-side root/path confinement remains authoritative.

## Experience Design

- Applicability: existing product conventions are sufficient; no separate `/sdd-design` pass is required.
- Confirmed direction: use native browser controls and the existing discard dialog/status behavior; add no new in-app navigation chrome.
- User confirmation: the user explicitly requested expected Back/Forward behavior and URL-backed file identity.
- Reference artifacts: current Dashboard workbench and its existing tree/search/wikilink source transitions.

### User Flow And Information Architecture

Opening a note changes the URL. Back returns to the preceding opened note; Forward restores the next note. Reload restores the note named in the URL. The visible workbench structure does not change.

### Responsive Composition

Behavior is viewport-independent. Tree, search, and wikilink actions retain their existing desktop, intermediate-overlay, and mobile-drawer close/focus behavior.

### Component And State Contract

The parent App owns URL/history synchronization and injects no browser authority into CodeMirror. Existing selected-note loading, autosave, title, YAML, and Pi projections follow the adopted source identity.

### Accessibility And Interaction

Native browser controls need no duplicate buttons. Back/Forward does not deliberately move focus solely because history changed; existing source-loading behavior and accepted tree/search/wikilink mobile close behavior remain authoritative. The discard dialog retains its focus trap, Escape/Keep Editing cancellation, and explicit Discard action.

### Visual Direction

No visual redesign or new controls.

### Open Design Questions

None.

## Client And API Boundary

- Current clients: the local Vite browser workbench.
- Plausible future clients: none affected; history is browser-specific state.
- Reusable product capabilities: canonical vault-relative note identity and existing guarded source transitions.
- API or typed contract: no HTTP change; define a narrow typed internal URL/history-state contract.
- OpenAPI plan, if HTTP-facing: not applicable.
- Backend platform exposed directly to clients?: no; existing local API remains the only filesystem boundary.
- Client-specific presentation or local state: URL, `history.state`, pending pop intent, and replay/restoration suppression.
- Rationale: browser history is client-local orchestration, while note existence and content authority remain in the loaded inventory and confined local API.

## Alternatives Considered

- Option: store the absolute file path in the URL.
  - Why not: it leaks private machine/root information, is unnecessary for selection, and weakens root-bound identity.
- Option: push history before autosave/guard approval.
  - Why not: failed or canceled transitions would leave URL and source inconsistent and create avoidable repair work.
- Option: cancel pop navigation by pushing the old note again.
  - Why not: it destroys or distorts the Forward stack. Owned indices allow restoration and exact replay instead.
- Option: use only `replaceState`.
  - Why not: reload would work but Back/Forward would still have no note trail.

## Why This Approach

It delivers the requested browser behavior with the smallest architectural surface, reuses Dashboard's strongest lifecycle protections, and keeps private filesystem identity out of the URL. The owned-index restore/replay model addresses the non-obvious fact that `popstate` fires after the browser changes entries without trapping normal history beyond Dashboard-owned note transitions.

## ADRs

- Required: no.
- ADR path: not applicable.
- Decision summary: use a browser-local query parameter and native History API adapter for selected-note state.
- Reconsider when: Dashboard gains multiple true routes, hosted/shareable URLs, cross-vault identities, or same-note anchor navigation.

## Implementation Constraints

- Preserve the exact existing source-transition policy and opened-root/sourceIdentity isolation.
- Validate URL paths by exact membership in the current note inventory before reading; do not rely on string normalization alone.
- Encode/decode Unicode, spaces, `#`, `?`, `%`, and nested separators without lossy round trips.
- Do not create duplicate entries for the current note or history entries for failed/canceled transitions.
- Do not intercept navigation beyond Dashboard-owned entries.
- Successful rename uses replace semantics; successful active-root replacement rotates an opaque root epoch and clears stale note identity before new-root resolution. Failed or canceled root changes preserve the existing epoch and URL.
- Keep history and pending-intent objects free of note bodies, versions, absolute roots, and other sensitive state.
- Do not add a routing dependency unless implementation evidence invalidates the selected option and triggers replan.

## Verification Strategy

- Focused automated tests: parse/serialize/canonicalize helpers; safe inventory resolution; push/replace decisions; owned index deltas; restore/replay suppression; same-note and malformed input; rapid/superseded intent handling.
- Broad supporting gates: `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:storybook`, `pnpm build-storybook`, `git diff --check`, and scoped `sdd validate`.
- Deterministic E2E: tree/search/wikilink URL updates; Back then Forward; reload/deep link; Unicode/reserved-character nested path; invalid/missing/traversal URL; same-note de-duplication; dirty writable flush; blocked Keep Editing; confirmed discard replay; late/rapid history reads; successful/failed rename; successful/canceled/failed root switch; read-only mode; and one intermediate/mobile entry-point case.
- Live-provider or external-service playtests: not applicable.
- Manual UI confirmation: open three notes through mixed entry points, traverse Back/Forward, reload a note URL, exercise Keep Editing and Discard with a blocked draft, rename the active note, and verify normal browser departure at the outer history boundary.
- Debug/log inspection: use request counts and source identities in deterministic tests; do not log private absolute paths or note bodies.

## Decisions

- Use `?note=<encoded-vault-relative-path>` as the planned canonical URL shape.
- Use native History API, not a router or hash route.
- Validate candidates through exact current-inventory membership.
- Push only successful transitions to a different note; replace for initialization, canonicalization, rename, and root changes.
- Restore/replay blocked pop transitions with owned indices rather than push-on-cancel.

## Risks / Trade-Offs

- History restoration is a small state machine with loop risk; pure controller tests and deterministic E2E are mandatory.
- A copied local URL is meaningful only when Dashboard is running against a compatible active root; it is not a portable share link.
- A note deleted after its history entry was created may be revisited later; the invalid/missing recovery path must canonicalize safely without arbitrary reads.
- Browser unload still cannot reliably await asynchronous autosave; this Change improves in-app history transitions but does not remove the existing unload limitation.
