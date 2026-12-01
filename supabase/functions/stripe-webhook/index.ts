// Stripe webhook. Accept either signing secret, then update the shop or the order.
// Events: account.updated, payment_intent.succeeded, payment_intent.amount_capturable_updated,
// payment_intent.payment_failed, charge.refunded. Include connected-account events in Stripe.
// Shop subscription (platform account): customer.subscription.created/updated/deleted keep shops.sub_* in step.
// Direct Debit (only when DIRECT_DEBIT_ENABLED = "true"): checkout.session.completed, invoice.paid, invoice.payment_failed,
// mandate.updated keep shops.dd_* in step. A failed payment marks the shop failed and emails the admin. It never hides the shop.
import { admin } from "../_shared/http.ts";
import { verifyStripe, stripeDD } from "../_shared/stripe.ts";

async function mark(db: ReturnType<typeof admin>, obj: any, status: string, extra: Record<string, unknown>) {
  const oid = obj.metadata?.order_id;
  const q = db.from("orders").select("id,payment_status,amount_paid");
  const { data: order } = await (oid ? q.eq("id", oid) : q.eq("stripe_payment_intent_id", obj.id)).maybeSingle();
  if (!order) return;
  if (["paid", "refunded", "partially_refunded"].includes(order.payment_status) && status === "authorised") return;
  if (["refunded", "partially_refunded"].includes(order.payment_status) && status === "paid") return;
  await db.from("orders").update({ payment_status: status, stripe_payment_intent_id: obj.id, ...extra }).eq("id", order.id);
}

const SUB_STATUS: Record<string, string> = {
  trialing: "trialing", active: "active", past_due: "past_due", canceled: "cancelled", unpaid: "unpaid",
  incomplete: "incomplete", incomplete_expired: "cancelled", paused: "past_due",
};

async function syncSubscription(db: ReturnType<typeof admin>, sub: any) {
  const shopId = sub.metadata?.shop_id;
  const patch: Record<string, unknown> = {
    sub_status: SUB_STATUS[sub.status] || "none",
    stripe_subscription_id: sub.id,
    sub_trial_ends_at: sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null,
    sub_current_period_end: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
  };
  if (!patch.sub_trial_ends_at) delete patch.sub_trial_ends_at;   // keep the record that the free month was used
  const q = db.from("shops").update(patch);
  if (shopId) await q.eq("id", shopId);
  else if (sub.customer) await q.eq("stripe_customer_id", sub.customer);
}

// ---- Direct Debit (Bacs) for the monthly seller service fee ------------------------------------------------------------
const ddEnabled = () => (Deno.env.get("DIRECT_DEBIT_ENABLED") || "").toLowerCase() === "true";
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

async function emailAdmin(subject: string, lines: string[]) {
  const to = (Deno.env.get("ADMIN_EMAIL") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const key = Deno.env.get("RESEND_API_KEY");
  if (!to.length || !key) { console.error("Direct Debit alert not emailed: ADMIN_EMAIL or RESEND_API_KEY missing"); return; }
  const adminSite = (Deno.env.get("ADMIN_SITE_URL") ?? "").replace(/\/$/, "");
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#14202e;max-width:560px"><h2 style="margin:0 0 10px">${esc(subject)}</h2>${lines.map((l) => `<p style="margin:0 0 8px">${esc(l)}</p>`).join("")}${adminSite ? `<p><a href="${esc(adminSite)}/#shops">Open the admin Shops list</a></p>` : ""}<p style="color:#667085;font-size:12px">The shop has not been hidden. You decide what to do, as the seller terms say.</p></div>`;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: Deno.env.get("EMAIL_FROM") ?? "ShopNip <orders@shopnip.co.uk>", to, subject, html }),
    });
    if (!r.ok) console.error("Resend " + r.status);
  } catch (e) { console.error(e); }
}

const subOf = (inv: any): string | null =>
  (typeof inv.subscription === "string" ? inv.subscription : inv.subscription?.id) || inv.parent?.subscription_details?.subscription || null;
const shopIdOf = (inv: any): string | null =>
  inv.subscription_details?.metadata?.shop_id || inv.parent?.subscription_details?.metadata?.shop_id || null;

async function ddShopForInvoice(db: ReturnType<typeof admin>, inv: any) {
  const sub = subOf(inv), sid = shopIdOf(inv);
  const cols = "id,name,dd_status,dd_subscription_id";
  if (sub) {
    const { data } = await db.from("shops").select(cols).eq("dd_subscription_id", sub).maybeSingle();
    if (data) return { shop: data, sub };
  }
  // Invoice arrived before checkout.session.completed: match on the shop id we put on the subscription.
  if (sid && sub) {
    const { data } = await db.from("shops").select(cols).eq("id", sid).maybeSingle();
    if (data && !data.dd_subscription_id) return { shop: data, sub };
  }
  return null;
}

