# Design: Resizable Collapsible Sidebars

## Context

Dashboard currently renders a fixed desktop grid in `apps/web/src/styles.css`:

```css
.app-shell {
  grid-template-columns: 270px minmax(0, 1fr) 300px;
}
```

The left sidebar owns file browsing, search, refresh, and Settings access. The right sidebar owns note YAML Properties and optional plugin panels such as Pi Chat. This matches the shared workbench guidance, but fixed widths make the shell less ergonomic as users move between navigation-heavy, writing-heavy, and context-heavy tasks.

## Goals / Non-Goals

**Goals:**

- Let users resize the left and right desktop sidebars within safe min/max bounds.
- Let users collapse and expand the left and right sidebars independently.
- Preserve the last useful sidebar widths and collapsed states across reloads for the active Dashboard app state.
- Keep the center editor usable and non-overlapping while sidebars resize or collapse.
- Keep controls keyboard-accessible and screen-reader-discernible.

**Non-Goals:**

- Rebuild the shell as a full workspace/tab manager.
- Add mobile drawers, route-level pane navigation, or mobile-specific layout controls.
- Change note browsing, search, editing, saving, Settings, Properties, or Pi chat product behavior.
- Expose layout customization to plugins.
- Create a new ADR for ordinary UI shell behavior.

## Planning Interview / Story Refinement

- Scope boundary reviewed: this is a single workbench-shell Story in the existing core editing Epic, not a broader workspace manager.
- User decisions: the user asked for resize and collapse/expand on both sidebars.
- Assumptions:
  - Persist layout state under `.dashboard/config.json` with safe defaults and clamping.
  - Responsive breakpoints may still hide the right sidebar on narrow viewports.
  - Collapse does not disable feature state; it only hides the pane until expanded.
- Deferred scope:
  - Layout presets, command-palette layout actions, multi-editor splits, dockable panels, plugin pane APIs, and mobile drawers.
- Story boundaries challenged:
  - A Story that only says "resize handles" would be too UI-task-specific. The accepted Story is "Adjustable Workbench Sidebars" because the user value is controlling the editing workspace.
  - This belongs in `DASH-E001` because it changes the core note browsing/editor/properties shell that enables the basic Markdown editing loop.
- Requirements refined:
  - Resize behavior, collapse/expand behavior, persistence/recovery, and accessibility/responsive safety are separate observable Requirements.
- Scenario gaps considered:
  - Clamp/recovery for invalid persisted config.
  - Independent left/right collapsed states.
  - Right sidebar hidden by responsive media query.
  - Keyboard and assistive-technology controls.
  - Editor overflow and minimum usable width.
- Open questions that block implementation:
  - None. The icon-rail versus edge-control presentation can be resolved during implementation and manual UI confirmation without changing the behavioral contract.

## Epic Changes

### Update Epic: DASH-E001 Core Markdown Editing Experience

- Target Epic: `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`
- Change Type: added and modified scope

#### Story Changes

- Added:
  - `DASH-012: Adjustable Workbench Sidebars`
- Modified:
  - `DASH-002`: clarify that the file browser tree is available when the left sidebar is expanded and is not reset by resizing/collapsing.
  - `DASH-003`: clarify that Properties remains the right-sidebar content when the right sidebar is expanded.
  - `DASH-010`: clarify Settings remains reachable when the left sidebar is collapsed.
  - `DASH-011`: clarify Pi Chat remains below Properties when the right sidebar is expanded and enabled, while responsive or user-driven collapse may hide the panel temporarily.
- Removed:
  - None.

#### Story DASH-012: Adjustable Workbench Sidebars

As a Markdown knowledge-base maintainer, I want to resize and collapse the navigation and context sidebars, so that I can balance browsing, editing, and note context space for the task I am doing.

##### Requirement R1: Sidebar Resize

The system SHALL let the user resize both desktop sidebars within safe width limits while preserving a usable editor area.

###### Scenario R1-S1: Resize Left Sidebar

- WHEN the user drags the left sidebar resize handle on a desktop-width viewport
- THEN the file browser width changes within the allowed minimum and maximum
- AND the editor area adjusts without horizontal overflow.

###### Scenario R1-S2: Resize Right Sidebar

- WHEN the user drags the right sidebar resize handle on a desktop-width viewport
- THEN the Properties/plugin sidebar width changes within the allowed minimum and maximum
- AND the editor area adjusts without covering the right sidebar.

###### Scenario R1-S3: Resize Clamps To Safe Bounds

