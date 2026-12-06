/* Batch-prep week: the pure parts (how long a dish keeps, and the session timetable), shared with Node tests.
   A session is scheduled for one cook with the household's equipment:
   1. pressure-cooker dishes go on first (they run on their own),
   2. chopping and pastes happen while the cookers whistle (the pull chopper does onions and tomatoes),
   3. stove, air-fryer and sandwich-maker dishes follow, as burners and machines free up,
   4. everything cools (lids off, at most 2 hours) and is packed into labelled boxes for the fridge.
   Starting a pot takes the cook about 5 minutes; after that it cooks on its own. Times are estimates. */
(function (root) {
  'use strict';
  const START_EFFORT = 5;
  /* Days a cooked dish keeps in the fridge, from its "keeps" note. 0 = eat the day it's cooked. */
  function keepDays(keeps) {
    const k = String(keeps || '').toLowerCase();
    if (!k || /eat hot|eat fresh|best hot|best fresh|eat within \d+ hours?(?!.*fridge|.*refrigerat)|cook (?:dosas )?fresh|make fresh|drink/.test(k) && !/fridge|refrigerat/.test(k)) return 0;
    const m = k.match(/(?:fridge|refrigerat\w*)[^.;]*?(?:up to\s*)?(\d+)(?:\s*[–-]\s*\d+)?\s*days?/) || k.match(/(\d+)(?:\s*[–-]\s*\d+)?\s*days?[^.;]*(?:fridge|refrigerat)/);
    if (m) return Math.min(4, +m[1]);  // food-safety cap: cooked dishes 3–4 days at 4 °C
    if (/fridge|refrigerat/.test(k) && /1 day|a day|next day/.test(k)) return 1;
    return 0;
  }
  /* tasks: [{id, label, minutes, needs: ['burner','cooker',...], big, kind: 'cooker'|'stove'|'machine'}]
       'cooker' means whichever pressure cooker frees first (only the 5 L when big: more than 6 servings).
     prep:  [{label, minutes, tool}]  — hands-on work, one job per cook at a time
     res:   {burner: 4, cooker3: 1, cooker5: 1, airfryer: 1, sandwich: 1}, cooks: people cooking */
  function schedule(tasks, prep, res, cooks) {
    const free = {}; Object.entries(res).forEach(([k, n]) => { free[k] = Array(Math.max(0, n)).fill(0); });
    const cook = Array(Math.max(1, cooks || 1)).fill(0), attention = cook.map(() => []);
    const rows = [], missing = [];
    const slotOf = k => { const l = free[k] || []; return l.length ? l.indexOf(Math.min(...l)) : -1; };
    const pick = (need, big) => {
      if (need !== 'cooker') return need;
      const c = (big ? ['cooker5'] : ['cooker3', 'cooker5']).filter(k => (free[k] || []).length);
      if (!c.length) return big && (free.cooker3 || []).length ? 'cooker3' : null;
      return c.sort((a, b) => Math.min(...free[a]) - Math.min(...free[b]))[0];
    };
    const place = (t, notBefore) => {
      const needs = t.needs.map(n => pick(n, t.big));
      if (needs.some(k => !k || slotOf(k) < 0)) { missing.push(t); return; }
      const ci = cook.indexOf(Math.min(...cook)), idx = needs.map(slotOf);
      const ready = Math.max(notBefore || 0, ...needs.map((k, i) => free[k][idx[i]]));
      const start = ready;  // a pot never waits for the cook: starting it interrupts prep for a few minutes
      const end = start + t.minutes;
      needs.forEach((k, i) => { free[k][idx[i]] = end; });
      // putting a pot on takes a few minutes of the cook's time; if the cook is free then, the cursor moves on
      if (start <= cook[ci]) cook[ci] = Math.max(cook[ci], start) + Math.min(START_EFFORT, t.minutes); else attention[ci].push(start);
      rows.push({ start, end, label: t.label, id: t.id, needs, kind: t.kind });
    };
    const byLength = (a, b) => b.minutes - a.minutes;
    // 1. pressure-cooker dishes first: they run on their own while the cook preps
    tasks.filter(t => t.kind === 'cooker').sort((a, b) => (b.big ? 1 : 0) - (a.big ? 1 : 0) || byLength(a, b)).forEach(t => place(t, 0));  // big pots claim the 5 L first
    // 2. prep, on whichever cook is free first; a pot that needs starting meanwhile adds its minutes
    prep.forEach(p => {
      const ci = cook.indexOf(Math.min(...cook)), start = cook[ci];
      let end = start + p.minutes;
      const hits = attention[ci].filter(a => a >= start && a < end).length; end += hits * START_EFFORT;
      attention[ci] = attention[ci].filter(a => a >= end);
      rows.push({ start, end, label: p.label, needs: [p.tool || 'hands'], kind: 'prep' });
      cook[ci] = end;
    });
    const prepDone = Math.max(0, ...rows.filter(r => r.kind === 'prep').map(r => r.end));
    // 3. stove and machine dishes, once the onions and pastes are ready (dishes with no chopping can go earlier)
    tasks.filter(t => t.kind !== 'cooker').sort(byLength).forEach(t => place(t, t.noPrep ? 0 : prepDone));
    attention.forEach((a, ci) => { cook[ci] = Math.max(cook[ci], ...a.map(x => x + START_EFFORT)); });
    const last = rows.reduce((a, r) => Math.max(a, r.end), 0);
    if (rows.length) rows.push({ start: last, end: last + 20, label: 'Cool with lids off (no more than 2 hours out), then portion into boxes labelled with the day and meal, and refrigerate', needs: ['hands'], kind: 'pack' });
    rows.sort((a, b) => a.start - b.start || a.end - b.end);
    return { rows, minutes: rows.length ? last + 20 : 0, missing };
  }
  /* rough minutes to prepare a component by hand: the pull chopper makes onions and tomatoes quick */
  function prepMinutes(id, grams) {
    const per100 = { onion: 1.5, tomato: 1.5, gg: 4, garlic: 6, coconut: 3, dough: 3, tamarind: 2, beans: 1, rava: 1, peanuts: 1 }[id] || 2;
    return Math.max(5, Math.min(40, Math.round(4 + per100 * (grams || 0) / 100)));
  }
  const api = { keepDays, schedule, prepMinutes, START_EFFORT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KitchenBatch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
