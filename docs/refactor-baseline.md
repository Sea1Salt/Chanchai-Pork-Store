# Refactor baseline

- Baseline date: 2026-08-13 (Asia/Bangkok)
- Refactor branch: `refactor/supabase-data-layer`
- Production provider: Google Apps Script / Google Sheets
- Production URL: `https://pork-pos-frontend.vercel.app`
- Known-good production deployment: `dpl_7yptoGwwU3Fpf4miUHK1knJDDUZ7`
- Phase 1 verification: Google `/api/auth` smoke test succeeded with two sellers.
- Rollback rule: keep `DATA_BACKEND=google` or omit it. Do not enable
  `supabase` until schema replay, staging import, reconciliation, and CRUD tests pass.

The refactor started from an already modified working tree containing the latest
Pork POS features. Those files are preserved on this branch; no reset, checkout,
or production data mutation was performed.
