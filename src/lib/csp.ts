// Content-Security-Policy for every response (SPEC section 6, CHECKOUT.md section 9), built at
// build time in next.config.ts. No nonces: they need headers() and would make every page dynamic,
// so Next's inline scripts need 'unsafe-inline'. Hosts checked Oct 22, 2026 against:
// - GA4 (without Ads features): developers.google.com/tag-platform/security/guides/csp
// - Turnstile: developers.cloudflare.com/turnstile/reference/content-security-policy/
// - Meta Pixel (no official list): fbevents.js from connect.facebook.net, events to www.facebook.com/tr

const META = { script: ["https://connect.facebook.net"], img: ["https://www.facebook.com"], connect: ["https://www.facebook.com", "https://connect.facebook.net"] };
const GA = {
  script: ["https://www.googletagmanager.com"],
  img: ["https://www.googletagmanager.com", "https://*.google-analytics.com"],
  connect: ["https://www.googletagmanager.com", "https://*.google-analytics.com", "https://*.google.com"],
};
const TURNSTILE = "https://challenges.cloudflare.com";

export type CspOptions = {
  /** NEXT_PUBLIC_SUPABASE_URL: storage images, the browser client and its websocket */
  supabaseUrl: string;
  /** next dev: React needs eval for debugging, and HMR uses a websocket */
  dev: boolean;
};

const isLocalHost = (host: string) => host === "127.0.0.1" || host === "localhost";

export function buildCsp({ supabaseUrl, dev }: CspOptions): string {
  const supabase = new URL(supabaseUrl);
  const socket = `${supabase.protocol === "https:" ? "wss:" : "ws:"}//${supabase.host}`;
  // Local seed data uses placehold.co images (supabase/seed.sql); never allowed in production
  const seedImages = isLocalHost(supabase.hostname) ? ["https://placehold.co"] : [];

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : []), ...META.script, ...GA.script, TURNSTILE],
    "style-src": ["'self'", "'unsafe-inline'"],
    // blob: is the admin's upload preview; data: covers blur placeholders
    "img-src": ["'self'", "data:", "blob:", supabase.origin, ...META.img, ...GA.img, ...seedImages],
    "font-src": ["'self'"],
    "connect-src": ["'self'", supabase.origin, socket, ...META.connect, ...GA.connect, ...(dev ? ["ws:"] : [])],
    "frame-src": [TURNSTILE],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}
