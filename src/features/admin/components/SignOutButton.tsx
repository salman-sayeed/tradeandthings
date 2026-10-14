type Props = { action: () => Promise<void>; label?: string };

/** Plain form button that ends the session. */
export function SignOutButton({ action, label = "Log out" }: Props) {
  return (
    <form action={action}>
      <button type="submit" className="text-sm text-text-muted underline">
        {label}
      </button>
    </form>
  );
}
