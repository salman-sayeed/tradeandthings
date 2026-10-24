// Product image URLs must point into our own bucket (docs/SPEC.md section 12). Pure functions:
// the Zod schema, the server actions and the unit tests share them. admin_save_product checks
// the same rules in the database.

export const IMAGE_BUCKET = "product-images";
/** Home content images (hero slides, home cards, brand logos), stored under content/<random>/. */
export const CONTENT_FILES = ["hero-desktop", "hero-mobile", "card", "logo"] as const;
export type ContentFile = (typeof CONTENT_FILES)[number];
/** The smaller hero widths for srcset, made in the same upload folder as hero-desktop / hero-mobile. */
export const HERO_SMALL_FILES = { "hero-desktop": "hero-desktop-1280", "hero-mobile": "hero-mobile-720" } as const;
export type HeroSmallFile = (typeof HERO_SMALL_FILES)[keyof typeof HERO_SMALL_FILES];
export type ImageFile = "400" | "800" | "1200" | "full" | ContentFile | HeroSmallFile;

// The paths the upload step creates (same pattern as private.product_image_path_ok).
const PATH = /^(products\/[a-z0-9-]{8,64}\/(400|800|1200)|size-charts\/[a-z0-9-]{8,64}\/full|content\/[a-z0-9-]{8,64}\/(hero-desktop|hero-desktop-1280|hero-mobile|hero-mobile-720|card|logo))\.webp$/;

/** Public URL prefix of the bucket for a Supabase project URL. */
export function imageUrlPrefix(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${IMAGE_BUCKET}/`;
}

/** Storage path of a URL in our bucket, or null for anything else (another host, another bucket). */
export function storagePathOf(url: string, prefix: string): string | null {
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}

/** True when the URL is the expected file (400, 800, 1200, full or a content kind) of an upload in our bucket. */
export function isOwnImageUrl(url: string, prefix: string, file: ImageFile): boolean {
  const path = storagePathOf(url, prefix);
  return path !== null && PATH.test(path) && path.endsWith(`/${file}.webp`);
}

/** The three sizes of one image come from one upload folder. */
export function sameUpload(...urls: string[]): boolean {
  return new Set(urls.map((u) => u.slice(0, u.lastIndexOf("/")))).size === 1;
}
