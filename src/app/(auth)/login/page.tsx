import { LogIn } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { AuthFormCard } from "@/features/auth/components/AuthFormCard";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { MSG } from "@/features/auth/messages";
import { DEFAULT_AFTER_LOGIN, safeNext } from "@/features/auth/schemas";
import { logIn } from "@/features/auth/server/login";
import { getCustomer } from "@/features/auth/server/session";
import { publicEnv } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Login", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, reset } = await searchParams;
  const nextPath = typeof next === "string" ? safeNext(next) : undefined;
  if (await getCustomer()) redirect(nextPath ?? DEFAULT_AFTER_LOGIN);
  const registerHref = nextPath && nextPath !== DEFAULT_AFTER_LOGIN ? `/register?next=${encodeURIComponent(nextPath)}` : "/register";

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-text-muted">
        <Link href="/" className="hover:underline">Home</Link> <span aria-hidden>›</span> <span aria-current="page">Login</span>
      </nav>
      <AuthCard icon={LogIn} title="Login">
        <AuthFormCard title="Login with credentials">
          <LoginForm
            action={logIn}
            turnstileSiteKey={publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null}
            next={nextPath}
            notice={reset === "1" ? MSG.passwordUpdated : undefined}
          />
        </AuthFormCard>
        <p className="text-center text-sm">
          Don&apos;t have an account?{" "}
          <Link href={registerHref} className="font-semibold text-accent-text hover:underline">Register</Link>
        </p>
      </AuthCard>
    </>
  );
}
