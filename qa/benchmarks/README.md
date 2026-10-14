# Orders and receiving benchmark

This benchmark is read-only. Run it only against an authorized Preview deployment connected to an isolated .NET test database with verified fixtures using prefix `TST-QA-PERF-`.

## Preconditions

- Create and verify fixtures through the separately authorized .NET backend workflow. This frontend repository does not create database fixtures.
- The isolated fixture contains exactly 50 Customers, 500 Orders, 2,000 OrderItems, 100 PorkReceipts, and 1,000 PorkReceiptItems across 15 days.
- Use a newly created browser profile under the operating-system temporary directory. Authenticate it manually without putting a PIN or cookie in a command, file, or report.
- Sign in as the test **Admin** seller so the read-only `getPorkReceipts` benchmark can run.
- Do not run fixture setup against the production database.

## Ephemeral Playwright run

```powershell
$env:POS_BASE_URL = "https://authorized-preview.example"
$env:POS_BENCH_RECEIVING_MONTH = "2026-08"
$env:POS_PROFILE_DIR = Join-Path ([System.IO.Path]::GetTempPath()) "pork-pos-orders-500-profile"
$env:POS_PLAYWRIGHT_ROOT = Join-Path ([System.IO.Path]::GetTempPath()) "pork-pos-orders-500-playwright"
$env:POS_BENCH_HEADLESS = "true"
npm install --prefix $env:POS_PLAYWRIGHT_ROOT --no-save --no-package-lock @playwright/test
& (Join-Path $env:POS_PLAYWRIGHT_ROOT "node_modules/.bin/playwright.cmd") install chromium
node qa/benchmarks/orders-500.bench.spec.mjs
```

The runner performs one initial load, ten sequential same-origin `getInitialData` reads, ten sequential `getPorkReceipts` reads, five reloads, and timed Dashboard/Orders/Receiving/search/status/category/modal interactions. It prints one sanitized JSON record containing numeric timings/counts and request errors grouped only by method, path, and status.

Copy numeric results into [orders-500.report.md](./orders-500.report.md). Never paste cookies, PINs, database credentials, response payloads, customer/order text, or browser profile paths.

Fixture retention and cleanup require a recorded test scope. Delete only records created by the authorized test; never clear the database.
