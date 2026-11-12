-- Customer accounts, part A (docs/layouts/AUTH.md, SPEC sections 6 and 17; owner decision Nov 12):
-- register, login (email or phone), forgot and reset password. Guest checkout is unchanged.
--
-- profiles: one row per customer login (auth.users). Not the same thing as public.customers,
-- which stays the staff-only record of everyone who ORDERED, found by phone, guest or not
-- (place_order keeps creating it). The two are never merged: a profile is a login, a customer
-- row is an order history by phone. Orders placed while logged in also carry orders.user_id,
-- and only those orders will appear in the account (part C): guest orders never do.
--
-- A login is a customer (profiles) or staff (staff), never both: triggers on both tables
-- refuse the second. Profiles are created only by the server's register action
-- (create_customer_profile); public signup stays off in Supabase Auth.

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null check (char_length(full_name) between 2 and 80),
  -- Normalised 11-digit local form (private.normalize_phone), unique across accounts.
  -- Guest orders may still repeat any phone (orders.phone has no unique rule).
  phone      text not null unique check (phone ~ '^01[3-9][0-9]{8}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is
  'Customer logins (AUTH.md). Staff are never here; public.customers is the staff-only order record by phone.';
alter table public.profiles enable row level security;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- Same normalisation as checkout, so 8801…, +8801… and 01… are one number.
create or replace function private.profiles_normalize()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.full_name := trim(new.full_name);
  new.phone := private.normalize_phone(new.phone);
  if new.phone is null then raise exception 'invalid_phone'; end if;
  return new;
end $$;
create trigger profiles_normalize before insert or update of full_name, phone on public.profiles
  for each row execute function private.profiles_normalize();

-- A customer is never staff, and staff never get a customer profile.
create or replace function private.profiles_not_staff()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.staff where user_id = new.user_id) then
    raise exception 'staff_account';
  end if;
  return new;
end $$;
create trigger profiles_not_staff before insert or update of user_id on public.profiles
  for each row execute function private.profiles_not_staff();

create or replace function private.staff_not_customer()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.profiles where user_id = new.user_id) then
    raise exception 'customer_account';
  end if;
  return new;
end $$;
create trigger staff_not_customer before insert or update of user_id on public.staff
  for each row execute function private.staff_not_customer();

-- RLS: a customer reads and updates only their own row. No insert or delete from the API
-- (insert: create_customer_profile; delete: cascades from auth.users). Staff get no access
-- here yet: the System Admin's release-phone tool (part B) adds its own function.
create policy profiles_own_read on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));
create policy profiles_own_update on public.profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- The default privileges (..._api_role_grants.sql) gave every API role full table rights;
-- narrow them. Customers change only their name and phone (part C uses this).
revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Server-only functions (the register and login actions, with the service role)
-- ---------------------------------------------------------------------------

-- Register: the auth user was just created by the server; this adds its profile.
-- Errors: invalid_name, invalid_phone, phone_taken, staff_account.
create or replace function public.create_customer_profile(p_user_id uuid, p_full_name text, p_phone text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if char_length(coalesce(trim(p_full_name), '')) not between 2 and 80 then raise exception 'invalid_name'; end if;
  if private.normalize_phone(p_phone) is null then raise exception 'invalid_phone'; end if;
  if exists (select 1 from public.profiles where phone = private.normalize_phone(p_phone)) then
    raise exception 'phone_taken';
  end if;
  insert into public.profiles (user_id, full_name, phone) values (p_user_id, p_full_name, p_phone);
exception when unique_violation then
  raise exception 'phone_taken';  -- a parallel register with the same phone won the race
end $$;

-- Is this phone already on an account? (register checks before creating the auth user)
create or replace function public.customer_phone_taken(p_phone text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where phone = private.normalize_phone(p_phone))
$$;

-- Login by phone: the account's email, or null. Supabase phone login needs paid SMS, so the
-- server signs in with this email and the password (AUTH.md section 4).
create or replace function public.customer_login_email(p_phone text)
returns text language sql stable security definer set search_path = '' as $$
  select u.email::text from public.profiles p join auth.users u on u.id = p.user_id
  where p.phone = private.normalize_phone(p_phone)
$$;

-- Is this login staff? (/login refuses staff; forgot password sends staff nothing)
create or replace function public.is_staff_login(p_user_id uuid default null, p_email text default null)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff s
    where s.user_id = p_user_id
       or (p_email is not null and s.user_id = (select u.id from auth.users u where lower(u.email) = lower(trim(p_email))))
  )
