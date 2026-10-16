-- Who can see and change what (SPEC section 6: test every role against every table).
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
-- Migrations revoke EXECUTE by default; let the test roles use pgTAP (rolled back at the end).
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(30);

-- Test people: a System Admin, an Admin, and the Admin again with a password-only session.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'sys@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'admin@test.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'customer@test.local');
select private.make_staff('sys@test.local', 'Sys Admin', 'system_admin');
select private.make_staff('admin@test.local', 'Shop Admin', 'admin');

create function pg_temp.as_anon() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true); set local role anon; $$;
create function pg_temp.as_user(p_id text, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated', 'aal', p_aal)::text, true);
  set local role authenticated; $$;

-- ---------------- Shoppers (anon) ----------------
select pg_temp.as_anon();
select ok((select count(*) from products) > 0, 'anon reads active products');
select is((select count(*) from products where not active or deleted_at is not null), 0::bigint, 'anon never sees inactive or removed products');
select ok((select count(*) from variants) > 0, 'anon reads variants');
select is((select count(*) from settings where not is_public), 0::bigint, 'anon sees only public settings');
select is((select count(*) from orders), 0::bigint, 'anon cannot read orders');
select is((select count(*) from customers), 0::bigint, 'anon cannot read customers');
select is((select count(*) from audit_log), 0::bigint, 'anon cannot read the audit log');
select is((select count(*) from delivery_zones), 0::bigint, 'anon cannot read delivery zone table directly');
select throws_ok($$ select public.place_order('{}'::jsonb) $$, '42501', null, 'anon cannot call place_order');
select throws_ok($$ select public.quote_order('[]'::jsonb) $$, '42501', null, 'anon cannot call quote_order directly');
select lives_ok($$ select * from public.get_variant_stock(1) $$, 'anon can read live stock');
reset role;
select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')),
  array['get_variant_stock'],
  'the only database function a shopper can call directly is get_variant_stock');
select pg_temp.as_anon();
with u as (update products set price = 1 returning 1)
select is((select count(*) from u), 0::bigint, 'anon cannot change products');
reset role;

-- ---------------- Customer-looking login (not staff) ----------------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1', 'aal2');
select is((select count(*) from orders), 0::bigint, 'a non-staff login cannot read orders');
select throws_ok($$ select public.adjust_stock(1, 'adjustment', 5, 'x') $$, '42501', null, 'a non-staff login cannot adjust stock');
reset role;

-- ---------------- Admin with password only (aal1) ----------------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal1');
select is((select count(*) from stock_movements), 0::bigint, 'admin without 2FA reads nothing private');
select throws_ok($$ select public.adjust_stock(1, 'adjustment', 5, 'x') $$, '42501', null, 'admin without 2FA cannot adjust stock');
reset role;

-- ---------------- Admin with 2FA (aal2) ----------------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal2');
select ok((select count(*) from stock_movements) > 0, 'admin with 2FA reads stock movements');
select lives_ok($$ select public.adjust_stock((select min(id) from variants), 'adjustment', 1, 'recount') $$, 'admin adjusts stock');
select throws_ok($$ update variants set stock_qty = 999 where id = (select min(id) from variants) $$,
  'P0001', null, 'stock cannot be typed in directly');
select is((select count(*) from audit_log), 0::bigint, 'admin cannot read the audit log');
select lives_ok($$
  insert into products (category_id, colour_code, size_set, style_number, name, slug, price)
  values ((select id from categories where code = 'PLO'), 'BLK', 'LETTER', public.next_style_number((select id from categories where code = 'PLO')),
          'Admin Test Polo - Black', 'admin-test-polo-black', 999) $$, 'admin creates a product through the normal form path');
select is((select product_code from products where slug = 'admin-test-polo-black'), 'MN-PLO-121-BLK',
  'the product code is built by the database from the category, style and colour');
update payment_methods set instructions = 'Send Money to 01700000000' where code = 'bkash';
select is((select instructions from payment_methods where code = 'bkash'), 'Send Money to 01700000000', 'admin changes payment details');
update settings set value = '7' where key = 'checkout.max_qty_per_line';
select is((select value from settings where key = 'checkout.max_qty_per_line'), '7'::jsonb, 'admin changes order limits and other settings');
update staff set full_name = 'Renamed' where email = 'sys@test.local';
select is((select full_name from staff where email = 'sys@test.local'), 'Sys Admin', 'admin cannot change staff (System Admin only)');
select throws_ok($$ select public.log_out_all_staff() $$, '42501', null, 'admin cannot log out staff');
reset role;

-- ---------------- System Admin ----------------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1', 'aal2');
select ok((select count(*) from audit_log) > 0, 'system admin reads the audit log');
select throws_ok($$ delete from staff_roles where role_code = 'system_admin' $$,
  'P0001', null, 'a System Admin role cannot be removed');
select throws_ok($$ update staff set active = false where email = 'sys@test.local' $$,
  'P0001', null, 'a System Admin cannot be deactivated');
reset role;

select * from finish();
rollback;
