-- DEVELOPMENT DATA ONLY. Runs on `supabase db reset` (local). Never runs in production.
-- Reference data (categories, size sets, zones, payment methods...) is in the migrations.
-- Images point to placehold.co so pages render; real images come from the admin upload.

-- A few districts and areas (the full 64-district dataset is a separate migration, CHECKOUT.md 4)
insert into public.districts (name, sort_order) values ('Dhaka', 1), ('Chattogram', 2), ('Gazipur', 3), ('Sylhet', 4);
insert into public.areas (district_id, name)
select d.id, a from public.districts d, unnest(array['Dhanmondi','Mohammadpur','Gulshan','Mirpur','Uttara','Savar','Keraniganj']) a
where d.name = 'Dhaka';
insert into public.areas (district_id, name)
select d.id, a from public.districts d, unnest(array['Kotwali','Panchlaish','Hathazari']) a where d.name = 'Chattogram';
insert into public.areas (district_id, name)
select d.id, a from public.districts d, unnest(array['Gazipur Sadar','Tongi']) a where d.name = 'Gazipur';
insert into public.areas (district_id, name)
select d.id, a from public.districts d, unnest(array['Sylhet Sadar']) a where d.name = 'Sylhet';

-- Dev mapping: these Dhaka areas count as "city"; Savar and Keraniganj fall to the default zone
insert into public.zone_mappings (district_id, area_id, zone_id)
select a.district_id, a.id, (select id from public.delivery_zones where name = 'Inside Dhaka city')
from public.areas a join public.districts d on d.id = a.district_id
where d.name = 'Dhaka' and a.name in ('Dhanmondi','Mohammadpur','Gulshan','Mirpur','Uttara');

-- Six logos so the home brand row animates (it stays static below 5)
insert into public.brands (name, sort_order, logo_url)
select n, i, 'https://placehold.co/300x120/webp?text=' || replace(n, ' ', '+')
from unnest(array['Aarong Test','Yellow Test','Bata Test','Apex Test','Lotto Test','Sailor Test']) with ordinality as t(n, i);

insert into public.consignments (number, received_on, origin_id, note)
values ('DEV-001', current_date - 10, (select id from public.origins where name = 'India - Kolkata'), 'Development stock');

-- Test products: one per pattern (letter sizes, waist, shoes, one-size, out of stock)
do $$
declare
  r record;
  v_cat bigint;
  v_prod bigint;
  v_var bigint;
  v_label text;
  v_n int := 0;
begin
  perform set_config('app.maintained_write', 'on', true);
  for r in select * from (values
    ('MN','PLO','Polo T-Shirt - Navy','NVY','LETTER', 1250, 1800, array['S','M','L','XL'], 6),
    ('MN','PLO','Polo T-Shirt - Red','RED','LETTER', 1250, null, array['M','L','XL'], 0),
    ('MN','FPN','Formal Pant - Black','BLK','WAIST', 1650, null, array['30','32','34','36'], 4),
    ('MN','PNJ','Cotton Punjabi - White','WHT','LETTER', 2400, 2900, array['M','L','XL','XXL'], 3),
    ('WM','SAR','Katan Saree - Maroon','MRN','FREE', 5200, null, array['OS'], 5),
    ('WM','KRT','Printed Kurti - Pink','PNK','LETTER', 1450, 1700, array['S','M','L'], 8),
    ('FT','MFS','Leather Oxford - Brown','BRN','SHOE', 3900, null, array['40','41','42','43'], 2),
    ('JW','GEN','Gold Plated Necklace','GLD','FREE', 950, null, array['OS'], 12),
    ('BG','GEN','Leather Tote Bag - Black','BLK','FREE', 2800, 3200, array['OS'], 1),
    ('GD','GEN','Smart Watch - Black','BLK','FREE', 4500, null, array['OS'], 0)
  ) as t(top, sub, name, colour, size_set, price, old_price, sizes, stock)
  loop
    v_n := v_n + 1;
    select c.id into v_cat from public.categories c left join public.categories t on t.id = c.parent_id
    where (r.sub = 'GEN' and c.parent_id is null and c.code = r.top)
       or (r.sub <> 'GEN' and t.code = r.top and c.code = r.sub);

    insert into public.products (category_id, colour_code, size_set, style_number, name, slug, description,
                                 specs, price, old_price, brand_id)
    values (v_cat, r.colour, r.size_set, 100 + v_n, r.name,
            lower(regexp_replace(r.name, '[^A-Za-z0-9]+', '-', 'g')),
            E'Development product.\n- Bullet one\n- Bullet two',
            '[{"label":"Fabric","value":"Cotton"},{"label":"Care","value":"Machine wash"}]'::jsonb,
            r.price, r.old_price, (select id from public.brands order by id limit 1))
    returning id into v_prod;

    insert into public.product_images (product_id, position, url_400, url_800, url_1200, alt)
    select v_prod, pos,
           'https://placehold.co/400x500/webp?text=' || v_n || '-' || pos,
           'https://placehold.co/800x1000/webp?text=' || v_n || '-' || pos,
           'https://placehold.co/1200x1500/webp?text=' || v_n || '-' || pos,
           r.name
    from generate_series(1, 2) pos;

    foreach v_label in array r.sizes loop
      insert into public.variants (product_id, size_label, sort_order)
      values (v_prod, v_label, (select sort_order from public.size_labels where size_set = r.size_set and label = v_label))
      returning id into v_var;
      if r.stock > 0 then
        perform private.apply_stock(v_var, 'stock_in', r.stock, r.stock, 'Dev seed',
                                    (select id from public.consignments where number = 'DEV-001'), null);
        perform set_config('app.maintained_write', 'on', true);
      end if;
    end loop;
  end loop;
