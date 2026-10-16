import { footerInformation, footerPolicies } from "../links";
import { getNavCategories } from "../server/getNavCategories";
import { FooterBottom } from "./footer/FooterBottom";
import { FooterBrand } from "./footer/FooterBrand";
import { FooterLinkColumn } from "./footer/FooterLinkColumn";

/** Site footer (FOOTER.md). Server only, no client JavaScript. Shop By comes from the category tree. */
export async function Footer() {
  const categories = await getNavCategories();
  const shopBy = categories.map((c) => ({ name: c.name, href: c.href }));
  return (
    <footer className="mt-[var(--section-gap)] bg-bg-subtle pt-10">
      <div className="container-page">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:gap-10">
          <div className="col-span-2 lg:col-span-1">
            <FooterBrand />
          </div>
          <FooterLinkColumn title="Information" links={footerInformation} />
          {shopBy.length > 0 ? <FooterLinkColumn title="Shop By" links={shopBy} /> : null}
          <div className="col-span-2 lg:col-span-1">
            <FooterLinkColumn title="Consumer Policy" links={footerPolicies} />
          </div>
        </div>
        <FooterBottom />
      </div>
    </footer>
  );
}
