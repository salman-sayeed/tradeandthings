type Props = { label: string };

/** "or login with" / "or register with" above the Google button (AUTH.md section 3). */
export function AuthDivider({ label }: Props) {
  return (
    <div className="flex items-center gap-3 text-sm text-text-muted" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-border" aria-hidden />
      <span aria-hidden>{label}</span>
      <span className="h-px flex-1 bg-border" aria-hidden />
    </div>
  );
}
