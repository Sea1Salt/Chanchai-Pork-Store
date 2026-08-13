# Supabase schema map

The first migration mirrors the current Google Sheets contract while using
database-native names and constraints.

| Google Sheet | Supabase table | Notes |
| --- | --- | --- |
| Sellers | `sellers` | Keeps the existing app session model; PIN hashes remain server-only. |
| Customers | `customers` | Profile maps stay as validated JSONB during the compatibility phase. |
| Products | `products` | Unique normalized name, category check, and active-state index. |
| Orders | `orders` | `client_request_id` is unique for idempotent creates. |
| OrderItems | `order_items` | Child rows cascade on order deletion and keep product/name snapshots. |
| PorkReceipts | `pork_receipts` | Month queries use `received_at`; create requests are deduplicated. |
| PorkReceiptItems | `pork_receipt_items` | Child rows cascade and preserve catalog/custom snapshots. |
| AuditLog | `audit_events` | Stores action/result/entity/actor only, not PINs or personal payloads. |

`id_counters` is new. Transactional RPC functions will use it to allocate
`S###`, `P###`, `ORD-YYYYMMDD-###`, and `RCV-YYYYMMDD-###` safely under
concurrent requests.

All tables have RLS enabled and grant no access to `anon` or `authenticated`.
The existing Vercel API remains the sole application boundary and will use the
server-only service role during the compatibility migration.
