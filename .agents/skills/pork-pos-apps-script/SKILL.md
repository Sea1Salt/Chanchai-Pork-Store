---
name: pork-pos-apps-script
description: Maintain the Pork POS Google Apps Script and Google Sheets backend in apps-script/Code.gs. Use for Web App actions, Sheet schemas, batch reads or writes, locking, migrations, catalog mutations, audit logging, Apps Script performance, and deployment preparation. Treat live Sheet operations as sensitive external mutations.
---

# Pork POS Apps Script

## Workflow

1. Read `AGENTS.md`, `apps-script/AGENTS.md`, and `docs/google-sheets-setup.md`.
2. Run `git status --short --branch`; preserve unrelated edits and UTF-8 content.
3. For Web App changes, invoke `$pork-pos-contract-change` and align `API_ACTIONS`, `READ_ONLY_ACTIONS`, dispatch, roles, server contract, and frontend usage.
4. Reuse request-scoped Sheet reads. Prefer batch `setValues` and grouped deletion over per-row operations.
5. Use `LockService` for sequences, versioned updates, and multi-row mutations.
6. Preserve historical item snapshots when deleting catalog records.
7. Validate and neutralize user-controlled values before Sheet writes.
8. Add tests and run `npm.cmd run verify:apps-script` plus `npm.cmd run verify:contracts`.

## Production guardrails

- Keep maintenance functions out of `API_ACTIONS`.
- Never run `setupDatabase` on an existing database.
- Require explicit authority and a confirmed backup before migrations.
- Require explicit authority before cleanup, live deletion, token rotation, or Apps Script deployment.
- Deploy a new Apps Script version before frontend rollout when compatibility changes.

## Handoff

Return action/schema impact, performance impact, tests, required manual editor step, target version, rollout order, and rollback plan.
