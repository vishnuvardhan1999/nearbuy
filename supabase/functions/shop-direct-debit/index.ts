// ShopNip · shop Direct Debit (UK Bacs) for the monthly seller service fee, paid to Suman Bros (Wholesale) Limited.
// Switched OFF until DIRECT_DEBIT_ENABLED = "true". Until then every call returns { enabled: false }.
// Stripe Checkout hosts the mandate and the bank-details page. We never see or store bank details.
// POST {}                → Stripe Checkout URL (mode=subscription, payment_method_types=[bacs_debit]) for the caller's shop.
// POST { portal: true }  → Stripe Billing Portal URL (update bank details, view invoices).
// POST { status: true }  → current Direct Debit status only.
// The monthly price comes from STRIPE_SUBSCRIPTION_PRICE_ID if set, otherwise from the Stripe price with
// lookup_key "shopnip_seller_monthly_gbp", which is created here (£10.00 GBP monthly) if it is missing.
// Secrets: STRIPE_DD_SECRET_KEY (falls back to STRIPE_SECRET_KEY), DIRECT_DEBIT_ENABLED.
// Optional: SITE_URL. Deploy with verify_jwt = true. Status is written by the stripe-webhook function.
import { corsHeaders, json, admin, requireUser } from "../_shared/http.ts";
import { stripeDD } from "../_shared/stripe.ts";

const site = () => (Deno.env.get("SITE_URL") || "https://www.shopnip.co.uk").replace(/\/$/, "");
const enabled = () => (Deno.env.get("DIRECT_DEBIT_ENABLED") || "").toLowerCase() === "true";
const LOOKUP = "shopnip_seller_monthly_gbp";

async function priceId(): Promise<string> {
  const set = Deno.env.get("STRIPE_SUBSCRIPTION_PRICE_ID");
  if (set) return set;
  const found = await stripeDD("/prices", { "lookup_keys[0]": LOOKUP, active: "true", limit: "1" }, "GET");
  if (found?.data?.[0]?.id) return found.data[0].id;
  const made = await stripeDD("/prices", {
    currency: "gbp",
    unit_amount: "1000",
    "recurring[interval]": "month",
    lookup_key: LOOKUP,
    "product_data[name]": "ShopNip monthly service fee",
  });
  return made.id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "POST only" }, 405);
  try {
    const user = await requireUser(req);
    if (!user) return json(req, { error: "Please sign in" }, 401);
    const body = await req.json().catch(() => ({}));
    const db = admin();
    const { data: shop, error } = await db.from("shops")
      .select("id,name,owner_id,status,terms_accepted_at,stripe_customer_id,dd_status,dd_subscription_id")
      .eq("owner_id", user.id).maybeSingle();
    if (error) return json(req, { error: error.message }, 400);
    if (!shop) return json(req, { error: "Register your shop first" }, 404);
    const status = { enabled: enabled(), dd_status: shop.dd_status || "none" };
    if (body.status || !enabled()) return json(req, status);
    // Pending shops may set up Direct Debit during onboarding (step 4); rejected/suspended shops may not.
    if (shop.status !== "approved" && shop.status !== "pending") return json(req, { error: "Your shop needs to be approved first" }, 400);

    let customer = shop.stripe_customer_id as string | null;
    if (!customer) {
      const c = await stripeDD("/customers", { email: user.email || "", name: shop.name || "ShopNip shop", "metadata[shop_id]": shop.id });
      customer = c.id;
      await db.from("shops").update({ stripe_customer_id: customer }).eq("id", shop.id);
    }
    const base = site();
    if (body.portal) {
      const p = await stripeDD("/billing_portal/sessions", { customer: customer!, return_url: base + "/seller.html?dd=back#plan" });
      return json(req, { ...status, url: p.url });
    }
    if (!shop.terms_accepted_at) return json(req, { error: "Accept the seller terms first" }, 400);
    if (["pending", "active"].includes(shop.dd_status)) return json(req, { ...status, already: true });

    // Setting up again after a failure: stop the old subscription so the shop is never billed twice.
    if (shop.dd_subscription_id) {
      try { await stripeDD("/subscriptions/" + shop.dd_subscription_id, undefined, "DELETE"); } catch (_) { /* already cancelled */ }
    }
    const price = await priceId();
    const s = await stripeDD("/checkout/sessions", {
      mode: "subscription",
      customer: customer!,
      "payment_method_types[0]": "bacs_debit",
      "line_items[0][price]": price,
      "line_items[0][quantity]": "1",
      "subscription_data[metadata][shop_id]": shop.id,
      "subscription_data[metadata][dd]": "1",
      "metadata[shop_id]": shop.id,
      "metadata[dd]": "1",
      locale: "en-GB",
      success_url: base + "/seller.html?dd=done#plan",
      cancel_url: base + "/seller.html?dd=cancel#plan",
    });
    return json(req, { ...status, url: s.url });
  } catch (e) {
    return json(req, { error: e instanceof Error ? e.message : "Could not open Direct Debit set-up" }, 400);
  }
});
