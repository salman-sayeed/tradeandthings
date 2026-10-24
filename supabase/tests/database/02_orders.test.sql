-- Order flow: price calculation, stock, idempotency, limits, coupons, status changes,
-- returns, units sold, payments, unpaid expiry, the customer view and the optional address.
-- Runs as the website server (service_role), which is how the app calls these functions.
-- Needs the dev seed (supabase db reset). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated, service_role;
set search_path = public, extensions;
select plan(40);

create temp table t (k text primary key, v text) on commit drop;
grant all on t to service_role;

-- Handy ids
insert into t values
  ('navy_m', (select id::text from variants where sku = 'MN-PLO-101-NVY-M')),
  ('navy_l', (select id::text from variants where sku = 'MN-PLO-101-NVY-L')),
  ('red_m',  (select id::text from variants where sku = 'MN-PLO-102-RED-M')),
  ('saree',  (select id::text from variants where sku = 'WM-SAR-105-MRN-OS')),
  ('bag',    (select id::text from variants where sku = 'BG-GEN-109-BLK-OS')),
  ('dhaka',  (select id::text from districts where name = 'Dhaka')),
  ('dhanmondi', (select id::text from areas where name = 'Dhanmondi')),
  ('savar',  (select id::text from areas where name = 'Savar'));

create function pg_temp.v(p text) returns bigint language sql as $$ select v::bigint from t where k = p $$;
create function pg_temp.order_input(p_items jsonb, p_phone text, p_key text, p_extra jsonb default '{}') returns jsonb
language sql as $$
  select jsonb_build_object('items', p_items, 'customer_name', 'Test Buyer', 'phone', p_phone,
    'district_id', pg_temp.v('dhaka'), 'area_id', pg_temp.v('dhanmondi'),
    'address', 'House 1, Road 2, Test Area', 'payment_method', 'cod',
    'idempotency_key', p_key, 'ip', '10.0.0.1') || p_extra $$;
grant execute on function pg_temp.v(text), pg_temp.order_input(jsonb, text, text, jsonb) to service_role;

select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;

-- ---------------- quote_order ----------------
select is((quote_order(jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 2)),
           pg_temp.v('dhaka'), pg_temp.v('dhanmondi')) ->> 'total')::int, 2600,
  'quote: 2 x 1250 + 100 city delivery = 2600');
select is((quote_order(jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 1)),
           pg_temp.v('dhaka'), pg_temp.v('savar')) ->> 'delivery_charge')::int, 180,
  'quote: Savar falls to the outside-city default zone');
select is((quote_order(jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 1))) -> 'delivery_charge'),
  'null'::jsonb, 'quote: no delivery charge until district and area are chosen');
select is(jsonb_array_length(quote_order(jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('red_m'), 'qty', 1))) -> 'problems'),
  1, 'quote: an out-of-stock line is reported as a problem');
select is((quote_order(jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 1),
                                         jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 1)),
           pg_temp.v('dhaka'), pg_temp.v('dhanmondi')) ->> 'subtotal')::int, 2500,
  'quote: the same variant listed twice counts once with the summed quantity');
select is((quote_order(jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 1)),
           pg_temp.v('dhaka'), pg_temp.v('dhanmondi'), 'dev10') -> 'coupon' ->> 'valid')::boolean, true,
  'quote: coupon codes are case-insensitive');

-- ---------------- place_order ----------------
insert into t select 'o1', place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 2)),
  '+8801711000001', '11111111-1111-1111-1111-111111111111', '{"expected_total": 2600}')) ->> 'order_number';
select matches((select v from t where k = 'o1'), '^TT-[0-9]{12}$', 'order number is TT- plus 12 digits');
select is((select stock_qty from variants where id = pg_temp.v('navy_m')), 4, 'stock went from 6 to 4');
select is((select phone from orders where order_number = (select v from t where k = 'o1')), '01711000001',
  'phone stored in the normal 01 form');
select is((select count(*) from customers where phone = '01711000001'), 1::bigint, 'a staff-only customer record was created');
select is(place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_m'), 'qty', 2)),
  '01711000001', '11111111-1111-1111-1111-111111111111')) ->> 'order_number', (select v from t where k = 'o1'),
  'sending the same attempt twice returns the same order (no double order)');
