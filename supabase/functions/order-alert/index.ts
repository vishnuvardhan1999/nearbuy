import { corsHeaders } from "../_shared/http.ts";
// ShopNip order alerts (Supabase Edge Function, Deno). Shop alerts may use SMS, WhatsApp and/or a phone call through Twilio.
// Customer alerts (event customer_*) are SMS only — never WhatsApp.
// The browser calls this fire-and-forget after place_order or a status change. The caller must be signed in and be the
// order's customer or the shop owner.
// Events: placed, reminder, call, regulars_message (shop owner texts opted-in regulars, SMS only),
// customer_accepted, customer_ready, customer_out_for_delivery, customer_completed,
// customer_declined (or customer_rejected), customer_out_of_stock, customer_cancelled.
// Secrets: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN (required to send). Optional: TWILIO_SMS_FROM, TWILIO_WHATSAPP_FROM,
// TWILIO_CALLER_ID, TWILIO_WA_TEMPLATE_NEW, TWILIO_WA_TEMPLATE_REMINDER, SITE_URL. A channel whose From number is missing is skipped.
// Reminders and calls are also sent by order-sweep; order_alert_log makes sure each is sent once.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { SITE, toE164, twilio, twilioReady, claimAlert, sendShopAlert } from "../_shared/alerts.ts";


const json = (req: Request, b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders(req), "Content-Type": "application/json" } });

