# ADRs

Architecture Decision Records explain durable technical or product-architecture choices for Dashboard.

Epics and Stories remain the source of truth for implemented behavior. ADRs explain why a significant decision was made, what alternatives were considered, and when to revisit it.

## Current Records

| ADR | Status | Decision |
|---|---|---|
| `2026-06-30-disposable-sqlite-index.md` | Accepted | `.dashboard/index.sqlite` is disposable derived state; Markdown and plaintext files remain source of truth. |
| `2026-07-05-core-plugin-registry.md` | Accepted | Dashboard starts plugin architecture with a static internal Core Plugin registry, plugin-owned source folders, and config-backed enablement before dynamic community plugins. |
| `2026-07-05-dashboard-mediated-pi-agent-access.md` | Accepted | Pi agents access Markdown through Dashboard-owned tools by default, not raw vault filesystem, shell, write, or edit tools. |

## When To Add One

Add an ADR when a change introduces or revises a durable decision about local-first state, filesystem safety, persistence/indexing, deployment, security/privacy posture, generated artifacts, or other tradeoffs that future maintainers are likely to question.

Use the shared template at `../../../../shared/templates/docs/adrs/adr.md-template.md`.
