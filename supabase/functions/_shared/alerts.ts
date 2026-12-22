// Shop order alerts shared by order-alert (browser-triggered) and order-sweep (pg_cron-triggered).
// WhatsApp: business-started messages must use an approved template. Set TWILIO_WA_TEMPLATE_NEW (and optionally
// TWILIO_WA_TEMPLATE_REMINDER) to the Twilio Content SID (HX...). Variables: 1 order number, 2 item count, 3 total, 4 fulfilment.
// Without a template SID the free-text fallback only delivers inside a 24-hour window (or the Twilio sandbox).

export const SITE = (Deno.env.get("SITE_URL") ?? "https://www.shopnip.co.uk").replace(/\/$/, "");

export function toE164(p: unknown) {
  const d = String(p ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("44")) return "+" + d;
  if (d.length === 11 && d.startsWith("07")) return "+44" + d.slice(1);
  if (d.length === 10 && d.startsWith("7")) return "+44" + d;
  return null;
}
export function prefs(shop: any) {
  const a = shop?.delivery_options?.order_alerts || {};
  let mobile = String(a.mobile || "").trim();
  if (!mobile && toE164(shop?.phone)) mobile = String(shop.phone).trim();
  return { sms: a.sms !== false, whatsapp: a.whatsapp !== false, call: !!a.call, mobile };
}
export function itemCount(o: any) {
  const items = o?.order_items || [];
  const n = items.reduce((t: number, i: any) => t + (+i.qty || 0), 0);
  return n || items.length || 1;
}
function windowFrom(o: any) {
  if (o?.delivery_window) return String(o.delivery_window);
  const m = String(o?.note || "").match(/^Delivery window:\s*(.+)$/m);
  return m ? m[1].trim() : "";
}
export function fulfilmentLabel(o: any) {
  if (o?.fulfilment === "delivery") {
    const w = windowFrom(o);
    return "delivery" + (w ? " (" + w + ")" : "");
  }
  return "click & collect";
}
export function textBody(o: any, reminder = false) {
  const n = itemCount(o);
  const total = (Number(o?.total) || 0).toFixed(2);
  const num = o?.order_number || "a new order";
  const lead = reminder ? "Reminder: ShopNip order" : "New ShopNip order";
  return `${lead} ${num}: ${n} item${n === 1 ? "" : "s"}, £${total}, ${fulfilmentLabel(o)}. Open ShopNip Seller to accept: ${SITE}/seller.html#orders`;
}
export function sayMoney(n: unknown) {
  const v = Math.round((Number(n) || 0) * 100);
  const pounds = Math.floor(v / 100), pence = v % 100;
  if (!pounds && !pence) return "zero pounds";
  if (!pence) return `${pounds} pound${pounds === 1 ? "" : "s"}`;
  if (!pounds) return `${pence} pence`;
  return `${pounds} pound${pounds === 1 ? "" : "s"} and ${pence} pence`;
}
export function speakBody(o: any, reminder = false) {
  const n = itemCount(o);
  const how = o?.fulfilment === "delivery" ? "delivery" : "click and collect";
  const lead = reminder ? "Hello. This is a reminder. You still have a ShopNip order waiting." : "Hello. You have a new ShopNip order.";
  return `${lead} ${n} item${n === 1 ? "" : "s"}, totalling ${sayMoney(o?.total)}. This is for ${how}. Open ShopNip Seller on your phone to accept the order.`;
}
function escXml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!));
}

export function twilioReady() {
  return !!(Deno.env.get("TWILIO_ACCOUNT_SID") && Deno.env.get("TWILIO_AUTH_TOKEN"));
}
export async function twilio(path: string, params: Record<string, string>) {
  const sid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const token = Deno.env.get("TWILIO_AUTH_TOKEN");
  if (!sid || !token) throw new Error("not_configured");
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/${path}`, {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(`${sid}:${token}`), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  if (!r.ok) throw new Error(`Twilio ${r.status}: ${await r.text()}`);
  return r.json();
}

// Records that a reminder or call was sent. Returns false when another caller already sent it.
export async function claimAlert(admin: any, orderId: string, kind: "reminder" | "call") {
  const { data, error } = await admin.from("order_alert_log").upsert({ order_id: orderId, kind }, { onConflict: "order_id,kind", ignoreDuplicates: true }).select("order_id");
  if (error) return !/order_alert_log/.test(error.message || "");
  return !!(data && data.length);
}

export type ShopEvent = "placed" | "reminder" | "call";
export async function sendShopAlert(o: any, event: ShopEvent) {
  const sent: string[] = [], errors: string[] = [];
  const p = prefs(o.shops);
  const to = toE164(p.mobile);
  const wantSms = event === "call" ? false : p.sms;
  const wantWa = event === "call" ? false : p.whatsapp;
  const wantCall = event === "call" ? true : event === "placed" && p.call;
  if (!to || (!wantSms && !wantWa && !wantCall)) return { sent, errors, skipped: "no alerts" };
  const reminder = event === "reminder";
  const body = textBody(o, reminder);
  const smsFrom = Deno.env.get("TWILIO_SMS_FROM");
  const waFrom = Deno.env.get("TWILIO_WHATSAPP_FROM");
  const caller = Deno.env.get("TWILIO_CALLER_ID");
  if (wantSms) {
    if (!smsFrom) errors.push("sms: missing TWILIO_SMS_FROM");
    else {
      try { await twilio("Messages.json", { From: smsFrom, To: to, Body: body }); sent.push("sms"); }
      catch (e) { errors.push("sms: " + String((e as Error).message ?? e)); }
    }
  }
  if (wantWa) {
    if (!waFrom) errors.push("whatsapp: missing TWILIO_WHATSAPP_FROM");
    else {
      const from = waFrom.startsWith("whatsapp:") ? waFrom : `whatsapp:${waFrom}`;
      const tpl = (reminder && Deno.env.get("TWILIO_WA_TEMPLATE_REMINDER")) || Deno.env.get("TWILIO_WA_TEMPLATE_NEW");
      const msg: Record<string, string> = { From: from, To: `whatsapp:${to}` };
      if (tpl) {
        msg.ContentSid = tpl;
        msg.ContentVariables = JSON.stringify({ "1": String(o?.order_number || ""), "2": String(itemCount(o)), "3": (Number(o?.total) || 0).toFixed(2), "4": fulfilmentLabel(o) });
      } else msg.Body = body;
      try { await twilio("Messages.json", msg); sent.push(tpl ? "whatsapp" : "whatsapp_freeform"); }
      catch (e) { errors.push("whatsapp: " + String((e as Error).message ?? e)); }
    }
  }
  if (wantCall) {
    if (!caller) errors.push("call: missing TWILIO_CALLER_ID");
    else {
      try {
        await twilio("Calls.json", { From: caller, To: to, Twiml: `<Response><Say voice="Polly.Amy" language="en-GB">${escXml(speakBody(o, reminder))}</Say></Response>` });
        sent.push("call");
      } catch (e) { errors.push("call: " + String((e as Error).message ?? e)); }
    }
  }
  return { sent, errors };
}
