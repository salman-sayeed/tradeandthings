-- Optional checkout address (docs/layouts/CHECKOUT.md section 4). Decided by the owner, Oct 24:
-- staff call the customer when the address is missing. District and area stay required (they
-- set the delivery charge). The address may be empty (stored as null) and is capped at 1000
-- characters as abuse protection; before it had to be 10 to 250 characters.

alter table public.orders alter column address drop not null;

-- place_order: unchanged except the address check and storing an empty address as null.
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
  -- Address is optional (staff call when it is missing); the cap only stops abuse.
  if char_length(coalesce(trim(p ->> 'address'), '')) > 1000 then raise exception 'invalid_address'; end if;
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
        nullif(trim(p ->> 'address'), ''), nullif(trim(p ->> 'note'), ''), v_ip, v_key,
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
-- Grants: create or replace keeps the existing ones; repeated so the function's access does not
-- depend on which role ran the migration. Only the website server calls it.
revoke execute on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to service_role;
