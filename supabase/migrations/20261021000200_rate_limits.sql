-- Per-IP rate limits for the shop's public endpoints, without a paid service (no Redis):
-- coupon guessing (CHECKOUT.md 7), order lookup (TRACK-ORDER.md 2) and payment submissions
-- (TRACK-ORDER.md 5). Order limits per phone and IP stay inside place_order.
-- Many customers share one IP (mobile carrier NAT), so coupon and lookup count only FAILED tries
-- (an unknown code, a wrong number or phone): that is what guessing produces.

create table public.rate_limit_hits (
  id     bigint generated always as identity primary key,
  bucket text not null check (bucket in ('coupon', 'order_lookup', 'payment')),
  key    text not null,          -- the client IP (or 'unknown')
  at     timestamptz not null default now()
);
create index rate_limit_hits_idx on public.rate_limit_hits (bucket, key, at desc);
alter table public.rate_limit_hits enable row level security;  -- no policies: server only

insert into public.settings (key, value, description, is_public) values
  ('checkout.coupon_attempts_per_10min', '10', 'Failed coupon codes allowed per IP in 10 minutes', false),
  ('orders.payment_submits_per_10min',   '5',  'Payment (TrxID) submissions allowed per IP in 10 minutes', false)
on conflict (key) do nothing;
update public.settings set description = 'Failed order lookups (wrong number or phone) allowed per IP in 10 minutes'
where key = 'orders.lookup_attempts_per_10min';

-- Says whether this IP is under the bucket's limit. With p_record (default) an allowed attempt
-- is also counted; with p_record = false it only checks, and the caller records a failure later.
-- Window: 10 minutes. Limits come from settings, so Admins can loosen them without a deploy.
create or replace function public.rate_limit_hit(p_bucket text, p_key text, p_record boolean default true)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  v_key text := left(coalesce(nullif(trim(p_key), ''), 'unknown'), 64);
  v_max int := case p_bucket
    when 'coupon'       then private.setting_int('checkout.coupon_attempts_per_10min', 10)
    when 'order_lookup' then private.setting_int('orders.lookup_attempts_per_10min', 10)
    when 'payment'      then private.setting_int('orders.payment_submits_per_10min', 5) end;
begin
  if v_max is null then raise exception 'invalid_bucket'; end if;
  -- Keep the table small: old rows for this key now, everyone's old rows now and then.
  delete from public.rate_limit_hits where bucket = p_bucket and key = v_key and at < now() - interval '10 minutes';
  if random() < 0.01 then delete from public.rate_limit_hits where at < now() - interval '1 day'; end if;
  if (select count(*) from public.rate_limit_hits
      where bucket = p_bucket and key = v_key and at > now() - interval '10 minutes') >= v_max then
    return false;
  end if;
  if p_record then
    insert into public.rate_limit_hits (bucket, key) values (p_bucket, v_key);
  end if;
  return true;
end $$;
grant execute on function public.rate_limit_hit(text, text, boolean) to service_role;