- WHEN a drag would make a sidebar too narrow, too wide, or leave the editor below its minimum usable width
- THEN Dashboard clamps the layout to safe bounds
- AND no text, controls, or editor surface overlap incoherently.

##### Requirement R2: Collapse And Expand

The system SHALL let the user collapse and expand the left and right sidebars independently.

###### Scenario R2-S1: Collapse Left Sidebar

- WHEN the user collapses the left sidebar
- THEN the file browser/search content is hidden
- AND the editor expands into the freed space
- AND an accessible control remains available to expand the sidebar again.

###### Scenario R2-S2: Collapse Right Sidebar

- WHEN the user collapses the right sidebar
- THEN Properties and enabled plugin panels are hidden
- AND the editor expands into the freed space
- AND an accessible control remains available to expand the sidebar again.

###### Scenario R2-S3: Expand Restores Useful Width

- WHEN the user expands a collapsed sidebar
- THEN Dashboard restores that sidebar to its last saved width when available
- AND falls back to the default sidebar width when no valid saved width exists.

##### Requirement R3: Layout Persistence And Recovery

The system SHALL persist valid sidebar layout preferences as Dashboard-owned app state and recover from missing or invalid values.

###### Scenario R3-S1: Saved Layout Reloads

- WHEN the user resizes or collapses a sidebar and reloads Dashboard against the same active root
- THEN Dashboard restores the saved sidebar widths and collapsed states from Dashboard-owned app state.

###### Scenario R3-S2: Root Switch Uses That Root's App State

- WHEN the user switches the active root
- THEN Dashboard loads the sidebar layout state associated with the new root's `.dashboard` app state
- AND does not leak the previous root's layout config into the new root.

###### Scenario R3-S3: Invalid Layout Config Recovers

- WHEN `.dashboard/config.json` is missing layout values or contains invalid sidebar widths or collapsed-state values
- THEN Dashboard falls back to safe default layout values
- AND continues to load notes normally.

##### Requirement R4: Accessibility And Responsive Safety

The system SHALL keep sidebar layout controls accessible and preserve existing responsive behavior.

###### Scenario R4-S1: Controls Are Keyboard Accessible

- WHEN a keyboard user reaches sidebar layout controls
- THEN collapse/expand controls can be activated from the keyboard
- AND resize controls expose a keyboard-supported adjustment path or documented accessible equivalent.

###### Scenario R4-S2: Sidebar State Is Discernible

- WHEN a sidebar is expanded, collapsed, or being resized
- THEN assistive technology can identify the control purpose and expanded/collapsed state
- AND focus is not trapped inside hidden sidebar content.

###### Scenario R4-S3: Narrow Viewports Do Not Overflow

- WHEN the viewport is narrow enough for existing responsive shell rules to hide or stack sidebars
- THEN saved desktop sidebar widths do not create horizontal overflow
- AND the editor remains reachable.

##### Implemented By

- `packages/vault-core/src/index.ts`: default layout, width limits, config normalization, and root-scoped `.dashboard/config.json` persistence helpers.
- `apps/server/src/http.ts`: local layout read/write API.
- `apps/web/src/App.tsx`: sidebar layout state, resize handlers, collapse/expand controls, Settings access from the collapsed rail, vector sidebar/tree icons, and responsive state handling.
- `apps/web/src/styles.css`: grid variables, collapsed rails, resize handles, compact title scale, stronger separators, mobile touch targets, reduced-motion handling, and narrow viewport overflow safety.
- `tests/e2e/dashboard-fixture.spec.ts`: deterministic browser coverage for resize, collapse/expand, reload persistence, and narrow viewport usability.

##### Verified By

- `packages/vault-core/src/index.test.ts`
  - Covers `DASH-E001/DASH-012/R3-S3`: invalid persisted layout config falls back to safe defaults.
- `apps/server/src/http.test.ts`
  - Covers `DASH-E001/DASH-012/R3-S1` and `R3-S2`: layout config persists per active root and reloads after root switch.
- `tests/e2e/dashboard-fixture.spec.ts`
  - Covers `DASH-E001/DASH-012/R1`, `R2`, and `R4`: desktop resize, collapse/expand, editor non-overlap, keyboard controls, mobile touch targets, compact note-title scale, and narrow viewport safety.
- Supporting gates: `pnpm test`, `pnpm typecheck`, `pnpm build`, and relevant Playwright checks pass for the implementing change.

##### Verification Gaps

- Taylor manual UI confirmation is expected because the feel of resize handles, collapse controls, and restored widths is browser-visible interaction design.

#### Supersedes / Reconciles

