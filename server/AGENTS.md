# Server ownership

This tree belongs to `backend_agent`. Use `$pork-pos-backend`, `$pork-pos-contract-change`, and `$pork-pos-security-review` as applicable.

- Keep `server/repositories/contract.js` the server-side allowlist and role source of truth.
- Keep the .NET upstream target server-only. Database credentials and signing secrets belong on the .NET server.
- Log metadata only: action, request ID, result code, duration, status, and response size. Never log tokens, PINs, customer details, full payloads, or Sheet rows.
- Bound upstream calls with timeouts and map upstream failures to safe HTTP errors.
- Preserve .NET session cookies and expiry, same-origin enforcement, and rate limiting. The proxy must not sign replacement sessions or trust browser actor identity.
- Avoid retries for non-idempotent writes unless a client request ID or equivalent idempotency protection exists.
- Update contract tests when adding or removing actions.
