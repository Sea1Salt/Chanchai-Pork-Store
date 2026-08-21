---
name: pork-pos-contract-change
description: Coordinate Pork POS API contract changes across React, Vercel API, server authorization, and Apps Script. Use when adding, deleting, renaming, reclassifying, or changing the roles, payload, response, or errors of an action, especially when preventing Unknown action or mixed-deployment failures.
---

# Pork POS Contract Change

## Establish the contract

1. Read `contracts/actions.json`, `server/repositories/contract.js`, `apps-script/Code.gs`, and `src/services/posApi.js`.
2. Define action name, channel, read/write classification, allowed roles, request fields, response fields, error codes, idempotency, and compatibility.
3. Update `contracts/actions.json` first for action availability or role changes.

## Implement in safe order

1. Update server allowlists and authorization.
2. Update Apps Script `API_ACTIONS`, `READ_ONLY_ACTIONS`, dispatch, validation, and implementation.
3. Add backend and contract tests.
4. Update the frontend API client and UI.
5. Run `npm.cmd run verify:contracts` and affected tests.
6. Invoke `$pork-pos-integration-check` for the complete path.

## Compatibility

- Prefer additive backend deployment before frontend adoption.
- Keep an old action temporarily only when a bounded compatibility window is documented.
- Deploy Apps Script before Vercel when the frontend or server depends on a new Apps Script action.
- Block release on any registry mismatch or `UNKNOWN_ACTION` in the intended flow.

## Handoff

Return the final contract, compatibility decision, deployment order, tests, and rollback boundary.
