begin;

create policy sellers_deny_browser on public.sellers
  for all to anon, authenticated using (false) with check (false);
create policy customers_deny_browser on public.customers
  for all to anon, authenticated using (false) with check (false);
create policy products_deny_browser on public.products
  for all to anon, authenticated using (false) with check (false);
create policy orders_deny_browser on public.orders
  for all to anon, authenticated using (false) with check (false);
create policy order_items_deny_browser on public.order_items
  for all to anon, authenticated using (false) with check (false);
create policy pork_receipts_deny_browser on public.pork_receipts
  for all to anon, authenticated using (false) with check (false);
create policy pork_receipt_items_deny_browser on public.pork_receipt_items
  for all to anon, authenticated using (false) with check (false);
create policy audit_events_deny_browser on public.audit_events
  for all to anon, authenticated using (false) with check (false);
create policy id_counters_deny_browser on public.id_counters
  for all to anon, authenticated using (false) with check (false);

commit;
