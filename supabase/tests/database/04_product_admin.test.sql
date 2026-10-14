-- Product images bucket and the admin product form (docs/ADMIN.md 4.2, docs/SPEC.md 12).
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(28);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a2', 'admin@test.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'customer@test.local');
select private.make_staff('admin@test.local', 'Shop Admin', 'admin');

create function pg_temp.as_anon() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true); set local role anon; $$;
create function pg_temp.as_user(p_id text, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated', 'aal', p_aal)::text, true);
  set local role authenticated; $$;

-- Storage protects its tables from direct deletes; allow them here to test the delete policy.
set local storage.allow_delete_query = 'true';

-- ---------------- The bucket ----------------
select is((select public from storage.buckets where id = 'product-images'), true, 'the bucket is public: anyone reads images by URL');
select is((select file_size_limit from storage.buckets where id = 'product-images'), 262144::bigint, 'the bucket refuses files over 256 KB');
select is((select allowed_mime_types from storage.buckets where id = 'product-images'), array['image/webp'], 'the bucket accepts WebP only');

insert into storage.objects (bucket_id, name) values ('product-images', 'products/seeded-image-1/800.webp');

select pg_temp.as_anon();
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('product-images', 'products/anon-upload-1/800.webp') $$,
  '42501', null, 'a shopper cannot upload');
with d as (delete from storage.objects where bucket_id = 'product-images' returning 1)
select is((select count(*) from d), 0::bigint, 'a shopper cannot delete');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1', 'aal2');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('product-images', 'products/customer-up-1/800.webp') $$,
  '42501', null, 'a non-staff login cannot upload');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal1');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('product-images', 'products/no-2fa-upload/800.webp') $$,
  '42501', null, 'an admin without 2FA cannot upload');
with d as (delete from storage.objects where bucket_id = 'product-images' returning 1)
select is((select count(*) from d), 0::bigint, 'an admin without 2FA cannot delete');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal2');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('product-images', 'products/admin-upload-1/1200.webp') $$,
  'an admin with 2FA uploads');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('product-images', 'products/admin-upload-1/page.html') $$,
  '42501', null, 'uploads must follow the image path pattern');
with d as (delete from storage.objects where bucket_id = 'product-images' and name = 'products/seeded-image-1/800.webp' returning 1)
select is((select count(*) from d), 1::bigint, 'an admin with 2FA deletes');
reset role;

-- ---------------- admin_save_product ----------------
create function pg_temp.payload(p_extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object(
    'category_id', (select id from public.categories where code = 'PLO'),
    'colour_code', 'GRN', 'size_set', 'LETTER', 'style_number', null,
    'name', 'Test Polo - Green', 'price', 1500, 'old_price', 1900,
    'specs', '[{"label":"Fabric","value":"Cotton"}]'::jsonb,
    'images', '[{"url_400":"a4","url_800":"a8","url_1200":"a12","blur_data_url":"data:image/webp;base64,AA"},
                {"url_400":"b4","url_800":"b8","url_1200":"b12"}]'::jsonb,
    'sizes', '[{"label":"M","active":true,"opening_stock":3},{"label":"L","active":true,"opening_stock":0}]'::jsonb,
    'filter_option_ids', (select jsonb_agg(id) from public.filter_options where slug = 'classic-polo'),
    'consignment_id', (select id from public.consignments where number = 'DEV-001')) || p_extra
$$;
grant execute on function pg_temp.payload(jsonb) to authenticated;
create temp table saved (id bigint);
grant all on saved to authenticated;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal1');
select throws_ok($$ select public.admin_save_product(pg_temp.payload('{}')) $$, '42501', null, 'an admin without 2FA cannot save a product');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal2');
insert into saved select public.admin_save_product(pg_temp.payload('{}'));
select is((select array_agg(sku order by sort_order) from variants where product_id = (select id from saved)),
  array['MN-PLO-121-GRN-M', 'MN-PLO-121-GRN-L'], 'a new style takes the next style number and the database builds the SKUs');
select is((select slug from products where id = (select id from saved)), 'test-polo-green-mn-plo-121-grn', 'the slug is the name plus the product code');
select is((select stock_qty from variants where sku = 'MN-PLO-121-GRN-M'), 3, 'opening stock is added');
select is((select type || ':' || (consignment_id is not null)::text from stock_movements
           where variant_id = (select id from variants where sku = 'MN-PLO-121-GRN-M')), 'stock_in:true',
  'opening stock is a stock_in movement with its consignment');
select is((select in_stock from products where id = (select id from saved)), true, 'the product is in stock');
select is((select array_agg(url_400 order by position) from product_images where product_id = (select id from saved)),
  array['a4', 'b4'], 'images keep their order');
select is((select count(*) from product_filter_options where product_id = (select id from saved)), 1::bigint, 'filter options are tagged');
reset role;
select is((select count(*) from price_history where product_id = (select id from saved)), 0::bigint, 'creating a product writes no price history');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2', 'aal2');

select lives_ok($$ select public.admin_save_product(pg_temp.payload('{"style_number":121,"colour_code":"RED","name":"Test Polo - Red","consignment_id":null,"new_consignment":{"number":"TEST-CON-1"}}')) $$,
  'another colour of the same style, with a new consignment');
select is((select count(*) from consignments where number = 'TEST-CON-1'), 1::bigint, 'the new consignment is created');
select throws_ok($$ select public.admin_save_product(pg_temp.payload('{"style_number":121}')) $$,
  'P0001', null, 'the same style and colour cannot be created twice');
select throws_ok($$ select public.admin_save_product(pg_temp.payload('{"style_number":999,"colour_code":"BLU"}')) $$,
  'P0001', null, 'an existing style must exist in that subcategory');
select throws_ok($$ select public.admin_save_product(pg_temp.payload('{"colour_code":"BLU","consignment_id":null}')) $$,
  'P0001', null, 'opening stock needs a consignment');

select lives_ok($$ select public.admin_save_product(pg_temp.payload(jsonb_build_object('id', (select id from saved), 'price', 1400,
  'sizes', '[{"label":"M","active":false},{"label":"L","active":true},{"label":"XL","active":true,"opening_stock":0}]'::jsonb,
  'images', '[{"url_400":"b4","url_800":"b8","url_1200":"b12"}]'::jsonb))) $$, 'an admin edits the product');
select is((select string_agg(size_label || '=' || active, ',' order by sort_order) from variants where product_id = (select id from saved)),
  'M=false,L=true,XL=true', 'sizes switch off and new sizes are added');
reset role;
select is((select new_price from price_history where product_id = (select id from saved)), 1400, 'the price change is in the price history');

select * from finish();
rollback;
