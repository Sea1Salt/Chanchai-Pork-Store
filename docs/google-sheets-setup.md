# Google Sheets Setup

Sheet:

https://docs.google.com/spreadsheets/d/1kfGZhaoCX6SjoILRo9EQwxuJXv8lCNohQ9FmWDitJrk/edit?usp=sharing

## 1. Add Apps Script

1. Open the Google Sheet.
2. Go to **Extensions > Apps Script**.
3. Paste the contents of `apps-script/Code.gs`.
4. Save the project.

## 2. Existing database: backup and migrate

Do not run `setupDatabase` on an existing database because it clears the managed sheets.

1. Paste and save the new `apps-script/Code.gs`.
2. Run `backupDatabase` from the Apps Script editor.
3. Confirm the returned backup file exists in Google Drive.
4. Run `migrateDatabase`.
5. Run `setAppToken` only when creating or rotating the application token.

For a brand-new empty spreadsheet only, run `setupDatabase` before `setAppToken`.

Copy the token printed by `setAppToken` from the Apps Script execution log.

## 3. Deploy as Web App

1. Click **Deploy > New deployment**.
2. Select type **Web app**.
3. Execute as: **Me**.
4. Who has access: **Anyone**.
5. Deploy a new version after every backend code change.
6. Copy the Web App URL ending in `/exec`.

## 4. Configure local app

Create `.env.local`:

```text
VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
VITE_GOOGLE_SCRIPT_TOKEN=TOKEN_FROM_SET_APP_TOKEN
```

Restart the dev server after editing `.env.local`.

## Tables

The setup script creates:

- `Sellers`
- `Customers`
- `Products`
- `Orders`
- `OrderItems`
- `AuditLog`

`AuditLog` stores only timestamp, action, success state, entity type/id, and result code. It must not contain tokens, customer details, request bodies, PINs, or order contents.

## Maintenance

The following functions are editor-only and are intentionally unavailable through the Web App API:

- `backupDatabase`
- `migrateDatabase`
- `setupDatabase`
- `cleanupTestData`

Temporary integration-test records must use IDs beginning with `TST-`. Run `cleanupTestData` from the editor if an interrupted test leaves temporary records.
