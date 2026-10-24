import Link from "next/link";
import { siteConfig } from "@/config/site";

// Files in public/brand. Width and height match the file's ratio (logo 474 x 180, tagline
// 509 x 240), so nothing shifts. Plain <img>: no image optimization (CLAUDE.md rule 1).
const SIZES = {
  header: { file: "logo", width: 105, height: 40, className: "h-10 w-auto" },
  compact: { file: "logo", width: 84, height: 32, className: "h-8 w-auto" },
  footer: { file: "logo-tagline", width: 136, height: 64, className: "h-16 w-auto" },
} as const;

type LogoProps = {
  /** header: desktop main bar; compact: mobile header, drawer, admin; footer: with tagline */
  size: keyof typeof SIZES;
  /** In the navbar: show the light file when header[data-navbar-text="light"] (CSS only) */
  followsNavbar?: boolean;
  /** Above the fold (navbar): fetchpriority high */
  priority?: boolean;
  href?: string;
  className?: string;
};

export function Logo({ size, followsNavbar = false, priority = false, href = "/", className = "" }: LogoProps) {
  const { file, width, height, className: sizeClass } = SIZES[size];
  const img = (src: string, extra: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={siteConfig.name}
      width={width}
      height={height}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={`${sizeClass} ${extra}`}
    />
  );
  return (
    <Link href={href} className={`inline-flex min-h-11 shrink-0 items-center ${className}`}>
      {img(`/brand/${file}.png`, followsNavbar ? "[header[data-navbar-text=light]_&]:hidden" : "")}
      {followsNavbar ? img(`/brand/${file}-light.png`, "hidden [header[data-navbar-text=light]_&]:block") : null}
    </Link>
  );
}
