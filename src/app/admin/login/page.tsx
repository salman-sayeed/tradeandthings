import { Logo } from "@/components/ui/Logo";
import { LoginForm } from "@/features/admin/components/LoginForm";
import { logIn } from "@/features/admin/server/login";
import { publicEnv } from "@/lib/env";

export const metadata = { title: "Staff login" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { next } = await searchParams;
  const siteKey = publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <Logo size="compact" href="/admin/login" className="self-start" />
      <h1 className="text-2xl font-semibold">Staff login</h1>
      {/* Without the keys every login would fail the bot check (it fails closed). */}
      {siteKey ? (
        <LoginForm action={logIn} turnstileSiteKey={siteKey} next={typeof next === "string" ? next : undefined} />
      ) : (
        <p role="alert" className="text-danger">Login is not set up: the Turnstile keys are missing in this deployment.</p>
      )}
    </div>
  );
}
