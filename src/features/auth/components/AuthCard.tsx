import type { LucideIcon } from "lucide-react";

type Props = {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

/** The main card every auth page shares (AUTH.md section 3): icon, title, sub text, content. */
export function AuthCard({ icon: Icon, title, subtitle, children }: Props) {
  return (
    <section className="mx-auto w-full max-w-md rounded-lg border border-border bg-bg p-4 sm:p-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-bg-subtle text-primary">
          <Icon size={24} aria-hidden />
        </span>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle ? <p className="text-sm text-text-muted">{subtitle}</p> : null}
      </div>
      <div className="mt-5 flex flex-col gap-4">{children}</div>
    </section>
  );
}
