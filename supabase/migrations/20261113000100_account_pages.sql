-- Customer accounts, part C (docs/layouts/ACCOUNT.md, owner answers Nov 12):
-- /account orders, saved addresses (at most 2, named), phone changes verified by staff,
-- self-service account deletion that keeps the data, and the password-change rate limit.
-- Guest orders are never shown in an account: everything here is keyed on orders.user_id.

-- ---------------------------------------------------------------------------
-- profiles: deleted accounts are kept (ACCOUNT.md section 8), never erased
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column deleted_at    timestamptz,
  add column deleted_email text;
comment on column public.profiles.deleted_at is
  'Set when the customer deleted the account. The row, its orders and addresses are kept forever (legal requests); the login is closed.';

-- The phone is unique among ACTIVE accounts only: a deleted account keeps its number on record,
-- and the same person may register again with it (and starts fresh).
alter table public.profiles drop constraint profiles_phone_key;
create unique index profiles_phone_active_key on public.profiles (phone) where deleted_at is null;

-- Customers now change only their name. The phone goes through review_phone_change (staff
-- verify by call); the email cannot be changed (owner).
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

create or replace function public.create_customer_profile(p_user_id uuid, p_full_name text, p_phone text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if char_length(coalesce(trim(p_full_name), '')) not between 2 and 80 then raise exception 'invalid_name'; end if;
  if private.normalize_phone(p_phone) is null then raise exception 'invalid_phone'; end if;
  if exists (select 1 from public.profiles where phone = private.normalize_phone(p_phone) and deleted_at is null) then
    raise exception 'phone_taken';
  end if;
  insert into public.profiles (user_id, full_name, phone) values (p_user_id, p_full_name, p_phone);
exception when unique_violation then
  raise exception 'phone_taken';
end $$;

create or replace function public.customer_phone_taken(p_phone text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where phone = private.normalize_phone(p_phone) and deleted_at is null)
$$;

create or replace function public.customer_login_email(p_phone text)
returns text language sql stable security definer set search_path = '' as $$
  select u.email::text from public.profiles p join auth.users u on u.id = p.user_id
  where p.phone = private.normalize_phone(p_phone) and p.deleted_at is null
$$;

-- The calling customer's active profile id, or null (staff, signed out, deleted).
create or replace function private.active_customer()
returns uuid language sql stable security definer set search_path = '' as $$
  select user_id from public.profiles where user_id = auth.uid() and deleted_at is null
$$;
grant execute on function private.active_customer() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Saved addresses (ACCOUNT.md section 6): at most 2 per account, named by the customer
-- ---------------------------------------------------------------------------
create table public.customer_addresses (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (user_id) on delete cascade,
  label       text not null check (char_length(label) between 1 and 30),
  full_name   text not null check (char_length(full_name) between 2 and 80),
  phone       text not null check (phone ~ '^01[3-9][0-9]{8}$'),
  district_id bigint not null references public.districts (id),
  area_id     bigint not null references public.areas (id),
  address     text check (address is null or char_length(address) between 1 and 1000),
  is_default  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index customer_addresses_label_key on public.customer_addresses (user_id, lower(label));
create unique index customer_addresses_default_key on public.customer_addresses (user_id) where is_default;
alter table public.customer_addresses enable row level security;

create trigger customer_addresses_updated_at before update on public.customer_addresses
  for each row execute function private.set_updated_at();

-- Clean the values, enforce the limit, the area's district and the first-is-default rule.
create or replace function private.customer_addresses_check()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.label := trim(new.label);
  new.full_name := trim(new.full_name);
  new.address := nullif(trim(coalesce(new.address, '')), '');
  new.phone := private.normalize_phone(new.phone);
  if new.phone is null then raise exception 'invalid_phone'; end if;
  if not exists (select 1 from public.areas where id = new.area_id and district_id = new.district_id) then
    raise exception 'invalid_area';
  end if;
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('customer_addresses:' || new.user_id::text));
    if (select count(*) from public.customer_addresses where user_id = new.user_id) >= 2 then
      raise exception 'address_limit';
    end if;
    if not exists (select 1 from public.customer_addresses where user_id = new.user_id) then
      new.is_default := true;
    end if;
  elsif new.user_id <> old.user_id then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger customer_addresses_check before insert or update on public.customer_addresses
  for each row execute function private.customer_addresses_check();

-- A new default clears the old one, in the same statement's transaction.
create or replace function private.customer_addresses_one_default()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.is_default then
    update public.customer_addresses set is_default = false
    where user_id = new.user_id and id <> new.id and is_default;
  end if;
  return new;
end $$;
create trigger customer_addresses_one_default before insert or update of is_default on public.customer_addresses
  for each row when (new.is_default) execute function private.customer_addresses_one_default();

-- Deleting the default makes the other one the default.
create or replace function private.customer_addresses_promote()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.is_default then
    update public.customer_addresses set is_default = true
    where id = (select id from public.customer_addresses where user_id = old.user_id order by created_at desc limit 1);
  end if;
  return old;
end $$;
create trigger customer_addresses_promote after delete on public.customer_addresses
  for each row execute function private.customer_addresses_promote();

-- RLS: own rows only, active accounts only. No staff policy.
create policy customer_addresses_own_read on public.customer_addresses for select to authenticated
  using (user_id = (select private.active_customer()));
create policy customer_addresses_own_insert on public.customer_addresses for insert to authenticated
  with check (user_id = (select private.active_customer()));
create policy customer_addresses_own_update on public.customer_addresses for update to authenticated
  using (user_id = (select private.active_customer()))
  with check (user_id = (select private.active_customer()));
create policy customer_addresses_own_delete on public.customer_addresses for delete to authenticated
  using (user_id = (select private.active_customer()));

revoke all on public.customer_addresses from anon;
revoke all on public.customer_addresses from authenticated;
grant select, delete on public.customer_addresses to authenticated;
grant insert (user_id, label, full_name, phone, district_id, area_id, address, is_default) on public.customer_addresses to authenticated;
grant update (label, full_name, phone, district_id, area_id, address, is_default) on public.customer_addresses to authenticated;

-- ---------------------------------------------------------------------------
-- Phone changes, verified by staff (ACCOUNT.md section 5). No OTP: an Admin calls the number.
-- ---------------------------------------------------------------------------
create table public.phone_change_requests (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (user_id) on delete cascade,
  old_phone   text not null,
  new_phone   text not null check (new_phone ~ '^01[3-9][0-9]{8}$'),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  note        text check (note is null or char_length(note) <= 500),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at  timestamptz not null default now()
);
create unique index phone_change_requests_one_pending on public.phone_change_requests (user_id) where status = 'pending';
create index phone_change_requests_pending_idx on public.phone_change_requests (created_at) where status = 'pending';
alter table public.phone_change_requests enable row level security;

create policy phone_change_requests_own_read on public.phone_change_requests for select to authenticated
  using (user_id = (select private.active_customer()));
revoke all on public.phone_change_requests from anon;
revoke insert, update, delete on public.phone_change_requests from authenticated;

-- Customer: ask for a new phone. Errors: not_authorized, invalid_phone, same_phone, phone_taken, request_pending.
create or replace function public.request_phone_change(p_phone text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user  uuid := private.active_customer();
  v_phone text := private.normalize_phone(p_phone);
  v_old   text;
begin
  if v_user is null then raise exception 'not_authorized' using errcode = '42501'; end if;
  if v_phone is null then raise exception 'invalid_phone'; end if;
  select phone into v_old from public.profiles where user_id = v_user;
  if v_phone = v_old then raise exception 'same_phone'; end if;
  if exists (select 1 from public.profiles where phone = v_phone and deleted_at is null) then raise exception 'phone_taken'; end if;
  insert into public.phone_change_requests (user_id, old_phone, new_phone) values (v_user, v_old, v_phone);
exception when unique_violation then
  raise exception 'request_pending';
end $$;

create or replace function public.cancel_phone_change()
returns void language sql security definer set search_path = '' as $$
  update public.phone_change_requests set status = 'cancelled'
  where user_id = private.active_customer() and status = 'pending'
$$;

-- Staff (Admin or System Admin, 2FA): approve or reject after calling the new number.
-- Errors: not_authorized, request_not_found, reason_required, phone_taken.
create or replace function public.review_phone_change(p_id bigint, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.phone_change_requests;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  perform private.require_admin();
  select * into r from public.phone_change_requests where id = p_id and status = 'pending' for update;
  if not found then raise exception 'request_not_found'; end if;
  if not p_approve and v_note is null then raise exception 'reason_required'; end if;
  if p_approve then
    if exists (select 1 from public.profiles where phone = r.new_phone and deleted_at is null and user_id <> r.user_id) then
      raise exception 'phone_taken';
    end if;
    update public.profiles set phone = r.new_phone where user_id = r.user_id and deleted_at is null;
    if not found then raise exception 'request_not_found'; end if;
  end if;
  update public.phone_change_requests
  set status = case when p_approve then 'approved' else 'rejected' end,
      note = left(v_note, 500), reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_id;
  perform private.write_audit(case when p_approve then 'approve' else 'reject' end, 'phone_change_requests', p_id::text,
    jsonb_build_object('phone', r.old_phone), jsonb_build_object('phone', r.new_phone, 'user_id', r.user_id), v_note);
exception when unique_violation then
  raise exception 'phone_taken';
end $$;

-- Staff list of open requests (the customer's name and email come from the account).
create or replace function public.admin_phone_requests()
returns table (id bigint, user_id uuid, full_name text, email text, old_phone text, new_phone text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return query
    select r.id, r.user_id, p.full_name, u.email::text, r.old_phone, r.new_phone, r.created_at
    from public.phone_change_requests r
    join public.profiles p on p.user_id = r.user_id
    join auth.users u on u.id = r.user_id
    where r.status = 'pending' and p.deleted_at is null
    order by r.created_at;
end $$;

-- Staff: the accounts behind some orders (name, phone, email, deleted or not).
create or replace function public.admin_accounts(p_user_ids uuid[])
returns table (user_id uuid, full_name text, phone text, email text, deleted_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return query
    select p.user_id, p.full_name, p.phone, coalesce(p.deleted_email, u.email::text), p.deleted_at
    from public.profiles p join auth.users u on u.id = p.user_id
    where p.user_id = any (p_user_ids);
end $$;

-- ---------------------------------------------------------------------------
-- Account deletion (ACCOUNT.md section 8). Server only, after the password check. Keeps the
-- row, orders and addresses; the app then replaces the auth email and bans the login.
-- ---------------------------------------------------------------------------
create or replace function public.close_customer_account(p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles p
  set deleted_at = now(), deleted_email = (select u.email::text from auth.users u where u.id = p.user_id)
  where p.user_id = p_user_id and p.deleted_at is null;
  if not found then raise exception 'not_found'; end if;
  update public.phone_change_requests set status = 'cancelled' where user_id = p_user_id and status = 'pending';
  perform private.write_audit('delete', 'profiles', p_user_id::text, null, null, 'Account deleted by the customer');
end $$;

-- ---------------------------------------------------------------------------
-- The customer's orders (ACCOUNT.md section 4). Only orders.user_id = the caller; no select
-- policy is added on orders. Customer-safe fields only.
-- ---------------------------------------------------------------------------
create or replace function public.account_orders(p_page int default 1)
returns jsonb language sql stable security definer set search_path = '' as $$
  with mine as (
    select o.* from public.orders o
    where o.user_id = private.active_customer() and o.user_id is not null
  )
  select jsonb_build_object(
    'total', (select count(*) from mine),
    'rows', coalesce((
      select jsonb_agg(row order by row ->> 'placed_at' desc) from (
        select jsonb_build_object(
          'order_number', o.order_number,
          'placed_at', o.placed_at,
          'status', o.status,
          'payment_status', o.payment_status,
          'payment_method_label', m.label,
          'needs_payment_proof', m.needs_payment_proof,
          'total', o.total,
          'item_count', (select coalesce(sum(i.qty), 0) from public.order_items i where i.order_id = o.id),
          'image_url', (select i.image_url from public.order_items i where i.order_id = o.id order by i.id limit 1),
          'payment_deadline', case when m.needs_payment_proof and o.payment_status = 'unpaid' and o.status = 'pending_confirmation'
                                   then o.placed_at + make_interval(hours => private.setting_int('orders.unpaid_expiry_hours', 24)) end
        ) as row
        from mine o join public.payment_methods m on m.code = o.payment_method
        order by o.placed_at desc
        limit 10 offset (greatest(coalesce(p_page, 1), 1) - 1) * 10
      ) page), '[]'::jsonb))
$$;

-- One own order, in the order page's shape (get_customer_order), or null.
create or replace function public.account_order(p_order_number text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select public.get_customer_order(o.order_number, o.phone)
  from public.orders o
  where o.order_number = upper(trim(p_order_number))
    and o.user_id = private.active_customer() and o.user_id is not null
$$;

revoke execute on function public.request_phone_change(text), public.cancel_phone_change(),
  public.review_phone_change(bigint, boolean, text), public.admin_phone_requests(), public.admin_accounts(uuid[]),
  public.close_customer_account(uuid), public.account_orders(int), public.account_order(text)
  from public, anon;
revoke execute on function public.close_customer_account(uuid) from authenticated;
grant execute on function public.request_phone_change(text), public.cancel_phone_change(),
  public.account_orders(int), public.account_order(text),
  public.review_phone_change(bigint, boolean, text), public.admin_phone_requests(), public.admin_accounts(uuid[])
  to authenticated;
grant execute on function public.close_customer_account(uuid), public.account_orders(int), public.account_order(text)
  to service_role;

-- ---------------------------------------------------------------------------
-- Rate limit: wrong current passwords on /account/profile (10 minutes)
-- ---------------------------------------------------------------------------
alter table public.rate_limit_hits drop constraint rate_limit_hits_bucket_check;
alter table public.rate_limit_hits add constraint rate_limit_hits_bucket_check check (bucket in (
  'coupon', 'order_lookup', 'payment',
  'login_id', 'login_ip', 'register_ip', 'reset_email', 'reset_ip', 'password_change'));

insert into public.settings (key, value, description, is_public) values
  ('auth.password_change_failures', '5', 'Wrong current passwords allowed per account and per IP in 10 minutes (profile and delete account)', false)
on conflict (key) do nothing;

create or replace function public.rate_limit_hit(p_bucket text, p_key text, p_record boolean default true)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  v_key text := left(coalesce(nullif(trim(p_key), ''), 'unknown'), 254);
  v_window interval := private.rate_limit_window(p_bucket);
  v_max int := case p_bucket
    when 'coupon'          then private.setting_int('checkout.coupon_attempts_per_10min', 10)
    when 'order_lookup'    then private.setting_int('orders.lookup_attempts_per_10min', 10)
    when 'payment'         then private.setting_int('orders.payment_submits_per_10min', 5)
    when 'login_id'        then private.setting_int('auth.login_failures_per_identifier', 5)
    when 'login_ip'        then private.setting_int('auth.login_failures_per_ip', 20)
    when 'register_ip'     then private.setting_int('auth.registers_per_ip_hour', 5)
    when 'reset_email'     then private.setting_int('auth.reset_requests_per_hour', 3)
    when 'reset_ip'        then private.setting_int('auth.reset_requests_per_hour', 3)
    when 'password_change' then private.setting_int('auth.password_change_failures', 5) end;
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
