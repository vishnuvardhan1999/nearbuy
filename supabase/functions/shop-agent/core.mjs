/* ShopNip shop-agent core. LLM tool loop used by the Edge Function and the mocked tests. */

export const MAX_STEPS = 5;
export const HISTORY_LIMIT = 12;

export const SYSTEM = `You are ShopNip's friendly UK local-shopping assistant. Be concise.
You help shoppers find items in nearby independent shops, fill one basket, and go to checkout.
Resolve references such as "it", "that", "four", and "add 4" from the conversation, the last proposed items, and the current basket.
Tolerate speech-to-text mistakes. "World Bank" can mean "board back". cart/card/cut/cat/basket/bucket mean basket.
Never invent products, prices, shops, or stock. Only use search_products results and listing ids you have seen.
A basket holds one shop. Delivery is card only. Pay at the shop is only for click and collect.
Restaurants and takeaways have no stock counts; do not talk about how many are left.
Use tools instead of guessing. Search before you add. When the shopper asks to add, call add_to_basket with a real listing_id and quantity.
After a proposal, a bare number or "four to basket" / "add 4 to basket" / "make it 4" means set that quantity and add.
Reply in plain British English. Do not mention tools, listing ids, or internal rules.`;

export const TOOLS = [
  {
    type: "function",
    function: {
      name: "search_products",
      description: "Search live nearby listings. Returns public catalogue fields only.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
          shop_id: { type: "string" },
          max_price: { type: "number" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_to_basket",
      description: "Add a listing to the shopper's basket. The client applies this.",
      parameters: {
        type: "object",
        properties: {
          listing_id: { type: "string" },
          qty: { type: "number" },
        },
        required: ["listing_id", "qty"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "set_quantity",
      description: "Set the quantity of a listing already in the basket or just proposed.",
      parameters: {
        type: "object",
        properties: {
          listing_id: { type: "string" },
          qty: { type: "number" },
        },
        required: ["listing_id", "qty"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "remove_from_basket",
      description: "Remove a listing from the basket.",
      parameters: {
        type: "object",
        properties: { listing_id: { type: "string" } },
        required: ["listing_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "view_basket",
      description: "Read the current basket.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "go_to_checkout",
      description: "Send the shopper to checkout. Never place or pay the order.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "choose_fulfilment",
      description: "Choose delivery or click and collect.",
      parameters: {
        type: "object",
        properties: { fulfilment: { type: "string", enum: ["delivery", "collect"] } },
        required: ["fulfilment"],
      },
    },
  },
];

function clampQty(n) {
  const q = Math.round(Number(n) || 0);
  return Math.max(1, Math.min(99, q));
}

function cloneBasket(basket) {
  return (Array.isArray(basket) ? basket : []).map((row) => ({
    listing_id: String(row.listing_id || row.id || ""),
    name: String(row.name || ""),
    qty: Math.max(1, Number(row.qty) || 1),
    price: Number(row.price) || 0,
    shop_id: row.shop_id ? String(row.shop_id) : null,
    shop_name: row.shop_name || row.shop || null,
    image: row.image || null,
    sku: row.sku || null,
    stock: row.stock,
  })).filter((row) => row.listing_id);
}

function publicCard(row) {
  if (!row) return null;
  const food = isFood(row);
  return {
    listing_id: String(row.listing_id || row.id || ""),
    shop_id: row.shop_id ? String(row.shop_id) : null,
    sku: row.sku || null,
    name: String(row.name || ""),
    image: row.image || null,
    category: row.category || null,
    price: Number(row.price != null ? row.price : row.retail_price) || 0,
    stock: food ? null : (row.stock == null ? null : Number(row.stock)),
    shop_name: row.shop_name || null,
    food,
  };
}

function isFood(row) {
  const t = String(row.shop_type || "").toLowerCase();
  if (["rest", "take", "restaurant", "takeaway"].includes(t)) return true;
  return !!row.food;
}

function contextBlock(input) {
  const loc = input.location || {};
  const shop = input.shop || null;
  const basket = cloneBasket(input.basket);
  return [
    "Current basket: " + JSON.stringify(basket),
    "Postcode: " + (loc.postcode || "not set"),
    "Location: " + (loc.lat != null && loc.lng != null ? (loc.lat + "," + loc.lng) : "unknown"),
    "Search radius miles: " + (loc.radius || 5),
    "Current shop: " + (shop ? JSON.stringify({ id: shop.id, name: shop.name }) : "none"),
    "Fulfilment: " + (input.fulfilment || "unset"),
  ].join("\n");
}

function parseArgs(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  try { return JSON.parse(String(raw)); } catch { return {}; }
}

function remember(seen, row) {
  const card = publicCard(row);
  if (card && card.listing_id) seen.set(card.listing_id, card);
  return card;
}

export async function runShopAgent(input, deps) {
  const history = (Array.isArray(input.history) ? input.history : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && m.content)
    .slice(-HISTORY_LIMIT)
    .map((m) => ({ role: m.role, content: String(m.content).slice(0, 800) }));

  const messages = [
    { role: "system", content: SYSTEM + "\n\n" + contextBlock(input) },
    ...history,
  ];

  const actions = [];
  const cards = [];
  const seen = new Map();
  let basket = cloneBasket(input.basket);
  let fulfilment = input.fulfilment || null;
  let reply = "";
  const toolLog = [];

  const pushCard = (row) => {
    const card = remember(seen, row);
    if (card && !cards.some((c) => c.listing_id === card.listing_id)) cards.push(card);
    return card;
  };

  async function listingOf(id) {
    const key = String(id || "");
    if (seen.has(key)) return seen.get(key);
    if (typeof deps.lookupListing === "function") {
      const row = await deps.lookupListing(key);
      return pushCard(row);
    }
    return null;
  }

  async function exec(name, args) {
    if (name === "search_products") {
      const query = String(args.query || "").trim().slice(0, 80);
      if (!query) return { ok: false, error: "query required", results: [] };
      const rows = await deps.searchProducts({
        query,
        shop_id: args.shop_id || (input.shop && input.shop.id) || null,
        max_price: args.max_price != null ? Number(args.max_price) : null,
        location: input.location || {},
      });
      const results = (rows || []).slice(0, 12).map((row) => pushCard(row)).filter(Boolean);
      return { ok: true, results };
    }

    if (name === "add_to_basket") {
      const listing = await listingOf(args.listing_id);
      if (!listing) return { ok: false, error: "unknown listing" };
      const qty = clampQty(args.qty);
      actions.push({ type: "add", listing_id: listing.listing_id, qty, listing });
      const existing = basket.find((b) => b.listing_id === listing.listing_id);
      if (existing) existing.qty += qty;
      else basket.push({ ...listing, qty, price: listing.price });
      return { ok: true, listing, qty, basket };
    }

    if (name === "set_quantity") {
      const listing = await listingOf(args.listing_id);
      const id = String(args.listing_id || "");
      if (!listing && !basket.some((b) => b.listing_id === id)) return { ok: false, error: "unknown listing" };
      const qty = clampQty(args.qty);
      actions.push({ type: "set", listing_id: id, qty, listing: listing || null });
      const existing = basket.find((b) => b.listing_id === id);
      if (existing) existing.qty = qty;
      else if (listing) basket.push({ ...listing, qty, price: listing.price });
      return { ok: true, listing_id: id, qty, basket };
    }

    if (name === "remove_from_basket") {
      const id = String(args.listing_id || "");
      actions.push({ type: "remove", listing_id: id });
      basket = basket.filter((b) => b.listing_id !== id);
      return { ok: true, listing_id: id, basket };
    }

    if (name === "view_basket") return { ok: true, basket, fulfilment };

    if (name === "go_to_checkout") {
      actions.push({ type: "checkout" });
      return { ok: true, basket };
    }

    if (name === "choose_fulfilment") {
      const value = args.fulfilment === "delivery" ? "delivery" : args.fulfilment === "collect" ? "collect" : null;
      if (!value) return { ok: false, error: "fulfilment must be delivery or collect" };
      fulfilment = value;
      actions.push({ type: "fulfilment", fulfilment: value });
      return {
        ok: true,
        fulfilment: value,
        note: value === "delivery"
          ? "Local delivery is paid by card only."
          : "Click and collect can be paid at the shop.",
      };
    }

    return { ok: false, error: "unknown tool" };
  }

  for (let step = 0; step < MAX_STEPS; step++) {
    const out = await deps.llm({ messages, tools: TOOLS });
    const calls = Array.isArray(out && out.tool_calls) ? out.tool_calls : [];
    if (calls.length) {
      messages.push({
        role: "assistant",
        content: out.content || null,
        tool_calls: calls,
      });
      for (const call of calls) {
        const name = call.function && call.function.name || call.name;
        const args = parseArgs(call.function && call.function.arguments || call.arguments);
        const result = await exec(name, args);
        toolLog.push({ name, args, result });
        messages.push({
          role: "tool",
          tool_call_id: call.id || ("call_" + step + "_" + toolLog.length),
          content: JSON.stringify(result),
        });
      }
      continue;
    }
    reply = String(out && out.content || "").trim();
    break;
  }

  if (!reply) reply = cards.length ? "Here is what I found nearby." : "Tell me what you need and I will look in nearby shops.";
  return { reply, actions, cards, basket, fulfilment, toolLog };
}
