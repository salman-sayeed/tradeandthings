import { focalToObjectPosition, type FocalPoint } from "@/lib/focal-point";

type Frame = {
  label: string;
  /** Screen width / height */
  screen: number;
};

type Props = { src: string; focal: FocalPoint; device: "desktop" | "mobile" };

const FRAMES: Record<Props["device"], Frame[]> = {
  desktop: [
    { label: "Laptop 16:10", screen: 16 / 10 },
    { label: "Wide 21:9", screen: 21 / 9 },
    { label: "Tablet 4:3", screen: 4 / 3 },
  ],
  mobile: [{ label: "Phone 9:19.5", screen: 9 / 19.5 }],
};
/**
 * From 768 px the live hero is never taller than a 16:9 image at full width (LANDING.md section
 * 2), so on screens taller than 16:9 it is shorter than the screen. Phones: always full screen.
 */
const CAP_RATIO = { desktop: 16 / 9, mobile: null };

/**
 * What the live hero shows on each screen shape: object-fit cover with the same object-position
 * as the shop. The grey part under a capped hero is where the page continues.
 */
export function HeroCropPreview({ src, focal, device }: Props) {
  const position = focalToObjectPosition(focal);
  const frames = FRAMES[device];
  const capRatio = CAP_RATIO[device];
  return (
    <div className="flex flex-wrap items-end justify-center gap-3">
      {frames.map((frame) => {
        const heroShare = capRatio ? Math.min(1, frame.screen / capRatio) : 1;
        const portrait = frame.screen < 1;
        return (
          <figure key={frame.label} className="flex flex-col items-center gap-1">
            <div
              className={`flex flex-col overflow-hidden border-2 border-text bg-bg-subtle ${portrait ? "w-24 rounded-lg" : "w-36 rounded-sm"}`}
              style={{ aspectRatio: frame.screen }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an uploaded file */}
              <img src={src} alt="" className="w-full shrink-0 object-cover" style={{ height: `${heroShare * 100}%`, objectPosition: position }} />
            </div>
            <figcaption className="text-xs text-text-muted">{frame.label}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}
