-- Customer accounts, part A (AUTH.md): profiles, the server-only login and register functions,
-- the new rate-limit buckets and orders.user_id. Needs the dev seed (supabase db reset).
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated, service_role;
set search_path = public, extensions;
select plan(42);

-- Two customers, one admin.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'alice@test.local'),
  ('00000000-0000-0000-0000-0000000000c2', 'bob@test.local'),
  ('00000000-0000-0000-0000-0000000000c3', 'carol@test.local'),
  ('00000000-0000-0000-0000-0000000000a1', 'admin-cust@test.local');
select private.make_staff('admin-cust@test.local', 'Shop Admin', 'admin');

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

-- ---------------------------------------------------------------- server functions
select pg_temp.as_server();
select lives_ok($$ select create_customer_profile('00000000-0000-0000-0000-0000000000c1', 'Alice Rahman', '+8801711000111') $$,
  'the server creates a profile');
select is((select phone from profiles where user_id = '00000000-0000-0000-0000-0000000000c1'), '01711000111',
  'the phone is stored normalised');
select lives_ok($$ select create_customer_profile('00000000-0000-0000-0000-0000000000c2', 'Bob Karim', '01811000222') $$,
  'a second customer');
select throws_like($$ select create_customer_profile('00000000-0000-0000-0000-0000000000c3', 'Carol', '8801711000111') $$,
  'phone_taken%', 'the same phone in another form is taken');
select throws_like($$ select create_customer_profile('00000000-0000-0000-0000-0000000000c3', 'Carol', '0171100') $$,
  'invalid_phone%', 'an invalid phone is refused');
select throws_like($$ select create_customer_profile('00000000-0000-0000-0000-0000000000c3', 'C', '01911000333') $$,
  'invalid_name%', 'a one-letter name is refused');
select throws_like($$ select create_customer_profile('00000000-0000-0000-0000-0000000000a1', 'Shop Admin', '01911000333') $$,
  'staff_account%', 'a staff login never gets a customer profile');
select is(customer_phone_taken('+880 1711-000111'), true, 'customer_phone_taken matches any phone form');
select is(customer_phone_taken('01911000333'), false, 'a free phone is not taken');
select is(customer_login_email('8801811000222'), 'bob@test.local', 'login by phone finds the email');
select is(customer_login_email('01911000999'), null, 'an unknown phone finds nothing');
select is(is_staff_login('00000000-0000-0000-0000-0000000000a1'), true, 'staff id is staff');
select is(is_staff_login(null, 'ADMIN-cust@test.local'), true, 'staff email is staff');
select is(is_staff_login('00000000-0000-0000-0000-0000000000c1', 'alice@test.local'), false, 'a customer is not staff');

reset role;
select throws_like($$ select private.make_staff('alice@test.local', 'Alice', 'admin') $$,
  'customer_account%', 'a customer login can never be made staff');

-- ---------------------------------------------------------------- customer: own row only
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select is((select count(*) from profiles), 1::bigint, 'a customer sees only their own profile');
select is((select full_name from profiles), 'Alice Rahman', 'and it is theirs');
update profiles set full_name = 'Alice R.' where user_id = '00000000-0000-0000-0000-0000000000c2';
update profiles set full_name = 'Alice R.';
reset role;
select is((select full_name from profiles where user_id = '00000000-0000-0000-0000-0000000000c2'), 'Bob Karim',
  'a customer cannot update another profile');
select is((select full_name from profiles where user_id = '00000000-0000-0000-0000-0000000000c1'), 'Alice R.',
  'a customer updates their own name');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select throws_ok($$ update profiles set phone = '01811000222' $$, '42501', null,
  'a customer cannot change the phone directly (part C: staff verify phone changes)');
select throws_ok($$ update profiles set user_id = '00000000-0000-0000-0000-0000000000c2' $$, '42501', null,
  'a customer cannot change the user id');
