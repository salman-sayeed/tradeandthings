import type { Metadata } from "next";
import Link from "next/link";
import { TrackOrderPage } from "@/features/orders/components/TrackOrderPage";

// Not indexed, never cached (TRACK-ORDER.md section 1). The lookup runs in the browser.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Track order", robots: { index: false, follow: false } };

export default function TrackOrder() {
  return (
    <div className="container-page flex flex-col gap-4 py-4 pb-12">
      <nav aria-label="Breadcrumb" className="text-sm text-text-muted">
        <Link href="/" className="hover:underline">Home</Link> <span aria-hidden>›</span> <span aria-current="page">Track order</span>
      </nav>
      <TrackOrderPage />
    </div>
  );
}
