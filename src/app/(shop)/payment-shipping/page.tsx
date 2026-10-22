import { ContentPage } from "@/features/content/components/ContentPage";
import { contentMetadata, loadContentPage } from "@/features/content/server/contentRoute";

// Payment & Shipping (docs/layouts/CONTENT.md). ISR, tag content; 404 until an Admin publishes it.
export const revalidate = 300;

export const generateMetadata = () => contentMetadata("payment-shipping");

export default async function PaymentShippingPage() {
  return <ContentPage page={await loadContentPage("payment-shipping")} />;
}
