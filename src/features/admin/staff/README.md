# admin/staff
Implements: docs/ADMIN.md 4.12 (System Admin only)
Routes: /admin/users (404 for Admins); the email link step is /admin/login/set-password (server/login.ts acceptEmailLink) and passwords are set at /admin/password
Components: InviteForm, StaffList (per person: log out, reset link, reset 2FA, deactivate or reactivate) (server)
Server: queries.ts -> listStaff (2FA from staff_mfa_status); actions.ts -> inviteAdmin, sendPasswordReset, setStaffActive, resetStaffTwoFactor, logOutStaff, logOutAllStaff
Other: schemas.ts -> invite, new password (12+), email link token
Cache tags: none
Gotchas: inviteAdmin is the only service-client use here (Auth admin API); the staff rows are written with the System Admin's own session, so the audit triggers name them.
Gotchas: the emails need the templates in supabase/templates (config.toml locally, the dashboard in production); the default templates do not carry the token hash.
