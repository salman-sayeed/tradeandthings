import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderPage } from "@/features/orders/components/OrderPage";
import { normalizeOrderNumber } from "@/features/orders/schemas";

// Thin, dynamic, never indexed (TRACK-ORDER.md section 1). The order loads in the browser only
// after the number and phone are checked, so this page holds no order data.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

export default async function Order({ params }: PageProps<"/order/[number]">) {
  const { number: raw } = await params;
  const number = normalizeOrderNumber(decodeURIComponent(raw));
  if (!number) notFound();
  return (
    <div className="container-page flex flex-col gap-4 py-4 pb-12">
      <nav aria-label="Breadcrumb" className="text-sm text-text-muted">
        <Link href="/" className="hover:underline">Home</Link> <span aria-hidden>›</span> <span aria-current="page">Order {number}</span>
      </nav>
      <h1 className="sr-only">Order {number}</h1>
      <OrderPage number={number} />
    </div>
  );
}