$$;

revoke execute on function public.create_customer_profile(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.customer_phone_taken(text) from public, anon, authenticated;
revoke execute on function public.customer_login_email(text) from public, anon, authenticated;
revoke execute on function public.is_staff_login(uuid, text) from public, anon, authenticated;
grant execute on function public.create_customer_profile(uuid, text, text) to service_role;
grant execute on function public.customer_phone_taken(text) to service_role;
grant execute on function public.customer_login_email(text) to service_role;
grant execute on function public.is_staff_login(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- Rate limits: login failures, registers and reset requests (AUTH.md sections 4 and 5)
-- ---------------------------------------------------------------------------
alter table public.rate_limit_hits drop constraint rate_limit_hits_bucket_check;
alter table public.rate_limit_hits add constraint rate_limit_hits_bucket_check check (bucket in (
  'coupon', 'order_lookup', 'payment',
  'login_id', 'login_ip', 'register_ip', 'reset_email', 'reset_ip'));

insert into public.settings (key, value, description, is_public) values
  ('auth.login_failures_per_identifier', '5',  'Failed customer logins allowed per email or phone in 10 minutes', false),
  ('auth.login_failures_per_ip',         '20', 'Failed customer logins allowed per IP in 10 minutes', false),
  ('auth.registers_per_ip_hour',         '5',  'Customer accounts that can be created per IP in an hour', false),
  ('auth.reset_requests_per_hour',       '3',  'Password reset requests allowed per email and per IP in an hour', false)
on conflict (key) do nothing;

-- The window per bucket. Login failures 10 minutes; registers and resets one hour.
create or replace function private.rate_limit_window(p_bucket text)
returns interval language sql immutable as $$
  select case when p_bucket in ('register_ip', 'reset_email', 'reset_ip') then interval '1 hour'
              else interval '10 minutes' end
$$;

-- Same contract as before (..._rate_limits.sql); new buckets and per-bucket windows.
create or replace function public.rate_limit_hit(p_bucket text, p_key text, p_record boolean default true)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  v_key text := left(coalesce(nullif(trim(p_key), ''), 'unknown'), 254);
  v_window interval := private.rate_limit_window(p_bucket);
  v_max int := case p_bucket
    when 'coupon'       then private.setting_int('checkout.coupon_attempts_per_10min', 10)
    when 'order_lookup' then private.setting_int('orders.lookup_attempts_per_10min', 10)
    when 'payment'      then private.setting_int('orders.payment_submits_per_10min', 5)
    when 'login_id'     then private.setting_int('auth.login_failures_per_identifier', 5)
    when 'login_ip'     then private.setting_int('auth.login_failures_per_ip', 20)
    when 'register_ip'  then private.setting_int('auth.registers_per_ip_hour', 5)
    when 'reset_email'  then private.setting_int('auth.reset_requests_per_hour', 3)
    when 'reset_ip'     then private.setting_int('auth.reset_requests_per_hour', 3) end;
begin
  if v_max is null then raise exception 'invalid_bucket'; end if;
  delete from public.rate_limit_hits where bucket = p_bucket and key = v_key and at < now() - v_window;
  if random() < 0.01 then delete from public.rate_limit_hits where at < now() - interval '1 day'; end if;
  if (select count(*) from public.rate_limit_hits
      where bucket = p_bucket and key = v_key and at > now() - v_window) >= v_max then
    return false;
  end if;
  if p_record then
    insert into public.rate_limit_hits (bucket, key) values (p_bucket, v_key);
  end if;
  return true;
end $$;
grant execute on function public.rate_limit_hit(text, text, boolean) to service_role;

-- How many hits this key has in the bucket's window (login: Turnstile after 3 failures).
create or replace function public.rate_limit_count(p_bucket text, p_key text)
returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.rate_limit_hits
  where bucket = p_bucket and key = left(coalesce(nullif(trim(p_key), ''), 'unknown'), 254)
    and at > now() - private.rate_limit_window(p_bucket)
$$;
revoke execute on function public.rate_limit_count(text, text) from public, anon, authenticated;
grant execute on function public.rate_limit_count(text, text) to service_role;

-- ---------------------------------------------------------------------------
-- orders.user_id: the account that placed the order (null for guests). Part C lists these.
-- ---------------------------------------------------------------------------
alter table public.orders add column user_id uuid references public.profiles (user_id) on delete set null;
create index orders_user_idx on public.orders (user_id, placed_at desc) where user_id is not null;

-- place_order: unchanged except p.user_id, set by the server from the verified session.
-- An id with no profile (or a staff id) is refused rather than silently dropped.
create or replace function public.place_order(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_phone     text := private.normalize_phone(p ->> 'phone');
  v_ip        inet := nullif(p ->> 'ip', '')::inet;
  v_key       uuid := (p ->> 'idempotency_key')::uuid;
  v_channel   text := coalesce(p ->> 'channel', 'website');
  v_user      uuid := nullif(p ->> 'user_id', '')::uuid;
  v_method    public.payment_methods;
  v_quote     jsonb;
  v_coupon_id bigint;
  v_customer  bigint;
  v_order_id  bigint;
  v_number    text;
  v_existing  text;
  v_district  text;
  v_area      text;
  v_line      jsonb;
  i int;
begin
  -- 1. Same attempt sent twice: return the first order (double click, retry)
  if v_key is null then raise exception 'idempotency_key_required'; end if;
  select order_number into v_existing from public.orders where idempotency_key = v_key;
  if v_existing is not null then
    return jsonb_build_object('order_number', v_existing, 'duplicate', true);
  end if;

  -- 2. Basic validation (the app validates with Zod first; this is the last line)
  if v_phone is null then raise exception 'invalid_phone'; end if;
  if char_length(coalesce(trim(p ->> 'customer_name'), '')) not between 2 and 80 then raise exception 'invalid_name'; end if;
  -- Address is optional (staff call when it is missing); the cap only stops abuse.
  if char_length(coalesce(trim(p ->> 'address'), '')) > 1000 then raise exception 'invalid_address'; end if;
  if char_length(coalesce(p ->> 'note', '')) > 300 then raise exception 'invalid_note'; end if;
  if not exists (select 1 from public.order_channels where code = v_channel) then raise exception 'invalid_channel'; end if;
  if v_user is not null and not exists (select 1 from public.profiles where user_id = v_user) then
    raise exception 'invalid_user';
  end if;

  -- 3. Blocklist, then per-day limits (CHECKOUT.md 9). Website orders only; staff entries skip limits.
  if exists (select 1 from public.blocked_contacts
             where (kind = 'phone' and value = v_phone) or (kind = 'ip' and v_ip is not null and value = host(v_ip))) then
    raise exception 'blocked';
  end if;
  if v_channel = 'website' then
    if (select count(*) from public.orders where phone = v_phone and placed_at > now() - interval '24 hours')
       >= private.setting_int('checkout.max_orders_per_phone_per_day', 3) then
      raise exception 'rate_limited';
    end if;
    if v_ip is not null and (select count(*) from public.orders where ip = v_ip and placed_at > now() - interval '24 hours')
       >= private.setting_int('checkout.max_orders_per_ip_per_day', 5) then
      raise exception 'rate_limited';
    end if;
  end if;

  select * into v_method from public.payment_methods where code = p ->> 'payment_method';
  if v_method.code is null or (v_channel = 'website' and not v_method.enabled) then
    raise exception 'invalid_payment_method';
  end if;

  -- 4. Lock the coupon first so two orders cannot both take its last use
  if coalesce(trim(p ->> 'coupon_code'), '') <> '' then
    select id into v_coupon_id from public.coupons where upper(code) = upper(trim(p ->> 'coupon_code')) for update;
  end if;

  -- 5. Recompute everything from the database
  v_quote := public.quote_order(p -> 'items', (p ->> 'district_id')::bigint, (p ->> 'area_id')::bigint,
                                p ->> 'coupon_code', v_phone);
  if jsonb_array_length(v_quote -> 'problems') > 0 then
    raise exception 'cart_problems' using detail = (v_quote -> 'problems')::text;
  end if;
  if v_quote -> 'delivery_charge' = 'null'::jsonb or v_quote ->> 'delivery_charge' is null then
    raise exception 'invalid_area';
  end if;
  if v_quote -> 'coupon' is not null and v_quote -> 'coupon' <> 'null'::jsonb
     and not (v_quote -> 'coupon' ->> 'valid')::boolean then
    raise exception 'coupon_invalid' using detail = v_quote -> 'coupon' ->> 'message';
  end if;
  if p ? 'expected_total' and (p ->> 'expected_total')::int <> (v_quote ->> 'total')::int then
    raise exception 'price_changed' using detail = v_quote ->> 'total';
  end if;

  select d.name, a.name into v_district, v_area
  from public.areas a join public.districts d on d.id = a.district_id
  where a.id = (p ->> 'area_id')::bigint;

  -- 6. Customer record (staff-only), found or created by phone
  insert into public.customers (phone, full_name, email)
  values (v_phone, trim(p ->> 'customer_name'), nullif(lower(trim(p ->> 'email')), ''))
  on conflict (phone) do update
    set full_name = excluded.full_name,
        email = coalesce(excluded.email, public.customers.email),
        last_order_at = now()
  returning id into v_customer;

  -- 7. Order with a random unique number; retry on the rare collision
  for i in 1..5 loop
    begin
      v_number := private.new_order_number();
      insert into public.orders (
        order_number, channel, customer_id, payment_method, subtotal, delivery_charge, discount, total,
        coupon_id, coupon_code, customer_name, phone, email, district_id, area_id, district_name, area_name,
        address, note, ip, idempotency_key, unverified, user_id)
      values (
        v_number, v_channel, v_customer, v_method.code,
        (v_quote ->> 'subtotal')::int, (v_quote ->> 'delivery_charge')::int, (v_quote ->> 'discount')::int,
        (v_quote ->> 'total')::int,
        case when (v_quote -> 'coupon' ->> 'valid')::boolean then v_coupon_id end,
        case when (v_quote -> 'coupon' ->> 'valid')::boolean then v_quote -> 'coupon' ->> 'code' end,
        trim(p ->> 'customer_name'), v_phone, nullif(lower(trim(p ->> 'email')), ''),
        (p ->> 'district_id')::bigint, (p ->> 'area_id')::bigint, v_district, v_area,
        nullif(trim(p ->> 'address'), ''), nullif(trim(p ->> 'note'), ''), v_ip, v_key,
        coalesce((p ->> 'unverified')::boolean, false), v_user)
      returning id into v_order_id;
      exit;
    exception when unique_violation then
      -- a parallel retry of the same attempt won the race: return its order
      select order_number into v_existing from public.orders where idempotency_key = v_key;
      if v_existing is not null then
        return jsonb_build_object('order_number', v_existing, 'duplicate', true);
      end if;
      if i = 5 then raise exception 'order_number_retry_exhausted'; end if;
    end;
  end loop;

  -- 8. Items (copied) and stock, in variant order so parallel orders never deadlock
  for v_line in
    select value from jsonb_array_elements(v_quote -> 'lines') order by (value ->> 'variant_id')::bigint
  loop
    insert into public.order_items (order_id, variant_id, product_id, sku, product_name, size_label,
                                    unit_price, qty, line_total, image_url)
    values (v_order_id, (v_line ->> 'variant_id')::bigint, (v_line ->> 'product_id')::bigint,
            v_line ->> 'sku', v_line ->> 'name', v_line ->> 'size_label',
            (v_line ->> 'unit_price')::int, (v_line ->> 'qty')::int, (v_line ->> 'line_total')::int,
            v_line ->> 'image_url');
    perform private.apply_stock((v_line ->> 'variant_id')::bigint, 'sale', -(v_line ->> 'qty')::int,
                                (v_line ->> 'qty')::int, null, null, v_order_id);
  end loop;

  if (v_quote -> 'coupon' ->> 'valid')::boolean then
    insert into public.coupon_uses (coupon_id, order_id, phone) values (v_coupon_id, v_order_id, v_phone);
  end if;

  insert into public.order_status_history (order_id, status, note, changed_label)
  values (v_order_id, 'pending_confirmation', null, case when v_channel = 'website' then 'customer' else private.actor_label() end);

  return jsonb_build_object('order_number', v_number, 'total', (v_quote ->> 'total')::int, 'duplicate', false);
end $$;
revoke execute on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to service_role;