- Earlier Story, Requirement, Scenario, or boundary wording this change supersedes:
  - `DASH-002` currently assumes the left file browser is visibly present as the file tree surface. It should be reconciled so user-driven collapse is an intentional hidden state, not a broken file browser.
  - `DASH-003` and `DASH-011` should clarify that right-sidebar content remains available when expanded, but may be intentionally hidden by responsive or user-driven collapse.
  - `DASH-010` should ensure Settings remains reachable even when the left sidebar is collapsed.
- `Verified By` or `Verification Gaps` entries that must be rewritten or reclassified:
  - Add new E2E evidence for the shell behavior rather than reusing fixed-width sidebar tests as proof of adjustable behavior.
- Closed or active change artifacts likely to need lifecycle/status cleanup:
  - Active Pi chat change `docs/changes/2026-07-05-pi-chat-sidebar/` may need no historical edits, but `/sdd-apply` should avoid contradicting its right-sidebar placement assertions.
- Manual confirmation status updates expected:
  - New manual UI confirmation for the adjustable shell controls.

## Epic File Rules

- Stories live inside the Epic `epic.md` file.
- Do not create `docs/stories/` or individual Story files.
- Preserve existing Dashboard legacy Story IDs in this Epic. This proposal uses `DASH-012` because the active Epic already uses `DASH-001` through `DASH-011` and recent project history depends on that convention.
- Restart Requirement IDs inside the Story: `R1`, `R2`, `R3`, `R4`.
- Scope Scenario IDs to their Requirement: `R1-S1`, `R1-S2`, `R2-S1`, and so on.

## Technical Options

### Option 1: React-Owned Split Pane State With CSS Grid Variables

- Summary: Add App-owned layout state for left/right widths and collapsed flags, render explicit resize handles and collapse controls, drive the shell through CSS custom properties/grid columns, and persist valid layout config through Dashboard app state.
- User impact: Direct, predictable controls with remembered layout and no new dependency.
- Implementation complexity: Moderate. Requires pointer events, keyboard/accessibility handling, config persistence, and careful responsive CSS.
- Reversibility: High. Localized to shell layout and config keys.
- Client surfaces: Web UI plus local API/config helpers.
- API / contract shape: Extend Dashboard config with a typed `layout.sidebars` object or equivalent local API route for reading/updating layout preferences.
- Frontend/backend boundary: UI owns interaction; server/vault-core validates and persists local config.
- Data / schema impact: Adds optional config fields under `.dashboard/config.json`; SQLite is not involved.
- Auth / security impact: No new filesystem content access; config writes remain scoped to `.dashboard`.
- Testability: Good. Unit tests can validate config defaults; E2E can drag/collapse and reload.
- Operational risk: Low if values are optional and sanitized.
- Fit with project conventions: Best fit with current Vite React app, CSS shell, `.dashboard` config direction, and no-dependency preference.

### Option 2: CSS `resize` On Aside Elements

- Summary: Use browser-native CSS resize behavior on sidebars and mostly avoid custom pointer logic.
- User impact: Basic drag resizing, but inconsistent affordances and weak collapse/restore behavior.
- Implementation complexity: Low for resize only; high once collapse, persistence, and accessibility are added.
- Reversibility: High.
- Client surfaces: Web UI only unless persistence is later added.
- API / contract shape: None unless persistence is added.
- Frontend/backend boundary: Browser-only.
- Data / schema impact: None initially.
- Auth / security impact: None.
- Testability: Weak for deterministic E2E and keyboard accessibility.
- Operational risk: Low, but likely fails the requested collapse/expand and persisted ergonomics.
- Fit with project conventions: Poor fit for polished workbench controls.

### Option 3: Add A Split-Pane Dependency

- Summary: Use an external split-pane library for resize handles and pane state.
- User impact: Potentially richer split behavior quickly.
- Implementation complexity: Moderate, plus dependency evaluation and styling integration.
- Reversibility: Medium because app shell behavior becomes library-shaped.
- Client surfaces: Web UI only, plus persistence if wired separately.
- API / contract shape: Same persistence work as Option 1 if layouts should reload.
- Frontend/backend boundary: UI library owns interaction; Dashboard still owns config.
- Data / schema impact: Optional config fields under `.dashboard/config.json`.
- Auth / security impact: None.
- Testability: Depends on library DOM and pointer behavior.
- Operational risk: Adds dependency surface for a narrow shell interaction.
- Fit with project conventions: Weaker than a local implementation because current shell is simple and dependency policy favors avoiding new packages unless they clearly reduce risk.

## Selected Approach

Use Option 1: React-owned split-pane state with CSS grid variables and persisted optional layout config.

