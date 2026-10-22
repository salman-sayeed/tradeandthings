-- Admin settings screens (docs/ADMIN.md 4.8, 4.9, 4.12): filter edits are audited, content
-- image paths, and the System Admin two-factor reset.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(19);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'sys-as@test.local'),
  ('00000000-0000-0000-0000-0000000000d2', 'admin-as@test.local');
select private.make_staff('sys-as@test.local', 'Sys Admin', 'system_admin');
select private.make_staff('admin-as@test.local', 'Shop Admin', 'admin');
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at) values
  ('00000000-0000-0000-0000-0000000007d2', '00000000-0000-0000-0000-0000000000d2', 'phone', 'totp', 'verified', now(), now());
insert into auth.sessions (id, user_id) values
  ('00000000-0000-0000-0000-0000000005d2', '00000000-0000-0000-0000-0000000000d2');

create function pg_temp.as_user(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated', 'aal', 'aal2',
      'iat', floor(extract(epoch from now())) - 60)::text, true);
  set local role authenticated; $$;

-- Image paths
select ok(private.product_image_path_ok('content/0f8c2c1e-aaaa-bbbb/hero-desktop.webp'), 'hero desktop path is accepted');
select ok(private.product_image_path_ok('content/0f8c2c1e-aaaa-bbbb/logo.webp'), 'logo path is accepted');
select ok(private.product_image_path_ok('products/0f8c2c1e-aaaa-bbbb/800.webp'), 'product paths still work');
select ok(not private.product_image_path_ok('content/0f8c2c1e-aaaa-bbbb/other.webp'), 'other content names are refused');
select ok(not private.product_image_path_ok('content/../x/logo.webp'), 'odd folders are refused');

-- Navbar text over the hero: public, dark by default, only dark or light
set local role anon;
select is((select value from public.settings where key = 'hero.navbar_text'), '"dark"'::jsonb,
  'shoppers read the navbar text setting');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select lives_ok($$ update public.settings set value = '"light"' where key = 'hero.navbar_text' $$,
  'an Admin sets light navbar text');
select throws_ok($$ update public.settings set value = '"blue"' where key = 'hero.navbar_text' $$,
  '23514', null, 'other navbar text values are refused');
reset role;

-- Filter edits are audited
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
insert into public.filter_groups (category_id, name, slug)
  select id, 'Fabric', 'fabric-as' from public.categories where parent_id is not null limit 1;
insert into public.filter_options (group_id, label, slug)
  select id, 'Cotton', 'cotton' from public.filter_groups where slug = 'fabric-as';
reset role;
select is((select count(*) from audit_log where table_name = 'filter_groups' and action = 'insert'
           and new_data ->> 'slug' = 'fabric-as'), 1::bigint, 'a new filter group is in the audit log');
select is((select count(*) from audit_log where table_name = 'filter_options' and action = 'insert'
           and new_data ->> 'slug' = 'cotton'), 1::bigint, 'a new filter option is in the audit log');

-- Two-factor status and reset
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d2');
select throws_ok($$ select * from public.staff_mfa_status() $$, '42501', null, 'an admin cannot list 2FA status');
select throws_ok($$ select public.reset_staff_mfa('00000000-0000-0000-0000-0000000000d1') $$, '42501', null,
  'an admin cannot reset 2FA');
select throws_ok($$ select public.record_staff_email('00000000-0000-0000-0000-0000000000d1', 'invite') $$, '42501', null,
  'an admin cannot record staff emails');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select ok((select has_totp from public.staff_mfa_status() where user_id = '00000000-0000-0000-0000-0000000000d2'),
  'a System Admin sees who has 2FA');
select throws_ok($$ select public.reset_staff_mfa('00000000-0000-0000-0000-0000000000d1') $$, '22023', null,
  'a System Admin cannot reset their own 2FA');
select lives_ok($$ select public.reset_staff_mfa('00000000-0000-0000-0000-0000000000d2') $$, 'a System Admin resets 2FA');
select lives_ok($$ select public.record_staff_email('00000000-0000-0000-0000-0000000000d2', 'password_reset') $$,
  'a System Admin records a reset email');
reset role;

select is((select count(*) from auth.mfa_factors where user_id = '00000000-0000-0000-0000-0000000000d2')
          + (select count(*) from auth.sessions where user_id = '00000000-0000-0000-0000-0000000000d2'),
  0::bigint, 'their factors and sessions are gone');
select is((select array_agg(action order by id) from audit_log
           where record_id = '00000000-0000-0000-0000-0000000000d2' and action like '%\_%' and action not in ('insert', 'update')),
  array['mfa_reset', 'password_reset_sent'], 'both are in the audit log');

select * from finish();
rollback;
