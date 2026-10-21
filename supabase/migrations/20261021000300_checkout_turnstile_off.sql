-- Decided Oct 21 (SPEC section 6, CHECKOUT.md section 9): Turnstile guards the admin login
-- only. At checkout it is off by default; staff can switch it on from Settings if bots appear.
update public.settings
set value = 'false',
    description = 'Bot check (Turnstile) at checkout. Off by default; needs the Turnstile keys in the shop project'
where key = 'checkout.turnstile_enabled';
