-- Full-screen hero (LANDING.md section 2): focal points default to the centre and stay in 0-100,
-- old slides without the small widths still read, the new file names pass the upload path check,
-- shoppers read the new columns but cannot write them.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(12);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f1', 'admin-hero@test.local');
select private.make_staff('admin-hero@test.local', 'Shop Admin', 'admin');

create function pg_temp.as_anon() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true); set local role anon; $$;
create function pg_temp.as_user(p_id text, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated', 'aal', p_aal,
      'iat', floor(extract(epoch from now())) - 60)::text, true);
  set local role authenticated; $$;

-- Known rows regardless of the dev seed: one slide from before Oct 24 (no small widths)
delete from hero_slides;
insert into hero_slides (desktop_image_url, mobile_image_url, alt, sort_order)
  values ('https://x.test/d.webp', 'https://x.test/m.webp', 'Old slide', 10);

select is((select array[desktop_focal_x, desktop_focal_y, mobile_focal_x, mobile_focal_y]::int[] from hero_slides),
  array[50, 50, 50, 50], 'an existing slide gets centred focal points');
select is((select desktop_image_url_1280 is null and mobile_image_url_720 is null from hero_slides), true,
  'an existing slide has no small widths');
select throws_ok($$ update hero_slides set desktop_focal_x = 101 $$, '23514', null, 'a focal point over 100 is refused');
select throws_ok($$ update hero_slides set mobile_focal_y = -1 $$, '23514', null, 'a negative focal point is refused');
select lives_ok($$ update hero_slides set desktop_focal_x = 0, mobile_focal_y = 100 $$, 'the ends 0 and 100 are allowed');

-- Upload paths
select ok(private.product_image_path_ok('content/0b6c1f9e-1111-4c4c-9a9a-123456789abc/hero-desktop-1280.webp'),
  'the 1280 desktop width is an allowed upload path');
select ok(private.product_image_path_ok('content/0b6c1f9e-1111-4c4c-9a9a-123456789abc/hero-mobile-720.webp'),
  'the 720 mobile width is an allowed upload path');
select ok(not private.product_image_path_ok('content/0b6c1f9e-1111-4c4c-9a9a-123456789abc/hero-desktop-640.webp'),
  'other widths are not');

-- Shoppers read the new columns, cannot change them
select pg_temp.as_anon();
select is((select desktop_focal_x from hero_slides), 0::smallint, 'anon reads the focal point');
with u as (update hero_slides set desktop_focal_x = 20 returning 1)
select is((select count(*) from u), 0::bigint, 'anon cannot change a focal point');
reset role;

-- Admin with 2FA
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1', 'aal2');
select lives_ok($$ update hero_slides set desktop_focal_x = 30, desktop_focal_y = 20,
  desktop_image_url_1280 = 'https://x.test/d-1280.webp', mobile_image_url_720 = 'https://x.test/m-720.webp' $$,
  'an admin with 2FA sets focal points and small widths');
select is((select desktop_focal_x from hero_slides), 30::smallint, 'the change is saved');
reset role;

select * from finish();
rollback;
