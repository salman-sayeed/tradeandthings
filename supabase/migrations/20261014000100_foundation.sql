-- Foundation: extensions, private helper schema, roles, staff, permission checks, audit log.
-- Docs: docs/SPEC.md sections 5 and 6, docs/ADMIN.md sections 1 to 3.
--
-- Conventions for every migration in this repo:
--   * Every table has RLS enabled in the same file that creates it.
--   * Functions are not callable by anyone until a GRANT says so (default revoked below).
--   * Internal helpers live in schema "private", which the Supabase API does not expose.
--   * Status and type columns are text with CHECK constraints (easy to extend), not enums.
--   * Money is whole taka in integer columns.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Nobody may execute a new function unless a migration grants it explicitly.
-- Postgres grants EXECUTE to PUBLIC globally; a per-schema revoke cannot remove that, so the
-- global form is required. Supabase also grants functions in public to anon and authenticated
-- per schema, which the second line removes. Test 01_access checks the result.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
-- ---------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Roles and staff (one login list shared by the website and the future ERP)
-- ---------------------------------------------------------------------------
create table public.roles (
  code        text primary key check (code ~ '^[a-z_]{2,30}$'),
  name        text not null,
  description text,
  is_system   boolean not null default false  -- system roles cannot be removed from a person
);
comment on table public.roles is 'Staff roles. Phase 1: system_admin, admin. The ERP adds more as rows.';
alter table public.roles enable row level security;

create table public.staff (
  user_id     uuid primary key references auth.users (id) on delete restrict,
  full_name   text not null check (char_length(full_name) between 2 and 80),
  email       text not null,
  active      boolean not null default true,
  last_seen_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.staff is 'Company logins (website admin now, ERP later). Customers are never here.';
alter table public.staff enable row level security;
create trigger staff_updated_at before update on public.staff
  for each row execute function private.set_updated_at();

create table public.staff_roles (
  user_id    uuid not null references public.staff (user_id) on delete restrict,
  role_code  text not null references public.roles (code),
  granted_by uuid references public.staff (user_id),
  granted_at timestamptz not null default now(),
  primary key (user_id, role_code)
);
comment on table public.staff_roles is 'A person can hold several roles (ERP needs this).';
alter table public.staff_roles enable row level security;

-- ---------------------------------------------------------------------------
-- Permission helpers. All checks require an active staff row AND a two-factor
-- verified session (aal2). A password-only session gets nothing.
-- ---------------------------------------------------------------------------
create or replace function private.session_is_aal2()
returns boolean language sql stable as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;

create or replace function private.has_role(p_role text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.session_is_aal2() and exists (
    select 1
    from public.staff s
    join public.staff_roles r on r.user_id = s.user_id
    where s.user_id = auth.uid() and s.active and r.role_code = p_role
  )
$$;

-- Admin-level access: Admin or System Admin.
create or replace function private.is_admin()
returns boolean language sql stable as $$
  select private.has_role('admin') or private.has_role('system_admin')
$$;

create or replace function private.is_system_admin()
returns boolean language sql stable as $$
  select private.has_role('system_admin')
$$;

-- Raises unless the caller is an admin, or the trusted server (service_role).
create or replace function private.require_admin()
returns void language plpgsql stable as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then return; end if;
  if not private.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
end $$;

create or replace function private.require_system_admin()
returns void language plpgsql stable as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then return; end if;
  if not private.is_system_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
end $$;

grant execute on function private.session_is_aal2(), private.has_role(text),
  private.is_admin(), private.is_system_admin(),
  private.require_admin(), private.require_system_admin()
  to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- System Admins can never be removed, demoted or deactivated (SPEC section 5).
-- ---------------------------------------------------------------------------
create or replace function private.protect_system_admin_role()
returns trigger language plpgsql as $$
begin
  if old.role_code = 'system_admin' then
    raise exception 'system_admin_protected: a System Admin role cannot be removed';
  end if;
  return old;
end $$;
create trigger staff_roles_protect before delete or update on public.staff_roles
  for each row execute function private.protect_system_admin_role();

create or replace function private.protect_system_admin_staff()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.staff_roles
             where user_id = old.user_id and role_code = 'system_admin') then
    if tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.active and not new.active) then
      raise exception 'system_admin_protected: a System Admin cannot be deleted or deactivated';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger staff_protect before delete or update on public.staff
  for each row execute function private.protect_system_admin_staff();

-- ---------------------------------------------------------------------------
-- Audit log (who changed what, old and new values)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor_id    uuid,                 -- auth user, null for the server or a scheduled job
  actor_label text,                 -- 'service', 'cron', or the staff email
  action      text not null,        -- insert, update, delete, login_ok, login_failed, status_change...
  table_name  text,
  record_id   text,
  old_data    jsonb,
  new_data    jsonb,
  ip          inet,
  note        text
);
create index audit_log_at_idx on public.audit_log (at desc);
create index audit_log_actor_idx on public.audit_log (actor_id, at desc);
create index audit_log_record_idx on public.audit_log (table_name, record_id);
alter table public.audit_log enable row level security;

