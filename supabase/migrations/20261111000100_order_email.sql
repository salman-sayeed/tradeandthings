-- Order confirmation email (decided Nov 11, SPEC section 16): sent through the Brevo HTTP API
-- after place_order, only when the customer gave an email. The server records the outcome here
-- so staff see it on the order screen. Customers never read or write these columns (orders has
-- no shopper policy, and get_customer_order does not return them).
alter table public.orders
  add column confirmation_email_status text check (confirmation_email_status in ('sent','failed','skipped')),
  add column confirmation_email_at     timestamptz;

-- Records the outcome of the confirmation email. Server only (service_role): orders change only
-- through functions, and this one touches nothing but the two email columns.
create or replace function public.record_order_email(p_order_number text, p_status text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_status is null or p_status not in ('sent','failed','skipped') then
    raise exception 'invalid_email_status';
  end if;
  update public.orders
     set confirmation_email_status = p_status, confirmation_email_at = now()
   where order_number = p_order_number;
  if not found then raise exception 'order_not_found'; end if;
end $$;
revoke execute on function public.record_order_email(text, text) from public, anon, authenticated;
grant execute on function public.record_order_email(text, text) to service_role;

-- Owner's switch for the email (Settings > General). Not public: the shop never needs it.
insert into public.settings (key, value, description, is_public) values
  ('email.order_confirmation_enabled', 'true',
   'Send an order confirmation email to customers who gave an email', false)
on conflict (key) do nothing;
