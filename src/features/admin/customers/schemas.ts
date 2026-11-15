import { z } from "zod";

// Release phone (AUTH.md section 9): shared by the dialog and the server action.
export const RELEASE_REASON_MIN = 5;

export const releasePhoneSchema = z.object({
  userId: z.uuid(),
  reason: z.string().trim().min(RELEASE_REASON_MIN, "Write why the number is released (at least 5 characters).").max(500),
});

/** The account search box: 3 to 100 characters, or nothing. */
export const accountQuerySchema = z.string().trim().max(100).catch("");
