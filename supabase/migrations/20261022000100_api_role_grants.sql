-- Found Oct 22 on the first production deploy: hosted Supabase projects no longer give the API
-- roles (anon, authenticated, service_role) table and sequence privileges by default; only the
-- local CLI still does. Every query failed with "permission denied for table ...".
-- This writes the local defaults out explicitly, so production matches local and the pgTAP tests.
-- Access is still decided by RLS (on for every table) and by the revokes repeated below.
-- On a database that already has these grants (local) it changes nothing.

grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select, update on all sequences in schema public to anon, authenticated, service_role;

-- Tables created by later migrations get the same.
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant usage, select, update on sequences to anon, authenticated, service_role;

-- Repeat the narrowing from earlier migrations (the grants above would undo it).
-- ..._orders.sql: order tables are written only through functions; staff edit the two notes.
revoke insert, update, delete on public.customers, public.orders, public.order_items,
  public.order_payments, public.order_status_history from anon, authenticated;
grant update (note) on public.customers to authenticated;
grant update (admin_note) on public.orders to authenticated;
-- ..._order_admin.sql: the customer list is staff only.
revoke all on public.customer_stats from anon;

-- Functions stay closed unless granted (..._foundation.sql). This one missed service_role, which
-- the local CLI grants by default.
grant execute on function public.save_push_subscription(text, text, text, text) to service_role;
