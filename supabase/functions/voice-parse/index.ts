// ShopNip · voice-parse. Turns a shopping transcript into items + preferences.
// Uses xAI (OpenAI-compatible) when XAI_API_KEY is set, otherwise OPENAI_API_KEY.
// If neither secret is set, returns { fallback: true } so the browser uses the rule-based parser.
// Rate-limited per device_id. verify_jwt is off so guests can shop by voice; the anon key is still required by the gateway.
import { CORS, json, admin } from "../_shared/http.ts";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 20;
const MAX_LEN = 400;

const SCHEMA = `Return JSON only, no markdown:
{"intent":"shop"|"help"|"confirm"|"checkout","topic":"delivery"|"collect"|"how"|"track"|null,
 "items":[{"name":string,"quantity":number,"unit":string|null,"size":string|null}],
 "preferences":{"sort":"cheapest"|"fastest"|"nearest"|null,"fulfilment":"delivery"|"collect"|null,"shop":string|null,"when":string|null}}
UK grocery and convenience shopping. Keep item names short (e.g. "basmati rice", "milk"). Quantity is a number.`;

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

async function rateLimit(device: string) {
  const db = admin();
  const id = device.slice(0, 80) || "anon";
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
  if ((data.hits || 0) >= MAX_HITS) return false;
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
    intent: ["shop", "help", "confirm", "checkout"].includes(String(j.intent)) ? j.intent : (items.length ? "shop" : "help"),
    topic: j.topic ? String(j.topic).slice(0, 24) : null,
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
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const transcript = String(body.transcript || "").trim().slice(0, MAX_LEN);
    const device = String(body.device_id || req.headers.get("x-forwarded-for") || "anon");
    if (!transcript) return json({ error: "transcript required" }, 400);

    try {
      const ok = await rateLimit(device);
      if (!ok) return json({ error: "rate limited", fallback: true }, 429);
    } catch (_) {
      // Table may not exist yet; still parse.
    }

    const cfg = modelCfg();
    if (!cfg) return json({ fallback: true, reason: "no_llm_key" });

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
    if (!r.ok) return json({ fallback: true, reason: "llm_http_" + r.status });
    const out = await r.json();
    const text = out?.choices?.[0]?.message?.content || "";
    let parsed: Record<string, unknown> = {};
    try { parsed = JSON.parse(text); } catch { return json({ fallback: true, reason: "bad_json" }); }
    return json(clean(parsed));
  } catch (e) {
    return json({ fallback: true, reason: String((e as Error).message || e) });
  }
});
