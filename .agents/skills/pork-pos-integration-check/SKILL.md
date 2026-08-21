---
name: pork-pos-integration-check
description: Verify a Pork POS flow across React, Vercel API, server contract, Google Apps Script, and Google Sheets. Use for CRUD changes, Unknown action errors, authorization mismatches, stale deployment versions, upstream latency, response-shape bugs, and end-to-end regressions.
---

# Pork POS Integration Check

## Trace before testing

1. Identify the UI event and `src/services/posApi.js` action.
2. Verify the action, roles, and read/write class in `contracts/actions.json` and `server/repositories/contract.js`.
3. Verify API payload sanitization and session-derived actor identity.
4. Verify Apps Script `API_ACTIONS`, dispatch, validation, Sheet mutation, and response.
5. Confirm the deployed Apps Script version supports the source contract before blaming UI code.

## Execute

1. Run contract and Apps Script verification.
2. Exercise the happy path with the minimum role.
3. Exercise a denied role and one relevant invalid or conflict path.
4. Verify the expected Sheet mutation without exposing unrelated rows.
5. Verify the UI reconciles success or restores state after failure.
6. Record client duration, server duration, status, and safe error code when investigating latency.
7. Clean up every test record created.

## Result

Return Pass or Fail per layer: frontend, API/session, repository, Apps Script, Sheet mutation, UI reconciliation, and cleanup. Assign each defect to Frontend, Backend, Contract, Deployment, or Requirement.
