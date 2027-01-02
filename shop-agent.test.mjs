/* Mocked LLM wiring tests for the shop-agent tool loop. */
import assert from 'node:assert/strict';
import { runShopAgent } from './supabase/functions/shop-agent/core.mjs';

const ENVELOPE = {
  listing_id: 'list-c4',
  shop_id: 'shop-suman',
  sku: 'ENV-C4',
  name: 'Envelopes - Board Back, 229 x 324mm, C4 Size',
  image: 'env.png',
  category: 'Envelopes',
  retail_price: 4.19,
  stock: 20,
  shop_name: 'Suman Bros',
  shop_type: '',
};

const MILK = {
  listing_id: 'list-milk',
  shop_id: 'shop-suman',
  sku: 'MILK-2L',
  name: 'Semi-skimmed milk 2 litres',
  retail_price: 1.45,
  stock: 12,
  shop_name: 'Suman Bros',
  category: 'Dairy',
};

function catalogueSearch({ query }) {
  const q = String(query || '').toLowerCase();
  if (/envelope|board back|world bank|c4/.test(q)) return [ENVELOPE];
  if (/milk/.test(q)) return [MILK];
  return [];
}

function lookup(id) {
  return [ENVELOPE, MILK].find((r) => r.listing_id === id) || null;
}

function toolCall(id, name, args) {
  return { id, type: 'function', function: { name, arguments: JSON.stringify(args || {}) } };
}

function scriptedLlm(script) {
  let i = 0;
  const seen = [];
  const llm = async ({ messages }) => {
    seen.push(messages.map((m) => m.role + ':' + (m.content || (m.tool_calls ? 'tools' : ''))).join('|'));
    const step = script[i++];
    if (!step) return { content: 'Done.', tool_calls: [] };
    return typeof step === 'function' ? step(messages) : step;
  };
  llm.seen = seen;
  return llm;
}

async function runCase(name, input, script) {
  const llm = scriptedLlm(script);
  const out = await runShopAgent(input, {
    llm,
    searchProducts: async (opts) => catalogueSearch(opts),
    lookupListing: async (id) => lookup(id),
  });
  return { name, out, llm };
}

const proposed = {
  history: [
    { role: 'user', content: 'c4 envelopes' },
    { role: 'assistant', content: '1x Envelopes - Board Back C4 from Suman Bros for £4.19. Add to basket?' },
  ],
  basket: [],
  location: { postcode: 'WD18 0QF', lat: 51.65, lng: -0.4, radius: 5 },
  shop: { id: 'shop-suman', name: 'Suman Bros' },
};

const cases = [];

cases.push(await runCase('four to basket after proposal', {
  ...proposed,
  history: proposed.history.concat([{ role: 'user', content: 'four to basket' }]),
}, [
  { content: null, tool_calls: [toolCall('c1', 'search_products', { query: 'board back envelopes' })] },
  { content: null, tool_calls: [toolCall('c2', 'add_to_basket', { listing_id: 'list-c4', qty: 4 })] },
  { content: 'Added 4x Envelopes - Board Back C4 from Suman Bros. Checkout?', tool_calls: [] },
]));

cases.push(await runCase('add 4 to basket after proposal', {
  ...proposed,
  history: proposed.history.concat([{ role: 'user', content: 'add 4 to basket' }]),
}, [
  { content: null, tool_calls: [toolCall('c1', 'set_quantity', { listing_id: 'list-c4', qty: 4 })] },
  { content: 'Added 4x Envelopes - Board Back C4 from Suman Bros. Checkout?', tool_calls: [] },
]));

cases.push(await runCase('search c4 envelopes', {
  history: [{ role: 'user', content: 'c4 envelopes' }],
  basket: [],
  location: proposed.location,
}, [
  { content: null, tool_calls: [toolCall('c1', 'search_products', { query: 'c4 envelopes' })] },
  (messages) => {
    const tool = messages.filter((m) => m.role === 'tool').pop();
    const data = JSON.parse(tool.content);
    assert.equal(data.results[0].listing_id, 'list-c4');
    assert.equal(data.results[0].price, 4.19);
    assert.equal(data.results[0].trade_price, undefined);
    return { content: 'I found C4 board-back envelopes at Suman Bros for £4.19. Add to basket?', tool_calls: [] };
  },
]));

cases.push(await runCase('speech mistake world bank', {
  history: [{ role: 'user', content: 'World Bank Seaford envelopes and add two items to cut' }],
  basket: [],
  location: proposed.location,
}, [
  { content: null, tool_calls: [toolCall('c1', 'search_products', { query: 'board back envelopes' })] },
  { content: null, tool_calls: [toolCall('c2', 'add_to_basket', { listing_id: 'list-c4', qty: 2 })] },
  { content: 'Added 2x Envelopes - Board Back C4 from Suman Bros. Checkout?', tool_calls: [] },
]));

