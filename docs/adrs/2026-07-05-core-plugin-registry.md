# ADR: Core Plugin Registry Before Community Plugins

- Status: Accepted
- Date: 2026-07-05
- Related change: `docs/changes/2026-07-05-pi-chat-sidebar/`
- Related Epics / Stories: `DASH-E001` / `DASH-011`

## Context

Dashboard's product direction includes a plugin model with Core Plugins and future Community Plugins. Pi chat is optional AI assistance, not part of the base editor promise, so it should ship as a Core Plugin that can be enabled or disabled.

The app does not yet have plugin infrastructure. Building a full public plugin SDK, dynamic loader, package format, trust model, and permission runtime before the first plugin would add broad architecture surface before real usage validates the extension points.

The current change needs only a small set of seams: right-sidebar panel contribution, Settings/status contribution, server route contribution, server tool contribution, capability metadata, a clear source layout, and persisted enable/disable state.

## Decision

Dashboard SHALL start with a static internal Core Plugin registry. Core Plugins ship with the app, are imported by application code, and declare an internal manifest with stable metadata:

- `id`
- `name`
- `kind: "core"`
- `version`
- `defaultEnabled`
- `capabilities`
- `contributes`

Multi-surface Core Plugins SHALL live in one plugin-owned source folder under:

```text
plugins/core/<plugin-id>/
  manifest.ts
  web/
  server/
  shared/
```

For `core.pi-chat`, the source folder SHALL be `plugins/core/pi-chat/`. `apps/web` may statically import the plugin's `web/` entrypoint, and `apps/server` may statically import the plugin's `server/` entrypoint. Shared plugin types or constants should live under the plugin's `shared/` entrypoint unless or until multiple plugins need a common package.

Dashboard SHALL persist Core Plugin enablement in `.dashboard/config.json`, not in `.dashboard/index.sqlite`. Missing plugin config SHALL fall back to each plugin manifest's `defaultEnabled` value.

Dashboard SHALL support only the contribution points needed by `core.pi-chat` in this change:

- right-sidebar panels
- Settings or status sections
- server routes
- server tools

Dashboard SHALL NOT load arbitrary local plugin code, npm-installed plugin packages, or community plugin bundles as part of this first plugin slice. A public plugin SDK, dynamic installation, runtime permission prompts, and third-party trust model require later proposals.

Dashboard SHALL keep the current Vite web app plus local Node server architecture for this change. The plugin source layout solves product ownership without requiring a Next.js migration.

## Options Considered

### Option 1: Hardwire Pi Chat Without Plugin Infrastructure

- Summary: Implement Pi chat directly in the server and React app without a plugin registry.
- Pros: Smallest immediate code diff; fewer abstractions.
- Cons: Conflicts with the Core Plugin product direction; makes enable/disable and future plugin extraction ad hoc; teaches the wrong architecture from the first optional feature.

### Option 2: Static Internal Core Plugin Registry

- Summary: Add a minimal registry for app-shipped Core Plugins with manifest metadata, plugin-owned source folders under `plugins/core/<plugin-id>/`, static imports from web/server apps, config-backed enablement, and only the contribution points needed now.
- Pros: Aligns with the PRD; keeps optional features out of the base editor; avoids arbitrary code loading; creates a real seam without overbuilding the final SDK.
- Cons: Adds some infrastructure before there is a second plugin; may need refactoring when community plugins arrive.

### Option 3: Split Plugin Code Under Each App

- Summary: Place web plugin code under `apps/web/src/plugins/...` and server plugin code under `apps/server/src/plugins/...`.
- Pros: Keeps imports close to each app and avoids cross-app source references.
- Cons: Splits one product capability across multiple directories; makes manifests and behavior easier to drift; weakens the "plugin lives here" mental model.

### Option 4: Full Plugin SDK And Dynamic Loader Now

- Summary: Design a package format, dynamic loading, install paths, permissions, and public API before implementing Pi chat.
- Pros: Could establish the long-term extension architecture early.
- Cons: High design risk; increases security and compatibility surface; slows the current user-visible feature; likely guesses wrong before a second plugin proves the seam.

## Consequences

- Positive: Pi chat can ship as optional Core Plugin behavior instead of becoming a mandatory editor feature.
- Positive: Enablement state remains plaintext app configuration and survives SQLite deletion.
- Positive: Each Core Plugin has one product-owned folder even when it contributes both web and server behavior.
- Positive: Static imports avoid arbitrary local code execution and keep the security model simple.
- Positive: The first plugin creates concrete contribution points for later plugin architecture decisions.
- Negative: The initial registry is not a community plugin system.
- Negative: The internal manifest may need migration when a public SDK or package format is designed.
- Follow-up: A later plugin architecture change should revisit packaging, runtime permissions, compatibility/versioning, dynamic loading, and community plugin trust.

## Validation

Implementation and review should prove this decision with focused checks:

- Verify `core.pi-chat` registers with manifest metadata and declared capabilities.
- Verify `core.pi-chat` source lives under `plugins/core/pi-chat/` and is statically imported by the web/server apps through explicit entrypoints.
- Verify disabled Core Plugins do not contribute right-sidebar UI, Settings/status UI, server routes, or server tools.
- Verify `.dashboard/config.json` controls plugin enablement and missing config falls back to manifest defaults.
- Verify deleting `.dashboard/index.sqlite` does not affect plugin enablement.
- Verify no dynamic plugin directory, npm plugin loading, or arbitrary local plugin execution is introduced in this change.

## Reconsider When

- Dashboard adds a second Core Plugin whose packaging needs are not served by plugin-owned static source folders.
- Dashboard intentionally accepts Community Plugin installation as current scope.
- The `plugins/core/<plugin-id>/` layout creates build, test, or ownership problems that are worse than the app-local split.
- Plugin permissions need runtime enforcement rather than manifest declarations plus tests.
- Plugin UI contribution points expand beyond right sidebar and Settings/status surfaces.
- Core Plugin code needs independent versioning from the Dashboard app.
