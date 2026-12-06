/* Variety rules for the Today planner. Pure date and list helpers; the same module runs in the browser
   and in Node tests. The planner gives it what was cooked, eaten or planned around a day and gets back
   which dishes are too recent to suggest again, and which fixed weekly dishes ("every Sunday lunch:
   biryani") belong to a day. */
(function (root) {
  'use strict';
  const YMD = /^\d{4}-\d{2}-\d{2}$/;
  const dayNum = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5);
  const fromNum = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const addDays = (s, n) => fromNum(dayNum(s) + n);
  const between = (a, b) => dayNum(b) - dayNum(a);
  /* Monday = 0 … Sunday = 6, the order of the weekly menu. */
  const dow = s => (new Date(dayNum(s) * 864e5).getUTCDay() + 6) % 7;
  const GAPS = [0, 2, 3, 4, 5, 7];
  const REAL = ['cooked', 'ate'];
  const DEFAULT_GAP = 4;
  const gapOf = v => (GAPS.includes(v) ? v : DEFAULT_GAP);

  /* entries: [{id, date, src}] → {id: {date, days, src}} for the closest entry on another day that is
     fewer than `gap` days away. days is negative for the past, positive for planned days ahead.
     A gap below 2 switches the rule off. */
  function nearby(ds, gap, entries) {
    const out = {};
    if (!(gap >= 2) || !YMD.test(ds)) return out;
    for (const e of entries || []) {
      if (!e || !e.id || !YMD.test(e.date || '')) continue;
      const days = between(ds, e.date);
      if (days === 0 || Math.abs(days) >= gap) continue;
      const cur = out[e.id];
      // closest wins; on a tie, what really happened (cooked, eaten) beats what was only planned
      if (!cur || Math.abs(days) < Math.abs(cur.days) || (Math.abs(days) === Math.abs(cur.days) && REAL.includes(e.src) && !REAL.includes(cur.src)))
        out[e.id] = { date: e.date, days, src: e.src || 'plan' };
    }
    return out;
  }

  /* A fixed dish: {dow: 0–6, sl: 'b'|'l'|'d', id, how: 'replace'|'add'}. Unknown dishes and bad
     fields are dropped; one rule per day, meal and dish. */
  function cleanRules(list, recipeIds) {
    const seen = new Set(), ok = [];
    for (const x of Array.isArray(list) ? list : []) {
      if (!x || !Number.isInteger(x.dow) || x.dow < 0 || x.dow > 6 || !['b', 'l', 'd'].includes(x.sl)) continue;
      if (typeof x.id !== 'string' || (recipeIds && !recipeIds.includes(x.id))) continue;
      const key = x.dow + '|' + x.sl + '|' + x.id;
      if (seen.has(key)) continue;
      seen.add(key);
      ok.push({ dow: x.dow, sl: x.sl, id: x.id, how: x.how === 'add' ? 'add' : 'replace' });
    }
    return ok.slice(0, 40);
  }
  const rulesOn = (ds, rules) => (rules || []).filter(x => x.dow === dow(ds));

  /* The cooked log: {date: [ids]}. Adding is idempotent; old days are pruned. */
  function logAdd(log, date, id, today, keep = 30) {
    const out = {};
    const floor = addDays(today || date, -keep);
    Object.keys(log || {}).forEach(d => { if (YMD.test(d) && d >= floor && Array.isArray(log[d])) out[d] = log[d].slice(); });
    if (YMD.test(date) && date >= floor) { const l = out[date] || (out[date] = []); if (!l.includes(id)) l.push(id); }
    return out;
  }
  function logRemove(log, date, id) {
    const out = JSON.parse(JSON.stringify(log || {}));
    if (out[date]) { out[date] = out[date].filter(x => x !== id); if (!out[date].length) delete out[date]; }
    return out;
  }
  const logEntries = log => Object.entries(log || {}).flatMap(([date, ids]) => (Array.isArray(ids) ? ids : []).map(id => ({ id, date, src: 'cooked' })));
  const lastCooked = (log, id) => Object.keys(log || {}).filter(d => (log[d] || []).includes(id)).sort().pop() || null;
  function validLog(log, recipeIds) {
    if (!log || typeof log !== 'object' || Array.isArray(log)) return false;
    return Object.entries(log).every(([d, ids]) => YMD.test(d) && Array.isArray(ids) && ids.length <= 30 && ids.every(id => typeof id === 'string' && (!recipeIds || recipeIds.includes(id))));
  }

  /* The 3-day rule as a check: days = {date: [ids]} → [{id, dates: [earlier, later]}] for every dish that is on
     two different days fewer than `span` days apart, so no `span` days in a row share a dish. Same-day repeats
     (lunch cooked once and eaten again at dinner) are one cooking and don't count. ids in `ignore` are skipped. */
  function windowRepeats(days, span = 3, ignore) {
    const skip = new Set(ignore || []), last = {}, out = [];
    Object.keys(days || {}).filter(d => YMD.test(d)).sort().forEach(d => {
      new Set(days[d] || []).forEach(id => {
        if (!id || skip.has(id)) return;
        if (last[id] && between(last[id], d) < span) out.push({ id, dates: [last[id], d] });
        last[id] = d;
      });
    });
    return out;
  }

  const api = { windowRepeats, dayNum, addDays, between, dow, GAPS, DEFAULT_GAP, gapOf, nearby, cleanRules, rulesOn, logAdd, logRemove, logEntries, lastCooked, validLog };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KitchenVariety = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
