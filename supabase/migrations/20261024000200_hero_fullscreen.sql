-- Full-screen hero (docs/layouts/LANDING.md section 2, DESIGN-TOKENS.md section 5). Decided Oct 24:
-- hero images are no longer cropped at upload; Admins set a focal point per image and the shop
-- keeps it in view with object-position. Each upload also makes a smaller width for srcset.
-- Existing slides keep working: focal points default to the centre, the small URLs stay null.

alter table public.hero_slides
  add column desktop_focal_x smallint not null default 50 check (desktop_focal_x between 0 and 100),
  add column desktop_focal_y smallint not null default 50 check (desktop_focal_y between 0 and 100),
  add column mobile_focal_x  smallint not null default 50 check (mobile_focal_x between 0 and 100),
  add column mobile_focal_y  smallint not null default 50 check (mobile_focal_y between 0 and 100),
  add column desktop_image_url_1280 text,  -- null on slides uploaded before Oct 24
  add column mobile_image_url_720   text;

-- Image paths: the two smaller hero widths join the content names (storage policies call this).
create or replace function private.product_image_path_ok(p_name text)
returns boolean language sql immutable as $$
  select p_name ~ '^(products/[a-z0-9-]{8,64}/(400|800|1200)|size-charts/[a-z0-9-]{8,64}/full|content/[a-z0-9-]{8,64}/(hero-desktop|hero-desktop-1280|hero-mobile|hero-mobile-720|card|logo))\.webp$'
$$;

-- Grants: hero_slides already has them (..._api_role_grants.sql); repeated so the new columns do
-- not depend on which role ran the migration. RLS decides the rows (public read, Admin write).
grant select, insert, update, delete on public.hero_slides to anon, authenticated, service_role;
