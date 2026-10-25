import Link from "next/link";

type ActionButtonProps = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

/** Desktop main bar action: icon on top, small label below (NAVBAR.md section 3). */
export function ActionButton({ href, label, icon }: ActionButtonProps) {
  return (
    <Link href={href} className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 text-sm transition-colors duration-200 hover:text-accent-text focus-visible:text-accent-text">
      {icon}
      <span>{label}</span>
    </Link>
  );
}
