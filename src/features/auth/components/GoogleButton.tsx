type Props = { href: string };

/**
 * The round Google button (AUTH.md section 3). A plain link to /auth/google: no client script.
 * The "G" is inline SVG in the text colour (CLAUDE.md rules 5 and 13: no icon library, no hard-coded colours).
 */
export function GoogleButton({ href }: Props) {
  return (
    <a
      href={href}
      aria-label="Continue with Google"
      className="mx-auto flex size-12 items-center justify-center rounded-full border border-border bg-bg text-text hover:bg-bg-subtle"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden focusable="false" fill="currentColor">
        <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.64 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.7 14.55 2.75 12 2.75 6.9 2.75 2.75 6.9 2.75 12s4.15 9.25 9.25 9.25c5.34 0 8.88-3.75 8.88-9.04 0-.61-.07-1.07-.15-1.53Z" />
      </svg>
    </a>
  );
}
