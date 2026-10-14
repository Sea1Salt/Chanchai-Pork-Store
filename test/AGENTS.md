# Automated test ownership

This tree belongs to `qa_agent`, although implementation agents must update focused tests for behavior they change.

- Keep tests deterministic and independent of live .NET services or databases by default.
- Use Node's built-in test runner unless the user approves a new dependency.
- Test public behavior and security boundaries, not only source-text patterns.
- Add contract coverage whenever actions, roles, schemas, or error codes change.
- Live integration tests require explicit authority, `TST-` IDs, tracked cleanup, and sanitized output.
- Do not weaken assertions to accept a regression.
