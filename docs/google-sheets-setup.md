# Google Sheets Setup

Sheet:

https://docs.google.com/spreadsheets/d/1kfGZhaoCX6SjoILRo9EQwxuJXv8lCNohQ9FmWDitJrk/edit?usp=sharing

## 1. Add Apps Script

1. Open the Google Sheet.
2. Go to **Extensions > Apps Script**.
3. Paste the contents of `apps-script/Code.gs`.
4. Save the project.

## 2. Create tables

Run these functions in Apps Script:

1. `setupDatabase`
2. `setAppToken`

Copy the token printed by `setAppToken` from the Apps Script execution log.

## 3. Deploy as Web App

1. Click **Deploy > New deployment**.
2. Select type **Web app**.
3. Execute as: **Me**.
4. Who has access: **Anyone**.
5. Deploy.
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
- `PriceHistory`
