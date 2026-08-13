begin;

create table public.sellers (
  id text primary key,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  role text not null default 'Seller' check (role in ('Seller', 'Manager', 'Admin')),
  today_orders integer not null default 0 check (today_orders >= 0),
  pin_hash text not null,
  pin_salt text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index sellers_normalized_name_uidx
  on public.sellers (lower(regexp_replace(btrim(name), '\s+', ' ', 'g')));
create index sellers_active_role_idx on public.sellers (active, role);

create table public.customers (
  id text primary key,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  address text not null default '' check (char_length(address) <= 2000),
  note text not null default '' check (char_length(note) <= 2000),
  active boolean not null default true,
  custom_prices jsonb not null default '{}'::jsonb check (jsonb_typeof(custom_prices) = 'object'),
  saved_product_ids jsonb not null default '[]'::jsonb check (jsonb_typeof(saved_product_ids) = 'array'),
  saved_custom_products jsonb not null default '[]'::jsonb check (jsonb_typeof(saved_custom_products) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index customers_active_name_idx on public.customers (active, name);

create table public.products (
  id text primary key,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  price numeric(14, 2) not null default 0 check (price >= 0 and price <= 1000000),
  image_key text not null default '',
  category text not null default 'other' check (
    category in ('primary', 'bone-skin', 'cut-minced', 'trim', 'offal', 'processed', 'shabu-grill', 'addon', 'other')
  ),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index products_normalized_name_uidx
  on public.products (lower(regexp_replace(btrim(name), '\s+', ' ', 'g')));
create index products_active_category_idx on public.products (active, category, id);

create table public.orders (
  order_id text primary key,
  client_request_id text,
  order_time text not null default '' check (char_length(order_time) <= 80),
  seller_id text not null references public.sellers(id) on update cascade on delete restrict,
  seller_name text not null check (char_length(btrim(seller_name)) between 1 and 120),
  customer_id text not null default 'GENERAL_CUSTOMER',
  customer_name text not null default '' check (char_length(customer_name) <= 160),
  phone text not null default '' check (char_length(phone) <= 40),
  total numeric(16, 2) not null check (total >= 0 and total <= 100000000),
  payment_status text not null check (payment_status in ('paid', 'unpaid')),
  delivery_status text not null check (delivery_status in ('pickup', 'pending', 'delivered')),
  order_status text not null check (order_status in ('active', 'completed', 'cancelled')),
  delivery_address text not null default '' check (char_length(delivery_address) <= 2000),
  note text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_client_request_id_format check (
    client_request_id is null or char_length(btrim(client_request_id)) between 1 and 100
  )
);

create unique index orders_client_request_uidx
  on public.orders (client_request_id)
  where client_request_id is not null;
create index orders_created_at_idx on public.orders (created_at desc);
create index orders_seller_created_idx on public.orders (seller_id, created_at desc);
create index orders_customer_created_idx on public.orders (customer_id, created_at desc);
create index orders_status_idx on public.orders (order_status, payment_status, delivery_status);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(order_id) on update cascade on delete cascade,
  product_id text not null,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  amount numeric(16, 2) not null check (amount > 0 and amount <= 100000000),
  weight numeric(16, 3) not null check (weight > 0 and weight <= 100000),
  price numeric(14, 2) not null check (price > 0 and price <= 1000000),
  unique (order_id, product_id)
);

create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);

create table public.pork_receipts (
  receipt_id text primary key,
  client_request_id text not null check (char_length(btrim(client_request_id)) between 1 and 100),
  received_at timestamptz not null,
  source_name text not null default '' check (char_length(source_name) <= 160),
  receiver_id text not null references public.sellers(id) on update cascade on delete restrict,
  receiver_name text not null check (char_length(btrim(receiver_name)) between 1 and 120),
  total_cost numeric(16, 2) not null check (total_cost > 0 and total_cost <= 100000000),
  total_weight numeric(16, 3) not null check (total_weight > 0 and total_weight <= 100000),
  note text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index pork_receipts_client_request_uidx on public.pork_receipts (client_request_id);
create index pork_receipts_received_at_idx on public.pork_receipts (received_at desc);
create index pork_receipts_receiver_date_idx on public.pork_receipts (receiver_id, received_at desc);

create table public.pork_receipt_items (
  id bigint generated always as identity primary key,
  receipt_id text not null references public.pork_receipts(receipt_id) on update cascade on delete cascade,
  product_id text not null,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  amount numeric(16, 2) not null check (amount > 0 and amount <= 100000000),
  weight numeric(16, 3) not null check (weight > 0 and weight <= 100000),
  unit_cost numeric(14, 2) not null check (unit_cost > 0 and unit_cost <= 1000000),
  custom_item boolean not null default false,
  unique (receipt_id, product_id),
  constraint pork_receipt_custom_product_id check (
    not custom_item or left(product_id, 7) = 'CUSTOM_'
  )
);

create index pork_receipt_items_receipt_id_idx on public.pork_receipt_items (receipt_id);
create index pork_receipt_items_product_id_idx on public.pork_receipt_items (product_id);

create table public.audit_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  action text not null check (char_length(btrim(action)) between 1 and 100),
  ok boolean not null,
  entity_type text not null default '' check (char_length(entity_type) <= 80),
  entity_id text not null default '' check (char_length(entity_id) <= 160),
  code text not null default '' check (char_length(code) <= 100),
  actor_id text not null default '' check (char_length(actor_id) <= 80)
);

create index audit_events_occurred_at_idx on public.audit_events (occurred_at desc);
create index audit_events_actor_date_idx on public.audit_events (actor_id, occurred_at desc);
create index audit_events_entity_idx on public.audit_events (entity_type, entity_id, occurred_at desc);

create table public.id_counters (
  scope text not null,
  date_key date not null default date '1970-01-01',
  value integer not null default 0 check (value >= 0),
  updated_at timestamptz not null default now(),
  primary key (scope, date_key)
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger sellers_set_updated_at before update on public.sellers
  for each row execute function public.set_updated_at();
create trigger customers_set_updated_at before update on public.customers
  for each row execute function public.set_updated_at();
create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger orders_set_updated_at before update on public.orders
  for each row execute function public.set_updated_at();
create trigger pork_receipts_set_updated_at before update on public.pork_receipts
  for each row execute function public.set_updated_at();

alter table public.sellers enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.pork_receipts enable row level security;
alter table public.pork_receipt_items enable row level security;
alter table public.audit_events enable row level security;
alter table public.id_counters enable row level security;

-- The application currently authenticates through its server-side signed session.
-- No anon/authenticated policies are created: browser access is denied by default.
revoke all on table public.sellers from anon, authenticated;
revoke all on table public.customers from anon, authenticated;
revoke all on table public.products from anon, authenticated;
revoke all on table public.orders from anon, authenticated;
revoke all on table public.order_items from anon, authenticated;
revoke all on table public.pork_receipts from anon, authenticated;
revoke all on table public.pork_receipt_items from anon, authenticated;
revoke all on table public.audit_events from anon, authenticated;
revoke all on table public.id_counters from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

grant select, insert, update, delete on table public.sellers to service_role;
grant select, insert, update, delete on table public.customers to service_role;
grant select, insert, update, delete on table public.products to service_role;
grant select, insert, update, delete on table public.orders to service_role;
grant select, insert, update, delete on table public.order_items to service_role;
grant select, insert, update, delete on table public.pork_receipts to service_role;
grant select, insert, update, delete on table public.pork_receipt_items to service_role;
grant select, insert, update, delete on table public.audit_events to service_role;
grant select, insert, update, delete on table public.id_counters to service_role;
grant usage, select on all sequences in schema public to service_role;

alter default privileges for role postgres in schema public
  revoke select, insert, update, delete on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public
  revoke usage, select on sequences from anon, authenticated;

commit;
