-- Product images bucket and the temporary admin product form (docs/ADMIN.md 4.2, docs/SKU.md 8,
-- docs/SPEC.md 12, docs/DESIGN-TOKENS.md 5).
--
-- Images: one public bucket. Anyone reads through the public URL (no listing policy needed);
-- only an admin with a 2FA session uploads, replaces or deletes. The browser resizes to WebP
-- before upload; the bucket refuses anything else and anything over the size limit.
-- Saving a product is one function, so a product, its variants, images, filters and opening
-- stock are written in one transaction (a failed save never leaves half a product behind).

-- ---------------------------------------------------------------------------
-- Storage bucket
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true,
        256 * 1024,                 -- hard cap; the upload screen aims for about 180 KB at 1200 px
        array['image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Paths the upload screen creates: products/<random>/<400|800|1200>.webp, size-charts/<random>/full.webp
create or replace function private.product_image_path_ok(p_name text)
returns boolean language sql immutable as $$
  select p_name ~ '^(products/[a-z0-9-]{8,64}/(400|800|1200)|size-charts/[a-z0-9-]{8,64}/full)\.webp$'
$$;
grant execute on function private.product_image_path_ok(text) to authenticated, service_role;

create policy product_images_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and private.is_admin());
create policy product_images_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and private.is_admin() and private.product_image_path_ok(name));
create policy product_images_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and private.is_admin())
  with check (bucket_id = 'product-images' and private.is_admin() and private.product_image_path_ok(name));
create policy product_images_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and private.is_admin());

-- Where this environment serves the bucket from (local and production differ), so image URLs can
-- be checked against it. Set once per environment at setup (supabase/README.md); until then no
-- product can be saved.
insert into public.settings (key, value, description, is_public, system_only) values
  ('storage.product_images_url', 'null',
   'Public URL prefix of the product-images bucket, ending in /product-images/ (set once per environment)', false, true)
on conflict (key) do nothing;

-- True when p_url is a file in our own bucket: this environment's prefix, a path the upload
-- screen makes, the expected file (400, 800, 1200 or full), and the file exists.
create or replace function private.own_image_url(p_url text, p_file text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  v_prefix text := private.setting('storage.product_images_url') #>> '{}';
  v_path   text;
begin
  if v_prefix is null then raise exception 'storage_url_not_set: set storage.product_images_url'; end if;
  if p_url is null or left(p_url, length(v_prefix)) <> v_prefix then return false; end if;
  v_path := substr(p_url, length(v_prefix) + 1);
  return private.product_image_path_ok(v_path)
     and v_path like '%/' || p_file || '.webp'
     and exists (select 1 from storage.objects where bucket_id = 'product-images' and name = v_path);
end $$;
grant execute on function private.own_image_url(text, text) to authenticated, service_role;

-- The form previews the next style number; next_style_number still hands it out on save.
create policy style_counters_admin_read on public.style_counters for select to authenticated
  using (private.is_admin());

-- ---------------------------------------------------------------------------
-- admin_save_product: create (no "id") or edit (with "id") one product.
-- Runs as the caller, so RLS applies; stock goes through adjust_stock, style numbers through
-- next_style_number. Payload keys (the server action builds it after Zod validation):
--   id, category_id, colour_code, size_set, style_number (null = new style), brand_id, name,
--   price, old_price, description, specs [{label,value}], size_chart_url, seo_title,
--   seo_description, filter_option_ids [..], images [{url_400,url_800,url_1200,blur_data_url}],
--   sizes [{label, active, opening_stock}], consignment_id, new_consignment {number, origin_id}
-- Returns the product id.
-- ---------------------------------------------------------------------------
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
