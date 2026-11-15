-- Customer accounts, part B (AUTH.md sections 6, 7, 9): the signup hook, Google profiles, no
-- merging of Google into a password account, the phone step and the release-phone tool.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated, service_role;
set search_path = public, extensions;
select plan(49);

-- g1: Google only (new). p1: password account that Supabase linked Google into. g2: Google only,
-- second customer. s1: System Admin. a1: Admin.
insert into auth.users (id, email, raw_app_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'gina@test.local',  '{"provider":"google","providers":["google"]}'),
  ('00000000-0000-0000-0000-0000000000e2', 'pavel@test.local', '{"provider":"email","providers":["email","google"]}'),
  ('00000000-0000-0000-0000-0000000000e3', 'gopal@test.local', '{"provider":"google","providers":["google"]}'),
  ('00000000-0000-0000-0000-0000000000e4', 'sys-b@test.local',  '{"provider":"email","providers":["email"]}'),
  ('00000000-0000-0000-0000-0000000000e5', 'admin-b@test.local', '{"provider":"email","providers":["email"]}');
insert into auth.identities (provider_id, user_id, identity_data, provider) values
  ('g-111', '00000000-0000-0000-0000-0000000000e1', '{"sub":"g-111","email":"gina@test.local"}', 'google'),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000e2', '{"sub":"00000000-0000-0000-0000-0000000000e2","email":"pavel@test.local"}', 'email'),
  ('g-222', '00000000-0000-0000-0000-0000000000e2', '{"sub":"g-222","email":"pavel@test.local"}', 'google'),
  ('g-333', '00000000-0000-0000-0000-0000000000e3', '{"sub":"g-333","email":"gopal@test.local"}', 'google'),
  ('00000000-0000-0000-0000-0000000000e4', '00000000-0000-0000-0000-0000000000e4', '{"sub":"00000000-0000-0000-0000-0000000000e4"}', 'email');
insert into auth.sessions (id, user_id) values
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000e2'),
  ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-0000000000e2'),
  ('00000000-0000-0000-0000-00000000f003', '00000000-0000-0000-0000-0000000000e3');
select private.make_staff('sys-b@test.local', 'Sys B', 'system_admin');
select private.make_staff('admin-b@test.local', 'Admin B', 'admin');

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

-- ---------------------------------------------------------------- signup hook
select is(hook_before_user_created('{"user":{"app_metadata":{"provider":"google"}}}'), '{}'::jsonb,
  'the hook lets a Google signup through');
select is(hook_before_user_created('{"user":{"app_metadata":{"provider":"email"}}}') #>> '{error,http_code}', '403',
  'and refuses a public email signup');
