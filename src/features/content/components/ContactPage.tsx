import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { SocialIcons } from "@/features/layout/components/footer/SocialIcons";
import type { ContactLine } from "../types";

const ICONS = { phone: Phone, whatsapp: MessageCircle, email: Mail, address: MapPin } as const;

/** Contact Us (CONTENT.md section 4): phone, WhatsApp, email, address and socials. No form. */
export function ContactPage({ lines, showSocials }: { lines: ContactLine[]; showSocials: boolean }) {
  return (
    <article className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-[var(--gutter)] py-[var(--section-gap)]">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold lg:text-3xl">Contact Us</h1>
        <p className="text-base text-text-muted">Call, message us on WhatsApp or send an email. We reply as soon as we can.</p>
      </header>
      <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
        {lines.map((line) => {
          const Icon = ICONS[line.kind];
          const content = (
            <>
              <Icon aria-hidden size={20} className="shrink-0 text-primary" />
              <span className="flex min-w-0 flex-col">
                <span className="text-sm text-text-muted">{line.label}</span>
                <span className="text-base [overflow-wrap:anywhere]">{line.value}</span>
              </span>
            </>
          );
          return (
            <li key={line.kind}>
              {line.href ? (
                <a
                  href={line.href}
                  className="flex min-h-11 items-center gap-3 px-4 py-3 hover:text-accent-text"
                  {...(line.kind === "whatsapp" || line.kind === "address" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {content}
                </a>
              ) : (
                <div className="flex min-h-11 items-center gap-3 px-4 py-3">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
      {showSocials ? (
        <section className="flex flex-col gap-3 rounded-md bg-bg-subtle p-4">
          <h2 className="text-base font-semibold">Follow us</h2>
          <SocialIcons />
        </section>
      ) : null}
    </article>
  );
}
