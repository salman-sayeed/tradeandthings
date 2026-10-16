-- Admin orders area (docs/ADMIN.md sections 4.1 to 4.5): new-order push alerts, customer
-- figures for the order and customer screens, and audit rows for the two staff notes.

-- ---------------------------------------------------------------------------
-- Web Push devices (ADMIN.md 4.2). One row per browser that turned order alerts on.
-- The server (service role) reads them to send and deletes dead ones (404 / 410).
-- ---------------------------------------------------------------------------
create table public.push_subscriptions (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references public.staff (user_id) on delete cascade,
  endpoint        text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh          text not null check (char_length(p256dh) between 20 and 200),
  auth            text not null check (char_length(auth) between 8 and 100),
  user_agent      text check (char_length(user_agent) <= 300),
  created_at      timestamptz not null default now(),
  last_success_at timestamptz
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;

-- Staff see and remove only their own devices; saving goes through the function below so a
-- browser that another staff member used before moves to the person turning alerts on now.
create policy push_own_read on public.push_subscriptions for select to authenticated
  using (user_id = auth.uid() and private.is_admin());
create policy push_own_delete on public.push_subscriptions for delete to authenticated
  using (user_id = auth.uid() and private.is_admin());

create or replace function public.save_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
        user_agent = excluded.user_agent, created_at = now(), last_success_at = null;
end $$;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Customer figures (order customer box, /admin/customers). security_invoker: the caller's
-- RLS applies, so only admins see rows. Total spent counts delivered orders only.
-- ---------------------------------------------------------------------------
create view public.customer_stats with (security_invoker = true) as
select
  c.id, c.phone, c.full_name, c.email, c.note, c.first_order_at, c.last_order_at,
  count(o.id)::int                                                    as orders,
  coalesce(sum(o.total) filter (where o.status = 'delivered'), 0)::int as total_spent,
  count(o.id) filter (where o.status = 'delivered')::int              as delivered,
  count(o.id) filter (where o.status = 'cancelled')::int              as cancelled,
  count(o.id) filter (where o.status = 'returned')::int               as returned,
  exists (select 1 from public.blocked_contacts b where b.kind = 'phone' and b.value = c.phone) as blocked
from public.customers c
left join public.orders o on o.customer_id = c.id
group by c.id;
revoke all on public.customer_stats from anon;
grant select on public.customer_stats to authenticated;

-- ---------------------------------------------------------------------------
-- Audit the staff notes (ADMIN.md section 1: every write is in the audit log). Only when the
-- note changes, so place_order's customer upserts and status changes add no rows here.
-- ---------------------------------------------------------------------------
create trigger orders_note_audit after update of admin_note on public.orders
  for each row when (old.admin_note is distinct from new.admin_note)
  execute function private.audit_row();
create trigger customers_note_audit after update of note on public.customers
  for each row when (old.note is distinct from new.note)
  execute function private.audit_row();

