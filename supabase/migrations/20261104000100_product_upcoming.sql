-- Upcoming products (decided Nov 4, SPEC section 7): shown in the shop with an "Upcoming" badge,
-- never orderable. The admin chooses whether the (expected) price is shown. Hiding the price is a
-- display choice only: the column stays readable through the public API like every price.
alter table public.products
  add column upcoming   boolean not null default false,
  add column show_price boolean not null default true;

-- admin_save_product: unchanged except that it also saves upcoming and show_price.
create or replace function public.admin_save_product(p jsonb)
returns bigint language plpgsql set search_path = '' as $$
declare
  v_id          bigint := (p ->> 'id')::bigint;
  v_product     public.products;
  v_top         public.categories;
  v_leaf        public.categories;
  v_style       int := (p ->> 'style_number')::int;
  v_code        text;
  v_consignment bigint := (p ->> 'consignment_id')::bigint;
  v_size        jsonb;
  v_variant     bigint;
  v_stock       int;
  v_img         jsonb;
  v_pos         int := 0;
  v_name        text := trim(p ->> 'name');
  v_prev        text;
  v_slug        text;
  v_suffixed    boolean := false;
begin
  perform private.require_admin();

  if jsonb_array_length(coalesce(p -> 'images', '[]')) not between 1 and 5 then
    raise exception 'images_required: a product has 1 to 5 images';
  end if;
  if not exists (select 1 from jsonb_array_elements(coalesce(p -> 'sizes', '[]')) s
                 where coalesce((s ->> 'active')::boolean, true)) then
    raise exception 'sizes_required: choose at least one size';
  end if;

  -- Images only from our own bucket, never another host; the three sizes of one image share a folder.
  for v_img in select * from jsonb_array_elements(p -> 'images') loop
    if not (private.own_image_url(v_img ->> 'url_400', '400') and private.own_image_url(v_img ->> 'url_800', '800')
            and private.own_image_url(v_img ->> 'url_1200', '1200'))
       or regexp_replace(v_img ->> 'url_400', '/[^/]+$', '') <> regexp_replace(v_img ->> 'url_800', '/[^/]+$', '')
       or regexp_replace(v_img ->> 'url_400', '/[^/]+$', '') <> regexp_replace(v_img ->> 'url_1200', '/[^/]+$', '') then
      raise exception 'image_url_invalid: images must be uploaded to the product-images bucket';
    end if;
  end loop;
  if nullif(p ->> 'size_chart_url', '') is not null and not private.own_image_url(p ->> 'size_chart_url', 'full') then
    raise exception 'image_url_invalid: the size chart must be uploaded to the product-images bucket';
  end if;

  if v_id is null then
    -- New product: work out the style number and the codes the triggers will build.
    select * into v_leaf from public.categories where id = (p ->> 'category_id')::bigint;
    if not found then raise exception 'category_not_found'; end if;
    if v_leaf.parent_id is null then v_top := v_leaf;
    else select * into v_top from public.categories where id = v_leaf.parent_id; end if;

    if v_style is null then
      v_style := public.next_style_number(v_leaf.id);
    elsif not exists (select 1 from public.products where category_id = v_leaf.id and style_number = v_style) then
      raise exception 'style_not_found: style % does not exist in this subcategory', v_style;
    end if;

    v_code := v_top.code || '-' || case when v_leaf.parent_id is null then 'GEN' else v_leaf.code end
              || '-' || v_style || '-' || (p ->> 'colour_code');
    if exists (select 1 from public.products where product_code = v_code) then
      raise exception 'product_exists: % already exists', v_code;
    end if;

    -- Slug (PRODUCT-PAGE.md section 2): the name; the lowercase product code is added only when
    -- that is taken (or the name has no letters or digits). It never changes after creation.
    v_slug := nullif(trim(both '-' from lower(regexp_replace(v_name, '[^A-Za-z0-9]+', '-', 'g'))), '');
    if v_slug is null or exists (select 1 from public.products where slug = v_slug) then
      v_slug := concat_ws('-', v_slug, lower(v_code));
      v_suffixed := true;
    end if;

    loop
      begin
        -- Price and old price go in with the insert, so creating a product writes no price history.
        insert into public.products (category_id, colour_code, size_set, style_number, name, slug, price, old_price)
        values (v_leaf.id, p ->> 'colour_code', p ->> 'size_set', v_style, v_name, v_slug,
                (p ->> 'price')::int, (p ->> 'old_price')::int)
        returning id into v_id;
        exit;
      exception when unique_violation then
        -- Another admin took the same name slug a moment ago: add the product code once.
        if v_suffixed then raise; end if;
        v_slug := concat_ws('-', v_slug, lower(v_code));
        v_suffixed := true;
      end;
    end loop;
  else
    perform 1 from public.products where id = v_id for update;
    if not found then raise exception 'product_not_found'; end if;
  end if;

  update public.products set
    name            = v_name,
    brand_id        = (p ->> 'brand_id')::bigint,
    price           = (p ->> 'price')::int,
    old_price       = (p ->> 'old_price')::int,
    upcoming        = coalesce((p ->> 'upcoming')::boolean, false),
    show_price      = coalesce((p ->> 'show_price')::boolean, true),
    description     = nullif(trim(p ->> 'description'), ''),
    specs           = coalesce(p -> 'specs', '[]'),
    size_chart_url  = nullif(p ->> 'size_chart_url', ''),
    seo_title       = nullif(trim(p ->> 'seo_title'), ''),
    seo_description = nullif(trim(p ->> 'seo_description'), '')
  where id = v_id
  returning * into v_product;

  -- Filter options must belong to this product's subcategory.
  if exists (select 1 from jsonb_array_elements_text(coalesce(p -> 'filter_option_ids', '[]')) o(id)
             where not exists (select 1 from public.filter_options fo join public.filter_groups g on g.id = fo.group_id
                               where fo.id = o.id::bigint and g.category_id = v_product.category_id)) then
    raise exception 'filter_option_invalid';
  end if;
  delete from public.product_filter_options where product_id = v_id;
  insert into public.product_filter_options (product_id, option_id)
  select v_id, o.id::bigint from jsonb_array_elements_text(coalesce(p -> 'filter_option_ids', '[]')) o(id)
  on conflict do nothing;

  -- Images in the order given: 1 is the main image, 2 the hover image.
  delete from public.product_images where product_id = v_id;
  for v_img in select * from jsonb_array_elements(p -> 'images') loop
    v_pos := v_pos + 1;
    insert into public.product_images (product_id, position, url_400, url_800, url_1200, blur_data_url, alt)
    values (v_id, v_pos, v_img ->> 'url_400', v_img ->> 'url_800', v_img ->> 'url_1200',
            v_img ->> 'blur_data_url', v_product.name);
  end loop;

  -- Opening stock arrives in a consignment (SPEC section 11).
  if v_consignment is null and nullif(trim(p #>> '{new_consignment,number}'), '') is not null
     and exists (select 1 from jsonb_array_elements(p -> 'sizes') s where coalesce((s ->> 'opening_stock')::int, 0) > 0) then
    insert into public.consignments (number, origin_id, created_by)
    values (trim(p #>> '{new_consignment,number}'), (p #>> '{new_consignment,origin_id}')::bigint, auth.uid())
    returning id into v_consignment;
  end if;

  -- Sizes: existing ones can be switched on or off; new ones become variants (the trigger builds the SKU).
  for v_size in select * from jsonb_array_elements(p -> 'sizes') loop
    select id into v_variant from public.variants where product_id = v_id and size_label = v_size ->> 'label';
    if v_variant is null then
      continue when not coalesce((v_size ->> 'active')::boolean, true);
      insert into public.variants (product_id, size_label, sort_order)
      values (v_id, v_size ->> 'label',
              coalesce((select sort_order from public.size_labels
                        where size_set = v_product.size_set and label = v_size ->> 'label'), 0))
      returning id into v_variant;
      v_stock := coalesce((v_size ->> 'opening_stock')::int, 0);
      if v_stock < 0 then raise exception 'invalid_stock'; end if;
      if v_stock > 0 then
        perform public.adjust_stock(v_variant, 'stock_in', v_stock, 'Opening stock', v_consignment);
      end if;
    else
      update public.variants set active = coalesce((v_size ->> 'active')::boolean, true)
      where id = v_variant and active is distinct from coalesce((v_size ->> 'active')::boolean, true);
    end if;
  end loop;

  -- in_stock follows the active variants (switching a size off can empty the product).
  v_prev := coalesce(current_setting('app.maintained_write', true), '');
  perform set_config('app.maintained_write', 'on', true);
  update public.products p2 set in_stock = exists (
    select 1 from public.variants v where v.product_id = p2.id and v.active and v.stock_qty > 0)
  where p2.id = v_id;
  perform set_config('app.maintained_write', v_prev, true);

  return v_id;
end $$;
grant execute on function public.admin_save_product(jsonb) to authenticated, service_role;

-- quote_order: unchanged except that an upcoming product is 'unavailable', so place_order
-- refuses it (cart_problems) even when it has stock or sits in an old cart.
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
           p.id as product_id, p.name, p.slug, p.active and p.deleted_at is null and not p.upcoming as p_live,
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

-- get_variant_stock: an upcoming product reports no stock, so no popup or page can offer it.
create or replace function public.get_variant_stock(p_product_id bigint)
returns table (variant_id bigint, size_label text, stock_qty int, price int)
language sql stable security definer set search_path = '' as $$
  select v.id, v.size_label, case when p.upcoming then 0 else v.stock_qty end, coalesce(v.price_override, p.price)
  from public.variants v
  join public.products p on p.id = v.product_id
  where v.product_id = p_product_id and v.active and p.active and p.deleted_at is null
  order by v.sort_order, v.id
$$;
