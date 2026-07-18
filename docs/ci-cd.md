# CI/CD

Dashboard is a local-first app without production deployment wiring. The repo should still keep a cheap required verification posture for integration work.

## Required Local Gate

Use the smallest relevant checks while developing. Before broad integration or release-style handoff, prefer:

```bash
pnpm test
pnpm typecheck
pnpm build
```

## Browser Checks

```bash
pnpm test:e2e
pnpm test:e2e:write
```

- `pnpm test:e2e` covers fixture-backed browser behavior.
- `pnpm test:e2e:write` covers intentional write paths and should only run against known fixture or approved local roots.

## Branch And Review Gates

- Use the branch policy in `AGENTS.md`; when this checkout is nested in a larger workspace, applicable parent guidance provides the fallback policy.
- Run `/sdd-review` before routine integration of tracked implementation changes.
- Record manual UI confirmation status for browser-visible changes.

## Deployment Status

Production deployment is not configured. If deployment becomes part of the product, add `docs/deployment.md` before release work and define:

- deployment target
- required environment
- release trigger
- smoke checks
- rollback path

## Secrets And Private Data

Dashboard should not need hosted secrets for normal local verification. Do not upload or print real vault content, local indexes, raw note bodies, or environment dumps in CI logs.
