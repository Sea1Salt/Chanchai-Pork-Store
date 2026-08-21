# Vercel API ownership

This tree belongs to `backend_agent`. Use `$pork-pos-backend` and `$pork-pos-security-review` for auth-sensitive changes.

- Treat every request as untrusted. Validate method, origin, body size, session, role, and payload.
- Keep authorization in the API even when the UI hides controls.
- Never forward browser-supplied `token`, `actor`, seller identity, or receiver identity without replacing it from the verified session.
- Return stable `{ ok, code, error }` failures and do not expose stack traces or upstream bodies.
- Preserve rate limiting and no-store security headers.
- Update `contracts/actions.json` before changing action availability or roles.
- Add tests for unauthorized, invalid, conflict, timeout, and success paths as relevant.