select is(hook_before_user_created('{"user":{}}') #>> '{error,http_code}', '403', 'and anything else');
select pg_temp.as_anon();
select throws_ok($$ select hook_before_user_created('{}') $$, '42501', null, 'anon cannot call the hook');
reset role;

-- ---------------------------------------------------------------- register guard
select pg_temp.as_anon();
select throws_ok($$ select auth_email_taken('gina@test.local') $$, '42501', null, 'anon cannot probe emails');
reset role;
select pg_temp.as_server();
select is(auth_email_taken(' GINA@test.local '), true, 'a Google-only email counts as registered (register refuses it)');
select is(auth_email_taken('nobody@test.local'), false, 'an unknown email is free');

-- ---------------------------------------------------------------- Google profiles
select lives_ok($$ select create_google_profile('00000000-0000-0000-0000-0000000000e1', '  Gina   Rahman ') $$,
  'a first-time Google user gets a profile');
select lives_ok($$ select create_google_profile('00000000-0000-0000-0000-0000000000e1', 'Again') $$, 'calling twice is safe');
reset role;
select is((select full_name from profiles where user_id = '00000000-0000-0000-0000-0000000000e1'), 'Gina Rahman', 'with the Google name');
select is((select phone from profiles where user_id = '00000000-0000-0000-0000-0000000000e1'), null, 'and no phone');
select pg_temp.as_server();
select throws_like($$ select create_google_profile('00000000-0000-0000-0000-0000000000e2', 'Pavel') $$,
  'not_google%', 'a login with a password identity never gets a Google profile');
select throws_like($$ select create_google_profile('00000000-0000-0000-0000-0000000000e4', 'Sys') $$,
  'not_google%', 'nor does staff');
select lives_ok($$ select create_google_profile('00000000-0000-0000-0000-0000000000e3', 'G') $$, 'a too-short name');
reset role;
select is((select full_name from profiles where user_id = '00000000-0000-0000-0000-0000000000e3'), 'Customer', 'falls back to Customer');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select throws_ok($$ select create_google_profile('00000000-0000-0000-0000-0000000000e1', 'Me') $$, '42501', null,
  'customers cannot call it');
reset role;

-- ---------------------------------------------------------------- no merging (AUTH.md 7)
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e2');
select throws_ok($$ select refuse_google_sign_in('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-00000000f001') $$,
  '42501', null, 'only the server refuses a sign-in');
reset role;
select pg_temp.as_server();
select is(refuse_google_sign_in('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-00000000f001'), true,
  'Google linked into a password account is removed');
reset role;
select is((select array_agg(provider order by provider) from auth.identities where user_id = '00000000-0000-0000-0000-0000000000e2'),
  array['email']::text[], 'only the password identity is left');
select is((select raw_app_meta_data -> 'providers' from auth.users where id = '00000000-0000-0000-0000-0000000000e2'),
  '["email"]'::jsonb, 'and the providers list no longer names Google');
select ok(not exists (select 1 from auth.sessions where id = '00000000-0000-0000-0000-00000000f001'), 'the Google session is ended');
select ok(exists (select 1 from auth.sessions where id = '00000000-0000-0000-0000-00000000f002'), 'the owner''s other sessions stay');
select ok(not exists (select 1 from profiles where user_id = '00000000-0000-0000-0000-0000000000e2'), 'no profile was created');
select ok(exists (select 1 from audit_log where action = 'refuse_google_link' and record_id = '00000000-0000-0000-0000-0000000000e2'),
  'the refusal is audited');
select pg_temp.as_server();
select is(refuse_google_sign_in('00000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-00000000f003'), false,
  'refusing a Google-only login keeps its identity');
reset role;
select ok(not exists (select 1 from auth.sessions where id = '00000000-0000-0000-0000-00000000f003'), 'but ends the session');

-- ---------------------------------------------------------------- the phone step
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select throws_like($$ select request_phone_change('01711000601') $$, 'phone_required%', 'no phone change before a phone exists');
select throws_like($$ select complete_profile_phone('0171') $$, 'invalid_phone%', 'an invalid phone is refused');
select lives_ok($$ select complete_profile_phone('+8801711000601') $$, 'a Google user adds a phone');
select is((select phone from profiles), '01711000601', 'normalised');
select throws_like($$ select complete_profile_phone('01711000602') $$, 'phone_already_set%', 'only while the phone is empty');
select throws_ok($$ update profiles set phone = null $$, '42501', null, 'a customer cannot clear their own phone');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e3');
select throws_like($$ select complete_profile_phone('01711000601') $$, 'phone_taken%', 'a taken phone is refused');
reset role;
select pg_temp.as_anon();
select throws_ok($$ select complete_profile_phone('01711000603') $$, '42501', null, 'anon cannot call it');
reset role;

-- ---------------------------------------------------------------- release phone (AUTH.md 9)
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select lives_ok($$ select request_phone_change('01911000604') $$, 'the holder has an open phone request');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e5', 'aal2');
select throws_like($$ select admin_find_accounts('01711000601') $$, '%not_authorized%', 'an Admin cannot search accounts');
select throws_like($$ select release_phone('00000000-0000-0000-0000-0000000000e1', 'Owner verified by call') $$,
  '%not_authorized%', 'nor release a phone');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e4', 'aal1');
select throws_like($$ select release_phone('00000000-0000-0000-0000-0000000000e1', 'Owner verified by call') $$,
  '%not_authorized%', 'a System Admin without 2FA cannot');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e4', 'aal2');
select is((select email from admin_find_accounts('+880 1711-000601')), 'gina@test.local', 'search by phone in any form');
select is((select count(*) from admin_find_accounts('GINA@')), 1::bigint, 'by email');
select is((select phone from admin_find_accounts('rahman')), '01711000601', 'by name');
select is((select count(*) from admin_find_accounts('%')), 0::bigint, 'a short or wildcard query finds nothing');
select throws_like($$ select release_phone('00000000-0000-0000-0000-0000000000e1', ' ') $$, 'reason_required%', 'a reason is required');
select is(release_phone('00000000-0000-0000-0000-0000000000e1', 'Real owner verified by call'), '01711000601', 'a System Admin releases it');
select throws_like($$ select release_phone('00000000-0000-0000-0000-0000000000e1', 'Again, verified') $$, 'no_phone%',
  'twice is refused');
reset role;
select is((select phone_required from profiles where user_id = '00000000-0000-0000-0000-0000000000e1'), true,
  'the holder must add a phone again');
select is((select status from phone_change_requests where user_id = '00000000-0000-0000-0000-0000000000e1'), 'cancelled',
  'their open phone request is cancelled');
select is((select note from audit_log where action = 'release_phone' and record_id = '00000000-0000-0000-0000-0000000000e1'),
  'Real owner verified by call', 'the release is audited with the reason');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e3');
select lives_ok($$ select complete_profile_phone('01711000601') $$, 'the real owner can now use the number');

select * from finish();
rollback;
