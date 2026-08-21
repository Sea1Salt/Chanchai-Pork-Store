# Google Apps Script and Sheets ownership

This tree belongs to `backend_agent`. Always use `$pork-pos-apps-script`; also use `$pork-pos-contract-change` when the web API changes.

- Treat `Code.gs` as production database code. Preserve UTF-8 text and existing Sheet data.
- Keep Web App actions in `API_ACTIONS`; editor-only maintenance functions must never be exposed there.
- Validate the app token before dispatch and validate actor roles for protected actions.
- Prefer one read per Sheet per request, batch `setValues`, and grouped row deletion.
- Use `LockService` for sequence generation, conflicting updates, and multi-row mutations.
- Preserve historical OrderItems and PorkReceiptItems when a Product is removed.
- Escape or neutralize user-controlled values that could become spreadsheet formulas.
- Never run `setupDatabase`, migrations, cleanup, token rotation, or live deletion without explicit user authority.
- Before a schema migration: create and confirm a backup, document rollback, then deploy a new Apps Script version.
