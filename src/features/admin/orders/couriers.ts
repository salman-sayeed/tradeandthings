// Courier check links (docs/ADMIN.md 4.11). Until the merchant-account checks are built, the
// order and customer screens show one-click links to each courier's merchant panel plus a
// "Copy phone" button, because no courier publishes a per-phone check URL we could confirm.
// When a courier confirms a direct check URL, put it in `checkUrl` with {phone} in it.

export type Courier = { name: string; panelUrl: string; checkUrl?: string };

export const COURIERS: Courier[] = [
  { name: "Steadfast", panelUrl: "https://steadfast.com.bd/" },
  { name: "Pathao", panelUrl: "https://merchant.pathao.com/" },
  { name: "RedX", panelUrl: "https://redx.com.bd/" },
];

export const courierLink = (courier: Courier, phone: string) =>
  courier.checkUrl ? courier.checkUrl.replace("{phone}", encodeURIComponent(phone)) : courier.panelUrl;
