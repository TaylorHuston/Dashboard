# Docs

This directory contains supporting engineering and visual references for Dashboard.

Canonical product behavior lives in `docs/epics/**/epic.md`. Active or proposed work lives in `docs/changes/**`. Root docs explain local architecture, verification, CI/CD posture, local state, and UI conventions.

## Root References

| File | Purpose |
|---|---|
| `architecture.md` | Local-first app shape, browser/API/package boundaries, and filesystem safety model. |
| `testing.md` | Unit, typecheck, build, Playwright, write-path, and manual verification guidance. |
| `ci-cd.md` | Current required checks and CI/CD gaps for this local-first app. |
| `data-model.md` | Markdown source-of-truth, Dashboard-owned `.dashboard/` state, and disposable index rules. |
| `style-guide.md` | Dashboard visual direction and workbench UI guidance. |

## Maintenance

- Keep private product direction in `../../../spaces-docs/dashboard/prd.md`.
- Do not copy private vault notes, raw note bodies, local indexes, or `.dashboard/` state into tracked docs unless explicitly approved.
- Update these docs when commands, local state, path-safety rules, or UI conventions change.
