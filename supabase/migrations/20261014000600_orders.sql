-- Orders: customers, orders, items, payments, status history, and the functions that are the
-- ONLY way to create or change an order (website now, ERP later).
-- Docs: docs/layouts/CHECKOUT.md section 9, docs/layouts/TRACK-ORDER.md sections 2, 5 to 7,
--       docs/SPEC.md sections 8 to 11, docs/ADMIN.md sections 4.1 and 6.

-- ---------------------------------------------------------------------------
-- Customers: created from orders by phone. Staff-only. Not an account (SPEC 8 and 11).
-- ---------------------------------------------------------------------------
create table public.customers (
  id             bigint generated always as identity primary key,
  phone          text not null unique check (phone ~ '^01[3-9][0-9]{8}$'),
  full_name      text not null,
  email          text,
  first_order_at timestamptz not null default now(),
  last_order_at  timestamptz not null default now(),
  note           text            -- staff note
);
alter table public.customers enable row level security;

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create table public.orders (
  id               bigint generated always as identity primary key,  -- internal, never shown to customers
  order_number     text not null unique check (order_number ~ '^TT-[0-9]{12}$'),
  channel          text not null default 'website' references public.order_channels (code),
  customer_id      bigint references public.customers (id),
  status           text not null default 'pending_confirmation' check (status in (
                     'pending_confirmation','confirmed','packed','shipped','delivered','cancelled','returned')),
  payment_method   text not null references public.payment_methods (code),
  payment_status   text not null default 'unpaid' check (payment_status in (
                     'unpaid','awaiting_verification','paid','refunded')),
  subtotal         int not null check (subtotal >= 0),
  delivery_charge  int not null check (delivery_charge >= 0),
  discount         int not null default 0 check (discount >= 0),
  total            int not null check (total >= 0),
  paid_amount      int not null default 0 check (paid_amount >= 0),
  due_amount       int generated always as (greatest(total - paid_amount, 0)) stored,
  coupon_id        bigint references public.coupons (id),
  coupon_code      text,
  customer_name    text not null,
  phone            text not null check (phone ~ '^01[3-9][0-9]{8}$'),
  email            text,
  district_id      bigint references public.districts (id),
  area_id          bigint references public.areas (id),
  district_name    text not null,       -- copied, so renaming a district never changes old orders
  area_name        text not null,
  address          text not null,
  note             text,
  admin_note       text,                -- internal, never shown to the customer
  ip               inet,
  idempotency_key  uuid unique,         -- one checkout attempt = one order (CHECKOUT.md 8)
  unverified       boolean not null default false,  -- placed without a bot-check token (SPEC 18)
  counted_in_sales boolean not null default false,  -- units_sold was increased for this order
  courier_name     text,
  tracking_number  text,
  tracking_url     text,
  cancel_reason    text,
  placed_at        timestamptz not null default now(),
  confirmed_at     timestamptz,
  cancelled_at     timestamptz,
  delivered_at     timestamptz,
  updated_at       timestamptz not null default now()
);
create index orders_status_idx on public.orders (status, placed_at);
create index orders_phone_idx on public.orders (phone, placed_at desc);
create index orders_ip_idx on public.orders (ip, placed_at desc);
create index orders_customer_idx on public.orders (customer_id, placed_at desc);
create index orders_unpaid_idx on public.orders (placed_at) where payment_status = 'unpaid' and status = 'pending_confirmation';
alter table public.orders enable row level security;
create trigger orders_updated_at before update on public.orders
  for each row execute function private.set_updated_at();

