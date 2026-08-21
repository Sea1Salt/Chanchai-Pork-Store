---
name: pork-pos-security-review
description: Review Pork POS changes for security risks. Use for authentication, PIN handling, sessions, cookies, role authorization, CORS or same-origin checks, rate limiting, input validation, Google Sheets formula injection, secret exposure, logging, destructive maintenance actions, and dependency or deployment hardening.
---

# Pork POS Security Review

## Review path

1. Trace the untrusted input from browser to API, session, repository, Apps Script, and Sheet write.
2. Confirm authentication and backend role authorization for every protected action.
3. Check body limits, field validation, text limits, IDs, numeric ranges, conflict handling, and duplicate requests.
4. Check cookies, origin checks, cache headers, rate limits, upstream timeouts, and safe errors.
5. Search for secrets or sensitive data in public bundles, logs, tests, documentation, and Git-tracked environment files.
6. Check Sheet writes for formula injection and maintenance functions for accidental Web App exposure.
7. Run `npm.cmd run verify:security`, relevant tests, and contract verification.

## Reporting

Lead with concrete findings. For each finding include severity, file and line, exploit or failure path, impact, and the smallest defensible remediation. Separate confirmed issues from hardening suggestions. Do not expose actual secrets or personal data.

Do not implement fixes when the user asked only for review or diagnosis.
