-- Content pages (docs/layouts/CONTENT.md): shoppers read published pages only, Admins with 2FA
-- edit, edits are audited, slugs are fixed.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'admin-cp@test.local'),
  ('00000000-0000-0000-0000-0000000000e2', 'customer-cp@test.local');
select private.make_staff('admin-cp@test.local', 'Shop Admin', 'admin');

create function pg_temp.as_anon() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true); set local role anon; $$;
create function pg_temp.as_user(p_id text, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated', 'aal', p_aal,
      'iat', floor(extract(epoch from now())) - 60)::text, true);
  set local role authenticated; $$;

-- Known rows regardless of the dev seed
delete from content_pages;
insert into content_pages (slug, title, body, published, updated_at) values
  ('about', 'About Us', 'Hello', true, now()),
  ('privacy', 'Privacy Policy', 'Draft', false, '2026-01-01');

-- Shoppers
select pg_temp.as_anon();
select is((select array_agg(slug) from content_pages), array['about'], 'anon reads published pages only');
select throws_ok($$ insert into content_pages (slug, title, body) values ('faq', 'FAQ', 'x') $$, '42501', null,
  'anon cannot add a page');
with u as (update content_pages set body = 'x' returning 1)
select is((select count(*) from u), 0::bigint, 'anon cannot change pages');
reset role;

-- Logged-in non-staff
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e2', 'aal2');
select is((select count(*) from content_pages where not published), 0::bigint, 'a non-staff login sees no drafts');
with u as (update content_pages set body = 'x' returning 1)
select is((select count(*) from u), 0::bigint, 'a non-staff login cannot change pages');
reset role;

-- Admin with a password-only session
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1', 'aal1');
select is((select count(*) from content_pages where not published), 0::bigint, 'an admin without 2FA sees no drafts');
with u as (update content_pages set body = 'x' returning 1)
select is((select count(*) from u), 0::bigint, 'an admin without 2FA cannot change pages');
reset role;

-- Admin with 2FA
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1', 'aal2');
select is((select count(*) from content_pages), 2::bigint, 'an admin with 2FA sees drafts too');
select lives_ok($$ update content_pages set body = 'Hello again', published = true where slug = 'privacy' $$,
  'an admin with 2FA edits and publishes a page');
select lives_ok($$ insert into content_pages (slug, title, body) values ('faq', 'FAQ', 'Q and A') $$,
  'an admin with 2FA adds a page');
select throws_ok($$ insert into content_pages (slug, title, body) values ('careers', 'Careers', 'x') $$, '23514', null,
  'only the six known slugs are allowed');
reset role;

select is((select count(*) from audit_log where table_name = 'content_pages' and action = 'update'
           and new_data ->> 'slug' = 'privacy' and actor_id = '00000000-0000-0000-0000-0000000000e1'), 1::bigint,
  'the edit is in the audit log with who made it');
select is((select updated_at from content_pages where slug = 'privacy'), now(), 'updated_at is set on edit');

select * from finish();
rollback;
