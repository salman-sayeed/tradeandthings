-- Admin scope and forced logout (decided Oct 16, docs/ADMIN.md sections 2, 3, 4.12 and 5).
--   * Admins can do everything except staff and the audit log: payment methods and every
--     setting are now Admin-editable, so settings.system_only has no meaning and is dropped.
--   * No session time limits. Instead a System Admin logs out one person or all staff: their
--     Supabase sessions are deleted (no refresh) and staff.sessions_revoked_at is set, so any
--     access token issued before it is refused here (has_role) and by requireStaff() in the app.

-- ---------------------------------------------------------------------------
-- Payment methods and settings: Admin
-- ---------------------------------------------------------------------------
drop policy payment_methods_system_write on public.payment_methods;
create policy payment_methods_admin_write on public.payment_methods for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy settings_admin_write on public.settings;
drop policy settings_system_insert on public.settings;
create policy settings_admin_write on public.settings for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy settings_admin_insert on public.settings for insert to authenticated
  with check (private.is_admin());
alter table public.settings drop column system_only;

update public.roles
set description = 'Developers. Everything an Admin can do, plus staff and the audit log. Cannot be removed.'
where code = 'system_admin';
update public.roles
set description = 'Runs the shop: orders, products, stock, content, payment methods and settings. Not staff or the audit log.'
where code = 'admin';

-- ---------------------------------------------------------------------------
-- Forced logout
-- ---------------------------------------------------------------------------
alter table public.staff add column sessions_revoked_at timestamptz;
comment on column public.staff.sessions_revoked_at is
  'Set by log_out_staff / log_out_all_staff. Access tokens issued at or before this time are refused.';

-- Same as before, plus: the token must be issued after the person was last logged out.
create or replace function private.has_role(p_role text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.session_is_aal2() and exists (
    select 1
    from public.staff s
    join public.staff_roles r on r.user_id = s.user_id
    where s.user_id = auth.uid() and s.active and r.role_code = p_role
      and (s.sessions_revoked_at is null
           or coalesce((auth.jwt() ->> 'iat')::numeric, 0) > extract(epoch from s.sessions_revoked_at))
  )
$$;

-- Ends every session of one staff member (System Admin only). Takes effect on their next click.
create or replace function public.log_out_staff(p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_system_admin();
  update public.staff set sessions_revoked_at = now() where user_id = p_user_id;
  if not found then
    raise exception 'staff_not_found' using errcode = 'P0002';
  end if;
  delete from auth.sessions where user_id = p_user_id;
  perform private.write_audit('log_out', 'staff', p_user_id::text, null, null, 'Logged out by a System Admin');
end $$;

-- Ends every session of every staff member except the caller (System Admin only).
-- Returns how many people were logged out.
create or replace function public.log_out_all_staff()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
begin
  perform private.require_system_admin();
  update public.staff set sessions_revoked_at = now()
  where user_id is distinct from auth.uid();
  get diagnostics v_count = row_count;
  delete from auth.sessions
  where user_id in (select user_id from public.staff where user_id is distinct from auth.uid());
  perform private.write_audit('log_out_all', 'staff', null, null, null,
    format('Logged out %s staff members', v_count));
  return v_count;
end $$;

grant execute on function public.log_out_staff(uuid), public.log_out_all_staff() to authenticated, service_role;
