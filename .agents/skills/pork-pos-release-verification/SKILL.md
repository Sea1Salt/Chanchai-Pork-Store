---
name: pork-pos-release-verification
description: Validate Pork POS preview or production deployments after release. Use for deployment smoke tests, checking the active Apps Script and Vercel versions, browser regressions, authentication, role boundaries, critical CRUD paths, console or network errors, cleanup, and rollback decisions. This skill verifies releases; it does not authorize them.
---

# Pork POS Release Verification

## Verify deployment identity

1. Record environment, URL, Git commit, Vercel deployment, and Apps Script version.
2. Confirm the intended environment variables exist without printing their values.
3. Run `npm.cmd run smoke:preview -- <url>` or `npm.cmd run smoke:production -- <url>`.

## Verify behavior

1. Load the app and inspect console and network failures.
2. Verify login, session restoration, logout, and denied-role behavior.
3. Verify only the critical flows affected by the release plus a compact core regression.
4. For authorized mutation checks, use `TST-QA-` records and remove every created record.
5. Confirm no `UNKNOWN_ACTION`, invalid response, unexpected timeout, or stale UI state appears.

## Decide

- Pass when deployment identity and acceptance criteria are verified with no release blocker.
- Roll back or block when authentication, contract, critical CRUD, data integrity, or startup fails.
- Escalate Medium issues with impact and workaround; do not conceal them.

Return environment, versions, checks, sanitized evidence, cleanup status, decision, and rollback recommendation.