create table public.order_items (
  id             bigint generated always as identity primary key,
  order_id       bigint not null references public.orders (id) on delete restrict,
  variant_id     bigint references public.variants (id),
  product_id     bigint references public.products (id),
  sku            text not null,        -- copies: later edits never change an old order
  product_name   text not null,
  size_label     text not null,
  unit_price     int not null check (unit_price >= 0),
  qty            int not null check (qty > 0),
  line_total     int not null check (line_total >= 0),
  image_url      text,
  return_outcome text check (return_outcome in ('restock','damaged'))
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_variant_idx on public.order_items (variant_id);
alter table public.order_items enable row level security;

-- One row per payment: the website uses one, wholesale clients may pay in parts (SPEC 11).
create table public.order_payments (
  id          bigint generated always as identity primary key,
  order_id    bigint not null references public.orders (id) on delete restrict,
  method      text not null references public.payment_methods (code),
  amount      int not null check (amount > 0),
  reference   text,                     -- bKash TrxID or bank reference
  sender      text,                     -- bKash sender number or bank account name
  status      text not null default 'submitted' check (status in ('submitted','verified','rejected')),
  note        text,                     -- shown to the customer when rejected
  created_at  timestamptz not null default now(),
  verified_by uuid,
  verified_at timestamptz
);
create index order_payments_order_idx on public.order_payments (order_id, created_at);
create index order_payments_pending_idx on public.order_payments (created_at) where status = 'submitted';
alter table public.order_payments enable row level security;

create table public.order_status_history (
  id            bigint generated always as identity primary key,
  order_id      bigint not null references public.orders (id) on delete restrict,
  status        text not null,
  note          text,
  changed_by    uuid,
  changed_label text,                    -- staff email, 'customer', 'cron' or 'erp'
  changed_at    timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, changed_at);
alter table public.order_status_history enable row level security;

alter table public.stock_movements add constraint stock_movements_order_fk
  foreign key (order_id) references public.orders (id);
alter table public.coupon_uses add constraint coupon_uses_order_fk
  foreign key (order_id) references public.orders (id);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function private.new_order_number()
returns text language sql volatile as $$
  -- 12 digits from a cryptographically secure source, never sequential (CHECKOUT.md 9)
  select 'TT-' || lpad(((('x' || encode(extensions.gen_random_bytes(8), 'hex'))::bit(64)::bigint
                       & 9223372036854775807) % 1000000000000)::text, 12, '0')
$$;

create or replace function private.mask_phone(p text)
returns text language sql immutable as $$
  select substr(p, 1, 2) || '*****' || right(p, 3)
$$;

create or replace function private.actor_label()
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select email from public.staff where user_id = auth.uid()),
                  case when auth.role() = 'service_role' then 'server' else 'database' end)
$$;