end $$;

-- Twelve casual shirts so Men has more than one page (Load more, filters, sorting); every
-- third one is sold out. Style numbers 101 to 112 of Casual Shirt (CSH).
do $$
declare
  v_cat bigint := (select c.id from public.categories c join public.categories t on t.id = c.parent_id
                   where t.code = 'MN' and c.code = 'CSH');
  v_prod bigint;
  v_var bigint;
  v_label text;
  v_colours text[] := array['BLK','WHT','BLU','SKY','GRN','OLV','GRY','BGE','MRN','YLW','PRP','CRM'];
  v_names text[] := array['Black','White','Blue','Sky Blue','Green','Olive','Grey','Beige','Maroon','Yellow','Purple','Cream'];
begin
  perform set_config('app.maintained_write', 'on', true);
  for i in 1..12 loop
    insert into public.products (category_id, colour_code, size_set, style_number, name, slug, description, price, old_price, created_at)
    values (v_cat, v_colours[i], 'LETTER', 100 + i, 'Casual Shirt - ' || v_names[i],
            'casual-shirt-' || lower(replace(v_names[i], ' ', '-')), E'Development product.\n\nSecond paragraph.',
            900 + i * 100, case when i % 4 = 0 then 1000 + i * 150 end, now() - make_interval(days => i))
    returning id into v_prod;
    insert into public.product_images (product_id, position, url_400, url_800, url_1200, alt)
    select v_prod, pos,
           'https://placehold.co/400x500/webp?text=CSH-' || i || '-' || pos,
           'https://placehold.co/800x1000/webp?text=CSH-' || i || '-' || pos,
           'https://placehold.co/1200x1500/webp?text=CSH-' || i || '-' || pos,
           'Casual Shirt - ' || v_names[i]
    from generate_series(1, 2) pos;
    foreach v_label in array array['S','M','L','XL'] loop
      insert into public.variants (product_id, size_label, sort_order)
      values (v_prod, v_label, (select sort_order from public.size_labels where size_set = 'LETTER' and label = v_label))
      returning id into v_var;
      if i % 3 <> 0 and not (v_label = 'XL' and i % 2 = 0) then
        perform private.apply_stock(v_var, 'stock_in', i % 5 + 1, i % 5 + 1, 'Dev seed',
                                    (select id from public.consignments where number = 'DEV-001'), null);
        perform set_config('app.maintained_write', 'on', true);
      end if;
    end loop;
  end loop;
end $$;

update public.style_counters set last_number = 110;
insert into public.style_counters (category_id, last_number)
select distinct category_id, 120 from public.products on conflict (category_id) do nothing;

insert into public.filter_groups (category_id, name, slug)
select c.id, 'Style', 'style' from public.categories c where c.code = 'PLO';
insert into public.filter_options (group_id, label, slug, sort_order)
select g.id, o.label, o.slug, o.n from public.filter_groups g,
  (values ('Classic Polo','classic-polo',1), ('Striped Polo','striped-polo',2)) o(label, slug, n)
where g.slug = 'style';

-- Tag the two polos so the Polo Tshirt page shows its Style filter
insert into public.product_filter_options (product_id, option_id)
select p.id, o.id from public.products p, public.filter_options o
where (p.slug = 'polo-t-shirt-navy' and o.slug = 'classic-polo') or (p.slug = 'polo-t-shirt-red' and o.slug = 'striped-polo');

insert into public.hero_slides (desktop_image_url, mobile_image_url, alt, link_url, sort_order) values
  ('https://placehold.co/1920x800/webp?text=Hero+1', 'https://placehold.co/900x1125/webp?text=Hero+1', 'Dev hero 1', '/men', 1),
  ('https://placehold.co/1920x800/webp?text=Hero+2', 'https://placehold.co/900x1125/webp?text=Hero+2', 'Dev hero 2', '/women', 2);

insert into public.home_category_cards (label, image_url, category_id, sort_order)
select c.name, 'https://placehold.co/600x600/webp?text=' || c.code, c.id, c.sort_order
from public.categories c where c.code in ('PLO','FSH','SAR','KRT','JW','CS');

insert into public.coupons (code, type, value, max_discount, min_order) values
  ('DEV10', 'percent', 10, 500, 1000),
  ('FLAT200', 'fixed', 200, null, 2000);

-- Staff for local testing: create the users in local Studio (Authentication > Add user),
-- then run:  select private.make_staff('you@example.com', 'Your Name', 'system_admin');

-- Local Storage URL of the product image bucket (production sets its own, supabase/README.md)
update public.settings set value = '"http://127.0.0.1:54321/storage/v1/object/public/product-images/"'
where key = 'storage.product_images_url';
