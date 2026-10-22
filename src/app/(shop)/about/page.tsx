import { ContentPage } from "@/features/content/components/ContentPage";
import { contentMetadata, loadContentPage } from "@/features/content/server/contentRoute";

// About Us (docs/layouts/CONTENT.md). ISR, tag content; 404 until an Admin publishes it.
export const revalidate = 300;

export const generateMetadata = () => contentMetadata("about");

export default async function AboutPage() {
  return <ContentPage page={await loadContentPage("about")} />;
}
