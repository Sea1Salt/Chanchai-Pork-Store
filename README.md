# Pork POS Frontend

React/Vite frontend for the Pork POS .NET API and SQL Server database.
The browser calls only same-origin `/api/auth` and `/api/pos`. Both the local
development server and the Vercel API functions proxy these routes to .NET.
Authentication, signed sessions, roles, validation, and database writes belong
to the .NET backend. There is no alternate data-provider fallback.

## Local development

Start the sibling backend in one terminal:

```powershell
cd ..\pork-pos-backend
dotnet run --project PorkPos.Api
```

After its `/health/ready` endpoint succeeds, start this frontend:

```powershell
npm.cmd ci
npm.cmd run dev:local
```

Open `http://127.0.0.1:5173`. The local backend default is
`http://127.0.0.1:5081`; `dev:local` selects this port explicitly.
`npm.cmd run dev` uses this default unless you set the server-only
`PORK_POS_DOTNET_API_URL` in `.env.local` or the process environment to choose
a different approved local port.

To use the remote backend, stop the frontend server and run:

```powershell
npm.cmd run dev:remote
```

This selects `https://pork-store-api.nextgensea.com` and checks readiness over verified
HTTPS before starting. Restart the frontend server when switching modes.
`dev:test` remains an alias for `dev:remote`.
Do not bypass certificate validation. `dev:ui` and `vite preview` serve the UI
only; they do not start the API proxy.

## Vercel setup

Set `PORK_POS_DOTNET_API_URL=https://pork-store-api.nextgensea.com` as a **server-only**
environment variable for each intended Preview/Production deployment. This
variable has no `VITE_` prefix. Deployed API functions reject missing or invalid
configuration instead of selecting another database.

Vercel builds `dist/` and serves `api/auth.js` and `api/pos.js` as functions.
`dev:remote` is a development command and is not the Vercel build command.
See [the .NET setup guide](docs/dotnet-backend-setup.md) for origins, cookies,
verification, and rollout limits before deployment.

Database credentials, PIN pepper, and session-signing keys stay on the .NET
server. They are not needed by this frontend project or its Vercel proxy.

## Verification

```powershell
npm.cmd run verify
npm.cmd run smoke:local -- --auth
```

The verification gate runs deterministic tests, the frontend/proxy action
contract check, security-boundary checks, and a production build. It does not
prove the deployed .NET version or perform live writes. Check the intended
backend and Vercel Preview separately before a production release.

## Structure

```text
api/                    Vercel entry points
server/dotnet-proxy.js   Shared local/Vercel .NET transport
server/dev.js           Vite development server and API adapter
contracts/actions.json  Action/role contract
src/services/posApi.js  Browser API client
src/features/           React feature modules
test/                   Deterministic tests
docs/                   Setup and architecture
```

`@/*` imports are configured in `vite.config.js` and `jsconfig.json`.
Project agent ownership lives in the scoped `AGENTS.md` files. Use
[the release checklist](qa/release-checklist.md) before deployment.
