-- Checkout data: districts and areas, delivery zones, payment methods, order channels,
-- coupons, blocklist, and quote_order: the ONE price calculation used for the on-screen
-- preview and for placing the order (they can never disagree).
-- Docs: docs/layouts/CHECKOUT.md sections 4 to 9.

-- ---------------------------------------------------------------------------
-- Phone numbers: one normal form everywhere (01XXXXXXXXX)
-- ---------------------------------------------------------------------------
create or replace function private.normalize_phone(p text)
returns text language plpgsql immutable as $$
declare d text;
begin
  d := regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g');
  if d like '8801%' then d := substr(d, 3); end if;
  if d ~ '^01[3-9][0-9]{8}$' then return d; end if;
  return null;
end $$;
grant execute on function private.normalize_phone(text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Districts, areas, delivery zones
-- ---------------------------------------------------------------------------
create table public.districts (
  id         bigint generated always as identity primary key,
  name       text not null unique,
  sort_order int not null default 0
);
alter table public.districts enable row level security;

create table public.areas (
  id          bigint generated always as identity primary key,
  district_id bigint not null references public.districts (id) on delete cascade,
  name        text not null,
  unique (district_id, name)
);
create index areas_district_idx on public.areas (district_id, name);
alter table public.areas enable row level security;

create table public.delivery_zones (
  id         bigint generated always as identity primary key,
  name       text not null unique,
  charge     int not null check (charge >= 0),
  free_over  int check (free_over is null or free_over > 0),
  is_default boolean not null default false,   -- used when no mapping matches
  active     boolean not null default true
);
create unique index delivery_zones_one_default on public.delivery_zones (is_default) where is_default;
alter table public.delivery_zones enable row level security;

-- District-level rows (area_id null) and area-level rows; area-level wins (CHECKOUT.md 5).
create table public.zone_mappings (
  id          bigint generated always as identity primary key,
  district_id bigint not null references public.districts (id) on delete cascade,
  area_id     bigint references public.areas (id) on delete cascade,
  zone_id     bigint not null references public.delivery_zones (id),
  unique nulls not distinct (district_id, area_id)
);
alter table public.zone_mappings enable row level security;

create or replace function private.zone_for(p_district_id bigint, p_area_id bigint)
returns public.delivery_zones language sql stable security definer set search_path = '' as $$
  select z.* from public.delivery_zones z
  where z.active and z.id = coalesce(
    (select zone_id from public.zone_mappings where district_id = p_district_id and area_id = p_area_id),
    (select zone_id from public.zone_mappings where district_id = p_district_id and area_id is null),
    (select id from public.delivery_zones where is_default and active))
$$;

-- ---------------------------------------------------------------------------
-- Payment methods and order channels (lookup lists are rows, SPEC section 11)
-- ---------------------------------------------------------------------------
create table public.payment_methods (
  code          text primary key check (code ~ '^[a-z_]{2,20}$'),
  label         text not null,
  enabled       boolean not null default false,   -- shown at checkout
  needs_payment_proof boolean not null default false,  -- bKash, bank: TrxID form on the order page
  instructions  text,                              -- shown on the order page
  sort_order    int not null default 0
);
alter table public.payment_methods enable row level security;

create table public.order_channels (
  code       text primary key check (code ~ '^[a-z_]{2,20}$'),
  label      text not null,
  sort_order int not null default 0
);
alter table public.order_channels enable row level security;

-- ---------------------------------------------------------------------------
-- Coupons (CHECKOUT.md section 7)
-- ---------------------------------------------------------------------------
create table public.coupons (
  id              bigint generated always as identity primary key,
  code            text not null,
  type            text not null check (type in ('percent','fixed')),
  value           int not null check (value > 0),
  max_discount    int check (max_discount is null or max_discount > 0),
  min_order       int check (min_order is null or min_order > 0),
  starts_at       timestamptz,
  ends_at         timestamptz,
  usage_limit     int check (usage_limit is null or usage_limit > 0),
  per_phone_limit int check (per_phone_limit is null or per_phone_limit > 0),
  active          boolean not null default true,
  created_at      timestamptz not null default now(),
  constraint coupons_percent_range check (type <> 'percent' or value <= 100)
);
create unique index coupons_code_uq on public.coupons (upper(code));
alter table public.coupons enable row level security;

create table public.coupon_uses (
  id          bigint generated always as identity primary key,
  coupon_id   bigint not null references public.coupons (id),
  order_id    bigint not null,             -- FK added in the orders migration
  phone       text not null,
  used_at     timestamptz not null default now(),
  released_at timestamptz                  -- set when the order is cancelled (use given back)
);
create index coupon_uses_coupon_idx on public.coupon_uses (coupon_id) where released_at is null;
create index coupon_uses_phone_idx on public.coupon_uses (coupon_id, phone) where released_at is null;
alter table public.coupon_uses enable row level security;

-- ---------------------------------------------------------------------------
-- Blocklist (CHECKOUT.md section 9)
-- ---------------------------------------------------------------------------
create table public.blocked_contacts (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('phone','ip')),
  value      text not null,
  reason     text not null,
  created_by uuid,
  created_at timestamptz not null default now(),
  unique (kind, value)
);
alter table public.blocked_contacts enable row level security;

