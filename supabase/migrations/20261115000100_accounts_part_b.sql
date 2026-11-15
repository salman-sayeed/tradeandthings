-- Customer accounts, part B (docs/layouts/AUTH.md sections 6, 7 and 9):
-- Google login, the phone step (/complete-profile) and the System Admin "release phone" tool.
--
-- Supabase facts this relies on (checked Nov 15 against the docs and the local stack):
-- * A first Google sign-in is a signup, so [auth] enable_signup must be on. The
--   before_user_created hook below then refuses every public signup that is not Google. The hook
--   does not run for service-role createUser (staff invites, the shop's register action).
-- * Supabase links a Google identity to an existing user with the same email automatically, and
--   this cannot be switched off. There is no admin API to remove one identity, so
--   refuse_google_sign_in removes it here (AUTH.md section 7).

-- ---------------------------------------------------------------------------
-- profiles: the phone may be empty (a new Google user, or released by a System Admin)
-- ---------------------------------------------------------------------------
alter table public.profiles alter column phone drop not null;
alter table public.profiles add column phone_required boolean not null default false;
comment on column public.profiles.phone is
  'Normalised 11-digit phone, unique among active accounts. Null until the customer adds one at /complete-profile (new Google user, or released by staff).';
comment on column public.profiles.phone_required is
  'Set when a System Admin released the phone (release_phone). Cleared when the customer adds a phone.';

create or replace function private.profiles_normalize()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.full_name := trim(new.full_name);
  if new.phone is not null then
    new.phone := private.normalize_phone(new.phone);
    if new.phone is null then raise exception 'invalid_phone'; end if;
    new.phone_required := false;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Auth hook: only Google may create a user through the public API
-- ---------------------------------------------------------------------------
-- Runs inside Supabase Auth as supabase_auth_admin (not security definer, as the docs advise).
-- Allowing Google here does not let anyone skip the register checks: an email/password signup
-- with the public key is refused, as before.
create or replace function public.hook_before_user_created(event jsonb)
returns jsonb language plpgsql stable set search_path = '' as $$
begin
  if coalesce(event #>> '{user,app_metadata,provider}', '') = 'google' then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'Signups are not allowed here. Please register on the website.'));
end $$;
revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;

-- ---------------------------------------------------------------------------
-- Google sign-in (server only, called by /auth/callback after the code exchange)
-- ---------------------------------------------------------------------------
-- Is any login (customer, Google, staff) already using this email? Register refuses it, so a
-- password account is never created on top of a Google-only account (AUTH.md section 7).
create or replace function public.auth_email_taken(p_email text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u where lower(u.email) = lower(trim(p_email)))
$$;

-- A first-time Google user's profile: the name from Google and no phone. Only for a login whose
-- identities are Google alone. Errors: not_google, staff_account. Safe to call twice.
create or replace function public.create_google_profile(p_user_id uuid, p_full_name text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_name text := left(regexp_replace(trim(coalesce(p_full_name, '')), '\s+', ' ', 'g'), 80);
begin
  if not exists (select 1 from auth.identities where user_id = p_user_id and provider = 'google')
     or exists (select 1 from auth.identities where user_id = p_user_id and provider <> 'google') then
    raise exception 'not_google';
  end if;
  if char_length(v_name) < 2 then v_name := 'Customer'; end if;
  insert into public.profiles (user_id, full_name, phone) values (p_user_id, v_name, null)
  on conflict (user_id) do nothing;
end $$;

-- Refuse a Google sign-in: ends that session, and when the login also has another identity
-- (an email/password account that Supabase just linked Google into, or staff) removes the Google
-- identity, so the password account is left exactly as it was. Returns true when an identity was
-- removed (written to the audit log).
create or replace function public.refuse_google_sign_in(p_user_id uuid, p_session_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_removed int := 0;
begin
  delete from auth.sessions where id = p_session_id and user_id = p_user_id;  -- refresh tokens cascade
  if exists (select 1 from auth.identities where user_id = p_user_id and provider <> 'google') then
    delete from auth.identities where user_id = p_user_id and provider = 'google';
    get diagnostics v_removed = row_count;
    update auth.users
    set raw_app_meta_data = jsonb_set(
          raw_app_meta_data || jsonb_build_object('provider',
            case when raw_app_meta_data ->> 'provider' = 'google' then 'email' else raw_app_meta_data ->> 'provider' end),
          '{providers}',
          coalesce((select jsonb_agg(p) from jsonb_array_elements_text(raw_app_meta_data -> 'providers') p where p <> 'google'),
                   '["email"]'::jsonb))
    where id = p_user_id;
  end if;
  if v_removed > 0 then
    perform private.write_audit('refuse_google_link', 'auth.identities', p_user_id::text,
      jsonb_build_object('provider', 'google'), null, 'Google sign-in refused: the email has a password or staff login');
  end if;
  return v_removed > 0;
end $$;

revoke execute on function public.auth_email_taken(text), public.create_google_profile(uuid, text),
  public.refuse_google_sign_in(uuid, uuid) from public, anon, authenticated;
grant execute on function public.auth_email_taken(text), public.create_google_profile(uuid, text),
  public.refuse_google_sign_in(uuid, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- The phone step (/complete-profile): the signed-in customer adds a phone while theirs is empty
-- Errors: not_authorized, invalid_phone, phone_already_set, phone_taken.
-- ---------------------------------------------------------------------------
create or replace function public.complete_profile_phone(p_phone text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user  uuid := private.active_customer();
  v_phone text := private.normalize_phone(p_phone);
begin
  if v_user is null then raise exception 'not_authorized' using errcode = '42501'; end if;
  if v_phone is null then raise exception 'invalid_phone'; end if;
  if exists (select 1 from public.profiles where user_id = v_user and phone is not null) then
    raise exception 'phone_already_set';
  end if;
  if exists (select 1 from public.profiles where phone = v_phone and deleted_at is null) then
    raise exception 'phone_taken';
  end if;
  update public.profiles set phone = v_phone where user_id = v_user;
exception when unique_violation then
  raise exception 'phone_taken';
end $$;
revoke execute on function public.complete_profile_phone(text) from public, anon;
grant execute on function public.complete_profile_phone(text) to authenticated;

-- A phone change needs a current phone; without one the customer uses /complete-profile.
create or replace function public.request_phone_change(p_phone text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user  uuid := private.active_customer();
  v_phone text := private.normalize_phone(p_phone);
  v_old   text;
begin
  if v_user is null then raise exception 'not_authorized' using errcode = '42501'; end if;
  if v_phone is null then raise exception 'invalid_phone'; end if;
  select phone into v_old from public.profiles where user_id = v_user;
  if v_old is null then raise exception 'phone_required'; end if;
  if v_phone = v_old then raise exception 'same_phone'; end if;
  if exists (select 1 from public.profiles where phone = v_phone and deleted_at is null) then raise exception 'phone_taken'; end if;
  insert into public.phone_change_requests (user_id, old_phone, new_phone) values (v_user, v_old, v_phone);
exception when unique_violation then
  raise exception 'request_pending';
end $$;

-- ---------------------------------------------------------------------------
-- System Admin: release a squatted phone (AUTH.md section 9), next to the phone change requests
-- ---------------------------------------------------------------------------
-- Search active accounts by phone, email or name (at most 20). No pattern is built from the
-- input: strpos only.
create or replace function public.admin_find_accounts(p_query text)
returns table (user_id uuid, full_name text, phone text, email text, phone_required boolean,
               providers text[], created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_q      text := lower(trim(coalesce(p_query, '')));
  v_digits text := regexp_replace(coalesce(p_query, ''), '\D', '', 'g');
begin
  if not private.is_system_admin() then raise exception 'not_authorized' using errcode = '42501'; end if;
  if char_length(v_q) < 3 then return; end if;
  if v_q ~ '^[+0-9 ()-]+$' then
    v_digits := regexp_replace(v_digits, '^880?(?=1)', '0');
  else
    v_digits := '';
  end if;
  return query
    select p.user_id, p.full_name, p.phone, u.email::text, p.phone_required,
           array(select distinct i.provider from auth.identities i where i.user_id = p.user_id order by 1),
           p.created_at
    from public.profiles p join auth.users u on u.id = p.user_id
    where p.deleted_at is null
      and case
        when v_digits <> '' then char_length(v_digits) >= 4 and strpos(coalesce(p.phone, ''), v_digits) > 0
        when strpos(v_q, '@') > 0 then strpos(lower(u.email), v_q) > 0
        else strpos(lower(p.full_name), v_q) > 0
      end
    order by p.created_at desc
    limit 20;
end $$;

-- Clear the account's phone and send them to /complete-profile. Only after the real owner was
-- confirmed by a call. Errors: not_authorized, reason_required, account_not_found, no_phone.
create or replace function public.release_phone(p_user_id uuid, p_reason text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_phone  text;
begin
  if not private.is_system_admin() then raise exception 'not_authorized' using errcode = '42501'; end if;
  if v_reason is null or char_length(v_reason) < 5 then raise exception 'reason_required'; end if;
  select phone into v_phone from public.profiles where user_id = p_user_id and deleted_at is null for update;
  if not found then raise exception 'account_not_found'; end if;
  if v_phone is null then raise exception 'no_phone'; end if;
  update public.profiles set phone = null, phone_required = true where user_id = p_user_id;
  update public.phone_change_requests set status = 'cancelled', note = 'Phone released by staff'
  where user_id = p_user_id and status = 'pending';
  perform private.write_audit('release_phone', 'profiles', p_user_id::text,
    jsonb_build_object('phone', v_phone), jsonb_build_object('phone', null, 'phone_required', true), left(v_reason, 500));
  return v_phone;
end $$;

revoke execute on function public.admin_find_accounts(text), public.release_phone(uuid, text) from public, anon;
grant execute on function public.admin_find_accounts(text), public.release_phone(uuid, text) to authenticated;
