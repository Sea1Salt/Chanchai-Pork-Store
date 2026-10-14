# Pork POS agent operating contract

## Start every task

1. Run `git status --short --branch` and preserve all existing user changes.
2. Read the nearest scoped `AGENTS.md` for every file you may edit.
3. Read `contracts/actions.json` before changing an API action, role, payload, or response.
4. Prefer `rg` and targeted reads. Avoid broad refactors during a focused change.

Never reset, discard, overwrite, or auto-commit unrelated work. Never push, deploy, rotate secrets, migrate databases, or mutate production data unless the user explicitly authorizes that action.

## Architecture and ownership

- Frontend: `src/`, `public/`, `index.html`, and UI-facing Vite configuration. Use the `frontend_agent` custom agent and `$pork-pos-frontend`.
- Backend: `api/`, `server/`, backend configuration, and .NET API contracts. Use `backend_agent` and `$pork-pos-backend`. Business logic and SQL Server belong to the sibling .NET backend project.
- QA: `test/`, `qa/`, verification evidence, and release gates. Use `qa_agent` and `$pork-pos-qa`.
- Shared: `package.json`, `contracts/`, `scripts/`, `vercel.json`, and cross-layer documentation. Assign one owner at a time and validate all affected layers.

Use named custom agents when the user asks for the agent team or when a task has independent ownership tracks. Parallelize read-heavy analysis and tests. Sequence overlapping writes. For contract changes, the backend owner updates the contract and backend first, the frontend owner integrates second, and QA verifies last.

## Non-negotiable invariants

- Browser code calls only `/api/auth` and `/api/pos`; it never receives backend credentials or server secrets.
- Secrets are server-only and never use a public Vite prefix. Do not print environment values.
- Action names and roles stay aligned across `contracts/actions.json`, `server/repositories/contract.js`, `src/services/posApi.js`, and the .NET backend action policies.
- The proxy preserves .NET-owned sessions and authorization; never introduce a fallback data provider or synthetic catalog records.
- Schema migrations require a confirmed backup and explicit user authority.
- Integration-test records use a `TST-` prefix. Delete only records created by the test.
- Receiving weights are stored and displayed to at most three decimal places.
- Historical order and receipt data must remain readable after catalog changes.

## Verification

Run the smallest relevant checks while iterating. Before handing off a completed code change, run:

```powershell
npm.cmd run verify
```

For UI changes, also run `$pork-pos-ui-verification` against the local server. For cross-layer changes, use `$pork-pos-integration-check`. Deployment tasks must use `$pork-pos-release` and finish with `$pork-pos-release-verification`.

Report commands run, results, files changed, unverified risks, and whether any external deployment or live-data action remains.
