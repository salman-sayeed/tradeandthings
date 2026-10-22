import { ContentPage } from "@/features/content/components/ContentPage";
import { contentMetadata, loadContentPage } from "@/features/content/server/contentRoute";

// Terms and Conditions (docs/layouts/CONTENT.md). ISR, tag content; 404 until an Admin publishes it.
export const revalidate = 300;

export const generateMetadata = () => contentMetadata("terms");

export default async function TermsPage() {
  return <ContentPage page={await loadContentPage("terms")} />;
}
