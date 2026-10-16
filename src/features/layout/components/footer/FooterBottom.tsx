import { siteConfig } from "@/config/site";

/** Divider, copyright (year from config, not computed) and credit. */
export function FooterBottom() {
  return (
    <div className="mt-10 flex flex-col gap-1 border-t border-border pt-6 pb-20 text-center text-sm text-text-muted lg:flex-row lg:justify-between lg:pb-6 lg:text-left">
      <p>© {siteConfig.copyrightYear} {siteConfig.name}</p>
      <p>{siteConfig.credit}</p>
    </div>
  );
}
