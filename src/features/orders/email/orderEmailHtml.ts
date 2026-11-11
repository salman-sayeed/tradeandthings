import { siteConfig } from "../../../config/site.ts";
import { formatDateTime } from "../../../lib/format-date.ts";
import { formatPrice } from "../../../lib/format-price.ts";
import {
  AUTO_NOTE, CALL_NOTE, NO_ADDRESS, orderEmailSubject, paymentBlock, totalRows, whatsappUrl, type OrderEmailData,
} from "./orderEmail.ts";

// HTML version of the order email. Email clients ignore CSS variables and <style> blocks, so this
// is tables with inline styles, and the colours are hex copies of src/styles/tokens.css: the one
// allowed exception to "no hard-coded colours" (DESIGN-TOKENS.md section 2). Keep them in step.
export const EMAIL_COLORS = {
  text: "#2b2c2e",        // --color-text
  muted: "#6c6d71",       // --color-text-muted
  accent: "#82cb27",      // --color-accent (button)
  onAccent: "#2b2c2e",    // --color-on-accent
  accentText: "#3b7f05",  // --color-accent-text (links)
  bg: "#ffffff",          // --color-bg
  bgSubtle: "#f6f7f4",    // --color-bg-subtle (page behind the card)
  border: "#e4e6e0",      // --color-border
  warning: "#b54708",     // --color-warning (payment deadline)
  warningSubtle: "#fdf0e3", // --color-warning-subtle
} as const;

const C = EMAIL_COLORS;
const FONT = "font-family:Arial,Helvetica,sans-serif;";

/** Every value from the order goes through this (names, addresses and notes are customer text). */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}
const e = escapeHtml;
/** Escaped, with line breaks kept (payment instructions are written on several lines). */
const multiline = (value: string) => e(value).replace(/\r?\n/g, "<br>");

const heading = (text: string) =>
  `<tr><td style="padding:24px 0 8px;${FONT}font-size:16px;font-weight:bold;color:${C.text};">${e(text)}</td></tr>`;
const para = (html: string, style = "") =>
  `<tr><td style="padding:4px 0;${FONT}font-size:14px;line-height:20px;color:${C.text};${style}">${html}</td></tr>`;

function itemsTable(o: OrderEmailData): string {
  const rows = o.items.map((i) => `
<tr>
  <td style="padding:8px 0;border-bottom:1px solid ${C.border};${FONT}font-size:14px;line-height:20px;color:${C.text};">
    <strong>${e(i.name)}</strong><br><span style="color:${C.muted};">Size ${e(i.sizeLabel)} · Qty ${i.qty}</span>
  </td>
  <td align="right" style="padding:8px 0 8px 12px;border-bottom:1px solid ${C.border};${FONT}font-size:14px;color:${C.text};white-space:nowrap;vertical-align:top;">${e(formatPrice(i.lineTotal))}</td>
</tr>`).join("");
  const totals = totalRows(o).map((r) => `
<tr>
  <td style="padding:4px 0;${FONT}font-size:14px;color:${C.text};${r.strong ? "font-weight:bold;" : ""}">${e(r.label)}</td>
  <td align="right" style="padding:4px 0;${FONT}font-size:14px;color:${C.text};white-space:nowrap;${r.strong ? "font-weight:bold;" : ""}">${e(r.value)}</td>
</tr>`).join("");
  return `<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}
<tr><td colspan="2" style="height:8px;line-height:8px;font-size:0;">&nbsp;</td></tr>${totals}</table></td></tr>`;
}

function paymentSection(o: OrderEmailData): string {
  const p = paymentBlock(o);
  if (p.kind !== "proof") return para(e(p.text));
  const row = (label: string, value: string) =>
    `<tr><td style="padding:2px 12px 2px 0;${FONT}font-size:14px;color:${C.muted};">${e(label)}</td><td style="padding:2px 0;${FONT}font-size:14px;color:${C.text};font-weight:bold;">${e(value)}</td></tr>`;
  return [
    `<tr><td><table role="presentation" cellpadding="0" cellspacing="0" border="0">${row("Amount to send", p.amount)}${row("Method", p.method)}${row("Reference", p.reference)}</table></td></tr>`,
    p.instructions ? para(multiline(p.instructions)) : "",
    para(e(p.trxStep)),
    p.deadline ? para(e(p.deadline), `padding:8px 12px;background:${C.warningSubtle};color:${C.warning};`) : "",
  ].join("");
}

function button(href: string, label: string): string {
  return `<tr><td style="padding:16px 0 4px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td bgcolor="${C.accent}" style="border-radius:6px;"><a href="${e(href)}" target="_blank" style="display:inline-block;padding:12px 24px;${FONT}font-size:15px;font-weight:bold;color:${C.onAccent};text-decoration:none;border-radius:6px;">${e(label)}</a></td>
</tr></table></td></tr>`;
}

/** The full HTML document. Max 600 px wide, one column, so it reads the same on a phone. */
export function orderEmailHtml(o: OrderEmailData): string {
  const c = siteConfig.contact;
  const link = (href: string, text: string) => `<a href="${e(href)}" style="color:${C.accentText};">${e(text)}</a>`;
  const body = [
    `<tr><td style="padding:0 0 16px;"><img src="${e(o.logoUrl)}" width="160" height="61" alt="${e(siteConfig.name)}" style="display:block;border:0;width:160px;height:61px;"></td></tr>`,
    `<tr><td style="padding:0 0 8px;${FONT}font-size:20px;font-weight:bold;color:${C.text};">Hi ${e(o.customerName)},</td></tr>`,
    para("Thank you for your order. We have received it."),
    para(`Order number: <strong>${e(o.orderNumber)}</strong><br><span style="color:${C.muted};">Placed ${e(formatDateTime(o.placedAt))}</span>`),
    button(o.orderUrl, "View your order"),
    heading("Items"),
    itemsTable(o),
    heading("Payment"),
    paymentSection(o),
    heading("Delivery"),
    para([o.customerName, o.phone, `${o.areaName}, ${o.districtName}`].map(e).join("<br>")),
    para(o.address ? multiline(o.address) : e(NO_ADDRESS), o.address ? "" : `color:${C.muted};`),
    heading(CALL_NOTE),
    para(`Phone: ${link(`tel:${c.phone.replace(/\s/g, "")}`, c.phone)}<br>WhatsApp: ${link(whatsappUrl(), "Message us")}<br>Email: ${link(`mailto:${c.email}`, c.email)}`),
    `<tr><td style="padding:24px 0 0;border-top:1px solid ${C.border};${FONT}font-size:12px;line-height:18px;color:${C.muted};">${e(siteConfig.name)}, ${e(c.address)}<br>${e(AUTO_NOTE)}</td></tr>`,
  ].join("\n");

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(orderEmailSubject(o))}</title></head>
<body style="margin:0;padding:0;background:${C.bgSubtle};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.bgSubtle};"><tr><td align="center" style="padding:16px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:${C.bg};border:1px solid ${C.border};border-radius:8px;"><tr><td style="padding:24px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${body}
</table></td></tr></table></td></tr></table></body></html>`;
}
