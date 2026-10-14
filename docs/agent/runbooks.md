# Agent runbooks

## Frontend-only change

Use `frontend_agent`, run frontend tests and build, then use `qa_agent` for browser regression.

## Backend-only change

Use `backend_agent`, run proxy, contract, and security checks, then let `qa_agent` verify API behavior. Coordinate business-rule or database changes in the sibling .NET backend separately.

## Contract change

1. Update `contracts/actions.json` and the local action registry.
2. Coordinate matching .NET dispatch, authorization, and validation.
3. Add backend and contract tests.
4. Update the frontend API client and UI.
5. Run integration QA.

## Release

Use `$pork-pos-release`. Obtain explicit production authority. Deploy .NET first when compatibility changed, deploy Vercel second, then use `$pork-pos-release-verification`.
