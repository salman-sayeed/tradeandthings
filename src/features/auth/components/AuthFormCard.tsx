type Props = { title: string; children: React.ReactNode };

/** The mini card with a title around the form (AUTH.md section 3). */
export function AuthFormCard({ title, children }: Props) {
  return (
    <div className="rounded-md border border-border bg-bg-subtle p-4">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {children}
    </div>
  );
}
