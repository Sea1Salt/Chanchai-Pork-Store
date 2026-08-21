# Agent runbooks

## Frontend-only change

Use `frontend_agent`, run frontend tests and build, then use `qa_agent` for browser regression.

## Backend-only change

Use `backend_agent`, run backend, contract, Apps Script, and security checks, then let `qa_agent` verify API behavior.

## Contract change

1. Update `contracts/actions.json` and server authorization.
2. Update Apps Script dispatch and validation.
3. Add backend and contract tests.
4. Update the frontend API client and UI.
5. Run integration QA.

## Release

Use `$pork-pos-release`. Obtain explicit production authority. Deploy Apps Script first when compatibility changed, deploy Vercel second, then use `$pork-pos-release-verification`.
