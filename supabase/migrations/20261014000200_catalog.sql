-- Catalog: categories, size sets, colours, brands, products, variants, images, filters, SKUs.
-- Docs: docs/SPEC.md section 7, docs/SKU.md, docs/layouts/CATEGORY-LISTING.md section 11,
--       docs/layouts/PRODUCT-PAGE.md section 2.
--
-- Shoppers (anon) may read active catalog rows only. Writes need an admin with a 2FA session.
-- variants.stock_qty, products.in_stock and products.units_sold are written ONLY by the
-- stock and order functions (guarded by a transaction flag), never by a form.

-- ---------------------------------------------------------------------------
-- Categories (two levels)
-- ---------------------------------------------------------------------------
create table public.categories (
  id            bigint generated always as identity primary key,
  parent_id     bigint references public.categories (id) on delete restrict,
  name          text not null check (char_length(name) between 2 and 60),
  slug          text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  code          text not null,  -- SKU code: 2 letters for a top level, 3 for a subcategory (SKU.md 5.1, 5.2)
  group_label   text,           -- e.g. 'Men' / 'Women' inside Footwear
  intro         text check (char_length(intro) <= 240),
  seo_title     text,
  size_chart_url text,
  sort_order    int not null default 0,
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint categories_code_format check (
    (parent_id is null and code ~ '^[A-Z]{2}$') or (parent_id is not null and code ~ '^[A-Z]{3}$'))
);
create unique index categories_top_slug_uq on public.categories (slug) where parent_id is null;
create unique index categories_sub_slug_uq on public.categories (parent_id, slug) where parent_id is not null;
create unique index categories_top_code_uq on public.categories (code) where parent_id is null;
create unique index categories_sub_code_uq on public.categories (parent_id, code) where parent_id is not null;
create index categories_parent_idx on public.categories (parent_id, sort_order);
alter table public.categories enable row level security;
create trigger categories_updated_at before update on public.categories
  for each row execute function private.set_updated_at();

-- Top-level slugs must not collide with fixed routes (SPEC section 7).
create table public.reserved_slugs (slug text primary key);
alter table public.reserved_slugs enable row level security;

create or replace function private.check_category()
returns trigger language plpgsql as $$
begin
  if new.parent_id is not null and exists (
       select 1 from public.categories where id = new.parent_id and parent_id is not null) then
    raise exception 'category_depth: only two levels are allowed';
  end if;
  if new.parent_id is null and exists (select 1 from public.reserved_slugs where slug = new.slug) then
    raise exception 'category_slug_reserved: % is a fixed route', new.slug;
  end if;
  -- Codes are locked once any product uses the category (SKU.md rule 8).
  if tg_op = 'UPDATE' and new.code <> old.code and exists (
       select 1 from public.products p
       where p.category_id = old.id or p.category_id in (select id from public.categories where parent_id = old.id)) then
    raise exception 'category_code_locked: products already use code %', old.code;
  end if;
  if tg_op = 'UPDATE' and new.parent_id is distinct from old.parent_id then
    raise exception 'category_parent_locked: move products instead of moving categories';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Size sets, colours, brands (lookup data, SKU.md 5.3 and 5.4)
-- ---------------------------------------------------------------------------
create table public.size_sets (
  code  text primary key check (code ~ '^[A-Z]{2,10}$'),
  name  text not null
);
alter table public.size_sets enable row level security;

create table public.size_labels (
  size_set   text not null references public.size_sets (code),
  label      text not null check (label ~ '^[A-Z0-9]{1,4}$'),
  sort_order int not null,
  primary key (size_set, label)
);
alter table public.size_labels enable row level security;

-- Which size sets a subcategory may use (SKU.md 5.2, first = default).
create table public.category_size_sets (
  category_id bigint not null references public.categories (id) on delete cascade,
  size_set    text not null references public.size_sets (code),
  sort_order  int not null default 0,
  primary key (category_id, size_set)
);
alter table public.category_size_sets enable row level security;

create table public.colours (
  code       text primary key check (code ~ '^[A-Z]{3}$'),
  name       text not null unique,
  sort_order int not null default 0
);
alter table public.colours enable row level security;

