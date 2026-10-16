import "server-only";
import { createSessionClient } from "@/lib/supabase/server";

// Reads for /admin/payments (docs/ADMIN.md 4.10). Admin RLS returns disabled methods too.
// Callers have already run requireStaff().

export type PaymentMethodRow = {
  code: string;
  label: string;
  enabled: boolean;
  needsPaymentProof: boolean;
  instructions: string;
  sortOrder: number;
};

export async function listPaymentMethods(): Promise<PaymentMethodRow[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("payment_methods")
    .select("code, label, enabled, needs_payment_proof, instructions, sort_order")
    .order("sort_order");
  if (error) throw new Error(`listPaymentMethods: ${error.message}`);
  return data.map((m) => ({
    code: m.code, label: m.label, enabled: m.enabled, needsPaymentProof: m.needs_payment_proof,
    instructions: m.instructions ?? "", sortOrder: m.sort_order,
  }));
}
