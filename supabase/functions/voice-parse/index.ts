// ShopNip · voice-parse. Turns a shopping transcript into items + preferences.
// Uses xAI (OpenAI-compatible) when XAI_API_KEY is set, otherwise OPENAI_API_KEY.
// If neither secret is set, returns { fallback: true } so the browser uses the rule-based parser.
// Rate-limited per device_id. verify_jwt is off so guests can shop by voice; the anon key is still required by the gateway.
import { corsHeaders, json, admin } from "../_shared/http.ts";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 20;
const MAX_IP_HITS = 40;
const MAX_LEN = 400;

const SCHEMA = `Return JSON only, no markdown:
{"intent":"shop"|"help"|"confirm"|"checkout"|"more"|"setqty"|"remove"|"cheaper"|"othershop"|"retry","topic":"delivery"|"collect"|"how"|"track"|null,
 "items":[{"name":string,"quantity":number,"unit":string|null,"size":string|null}],
 "preferences":{"sort":"cheapest"|"fastest"|"nearest"|null,"fulfilment":"delivery"|"collect"|null,"shop":string|null,"when":string|null},
 "quantity":number|null,"name":string|null}
UK grocery, stationery and convenience shopping. Keep item names short (e.g. "basmati rice", "milk", "c4 envelopes"). Quantity is a number.
This is a conversation. Follow-up phrases are intents, not products:
- add to basket / add it / add them / yes / ok / okay / do it / go ahead => intent confirm, items []
- checkout / go to checkout / pay => intent checkout, items []
- more / add 2 more => intent more, quantity N
- make it 3 / change to 3 => intent setqty, quantity N
- remove X / cancel => intent remove or retry
- cheaper => intent cheaper; different shop / another shop => intent othershop
Strip filler before naming products: can you, please, I want, add, basket, cart.
Never treat "add", "basket", "cart", "items" or "checkout" as item names.
Speech mistakes are common. "search for X and add N items to cart/basket" means product X, quantity N, and the shopper wants it added. cart/card/cut/cat/basket/bucket all mean cart.
"World Bank Seaford envelopes" is likely "board back envelopes". Return the intended product name, not the misheard filler.
If the user asked to add, set intent to "shop" and include the product with that quantity. The app adds it.
Local delivery is card only. Pay at the shop is only for click and collect.`;

function modelCfg() {
  const xai = Deno.env.get("XAI_API_KEY");
  if (xai) {
    return {
      key: xai,
      url: "https://api.x.ai/v1/chat/completions",
      model: Deno.env.get("XAI_MODEL") || "grok-3-mini",
    };
  }
  const oai = Deno.env.get("OPENAI_API_KEY");
  if (oai) {
    return {
      key: oai,
      url: "https://api.openai.com/v1/chat/completions",
      model: Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini",
    };
  }
  return null;
}

function clientIp(req: Request) {
  const forwarded = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim().slice(0, 80);
}

async function rateLimit(key: string, maxHits: number) {
  const db = admin();
  const id = key.slice(0, 80) || "anon";
  const { data } = await db.from("voice_parse_hits").select("device_id,window_start,hits").eq("device_id", id).maybeSingle();
  const now = Date.now();
  if (!data) {
    await db.from("voice_parse_hits").upsert({ device_id: id, window_start: new Date(now).toISOString(), hits: 1 });
    return true;
  }
  const start = Date.parse(data.window_start);
  if (!start || now - start > WINDOW_MS) {
    await db.from("voice_parse_hits").update({ window_start: new Date(now).toISOString(), hits: 1 }).eq("device_id", id);
    return true;
  }
  if ((data.hits || 0) >= maxHits) return false;
  await db.from("voice_parse_hits").update({ hits: (data.hits || 0) + 1 }).eq("device_id", id);
  return true;
}

function clean(j: Record<string, unknown>) {
  const itemsIn = Array.isArray(j.items) ? j.items : [];
  const items = itemsIn.slice(0, 20).map((raw) => {
    const it = (raw || {}) as Record<string, unknown>;
    return {
      name: String(it.name || "").trim().slice(0, 80),
      quantity: Math.max(0.25, Math.min(99, Number(it.quantity) || 1)),
      unit: it.unit ? String(it.unit).slice(0, 16) : null,
      size: it.size ? String(it.size).slice(0, 24) : null,
    };
  }).filter((it) => it.name);
  const p = (j.preferences || {}) as Record<string, unknown>;
  const sort = ["cheapest", "fastest", "nearest"].includes(String(p.sort)) ? p.sort : null;
  const fulfilment = ["delivery", "collect"].includes(String(p.fulfilment)) ? p.fulfilment : null;
  return {
    intent: ["shop", "help", "confirm", "checkout", "more", "setqty", "remove", "cheaper", "othershop", "retry"].includes(String(j.intent)) ? j.intent : (items.length ? "shop" : "help"),
    topic: j.topic ? String(j.topic).slice(0, 24) : null,
    quantity: j.quantity != null ? Math.max(1, Math.min(99, Number(j.quantity) || 1)) : null,
    name: j.name ? String(j.name).slice(0, 80) : null,
    items,
    preferences: {
      sort,
      fulfilment,
      shop: p.shop ? String(p.shop).slice(0, 60) : null,
      when: p.when ? String(p.when).slice(0, 24) : null,
    },
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "POST only" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const transcript = String(body.transcript || "").trim().slice(0, MAX_LEN);
    const device = String(body.device_id || "anon").slice(0, 80);
    const ip = clientIp(req);
    if (!transcript) return json(req, { error: "transcript required" }, 400);

    try {
      const deviceOk = await rateLimit("dev:" + device, MAX_HITS);
      const ipOk = ip ? await rateLimit("ip:" + ip, MAX_IP_HITS) : true;
      if (!deviceOk || !ipOk) return json(req, { error: "rate limited", fallback: true }, 429);
    } catch (_) {
      // Table may not exist yet; still parse.
    }

    const cfg = modelCfg();
    if (!cfg) return json(req, { fallback: true, reason: "no_llm_key" });

    const r = await fetch(cfg.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SCHEMA },
          { role: "user", content: transcript },
        ],
      }),
    });
    if (!r.ok) return json(req, { fallback: true, reason: "llm_http_" + r.status });
    const out = await r.json();
    const text = out?.choices?.[0]?.message?.content || "";
    let parsed: Record<string, unknown> = {};
    try { parsed = JSON.parse(text); } catch { return json(req, { fallback: true, reason: "bad_json" }); }
    return json(req, clean(parsed));
  } catch (e) {
    return json(req, { fallback: true, reason: String((e as Error).message || e) });
  }
});
