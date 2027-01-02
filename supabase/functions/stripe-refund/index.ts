// Refunds a captured card payment, never more than amount_paid - amount_refunded - card_refunded_to_wallet.
// destination "card" (default): Stripe refund, reversing the shop's transfer.
// destination "wallet": the customer gets ShopNip wallet credit instead; the same amount is pulled back from the
// shop's Stripe balance with a transfer reversal, so the shop pays for the refund either way.
import { corsHeaders, json, admin, requireUser, callerIsAdmin } from "../_shared/http.ts";
import { pence, stripe } from "../_shared/stripe.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "POST only" }, 405);
  try {
    const user = await requireUser(req);
    if (!user) return json(req, { error: "Please sign in" }, 401);
    const body = await req.json();
    const order_id = body.order_id;
    const destination = body.destination === "wallet" ? "wallet" : "card";
    if (!order_id) return json(req, { error: "Missing order" }, 400);
    const db = admin();
    const { data: order, error } = await db.from("orders").select("id,shop_id,customer_id,order_number,payment_method,stripe_payment_intent_id,amount_paid,amount_refunded,card_refunded_to_wallet,payment_status").eq("id", order_id).maybeSingle();
    if (error || !order) return json(req, { error: "Order not found" }, 404);
    const { data: shop } = await db.from("shops").select("owner_id").eq("id", order.shop_id).maybeSingle();
    const adm = await callerIsAdmin(user);
    if (shop?.owner_id !== user.id && !adm) return json(req, { error: "Only the shop can refund this card" }, 403);
    if (order.payment_method !== "card" || !order.stripe_payment_intent_id) return json(req, { error: "This order was not paid by card" }, 400);
    const left = Math.round((Number(order.amount_paid) - Number(order.amount_refunded) - Number(order.card_refunded_to_wallet || 0)) * 100) / 100;
    if (left <= 0) return json(req, { error: "Nothing left to refund on the card" }, 400);
    let want = body.amount == null ? left : Math.round(Number(body.amount) * 100) / 100;
    if (!(want > 0)) return json(req, { error: "Enter a refund amount" }, 400);
    if (want > left + 0.001) return json(req, { error: "That is more than the customer paid on the card" }, 400);
    want = Math.min(want, left);

    if (destination === "wallet") {
      if (!order.customer_id) return json(req, { error: "This order has no customer account to refund to" }, 400);
      // The wallet credit is the source of truth and is checked under a row lock, so it goes first.
      const credited = await db.rpc("card_refund_to_wallet", {
        p_order: order.id,
        p_amount: want,
        p_by: user.id,
        p_reason: typeof body.reason === "string" ? body.reason.slice(0, 200) : null,
      });
      if (credited.error) return json(req, { error: credited.error.message }, 400);
      let reversal: string | null = null;
      let warning: string | null = null;
      try {
        const pi = await stripe("/payment_intents/" + order.stripe_payment_intent_id + "?expand[]=latest_charge", undefined, "GET");
        const transfer = typeof pi.latest_charge === "object" ? pi.latest_charge?.transfer : null;
        if (!transfer) throw new Error("No shop transfer found on this payment");
        const r = await stripe("/transfers/" + transfer + "/reversals", {
          amount: String(pence(want)),
          "metadata[order_id]": order.id,
          "metadata[reason]": "refund_to_wallet",
        });
        reversal = r.id;
      } catch (e) {
        warning = e instanceof Error ? e.message : "Transfer reversal failed";
        await db.from("order_events").insert({
          order_id: order.id,
          status: "refunded_to_wallet",
          note: "ShopNip to recover £" + want.toFixed(2) + " from the shop's Stripe balance (" + warning.slice(0, 120) + ")",
          by_user: user.id,
        });
      }
      return json(req, { refunded: want, destination, card_left: Math.round((left - want) * 100) / 100, wallet: credited.data, transfer_reversal: reversal, warning });
    }

    const refund = await stripe("/refunds", {
      payment_intent: order.stripe_payment_intent_id,
      amount: String(pence(want)),
      reverse_transfer: "true",
    });
    const refunded = Math.round((Number(order.amount_refunded) + want) * 100) / 100;
    const status = refunded + Number(order.card_refunded_to_wallet || 0) + 0.001 >= Number(order.amount_paid) ? "refunded" : "partially_refunded";
    const saved = await db.from("orders").update({ amount_refunded: refunded, payment_status: status }).eq("id", order.id);
    if (saved.error) return json(req, { error: saved.error.message }, 400);
    return json(req, { refunded: want, destination, amount_refunded: refunded, payment_status: status, stripe_refund: refund.id });
  } catch (e) {
    return json(req, { error: e instanceof Error ? e.message : "Could not refund the card" }, 400);
  }
});
