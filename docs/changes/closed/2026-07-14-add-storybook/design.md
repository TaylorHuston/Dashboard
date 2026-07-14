# Design: Add Storybook

## Current Understanding

The React UI lives in `apps/web`. `App` owns the API-backed workbench while `MarkdownEditor` and `MarkdownPreview` are production components that can render independently. Storybook must remain fixture-scoped because Dashboard defaults to a private, write-sensitive local vault.

## Technical Approach

- Configure Storybook's React/Vite framework inside `apps/web`.
- Load the production stylesheet globally so stories reflect the shipped UI.
- Use MSW to provide deterministic Dashboard API responses for full-workbench stories.
- Add isolated stories for the raw editor, rendered editor, and Markdown preview.
- Add full-workbench ready, read-only, and service-error states using the production `App` component.
- Run stories as browser tests with Vitest, Playwright Chromium, interaction assertions, and accessibility checks.
- Correct accessible names, task-checkbox labels, and low-contrast editor metadata discovered by the new checks.

## Affected Epic Truth

| Epic | Story | Requirement / Scenario | Impact | Needed Update |
|---|---|---|---|---|
| DASH-E001 | DASH-004, DASH-005 | Mode and editing accessibility | The production editor and rendered task controls gain explicit accessible names; low-contrast metadata and gutters are corrected. | Add the Storybook stories and browser accessibility suite to implementation and verification evidence. |

## Alternatives / Deferred

- A separate design-system package is deferred until repeated component boundaries justify it.
- Screenshot regression hosting and Chromatic are deferred; this setup stays local and repository-owned.
- Stories backed by the live API are rejected because they would be nondeterministic and could expose or mutate private vault data.

## Open Questions

None.
