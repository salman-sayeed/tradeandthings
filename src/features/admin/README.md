# admin
Implements: docs/ADMIN.md (section 2: staff login and protection; 4.2 products in `products/`, see its README)
Routes: (panel) group with AdminNav: /admin (dashboard/), /admin/orders (orders/), /admin/customers (customers/), /admin/blocklist (blocklist/), /admin/products (products/), /admin/stock (stock/); outside it /admin/login, /admin/login/verify. Alerts: alerts/
Components: AdminNav (server, with the live Orders badge), PageHeader, Pager (server); NoteForm, CopyButton (client); FormMessage shared by admin screens; useActionForm (client hook: keeps input when a save fails); classes.ts shared form classes; LoginForm (client) email, password with eye, Turnstile; Turnstile (client) explicit widget; CodeForm (client) 6-digit code; EnrolInstructions (server) QR + key; SignOutButton (server)
Server: access.ts -> pure rules: aal2, staff role, token issued after the last forced logout (no time limit), safe `next` path (unit-tested)
Server: session.ts -> requireStaff(role?) for EVERY admin page and action; requirePasswordStep() for the 2FA step only
Server: login.ts -> actions logIn, verifyCode, signOut (lockout, Turnstile, audit via record_staff_login)
Server: login-flow.ts -> pure order of the password step: lock, Turnstile (failure not recorded), password, staff (unit-tested)
Server: mfa.ts -> which 2FA step to show; enrols a TOTP factor on first login
Server: staff.ts -> System Admin actions logOutStaff(userId), logOutAllStaff() (rpc log_out_staff / log_out_all_staff; Staff screen not built yet)
Server: turnstile.ts -> Cloudflare siteverify
Cache tags: none (admin is dynamic and no-store)
Gotchas: src/proxy.ts only redirects; requireStaff() is the real check, and guard-coverage.test.ts fails if a page or "use server" export skips it.
Gotchas: lockout counts failures per email AND per IP; locally every attempt is IP ::1, so 5 failures lock the whole machine for 15 min.
