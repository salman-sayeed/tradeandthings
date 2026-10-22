import { PageHeader } from "@/features/admin/components/PageHeader";
import { ContentPageForm } from "@/features/admin/content/components/ContentPageForm";
import { saveContentPage } from "@/features/admin/content/server/page-actions";
import { getContentPages } from "@/features/admin/content/server/page-queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Content pages" };

// About, Terms, Privacy, Return & Refund, Payment & Shipping, FAQ (docs/layouts/CONTENT.md).
// Saves show on the shop right away (cache tag content).
export default async function AdminContentPagesPage() {
  await requireStaff();
  const rows = await getContentPages();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Content pages" />
      <div className="flex flex-col gap-1 text-sm text-text-muted">
        <p>A page that is not published, or not written yet, shows “page not found” on the shop.</p>
        <p>
          Formatting: <code>## Heading</code>, <code>### Smaller heading</code>, <code>- list item</code>, <code>1. numbered item</code>,{" "}
          <code>**bold**</code>, <code>*italic*</code>, <code>[link text](/contact)</code>. Links must start with /, https://, mailto: or tel:.
          A blank line starts a new paragraph. HTML is shown as plain text. For the FAQ, write each question as a <code>###</code> heading.
        </p>
      </div>
      {rows.map((row) => <ContentPageForm key={row.slug} row={row} save={saveContentPage} />)}
    </div>
  );
}
