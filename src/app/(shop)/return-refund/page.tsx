import { ContentPage } from "@/features/content/components/ContentPage";
import { contentMetadata, loadContentPage } from "@/features/content/server/contentRoute";

// Return & Refund (docs/layouts/CONTENT.md). ISR, tag content; 404 until an Admin publishes it.
export const revalidate = 300;

export const generateMetadata = () => contentMetadata("return-refund");

export default async function ReturnRefundPage() {
  return <ContentPage page={await loadContentPage("return-refund")} />;
}
