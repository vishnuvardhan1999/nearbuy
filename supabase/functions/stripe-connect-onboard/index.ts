// Creates or reuses a Stripe Express account for the caller's shop and returns an Account Link.
// Always re-reads charges_enabled from Stripe and saves it on the shop (does not rely only on the webhook).
// Body { refresh: true } syncs status only and skips creating a new Account Link.
// Secret: STRIPE_SECRET_KEY (live or test). Never logged.
import { corsHeaders, json, admin, requireUser } from "../_shared/http.ts";
import { stripe } from "../_shared/stripe.ts";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"];
const payoutDay = () => {
  const d = (Deno.env.get("STRIPE_PAYOUT_DAY") || "monday").toLowerCase().trim();
  return DAYS.includes(d) ? d : "monday";
};

const site = () => (Deno.env.get("SITE_URL") || "https://www.shopnip.co.uk").replace(/\/$/, "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "POST only" }, 405);
  try {
    const user = await requireUser(req);
    if (!user) return json(req, { error: "Please sign in" }, 401);
    const body = await req.json().catch(() => ({}));
    const refreshOnly = !!(body && body.refresh);
    const db = admin();
    const { data: shop, error } = await db.from("shops").select("id,name,stripe_account_id,stripe_charges_enabled,owner_id").eq("owner_id", user.id).maybeSingle();
    if (error) return json(req, { error: error.message }, 400);
    if (!shop) return json(req, { error: "Register your shop first" }, 404);
    let account = shop.stripe_account_id as string | null;
    if (!account) {
      if (refreshOnly) {
        return json(req, { stripe_account_id: null, stripe_charges_enabled: false });
      }
      const created = await stripe("/accounts", {
        type: "express",
        country: "GB",
        "capabilities[card_payments][requested]": "true",
        "capabilities[transfers][requested]": "true",
        email: user.email || "",
        "business_profile[name]": shop.name || "ShopNip shop",
        "metadata[shop_id]": shop.id,
        // Shops are paid once a week. Day is set by STRIPE_PAYOUT_DAY (monday..friday), default monday.
        "settings[payouts][schedule][interval]": "weekly",
        "settings[payouts][schedule][weekly_anchor]": payoutDay(),
      });
      account = created.id;
      const saved = await db.from("shops").update({ stripe_account_id: account, stripe_charges_enabled: false }).eq("id", shop.id);
      if (saved.error) return json(req, { error: saved.error.message }, 400);
    }

    let acct = await stripe("/accounts/" + account, undefined, "GET");
    // Keep the weekly payout schedule on older accounts too.
    const sched = acct?.settings?.payouts?.schedule || {};
    if (sched.interval !== "weekly" || sched.weekly_anchor !== payoutDay()) {
      try {
        acct = await stripe("/accounts/" + account, {
          "settings[payouts][schedule][interval]": "weekly",
          "settings[payouts][schedule][weekly_anchor]": payoutDay(),
        });
      } catch (_) { /* Stripe may refuse until onboarding is complete; retried next time */ }
    }
    const charges = !!acct.charges_enabled;
    if (charges !== !!shop.stripe_charges_enabled) {
      await db.from("shops").update({ stripe_charges_enabled: charges }).eq("id", shop.id);
    }

    if (refreshOnly) {
      return json(req, { stripe_account_id: account, stripe_charges_enabled: charges });
    }

    const base = site();
    const link = await stripe("/account_links", {
      account,
      type: "account_onboarding",
      refresh_url: base + "/seller.html#overview",
      return_url: base + "/seller.html#overview",
    });
    return json(req, { url: link.url, stripe_account_id: account, stripe_charges_enabled: charges });
  } catch (e) {
    return json(req, { error: e instanceof Error ? e.message : "Could not connect Stripe" }, 400);
  }
});
