# admin/audit
Implements: docs/ADMIN.md 4.13 (System Admin only, read only)
Routes: /admin/audit (?person= email, ?action=, ?from=, ?to= Dhaka dates, ?page=)
Components: AuditFilters, AuditList (server; each entry opens to show changed fields)
Server: queries.ts -> listAudit, listStaffEmails
Other: changes.ts -> changedFields(old, new) without timestamps, ACTION_LABELS (unit-tested)
Cache tags: none
Gotchas: logins are recorded under the typed email, so the person filter takes any email. RLS lets only a System Admin read audit_log.
