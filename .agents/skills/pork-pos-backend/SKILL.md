---
name: pork-pos-backend
description: Implement Pork POS backend changes in api/ and server/. Use for Vercel API handlers, sessions, authentication, authorization, validation, rate limits, repository calls, upstream error handling, logging, idempotency, caching, and backend performance. Use pork-pos-apps-script separately for Code.gs changes.
---

# Pork POS Backend

## Workflow

1. Read `AGENTS.md` plus `api/AGENTS.md` or `server/AGENTS.md`.
2. Run `git status --short --branch`; preserve unrelated edits.
3. Trace request entry, session and role checks, payload construction, repository call, and response filtering.
4. Invoke `$pork-pos-contract-change` before adding, removing, or changing an action or role.
5. Validate method, origin, body size, session, role, and user-controlled fields.
6. Keep actor identity server-derived and remove any browser-supplied token or actor fields.
7. Return stable safe error codes. Log metadata only.
8. Add focused success, invalid, unauthorized, forbidden, conflict, and upstream-failure tests as relevant.
9. Run `npm.cmd test`, `npm.cmd run verify:contracts`, `npm.cmd run verify:security`, and `npm.cmd run build`.

## Boundaries

- Do not edit React UI for convenience.
- Do not retry non-idempotent writes without a client request ID or equivalent protection.
- Never print secrets, PINs, customer payloads, or Sheet rows.
- Do not deploy or mutate production data without explicit user authority.

## Handoff

Return changed files, contract impact, rollout order, verification results, and any frontend or QA handoff.
