import { test } from "node:test";
import assert from "node:assert/strict";
import { orderEmailSubject, orderEmailText, type OrderEmailData } from "./orderEmail.ts";
import { escapeHtml, orderEmailHtml } from "./orderEmailHtml.ts";

const cod: OrderEmailData = {
  orderNumber: "TT-482916037524",
  placedAt: "2026-11-11T08:05:00Z", // 14:05 in Dhaka
  customerName: "Rahim Uddin",
  email: "rahim@example.com",
  phone: "01711000111",
  districtName: "Dhaka",
  areaName: "Dhanmondi",
  address: "House 5, Road 2",
  items: [
    { name: "Linen Shirt", sizeLabel: "M", qty: 2, lineTotal: 3000 },
    { name: "Cap", sizeLabel: "Free", qty: 1, lineTotal: 450 },
  ],
  subtotal: 3450,
  discount: 0,
  couponCode: null,
  deliveryCharge: 60,
  total: 3510,
  dueAmount: 3510,
  paymentMethod: "cod",
  paymentMethodLabel: "Cash on delivery",
  needsPaymentProof: false,
  paymentInstructions: null,
  paymentDeadline: null,
  unpaidHours: 24,
  orderUrl: "https://tradeandthings.com/order/TT-482916037524",
  logoUrl: "https://tradeandthings.com/brand/logo.png",
};

const bkash: OrderEmailData = {
  ...cod,
  paymentMethod: "bkash",
  paymentMethodLabel: "bKash",
  needsPaymentProof: true,
  paymentInstructions: "Send Money to 01700000000\nUse the order number as reference",
  paymentDeadline: "2026-11-12T08:05:00Z",
};

test("subject names the order and the shop", () => {
  assert.equal(orderEmailSubject(cod), "Order TT-482916037524 received – Trade & Things");
});

test("COD: greeting, order, Dhaka time, items, totals, pay on arrival", () => {
  const text = orderEmailText(cod);
  const html = orderEmailHtml(cod);
  for (const out of [text, html]) {
    assert.match(out, /Hi Rahim Uddin,/);
    assert.match(out, /TT-482916037524/);
    assert.match(out, /11 Nov 2026, 14:05/);
    assert.match(out, /Linen Shirt/);
    assert.match(out, /৳3,000/);
    assert.match(out, /৳3,510/);
    assert.match(out, /Pay when it arrives\./);
    assert.match(out, /We('|&#39;)ll call you to confirm your order\./);
    assert.match(out, /wa\.me\/8801327941177/);
    assert.doesNotMatch(out, /Discount/);
    assert.doesNotMatch(out, /TrxID/);
  }
  assert.match(text, /size M, qty 2: ৳3,000/);
  assert.match(html, /href="https:\/\/tradeandthings\.com\/order\/TT-482916037524"/);
  assert.match(html, /<img src="https:\/\/tradeandthings\.com\/brand\/logo\.png" width="160" height="61"/);
  assert.doesNotMatch(html, /var\(--/, "no CSS variables in email HTML");
});

test("bKash: amount, instructions, TrxID step and the deadline as on the order page", () => {
  const text = orderEmailText(bkash);
  const html = orderEmailHtml(bkash);
  const deadline = "Please send the payment by 12 Nov 2026, 14:05. Unpaid orders are cancelled after 24 hours.";
  assert.ok(text.includes(deadline));
  assert.ok(html.includes(deadline));
  assert.match(text, /Amount to send: ৳3,510/);
  assert.match(text, /Send Money to 01700000000\nUse the order number/);
  assert.match(html, /Send Money to 01700000000<br>Use the order number/);
  assert.match(text, /TrxID/);
  assert.doesNotMatch(text, /Pay when it arrives/);
});

test("bank: the transfer reference step, no deadline once it is not unpaid", () => {
  const text = orderEmailText({ ...bkash, paymentMethod: "bank", paymentMethodLabel: "Bank transfer", paymentDeadline: null });
  assert.match(text, /transfer reference/);
  assert.doesNotMatch(text, /Please send the payment by/);
});

test("discount row shows with the coupon code", () => {
  const o = { ...cod, discount: 300, couponCode: "EID10", total: 3210 };
  assert.match(orderEmailText(o), /Discount \(EID10\): −৳300/);
  assert.match(orderEmailHtml(o), /Discount \(EID10\)/);
});

test("empty address: we will call", () => {
  const o = { ...cod, address: null };
  assert.match(orderEmailText(o), /We'll call you to confirm your address\./);
  assert.match(orderEmailHtml(o), /We&#39;ll call you to confirm your address\./);
});

test("customer text is escaped in the HTML", () => {
  const o = {
    ...cod,
    customerName: `<script>alert("x")</script> & Co`,
    address: `Flat 3 "A" <b>`,
    items: [{ name: "Tee <i>new</i>", sizeLabel: "L&XL", qty: 1, lineTotal: 500 }],
  };
  const html = orderEmailHtml(o);
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<i>new<\/i>/);
  assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt; &amp; Co/);
  assert.match(html, /Flat 3 &quot;A&quot; &lt;b&gt;/);
  assert.match(html, /Size L&amp;XL/);
  assert.equal(escapeHtml(`'`), "&#39;");
});
