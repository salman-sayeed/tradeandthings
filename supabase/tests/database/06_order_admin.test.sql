-- Admin orders area (docs/ADMIN.md 4.2 to 4.5): push devices, customer figures, note audit.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000006a1', 'admin-a@test.local'),
  ('00000000-0000-0000-0000-0000000006a2', 'admin-b@test.local'),
  ('00000000-0000-0000-0000-0000000006c1', 'not-staff@test.local');
select private.make_staff('admin-a@test.local', 'Admin A', 'admin');
select private.make_staff('admin-b@test.local', 'Admin B', 'admin');

create function pg_temp.as_user(p_id text, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated', 'aal', p_aal)::text, true);
  set local role authenticated; $$;

-- ---------------- Push devices ----------------
select pg_temp.as_user('00000000-0000-0000-0000-0000000006a1', 'aal2');
select lives_ok($$ select public.save_push_subscription('https://push.example/device-1', repeat('k', 40), repeat('a', 16), 'Test browser') $$,
  'an admin saves a device');
select is((select count(*) from push_subscriptions), 1::bigint, 'and sees it');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000006a2', 'aal2');
select is((select count(*) from push_subscriptions), 0::bigint, 'another admin does not see it');
delete from push_subscriptions where endpoint = 'https://push.example/device-1';
reset role;
select is((select count(*) from push_subscriptions), 1::bigint, 'nor delete it');

select pg_temp.as_user('00000000-0000-0000-0000-0000000006a2', 'aal2');
select lives_ok($$ select public.save_push_subscription('https://push.example/device-1', repeat('k', 40), repeat('a', 16)) $$,
  'the same browser saved by another admin');
reset role;
select is((select user_id::text from push_subscriptions where endpoint = 'https://push.example/device-1'),
  '00000000-0000-0000-0000-0000000006a2', 'moves to the person who turned alerts on last');

select pg_temp.as_user('00000000-0000-0000-0000-0000000006a1', 'aal1');
select throws_ok($$ select public.save_push_subscription('https://push.example/device-2', repeat('k', 40), repeat('a', 16)) $$,
  '42501', null, 'an admin without 2FA cannot save a device');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000006c1', 'aal2');
select throws_ok($$ select public.save_push_subscription('https://push.example/device-3', repeat('k', 40), repeat('a', 16)) $$,
  '42501', null, 'a non-staff login cannot save a device');
reset role;
select throws_ok($$ insert into push_subscriptions (user_id, endpoint, p256dh, auth)
  values ('00000000-0000-0000-0000-0000000006a1', 'http://insecure.example/x', repeat('k', 40), repeat('a', 16)) $$,
  '23514', null, 'only https push endpoints are stored');

-- ---------------- Customer figures ----------------
insert into customers (id, phone, full_name) overriding system value values (90001, '01711000001', 'Test Customer');
select set_config('app.maintained_write', 'on', true);
insert into orders (order_number, customer_id, status, payment_method, subtotal, delivery_charge, total,
                    customer_name, phone, district_name, area_name, address)
values ('TT-000000000001', 90001, 'delivered', 'cod', 1000, 100, 1100, 'Test Customer', '01711000001', 'Dhaka', 'Mirpur', 'House 1, Road 2, Mirpur'),
       ('TT-000000000002', 90001, 'cancelled', 'cod', 500, 100, 600, 'Test Customer', '01711000001', 'Dhaka', 'Mirpur', 'House 1, Road 2, Mirpur');

select pg_temp.as_user('00000000-0000-0000-0000-0000000006a1', 'aal2');
select results_eq(
  $$ select orders, delivered, cancelled, total_spent from customer_stats where id = 90001 $$,
  $$ values (2, 1, 1, 1100) $$,
  'customer figures count orders, delivered, cancelled and delivered spend');
update customers set note = 'Calls before delivery' where id = 90001;
update orders set admin_note = 'Checked by phone' where order_number = 'TT-000000000001';
reset role;
select is((select count(*) from audit_log where table_name in ('customers', 'orders') and action = 'update'), 2::bigint,
  'both staff notes are in the audit log');

select pg_temp.as_user('00000000-0000-0000-0000-0000000006c1', 'aal2');
select is((select count(*) from customer_stats), 0::bigint, 'a non-staff login sees no customer figures');
reset role;
set local role anon;
select throws_ok($$ select * from customer_stats $$, '42501', null, 'shoppers cannot read customer figures');
reset role;

select * from finish();
rollback;