select is((select stock_qty from variants where id = pg_temp.v('navy_m')), 4, 'and does not take stock twice');

select throws_like($$ select place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_l'), 'qty', 1)),
  '01711000002', '22222222-2222-2222-2222-222222222222', '{"expected_total": 999}')) $$,
  'price_changed%', 'a changed price is refused, never charged silently');
select throws_like($$ select place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('red_m'), 'qty', 1)),
  '01711000002', '33333333-3333-3333-3333-333333333333')) $$,
  'cart_problems%', 'an out-of-stock item cannot be ordered');
select throws_like($$ select place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_l'), 'qty', 1)),
  '12345', '44444444-4444-4444-4444-444444444444')) $$,
  'invalid_phone%', 'an invalid phone is refused');

-- Rate limit: 3 orders per phone per day (setting). o1 was the first.
select lives_ok($$ select place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_l'), 'qty', 1)),
  '01711000001', '55555555-5555-5555-5555-555555555555')) $$, 'second order from the same phone is fine');
select lives_ok($$ select place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_l'), 'qty', 1)),
  '01711000001', '66666666-6666-6666-6666-666666666666')) $$, 'third order from the same phone is fine');
select throws_like($$ select place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_l'), 'qty', 1)),
  '01711000001', '77777777-7777-7777-7777-777777777777')) $$,
  'rate_limited%', 'the fourth order from one phone in 24 hours is refused');

insert into blocked_contacts (kind, value, reason) values ('phone', '01799999999', 'test');
select throws_like($$ select place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_l'), 'qty', 1)),
  '01799999999', '88888888-8888-8888-8888-888888888888')) $$, 'blocked%', 'a blocked phone cannot order');

-- Coupon: DEV10 = 10% capped at 500, min 1000. Saree 5200 -> discount 500.
insert into t select 'o2', place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('saree'), 'qty', 1)),
  '01711000003', '99999999-9999-9999-9999-999999999999', '{"coupon_code": "DEV10", "payment_method": "bkash", "ip": "10.0.0.2"}'))
  ->> 'order_number';
select is((select discount from orders where order_number = (select v from t where k = 'o2')), 500,
  'coupon discount is applied and capped (10% of 5200 capped at 500)');
select is((select count(*) from coupon_uses where released_at is null and order_id = (select id from orders where order_number = (select v from t where k = 'o2'))),
  1::bigint, 'the coupon use is recorded');

-- ---------------- status changes ----------------
insert into t select 'o1_id', id::text from orders where order_number = (select v from t where k = 'o1');
insert into t select 'navy_product', product_id::text from variants where id = pg_temp.v('navy_m');

select throws_like($$ select set_order_status(pg_temp.v('o1_id'), 'delivered') $$, 'invalid_transition%',
  'cannot jump from Pending Confirmation to Delivered');
select set_order_status(pg_temp.v('o1_id'), 'confirmed', 'Called the customer');
select is((select units_sold from products where id = pg_temp.v('navy_product')), 2, 'confirming counts 2 units sold');
select set_order_status(pg_temp.v('o1_id'), 'cancelled', 'Customer changed mind');
select is((select stock_qty from variants where id = pg_temp.v('navy_m')), 6, 'cancelling restores the stock');
select is((select units_sold from products where id = pg_temp.v('navy_product')), 0, 'and takes the units sold back');
select is((select count(*) from order_status_history where order_id = pg_temp.v('o1_id')), 3::bigint,
  'every status change is in the history');

-- Cancelling an order that was never confirmed must not lower units sold
select set_order_status((select id from orders where idempotency_key = '55555555-5555-5555-5555-555555555555'), 'cancelled', 'Fake order');
select is((select units_sold from products where id = pg_temp.v('navy_product')), 0, 'cancelling an unconfirmed order leaves units sold alone');

-- Return: ship two lines, one comes back sellable, one damaged
insert into t select 'o3', place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_l'), 'qty', 1),
                    jsonb_build_object('variant_id', pg_temp.v('bag'), 'qty', 1)),
  '01711000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '{"ip": "10.0.0.3"}')) ->> 'order_number';
