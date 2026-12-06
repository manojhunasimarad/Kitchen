const test = require('node:test'), assert = require('node:assert/strict');
const B = require('../src/bills.js');
const known = ['atta', 'oil', 'milk', 'sponge', 'onion'];

test('a read bill is cleaned: unknown keys dropped, duplicates merged, prices parsed, future dates refused', () => {
  const b = B.clean({ store: 'DMart', channel: 'store', date: '2026-12-30', total: '₹1,240.50', items: [
    { name: 'Aashirvaad Atta 5kg', key: 'atta', qty: '5 kg', price: 285 },
    { name: 'Sunflower oil', key: 'oil', price: '₹160' },
    { name: 'Fortune oil', key: 'oil', price: 150 },
    { name: 'Lays', key: 'chips', price: 20 },
    { name: 'Scotch-Brite sponge', key: 'sponge', price: 45, sure: false },
    { name: '' }] }, known, '2026-12-06');
  assert.equal(b.date, '2026-12-06');
  assert.equal(b.total, 1240.5);
  assert.equal(b.via, 'store');
  assert.deepEqual(b.items.map(i => [i.key, i.price]), [['atta', 285], ['oil', 310], ['', 20], ['sponge', 45]]);
  assert.equal(b.items[1].name, 'Sunflower oil + Fortune oil');
  assert.equal(b.items[3].sure, false);
});

test('saving keeps only ticked rows; last bought and monthly spend', () => {
  const b = B.clean({ store: 'Blinkit', channel: 'online', date: '2026-12-05', total: 300, items: [{ name: 'Milk', key: 'milk', price: 60 }, { name: 'Onion 1 kg', key: 'onion', price: 40 }] }, known, '2026-12-06');
  const r = B.record(b, [0]);
  assert.deepEqual(r.items.map(i => i.key), ['milk']);
  const buys = [r, { d: '2026-11-20', store: 'DMart', total: 1000, items: [{ name: 'Milk', key: 'milk', price: 56 }] }];
  assert.deepEqual(B.lastBought(buys).milk, { d: '2026-12-05', store: 'Blinkit', price: 60 });
  assert.deepEqual(B.monthly(buys), [{ m: '2026-12', total: 300, n: 1 }, { m: '2026-11', total: 1000, n: 1 }]);
  assert.ok(B.valid(buys));
  assert.ok(!B.valid([{ d: 'today', store: 'x', items: [] }]));
});
