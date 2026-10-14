---
name: pork-pos-contract-change
description: Coordinate Pork POS API action changes across React, Vercel proxy, and the sibling .NET backend. Use when changing action names, roles, payloads, responses, or errors.
---

# Pork POS Contract Change

## Establish the contract

1. Read `contracts/actions.json`, `server/repositories/contract.js`, `src/services/posApi.js`, and the relevant sibling .NET policy/controller.
2. Define action name, channel, read/write classification, allowed roles, request fields, response fields, error codes, idempotency, and compatibility.
3. Update `contracts/actions.json` first for action availability or role changes.

## Implement in safe order

1. Update server allowlists and authorization.
2. Coordinate .NET action dispatch, role policy, validation, and implementation.
3. Add backend and contract tests.
4. Update the frontend API client and UI.
5. Run `npm.cmd run verify:contracts` and affected tests.
6. Invoke `$pork-pos-integration-check` for the complete path.

## Compatibility

- Prefer additive backend deployment before frontend adoption.
- Keep an old action temporarily only when a bounded compatibility window is documented.
- Deploy .NET before Vercel when the frontend depends on a new backend action.
- Block release on any registry mismatch or `UNKNOWN_ACTION` in the intended flow.

## Handoff

Return the final contract, compatibility decision, deployment order, tests, and rollback boundary.
