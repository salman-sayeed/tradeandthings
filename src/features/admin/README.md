# admin
Implements: docs/ADMIN.md (section 1: panel layout; section 2: staff login and protection). Each area has its own folder and README.
Routes: (panel) group in AdminShell: /admin (dashboard/), orders/, customers/, blocklist/, products/, stock/, categories/, home and content pages (content/), delivery/, coupons/, payments/, settings/, users (staff/), audit/, /admin/password; outside it /admin/login, /admin/login/verify, /admin/login/set-password. Alerts: alerts/
Components: AdminShell (server) sidebar from 1024 px, else AdminMobileMenu (client: top bar, badge on the menu button, Dialog drawer that closes on a link tap); AdminMenuPanel (server) logo, links, name and Log out; AdminNavLinks (client) groups with aria-current
Components: ActionForm (client) form around a server action: keeps input on error, message line, resetOnSave remounts the fields; DeleteButton; ImageUploadField (client) one image through the product pipeline into a hidden input; PageHeader, Pager (server); NoteForm, CopyButton (client); FormMessage; useActionForm; classes.ts
Components: LoginForm (client) email, password with eye, Turnstile; Turnstile (client); CodeForm (client) 6-digit code; EnrolInstructions (server) QR + key; SignOutButton (server)
Other: nav.ts -> menu groups, System Admin group only for System Admins, current-link rule (unit-tested); form-fields.ts -> Zod pieces for FormData (unit-tested)
Server: access.ts -> pure rules: aal2, staff role, token issued after the last forced logout, safe `next` path (unit-tested)
Server: session.ts -> requireStaff(role?) for EVERY admin page and action; requirePasswordStep() for the 2FA step only
Server: login.ts -> actions logIn, verifyCode, acceptEmailLink (invite or reset link, then 2FA, then /admin/password), signOut
Server: login-flow.ts -> pure order of the password step (unit-tested); mfa.ts -> which 2FA step to show, TOTP enrolment; Turnstile check and client IP are shared: lib/turnstile.ts, lib/client-ip.ts, components/ui/Turnstile.tsx
Server: password.ts -> changePassword (own password); save.ts -> refreshAfterSave(tags), removeReplacedImages, dbErrorMessage for the settings screens
Cache tags: none for admin pages (dynamic, no-store); areas expire the shop's tags on save (see their READMEs)
Gotchas: src/proxy.ts only redirects; requireStaff() is the real check, and guard-coverage.test.ts fails if a page or "use server" export skips it. The panel layout reads the session only for the name and menu.
Gotchas: lockout counts failures per email AND per IP; locally every attempt is IP ::1, so 5 failures lock the whole machine for 15 min.
