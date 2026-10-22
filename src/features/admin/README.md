# admin
Implements: docs/ADMIN.md (section 1: panel layout; section 2: staff login and protection). Each area has its own folder and README.
Routes: (panel) group in AdminShell: /admin (dashboard/), orders/, customers/, blocklist/, products/, stock/, categories/, home (content/), settings/ (tabs: general, delivery/, payments/, coupons/, content pages content/), search, users (staff/), audit/, /admin/password; outside it /admin/login, /admin/login/verify, /admin/login/set-password. Alerts: alerts/
Implements also: docs/layouts/ADMIN-UI.md (shell, shared patterns)
Components: AdminShell (server) sidebar from 1024 px + AdminTopBar (menu drawer below 1024 px, SectionLabel, StaffMenu) inside OrderAlerts, Toast and Unsaved providers; AdminMenuPanel, AdminNavLinks (client, lucide icons by nav.ts key, aria-current)
Components: ActionForm (client) form around a server action: errors inline, success as a toast, confirm (ConfirmDialog), saveBar (SaveBar + unsaved guard), afterSave (close a panel); PageHeader, GlobalSearch (top bar, / and Ctrl/Cmd+K), CheckboxFilter, StatCard, Tabs (+activeTab, ActiveTabIntoView), FormTabs (one form in tabs), DataList (+BulkCheckbox), BulkBar, Toolbar (+AutoSubmit, FiltersToggle), Pager, EditPanel, FormSection, StatusBadge, EmptyState, MoreMenu/MenuButton, RowActionButton, ReorderButtons, TimeAgo, CopyButton; ImageUploadField, NoteForm, DeleteButton, FormMessage, useActionForm; classes.ts (buttons, inputs, cards)
Components: LoginForm (client) email, password with eye, Turnstile; Turnstile (client); CodeForm (client) 6-digit code; EnrolInstructions (server) QR + key; SignOutButton (server)
Other: reorder.ts -> moveInOrder for up/down, re-spacing 10, 20, 30 (unit-tested); nav.ts -> menu groups with icon keys, System Admin group only for System Admins, current-link rule, sectionFor (top bar label) (unit-tested); form-fields.ts -> Zod pieces for FormData (unit-tested)
Server: access.ts -> pure rules: aal2, staff role, token issued after the last forced logout, safe `next` path (unit-tested)
Server: session.ts -> requireStaff(role?) for EVERY admin page and action; requirePasswordStep() for the 2FA step only
Server: login.ts -> actions logIn, verifyCode, acceptEmailLink (invite or reset link, then 2FA, then /admin/password), signOut
Server: login-flow.ts -> pure order of the password step (unit-tested); mfa.ts -> which 2FA step to show, TOTP enrolment; Turnstile check and client IP are shared: lib/turnstile.ts, lib/client-ip.ts, components/ui/Turnstile.tsx
Server: password.ts -> changePassword (own password); save.ts -> refreshAfterSave(tags), removeReplacedImages, dbErrorMessage for the settings screens
Cache tags: none for admin pages (dynamic, no-store); areas expire the shop's tags on save (see their READMEs)
Gotchas: src/proxy.ts only redirects; requireStaff() is the real check, and guard-coverage.test.ts fails if a page or "use server" export skips it. The panel layout reads the session only for the name and menu.
Gotchas: lockout counts failures per email AND per IP; locally every attempt is IP ::1, so 5 failures lock the whole machine for 15 min.
Gotchas: UnsavedProvider catches in-app link clicks in the capture phase while a saveBar form is dirty; a list page's ?new= / ?edit= opens its EditPanel, closing replaces the URL.
