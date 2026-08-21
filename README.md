# Pork POS Frontend

React/Vite project generated from `pork_pos_first_page_mockup.jsx`.

## Scripts

```bash
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

`npm run dev` starts the secure local adapter so both the Vite UI and the same
protected `/api` handlers used by Vercel are available. `npm run dev:ui` is
UI-only and cannot connect to Google Sheets. On Windows PowerShell, use `npm.cmd`
if `npm` is blocked by the script execution policy.

## Google Sheets backend

The browser uses a provider-neutral API client:

```text
src/services/posApi.js
api/auth.js
api/pos.js
server/repositories/
```

The server repository uses the current Google Apps Script deployment directly.
Follow `docs/google-sheets-setup.md` to configure the Google Sheet tabs, Apps
Script deployment, app token, and Vercel environment variables.

## Structure

```text
apps-script/
  Code.gs
docs/
  google-sheets-setup.md
src/
  App.jsx
  main.jsx
  index.css
  components/ui/
    button.jsx
    card.jsx
    input.jsx
```

`@/*` imports are configured in `vite.config.js` and `jsconfig.json`.

## Codex agent team

This repository includes project-scoped Codex agents for frontend, backend, and QA work under `.codex/agents/`. Repository skills live under `.agents/skills/`, and ownership rules live in the root and scoped `AGENTS.md` files.

Run the complete local verification gate with:

```bash
npm.cmd run verify
```

See `docs/agent/architecture.md` for routing and `qa/release-checklist.md` for release gates.
