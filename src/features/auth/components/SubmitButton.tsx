import { LoaderCircle } from "lucide-react";

type Props = { pending: boolean; disabled?: boolean; children: React.ReactNode };

/** Full-width primary button; shows a spinner and locks while submitting (AUTH.md section 3). */
export function SubmitButton({ pending, disabled, children }: Props) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-sm bg-accent px-4 py-2 font-semibold text-on-accent hover:bg-primary disabled:opacity-60"
    >
      {pending ? <LoaderCircle size={18} aria-hidden className="animate-spin" /> : null}
      {children}
    </button>
  );
}
