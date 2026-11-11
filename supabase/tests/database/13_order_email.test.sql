-- Order confirmation email (SPEC section 16): the two status columns, record_order_email (server
-- only) and the email.order_confirmation_enabled setting (Admins edit it, audited, not public).
-- Needs the dev seed (supabase db reset). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
grant execute on all functions in schema extensions to anon, authenticated, service_role;
set search_path = public, extensions;
select plan(15);

select has_column('public', 'orders', 'confirmation_email_status', 'orders has confirmation_email_status');
select has_column('public', 'orders', 'confirmation_email_at', 'orders has confirmation_email_at');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e1', 'admin-em@test.local');
select private.make_staff('admin-em@test.local', 'Shop Admin', 'admin');
create function pg_temp.as_admin() returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000000e1', 'role', 'authenticated', 'aal', 'aal2',
      'iat', floor(extract(epoch from now())) - 60)::text, true);
  set local role authenticated; $$;

create temp table t (k text primary key, v text) on commit drop;
grant all on t to service_role, anon, authenticated;

-- One order, placed by the server like checkout does.
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
insert into t values ('order', (select place_order(jsonb_build_object(
  'items', jsonb_build_array(jsonb_build_object('variant_id',
    (select id from variants where sku = 'MN-PLO-101-NVY-M'), 'qty', 1)),
  'customer_name', 'Email Buyer', 'phone', '01711000888', 'email', 'buyer@test.local',
  'district_id', (select id from districts where name = 'Dhaka'),
  'area_id', (select id from areas where name = 'Dhanmondi'), 'payment_method', 'cod',
  'idempotency_key', '00000000-0000-4000-8000-0000000000e1', 'ip', '10.0.0.8')) ->> 'order_number'));

select is((select confirmation_email_status from orders where order_number = (select v from t where k = 'order')),
  null, 'a new order has no email status');
select lives_ok(format($$ select record_order_email(%L, 'sent') $$, (select v from t where k = 'order')),
  'the server records a sent email');
select is((select confirmation_email_status || ':' || (confirmation_email_at is not null)::text
           from orders where order_number = (select v from t where k = 'order')),
  'sent:true', 'status and time are saved');
select throws_like(format($$ select record_order_email(%L, 'opened') $$, (select v from t where k = 'order')),
  'invalid_email_status%', 'an unknown status is refused');
select throws_like($$ select record_order_email('TT-000000000000', 'sent') $$,
  'order_not_found%', 'an unknown order is refused');

reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok(format($$ select record_order_email(%L, 'failed') $$, (select v from t where k = 'order')),
  '42501', null, 'a shopper cannot call record_order_email');
select is((select count(*) from settings where key = 'email.order_confirmation_enabled'), 0::bigint,
  'shoppers cannot read the email setting');
select throws_ok($$ update orders set confirmation_email_status = 'sent' $$, '42501', null,
  'a shopper cannot write the email columns');

reset role;
select pg_temp.as_admin();
select throws_ok(format($$ select record_order_email(%L, 'failed') $$, (select v from t where k = 'order')),
  '42501', null, 'an admin cannot call record_order_email');
select is((select confirmation_email_status from orders where order_number = (select v from t where k = 'order')),
  'sent', 'an admin reads the email status');
select is((select value from settings where key = 'email.order_confirmation_enabled'), 'true'::jsonb,
  'emails are on by default');
update settings set value = 'false' where key = 'email.order_confirmation_enabled';
select is((select value from settings where key = 'email.order_confirmation_enabled'), 'false'::jsonb,
  'an admin switches order emails off');

reset role;
select ok(exists (select 1 from audit_log where table_name = 'settings'
                  and new_data ->> 'key' = 'email.order_confirmation_enabled'),
  'the change is in the audit log');

select * from finish();
rollback;