async function ddFailed(db: ReturnType<typeof admin>, shop: any, why: string) {
  const { data: moved } = await db.from("shops").update({ dd_status: "failed", dd_failed_at: new Date().toISOString() })
    .eq("id", shop.id).neq("dd_status", "failed").select("id");
  if (moved?.length) {
    await emailAdmin(`Direct Debit failed · ${shop.name || "shop"}`, [`${shop.name || "A shop"}'s monthly service fee Direct Debit did not go through.`, why, "The shop's plan page now asks them to set up Direct Debit again."]);
  }
}

async function ddEvent(db: ReturnType<typeof admin>, event: any): Promise<boolean> {
  const obj = event.data?.object || {};
  if (event.type === "checkout.session.completed") {
    if (obj.mode !== "subscription" || obj.metadata?.dd !== "1" || !obj.metadata?.shop_id) return false;
    const sub = typeof obj.subscription === "string" ? obj.subscription : obj.subscription?.id;
    const { data: cur } = await db.from("shops").select("dd_status,dd_subscription_id").eq("id", obj.metadata.shop_id).maybeSingle();
    const patch: Record<string, unknown> = { dd_subscription_id: sub || null };
    if (obj.customer) patch.stripe_customer_id = obj.customer;
    const alreadyPaid = cur?.dd_subscription_id === sub && cur?.dd_status === "active";
    if (!alreadyPaid) patch.dd_status = obj.payment_status === "paid" ? "active" : "pending";
    if (patch.dd_status === "active") patch.dd_last_paid_at = new Date().toISOString();
    await db.from("shops").update(patch).eq("id", obj.metadata.shop_id);
    return true;
  }
  if (event.type === "invoice.paid") {
    const hit = await ddShopForInvoice(db, obj);
    if (!hit) return false;
    await db.from("shops").update({ dd_status: "active", dd_subscription_id: hit.sub, dd_last_paid_at: new Date().toISOString() }).eq("id", hit.shop.id);
    return true;
  }
  if (event.type === "invoice.payment_failed") {
    const hit = await ddShopForInvoice(db, obj);
    if (!hit) return false;
    if (!hit.shop.dd_subscription_id) await db.from("shops").update({ dd_subscription_id: hit.sub }).eq("id", hit.shop.id);
    await ddFailed(db, hit.shop, "Stripe reported the payment as failed" + (obj.attempt_count ? ` (attempt ${obj.attempt_count})` : "") + ".");
    return true;
  }
  if (event.type === "mandate.updated" && obj.status === "inactive" && obj.payment_method) {
    const pmId = typeof obj.payment_method === "string" ? obj.payment_method : obj.payment_method.id;
    const pm = await stripeDD("/payment_methods/" + pmId, undefined, "GET");
    if (!pm?.customer || pm.type !== "bacs_debit") return false;
    const { data: shop } = await db.from("shops").select("id,name,dd_status").eq("stripe_customer_id", pm.customer).in("dd_status", ["pending", "active"]).maybeSingle();
    if (!shop) return false;
    await ddFailed(db, shop, "The Direct Debit mandate was cancelled or is no longer valid.");
    return true;
  }
  return false;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
  const raw = await req.text();
  try {
    await verifyStripe(raw, req.headers.get("stripe-signature"));
  } catch (e) {
    return new Response(e instanceof Error ? e.message : "Bad signature", { status: 400 });
  }
  const event = JSON.parse(raw);
  const obj = event.data?.object || {};
  const db = admin();
  try {
    if (ddEnabled() && ["checkout.session.completed", "invoice.paid", "invoice.payment_failed", "mandate.updated"].includes(event.type) && await ddEvent(db, event)) {
      // handled as a Direct Debit event
    } else if (event.type?.startsWith("customer.subscription.") && obj.id) {
      await syncSubscription(db, obj);
    } else if (event.type === "account.updated" && obj.id) {
      await db.from("shops").update({ stripe_charges_enabled: !!obj.charges_enabled }).eq("stripe_account_id", obj.id);
    } else if (event.type === "payment_intent.amount_capturable_updated" && obj.id) {
      await mark(db, obj, "authorised", {});
    } else if (event.type === "payment_intent.succeeded" && obj.id) {
      await mark(db, obj, "paid", { amount_paid: (Number(obj.amount_received) || 0) / 100 });
    } else if (event.type === "payment_intent.payment_failed" && obj.id) {
      await mark(db, obj, "failed", {});
    } else if (event.type === "charge.refunded" && obj.payment_intent) {
      const { data: order } = await db.from("orders").select("id,amount_paid").eq("stripe_payment_intent_id", obj.payment_intent).maybeSingle();
      if (order) {
        const refunded = Math.min(Number(order.amount_paid) || 0, (Number(obj.amount_refunded) || 0) / 100);
        const status = refunded + 0.001 >= Number(order.amount_paid) && Number(order.amount_paid) > 0 ? "refunded" : "partially_refunded";
        await db.from("orders").update({ amount_refunded: refunded, payment_status: status }).eq("id", order.id);
      }
    }
  } catch (e) {
    return new Response(e instanceof Error ? e.message : "Could not apply the event", { status: 500 });
  }
  return new Response(JSON.stringify({ received: true }), { headers: { "Content-Type": "application/json" } });
});