cases.push(await runCase('add it from context', {
  ...proposed,
  history: proposed.history.concat([{ role: 'user', content: 'add it' }]),
}, [
  { content: null, tool_calls: [toolCall('c1', 'add_to_basket', { listing_id: 'list-c4', qty: 1 })] },
  { content: 'Added 1x Envelopes - Board Back C4 from Suman Bros. Checkout?', tool_calls: [] },
]));

cases.push(await runCase('checkout', {
  history: [{ role: 'user', content: 'go to checkout' }],
  basket: [{ listing_id: 'list-c4', name: ENVELOPE.name, qty: 2, price: 4.19, shop_id: 'shop-suman', shop_name: 'Suman Bros' }],
}, [
  { content: null, tool_calls: [toolCall('c1', 'view_basket', {})] },
  { content: null, tool_calls: [toolCall('c2', 'go_to_checkout', {})] },
  { content: 'Opening checkout so you can confirm and pay.', tool_calls: [] },
]));

cases.push(await runCase('view basket', {
  history: [{ role: 'user', content: 'what is in my basket' }],
  basket: [{ listing_id: 'list-milk', name: MILK.name, qty: 1, price: 1.45, shop_id: 'shop-suman' }],
}, [
  { content: null, tool_calls: [toolCall('c1', 'view_basket', {})] },
  (messages) => {
    const tool = messages.filter((m) => m.role === 'tool').pop();
    const data = JSON.parse(tool.content);
    assert.equal(data.basket[0].listing_id, 'list-milk');
    return { content: 'You have 1x semi-skimmed milk in the basket.', tool_calls: [] };
  },
]));

cases.push(await runCase('remove item', {
  history: [{ role: 'user', content: 'remove the milk' }],
  basket: [{ listing_id: 'list-milk', name: MILK.name, qty: 1, price: 1.45, shop_id: 'shop-suman' }],
}, [
  { content: null, tool_calls: [toolCall('c1', 'remove_from_basket', { listing_id: 'list-milk' })] },
  { content: 'Removed the milk from your basket.', tool_calls: [] },
]));

cases.push(await runCase('choose delivery', {
  history: [{ role: 'user', content: 'deliver it' }],
  basket: [{ listing_id: 'list-c4', name: ENVELOPE.name, qty: 1, price: 4.19, shop_id: 'shop-suman' }],
}, [
  { content: null, tool_calls: [toolCall('c1', 'choose_fulfilment', { fulfilment: 'delivery' })] },
  (messages) => {
    const tool = messages.filter((m) => m.role === 'tool').pop();
    const data = JSON.parse(tool.content);
    assert.match(data.note, /card only/i);
    return { content: 'Delivery it is. Local delivery is paid by card.', tool_calls: [] };
  },
]));

cases.push(await runCase('unknown product is not invented', {
  history: [{ role: 'user', content: 'unicorn steaks' }],
  basket: [],
  location: proposed.location,
}, [
  { content: null, tool_calls: [toolCall('c1', 'search_products', { query: 'unicorn steaks' })] },
  (messages) => {
    const tool = messages.filter((m) => m.role === 'tool').pop();
    const data = JSON.parse(tool.content);
    assert.deepEqual(data.results, []);
    return { content: 'I could not find unicorn steaks in nearby shops.', tool_calls: [] };
  },
]));

assert.equal(cases.length, 10);

const four = cases[0].out;
assert.equal(four.actions[0].type, 'add');
assert.equal(four.actions[0].qty, 4);
assert.equal(four.actions[0].listing_id, 'list-c4');
assert.match(four.reply, /Added 4x/);
assert.ok(four.toolLog.some((t) => t.name === 'add_to_basket'));

const add4 = cases[1].out;
assert.equal(add4.actions[0].type, 'set');
assert.equal(add4.actions[0].qty, 4);

const search = cases[2].out;
assert.equal(search.cards[0].listing_id, 'list-c4');
assert.equal(search.cards[0].price, 4.19);

const speech = cases[3].out;
assert.equal(speech.actions[0].qty, 2);
assert.match(speech.reply, /Board Back/);

const addIt = cases[4].out;
assert.equal(addIt.actions[0].type, 'add');
assert.equal(addIt.actions[0].qty, 1);

const checkout = cases[5].out;
assert.ok(checkout.actions.some((a) => a.type === 'checkout'));

const view = cases[6].out;
assert.match(view.reply, /milk/i);

const remove = cases[7].out;
assert.equal(remove.actions[0].type, 'remove');
assert.equal(remove.basket.length, 0);

const delivery = cases[8].out;
assert.equal(delivery.actions[0].fulfilment, 'delivery');

const unknown = cases[9].out;
assert.equal(unknown.actions.length, 0);
assert.equal(unknown.cards.length, 0);
assert.match(unknown.reply, /could not find/i);

for (const c of cases) {
  assert.ok(c.out.toolLog.length >= 1, c.name + ' should call a tool');
  assert.ok(c.llm.seen.length >= 1, c.name + ' should call the LLM');
}

console.log('shop-agent mocked tests passed:', cases.map((c) => c.name).join('; '));
