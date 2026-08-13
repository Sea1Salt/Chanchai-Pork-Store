# Google Sheets to Supabase migration

## Current state

Phase 1 introduces a provider-neutral boundary without changing production data.

- Browser code calls `/api/auth` and `/api/pos` through `src/services/posApi.js`.
- Server handlers call the selected repository through `server/repositories/index.js`.
- `DATA_BACKEND` defaults to `google`, so existing local and Vercel environments keep working.
- The Supabase repository intentionally fails closed until schema, RLS, import validation, and contract tests are complete.
- `src/services/googleSheetsApi.js` remains only as a temporary compatibility export.

Do not set `DATA_BACKEND=supabase` in production yet.

Staging Supabase project: `aastktqvdnxjjzefsrhv` (`Pork POS`, Singapore).
The initial schema is applied there, but it contains no production data and is
not connected to Vercel.

## Safety rules

- Keep `SUPABASE_SERVICE_ROLE_KEY` server-only. Never use a `VITE_*` variable for it.
- Copy the Apps Script `PIN_PEPPER` into server-only `SELLER_PIN_PEPPER` during cutover; seller hashes cannot be verified without it.
- Enable Row Level Security on every table exposed through the Supabase API.
- Validate roles again on the server; UI navigation is not authorization.
- Preserve `client_request_id` uniqueness for idempotent create operations.
- Preserve `updated_at` comparisons for optimistic concurrency on updates/deletes.
- Keep the Google provider available for rollback until Supabase has passed reconciliation.
- Never import test rows into production without a `TST-` prefix and cleanup plan.

## Migration phases

1. **Boundary (current):** provider selector, neutral client service, Google as default, fail-closed Supabase placeholder.
2. **Schema:** create SQL migrations for sellers, customers, products, orders/items, receipts/items, and audit events; add indexes on foreign keys and query filters.
3. **Repository:** implement Supabase queries/RPC transactions behind the existing action contract.
4. **Import:** export Sheets, normalize IDs/dates/booleans/JSON, import into staging, then reconcile counts and monetary totals.
5. **Shadow validation:** compare read results from both providers without dual-writing business mutations.
6. **Cutover:** maintenance window, final delta import, switch `DATA_BACKEND`, run CRUD smoke tests, then reopen writes.
7. **Rollback window:** retain the Sheets snapshot and Google repository until production metrics and reconciliation remain stable.

## Acceptance gates before cutover

- Automated tests and production build pass.
- RLS tests prove Seller, Manager, and Admin boundaries.
- All mutations are atomic and idempotent.
- Row counts, order totals, receipt totals, and active catalog counts reconcile.
- Login, orders, customer profiles, catalog, sellers, PDF flow, and pork receipts pass end-to-end tests.
- Backup restore and rollback steps are rehearsed.

## Local verification status

The repository is initialized with Supabase CLI 2.114.0. This workstation does
not currently have a Docker-compatible runtime, so `supabase db reset` cannot
yet replay the migration locally. Static migration contract tests are present,
but a successful local reset or isolated staging apply is still a mandatory
gate before any remote schema change.
