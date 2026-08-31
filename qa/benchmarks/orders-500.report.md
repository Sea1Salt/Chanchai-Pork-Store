# Orders and receiving benchmark report

- Build/source revision:
- Environment: local / preview / production
- Fixture fingerprint:
- Verified counts: Customers 50 / Orders 500 / OrderItems 2,000 / PorkReceipts 100 / PorkReceiptItems 1,000
- Date buckets: Orders 15 (33–34 each); PorkReceipts 15 (6–7 each)

| Measurement | Runs | Median ms | p95 ms | Max ms | Bytes / nodes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Initial load: client / upstream / parse | 1 |  |  |  |  |
| Sequential `getInitialData`: client / upstream / parse | 10 |  |  |  |  |
| Sequential `getPorkReceipts`: client / upstream / parse | 10 |  |  |  |  |
| Reload: navigation / UI ready / FCP / LCP | 5 |  |  |  |  |
| Long tasks | 5 |  |  |  |  |
| Dashboard / Orders / Receiving navigation | 1 each |  |  |  |  |
| Search / status / category / modal | 1 each |  |  |  |  |

- HTTP errors by method/path/status:
- Browser page/console error counts:
- Fixture retention authorized: yes
- Non-fixture data unchanged: yes / no
- Gate: PASS / CONDITIONAL PASS / BLOCK
- Residual risks:
