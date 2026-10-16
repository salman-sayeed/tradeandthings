import { z } from "zod";
import { checkbox, formId, optionalText, slug, sortOrder } from "../form-fields";
import { ownImageUrl } from "../products/schemas";

// Categories, size sets and filters (docs/ADMIN.md 4.8, CATEGORY-LISTING.md 11, SKU.md 5).
// The database checks the reserved slugs, the two levels, and locks a code once products use it.

const name = z.string().trim().min(2, "Name: at least 2 characters").max(60);
const groupLabel = optionalText(40);

/** SKU code: 2 letters for a top-level category, 3 for a subcategory (SKU.md 5.1, 5.2). */
const code = z.string().trim().toUpperCase().regex(/^[A-Z]{2,3}$/, "Code: 2 letters (top level) or 3 letters (subcategory)");

export const createCategorySchema = z
  .object({
    parentId: z.preprocess((v) => (v === "" ? null : v), formId.nullable()),
    name,
    slug,
    code,
    sortOrder,
    groupLabel,
  })
  .refine((c) => c.code.length === (c.parentId === null ? 2 : 3), {
    path: ["code"],
    message: "Top-level codes have 2 letters, subcategory codes 3",
  });

export const updateCategorySchema = z.object({
  id: formId,
  name,
  slug,
  // Missing when the code is locked (products use it); the database refuses a change anyway.
  code: code.optional(),
  sortOrder,
  groupLabel,
  intro: optionalText(240),
  seoTitle: optionalText(70),
  sizeChartUrl: z.preprocess((v) => (v === "" ? null : v), ownImageUrl("full").nullable()),
  active: checkbox,
});

export const sizeSetsSchema = z
  .object({ categoryId: formId, sizeSets: z.array(z.string().regex(/^[A-Z]{2,10}$/)).max(10), defaultSet: z.string().optional() })
  .refine((s) => s.sizeSets.length > 0, { path: ["sizeSets"], message: "Tick at least one size set" });

export const filterGroupSchema = z.object({
  id: formId.optional(),
  categoryId: formId,
  name: z.string().trim().min(2, "Name: at least 2 characters").max(40),
  slug,
  sortOrder,
});

export const filterOptionSchema = z.object({
  id: formId.optional(),
  groupId: formId,
  label: z.string().trim().min(1, "Enter a label").max(40),
  slug,
  sortOrder,
});

export const deleteSchema = z.object({ id: formId });