function customerBody(o: any, event: string) {
  const num = o?.order_number || "your order";
  const shop = o?.shops?.name || "the shop";
  const track = `${SITE}/orders`;
  const ev = event === "customer_rejected" || event === "customer_declined" ? "customer_declined"
    : event === "customer_stock" ? "customer_out_of_stock"
    : event;
  if (ev === "customer_accepted") return `Your ShopNip order ${num} has been accepted by ${shop}. They have checked your items. Track it: ${track}`;
  if (ev === "customer_ready") return `Your ShopNip order ${num} is ready to collect from ${shop}. Track it: ${track}`;
  if (ev === "customer_out_for_delivery") return `Your ShopNip order ${num} is out for delivery. Track it: ${track}`;
  if (ev === "customer_completed") return o?.fulfilment === "delivery" ? `Your ShopNip order ${num} has been delivered. Thanks for shopping local.` : `Your ShopNip order ${num} has been collected. Thanks for shopping local.`;
  const cardBack = o?.payment_method === "card" && Number(o?.amount_paid) > Number(o?.amount_refunded || 0) ? "The refund goes back to your card." : "You have not been charged.";
  if (ev === "customer_declined") return `Sorry, ${shop} couldn’t take your ShopNip order ${num}. ${cardBack}`;
  if (ev === "customer_cancelled") return `Your ShopNip order ${num} has been cancelled. ${cardBack}`;
  if (ev === "customer_out_of_stock") return `${shop} found something out of stock on your ShopNip order ${num}. The order is on hold until you choose what happens, or the shop contacts you. Your total will only go down. Track it: ${track}`;
  return `ShopNip update on order ${num}. Track it: ${track}`;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "POST only" }, 405);
  try {
    const body = await req.json();
    const { order_id, event } = body || {};
    const customerEvent = typeof event === "string" && event.startsWith("customer_");
    const shopEvent = event === "placed" || event === "reminder" || event === "call";
    const regularsEvent = event === "regulars_message";
    if ((!order_id && !regularsEvent) || (!shopEvent && !customerEvent && !regularsEvent)) return json(req, { error: "bad request" }, 400);
    const url = Deno.env.get("SUPABASE_URL")!;
    const user = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: u } = await user.auth.getUser();
    if (!u?.user) return json(req, { error: "sign in" }, 401);
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    if (regularsEvent) {
      const { data: shop, error: shopErr } = await admin.from("shops").select("id,name,owner_id,status,active").eq("owner_id", u.user.id).maybeSingle();
      if (shopErr || !shop) return json(req, { error: "No shop is linked to this account" }, 403);
      const { data: recent } = await admin.from("shop_regular_sends").select("created_at").eq("shop_id", shop.id).gt("created_at", new Date(Date.now() - 10 * 60 * 1000).toISOString()).limit(1);
      if (recent && recent.length) return json(req, { error: "Please wait a few minutes before sending another text" }, 429);
      const listingId = body.listing_id || null;
      let text = String(body.message || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
      let kind: "message" | "deal" = "message";
      if (listingId) {
        const { data: listing } = await admin.from("shop_listings").select("id,name,retail_price,compare_at_price,shop_id,active").eq("id", listingId).maybeSingle();
        if (!listing || listing.shop_id !== shop.id || !listing.active) return json(req, { error: "That deal is not available" }, 400);
        if (!(Number(listing.compare_at_price) > Number(listing.retail_price))) return json(req, { error: "Start a deal first, then text it to regulars" }, 400);
        const price = Number(listing.retail_price).toFixed(2);
        const was = Number(listing.compare_at_price).toFixed(2);
        text = `${shop.name}: ${listing.name} is £${price}, was £${was}. Order on ShopNip: ${SITE}/#shop=${shop.id}`;
        kind = "deal";
      } else {
        if (text.length < 1) return json(req, { error: "Write a short message first" }, 400);
        if (text.length > 240) return json(req, { error: "Keep the message to 240 characters" }, 400);
        const link = `${SITE}/#shop=${shop.id}`;
        if (!text.includes(link)) text = `${shop.name}: ${text} ${link}`;
        if (text.length > 320) text = text.slice(0, 317) + "...";
      }
      const { data: targets, error: tErr } = await admin.from("shop_regular_optins").select("customer_id").eq("shop_id", shop.id).eq("opted_in", true);
      if (tErr) return json(req, { error: "Could not load regulars" }, 500);
      const opted = (targets || []).map((r: any) => r.customer_id).filter(Boolean);
      if (!opted.length) return json(req, { ok: true, sent: 0, skipped: 0 });
      const { data: orders } = await admin.from("orders").select("customer_id,customer_phone,status,kind,created_at")
        .eq("shop_id", shop.id).in("customer_id", opted).filter("status", "not.in", "(cancelled,rejected)").order("created_at", { ascending: false });
      const counts: Record<string, number> = {};
      const phoneBy: Record<string, string> = {};
      for (const o of orders || []) {
        if (o.kind === "restock") continue;
        const id = o.customer_id;
        if (!id) continue;
        counts[id] = (counts[id] || 0) + 1;
        if (!phoneBy[id] && o.customer_phone) phoneBy[id] = o.customer_phone;
      }
      const recipients = opted.filter((id: string) => (counts[id] || 0) >= 2);
      const smsFrom = Deno.env.get("TWILIO_SMS_FROM");
      if (!twilioReady()) return json(req, { ok: false, reason: "not_configured" });
      if (!smsFrom) return json(req, { ok: false, reason: "not_configured" });
      let sent = 0, skipped = 0;
      const cap = recipients.slice(0, 50);
      for (const id of cap) {
        const to = toE164(phoneBy[id]);
        if (!to) { skipped++; continue; }
        try { await twilio("Messages.json", { From: smsFrom, To: to, Body: text }); sent++; }
        catch { skipped++; }
      }
      skipped += Math.max(0, recipients.length - cap.length);
      await admin.from("shop_regular_sends").insert({ shop_id: shop.id, recipient_count: sent, kind, listing_id: listingId });
      return json(req, { ok: sent > 0 || recipients.length === 0, sent, skipped });
    }
    const { data: o, error } = await admin.from("orders").select("*,shops!shop_id(name,phone,address,owner_id,delivery_options),order_items(name,qty,unit_price)").eq("id", order_id).maybeSingle();
    if (error || !o) return json(req, { error: "order not found" }, 404);
    const isCustomer = o.customer_id === u.user.id, isOwner = o.shops?.owner_id === u.user.id;
    if (!isCustomer && !isOwner) return json(req, { error: "forbidden" }, 403);
    if (event === "placed" && o.status !== "placed") return json(req, { skipped: "status mismatch" });
    if ((event === "reminder" || event === "call") && o.status !== "placed") return json(req, { skipped: "status mismatch" });
    if (!twilioReady()) return json(req, { ok: false, reason: "not_configured" });

    const sent: string[] = [];
    const errors: string[] = [];
    const smsFrom = Deno.env.get("TWILIO_SMS_FROM");

    // Customer path: SMS only. Never WhatsApp, never a phone call.
    if (customerEvent) {
      const to = toE164(o.customer_phone);
      if (!to) return json(req, { ok: true, skipped: "no customer mobile" });
      const body = customerBody(o, event);
      if (!smsFrom) errors.push("sms: missing TWILIO_SMS_FROM");
      else {
        try { await twilio("Messages.json", { From: smsFrom, To: to, Body: body }); sent.push("sms"); }
        catch (e) { errors.push("sms: " + String((e as Error).message ?? e)); }
      }
      return json(req, { ok: sent.length > 0, sent, errors: errors.length ? errors : undefined });
    }

    if ((event === "reminder" || event === "call") && !(await claimAlert(admin, o.id, event))) return json(req, { skipped: "already sent" });
    const r = await sendShopAlert(o, event);
    if (r.skipped) return json(req, { ok: true, skipped: r.skipped });
    return json(req, { ok: r.sent.length > 0, sent: r.sent, errors: r.errors.length ? r.errors : undefined });
  } catch (e) {
    console.error(e);
    const msg = String((e as Error).message ?? e);
    if (msg === "not_configured") return json(req, { ok: false, reason: "not_configured" });
    return json(req, { error: msg }, 500);
  }
});
