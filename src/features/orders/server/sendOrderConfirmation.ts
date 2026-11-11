import "server-only";
import { sendBrevoEmail, type SendResult } from "@/lib/email/brevo";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import { createServiceClient } from "@/lib/supabase/admin";
import { orderEmailSubject, orderEmailText, type OrderEmailData } from "../email/orderEmail";
import { orderEmailHtml } from "../email/orderEmailHtml";

// Order confirmation email (SPEC section 16). Called from placeOrder with next/server `after()`,
// so it never delays or fails the order:
//   after(() => sendOrderConfirmation(result.order_number));
// Built from the saved order (never browser data). Only orders with an email; the outcome is
// recorded with record_order_email. Never throws; logs only the order number and outcome.

const ENABLED = "email.order_confirmation_enabled";
const UNPAID_HOURS = "orders.unpaid_expiry_hours";

export async function sendOrderConfirmation(orderNumber: string): Promise<void> {
  try {
    const db = createServiceClient();
    const [{ data: o, error }, { data: settings }] = await Promise.all([
      db.from("orders")
        .select(`order_number, placed_at, customer_name, email, phone, district_name, area_name, address, status,
          subtotal, discount, coupon_code, delivery_charge, total, due_amount, payment_method, payment_status,
          payment_methods(label, needs_payment_proof, instructions),
          order_items(id, product_name, size_label, qty, line_total)`)
        .eq("order_number", orderNumber)
        .maybeSingle(),
      db.from("settings").select("key, value").in("key", [ENABLED, UNPAID_HOURS]),
    ]);
    if (error) throw new Error(error.message);
    if (!o?.email) return; // no email given: nothing to send, the admin shows "no email"

    const setting = (key: string) => settings?.find((s) => s.key === key)?.value;
    let result: SendResult;
    if (setting(ENABLED) === false) {
      result = "skipped";
    } else {
      const hours = typeof setting(UNPAID_HOURS) === "number" ? (setting(UNPAID_HOURS) as number) : 24;
      const method = o.payment_methods;
      const needsProof = !!method?.needs_payment_proof;
      const data: OrderEmailData = {
        orderNumber: o.order_number,
        placedAt: o.placed_at,
        customerName: o.customer_name,
        email: o.email,
        phone: o.phone,
        districtName: o.district_name,
        areaName: o.area_name,
        address: o.address,
        items: [...o.order_items].sort((a, b) => a.id - b.id)
          .map((i) => ({ name: i.product_name, sizeLabel: i.size_label, qty: i.qty, lineTotal: i.line_total })),
        subtotal: o.subtotal,
        discount: o.discount,
        couponCode: o.coupon_code,
        deliveryCharge: o.delivery_charge,
        total: o.total,
        dueAmount: o.due_amount ?? o.total,
        paymentMethod: o.payment_method,
        paymentMethodLabel: method?.label ?? o.payment_method,
        needsPaymentProof: needsProof,
        paymentInstructions: method?.instructions ?? null,
        // Same rule as get_customer_order's payment_deadline.
        paymentDeadline: needsProof && o.payment_status === "unpaid" && o.status === "pending_confirmation"
          ? new Date(new Date(o.placed_at).getTime() + hours * 3_600_000).toISOString()
          : null,
        unpaidHours: hours,
        orderUrl: `${publicEnv.NEXT_PUBLIC_SITE_URL}/order/${o.order_number}`,
        logoUrl: `${publicEnv.NEXT_PUBLIC_SITE_URL}/brand/logo.png`,
      };
      result = await sendBrevoEmail(
        { to: { email: o.email, name: o.customer_name }, subject: orderEmailSubject(data), html: orderEmailHtml(data), text: orderEmailText(data) },
        { apiKey: serverEnv.BREVO_API_KEY },
      );
    }

    const { error: saveError } = await db.rpc("record_order_email", { p_order_number: o.order_number, p_status: result });
    if (saveError) throw new Error(`record_order_email: ${saveError.message}`);
    if (result !== "sent") console.warn(`[order email] ${o.order_number}: ${result}`);
  } catch (error) {
    console.error(`[order email] ${orderNumber} failed:`, error instanceof Error ? error.message : "unknown error");
  }
}
