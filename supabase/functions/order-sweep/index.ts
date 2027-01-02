// ShopNip order sweep (Supabase Edge Function, Deno), run every minute by pg_cron.
// Sends the shop reminder (3 min) and the phone call (8 min) for orders still waiting to be accepted, so alerts
// reach shops that don't have ShopNip Seller open. order_alert_log stops the browser and this job double-sending.
// Auth: header x-cron-secret must equal ORDER_SWEEP_SECRET, or if that isn't set, the Vault secret
// 'order_sweep_secret' (read via the service-role-only order_sweep_secret() function). Deployed with verify_jwt = false.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { claimAlert, sendShopAlert, twilioReady } from "../_shared/alerts.ts";
import { stripe } from "../_shared/stripe.ts";

const REMINDER_MIN = 3, CALL_MIN = 8, LOOKBACK_MIN = 30;
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

function sameSecret(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let secret = Deno.env.get("ORDER_SWEEP_SECRET") ?? "";
  if (!secret) secret = String((await admin.rpc("order_sweep_secret")).data ?? "");
  if (!sameSecret(req.headers.get("x-cron-secret") ?? "", secret)) return json({ error: "forbidden" }, 403);
  let expired: { data?: { unpaid_card?: string[] } | null } = {};
  try { expired = await admin.rpc("expire_unaccepted_orders"); } catch (e) { console.error("expire_unaccepted_orders", e); }
  const unpaid = Array.isArray(expired.data?.unpaid_card) ? expired.data.unpaid_card as string[] : [];
  for (const id of unpaid) {
    const { data: order } = await admin.from("orders").select("stripe_payment_intent_id,payment_status").eq("id", id).maybeSingle();
    if (!order?.stripe_payment_intent_id || order.payment_status === "paid") continue;
    try {
      const pi = await stripe("/payment_intents/" + order.stripe_payment_intent_id, undefined, "GET");
      if (["requires_payment_method", "requires_confirmation", "requires_action", "requires_capture"].includes(pi.status)) {
        await stripe("/payment_intents/" + pi.id + "/cancel", {});
      }
    } catch (e) {
      console.error("Could not cancel unpaid card hold", id, e);
    }
  }
  if (!twilioReady()) return json({ ok: false, reason: "not_configured", expired: expired.data ?? null });
  const now = Date.now();
  const { data: orders, error } = await admin.from("orders")
    .select("*,shops!shop_id(name,phone,address,owner_id,delivery_options),order_items(name,qty,unit_price)")
    .eq("status", "placed")
    .lt("created_at", new Date(now - REMINDER_MIN * 60e3).toISOString())
    .gt("created_at", new Date(now - LOOKBACK_MIN * 60e3).toISOString())
    .limit(100);
  if (error) return json({ error: error.message }, 500);
  const done: Record<string, string[]> = {};
  for (const o of orders || []) {
    if (o.kind === "restock") continue;
    const age = (now - new Date(o.placed_at || o.created_at).getTime()) / 60e3;
    const due: ("reminder" | "call")[] = [];
    if (age >= REMINDER_MIN) due.push("reminder");
    if (age >= CALL_MIN) due.push("call");
    for (const ev of due) {
      if (!(await claimAlert(admin, o.id, ev))) continue;
      const r = await sendShopAlert(o, ev);
      (done[o.order_number || o.id] ||= []).push(ev + ":" + (r.sent.join("+") || r.skipped || "failed"));
      if (r.errors.length) console.error(o.id, ev, r.errors);
    }
  }
  return json({ ok: true, checked: (orders || []).length, sent: done });
});
