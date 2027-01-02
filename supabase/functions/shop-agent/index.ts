// ShopNip · shop-agent. Conversation + tool calling for the chat/voice assistant.
// verify_jwt is off so guests can shop. Rate-limited per device and IP, same as voice-parse.
// Uses xAI when XAI_API_KEY is set, otherwise OPENAI_API_KEY. No key => 503 so the browser falls back.
import { corsHeaders, json, admin } from "../_shared/http.ts";
import { runShopAgent } from "./core.mjs";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 20;
const MAX_IP_HITS = 40;
const PUBLIC_COLS = "id,shop_id,sku,name,image,category,retail_price,stock";

function modelCfg() {
  const xai = Deno.env.get("XAI_API_KEY");
  if (xai) {
    return {
      key: xai,
      url: "https://api.x.ai/v1/chat/completions",
      model: Deno.env.get("SHOP_AGENT_MODEL") || "grok-4.3",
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

function miles(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = 3959;
  const dLat = (bLat - aLat) * Math.PI / 180;
  const dLng = (bLng - aLng) * Math.PI / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(s)));
}

function foodType(shop: { delivery_options?: { shop_type?: string }; name?: string } | null) {
  const t = String(shop?.delivery_options?.shop_type || "").toLowerCase();
  if (["rest", "take", "restaurant", "takeaway"].includes(t)) return t;
  return "";
}

function scoreName(query: string, name: string, category: string) {
  const q = query.toLowerCase();
  const hay = (name + " " + category).toLowerCase();
  if (hay.includes(q)) return 1;
  const words = q.split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return 0;
  const hit = words.filter((w) => hay.includes(w)).length;
  return hit / words.length;
}

async function searchFallback(opts: {
  query: string;
  shop_id?: string | null;
  max_price?: number | null;
  location?: { lat?: number; lng?: number; radius?: number };
}) {
  const db = admin();
  let q = db.from("shop_listings").select(PUBLIC_COLS + ",shops!inner(id,name,lat,lng,active,status,delivery_options)")
    .eq("active", true)
    .gt("retail_price", 0)
    .eq("shops.active", true)
    .eq("shops.status", "approved")
    .limit(80);
  if (opts.shop_id) q = q.eq("shop_id", opts.shop_id);
  if (opts.max_price != null) q = q.lte("retail_price", opts.max_price);
  const like = "%" + opts.query.replace(/[^a-zA-Z0-9 ]+/g, " ").replace(/\s+/g, " ").trim() + "%";
  q = q.or(`name.ilike.${like},category.ilike.${like}`);
  const { data, error } = await q;
  if (error) throw error;
  const loc = opts.location || {};
  const radius = Number(loc.radius) || 5;
  return (data || []).map((row: Record<string, unknown>) => {
    const shop = (row.shops || {}) as { id?: string; name?: string; lat?: number; lng?: number; delivery_options?: { shop_type?: string } };
    return {
      listing_id: row.id,
      shop_id: row.shop_id,
      sku: row.sku,
      name: row.name,
      image: row.image,
      category: row.category,
      retail_price: row.retail_price,
      stock: row.stock,
      shop_name: shop.name,
      shop_type: foodType(shop),
      lat: shop.lat,
      lng: shop.lng,
      score: scoreName(opts.query, String(row.name || ""), String(row.category || "")),
    };
  }).filter((row) => {
    if (loc.lat == null || loc.lng == null || row.lat == null || row.lng == null) return true;
    return miles(Number(loc.lat), Number(loc.lng), Number(row.lat), Number(row.lng)) <= radius;
  }).sort((a, b) => b.score - a.score || Number(a.retail_price) - Number(b.retail_price)).slice(0, 12);
}

async function searchProducts(opts: {
  query: string;
  shop_id?: string | null;
  max_price?: number | null;
  location?: { lat?: number; lng?: number; radius?: number };
}) {
  const db = admin();
  const loc = opts.location || {};
  const { data, error } = await db.rpc("search_shop_listings", {
    p_query: opts.query,
    p_shop_id: opts.shop_id || null,
    p_max_price: opts.max_price ?? null,
    p_lat: loc.lat ?? null,
    p_lng: loc.lng ?? null,
    p_radius_miles: loc.radius ?? 5,
    p_limit: 12,
  });
  if (!error && Array.isArray(data)) return data;
  return searchFallback(opts);
}

async function lookupListing(id: string) {
  if (!id) return null;
  const db = admin();
  const { data } = await db.from("shop_listings").select(PUBLIC_COLS + ",shops!inner(id,name,delivery_options,active,status)")
    .eq("id", id)
    .eq("active", true)
    .maybeSingle();
  if (!data) return null;
  const shop = (data as { shops?: { name?: string; delivery_options?: { shop_type?: string }; active?: boolean; status?: string } }).shops;
  if (shop && (shop.active === false || (shop.status && shop.status !== "approved"))) return null;
  return {
    listing_id: data.id,
    shop_id: data.shop_id,
    sku: data.sku,
    name: data.name,
    image: data.image,
    category: data.category,
    retail_price: data.retail_price,
    stock: data.stock,
    shop_name: shop?.name || null,
    shop_type: foodType(shop || null),
  };
}

async function callLlm(cfg: { key: string; url: string; model: string }, messages: unknown[], tools: unknown[]) {
  const r = await fetch(cfg.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.2,
      tools,
      tool_choice: "auto",
      messages,
    }),
  });
  if (!r.ok) {
    const err = new Error("llm_http_" + r.status);
    (err as Error & { status?: number }).status = r.status;
    throw err;
  }
  const out = await r.json();
  const msg = out?.choices?.[0]?.message || {};
  return { content: msg.content || "", tool_calls: msg.tool_calls || [] };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "POST only" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const device = String(body.device_id || "anon").slice(0, 80);
    const ip = clientIp(req);
    try {
      const deviceOk = await rateLimit("agent:" + device, MAX_HITS);
      const ipOk = ip ? await rateLimit("agentip:" + ip, MAX_IP_HITS) : true;
      if (!deviceOk || !ipOk) return json(req, { error: "rate limited", fallback: true }, 429);
    } catch (_) {
      // Table may not exist yet; still run.
    }

    const cfg = modelCfg();
    if (!cfg) return json(req, { fallback: true, reason: "no_llm_key" }, 503);

    const history = Array.isArray(body.history) ? body.history : [];
    if (!history.length && body.message) history.push({ role: "user", content: String(body.message) });
    if (!history.length) return json(req, { error: "history required" }, 400);

    const result = await runShopAgent({
      history,
      basket: Array.isArray(body.basket) ? body.basket : [],
      location: body.location || {},
      shop: body.shop || null,
      fulfilment: body.fulfilment || null,
    }, {
      llm: ({ messages, tools }: { messages: unknown[]; tools: unknown[] }) => callLlm(cfg, messages, tools),
      searchProducts,
      lookupListing,
    });

    return json(req, {
      reply: result.reply,
      actions: result.actions,
      cards: result.cards,
    });
  } catch (e) {
    return json(req, { fallback: true, reason: String((e as Error).message || e) }, 503);
  }
});
