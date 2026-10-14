-- Stock: one stock for every channel (website now, ERP later). The movement log is the truth;
-- variants.stock_qty is a fast cached total that only private.apply_stock changes.
-- Docs: docs/SPEC.md section 11, docs/ADMIN.md section 4.3, docs/SKU.md section 4.

create table public.origins (
  id         bigint generated always as identity primary key,
  name       text not null unique,          -- e.g. 'India - Kolkata', 'China', 'Local'
  sort_order int not null default 0
);
alter table public.origins enable row level security;

create table public.consignments (
  id          bigint generated always as identity primary key,
  number      text not null unique,          -- the shipment reference staff use
  received_on date not null default current_date,
  origin_id   bigint references public.origins (id),
  note        text,
  created_by  uuid,
  created_at  timestamptz not null default now()
);
alter table public.consignments enable row level security;

create table public.stock_movements (
  id             bigint generated always as identity primary key,
  variant_id     bigint not null references public.variants (id),
  type           text not null check (type in (
                   'stock_in',        -- goods received (with a consignment)
                   'sale',            -- an order took it (negative)
                   'adjustment',      -- recount, WhatsApp or phone sale, correction (+ or -)
                   'damaged',         -- written off from the shelf (negative)
                   'cancel_restore',  -- order cancelled, goods never left (positive)
                   'return_restock',  -- returned and sellable again (positive)
                   'return_damaged'   -- returned but not sellable (no change to stock)
                 )),
  qty_change     int not null,              -- effect on sellable stock
  units          int not null check (units > 0),  -- units involved (for return_damaged qty_change is 0)
  reason         text,
  consignment_id bigint references public.consignments (id),
  order_id       bigint,                    -- FK added in the orders migration
  created_by     uuid,
  created_at     timestamptz not null default now(),
  constraint stock_movements_sign check (
    (type in ('stock_in','cancel_restore','return_restock') and qty_change > 0) or
    (type in ('sale','damaged') and qty_change < 0) or
    (type = 'adjustment' and qty_change <> 0) or
    (type = 'return_damaged' and qty_change = 0)),
  constraint stock_movements_units check (units >= abs(qty_change))
);
create index stock_movements_variant_idx on public.stock_movements (variant_id, created_at desc);
create index stock_movements_order_idx on public.stock_movements (order_id) where order_id is not null;
create index stock_movements_consignment_idx on public.stock_movements (consignment_id) where consignment_id is not null;
alter table public.stock_movements enable row level security;

-- ---------------------------------------------------------------------------
-- The only code path that changes stock. Called by adjust_stock (admins) and by the
-- order functions. Locks the variant row, so two buyers can never take the last unit.
-- ---------------------------------------------------------------------------
create or replace function private.apply_stock(
  p_variant_id bigint, p_type text, p_qty_change int, p_units int,
  p_reason text default null, p_consignment_id bigint default null, p_order_id bigint default null)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_qty int;
  v_product bigint;
  v_prev text := coalesce(current_setting('app.maintained_write', true), '');
begin
  select stock_qty, product_id into v_qty, v_product
  from public.variants where id = p_variant_id for update;
  if not found then raise exception 'variant_not_found: %', p_variant_id; end if;
  if v_qty + p_qty_change < 0 then
    raise exception 'out_of_stock: variant % has % left', p_variant_id, v_qty using errcode = 'P0001';
  end if;

  insert into public.stock_movements (variant_id, type, qty_change, units, reason, consignment_id, order_id, created_by)
  values (p_variant_id, p_type, p_qty_change, p_units, p_reason, p_consignment_id, p_order_id, auth.uid());

  if p_qty_change <> 0 then
    perform set_config('app.maintained_write', 'on', true);
    update public.variants set stock_qty = stock_qty + p_qty_change where id = p_variant_id;
    update public.products p
       set in_stock = exists (select 1 from public.variants v
                              where v.product_id = p.id and v.active and v.stock_qty > 0)
     where p.id = v_product;
    perform set_config('app.maintained_write', v_prev, true);  -- restore the caller's state
  end if;
  return v_qty + p_qty_change;
end $$;

-- Admin stock screen (docs/ADMIN.md 4.3). Returns the new stock.
create or replace function public.adjust_stock(
  p_variant_id bigint, p_type text, p_qty_change int, p_reason text, p_consignment_id bigint default null)
returns int language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_type not in ('stock_in','adjustment','damaged') then
    raise exception 'invalid_type: admins may record stock_in, adjustment or damaged';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'reason_required';
  end if;
  if p_type = 'stock_in' and p_consignment_id is null then
    raise exception 'consignment_required: stock in must name its consignment';
  end if;
  return private.apply_stock(p_variant_id, p_type, p_qty_change, abs(p_qty_change), p_reason, p_consignment_id, null);
end $$;
grant execute on function public.adjust_stock(bigint, text, int, text, bigint) to authenticated, service_role;

-- Live stock for the size popup and product page (never cached by the app).
create or replace function public.get_variant_stock(p_product_id bigint)
returns table (variant_id bigint, size_label text, stock_qty int, price int)
language sql stable security definer set search_path = '' as $$
  select v.id, v.size_label, v.stock_qty, coalesce(v.price_override, p.price)
  from public.variants v
  join public.products p on p.id = v.product_id
  where v.product_id = p_product_id and v.active and p.active and p.deleted_at is null
  order by v.sort_order, v.id
$$;
grant execute on function public.get_variant_stock(bigint) to anon, authenticated, service_role;

-- RLS
create policy origins_read on public.origins for select to authenticated using (private.is_admin());
create policy origins_write on public.origins for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy consignments_admin on public.consignments for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy stock_movements_read on public.stock_movements for select to authenticated using (private.is_admin());
-- No write policy on stock_movements: only private.apply_stock inserts.

create trigger consignments_audit after insert or update or delete on public.consignments
  for each row execute function private.audit_row();
