// Browser-side image preparation for the upload screen (docs/SPEC.md section 12,
// docs/DESIGN-TOKENS.md section 5). No JSX; call only from client components.

import type { ContentFile } from "./image-url";

export const PRODUCT_WIDTHS = [400, 800, 1200] as const;
const RATIO = 5 / 4; // height / width (4:5 portrait)
const MAX_BYTES = 180 * 1024; // "about 180 KB" for the 1200 px product image
const SIZE_CHART_MAX_BYTES = 200 * 1024;
const MAX_SOURCE_BYTES = 25 * 1024 * 1024; // refuse huge sources before decoding them
const QUALITIES = [0.82, 0.75, 0.68, 0.6, 0.52];

export class ImageError extends Error {}

function canvas(width: number, height: number) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}

function toWebp(c: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((blob) => {
      // Safari before 17 silently returns PNG for an unsupported type.
      if (!blob || blob.type !== "image/webp") reject(new ImageError("This browser cannot make WebP images. Use Chrome, Edge or Firefox."));
      else resolve(blob);
    }, "image/webp", quality),
  );
}

/** Highest quality that fits under the limit, or an error when even the lowest does not. */
async function encode(c: HTMLCanvasElement, maxBytes: number): Promise<Blob> {
  for (const q of QUALITIES) {
    const blob = await toWebp(c, q);
    if (blob.size <= maxBytes) return blob;
  }
  throw new ImageError(`The image is too detailed to fit ${Math.round(maxBytes / 1024)} KB. Simplify the background and try again.`);
}

async function decode(file: File): Promise<ImageBitmap> {
  if (!file.type.startsWith("image/")) throw new ImageError(`${file.name} is not an image.`);
  if (file.size > MAX_SOURCE_BYTES) throw new ImageError(`${file.name} is over 25 MB.`);
  try {
    return await createImageBitmap(file);
  } catch {
    throw new ImageError(`${file.name} could not be read.`);
  }
}

export type PreparedProductImage = { files: { width: number; blob: Blob }[]; blurDataUrl: string };

/**
 * Centre-crops to 4:5 and makes 400x500, 800x1000 and 1200x1500 WebP files plus a tiny blur
 * placeholder. Sources smaller than 1200 px wide (after the crop) are refused, never upscaled.
 */
export async function prepareProductImage(file: File): Promise<PreparedProductImage> {
  const bitmap = await decode(file);
  try {
    // Largest 4:5 area in the middle of the source.
    const cropW = Math.min(bitmap.width, Math.floor(bitmap.height / RATIO));
    const cropH = Math.round(cropW * RATIO);
    if (cropW < 1200) throw new ImageError(`${file.name} is too small: product images need at least 1200 x 1500 px.`);
    const sx = Math.floor((bitmap.width - cropW) / 2);
    const sy = Math.floor((bitmap.height - cropH) / 2);

    const files = [];
    for (const width of PRODUCT_WIDTHS) {
      const c = canvas(width, Math.round(width * RATIO));
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, sx, sy, cropW, cropH, 0, 0, c.width, c.height);
      files.push({ width, blob: await encode(c, MAX_BYTES) });
    }

    const tiny = canvas(12, 15);
    tiny.getContext("2d")!.drawImage(bitmap, sx, sy, cropW, cropH, 0, 0, 12, 15);
    return { files, blurDataUrl: tiny.toDataURL("image/webp", 0.5) };
  } finally {
    bitmap.close();
  }
}

/** Size chart override: keeps its own ratio, at most 1200 px wide, about 200 KB. */
export async function prepareSizeChart(file: File): Promise<Blob> {
  const bitmap = await decode(file);
  try {
    const width = Math.min(1200, bitmap.width);
    const c = canvas(width, Math.round((bitmap.height * width) / bitmap.width));
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, c.width, c.height);
    return await encode(c, SIZE_CHART_MAX_BYTES);
  } finally {
    bitmap.close();
  }
}

type ContentSpec = { width: number; height: number | null; maxBytes: number; name: string };

/** Home content images (DESIGN-TOKENS.md section 5). height null = keep the logo's own ratio. */
export const CONTENT_SPECS: Record<ContentFile, ContentSpec> = {
  "hero-desktop": { width: 1920, height: 900, maxBytes: 200 * 1024, name: "Desktop hero images" },
  "hero-mobile": { width: 900, height: 1125, maxBytes: 100 * 1024, name: "Mobile hero images" },
  card: { width: 600, height: 600, maxBytes: 40 * 1024, name: "Category card images" },
  logo: { width: 300, height: 120, maxBytes: 10 * 1024, name: "Brand logos" },
};

/**
 * Hero slides and home cards: centre-cropped to their ratio at the design size; smaller sources
 * are refused, never upscaled. Logos keep their ratio and transparency, fitted into 300 x 120.
 */
export async function prepareContentImage(file: File, kind: ContentFile): Promise<Blob> {
  const spec = CONTENT_SPECS[kind];
  const bitmap = await decode(file);
  try {
    let c: HTMLCanvasElement;
    if (kind === "logo") {
      const scale = Math.min(1, spec.width / bitmap.width, spec.height! / bitmap.height);
      c = canvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, 0, 0, c.width, c.height);
    } else {
      const ratio = spec.height! / spec.width;
      const cropW = Math.min(bitmap.width, Math.floor(bitmap.height / ratio));
      const cropH = Math.round(cropW * ratio);
      if (cropW < spec.width) throw new ImageError(`${file.name} is too small: ${spec.name.toLowerCase()} need at least ${spec.width} x ${spec.height} px.`);
      c = canvas(spec.width, spec.height!);
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, Math.floor((bitmap.width - cropW) / 2), Math.floor((bitmap.height - cropH) / 2), cropW, cropH, 0, 0, c.width, c.height);
    }
    return await encode(c, spec.maxBytes);
  } finally {
    bitmap.close();
  }
}
