import { ContentPage } from "@/features/content/components/ContentPage";
import { contentMetadata, loadContentPage } from "@/features/content/server/contentRoute";

// Privacy Policy (docs/layouts/CONTENT.md). ISR, tag content; 404 until an Admin publishes it.
export const revalidate = 300;

export const generateMetadata = () => contentMetadata("privacy");

export default async function PrivacyPage() {
  return <ContentPage page={await loadContentPage("privacy")} />;
}
