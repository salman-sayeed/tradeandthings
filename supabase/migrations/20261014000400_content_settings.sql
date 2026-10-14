-- Home page content and settings.
-- Docs: docs/layouts/LANDING.md sections 2 and 3, docs/ADMIN.md sections 4.5, 4.8, 4.9.

create table public.hero_slides (
  id                bigint generated always as identity primary key,
  desktop_image_url text not null,
  mobile_image_url  text not null,
  alt               text not null,
  link_url          text check (link_url is null or link_url ~ '^/' or link_url ~ '^https://'),
  sort_order        int not null default 0,
  active            boolean not null default true,
  starts_at         timestamptz,    -- optional stretch goal: sale banners switch themselves on
  ends_at           timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index hero_slides_order_idx on public.hero_slides (sort_order) where active;
alter table public.hero_slides enable row level security;
create trigger hero_slides_updated_at before update on public.hero_slides
  for each row execute function private.set_updated_at();

create table public.home_category_cards (
  id          bigint generated always as identity primary key,
  label       text not null,
  image_url   text not null,
  category_id bigint not null references public.categories (id) on delete cascade,
  sort_order  int not null default 0,
  active      boolean not null default true
);
alter table public.home_category_cards enable row level security;

-- Key/value settings. is_public: readable by shoppers (e.g. hero autoplay).
-- system_only: only a System Admin may change it (payment details, limits).
create table public.settings (
  key         text primary key check (key ~ '^[a-z0-9_.]+$'),
  value       jsonb not null,
  description text,
  is_public   boolean not null default false,
  system_only boolean not null default false,
  updated_at  timestamptz not null default now(),
  updated_by  uuid
);
alter table public.settings enable row level security;
create trigger settings_updated_at before update on public.settings
  for each row execute function private.set_updated_at();

create or replace function private.setting(p_key text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select value from public.settings where key = p_key
$$;
create or replace function private.setting_int(p_key text, p_default int)
returns int language sql stable as $$
  select coalesce((private.setting(p_key))::text::int, p_default)
$$;

-- Audit
create trigger hero_slides_audit after insert or update or delete on public.hero_slides
  for each row execute function private.audit_row();
create trigger home_category_cards_audit after insert or update or delete on public.home_category_cards
  for each row execute function private.audit_row();
create trigger settings_audit after insert or update or delete on public.settings
  for each row execute function private.audit_row();

-- RLS
create policy hero_public_read on public.hero_slides for select to anon, authenticated
  using (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
create policy hero_admin on public.hero_slides for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy home_cards_public_read on public.home_category_cards for select to anon, authenticated using (active);
create policy home_cards_admin on public.home_category_cards for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

create policy settings_public_read on public.settings for select to anon, authenticated using (is_public);
create policy settings_admin_read on public.settings for select to authenticated using (private.is_admin());
create policy settings_admin_write on public.settings for update to authenticated
  using (private.is_admin() and (not system_only or private.is_system_admin()))
  with check (private.is_admin() and (not system_only or private.is_system_admin()));
create policy settings_system_insert on public.settings for insert to authenticated
  with check (private.is_system_admin());
