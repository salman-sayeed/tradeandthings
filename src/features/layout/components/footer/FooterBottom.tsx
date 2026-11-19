import { siteConfig } from "@/config/site";

/** Divider, copyright (year from config, not computed) and credit. */
export function FooterBottom() {
  return (
    <div className="mt-10 flex flex-col gap-1 border-t border-border pt-6 pb-20 text-center text-sm text-text-muted lg:flex-row lg:justify-between lg:pb-6 lg:text-left">
      <p>© {siteConfig.copyrightYear} {siteConfig.name}</p>
      <p>
        {siteConfig.credit.text}{" "}
        <a
          href={siteConfig.credit.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-text underline-offset-4 hover:underline"
        >
          {siteConfig.credit.name}
        </a>
      </p>
    </div>
  );
}
