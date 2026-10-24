// Focal point -> CSS object-position, shared by the shop hero and the admin crop preview so both
// frame an image the same way (LANDING.md section 2). x and y are percentages, 0-100, 50 = centre.

export type FocalPoint = { x: number; y: number };

export const FOCAL_CENTRE: FocalPoint = { x: 50, y: 50 };

/** Whole number in 0-100; anything that is not a number falls back to the centre. */
export function clampFocal(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 50;
}

/** "30% 20%": with object-fit cover, that point of the image stays in view. */
export function focalToObjectPosition({ x, y }: FocalPoint): string {
  return `${clampFocal(x)}% ${clampFocal(y)}%`;
}
