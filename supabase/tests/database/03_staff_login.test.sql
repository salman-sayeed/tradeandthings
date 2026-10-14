-- Staff login lockout (docs/ADMIN.md section 2): 5 failures in 15 minutes lock that email or IP.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(11);

-- Only the server may call the lockout functions.
select ok(not has_function_privilege('anon', 'public.staff_login_locked(text, inet)', 'execute'), 'anon cannot check lockout');
select ok(not has_function_privilege('anon', 'public.record_staff_login(text, inet, boolean)', 'execute'), 'anon cannot record logins');
select ok(not has_function_privilege('authenticated', 'public.record_staff_login(text, inet, boolean)', 'execute'), 'a signed-in user cannot record logins');

set local role service_role;
select public.record_staff_login('Staff@Test.local', '10.0.0.1', false) from generate_series(1, 4);
select ok(not public.staff_login_locked('staff@test.local', '10.0.0.9'), '4 failures: not locked yet');

select public.record_staff_login('staff@test.local', '10.0.0.2', false);
select ok(public.staff_login_locked('STAFF@test.local', '10.0.0.9'), '5 failures lock the email (any case, any IP)');
select ok(not public.staff_login_locked('other@test.local', '10.0.0.9'), 'another email from another IP is not locked');
select ok(not public.staff_login_locked('other@test.local', null), 'no IP known: only the email counts');

select public.record_staff_login('u' || n || '@test.local', '10.0.0.3', false) from generate_series(1, 5) n;
select ok(public.staff_login_locked('new@test.local', '10.0.0.3'), '5 failures from one IP lock that IP for every email');

select public.record_staff_login('ok@test.local', '10.0.0.4', true) from generate_series(1, 6);
select ok(not public.staff_login_locked('ok@test.local', '10.0.0.4'), 'successful logins never lock');
reset role;

-- Failures older than 15 minutes no longer count.
update public.login_attempts set at = now() - interval '16 minutes' where email = 'staff@test.local';
set local role service_role;
select ok(not public.staff_login_locked('staff@test.local', '10.0.0.9'), 'the lock ends after 15 minutes');
reset role;

select is(
  (select count(*) from public.audit_log where action = 'login_failed' and actor_label = 'staff@test.local'),
  5::bigint, 'every failed login is in the audit log, email lower-cased');

select * from finish();
rollback;
