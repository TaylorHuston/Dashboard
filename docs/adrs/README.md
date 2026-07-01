# ADRs

Architecture Decision Records explain durable technical or product-architecture choices for Dashboard.

Epics and Stories remain the source of truth for implemented behavior. ADRs explain why a significant decision was made, what alternatives were considered, and when to revisit it.

## Current Records

| ADR | Status | Decision |
|---|---|---|
| `2026-06-30-disposable-sqlite-index.md` | Accepted | `.dashboard/index.sqlite` is disposable derived state; Markdown and plaintext files remain source of truth. |

## When To Add One

Add an ADR when a change introduces or revises a durable decision about local-first state, filesystem safety, persistence/indexing, deployment, security/privacy posture, generated artifacts, or other tradeoffs that future maintainers are likely to question.

Use the shared template at `../../../../shared/templates/docs/adrs/adr.md-template.md`.
