---
name: pork-pos-backend
description: Implement Pork POS Vercel and local .NET proxy changes in api/ and server/. Use for upstream selection, origin checks, cookie forwarding, safe errors, rate limits, and backend integration.
---

# Pork POS Backend

## Workflow

1. Read `AGENTS.md` plus `api/AGENTS.md` or `server/AGENTS.md`.
2. Run `git status --short --branch`; preserve unrelated edits.
3. Trace browser request, fixed proxy route, .NET session and role checks, and response filtering.
4. Invoke `$pork-pos-contract-change` before adding, removing, or changing an action or role.
5. Validate method, origin, body size, and user-controlled fields before forwarding.
6. .NET owns signed sessions and role authorization. Keep actor identity server-derived and remove browser-supplied token or actor fields.
7. Return stable safe error codes. Log metadata only.
8. Add focused success, invalid, unauthorized, forbidden, conflict, and upstream-failure tests as relevant.
9. Run `npm.cmd test`, `npm.cmd run verify:contracts`, `npm.cmd run verify:security`, and `npm.cmd run build`.

## Boundaries

- Do not edit React UI for convenience.
- Do not retry non-idempotent writes without a client request ID or equivalent protection.
- Do not create fallback sessions or data-provider paths in this repository.
- Never print secrets, PINs, customer payloads, or SQL rows.
- Do not deploy or mutate production data without explicit user authority.

## Handoff

Return changed files, contract impact, rollout order, verification results, and any frontend or QA handoff.
