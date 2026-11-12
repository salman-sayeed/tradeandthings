import Link from "next/link";

/**
 * Guests only (ACCOUNT.md section 7, owner: a trial, remove from CheckoutPage if not liked).
 * `next` brings the customer back to this checkout; the cart lives in the browser.
 */
export function LoginPrompt({ next }: { next: string }) {
  const q = `?next=${encodeURIComponent(next)}`;
  const link = "flex min-h-11 items-center rounded-sm border border-text px-4 text-sm font-semibold hover:bg-bg";
  return (
    <div className="container-page pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-bg-subtle p-4">
        <p className="text-sm">Have an account? Log in or register to use your saved addresses.</p>
        <div className="flex gap-2">
          <Link href={`/login${q}`} className={link}>Login</Link>
          <Link href={`/register${q}`} className={link}>Register</Link>
        </div>
      </div>
    </div>
  );
}