create table public.brands (
  id         bigint generated always as identity primary key,
  name       text not null unique,
  logo_url   text,
  sort_order int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.brands enable row level security;

-- ---------------------------------------------------------------------------
-- Products (one colour of one design) and variants (one size)
-- ---------------------------------------------------------------------------
create table public.products (
  id              bigint generated always as identity primary key,
  category_id     bigint not null references public.categories (id),  -- the leaf category
  brand_id        bigint references public.brands (id),
  colour_code     text not null references public.colours (code),
  size_set        text not null references public.size_sets (code),
  style_number    int not null check (style_number >= 101),
  style_code      text not null,             -- CC-SSS-NNN, set by trigger
  product_code    text not null unique,      -- CC-SSS-NNN-COL, set by trigger
  name            text not null check (char_length(name) between 2 and 120),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description     text check (char_length(description) <= 5000),
  specs           jsonb not null default '[]'::jsonb check (jsonb_typeof(specs) = 'array'),
  price           int not null check (price > 0),
  old_price       int check (old_price is null or old_price > price),
  size_chart_url  text,                      -- per-product override
  seo_title       text,
  seo_description text check (char_length(seo_description) <= 300),
  in_stock        boolean not null default false,   -- maintained by the stock function
  units_sold      int not null default 0 check (units_sold >= 0),  -- maintained by set_order_status
  active          boolean not null default true,
  deleted_at      timestamptz,               -- soft delete (SPEC section 7)
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index products_category_idx on public.products (category_id) where deleted_at is null and active;
create index products_listing_idx on public.products (category_id, in_stock desc, created_at desc) where deleted_at is null and active;
create index products_price_idx on public.products (category_id, price) where deleted_at is null and active;
create index products_popular_idx on public.products (category_id, units_sold desc) where deleted_at is null and active;
create index products_new_idx on public.products (created_at desc) where deleted_at is null and active;
create index products_style_idx on public.products (style_code);
create index products_name_trgm_idx on public.products using gin (lower(name) extensions.gin_trgm_ops);
create index products_code_trgm_idx on public.products using gin (product_code extensions.gin_trgm_ops);
alter table public.products enable row level security;
create trigger products_updated_at before update on public.products
  for each row execute function private.set_updated_at();

create table public.variants (
  id             bigint generated always as identity primary key,
  product_id     bigint not null references public.products (id) on delete restrict,
  size_label     text not null,
  sku            text not null unique,
  price_override int check (price_override is null or price_override > 0),
  stock_qty      int not null default 0 check (stock_qty >= 0),  -- maintained by the stock function
  sort_order     int not null default 0,
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (product_id, size_label),
  constraint variants_sku_format check (sku ~ '^[A-Z]{2}-[A-Z]{3}-[1-9][0-9]{2,}-[A-Z]{3}-[A-Z0-9]{1,4}$')
);
create index variants_product_idx on public.variants (product_id, sort_order);
create index variants_in_stock_idx on public.variants (product_id, size_label) where stock_qty > 0 and active;
alter table public.variants enable row level security;
create trigger variants_updated_at before update on public.variants
  for each row execute function private.set_updated_at();

create table public.product_images (
  id            bigint generated always as identity primary key,
  product_id    bigint not null references public.products (id) on delete cascade,
  position      smallint not null check (position between 1 and 5),  -- 1 = main, 2 = hover
  url_400       text not null,
  url_800       text not null,
  url_1200      text not null,
  blur_data_url text,
  alt           text not null,
  created_at    timestamptz not null default now(),
  unique (product_id, position) deferrable initially deferred
);
alter table public.product_images enable row level security;

-- Style numbers: one counter per leaf category, incremented in a transaction (SKU.md section 8).
create table public.style_counters (
  category_id bigint primary key references public.categories (id),
  last_number int not null default 100
);
alter table public.style_counters enable row level security;

create or replace function public.next_style_number(p_category_id bigint)
returns int language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  perform private.require_admin();
  insert into public.style_counters (category_id, last_number) values (p_category_id, 101)
  on conflict (category_id) do update set last_number = public.style_counters.last_number + 1
  returning last_number into v;
  return v;
end $$;
grant execute on function public.next_style_number(bigint) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Filter groups and options (filters are data, CATEGORY-LISTING.md 4.4)
-- ---------------------------------------------------------------------------
create table public.filter_groups (
  id          bigint generated always as identity primary key,
  category_id bigint not null references public.categories (id) on delete cascade,
  name        text not null,
  slug        text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order  int not null default 0,
  unique (category_id, slug)
);
alter table public.filter_groups enable row level security;

create table public.filter_options (
  id         bigint generated always as identity primary key,
  group_id   bigint not null references public.filter_groups (id) on delete cascade,
  label      text not null,
  slug       text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort_order int not null default 0,
  unique (group_id, slug)
);
alter table public.filter_options enable row level security;

create table public.product_filter_options (
  product_id bigint not null references public.products (id) on delete cascade,
  option_id  bigint not null references public.filter_options (id) on delete cascade,
  primary key (product_id, option_id)
);
create index product_filter_options_option_idx on public.product_filter_options (option_id);
alter table public.product_filter_options enable row level security;

-- ---------------------------------------------------------------------------
-- Price history (SPEC section 11)
-- ---------------------------------------------------------------------------
create table public.price_history (
  id          bigint generated always as identity primary key,
  product_id  bigint not null references public.products (id),
  variant_id  bigint references public.variants (id),
  old_price   int,
  new_price   int,
  old_compare int,
  new_compare int,
  changed_by  uuid,
  changed_at  timestamptz not null default now()
);
create index price_history_product_idx on public.price_history (product_id, changed_at desc);
alter table public.price_history enable row level security;

-- ---------------------------------------------------------------------------
-- SKU and product integrity (SKU.md section 7)
-- ---------------------------------------------------------------------------
-- Guard flag: the stock and order functions set it so they may change maintained columns.
create or replace function private.maintained_write_allowed()
returns boolean language sql stable as $$
  select coalesce(current_setting('app.maintained_write', true), '') = 'on'
$$;
grant execute on function private.maintained_write_allowed() to authenticated, service_role;

create or replace function private.product_before_write()
returns trigger language plpgsql as $$
declare
  v_leaf  public.categories;
  v_top   public.categories;
  v_sub_code text;
begin
  select * into v_leaf from public.categories where id = new.category_id;
  if exists (select 1 from public.categories where parent_id = v_leaf.id) then
    raise exception 'product_category_not_leaf: choose a subcategory';
  end if;
  if v_leaf.parent_id is null then
    v_top := v_leaf; v_sub_code := 'GEN';
  else
    select * into v_top from public.categories where id = v_leaf.parent_id;
    v_sub_code := v_leaf.code;
  end if;

  if tg_op = 'INSERT' then
    if not exists (select 1 from public.category_size_sets
                   where category_id = new.category_id and size_set = new.size_set) then
      raise exception 'size_set_not_allowed: % is not allowed in this category', new.size_set;
    end if;
    new.style_code   := v_top.code || '-' || v_sub_code || '-' || new.style_number::text;
    new.product_code := new.style_code || '-' || new.colour_code;
    if not private.maintained_write_allowed() then
      new.in_stock := false; new.units_sold := 0;
    end if;
  else
    -- A SKU is an identifier: it never changes (SKU.md rule 4).
    if new.category_id <> old.category_id or new.colour_code <> old.colour_code
       or new.style_number <> old.style_number or new.size_set <> old.size_set then
      raise exception 'product_identity_locked: soft-delete and create a new product instead';
    end if;
    new.style_code := old.style_code; new.product_code := old.product_code;
    if new.slug <> old.slug then
      raise exception 'product_slug_locked: the slug never changes after creation';
    end if;
    if not private.maintained_write_allowed()
       and (new.in_stock <> old.in_stock or new.units_sold <> old.units_sold) then
      raise exception 'maintained_column: in_stock and units_sold are set by the stock and order functions';
    end if;
  end if;
  return new;
end $$;
create trigger products_before_write before insert or update on public.products
  for each row execute function private.product_before_write();

create or replace function private.product_price_history()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.price is distinct from old.price or new.old_price is distinct from old.old_price then
    insert into public.price_history (product_id, old_price, new_price, old_compare, new_compare, changed_by)
    values (new.id, old.price, new.price, old.old_price, new.old_price, auth.uid());
  end if;
  return new;
end $$;
create trigger products_price_history after update on public.products
  for each row execute function private.product_price_history();

create or replace function private.variant_before_write()
returns trigger language plpgsql as $$
declare v_product public.products;
begin
  select * into v_product from public.products where id = new.product_id;
  if tg_op = 'INSERT' then
    if not exists (select 1 from public.size_labels
                   where size_set = v_product.size_set and label = new.size_label) then
      raise exception 'size_label_invalid: % is not in size set %', new.size_label, v_product.size_set;
    end if;
    new.sku := v_product.product_code || '-' || new.size_label;
    if not private.maintained_write_allowed() then new.stock_qty := 0; end if;
  else
    if new.product_id <> old.product_id or new.size_label <> old.size_label or new.sku <> old.sku then
      raise exception 'variant_identity_locked: the SKU never changes';
    end if;
    if new.stock_qty <> old.stock_qty and not private.maintained_write_allowed() then
      raise exception 'maintained_column: stock changes only through adjust_stock or orders';
    end if;
  end if;
  return new;
end $$;
create trigger variants_before_write before insert or update on public.variants
  for each row execute function private.variant_before_write();

create or replace function private.check_image_count()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.product_images where product_id = new.product_id) > 5 then
    raise exception 'too_many_images: a product has at most 5 images';
  end if;
  return new;
end $$;
create trigger product_images_count after insert on public.product_images
  for each row execute function private.check_image_count();

-- The category trigger references products, so it is created after the table exists.
create trigger categories_check before insert or update on public.categories
  for each row execute function private.check_category();

-- Audit admin edits
create trigger categories_audit after insert or update or delete on public.categories
  for each row execute function private.audit_row();
create trigger products_audit after insert or update or delete on public.products
  for each row execute function private.audit_row();
create trigger brands_audit after insert or update or delete on public.brands
  for each row execute function private.audit_row();

-- ---------------------------------------------------------------------------
-- RLS: public read of active rows, admin write
-- ---------------------------------------------------------------------------
create policy categories_public_read on public.categories for select to anon, authenticated using (active);
create policy categories_admin_read on public.categories for select to authenticated using (private.is_admin());
create policy categories_admin_write on public.categories for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy reserved_slugs_admin on public.reserved_slugs for select to authenticated using (private.is_admin());

create policy size_sets_read on public.size_sets for select to anon, authenticated using (true);
create policy size_labels_read on public.size_labels for select to anon, authenticated using (true);
create policy category_size_sets_read on public.category_size_sets for select to anon, authenticated using (true);
create policy category_size_sets_write on public.category_size_sets for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy colours_read on public.colours for select to anon, authenticated using (true);
create policy colours_write on public.colours for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy brands_public_read on public.brands for select to anon, authenticated using (active);
create policy brands_admin on public.brands for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy products_public_read on public.products for select to anon, authenticated
  using (active and deleted_at is null);
create policy products_admin on public.products for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy variants_public_read on public.variants for select to anon, authenticated
  using (active and exists (select 1 from public.products p
         where p.id = product_id and p.active and p.deleted_at is null));
create policy variants_admin on public.variants for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy product_images_public_read on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p
         where p.id = product_id and p.active and p.deleted_at is null));
create policy product_images_admin on public.product_images for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy filter_groups_read on public.filter_groups for select to anon, authenticated using (true);
create policy filter_groups_admin on public.filter_groups for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy filter_options_read on public.filter_options for select to anon, authenticated using (true);
create policy filter_options_admin on public.filter_options for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy pfo_read on public.product_filter_options for select to anon, authenticated using (true);
create policy pfo_admin on public.product_filter_options for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy price_history_admin on public.price_history for select to authenticated using (private.is_admin());
-- style_counters: no policies (only next_style_number writes it).
