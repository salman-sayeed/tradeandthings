import { z } from "zod";

// Audit log filters in the URL (docs/ADMIN.md 4.13).

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined);

export const auditQuerySchema = z.object({
  person: z.string().trim().max(254).catch(""),
  action: z.string().regex(/^[a-z_]{0,40}$/).catch(""),
  from: date,
  to: date,
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type AuditQuery = z.infer<typeof auditQuerySchema>;
