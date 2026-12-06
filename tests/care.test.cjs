const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../src/care.js');

test('every job has a known source, a positive interval and a unique id', () => {
  const ids = new Set();
  C.TASKS.forEach(t => {
    assert.ok(!ids.has(t.id), t.id); ids.add(t.id);
    assert.ok(t.every >= 1 && Number.isInteger(t.every), t.id);
    assert.ok(C.SOURCES[t.src], t.id + ' source');
    assert.ok(t.how.length > 20, t.id + ' how');
  });
});

test('never-ticked jobs: daily due now, weekly spread over the first week, long ones asked; ticking moves them', () => {
  const today = '2026-12-06';
  const all = C.schedule({ since: today }, today);
  assert.ok(all.filter(x => x.task.every === 1).every(x => x.due === today));
  assert.ok(all.filter(x => x.task.every >= 30).every(x => x.unknown && x.due === null));
  const wk = all.filter(x => x.task.every === 7 || x.task.every === 14);
  assert.ok(wk.every(x => x.due >= today && x.due <= '2026-12-12'));
  assert.ok(C.dueOn({ since: today }, today).length <= 12, 'day one is manageable');
  const care = { done: { bottle: '2026-12-06', 'sponge-new': '2026-11-20', 'gasket-new': '2026-12-01' } };
  const s = Object.fromEntries(C.schedule(care, today).map(x => [x.task.id, x]));
  assert.equal(s.bottle.due, '2026-12-07');
  assert.equal(s['sponge-new'].due, '2026-12-04');
  assert.equal(s['sponge-new'].late, 2);
  assert.equal(s['gasket-new'].due, '2027-12-01');
});

test('switched-off jobs and missing equipment drop out', () => {
  const s = C.schedule({ off: { tawa: true } }, '2026-12-06', { cooker: false, fridge: true, airfryer: true, sandwich: true, purifier: false });
  const ids = s.map(x => x.task.id);
  ['tawa', 'gasket', 'vent', 'gasket-new', 'ro-pre', 'ro-membrane'].forEach(id => assert.ok(!ids.includes(id), id));
  assert.ok(ids.includes('fridge') && ids.includes('tank'));
});

test('the phone plan names the bigger jobs, not the daily wipe', () => {
  const done = {}; C.TASKS.forEach(t => { done[t.id] = '2026-12-05'; });
  const p = C.plan({ done, since: '2026-12-05' }, '2026-12-06', null, 10);
  assert.match(p['2026-12-06'], /^Water bottles|Sponge|Lunch boxes/);   // only daily jobs due: they're listed
  assert.match(p['2026-12-07'], /job/);                                 // cloths (every 2 days) due: named
  assert.ok(!/Water bottles/.test(p['2026-12-07']));
});

test('water readings against IS 10500', () => {
  const s = r => C.water(r).map(x => x.k + ':' + x.s).join(' ');
  assert.equal(s({ tds: 120, ph: 7.2 }), 'tds:ok ph:ok');
  assert.equal(s({ tds: 800 }), 'tds:warn');
  assert.equal(s({ tds: 2500, ph: 9 }), 'tds:bad ph:bad');
  assert.match(C.water({ tds: 30 })[0].t, /no minimum/);
  assert.deepEqual(C.water({ tds: null, ph: null }), []);
});

test('saved data is validated', () => {
  assert.ok(C.validCare(undefined));
  assert.ok(C.validCare({ done: { bottle: '2026-12-06' }, off: { tawa: true }, water: [{ d: '2026-12-06', tds: 90, ph: 7 }], remind: { on: true, at: '21:30' } }));
  assert.ok(!C.validCare({ done: { nope: '2026-12-06' } }));
  assert.ok(!C.validCare({ water: [{ d: 'yesterday', tds: 90 }] }));
  assert.ok(!C.validCare({ water: [{ d: '2026-12-06', ph: 20 }] }));
});