-- ---------------------------------------------------------------------------
-- place_order: called by the website server (service_role) after Turnstile.
-- One transaction: anti-abuse checks, recompute everything, take stock, create the order.
-- p: {items:[{variant_id,qty}], customer_name, phone, email?, district_id, area_id, address,
--     note?, payment_method, coupon_code?, ip?, idempotency_key, expected_total?, unverified?, channel?}
-- Errors are raised as short codes the app maps to messages.
-- ---------------------------------------------------------------------------
create or replace function public.place_order(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_phone     text := private.normalize_phone(p ->> 'phone');
  v_ip        inet := nullif(p ->> 'ip', '')::inet;
  v_key       uuid := (p ->> 'idempotency_key')::uuid;
  v_channel   text := coalesce(p ->> 'channel', 'website');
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
  if char_length(coalesce(trim(p ->> 'address'), '')) not between 10 and 250 then raise exception 'invalid_address'; end if;
  if char_length(coalesce(p ->> 'note', '')) > 300 then raise exception 'invalid_note'; end if;
  if not exists (select 1 from public.order_channels where code = v_channel) then raise exception 'invalid_channel'; end if;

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
        address, note, ip, idempotency_key, unverified)
      values (
        v_number, v_channel, v_customer, v_method.code,
        (v_quote ->> 'subtotal')::int, (v_quote ->> 'delivery_charge')::int, (v_quote ->> 'discount')::int,
        (v_quote ->> 'total')::int,
        case when (v_quote -> 'coupon' ->> 'valid')::boolean then v_coupon_id end,
        case when (v_quote -> 'coupon' ->> 'valid')::boolean then v_quote -> 'coupon' ->> 'code' end,
        trim(p ->> 'customer_name'), v_phone, nullif(lower(trim(p ->> 'email')), ''),
        (p ->> 'district_id')::bigint, (p ->> 'area_id')::bigint, v_district, v_area,
        trim(p ->> 'address'), nullif(trim(p ->> 'note'), ''), v_ip, v_key,
        coalesce((p ->> 'unverified')::boolean, false))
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
grant execute on function public.place_order(jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- set_order_status: the only way to move an order (admins now, ERP and cron later).
-- p_courier: {"courier_name":..., "tracking_number":..., "tracking_url":...} for 'shipped'
-- p_return_lines: [{"item_id": 1, "outcome": "restock"|"damaged"}]; unlisted lines are damaged
-- ---------------------------------------------------------------------------
create or replace function public.set_order_status(
  p_order_id bigint, p_status text, p_note text default null,
  p_courier jsonb default null, p_return_lines jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  it public.order_items;
  v_outcome text;
  v_allowed text[];
begin
  perform private.require_admin();
  select * into o from public.orders where id = p_order_id for update;
  if o.id is null then raise exception 'order_not_found'; end if;

  v_allowed := case o.status
    when 'pending_confirmation' then array['confirmed','cancelled']
    when 'confirmed'            then array['packed','cancelled']
    when 'packed'               then array['shipped','cancelled']
    when 'shipped'              then array['delivered','cancelled','returned']
    when 'delivered'            then array['returned']
    else array[]::text[] end;
  if not p_status = any (v_allowed) then
    raise exception 'invalid_transition: % -> %', o.status, p_status;
  end if;

  perform set_config('app.maintained_write', 'on', true);

  if p_status = 'confirmed' then
    if not o.counted_in_sales then
      update public.products p set units_sold = p.units_sold + s.qty
      from (select product_id, sum(qty) qty from public.order_items
            where order_id = o.id and product_id is not null group by product_id) s
      where p.id = s.product_id;
      update public.orders set counted_in_sales = true where id = o.id;
    end if;
    update public.orders set confirmed_at = now() where id = o.id;

  elsif p_status = 'shipped' then
    if coalesce(trim(p_courier ->> 'courier_name'), '') = '' then raise exception 'courier_required'; end if;
    update public.orders set courier_name = trim(p_courier ->> 'courier_name'),
      tracking_number = nullif(trim(p_courier ->> 'tracking_number'), ''),
      tracking_url = nullif(trim(p_courier ->> 'tracking_url'), '')
    where id = o.id;

  elsif p_status = 'delivered' then
    update public.orders set delivered_at = now() where id = o.id;

  elsif p_status = 'cancelled' then
    if coalesce(trim(p_note), '') = '' then raise exception 'reason_required'; end if;
    for it in select * from public.order_items where order_id = o.id and variant_id is not null order by variant_id loop
      perform private.apply_stock(it.variant_id, 'cancel_restore', it.qty, it.qty, 'Order cancelled', null, o.id);
    end loop;
    update public.coupon_uses set released_at = now() where order_id = o.id and released_at is null;
    update public.orders set cancelled_at = now(), cancel_reason = p_note where id = o.id;

  elsif p_status = 'returned' then
    for it in select * from public.order_items where order_id = o.id order by variant_id loop
      v_outcome := coalesce(
        (select l ->> 'outcome' from jsonb_array_elements(coalesce(p_return_lines, '[]'::jsonb)) l
         where (l ->> 'item_id')::bigint = it.id), 'damaged');
      if v_outcome not in ('restock','damaged') then raise exception 'invalid_return_outcome'; end if;
      update public.order_items set return_outcome = v_outcome where id = it.id;
      if it.variant_id is not null then
        if v_outcome = 'restock' then
          perform private.apply_stock(it.variant_id, 'return_restock', it.qty, it.qty, p_note, null, o.id);
        else
          perform private.apply_stock(it.variant_id, 'return_damaged', 0, it.qty, p_note, null, o.id);
        end if;
      end if;
    end loop;
  end if;

  -- Units sold go back down only if this order had been counted (reached Confirmed)
  if p_status in ('cancelled','returned') and o.counted_in_sales then
    update public.products p set units_sold = greatest(p.units_sold - s.qty, 0)
    from (select product_id, sum(qty) qty from public.order_items
          where order_id = o.id and product_id is not null group by product_id) s
    where p.id = s.product_id;
    update public.orders set counted_in_sales = false where id = o.id;
  end if;

  update public.orders set status = p_status where id = o.id;
  perform set_config('app.maintained_write', 'off', true);

  insert into public.order_status_history (order_id, status, note, changed_by, changed_label)
  values (o.id, p_status, p_note, auth.uid(), private.actor_label());
  perform private.write_audit('status_change', 'orders', o.id::text,
    jsonb_build_object('status', o.status), jsonb_build_object('status', p_status), p_note);
end $$;
grant execute on function public.set_order_status(bigint, text, text, jsonb, jsonb) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------------
-- Customer sends a TrxID from the order page. Server only, after the number + phone check.
create or replace function public.submit_payment(
  p_order_number text, p_phone text, p_reference text, p_sender text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  v_pending bigint;
begin
  select * into o from public.orders
  where order_number = upper(trim(p_order_number)) and phone = private.normalize_phone(p_phone) for update;
  if o.id is null then raise exception 'order_not_found'; end if;
  if not exists (select 1 from public.payment_methods where code = o.payment_method and needs_payment_proof) then
    raise exception 'no_payment_needed';
  end if;
  if o.status in ('cancelled','returned') or o.payment_status not in ('unpaid','awaiting_verification') then
    raise exception 'payment_closed';
  end if;
  if char_length(coalesce(trim(p_reference), '')) not between 4 and 40 then raise exception 'invalid_reference'; end if;

  -- One open submission per order, editable until verified (TRACK-ORDER.md 5)
  select id into v_pending from public.order_payments where order_id = o.id and status = 'submitted';
  if v_pending is not null then
    update public.order_payments set reference = trim(p_reference), sender = nullif(trim(p_sender), ''),
      created_at = now() where id = v_pending;
  else
    insert into public.order_payments (order_id, method, amount, reference, sender)
    values (o.id, o.payment_method, o.due_amount, trim(p_reference), nullif(trim(p_sender), ''));
  end if;
  update public.orders set payment_status = 'awaiting_verification' where id = o.id;
end $$;
grant execute on function public.submit_payment(text, text, text, text) to service_role;

-- Admin verifies or rejects a submitted payment.
create or replace function public.review_payment(p_payment_id bigint, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  pay public.order_payments;
  o public.orders;
begin
  perform private.require_admin();
  select * into pay from public.order_payments where id = p_payment_id for update;
  if pay.id is null or pay.status <> 'submitted' then raise exception 'payment_not_pending'; end if;
  select * into o from public.orders where id = pay.order_id for update;

  if p_approve then
    update public.order_payments set status = 'verified', verified_by = auth.uid(), verified_at = now(),
      note = p_note where id = pay.id;
    update public.orders set paid_amount = paid_amount + pay.amount,
      payment_status = case when paid_amount + pay.amount >= total then 'paid' else 'unpaid' end
    where id = o.id;
  else
    if coalesce(trim(p_note), '') = '' then raise exception 'reason_required'; end if;
    update public.order_payments set status = 'rejected', verified_by = auth.uid(), verified_at = now(),
      note = p_note where id = pay.id;
    update public.orders set payment_status = 'unpaid' where id = o.id;
  end if;
  perform private.write_audit(case when p_approve then 'payment_verified' else 'payment_rejected' end,
    'order_payments', pay.id::text, null, jsonb_build_object('amount', pay.amount, 'reference', pay.reference), p_note);
end $$;
grant execute on function public.review_payment(bigint, boolean, text) to authenticated, service_role;

-- Admin records money received directly (cash on delivery, part payments from clients).
create or replace function public.record_payment(
  p_order_id bigint, p_method text, p_amount int, p_reference text default null, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  perform private.require_admin();
  select * into o from public.orders where id = p_order_id for update;
  if o.id is null then raise exception 'order_not_found'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > o.due_amount then raise exception 'invalid_amount'; end if;
  insert into public.order_payments (order_id, method, amount, reference, status, note, verified_by, verified_at)
  values (o.id, p_method, p_amount, p_reference, 'verified', p_note, auth.uid(), now());
  update public.orders set paid_amount = paid_amount + p_amount,
    payment_status = case when paid_amount + p_amount >= total then 'paid' else payment_status end
  where id = o.id;
  perform private.write_audit('payment_recorded', 'orders', o.id::text, null,
    jsonb_build_object('amount', p_amount, 'method', p_method), p_note);
end $$;
grant execute on function public.record_payment(bigint, text, int, text, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Scheduled job: cancel unpaid bKash and bank orders (ADMIN.md section 6). Server only.
-- ---------------------------------------------------------------------------
create or replace function public.expire_unpaid_orders()
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_hours int := private.setting_int('orders.unpaid_expiry_hours', 24);
  v_id bigint;
  v_count int := 0;
begin
  for v_id in
    select o.id from public.orders o
    join public.payment_methods m on m.code = o.payment_method and m.needs_payment_proof
    where o.status = 'pending_confirmation' and o.payment_status = 'unpaid'
      and o.placed_at < now() - make_interval(hours => v_hours)
    order by o.id
  loop
    perform public.set_order_status(v_id, 'cancelled', 'Cancelled automatically: payment not received');
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;
grant execute on function public.expire_unpaid_orders() to service_role;

-- ---------------------------------------------------------------------------
-- Customer view of one order (TRACK-ORDER.md). Server only, after rate limiting.
-- Returns null when the number and phone do not both match. The phone is masked.
-- ---------------------------------------------------------------------------
create or replace function public.get_customer_order(p_order_number text, p_phone text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order_number', o.order_number,
    'status', o.status,
    'payment_status', o.payment_status,
    'payment_method', o.payment_method,
    'payment_method_label', m.label,
    'needs_payment_proof', m.needs_payment_proof,
    'payment_instructions', m.instructions,
    'subtotal', o.subtotal, 'delivery_charge', o.delivery_charge, 'discount', o.discount,
    'total', o.total, 'paid_amount', o.paid_amount, 'due_amount', o.due_amount,
    'customer_name', o.customer_name,
    'phone_masked', private.mask_phone(o.phone),
    'address', o.address, 'district_name', o.district_name, 'area_name', o.area_name, 'note', o.note,
    'courier_name', o.courier_name, 'tracking_number', o.tracking_number, 'tracking_url', o.tracking_url,
    'placed_at', o.placed_at,
    'payment_deadline', case when m.needs_payment_proof and o.payment_status = 'unpaid' and o.status = 'pending_confirmation'
                             then o.placed_at + make_interval(hours => private.setting_int('orders.unpaid_expiry_hours', 24)) end,
    'last_payment', (select jsonb_build_object('status', pay.status, 'reference', pay.reference, 'note', pay.note)
                     from public.order_payments pay where pay.order_id = o.id order by pay.created_at desc limit 1),
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
                'sku', i.sku, 'name', i.product_name, 'size_label', i.size_label, 'unit_price', i.unit_price,
                'qty', i.qty, 'line_total', i.line_total, 'image_url', i.image_url) order by i.id), '[]'::jsonb)
              from public.order_items i where i.order_id = o.id),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('status', h.status, 'at', h.changed_at) order by h.changed_at), '[]'::jsonb)
                from public.order_status_history h where h.order_id = o.id))
  from public.orders o
  join public.payment_methods m on m.code = o.payment_method
  where o.order_number = upper(trim(p_order_number)) and o.phone = private.normalize_phone(p_phone)
