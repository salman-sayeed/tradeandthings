import { ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { buttonClass } from "@/features/admin/components/classes";
import { PageHeader } from "@/features/admin/components/PageHeader";
import { StatusBadge } from "@/features/admin/components/StatusBadge";
import { TimeAgo } from "@/features/admin/components/TimeAgo";
import { ContentPageForm } from "@/features/admin/content/components/ContentPageForm";
import { saveContentPage } from "@/features/admin/content/server/page-actions";
import { getContentPages } from "@/features/admin/content/server/page-queries";
import { requireStaff } from "@/features/admin/server/session";
import { publicEnv } from "@/lib/env";

export const metadata = { title: "Edit content page" };

type Props = { params: Promise<{ slug: string }> };

// One content page (docs/layouts/CONTENT.md, ADMIN-UI.md 4): title, Markdown text, Published.
// Saves show on the shop right away (cache tag content).
export default async function AdminContentPageEdit({ params }: Props) {
  await requireStaff();
  const { slug } = await params;
  const row = (await getContentPages()).find((p) => p.slug === slug);
  if (!row) notFound();
  const page = row.page;
  return (
    <>
      <PageHeader
        title={page?.title ?? row.label}
        breadcrumbs={[{ href: "/admin/settings", label: "Settings" }, { href: "/admin/settings?tab=content", label: "Content pages" }]}
        badges={!page ? <StatusBadge tone="warning" label="Not written" /> : page.published ? <StatusBadge tone="success" label="Live" /> : <StatusBadge label="Draft" />}
        help={page ? <>Last saved <TimeAgo iso={page.updatedAt} /></> : "Not saved yet: the shop shows “page not found”."}
      >
        <a href={new URL(`/${row.slug}`, publicEnv.NEXT_PUBLIC_SITE_URL).toString()} target="_blank" rel="noreferrer" className={buttonClass}>
          <ExternalLink aria-hidden size={16} /> View on the shop
        </a>
      </PageHeader>
      <ContentPageForm row={row} save={saveContentPage} help={
        <>
          <p><code>## Heading</code>, <code>### Smaller heading</code>, <code>- list item</code>, <code>1. numbered item</code>,{" "}
            <code>**bold**</code>, <code>*italic*</code>, <code>[link text](/contact)</code>.</p>
          <p className="mt-2">Links must start with /, https://, mailto: or tel:. A blank line starts a new paragraph. HTML is shown as plain text. For the FAQ, write each question as a <code>###</code> heading.</p>
        </>
      } />
    </>
  );
}
