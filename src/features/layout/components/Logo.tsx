import Link from "next/link";
import { siteConfig } from "@/config/site";

/**
 * Text logo until the owner delivers logo files (SPEC section 18). Fixed size: no layout shift.
 * It takes the navbar's text colour (dark, or light over a dark hero). An image logo must do the
 * same: an inline SVG with fill="currentColor", or a light file shown when
 * header[data-navbar-text="light"].
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex min-h-11 items-center text-lg font-bold whitespace-nowrap ${className}`}>
      {siteConfig.name}
    </Link>
  );
}
