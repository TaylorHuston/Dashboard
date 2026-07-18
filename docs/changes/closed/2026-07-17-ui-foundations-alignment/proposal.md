# Proposal: UI Foundations Alignment

## Why

Dashboard already has a strong app-specific workbench: a filesystem-first file browser, one source-preserving Source/Rendered editor, guarded autosave and conflict recovery, typed-property inspection, local search, contextual Pi chat, resizable desktop panes, and purpose-built responsive Files/Context overlays. The closed UI cleanup Change aligned much of its visual language with the earlier shared guide, but the newer executable UI Foundations catalog now defines a clearer copy-owned reference lifecycle, semantic component APIs, state coverage, and cross-app comparison surface.

The remaining need is not another redesign. Dashboard needs a deliberate adoption pass that identifies which current patterns should remain app-owned, which Foundation references are useful starting points, which product-specific behavior must diverge, and which proven Dashboard patterns may later inform UI Foundations. That pass must also make Storybook a durable app-owned verification surface and keep Dashboard participating in the comparison hub without importing UI Foundations at runtime or erasing its PKM identity.

## What Changes

- Reconcile Dashboard's app-owned semantic tokens, foundational controls, fields, dialogs, mode controls, status treatments, focus behavior, motion, and responsive interaction states against the current UI Foundations references.
- Preserve Dashboard's existing information architecture, file-browser density, source-preserving editor, guarded write lifecycle, properties/search/Pi behavior, pane persistence, and responsive Files/Context overlays.
- Introduce or refine bounded app-owned semantic control abstractions where repeated behavior and styling justify them; copy and adapt useful reference source rather than importing UI Foundations.
- Keep product-specific editor, autosave/conflict, file-tree, responsive-pane, properties, search, and Pi states owned and tested by Dashboard.
- Retain Dashboard's dark Zinc, app-owned Steel Blue action, and sparse orange editor-emphasis identity. Treat the absence of a shipped light theme as a deliberate current divergence because UI Foundations also defers dual-theme implementation.
- Maintain useful Dashboard-owned Storybook coverage for foundational controls and complete workbench states, including the existing comparison adapter's desktop, mobile, file-browser, empty, and error stories.
- Make Storybook health, static compilation, interaction/accessibility tests, and a fresh comparison capture explicit implementation and review gates.
- Record real-application evidence for the resizable workbench and responsive supporting-pane model as a possible Foundation candidate without editing UI Foundations in this Change.

## Target Repositories

- This repository (role: local-web-app).

## Epic Actions

### New Epic Directories

- None proposed.

### Existing Epic Directory Updates

- Update `docs/epics/DASH-E001-core-markdown-editing-experience/epic.md`.
- Update `docs/epics/DASH-E002-typed-metadata/epic.md`.
- Update `docs/epics/DASH-E003-relations-and-discovery/epic.md`.
- Update `docs/epics/DASH-E004-llm-assisted-knowledge-work/epic.md`.

## Epic Story Changes

- Modify `DASH-E001/DASH-012` to own the app-wide semantic foundation contract for control roles, component states, focus, motion, responsive targets, and the intentional dark-only runtime boundary.
- Refine existing `DASH-E001` Stories `DASH-001`, `DASH-002`, `DASH-004`, `DASH-005`, `DASH-006`, and `DASH-010` only where their current Requirements, Scenarios, or evidence maps need to reflect the adopted app-owned controls and retained product-specific patterns.
- Refine `DASH-E002/DASH-003` evidence and presentation wording for populated, empty, and invalid-YAML property states.
- Refine `DASH-E003/DASH-009` evidence and presentation wording for search input, loading, results, no-results, and recoverable failure states.
- Refine `DASH-E004/DASH-011` evidence and presentation wording for disabled, unavailable, ready, streaming, abort, failure, and responsive Context states.
- Preserve every legacy Story ID. Add no styling-, component-, Storybook-, or comparison-shaped Story.
- Treat Storybook and comparison participation as verification/supporting infrastructure for accepted product behavior, not as a competing product capability.

