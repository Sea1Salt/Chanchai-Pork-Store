import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const migration = fs.readFileSync(
  new URL("../supabase/migrations/20260813073639_initial_pos_schema.sql", import.meta.url),
  "utf8"
);

const protectedTables = [
  "sellers",
  "customers",
  "products",
  "orders",
  "order_items",
  "pork_receipts",
  "pork_receipt_items",
  "audit_events",
  "id_counters",
];

test("Supabase migration creates and protects every application table", () => {
  protectedTables.forEach((table) => {
    assert.match(migration, new RegExp(`create table public\\.${table}\\b`, "i"));
    assert.match(migration, new RegExp(`alter table public\\.${table} enable row level security`, "i"));
    assert.match(migration, new RegExp(`revoke all on table public\\.${table} from anon, authenticated`, "i"));
  });
});

test("Supabase child rows cascade and idempotency keys are unique", () => {
  assert.match(migration, /order_id text not null references public\.orders\(order_id\).*on delete cascade/i);
  assert.match(migration, /receipt_id text not null references public\.pork_receipts\(receipt_id\).*on delete cascade/i);
  assert.match(migration, /orders_client_request_uidx/i);
  assert.match(migration, /pork_receipts_client_request_uidx/i);
});

test("global and date-scoped ID counters cannot contain null key parts", () => {
  assert.match(migration, /date_key date not null default date '1970-01-01'/i);
  assert.match(migration, /primary key \(scope, date_key\)/i);
});

test("Supabase service credentials are documented as server-only", () => {
  const exampleEnv = fs.readFileSync(new URL("../.env.example", import.meta.url), "utf8");
  assert.match(exampleEnv, /^SUPABASE_SERVICE_ROLE_KEY=/m);
  assert.match(exampleEnv, /^SELLER_PIN_PEPPER=/m);
  assert.doesNotMatch(exampleEnv, /^VITE_SUPABASE_SERVICE_ROLE_KEY=/m);
});

test("Supabase migration grants only the server role and revokes browser defaults", () => {
  assert.match(migration, /grant select, insert, update, delete on table public\.orders to service_role/i);
  assert.match(migration, /grant usage, select on all sequences in schema public to service_role/i);
  assert.match(migration, /alter default privileges for role postgres in schema public\s+revoke select, insert, update, delete on tables from anon, authenticated/i);
  assert.doesNotMatch(migration, /grant\s+(?:select|insert|update|delete|all)[^;]*\s+to\s+(?:anon|authenticated)/i);
});
