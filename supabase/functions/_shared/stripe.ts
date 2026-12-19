// Stripe REST helper. Accepts live or test secret keys. Never log the secret key.

function isStripeSecret(key: string) {
  return /^(sk|rk)_(live|test)_/.test(key);
}

export function stripeKey() {
  const key = Deno.env.get("STRIPE_SECRET_KEY") || "";
  if (!isStripeSecret(key)) throw new Error("Stripe secret key is missing or invalid");
  return key;
}

export async function stripe(path: string, body?: Record<string, string>, method = "POST") {
  const r = await fetch("https://api.stripe.com/v1" + path, {
    method,
    headers: {
      Authorization: "Bearer " + stripeKey(),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body && method !== "GET" ? new URLSearchParams(body) : undefined,
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || "Stripe could not complete that");
  return data;
}

// Direct Debit (Bacs) helper. Uses STRIPE_DD_SECRET_KEY when set, otherwise STRIPE_SECRET_KEY.
export function stripeDDKey() {
  const dd = Deno.env.get("STRIPE_DD_SECRET_KEY") || "";
  if (isStripeSecret(dd)) return dd;
  const key = Deno.env.get("STRIPE_SECRET_KEY") || "";
  if (!isStripeSecret(key)) throw new Error("Direct Debit Stripe key is missing or invalid");
  return key;
}

export async function stripeDD(path: string, body?: Record<string, string>, method = "POST") {
  const get = method === "GET";
  const qs = get && body ? "?" + new URLSearchParams(body).toString() : "";
  const r = await fetch("https://api.stripe.com/v1" + path + qs, {
    method,
    headers: { Authorization: "Bearer " + stripeDDKey(), "Content-Type": "application/x-www-form-urlencoded" },
    body: body && !get ? new URLSearchParams(body) : undefined,
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || "Stripe could not complete that");
  return data;
}

export const pence = (pounds: number) => Math.max(0, Math.round((Number(pounds) || 0) * 100));

export async function verifyStripe(raw: string, header: string | null) {
  // Connected-accounts endpoint, then the platform endpoint. Accept the first match.
  const secrets = ["STRIPE_WEBHOOK_SECRET", "STRIPE_WEBHOOK_SECRET_PLATFORM", "STRIPE_WEBHOOK_SECRET_DD"]
    .map((name) => Deno.env.get(name) || "")
    .filter((secret) => secret.length > 0);
  if (!secrets.length) throw new Error("Webhook secret is not set");
  if (!header) throw new Error("Missing Stripe signature");
  const bits = header.split(",").map((p) => p.split("="));
  const t = bits.find((p) => p[0] === "t")?.[1];
  const sigs = bits.filter((p) => p[0] === "v1").map((p) => p[1]);
  if (!t || !sigs.length) throw new Error("Bad Stripe signature");
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) throw new Error("Stale Stripe signature");
  const payload = new TextEncoder().encode(t + "." + raw);
  for (const secret of secrets) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = await crypto.subtle.sign("HMAC", key, payload);
    const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (sigs.some((s) => s.length === hex.length && timingSafe(s, hex))) return;
  }
  throw new Error("Stripe signature does not match");
}

function timingSafe(a: string, b: string) {
  let n = 0;
  for (let i = 0; i < a.length; i++) n |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return n === 0;
}
