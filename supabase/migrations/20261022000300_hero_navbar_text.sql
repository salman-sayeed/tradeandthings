-- Navbar text colour over the home hero (docs/layouts/NAVBAR.md section 4, LANDING.md section 2).
-- Decided Oct 22: the navbar is fully transparent over the hero; Admins pick dark or light text
-- to suit the slides. Public so the storefront reads it with the hero settings.

insert into public.settings (key, value, description, is_public) values
  ('hero.navbar_text', '"dark"', 'Navbar text over the hero: dark or light', true)
on conflict (key) do nothing;

-- Only the two values the storefront knows.
alter table public.settings add constraint settings_hero_navbar_text_check
  check (key <> 'hero.navbar_text' or value in ('"dark"'::jsonb, '"light"'::jsonb));

-- Grants: settings already has them (..._api_role_grants.sql); repeated so this row does not
-- depend on which role ran the migration. RLS decides the rows (public read, Admin write).
grant select, insert, update, delete on public.settings to anon, authenticated, service_role;
