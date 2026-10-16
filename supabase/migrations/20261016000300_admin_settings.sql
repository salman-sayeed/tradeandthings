-- Admin settings screens (docs/ADMIN.md 4.8, 4.9, 4.12).
--   * Filter groups and options and a subcategory's size sets are edited on the categories
--     screen: audit them like every other admin-edited table.
--   * Hero slides, home category cards and brand logos are uploaded through the product image
--     pipeline into the same bucket, under content/<random>/<kind>.webp.
--   * Staff screen: reset a person's two-factor, see who has it, and log the emails it sends.

-- ---------------------------------------------------------------------------
-- Audit
-- ---------------------------------------------------------------------------
create trigger filter_groups_audit after insert or update or delete on public.filter_groups
  for each row execute function private.audit_row();
create trigger filter_options_audit after insert or update or delete on public.filter_options
  for each row execute function private.audit_row();
create trigger category_size_sets_audit after insert or update or delete on public.category_size_sets
  for each row execute function private.audit_row();

-- ---------------------------------------------------------------------------
-- Image paths: products/<random>/<400|800|1200>.webp, size-charts/<random>/full.webp and now
-- content/<random>/<hero-desktop|hero-mobile|card|logo>.webp (DESIGN-TOKENS.md section 5).
-- The storage policies call this function, so they pick up the new paths.
-- ---------------------------------------------------------------------------
create or replace function private.product_image_path_ok(p_name text)
returns boolean language sql immutable as $$
  select p_name ~ '^(products/[a-z0-9-]{8,64}/(400|800|1200)|size-charts/[a-z0-9-]{8,64}/full|content/[a-z0-9-]{8,64}/(hero-desktop|hero-mobile|card|logo))\.webp$'
$$;

-- ---------------------------------------------------------------------------
-- Staff two-factor (System Admin only)
-- ---------------------------------------------------------------------------
-- Which staff have a verified authenticator (the staff list's 2FA column).
create or replace function public.staff_mfa_status()
returns table (user_id uuid, has_totp boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_system_admin();
  return query
    select s.user_id, exists (
      select 1 from auth.mfa_factors f
      where f.user_id = s.user_id and f.factor_type = 'totp' and f.status = 'verified')
    from public.staff s;
end $$;

-- Lost phone (ADMIN.md 2, step 6): removes every factor of one person and ends their sessions,
-- so their next login asks them to enrol a new authenticator. Not for your own account: another
-- System Admin does that.
create or replace function public.reset_staff_mfa(p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_system_admin();
  if p_user_id = auth.uid() then
    raise exception 'cannot_reset_self' using errcode = '22023';
  end if;
  update public.staff set sessions_revoked_at = now() where user_id = p_user_id;
  if not found then
    raise exception 'staff_not_found' using errcode = 'P0002';
  end if;
  delete from auth.mfa_factors where user_id = p_user_id;
  delete from auth.sessions where user_id = p_user_id;
  perform private.write_audit('mfa_reset', 'staff', p_user_id::text, null, null, 'Two-factor reset by a System Admin');
end $$;

-- The app sends invite and password reset emails through Supabase Auth; this records who sent
-- which one to whom.
create or replace function public.record_staff_email(p_user_id uuid, p_kind text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_system_admin();
  if p_kind not in ('invite', 'password_reset') then
    raise exception 'invalid_kind' using errcode = '22023';
  end if;
  if not exists (select 1 from public.staff where user_id = p_user_id) then
    raise exception 'staff_not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(p_kind || '_sent', 'staff', p_user_id::text, null, null, null);
end $$;

grant execute on function public.staff_mfa_status(), public.reset_staff_mfa(uuid),
  public.record_staff_email(uuid, text) to authenticated, service_role;