-- ---------------------------------------------------------------------------
-- quote_order: prices, delivery and coupon from the database. Never trusts the browser.
-- p_items: [{"variant_id": 12, "qty": 2}, ...]
-- Returns {lines:[...], subtotal, delivery_charge, discount, total, coupon:{...}|null, problems:[...]}
-- ---------------------------------------------------------------------------
create or replace function public.quote_order(
  p_items jsonb, p_district_id bigint default null, p_area_id bigint default null,
  p_coupon_code text default null, p_phone text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_max_qty   int := private.setting_int('checkout.max_qty_per_line', 10);
  v_lines     jsonb := '[]'::jsonb;
  v_problems  jsonb := '[]'::jsonb;
  v_subtotal  int := 0;
  v_delivery  int;
  v_discount  int := 0;
  v_zone      public.delivery_zones;
  v_coupon    public.coupons;
  v_coupon_out jsonb;
  v_phone     text := private.normalize_phone(p_phone);
  r record;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart';
  end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'too_many_lines'; end if;

  for r in
    select i.variant_id, i.qty, v.sku, v.size_label, v.stock_qty, v.active as v_active,
           p.id as product_id, p.name, p.slug, p.active and p.deleted_at is null as p_live,
           coalesce(v.price_override, p.price) as unit_price,
           (select url_400 from public.product_images im where im.product_id = p.id order by position limit 1) as image
    from (select x.variant_id, sum(x.qty)::int as qty            -- same variant twice = one line
          from jsonb_to_recordset(p_items) as x(variant_id bigint, qty int)
          group by x.variant_id) i
    left join public.variants v on v.id = i.variant_id
    left join public.products p on p.id = v.product_id
  loop
    if r.sku is null or not r.v_active or not r.p_live then
      v_problems := v_problems || jsonb_build_object('variant_id', r.variant_id, 'problem', 'unavailable');
      continue;
    end if;
    if r.qty is null or r.qty < 1 or r.qty > v_max_qty then
      v_problems := v_problems || jsonb_build_object('variant_id', r.variant_id, 'problem', 'invalid_qty', 'max', v_max_qty);
      continue;
    end if;
    if r.stock_qty < r.qty then
      v_problems := v_problems || jsonb_build_object('variant_id', r.variant_id,
        'problem', case when r.stock_qty = 0 then 'out_of_stock' else 'not_enough_stock' end, 'available', r.stock_qty);
    end if;
    v_subtotal := v_subtotal + r.unit_price * r.qty;
    v_lines := v_lines || jsonb_build_object(
      'variant_id', r.variant_id, 'product_id', r.product_id, 'sku', r.sku, 'name', r.name, 'slug', r.slug,
      'size_label', r.size_label, 'unit_price', r.unit_price, 'qty', r.qty,
      'line_total', r.unit_price * r.qty, 'image_url', r.image, 'stock', r.stock_qty);
  end loop;

  -- Delivery: only once district and area are chosen (CHECKOUT.md 4)
  if p_district_id is not null and p_area_id is not null then
    if not exists (select 1 from public.areas where id = p_area_id and district_id = p_district_id) then
      raise exception 'invalid_area';
    end if;
    v_zone := private.zone_for(p_district_id, p_area_id);
    if v_zone.id is null then raise exception 'no_delivery_zone'; end if;
    v_delivery := case when v_zone.free_over is not null and v_subtotal >= v_zone.free_over then 0 else v_zone.charge end;
  end if;

  -- Coupon: subtotal only, one per order (CHECKOUT.md 7)
  if coalesce(trim(p_coupon_code), '') <> '' then
    select * into v_coupon from public.coupons where upper(code) = upper(trim(p_coupon_code));
    if v_coupon.id is null or not v_coupon.active
       or (v_coupon.starts_at is not null and v_coupon.starts_at > now())
       or (v_coupon.ends_at is not null and v_coupon.ends_at <= now())
       or (v_coupon.usage_limit is not null and
           (select count(*) from public.coupon_uses where coupon_id = v_coupon.id and released_at is null) >= v_coupon.usage_limit)
       or (v_coupon.per_phone_limit is not null and v_phone is not null and
           (select count(*) from public.coupon_uses where coupon_id = v_coupon.id and phone = v_phone and released_at is null) >= v_coupon.per_phone_limit)
    then
      v_coupon_out := jsonb_build_object('code', p_coupon_code, 'valid', false, 'message', 'Invalid or expired coupon');
    elsif v_coupon.min_order is not null and v_subtotal < v_coupon.min_order then
      v_coupon_out := jsonb_build_object('code', v_coupon.code, 'valid', false, 'min_order', v_coupon.min_order,
        'message', 'Minimum order ৳' || v_coupon.min_order || ' required');
    else
      v_discount := case when v_coupon.type = 'percent'
                         then least(floor(v_subtotal * v_coupon.value / 100.0)::int, coalesce(v_coupon.max_discount, v_subtotal))
                         else least(v_coupon.value, v_subtotal) end;
      v_coupon_out := jsonb_build_object('id', v_coupon.id, 'code', v_coupon.code, 'valid', true, 'discount', v_discount,
        'message', 'Coupon applied');
    end if;
  end if;

  return jsonb_build_object(
    'lines', v_lines,
    'subtotal', v_subtotal,
    'delivery_charge', v_delivery,             -- null until district and area are chosen
    'discount', v_discount,
    'total', v_subtotal - v_discount + coalesce(v_delivery, 0),
    'coupon', v_coupon_out,
    'problems', v_problems);
end $$;
grant execute on function public.quote_order(jsonb, bigint, bigint, text, text) to service_role;

-- Audit
create trigger delivery_zones_audit after insert or update or delete on public.delivery_zones
  for each row execute function private.audit_row();
create trigger zone_mappings_audit after insert or update or delete on public.zone_mappings
  for each row execute function private.audit_row();
create trigger payment_methods_audit after insert or update or delete on public.payment_methods
  for each row execute function private.audit_row();
create trigger coupons_audit after insert or update or delete on public.coupons
  for each row execute function private.audit_row();
create trigger blocked_contacts_audit after insert or update or delete on public.blocked_contacts
  for each row execute function private.audit_row();

-- RLS
create policy districts_read on public.districts for select to anon, authenticated using (true);
create policy districts_admin on public.districts for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy areas_read on public.areas for select to anon, authenticated using (true);
create policy areas_admin on public.areas for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy zones_admin on public.delivery_zones for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy zone_mappings_admin on public.zone_mappings for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy payment_methods_public_read on public.payment_methods for select to anon, authenticated using (enabled);
create policy payment_methods_admin_read on public.payment_methods for select to authenticated using (private.is_admin());
create policy payment_methods_system_write on public.payment_methods for all to authenticated
  using (private.is_system_admin()) with check (private.is_system_admin());

create policy order_channels_admin_read on public.order_channels for select to authenticated using (private.is_admin());

create policy coupons_admin on public.coupons for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy coupon_uses_admin_read on public.coupon_uses for select to authenticated using (private.is_admin());

create policy blocked_admin on public.blocked_contacts for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
