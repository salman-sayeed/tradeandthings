-- Customer accounts, part C (ACCOUNT.md): saved addresses, phone change requests, account
-- deletion that keeps the data, and the account's own orders. Needs the dev seed.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated, service_role;
set search_path = public, extensions;
select plan(48);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'dina@test.local'),
  ('00000000-0000-0000-0000-0000000000d2', 'emon@test.local'),
  ('00000000-0000-0000-0000-0000000000d3', 'dina-again@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'admin-acct@test.local');
select private.make_staff('admin-acct@test.local', 'Shop Admin', 'admin');

create function pg_temp.as_user(p_id uuid, p_aal text default 'aal1') returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated', 'aal', p_aal,
      'iat', floor(extract(epoch from now())) - 60)::text, true);
  set local role authenticated; $$;
create function pg_temp.as_server() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role; $$;
create function pg_temp.as_anon() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon; $$;
create function pg_temp.dhaka() returns bigint language sql as $$ select id from public.districts where name = 'Dhaka' $$;
create function pg_temp.area(p text) returns bigint language sql as $$
  select a.id from public.areas a join public.districts d on d.id = a.district_id where d.name = 'Dhaka' and a.name = p $$;
create function pg_temp.order_for(p_user uuid, p_phone text, p_key text) returns text language sql as $$
  select public.place_order(jsonb_build_object(
    'items', jsonb_build_array(jsonb_build_object('variant_id',
      (select id from public.variants where sku = 'MN-PLO-101-NVY-M'), 'qty', 2)),
    'customer_name', 'Dina Akter', 'phone', p_phone,
    'district_id', pg_temp.dhaka(), 'area_id', pg_temp.area('Dhanmondi'), 'payment_method', 'bkash',
    'idempotency_key', p_key, 'ip', '10.0.1.1', 'user_id', p_user)) ->> 'order_number' $$;

grant execute on function pg_temp.dhaka(), pg_temp.area(text), pg_temp.order_for(uuid, text, text) to authenticated, service_role;

select pg_temp.as_server();
select create_customer_profile('00000000-0000-0000-0000-0000000000d1', 'Dina Akter', '01711000501');
select create_customer_profile('00000000-0000-0000-0000-0000000000d2', 'Emon Hasan', '01811000502');

-- ---------------------------------------------------------------- saved addresses
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select lives_ok($$ insert into customer_addresses (user_id, label, full_name, phone, district_id, area_id, address)
  values ('00000000-0000-0000-0000-0000000000d1', ' Home ', 'Dina Akter', '+8801711000501', pg_temp.dhaka(), pg_temp.area('Dhanmondi'), 'Road 3') $$,
  'a customer saves an address');
select is((select is_default from customer_addresses where label = 'Home'), true, 'the first address is the default');
select is((select phone from customer_addresses where label = 'Home'), '01711000501', 'the phone is normalised');
select throws_ok($$ insert into customer_addresses (user_id, label, full_name, phone, district_id, area_id)
  values ('00000000-0000-0000-0000-0000000000d1', 'HOME', 'Dina', '01711000501', pg_temp.dhaka(), pg_temp.area('Gulshan')) $$,
  '23505', null, 'labels are unique per account, any case');
select throws_like($$ insert into customer_addresses (user_id, label, full_name, phone, district_id, area_id)
  values ('00000000-0000-0000-0000-0000000000d1', 'Office', 'Dina', '01711000501',
    (select id from districts where name <> 'Dhaka' limit 1), pg_temp.area('Gulshan')) $$,
  'invalid_area%', 'the area must belong to the district');
select lives_ok($$ insert into customer_addresses (user_id, label, full_name, phone, district_id, area_id, is_default)
  values ('00000000-0000-0000-0000-0000000000d1', 'Office', 'Dina Akter', '01911000503', pg_temp.dhaka(), pg_temp.area('Gulshan'), true) $$,
  'a second address, set as default');
select is((select label from customer_addresses where is_default), 'Office', 'the new default replaces the old one');
select is((select count(*) from customer_addresses where is_default), 1::bigint, 'only one default');
select throws_like($$ insert into customer_addresses (user_id, label, full_name, phone, district_id, area_id)
  values ('00000000-0000-0000-0000-0000000000d1', 'Mum', 'Dina', '01711000501', pg_temp.dhaka(), pg_temp.area('Mirpur')) $$,
  'address_limit%', 'a third address is refused');
select throws_ok($$ insert into customer_addresses (user_id, label, full_name, phone, district_id, area_id)
  values ('00000000-0000-0000-0000-0000000000d2', 'Steal', 'Emon', '01811000502', pg_temp.dhaka(), pg_temp.area('Mirpur')) $$,
  '42501', null, 'a customer cannot save an address for another account');
delete from customer_addresses where label = 'Office';
select is((select is_default from customer_addresses where label = 'Home'), true, 'deleting the default promotes the other');

reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select is((select count(*) from customer_addresses), 0::bigint, 'another customer sees none of them');
update customer_addresses set label = 'Mine';
delete from customer_addresses;
reset role;
select is((select count(*) from customer_addresses where label = 'Home'), 1::bigint, 'and cannot change or delete them');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal2');
select is((select count(*) from customer_addresses), 0::bigint, 'staff read no saved addresses');
reset role;
select pg_temp.as_anon();
select throws_ok($$ select count(*) from customer_addresses $$, '42501', null, 'anon cannot read addresses');

-- ---------------------------------------------------------------- profile: name only
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select lives_ok($$ update profiles set full_name = 'Dina A.' $$, 'a customer changes their name');
select throws_ok($$ update profiles set phone = '01911000599' $$, '42501', null, 'but not their phone directly');

-- ---------------------------------------------------------------- phone change requests
select throws_like($$ select request_phone_change('01811000502') $$, 'phone_taken%', 'a number on another account is refused');
select throws_like($$ select request_phone_change('01711000501') $$, 'same_phone%', 'the same number is refused');
select throws_like($$ select request_phone_change('0171') $$, 'invalid_phone%', 'an invalid number is refused');
select lives_ok($$ select request_phone_change('+8801911000599') $$, 'a customer asks for a new phone');
select throws_like($$ select request_phone_change('01911000598') $$, 'request_pending%', 'only one open request');
select is((select phone from profiles), '01711000501', 'the phone does not change before staff approve');
select is((select new_phone from phone_change_requests where status = 'pending'), '01911000599', 'the request is visible to its owner');
select throws_like($$ select review_phone_change((select id from phone_change_requests limit 1), true) $$,
  '%not_authorized%', 'a customer cannot approve their own request');
select throws_like($$ select admin_phone_requests() $$, '%not_authorized%', 'a customer cannot list requests');

reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select is((select count(*) from phone_change_requests), 0::bigint, 'another customer sees no requests');

reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal1');
select throws_like($$ select admin_phone_requests() $$, '%not_authorized%', 'an admin without 2FA cannot list requests');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal2');
select is((select count(*) from admin_phone_requests()), 1::bigint, 'an admin lists the open request');
select is((select email from admin_phone_requests()), 'dina@test.local', 'with the account email');
select throws_like($$ select review_phone_change((select id from admin_phone_requests()), false) $$,
  'reason_required%', 'rejecting needs a note');
select lives_ok($$ select review_phone_change((select id from admin_phone_requests()), true) $$, 'an admin approves after calling');
reset role;
select is((select phone from profiles where user_id = '00000000-0000-0000-0000-0000000000d1'), '01911000599', 'the phone changed');
select ok(exists (select 1 from audit_log where table_name = 'phone_change_requests' and action = 'approve'), 'the approval is audited');

-- ---------------------------------------------------------------- the account's orders
select pg_temp.as_server();
select pg_temp.order_for('00000000-0000-0000-0000-0000000000d1', '01911000599', '00000000-0000-4000-8000-0000000000d1') as own_number \gset
select pg_temp.order_for(null, '01911000599', '00000000-0000-4000-8000-0000000000d2') as guest_number \gset
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select is((account_orders(1) ->> 'total')::int, 1, 'only the logged-in order is listed, not the guest order with the same phone');
select is((account_orders(1) -> 'rows' -> 0 ->> 'item_count')::int, 2, 'the row counts items');
select ok((account_orders(1) -> 'rows' -> 0 ->> 'payment_deadline') is not null, 'an unpaid bKash order shows its deadline');
select is(account_order(:'own_number') ->> 'order_number', :'own_number', 'an own order opens');
select is(account_order(:'guest_number'), null, 'a guest order never opens in the account');
select is((select count(*) from orders), 0::bigint, 'orders are still not readable directly');

reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select is(account_order(:'own_number'), null, 'another customer cannot open it');

-- ---------------------------------------------------------------- delete account (kept)
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select throws_ok($$ select close_customer_account('00000000-0000-0000-0000-0000000000d1') $$, '42501', null,
  'only the server closes an account');
reset role;
select pg_temp.as_server();
select lives_ok($$ select close_customer_account('00000000-0000-0000-0000-0000000000d1') $$, 'the server closes the account');
select is((select deleted_email from profiles where user_id = '00000000-0000-0000-0000-0000000000d1'), 'dina@test.local',
  'the email is kept on the profile');
select is(customer_login_email('01911000599'), null, 'a deleted account cannot log in by phone');
select lives_ok($$ select create_customer_profile('00000000-0000-0000-0000-0000000000d3', 'Dina Again', '01911000599') $$,
  'the same phone registers again');
reset role;
select is((select count(*) from orders where user_id = '00000000-0000-0000-0000-0000000000d1'), 1::bigint,
  'the old orders are kept on the old account');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d3');
select is((account_orders(1) ->> 'total')::int, 0, 'the new account starts fresh');

select * from finish();
rollback;