$$;
grant execute on function public.get_customer_order(text, text) to service_role;

-- Risk box on the admin order screen (ADMIN.md 4.1)
create or replace function public.order_risk(p_order_id bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare o public.orders;
begin
  perform private.require_admin();
  select * into o from public.orders where id = p_order_id;
  return jsonb_build_object(
    'same_phone_24h', (select count(*) from public.orders where phone = o.phone and id <> o.id
                        and placed_at > o.placed_at - interval '24 hours' and placed_at < o.placed_at + interval '24 hours'),
    'same_ip_24h', (select count(*) from public.orders where o.ip is not null and ip = o.ip and id <> o.id
                     and placed_at > o.placed_at - interval '24 hours' and placed_at < o.placed_at + interval '24 hours'),
    'cancelled_or_returned_before', (select count(*) from public.orders where phone = o.phone and id <> o.id
                                      and status in ('cancelled','returned')),
    'orders_before', (select count(*) from public.orders where phone = o.phone and id <> o.id),
    'unverified', o.unverified,
    'phone_blocked', exists (select 1 from public.blocked_contacts where kind = 'phone' and value = o.phone),
    'ip_blocked', exists (select 1 from public.blocked_contacts where kind = 'ip' and value = host(o.ip)));
end $$;
grant execute on function public.order_risk(bigint) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- RLS: shoppers never read order tables directly (only through get_customer_order).
-- Admins read everything; their only direct write is the internal note.
-- ---------------------------------------------------------------------------
create policy customers_admin_read on public.customers for select to authenticated using (private.is_admin());
create policy customers_admin_note on public.customers for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
revoke insert, update, delete on public.customers from anon, authenticated;
grant update (note) on public.customers to authenticated;

create policy orders_admin_read on public.orders for select to authenticated using (private.is_admin());
create policy orders_admin_note on public.orders for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
revoke insert, update, delete on public.orders from anon, authenticated;
grant update (admin_note) on public.orders to authenticated;

create policy order_items_admin_read on public.order_items for select to authenticated using (private.is_admin());
create policy order_payments_admin_read on public.order_payments for select to authenticated using (private.is_admin());
create policy order_history_admin_read on public.order_status_history for select to authenticated using (private.is_admin());
revoke insert, update, delete on public.order_items, public.order_payments, public.order_status_history
  from anon, authenticated;