create or replace function private.write_audit(
  p_action text, p_table text, p_record_id text,
  p_old jsonb default null, p_new jsonb default null, p_note text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, actor_label, action, table_name, record_id, old_data, new_data, note)
  values (
    auth.uid(),
    coalesce((select email from public.staff where user_id = auth.uid()), auth.role(), 'database'),
    p_action, p_table, p_record_id, p_old, p_new, p_note)
$$;

-- Generic row trigger: attach to any admin-edited table.
create or replace function private.audit_row()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_id text;
begin
  v_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(old) ->> 'id',
                   to_jsonb(new) ->> 'code', to_jsonb(old) ->> 'code',
                   to_jsonb(new) ->> 'key', to_jsonb(old) ->> 'key',
                   to_jsonb(new) ->> 'user_id', to_jsonb(old) ->> 'user_id');
  perform private.write_audit(lower(tg_op), tg_table_name, v_id,
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

create trigger staff_audit after insert or update or delete on public.staff
  for each row execute function private.audit_row();
create trigger staff_roles_audit after insert or update or delete on public.staff_roles
  for each row execute function private.audit_row();

-- ---------------------------------------------------------------------------
-- Staff login attempts (lockout, docs/ADMIN.md section 2). Server only.
-- ---------------------------------------------------------------------------
create table public.login_attempts (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  email      text not null,
  ip         inet,
  succeeded  boolean not null
);
create index login_attempts_email_idx on public.login_attempts (lower(email), at desc);
create index login_attempts_ip_idx on public.login_attempts (ip, at desc);
alter table public.login_attempts enable row level security;

-- Returns true when this email or IP must wait (5 failures in 15 minutes).
create or replace function public.staff_login_locked(p_email text, p_ip inet)
returns boolean language sql stable security definer set search_path = '' as $$
  select
    (select count(*) from public.login_attempts
      where lower(email) = lower(p_email) and not succeeded and at > now() - interval '15 minutes') >= 5
    or
    (select count(*) from public.login_attempts
      where ip = p_ip and not succeeded and at > now() - interval '15 minutes') >= 5
$$;

create or replace function public.record_staff_login(p_email text, p_ip inet, p_succeeded boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.login_attempts (email, ip, succeeded) values (lower(p_email), p_ip, p_succeeded);
  insert into public.audit_log (actor_label, action, ip, note)
  values (lower(p_email), case when p_succeeded then 'login_ok' else 'login_failed' end, p_ip, null);
end $$;

grant execute on function public.staff_login_locked(text, inet), public.record_staff_login(text, inet, boolean)
  to service_role;

-- ---------------------------------------------------------------------------
-- RLS policies
-- ---------------------------------------------------------------------------
create policy roles_read on public.roles for select to authenticated using (private.is_admin());
create policy roles_write on public.roles for all to authenticated
  using (private.is_system_admin()) with check (private.is_system_admin());

create policy staff_read on public.staff for select to authenticated
  using (user_id = auth.uid() or private.is_admin());
create policy staff_write on public.staff for all to authenticated
  using (private.is_system_admin()) with check (private.is_system_admin());

create policy staff_roles_read on public.staff_roles for select to authenticated
  using (user_id = auth.uid() or private.is_admin());
create policy staff_roles_write on public.staff_roles for all to authenticated
  using (private.is_system_admin()) with check (private.is_system_admin());

create policy audit_read on public.audit_log for select to authenticated using (private.is_system_admin());
-- No insert/update/delete policies: the audit log is written only by triggers and functions.
-- login_attempts: no policies at all (server only).

-- ---------------------------------------------------------------------------
-- Bootstrap: make an existing Supabase Auth user a staff member.
-- Run in the SQL editor (as the database owner) for the first System Admins (SPEC section 5:
-- "the first System Admin is created by a seed step", no credentials in code). Not callable
-- through the API. Later staff are invited from /admin/users.
--   select private.make_staff('dev@example.com', 'Full Name', 'system_admin');
-- ---------------------------------------------------------------------------
create or replace function private.make_staff(p_email text, p_full_name text, p_role text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(p_email);
  if v_id is null then raise exception 'no auth user with email %: create the user in Authentication first', p_email; end if;
  insert into public.staff (user_id, full_name, email) values (v_id, p_full_name, lower(p_email))
  on conflict (user_id) do update set full_name = excluded.full_name, active = true;
  insert into public.staff_roles (user_id, role_code) values (v_id, p_role) on conflict do nothing;
  return v_id;
end $$;
revoke execute on function private.make_staff(text, text, text) from public, authenticated, service_role;