insert into t select 'o3_id', id::text from orders where order_number = (select v from t where k = 'o3');
select set_order_status(pg_temp.v('o3_id'), 'confirmed');
select set_order_status(pg_temp.v('o3_id'), 'packed');
select throws_like($$ select set_order_status(pg_temp.v('o3_id'), 'shipped') $$, 'courier_required%',
  'shipping needs a courier name');
select set_order_status(pg_temp.v('o3_id'), 'shipped', null, '{"courier_name": "Steadfast", "tracking_number": "SF123"}');
insert into t select 'navy_l_before', stock_qty::text from variants where id = pg_temp.v('navy_l');
select set_order_status(pg_temp.v('o3_id'), 'returned', 'Customer refused',
  null, jsonb_build_array(jsonb_build_object('item_id',
    (select id from order_items where order_id = pg_temp.v('o3_id') and variant_id = pg_temp.v('navy_l')), 'outcome', 'restock')));
select is((select stock_qty from variants where id = pg_temp.v('navy_l')), pg_temp.v('navy_l_before')::int + 1,
  'a line marked Restock goes back into stock');
select is((select stock_qty from variants where id = pg_temp.v('bag')), 0, 'an unlisted line defaults to Damaged: no stock back');
select is((select count(*) from stock_movements where order_id = pg_temp.v('o3_id') and type = 'return_damaged'), 1::bigint,
  'the damaged return is still recorded in the stock log');

-- ---------------- payments and expiry ----------------
select throws_like($$ select submit_payment((select v from t where k = 'o2'), '01700000000', 'TRX12345', '01711000003') $$,
  'order_not_found%', 'a payment needs the right phone too');
select submit_payment(lower((select v from t where k = 'o2')), '01711000003', 'TRX12345', '01711000003');
select is((select payment_status from orders where order_number = (select v from t where k = 'o2')), 'awaiting_verification',
  'sending a TrxID sets Awaiting verification');

-- An unpaid bKash order older than 24 hours expires; the awaiting one (o2) does not.
insert into t select 'o4', place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('navy_l'), 'qty', 1)),
  '01711000005', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '{"payment_method": "bkash", "ip": "10.0.0.4"}')) ->> 'order_number';
reset role;
update orders set placed_at = now() - interval '25 hours' where order_number in ((select v from t where k = 'o4'), (select v from t where k = 'o2'));
set local role service_role;
select is(expire_unpaid_orders(), 1, 'exactly one unpaid order expired');
select is((select status from orders where order_number = (select v from t where k = 'o4')), 'cancelled', 'the unpaid bKash order is cancelled');

-- ---------------- customer view ----------------
select is(get_customer_order((select v from t where k = 'o2'), '01711000003') ->> 'phone_masked', '01*****003',
  'the customer view masks the phone');
select ok(get_customer_order((select v from t where k = 'o2'), '01711000099') is null,
  'a wrong phone returns nothing (no hint which part was wrong)');

-- ---------------- optional address (owner, Oct 24) ----------------
-- Any variant still in stock with room for two orders (earlier tests used up the named ones).
insert into t select 'spare', v.id::text from variants v join products pr on pr.id = v.product_id
  where v.stock_qty >= 2 and v.active and pr.active order by v.id limit 1;
select is((select address from orders where order_number = place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('spare'), 'qty', 1)),
  '01711000010', 'dddddddd-dddd-dddd-dddd-000000000001', '{"address": "  ", "ip": "10.0.0.10"}')) ->> 'order_number'),
  null, 'an empty address is allowed and stored as null');
select is((select address from orders where order_number = place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('spare'), 'qty', 1)),
  '01711000011', 'dddddddd-dddd-dddd-dddd-000000000002', '{"ip": "10.0.0.11"}') - 'address') ->> 'order_number'),
  null, 'an order without an address key is allowed too');
select throws_like($$ select place_order(pg_temp.order_input(
  jsonb_build_array(jsonb_build_object('variant_id', pg_temp.v('spare'), 'qty', 1)),
  '01711000012', 'dddddddd-dddd-dddd-dddd-000000000003', jsonb_build_object('address', repeat('a', 1001), 'ip', '10.0.0.12'))) $$,
  'invalid_address%', 'an address over 1000 characters is refused');

select * from finish();
rollback;
