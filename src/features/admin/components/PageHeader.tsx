import Link from "next/link";

type Props = { title: string; back?: { href: string; label: string }; children?: React.ReactNode };

/** Title row of an admin screen: optional back link, title, and actions on the right. */
export function PageHeader({ title, back, children }: Props) {
  return (
    <div className="flex flex-col gap-1">
      {back ? <Link href={back.href} className="text-sm text-accent-text underline">{back.label}</Link> : null}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {children}
      </div>
    </div>
  );
}