The web app should treat sidebar layout as client interaction state, but persist durable preferences through Dashboard-owned app config so reloads and root switches behave predictably. The implementation should add small, explicit controls to each sidebar edge: collapse/expand buttons and resize handles with pointer support. Width values should be clamped before rendering and before persistence. Collapsed panes should be removed from the grid columns or represented as minimal edge controls, while hidden sidebar content should not remain focusable.

## Client And API Boundary

- Current clients: Dashboard web UI.
- Plausible future clients: desktop wrapper or browser sessions that share the same Dashboard app config.
- Reusable product capabilities: Dashboard app-state config read/update with validation and safe defaults.
- API or typed contract: extend existing Dashboard config types with optional sidebar layout state; expose/update it through existing summary/config routes or a small dedicated route if the current API shape needs separation.
- OpenAPI plan, if HTTP-facing: no separate OpenAPI document exists; keep request/response types in TypeScript tests and route validation current.
- Backend platform exposed directly to clients?: no database or raw filesystem access from the browser; browser requests local API config updates only.
- Client-specific presentation or local state: drag-in-progress values, pointer capture, hover states, and responsive overrides stay in the web app.
- Rationale: persisted preferences belong in Dashboard app state; live resize interaction belongs in the browser.

## Alternatives Considered

- Option: CSS-only `resize`.
  - Why not: it does not satisfy collapse/expand, persistence, clamping, or accessibility well enough.
- Option: split-pane dependency.
  - Why not: current shell is simple enough that a dependency would add more surface area than it removes.

## Why This Approach

This approach is small, testable, and aligned with Dashboard's existing architecture. It keeps durable app preferences in `.dashboard`, keeps the browser responsible for direct manipulation, avoids new dependencies, and lets `/sdd-apply` add focused tests for config validation plus realistic Playwright coverage for the user-visible shell.

Reconsider if the shell grows into nested split panes, dockable panels, or plugin-contributed pane containers. At that point a dedicated workspace layout model or split-pane library may be justified.

## ADRs

- Required: no
- ADR path: not applicable
- Decision summary: no durable architecture decision beyond extending existing Dashboard-owned local config for reversible UI preferences.
- Reconsider when: Dashboard adds plugin-contributed panes, layout presets, multi-window workspaces, or a public workspace layout API.

## Implementation Constraints

- Do not let resize handles cause text/control overlap or horizontal overflow.
- Preserve existing unsaved-draft protections; resizing/collapsing sidebars must not change selected note, draft content, or save state.
- Keep Settings reachable when the left sidebar is collapsed.
- Keep right-sidebar content order intact when expanded: Properties first, then enabled plugin panels.
- Hidden sidebar content should not remain tabbable.
- Persist only layout metadata, not note paths, note bodies, search snippets, chat content, or private note content.
- Validate `.dashboard/config.json` layout fields defensively because users may edit or delete local app config files.

## Verification Strategy

- Focused automated tests:
  - Config defaulting, clamping, and invalid-value recovery in vault-core or the server config layer.
  - Per-root layout persistence if active-root switching reads different `.dashboard/config.json` files.
- Broad supporting gates:
  - `pnpm test`
  - `pnpm typecheck`
  - `pnpm build`
- Deterministic E2E:
  - Desktop left resize changes the visible file browser width and keeps editor visible.
  - Desktop right resize changes the Properties/sidebar width and keeps editor visible.
  - Collapse left and right sidebars independently; expand restores useful widths.
  - Reload restores saved layout.
  - Narrow viewport does not horizontally overflow with saved desktop widths.
  - Keyboard-accessible controls can collapse/expand sidebars.
- Live-provider or external-service playtests:
  - Not applicable.
- Manual UI confirmation:
  - Taylor confirms handle placement, collapse control discoverability, restored widths, and overall feel in the dev UI.
- Debug/log inspection:
  - Not expected unless config persistence fails during implementation.

## Decisions

- Use one Story, `DASH-012`, instead of separate left-sidebar and right-sidebar Stories.
- Treat persistence as Dashboard app configuration, not SQLite index state.
- Avoid an ADR unless implementation discovers a broader workspace layout decision.

## Risks / Trade-Offs

- Pointer resizing can be brittle in browser tests; use stable bounding-box assertions and keep keyboard/button behavior covered separately.
- Persisting layout under `.dashboard/config.json` makes the preference root-scoped rather than browser-device-scoped. That fits Dashboard-owned app state, but may later need reconsideration if multiple browser clients share one root.
- Collapsing the left sidebar can hide Settings if the expand/settings affordance is poorly placed. `/sdd-apply` must keep a clear Settings path available.
