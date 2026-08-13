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

## Data backend

The browser uses a provider-neutral API client:

```text
src/services/posApi.js
api/auth.js
api/pos.js
server/repositories/
```

`DATA_BACKEND=google` is the default and continues to use the current Apps Script
deployment. Follow `docs/google-sheets-setup.md` for the existing backend and
`docs/supabase-migration.md` for the staged Supabase migration. The Supabase
provider is deliberately disabled until its schema and security gates pass.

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