## Scope Decisions

- Confirmed:
  - Dashboard owns all adopted source, component APIs, styles, tests, and future divergence.
  - UI Foundations remains an inspectable copy source and comparison host, never a Dashboard runtime dependency.
  - Existing user flows, pane roles, write authority, API contracts, persistence, and responsive navigation remain unchanged.
  - The current Dashboard app style guide and production implementation are authoritative over the older Stitch prototype when palette or control treatment differs.
  - Dashboard retains its stronger file-browser, editor, autosave/conflict, properties, search, Pi, and responsive-pane behavior instead of replacing those surfaces with simpler generic examples.
  - Dark mode remains the shipped runtime theme for this Change. Semantic token ownership and contrast verification are required; a light-theme implementation is not.
  - Dashboard continues to serve its comparison Storybook on port `6006` and retains the five story IDs consumed by the UI Foundations comparison capture.
  - The `App.stories.tsx` parser repair is integrated on `develop` at `c4cb41b`; it restores Storybook indexing and passes the app-owned Storybook tests, static build, and typecheck. This Change preserves that baseline without absorbing the repair into its implementation scope.
- Deferred:
  - A Dashboard light theme, theme selector, theme persistence, or automatic system-theme behavior.
  - Any UI Foundations source, Storybook, comparison script, token, Epic, or Change edit.
  - Publishing or consuming a shared runtime component package.
  - Wholesale CSS Modules migration, wholesale `App.tsx` decomposition, or a framework rewrite unrelated to the accepted component slices.
  - Product behavior changes to file operations, Markdown semantics, metadata writes, relations, search ranking, provider onboarding, or LLM authority.
  - Promotion of a Dashboard pattern into UI Foundations; this Change records candidate evidence only.
- Assumptions:
  - The closed browser-history/editor Change at `861cb02` and integrated Storybook repair at `c4cb41b` are the implementation baseline for this promoted Change.
  - Existing fixture-backed Storybook and Playwright seams remain the safe way to verify UI states without reading or writing a private vault.
  - Current Foundation reference APIs are pre-release examples and may be adapted rather than copied verbatim.
- User decisions that shaped the Story/Requirement split:
  - Align deliberately with UI Foundations while preserving app identity.
  - Classify material patterns explicitly and avoid blind homogenization.
  - Keep useful app-owned Storybook coverage and comparison-hub participation.
  - Do not introduce a UI Foundations runtime dependency.
  - Bias toward retaining Dashboard's file-browser and PKM workbench qualities.

## Change Folder

- Planned location: promoted; private draft removed
- Active location: `docs/changes/2026-07-17-ui-foundations-alignment/`
- Closed location: `docs/changes/closed/2026-07-17-ui-foundations-alignment/`

## Impact

- Product: a more coherent and accessible Dashboard workbench with unchanged PKM workflows and explicit app identity.
- Code: bounded app-owned token/control adoption and state reconciliation in the web client; no server, filesystem, data, or HTTP contract change is expected.
- Tests: focused component behavior, Storybook interaction/accessibility/static-build gates, fixture-backed browser regression, matched comparison capture, and manual visual review.
- Docs: affected Epic truth, Dashboard style/testing guidance, active Change ledgers, and the user-facing changelog.
- ADRs: no new ADR; the approach follows the existing UI Foundations copy-owned reference decision without creating a new Dashboard architecture commitment.

## Release Communication Impact

- Required: yes.
- Record / section: `CHANGELOG.md` under the next user-facing release section.
- Public summary: Dashboard's controls, states, accessibility, and responsive workbench presentation now follow a coherent app-owned foundation while preserving its file-browser, Markdown editor, and contextual knowledge-work identity.

## Open Questions

- None blocking implementation. Reopen experience planning with `/sdd-design --plan` only if fresh matched comparison reveals a material identity or responsive-direction conflict not resolved by the current Dashboard style guide.
