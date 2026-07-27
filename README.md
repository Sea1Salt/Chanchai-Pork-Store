# Pork POS Frontend

React/Vite project generated from `pork_pos_first_page_mockup.jsx`.

## Scripts

```bash
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

The dev server is configured for Vite. On Windows PowerShell, use `npm.cmd` if `npm` is blocked by the script execution policy.

## Google Sheets

Google Sheets setup files are in:

```text
apps-script/Code.gs
docs/google-sheets-setup.md
src/services/googleSheetsApi.js
```

Follow `docs/google-sheets-setup.md` to create the Sheet tabs, deploy the Apps Script Web App, and configure `.env.local`.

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
