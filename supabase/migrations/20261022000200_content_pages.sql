-- Content pages: About, Terms, Privacy, Return & Refund, Payment & Shipping, FAQ.
-- Docs: docs/layouts/CONTENT.md, docs/ADMIN.md 4.9. Decided Oct 22: the text lives here (not in
-- Markdown files in the repo) so Admins edit it without a deploy. No rows in production until an
-- Admin writes them: a missing or unpublished page is a 404 (CLAUDE.md rule 10).

create table public.content_pages (
  id         bigint generated always as identity primary key,
  -- One row per shop route; the routes are fixed in the app, so the slugs are too.
  slug       text not null unique
             check (slug in ('about', 'terms', 'privacy', 'return-refund', 'payment-shipping', 'faq')),
  title      text not null check (char_length(title) between 2 and 80),
  -- Markdown subset (CONTENT.md section 3). The app never renders raw HTML.
  body       text not null check (char_length(body) between 1 and 50000),
  published  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.content_pages enable row level security;
create trigger content_pages_updated_at before update on public.content_pages
  for each row execute function private.set_updated_at();
create trigger content_pages_audit after insert or update or delete on public.content_pages
  for each row execute function private.audit_row();

create policy content_pages_public_read on public.content_pages for select to anon, authenticated
  using (published);
create policy content_pages_admin on public.content_pages for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

-- Grants: the default privileges from ..._api_role_grants.sql already cover this table; written
-- out so the table does not depend on which role ran the migration. RLS decides the rows.
grant select, insert, update, delete on public.content_pages to anon, authenticated, service_role;
grant usage, select, update on sequence public.content_pages_id_seq to anon, authenticated, service_role;
