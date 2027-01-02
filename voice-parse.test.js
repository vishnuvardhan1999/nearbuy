const assert = require('assert');
const V = require('./voice-parse.js');

function items(t) { return V.parse(t).items.map((i) => [i.name, i.quantity, i.unit]); }

const a = V.parse('I need 2 kg basmati rice, a loaf of bread and milk, cheapest near me, delivered tonight');
assert.strictEqual(a.intent, 'shop');
assert.strictEqual(a.preferences.sort, 'cheapest');
assert.strictEqual(a.preferences.fulfilment, 'delivery');
assert.strictEqual(a.preferences.when, 'tonight');
assert.deepStrictEqual(items('I need 2 kg basmati rice, a loaf of bread and milk, cheapest near me, delivered tonight'), [
  ['basmati rice', 2, 'kg'],
  ['bread', 1, 'loaf'],
  ['milk', 1, null]
]);

const b = V.parse('two pints of milk and a dozen eggs from Suman Bros');
assert.ok(b.preferences.shop && /suman/.test(b.preferences.shop));
assert.strictEqual(b.items[0].name, 'milk');
assert.strictEqual(b.items[0].quantity, 2);
assert.strictEqual(b.items[0].unit, 'pint');
assert.strictEqual(b.items[1].quantity, 12);

assert.strictEqual(V.parse('cheapest milk near me').preferences.sort, 'cheapest');
assert.strictEqual(V.parse('click and collect envelopes').preferences.fulfilment, 'collect');
assert.strictEqual(V.detectIntent('yes').intent, 'confirm');
assert.strictEqual(V.detectIntent('can you add to basket').intent, 'confirm');
assert.strictEqual(V.detectIntent('add it').intent, 'confirm');
assert.strictEqual(V.detectIntent('ok').intent, 'confirm');
assert.strictEqual(V.detectIntent('do it').intent, 'confirm');
assert.strictEqual(V.parse('can you add to basket').intent, 'confirm');
assert.strictEqual(V.parse('can you add to basket').items.length, 0);
assert.strictEqual(V.detectIntent('add 2 more').intent, 'more');
assert.strictEqual(V.detectIntent('add 2 more').quantity, 2);
assert.strictEqual(V.detectIntent('make it 3').intent, 'setqty');
assert.strictEqual(V.detectIntent('make it 3').quantity, 3);
assert.strictEqual(V.detectIntent('four to basket').intent, 'setqty');
assert.strictEqual(V.detectIntent('four to basket').quantity, 4);
assert.strictEqual(V.detectIntent('four to basket').add, true);
assert.strictEqual(V.detectIntent('add 4 to basket').intent, 'setqty');
assert.strictEqual(V.detectIntent('add 4 to basket').quantity, 4);
assert.strictEqual(V.parse('add 4 to basket').intent, 'setqty');
assert.strictEqual(V.parse('four to basket').items.length, 0);
assert.strictEqual(V.detectIntent('make it 4').add, true);
assert.strictEqual(V.detectIntent('remove envelopes').intent, 'remove');
assert.strictEqual(V.detectIntent('cheaper').intent, 'cheaper');
assert.strictEqual(V.detectIntent('different shop').intent, 'othershop');
assert.strictEqual(V.parse('cheapest milk near me').intent, 'shop');
assert.ok(V.parse('add c4 envelopes').items.some((i) => /c4|envelope/.test(i.name)));
assert.strictEqual(V.detectIntent('checkout').intent, 'checkout');
assert.strictEqual(V.parse('how does delivery work').intent, 'help');
assert.strictEqual(V.parse('track my order').topic, 'track');

assert.ok(V.scoreName('milk', 'Semi-skimmed milk 2 litres', 'Dairy') >= 3);
assert.ok(V.scoreName('envelopes', 'Envelopes - Board Back, 229 x 324mm, C4 Size', 'Envelopes') >= 3);
const speech = V.parse('World Bank Seaford envelopes and add two items to cut');
assert.strictEqual(speech.action, 'add');
assert.strictEqual(speech.items.length, 1);
assert.strictEqual(speech.items[0].quantity, 2);
assert.ok(/envelope/.test(speech.items[0].name));
assert.ok(!speech.items.some((i) => /cut|items|cart/.test(i.name)));
assert.ok(V.scoreName(speech.items[0].name, 'Envelopes - Board Back, 229 x 324mm, C4 Size', 'Envelopes') >= 3);
assert.ok(V.scoreName('world bank', 'Board Back', '') >= 3);
const spoken = V.parse('search for board back envelopes and add two items to cart');
assert.strictEqual(spoken.action, 'add');
assert.strictEqual(spoken.items[0].quantity, 2);
assert.ok(V.scoreName('basmati rice', 'Tilda Basmati Rice 2kg', 'Rice') >= 3);
assert.strictEqual(V.qtyFor({ quantity: 2, unit: 'kg' }, 'Tilda Basmati Rice 2kg'), 1);
assert.strictEqual(V.qtyFor({ quantity: 2, unit: 'kg' }, 'Tilda Basmati Rice 1kg'), 2);

console.log('voice-parse tests passed');