select throws_ok($$ insert into profiles (user_id, full_name, phone) values ('00000000-0000-0000-0000-0000000000c3', 'Carol', '01911000333') $$,
  '42501', null, 'a customer cannot insert profiles');
select throws_ok($$ delete from profiles $$, '42501', null, 'a customer cannot delete profiles');
select throws_ok($$ select create_customer_profile('00000000-0000-0000-0000-0000000000c3', 'Carol', '01911000333') $$,
  '42501', null, 'a customer cannot call create_customer_profile');
select throws_ok($$ select customer_login_email('01811000222') $$, '42501', null,
  'a customer cannot look up emails by phone');
select is((select count(*) from orders), 0::bigint, 'a customer reads no orders');
select is((select count(*) from customers), 0::bigint, 'a customer reads no staff customer records');
select is((select count(*) from staff), 0::bigint, 'a customer reads no staff rows');
select is((select count(*) from audit_log), 0::bigint, 'a customer reads no audit log');
select is((select count(*) from settings where key like 'auth.%'), 0::bigint, 'a customer reads no auth limits');
select throws_like($$ select set_order_status(1, 'confirmed', null, null, null) $$, '%not_authorized%',
  'a customer cannot use admin functions');

-- ---------------------------------------------------------------- anon
reset role;
select pg_temp.as_anon();
select throws_ok($$ select count(*) from profiles $$, '42501', null, 'anon cannot read profiles');
select throws_ok($$ select rate_limit_count('login_id', 'x') $$, '42501', null, 'anon cannot read rate limits');

-- ---------------------------------------------------------------- staff policies unchanged
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is((select count(*) from profiles), 0::bigint, 'an admin reads no customer profiles (part B adds a tool)');
select ok((select count(*) from staff) >= 1, 'an admin with 2FA still reads staff');

-- ---------------------------------------------------------------- rate limits
reset role;
select pg_temp.as_server();
select is((select bool_and(rate_limit_hit('reset_email', 'alice@test.local')) from generate_series(1, 3)), true,
  'three reset requests per email are allowed');
select is(rate_limit_hit('reset_email', 'alice@test.local'), false, 'the fourth in an hour is refused');
select is((select count(*) from (select rate_limit_hit('login_id', 'p:01711000111') from generate_series(1, 2)) h),
  2::bigint, 'two login failures recorded');
select is(rate_limit_count('login_id', 'p:01711000111'), 2, 'rate_limit_count counts them');

-- ---------------------------------------------------------------- orders.user_id
select is((select place_order(jsonb_build_object(
  'items', jsonb_build_array(jsonb_build_object('variant_id',
    (select id from variants where sku = 'MN-PLO-101-NVY-M'), 'qty', 1)),
  'customer_name', 'Alice R.', 'phone', '01711000111',
  'district_id', (select id from districts where name = 'Dhaka'),
  'area_id', (select id from areas where name = 'Dhanmondi'), 'payment_method', 'cod',
  'idempotency_key', '00000000-0000-4000-8000-0000000000c1', 'ip', '10.0.0.9',
  'user_id', '00000000-0000-0000-0000-0000000000c1')) ->> 'duplicate'), 'false', 'a logged-in order is placed');
select is((select user_id from orders where idempotency_key = '00000000-0000-4000-8000-0000000000c1'),
  '00000000-0000-0000-0000-0000000000c1'::uuid, 'the order stores the account');
select throws_like($$ select place_order(jsonb_build_object(
  'items', jsonb_build_array(jsonb_build_object('variant_id',
    (select id from variants where sku = 'MN-PLO-101-NVY-M'), 'qty', 1)),
  'customer_name', 'Admin', 'phone', '01711000444',
  'district_id', (select id from districts where name = 'Dhaka'),
  'area_id', (select id from areas where name = 'Dhanmondi'), 'payment_method', 'cod',
  'idempotency_key', '00000000-0000-4000-8000-0000000000c2',
  'user_id', '00000000-0000-0000-0000-0000000000a1')) $$, 'invalid_user%', 'an id without a profile is refused');

select * from finish();
rollback;
