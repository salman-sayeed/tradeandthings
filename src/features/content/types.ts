import type { ContentSlug } from "@/config/content-pages";
import type { Block } from "./markdown";

/** Props contract for the content template (docs/layouts/CONTENT.md section 1). */
export type ContentPageData = {
  slug: ContentSlug;
  title: string;
  blocks: Block[];
  /** "22 Oct 2026" */
  updatedLabel: string;
};

/** Contact page lines from config/site.ts (CONTENT.md section 4). */
export type ContactLine = {
  kind: "phone" | "whatsapp" | "email" | "address";
  label: string;
  value: string;
  href: string | null;
};
