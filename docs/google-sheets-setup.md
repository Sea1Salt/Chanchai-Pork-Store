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

1. Run `backupDatabase` from the Apps Script editor before changing the schema.
2. Confirm the returned backup file exists in Google Drive.
3. Paste and save the new `apps-script/Code.gs`.
4. Run `migratePorkReceiptsSchema` to create only `PorkReceipts` and `PorkReceiptItems` after making a fresh backup.
5. Run `migrateProductCategorySchema` once to add `Products.category` and backfill existing catalog rows without clearing product data.
6. For a full schema alignment during planned maintenance, run `migrateDatabase` instead.
7. Run `migrateSellerPins` once. This hashes the existing PINs and clears their plaintext values.
8. Do not run `setPinPepper` after `migrateSellerPins`; rotating the pepper invalidates every PIN.
9. Run `setAppToken` only when creating or rotating the application token.

If `backupDatabase` requests Google Drive permission, choose **Advanced**, continue to the
project, and approve it while signed in as the spreadsheet owner.

Do not continue if the backup cannot be confirmed.

For a brand-new empty spreadsheet only, run `setupDatabase` before `setAppToken`.

Copy the token printed by `setAppToken` from the Apps Script execution log.

## 3. Deploy as Web App

1. Click **Deploy > New deployment**.
2. Select type **Web app**.
3. Execute as: **Me**.
4. Who has access: **Anyone**.
5. Deploy a new version after every backend code change.
6. Copy the Web App URL ending in `/exec`.

## 4. Configure the server-only environment

Create `.env.local`:

```text
GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
GOOGLE_SCRIPT_TOKEN=TOKEN_FROM_SET_APP_TOKEN
SESSION_SECRET=AT_LEAST_32_RANDOM_CHARACTERS
ALLOWED_ORIGINS=http://127.0.0.1:5173,http://localhost:5173
```

Generate `SESSION_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set the same names in **Vercel > Project Settings > Environment Variables** for
Production and Preview. These variables must not start with `VITE_`.

Run the full local stack with `npm run dev`. It serves the same protected API
handlers used on Vercel. `npm run dev:ui` runs only Vite and cannot serve
`/api/auth` or `/api/pos`.

After the secured frontend is deployed successfully, rotate the Apps Script token,
update `GOOGLE_SCRIPT_TOKEN` in Vercel, and redeploy. Remove the old
`VITE_GOOGLE_SCRIPT_URL` and `VITE_GOOGLE_SCRIPT_TOKEN` variables from Vercel.

## Tables

The setup script creates:

- `Sellers`
- `Customers`
- `Products`
- `Orders`
- `OrderItems`
- `PorkReceipts`
- `PorkReceiptItems`
- `AuditLog`

`AuditLog` stores only timestamp, action, success state, entity type/id, and result code. It must not contain tokens, customer details, request bodies, PINs, or order contents.

## Maintenance

The following functions are editor-only and are intentionally unavailable through the Web App API:

- `backupDatabase`
- `migrateDatabase`
- `setupDatabase`
- `cleanupTestData`
- `migrateSellerPins`
- `migratePorkReceiptsSchema`
- `migrateProductCategorySchema`
- `setPinPepper`

Temporary integration-test records must use IDs beginning with `TST-`. Run `cleanupTestData` from the editor if an interrupted test leaves temporary records.
