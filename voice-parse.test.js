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
assert.strictEqual(V.detectIntent('checkout').intent, 'checkout');
assert.strictEqual(V.parse('how does delivery work').intent, 'help');
assert.strictEqual(V.parse('track my order').topic, 'track');

assert.ok(V.scoreName('milk', 'Semi-skimmed milk 2 litres', 'Dairy') >= 3);
assert.ok(V.scoreName('envelopes', 'Envelopes - Board Back, 229 x 324mm, C4 Size', 'Envelopes') >= 3);
assert.ok(V.scoreName('basmati rice', 'Tilda Basmati Rice 2kg', 'Rice') >= 3);
assert.strictEqual(V.qtyFor({ quantity: 2, unit: 'kg' }, 'Tilda Basmati Rice 2kg'), 1);
assert.strictEqual(V.qtyFor({ quantity: 2, unit: 'kg' }, 'Tilda Basmati Rice 1kg'), 2);

console.log('voice-parse tests passed');
