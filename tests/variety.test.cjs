const test = require('node:test'), assert = require('node:assert/strict');
const V = require('../src/variety.js');

test('date helpers count days and weekdays (Monday = 0)', () => {
  assert.equal(V.addDays('2026-11-28', 2), '2026-11-30');
  assert.equal(V.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(V.between('2026-11-28', '2026-11-30'), 2);
  assert.equal(V.dow('2026-11-30'), 0);
  assert.equal(V.dow('2026-11-29'), 6);
});

test('a dish cooked two days ago is a repeat for a 4-day gap but not for a 2-day gap', () => {
  const log = V.logAdd({}, '2026-11-28', 'moong-dal-chilla', '2026-11-29');
  const near = V.nearby('2026-11-30', 4, V.logEntries(log));
  assert.deepEqual(near['moong-dal-chilla'], { date: '2026-11-28', days: -2, src: 'cooked' });
  assert.deepEqual(V.nearby('2026-11-30', 2, V.logEntries(log)), {});
  assert.deepEqual(V.nearby('2026-11-30', 0, V.logEntries(log)), {}, 'gap 0 switches the rule off');
});

test('the same day never counts, planned days ahead count, the closest entry wins', () => {
  const near = V.nearby('2026-11-30', 4, [
    { id: 'a', date: '2026-11-30', src: 'plan' },
    { id: 'b', date: '2026-12-02', src: 'plan' },
    { id: 'b', date: '2026-11-29', src: 'menu' },
    { id: 'c', date: '2026-12-04', src: 'plan' },
    { id: 'd', date: '2026-11-29', src: 'menu' }, { id: 'd', date: '2026-12-01', src: 'ate' }
  ]);
  assert.equal(near.a, undefined);
  assert.equal(near.b.days, -1);
  assert.equal(near.c, undefined, '4 days away is outside a 4-day gap');
  assert.equal(near.d.src, 'ate', 'on a tie what really happened wins');
});

test('fixed dishes are cleaned, de-duplicated and matched by weekday', () => {
  const rules = V.cleanRules([
    { dow: 6, sl: 'l', id: 'andhra-chicken-biryani', how: 'replace' },
    { dow: 6, sl: 'l', id: 'andhra-chicken-biryani', how: 'add' },
    { dow: 7, sl: 'l', id: 'x' }, { dow: 1, sl: 'z', id: 'x' }, { dow: 2, sl: 'b', id: 'unknown' }, null
  ], ['andhra-chicken-biryani', 'x']);
  assert.deepEqual(rules, [{ dow: 6, sl: 'l', id: 'andhra-chicken-biryani', how: 'replace' }]);
  assert.equal(V.rulesOn('2026-11-29', rules).length, 1);
  assert.equal(V.rulesOn('2026-11-30', rules).length, 0);
});

test('the cooked log is idempotent, prunes old days and finds the last date', () => {
  let log = V.logAdd({ '2026-09-01': ['old'] }, '2026-11-28', 'moong-dal-chilla', '2026-11-29');
  log = V.logAdd(log, '2026-11-28', 'moong-dal-chilla', '2026-11-29');
  log = V.logAdd(log, '2026-11-29', 'poha', '2026-11-29');
  assert.deepEqual(log, { '2026-11-28': ['moong-dal-chilla'], '2026-11-29': ['poha'] });
  assert.equal(V.lastCooked(log, 'moong-dal-chilla'), '2026-11-28');
  assert.deepEqual(V.logRemove(log, '2026-11-29', 'poha'), { '2026-11-28': ['moong-dal-chilla'] });
  assert.ok(V.validLog(log, ['moong-dal-chilla', 'poha']));
  assert.ok(!V.validLog({ '28-11-2026': ['poha'] }));
});

test('unknown gap values fall back to the default', () => {
  assert.equal(V.gapOf(undefined), V.DEFAULT_GAP);
  assert.equal(V.gapOf(3), 3);
  assert.equal(V.gapOf(99), V.DEFAULT_GAP);
});

test('the 3-day rule: no dish on two days fewer than 3 days apart, staples and same-day repeats allowed', () => {
  const days = {
    '2026-12-07': ['overnight-oats', 'dal', 'rice-cooked-right', 'dal'],
    '2026-12-08': ['poha', 'rice-cooked-right'],
    '2026-12-09': ['overnight-oats', 'chole'],
    '2026-12-10': ['dal'],
    '2026-12-12': ['overnight-oats']
  };
  const bad = V.windowRepeats(days, 3, ['rice-cooked-right']);
  assert.deepEqual(bad, [{ id: 'overnight-oats', dates: ['2026-12-07', '2026-12-09'] }], 'dal 3 days later and oats 3 days later are fine');
  assert.deepEqual(V.windowRepeats(days, 3), [{ id: 'rice-cooked-right', dates: ['2026-12-07', '2026-12-08'] }, { id: 'overnight-oats', dates: ['2026-12-07', '2026-12-09'] }]);
  assert.deepEqual(V.windowRepeats({ '2026-12-07': ['a', 'a'] }, 3), [], 'same day is one cooking');
});
