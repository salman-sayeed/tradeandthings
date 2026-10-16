-- Forced logout (docs/ADMIN.md sections 2 and 4.12): a System Admin ends one person's or all
-- staff sessions; tokens issued before that are refused.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000b1', 'sys-lo@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'admin-lo@test.local'),
  ('00000000-0000-0000-0000-0000000000b3', 'admin2-lo@test.local');
select private.make_staff('sys-lo@test.local', 'Sys Admin', 'system_admin');
select private.make_staff('admin-lo@test.local', 'Shop Admin', 'admin');
select private.make_staff('admin2-lo@test.local', 'Second Admin', 'admin');
insert into auth.sessions (id, user_id) values
  ('00000000-0000-0000-0000-0000000005b1', '00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000005b2', '00000000-0000-0000-0000-0000000000b2'),
  ('00000000-0000-0000-0000-0000000005b3', '00000000-0000-0000-0000-0000000000b3');

-- p_iat: seconds from now the token was issued (negative = before now).
create function pg_temp.as_user(p_id text, p_iat_offset int) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated', 'aal', 'aal2',
      'iat', floor(extract(epoch from now())) + p_iat_offset)::text, true);
  set local role authenticated; $$;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2', -60);
select ok(private.is_admin(), 'an admin with a token from before any logout is let in');
select throws_ok($$ select public.log_out_staff('00000000-0000-0000-0000-0000000000b3') $$, '42501', null,
  'an admin cannot log out another person');
reset role;

-- Log out one person.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1', -60);
select lives_ok($$ select public.log_out_staff('00000000-0000-0000-0000-0000000000b2') $$, 'a System Admin logs out one person');
select throws_ok($$ select public.log_out_staff('00000000-0000-0000-0000-0000000000c9') $$, 'P0002', null,
  'logging out someone who is not staff fails');
reset role;
select is((select count(*) from auth.sessions where user_id = '00000000-0000-0000-0000-0000000000b2'), 0::bigint,
  'their Supabase sessions are deleted (no refresh)');
select is((select count(*) from auth.sessions where user_id = '00000000-0000-0000-0000-0000000000b3'), 1::bigint,
  'other people keep their sessions');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2', -60);
select ok(not private.is_admin(), 'their old token is refused by the database');
select is((select count(*) from orders), 0::bigint, 'and reads nothing private');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2', 5);
select ok(private.is_admin(), 'a token from a new login after the logout works');
reset role;

-- Log out all staff: everyone except the System Admin who pressed it.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1', -60);
select ok(public.log_out_all_staff() >= 2, 'a System Admin logs out all staff');
select ok(private.is_system_admin(), 'the caller stays signed in');
reset role;
select is(
  (select count(*) from auth.sessions where user_id in ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b3')),
  0::bigint, 'every other staff session is deleted');

select * from finish();
rollback;
