# Server ownership

This tree belongs to `backend_agent`. Use `$pork-pos-backend`, `$pork-pos-contract-change`, and `$pork-pos-security-review` as applicable.

- Keep `server/repositories/contract.js` the server-side allowlist and role source of truth.
- Keep Google Apps Script credentials server-only.
- Log metadata only: action, request ID, result code, duration, status, and response size. Never log tokens, PINs, customer details, full payloads, or Sheet rows.
- Bound upstream calls with timeouts and map upstream failures to safe HTTP errors.
- Preserve session cookie signing, expiry, same-origin enforcement, and rate limiting.
- Avoid retries for non-idempotent writes unless a client request ID or equivalent idempotency protection exists.
- Update contract tests when adding or removing actions.
