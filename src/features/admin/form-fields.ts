import { z } from "zod";

// Zod pieces for plain HTML admin forms read with Object.fromEntries(formData) (ADMIN.md
// section 1). Shared by the settings screens' schemas; pure, unit-tested.

export const formId = z.coerce.number().int().positive();

/** A checkbox: present ("on") is true, missing is false. */
export const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

/** Trimmed text; empty becomes null. */
export const optionalText = (max: number) =>
  z.string().trim().max(max, `At most ${max} characters`).transform((v) => v || null);

/** Whole number from an input; empty becomes null. */
export const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : v),
    z.coerce.number({ error: "Enter a whole number" }).int("Enter a whole number").min(min, `At least ${min}`).max(max, `At most ${max}`).nullable(),
  );

export const requiredInt = (min: number, max: number) =>
  z.coerce.number({ error: "Enter a whole number" }).int("Enter a whole number").min(min, `At least ${min}`).max(max, `At most ${max}`);

export const sortOrder = requiredInt(0, 9999);

/** URL slug, the same rule as the database checks. */
export const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and single hyphens");

/** The first problem, as one line for the form message. */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  return issue?.message ?? "Check the fields.";
}

/** An up or down press on a reorder button (ReorderButtons, reorder.ts). */
export const moveSchema = z.object({ id: z.coerce.number().int().positive(), direction: z.enum(["up", "down"]) });
