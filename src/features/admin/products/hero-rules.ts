// Hero upload rules (docs/DESIGN-TOKENS.md section 5, LANDING.md section 2). Pure functions: the
// browser upload step and the unit tests share them. Hero images keep their own ratio (no crop);
// the shop frames them with object-position from the focal point.

export type HeroKind = "hero-desktop" | "hero-mobile";

type HeroSpec = {
  label: string;
  /** Recommended source size */
  width: number;
  height: number;
  /** Narrower sources are refused */
  minWidth: number;
  orientation: "landscape" | "portrait";
  /** Output widths, largest first, with their file size limits */
  widths: readonly [{ width: number; maxBytes: number }, { width: number; maxBytes: number }];
};

export const HERO_SPECS: Record<HeroKind, HeroSpec> = {
  "hero-desktop": {
    label: "desktop",
    width: 1920,
    height: 1080,
    minWidth: 1600,
    orientation: "landscape",
    widths: [{ width: 1920, maxBytes: 250 * 1024 }, { width: 1280, maxBytes: 130 * 1024 }],
  },
  "hero-mobile": {
    label: "mobile",
    width: 1080,
    height: 1920,
    minWidth: 900,
    orientation: "portrait",
    widths: [{ width: 1080, maxBytes: 150 * 1024 }, { width: 720, maxBytes: 80 * 1024 }],
  },
};

export type HeroSizeCheck = { ok: false; error: string } | { ok: true; warning: string | null };

/** Orientation, minimum and recommended size of a decoded source (EXIF orientation already applied). */
export function checkHeroSize(kind: HeroKind, width: number, height: number): HeroSizeCheck {
  const spec = HERO_SPECS[kind];
  const got = `Got ${width} x ${height} px`;
  if (spec.orientation === "landscape" && width <= height) {
    return { ok: false, error: width === height
      ? `${got}; a square photo does not fit. The desktop image must be landscape (wider than tall), ideally ${spec.width} x ${spec.height} px.`
      : `${got}. This looks like a portrait photo; use it as the mobile image. The desktop image must be landscape.` };
  }
  if (spec.orientation === "portrait" && height <= width) {
    return { ok: false, error: width === height
      ? `${got}; a square photo does not fit. The mobile image must be portrait (taller than wide), ideally ${spec.width} x ${spec.height} px.`
      : `${got}. This looks like a landscape photo; use it as the desktop image. The mobile image must be portrait.` };
  }
  if (width < spec.minWidth) {
    return { ok: false, error: `${got}; ${spec.label} needs at least ${spec.minWidth} px wide (${spec.width} x ${spec.height} px recommended).` };
  }
  if (width < spec.width) {
    return { ok: true, warning: `${got}; saved, but ${spec.width} x ${spec.height} px is recommended. It may look soft on large screens.` };
  }
  return { ok: true, warning: null };
}

/** Output sizes: the source ratio kept, resized down to each width, never up. */
export function heroOutputSizes(kind: HeroKind, width: number, height: number) {
  return HERO_SPECS[kind].widths.map((w) => {
    const outW = Math.min(w.width, width);
    return { width: outW, height: Math.max(1, Math.round((height * outW) / width)), maxBytes: w.maxBytes };
  });
}
