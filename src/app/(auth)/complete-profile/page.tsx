import { Phone } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/features/auth/components/AuthCard";
import { AuthFormCard } from "@/features/auth/components/AuthFormCard";
import { CompletePhoneForm } from "@/features/auth/components/CompletePhoneForm";
import { MSG } from "@/features/auth/messages";
import { safeNext } from "@/features/auth/schemas";
import { completePhone } from "@/features/auth/server/completePhone";
import { getCustomer } from "@/features/auth/server/session";
import { whatsappHref } from "@/features/layout/links";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Add your phone", robots: { index: false, follow: false } };

// The phone step (AUTH.md section 6): every account page and checkout send a signed-in customer
// without a phone here (requireCustomer, /checkout). Public pages stay public and cached.
export default async function CompleteProfilePage({ searchParams }: PageProps<"/complete-profile">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? safeNext(next) : undefined;
  const customer = await getCustomer();
  // Signed out: log in first; the account pages then bring a customer without a phone back here.
  if (!customer) redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  if (customer.phone) redirect(nextPath ?? safeNext(undefined));

  return (
    <AuthCard icon={Phone} title="Add your phone number" subtitle={MSG.phoneStep}>
      <AuthFormCard title={`Signed in as ${customer.email}`}>
        <CompletePhoneForm action={completePhone} next={nextPath} whatsappHref={whatsappHref} />
      </AuthFormCard>
    </AuthCard>
  );
}
