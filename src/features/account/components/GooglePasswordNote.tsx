import Link from "next/link";

type Props = { email: string };

/**
 * A Google login has no password until the customer sets one (ACCOUNT.md section 5). Changing the
 * password and deleting the account both ask for the current one, so point to Forgot password.
 * Shown above the form, which still works once a password exists.
 */
export function GooglePasswordNote({ email }: Props) {
  return (
    <p className="rounded-sm bg-bg-subtle p-3 text-sm">
      You signed in with Google. To set a password, use{" "}
      <Link href="/forgot-password" className="font-semibold text-accent-text hover:underline">Forgot password</Link>{" "}
      with {email}.
    </p>
  );
}
