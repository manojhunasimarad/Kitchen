const test = require('node:test'), assert = require('node:assert/strict');
const K = require('../src/reset.js'), C = require('../src/care.js');
const data = require('../data/data.json');

test('every item belongs to a group, pantry keys and care jobs exist', () => {
  const keys = new Set(data.pantry.map(p => p.key)), jobs = new Set(C.TASKS.map(t => t.id)), ids = new Set();
  K.ITEMS.forEach(it => {
    assert.ok(!ids.has(it.id), it.id); ids.add(it.id);
    assert.ok(K.GROUPS.some(g => g[0] === it.g), it.id);
    if (it.key) assert.ok(keys.has(it.key), it.id + ' key ' + it.key);
    if (it.care) assert.ok(jobs.has(it.care), it.id + ' care ' + it.care);
    assert.ok(['online', 'shop'].includes(it.via));
  });
  K.FRESH.forEach(f => { if (f.key) assert.ok(keys.has(f.key), f.id); });
});

test('the list: thrown and ran-out things to buy, split online and in person, plus fresh food', () => {
  const L = K.list({ st: { sponge: 1, oil: 2, atta: 0, gasket: 1, left: 1, tea: 3 }, days: 3, people: 1, skip: { paneer: true } });
  assert.deepEqual(L.online.map(x => x.id), ['i-sponge', 'i-oil']);
  assert.equal(L.shop[0].id, 'i-gasket');
  assert.ok(!L.shop.some(x => x.id === 'f-paneer'));
  assert.deepEqual(L.toss, ['Sponge / scrub pad', 'Cooker gaskets (3 L and 5 L)', 'Cooked leftovers']);
  assert.ok(L.shop.some(x => x.text === 'Eggs, 15'));
  assert.ok(L.shop.some(x => x.text === 'Onion, 1 kg'));
  assert.ok(L.shop.some(x => x.text === 'Chicken, 750 g'));
  assert.ok(L.shop.some(x => x.text === 'Milk, 1.5 L'));
});

test('amounts scale and round sensibly', () => {
  const f = id => K.FRESH.find(x => x.id === id);
  assert.equal(K.amount(f('herbs'), 3, 1), '1 bunch');
  assert.equal(K.amount(f('herbs'), 7, 1), '3 bunches');
  assert.equal(K.amount(f('onion'), 7, 5), '11.55 kg');
  assert.equal(K.amount(f('onion'), 30, 1), '9.9 kg');
  assert.equal(K.amount(f('cucumber'), 1, 1), '1');
});

test('saved reset data is validated', () => {
  assert.ok(K.valid(undefined));
  assert.ok(K.valid({ st: { sponge: 1 }, days: 3, people: 2, got: { 'i-sponge': true } }));
  assert.ok(!K.valid({ st: { nope: 1 } }));
  assert.ok(!K.valid({ st: { sponge: 9 } }));
  assert.ok(!K.valid({ days: 40 }));
});
