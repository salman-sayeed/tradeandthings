import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

// Shown once after "Delete my account" (ACCOUNT.md section 8). Static, reads nothing.
export const metadata: Metadata = { title: "Account deleted", robots: { index: false, follow: false } };

export default function AccountDeletedPage() {
  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center gap-4 py-12 text-center">
      <CircleCheck size={40} aria-hidden className="text-success" />
      <h1 className="text-2xl font-semibold">Your account has been deleted</h1>
      <p className="max-w-md text-text-muted">You have been logged out. You can still order as a guest at any time.</p>
      <Link href="/" className="flex min-h-11 items-center rounded-sm bg-accent px-4 font-semibold text-on-accent hover:bg-primary">
        Continue shopping
      </Link>
    </div>
  );
}
