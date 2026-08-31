# Order load fixture QA matrix

All automated cases run against deterministic in-memory Apps Script doubles. They must not open or mutate a live spreadsheet.

| Area | Acceptance | Blocking condition |
| --- | --- | --- |
| Spreadsheet configuration | A non-blank Script Property `PORK_POS_SPREADSHEET_ID` overrides the source fallback; missing or blank property uses the existing fallback ID. The resolved spreadsheet is cached per request. | Property is ignored, blank disables the fallback, or secrets/IDs are included in logs or returned metadata. |
| Maintenance boundary | `seedOrderLoadTestData`, `verifyOrderLoadTestData`, and `cleanupOrderLoadTestData` exist as editor-only functions and are absent from `API_ACTIONS`, contracts, repository actions, and browser services. | Any fixture function is remotely callable. |
| Seed cardinality | A clean seed creates exactly 50 Customers, 500 Orders, and 2,000 OrderItems under the dedicated `TST-QA-PERF-` fixture prefix. | Any count differs, a non-fixture row changes, or item/order ownership is inconsistent. |
| Date distribution | The 500 Orders span exactly 15 consecutive date keys. Every bucket contains 33 or 34 Orders, and the bucket total is 500. | Missing/extra date, non-consecutive keys, bucket outside 33–34, or total mismatch. |
| Idempotency | Re-running seed on a complete fixture returns the same counts, date buckets, and deterministic signature with zero changed rows. | Duplicate rows, signature drift, or a second run mutates fixture/non-fixture data. |
| Partial fixture safety | If any fixture sheet is partial, duplicated, malformed, or count-inconsistent, seed fails closed before writes. | Seed repairs, replaces, appends to, or deletes a partial fixture automatically. |
| Verification metadata | Verify returns only safe metadata: fixture prefix, three counts, 15 date buckets, first/last date keys, deterministic integrity/signature, and status/change counts. | Row contents, customer/order data, spreadsheet ID, token, PIN, or unrelated counts are returned/logged. |
| Cleanup scope | Cleanup batch-removes only rows owned by the dedicated fixture prefix, including OrderItems before/with Orders, and preserves every non-fixture row. A second cleanup removes zero rows. | Non-fixture data changes, only part of the fixture is removed, cleanup is row-by-row when batching is available, or reported counts disagree. |

## Benchmark report structure

Record the following without spreadsheet IDs, tokens, PINs, customer payloads, or row contents:

```text
Build/source revision:
Environment: local VM | Apps Script preview | production
Fixture prefix and deterministic signature:
Verified cardinality: customers / orders / orderItems
Date range and bucket counts:

Operation: initial-data load | Orders page open | date filter | search/status filter
Warm-up runs:
Measured runs:
Client duration ms: min / median / p95 / max
Apps Script duration ms: min / median / p95 / max
HTTP status and safe error code:
Response bytes:
Rendered order-card count:
Browser console/network errors:

Cleanup result: customers / orders / orderItems removed
Post-cleanup verification:
Non-fixture sentinel unchanged: yes/no
Gate: PASS | CONDITIONAL PASS | BLOCK
Residual risks:
```

Production or preview benchmarks require explicit authorization, a confirmed fixture signature before cleanup, and proof that cleanup removed only records created by that fixture run.
