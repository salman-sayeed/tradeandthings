-- Shop rate limits (CHECKOUT.md 7, TRACK-ORDER.md 2 and 5): per bucket and IP, server only.
-- Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated;
set search_path = public, extensions;
select plan(6);

update settings set value = '3' where key = 'orders.lookup_attempts_per_10min';
select ok(rate_limit_hit('order_lookup', '203.0.113.9'), 'first lookup allowed');
select ok(rate_limit_hit('order_lookup', '203.0.113.9') and rate_limit_hit('order_lookup', '203.0.113.9'), 'up to the limit');
select ok(not rate_limit_hit('order_lookup', '203.0.113.9'), 'over the limit is refused');
select ok(rate_limit_hit('order_lookup', '198.51.100.1') and rate_limit_hit('coupon', '203.0.113.9'),
  'other IPs and other buckets are counted apart');
select throws_ok($$ select rate_limit_hit('nope', 'x') $$, 'invalid_bucket');

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok($$ select public.rate_limit_hit('coupon', 'x') $$, '42501', null, 'shoppers cannot call it');
reset role;

select * from finish();
rollback;
