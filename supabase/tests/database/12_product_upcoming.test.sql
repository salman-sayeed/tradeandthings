-- Upcoming products (SPEC section 7): new columns default to a normal product, an upcoming
-- product cannot be quoted or ordered even with stock, and live stock reports zero for it.
-- Needs the dev seed (supabase db reset). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated, service_role;
set search_path = public, extensions;
select plan(7);

create temp table t (k text primary key, v text) on commit drop;
grant all on t to service_role, anon;
insert into t values
  ('navy_m', (select id::text from variants where sku = 'MN-PLO-101-NVY-M')),
  ('product', (select product_id::text from variants where sku = 'MN-PLO-101-NVY-M'));
create function pg_temp.v(p text) returns bigint language sql as $$ select v::bigint from t where k = p $$;
grant execute on function pg_temp.v(text) to service_role, anon;

select ok((select stock_qty > 0 from variants where id = pg_temp.v('navy_m')), 'the seed variant has stock');
select is((select upcoming or not show_price from products where id = pg_temp.v('product')), false,
  'existing products are not upcoming and show their price');

update products set upcoming = true where id = pg_temp.v('product');

select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;

select is((quote_order(jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 1)))
           #>> '{problems,0,problem}'), 'unavailable', 'an upcoming product with stock is unavailable');
select is(jsonb_array_length(quote_order(jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 1))) -> 'lines'),
  0, 'an upcoming product adds no line to the quote');
select throws_like(
  format($$ select place_order(jsonb_build_object('items', jsonb_build_array(jsonb_build_object('variant_id', %s, 'qty', 1)),
    'customer_name', 'Test Buyer', 'phone', '01711000999', 'district_id', (select id from districts where name = 'Dhaka'),
    'area_id', (select id from areas where name = 'Dhanmondi'), 'payment_method', 'cod',
    'idempotency_key', '00000000-0000-4000-8000-0000000000a1', 'ip', '10.0.0.9')) $$, pg_temp.v('navy_m')),
  'cart_problems%', 'place_order refuses an upcoming product');

reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is((select stock_qty from get_variant_stock(pg_temp.v('product')) where variant_id = pg_temp.v('navy_m')), 0,
  'live stock is zero for an upcoming product');
select is((select upcoming from products where id = pg_temp.v('product')), true, 'shoppers can read the upcoming flag');

select * from finish();
rollback;
