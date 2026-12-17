/* ---------- Batch-prep week (Today → top card) ----------
   A toggle to try meal prep: one main session (default Sunday 10:00) cooks everything for the meals up to the
   mid-week top-up (default Wednesday 19:00), which covers the rest of the week. Cooked dishes keep 2–4 days in
   the fridge, so a single Sunday cook can't safely cover seven days without a freezer.
   The card asks first (what you have, which dishes to drop), then gives the session timetable and, day by day,
   what to reheat or cook fresh and when to start. S.set.batch = {on, from, a: {dow, at}, b: {dow, at}, mid, verdict} */
const KB = KitchenBatch;
const batchCfg = () => {
  const b = (S.set.batch && typeof S.set.batch === 'object') ? S.set.batch : {};
  const slot = (x, dow, at) => ({ dow: Number.isInteger(x?.dow) ? x.dow : dow, at: /^\d\d:\d\d$/.test(x?.at || '') ? x.at : at });
  return { on: !!b.on, from: b.from || null, a: slot(b.a, 6, '10:00'), b: slot(b.b, 2, '19:00'), mid: b.mid !== false, verdict: b.verdict || null };
};
const RICEY = /rice|pulao|biryani|bath|khichdi|chitranna|pongal/i;
function keepFor(r) {
  const k = KB.keepDays(r.keeps);
  if (k || (r.keeps && String(r.keeps).trim())) return k;
  return r.holds ? (RICEY.test(r.title) ? 1 : 2) : 0;   // no note: curries and dals 2 days, rice 1
}
const FRESH_ALWAYS = /tawa|sandwich maker|griddle|dosa|phulka|roti|chapati|paratha|poori/i;
/* the sessions in force around a date: the last one on or before it, and the next one */
function sessionsAround(ds) {
  const c = batchCfg(), list = [];
  for (let i = -7; i <= 14; i++) {
    const d = V.addDays(ds, i), w = dayIdx(parseYmd(d));
    if (w === c.a.dow) list.push({ ds: d, at: toMin(c.a.at), main: true });
    if (c.mid && w === c.b.dow) list.push({ ds: d, at: toMin(c.b.at), main: false });
  }
  return list.sort((x, y) => (x.ds + x.at) < (y.ds + y.at) ? -1 : 1);
}
const absMin = (ds, m) => V.dayNum(ds) * 1440 + m;
/* which meals a session cooks for, and what's batched versus cooked on the day */
function sessionPlan(se, next) {
  const h = household(), batch = {}, fresh = [], meals = [];
  const startAbs = absMin(se.ds, se.at), endAbs = next ? absMin(next.ds, next.at) : startAbs + 3 * 1440;
  for (let i = 0; i <= 4; i++) {
    const ds = V.addDays(se.ds, i), p = planOf(ds);
    SLOTS.forEach(sl => {
      const t = absMin(ds, slotTime(p, sl)); if (t < startAbs + 60 || t >= endAbs + 60) return;
      const rows = (p.m[sl] || []).filter(([id, k]) => dish(id) && mealServings(p, sl, dish(id), k) > 0);
      if (!rows.length) return;
      const meal = { ds, sl, at: slotTime(p, sl), items: [] };
      rows.forEach(([id, k]) => {
        const r = dish(id), n = mealServings(p, sl, r, k), age = i;
        const fr = !R[id] || FRESH_ALWAYS.test((r.uses || '') + ' ' + r.title) || r.course === 'breakfast' && (r.minutes || 99) <= 20 || keepFor(r) < age || !fridgeOn(se.ds);
        if (fr) { meal.items.push({ id, n, fresh: true }); fresh.push({ id, ds, sl }); }
        else { (batch[id] ||= { n: 0, meals: [] }).n += n; batch[id].meals.push(ds + '|' + sl); meal.items.push({ id, n, fresh: false }); }
      });
      meals.push(meal);
    });
  }
  return { batch, fresh, meals, h, from: se.ds };
}
function sessionTasks(sp) {
  const h = sp.h, POT = { cooker3: 6, cooker5: 10, burner: 8 }, tasks = [];
  Object.entries(sp.batch).forEach(([id, b]) => {
    const r = R[id], uses = (r.uses || '').toLowerCase(), needs = [];
    let kind = 'stove';
    if (/air fryer/.test(uses) && !/optional| or /.test(uses)) { needs.push('airfryer'); kind = 'machine'; }
    else if (/sandwich maker/.test(uses) && !/optional| or /.test(uses)) { needs.push('sandwich'); kind = 'machine'; }
    else needs.push('burner');
    if (/cooker/.test(uses)) { needs.push('cooker'); kind = 'cooker'; }
    const pot = Math.min(...needs.map(k => POT[k] || Infinity)), per = Number.isFinite(pot) ? Math.max(r.yield || 1, pot) : (r.yield || 1);
    const batches = Math.max(1, Math.ceil(b.n / per)), t = r.timing?.cookMinutes?.[1] || r.minutes || 30;
    const noPrep = !(r.ingredients || []).flatMap(g => typeof g === 'string' ? [] : g.items).some(i => /onion|tomato|ginger|garlic/i.test(i.name));
    tasks.push({ id, noPrep, big: b.n > POT.cooker3, label: r.title + ' · ' + nice(b.n) + ' servings for ' + b.meals.length + ' meal' + (b.meals.length > 1 ? 's' : '') + (batches > 1 ? ' (' + batches + ' batches)' : ''), minutes: Math.min(150, t * batches), needs, kind });
  });
  // components shared by the dishes in this session (chopped onions, pastes, dough, cooked beans)
  const prep = [];
  BATCH.components.forEach(c => {
    const re = new RegExp(c.match, 'i'), skip = c.skip ? new RegExp(c.skip, 'i') : null; let g = 0, uses = 0;
    sp.meals.forEach(m => m.items.forEach(it => {
      const r = R[it.id]; if (!r || (c.recipes && !c.recipes.includes(it.id))) return;
      if (it.fresh && V.between(sp.from, m.ds) > c.fridgeDays) return;  // made later than the component keeps
      const items = (r.ingredients || []).flatMap(x => typeof x === 'string' ? [] : x.items).filter(x => re.test(x.name) && !(skip && skip.test(x.name)));
      if (!items.length) return; uses++; g += items.reduce((a, x) => a + (gramsOf(x, it.n / (r.yield || 1), c.unit) || 0), 0);
    }));
    if (!uses || !g) return;
    prep.push({ label: c.title + (g ? ' · about ' + (g >= 1000 ? (Math.round(g / 100) / 10) + ' kg' : Math.round(g / 5) * 5 + ' g') : '') + ' for ' + uses + ' dish' + (uses > 1 ? 'es' : '') + (c.fridgeDays < 4 ? ' (keeps ' + c.fridgeDays + ' days)' : ''),
      minutes: KB.prepMinutes(c.id, g), tool: /onion|tomato/.test(c.id) ? 'pull chopper' : c.id === 'gg' && h.mixer ? 'mixer' : 'hands' });
  });
  return { tasks, prep };
}
const RES_LABEL = { burner: 'burner', cooker3: '3 L cooker', cooker5: '5 L cooker', airfryer: 'air fryer', sandwich: 'sandwich maker', hands: 'by hand', 'pull chopper': 'pull chopper', mixer: 'mixer' };
function sessionHTML(se, next) {
  const sp = sessionPlan(se, next), { tasks, prep } = sessionTasks(sp), h = sp.h;
  const res = { burner: h.burners + h.induction, cooker3: h.cooker3, cooker5: h.cooker5, airfryer: h.airfryer, sandwich: h.sandwich };
  const sc = KB.schedule(tasks, prep, res, h.cooks), d = parseYmd(se.ds);
  const head = (se.main ? 'Main session' : 'Mid-week top-up') + ' · ' + fmtDay(d) + ', ' + hhmm(se.at) + (sc.minutes ? '–' + hhmm(se.at + sc.minutes) + ' (about ' + (sc.minutes >= 90 ? (Math.round(sc.minutes / 15) / 4) + ' h' : sc.minutes + ' min') + ')' : '');
  const cover = sp.meals.length ? 'Cooks for ' + sp.meals.length + ' meals: ' + [...new Set(sp.meals.map(m => DAYS[dayIdx(parseYmd(m.ds))]))].join(', ') + '.' : '';
  const miss = []; Object.keys(sp.batch).concat(sp.fresh.map(f => f.id)).forEach(id => { if (R[id]) status(R[id]).missing.forEach(t => { const k = firstMissing(t); if (k && !miss.includes(k)) miss.push(k); }); });
  return '<div class="bsess"><h4>' + esc(head) + '</h4><p class="small">' + esc(cover) + (sc.rows.length ? ' <button type="button" class="btn sm" data-cookwith-batch="' + se.ds + '|' + se.at + '">🎙 Cook this with me</button>' : '') + '</p>' +
    (miss.length ? '<div class="miss"><span class="small">Get before ' + esc(DAYS[dayIdx(d)]) + ':</span>' + missChips(miss) + '</div>' : '') +
    (sc.rows.length ? '<ol class="btime">' + sc.rows.map(r => '<li><span class="mono">' + hhmm(se.at + r.start) + '–' + hhmm(se.at + r.end) + '</span> ' +
      (r.id ? '<button type="button" class="linkish" data-open="' + esc(r.id) + '">' + esc(r.label) + '</button>' : esc(r.label)) +
      ' <span class="small">' + esc(r.needs.map(k => RES_LABEL[k] || k).join(' + ')) + '</span></li>').join('') + '</ol>' :
      '<p class="small">Nothing in this window keeps well enough to batch; those meals are cooked fresh below.</p>') +
    (sc.missing.length ? '<p class="warn-line">No equipment for: ' + esc(sc.missing.map(t => t.label).join(', ')) + '. Check Settings → Kitchen equipment.</p>' : '') +
    '<details class="recipe-details"><summary>Day by day: reheat or cook fresh, and when to start</summary><ul class="plain bdays">' + sp.meals.map(m => {
      const fresh = m.items.filter(x => x.fresh), mins = Math.max(8, ...fresh.map(x => { const r = dish(x.id); return R[x.id] ? Math.min(90, estMinutes(r) === Infinity ? 30 : estMinutes(r)) : 10; }));
      const start = m.at - (fresh.length ? mins : 10);
      return '<li><b>' + esc(DAYS[dayIdx(parseYmd(m.ds))] + ' ' + SLOT[m.sl].toLowerCase()) + '</b> <span class="mono">start ' + hhmm(Math.max(0, start)) + ', eat ' + hhmm(m.at) + '</span><br>' +
        m.items.map(x => (x.fresh ? 'Cook fresh: ' : 'Reheat until steaming: ') + esc(dish(x.id).title)).join(' · ') + '</li>';
    }).join('') + '</ul><p class="small">Reheat only the day’s portion, once, until steaming hot all the way through; don’t put reheated food back in the fridge.</p></details></div>';
}
function batchCardHTML() {
  const c = batchCfg(), today = todayStr();
  if (!c.on) return '<details class="recipe-details" id="batch-week"><summary>Try a batch-prep week</summary>' +
    '<p class="small">Cook most of the week’s curries, dals and components in one session, then spend 15–25 minutes on each meal reheating and making rotis or other fresh items. A cooked dish keeps 2–4 days in the fridge, so there’s a main session (Sunday morning) and a short top-up mid-week (Wednesday evening). It uses your burners, both cookers, the air fryer and the pull chopper at the same time, and asks you first what you have and what to drop.</p>' +
    '<div class="toolbar"><button type="button" class="btn primary" id="batch-on">Try it for a week</button><button type="button" class="btn" data-go="ref">How meal prep works</button></div></details>';
  const ss = sessionsAround(today), now = absMin(today, nowMin());
  // the session in progress (or the most recent one), then the next one
  let cur = ss.filter(s => absMin(s.ds, s.at) <= now).pop(), nx = ss.find(s => absMin(s.ds, s.at) > now);
  const upcoming = [], first = cur && V.between(cur.ds, today) <= 4 && (!c.from || cur.ds >= c.from) ? cur : null;
  if (first) upcoming.push([first, nx]);
  const after = s0 => ss.find(s => absMin(s.ds, s.at) > absMin(s0.ds, s0.at));
  if (nx) upcoming.push([nx, after(nx)]);
  if (!first && nx && after(nx)) upcoming.push([after(nx), after(after(nx))]);  // before the first session: show both of the coming week's
  const trialDone = c.from && V.between(c.from, today) >= 7 && !c.verdict;
  const sel = (id, v) => '<select id="' + id + '" aria-label="Session day">' + WEEKDAY.map((w, i) => '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + w + '</option>').join('') + '</select>';
  return '<details class="recipe-details" id="batch-week" open><summary>Batch-prep week · on</summary>' +
    (trialDone ? '<div class="adv"><h3>Your trial week is done. Did batch cooking work?</h3><div class="toolbar"><button type="button" class="btn primary" data-bverdict="keep">Keep batch weeks</button><button type="button" class="btn" data-bverdict="off">Back to cooking daily</button><button type="button" class="btn" data-bverdict="later">Ask me next week</button></div></div>' : '') +
    '<ol class="bsteps"><li><b>What do you have?</b> Run the pantry check so the plan and shopping list match your shelves. <button type="button" class="btn sm" data-open-check>Pantry check</button></li>' +
    '<li><b>Which dishes?</b> The days below already follow your 3-day rule (no dish twice in any 3 days, so a batch never means the same oats or curry day after day), plus your no-repeat and skip rules. Tap ⊘ on any dish on Today to drop it for now or forever, or ⟳ to swap; the session plan updates.</li>' +
    '<li><b>When?</b> ' + sel('batch-a-dow', c.a.dow) + ' <input type="time" id="batch-a-at" value="' + c.a.at + '" aria-label="Main session time"> main session; ' +
    '<label class="toggle"><input type="checkbox" id="batch-mid"' + (c.mid ? ' checked' : '') + '> top-up</label> ' + sel('batch-b-dow', c.b.dow) + ' <input type="time" id="batch-b-at" value="' + c.b.at + '" aria-label="Top-up time"></li></ol>' +
    (fridgeOn(today) ? '' : '<p class="warn-line">The fridge is switched off in the app, so nothing can be batched. Switch it back on under Prep ahead.</p>') +
    (first ? '' : '<p class="small">Until the first session, cook as usual from the days below.</p>') + upcoming.map(([s, n]) => sessionHTML(s, n)).join('') +
    '<div class="toolbar"><button type="button" class="btn sm" id="batch-off">Turn batch weeks off</button></div></details>';
}
function batchSave(fn) { apply(s => { const b = s.set.batch = (s.set.batch && typeof s.set.batch === 'object') ? s.set.batch : {}; fn(b); }); }
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('#batch-on,#batch-off,[data-bverdict]'); if (!el) return;
  if (el.id === 'batch-on') batchSave(b => { b.on = true; b.from = todayStr(); b.verdict = null; });
  else if (el.id === 'batch-off') batchSave(b => { b.on = false; });
  else { const v = el.dataset.bverdict; batchSave(b => { if (v === 'off') b.on = false; if (v === 'later') b.from = todayStr(); else b.verdict = v; }); }
});
document.addEventListener('change', e => {
  const id = e.target.id; if (!/^batch-(a-dow|a-at|b-dow|b-at|mid)$/.test(id)) return;
  batchSave(b => { b.a = { dow: +$('#batch-a-dow').value, at: $('#batch-a-at').value || '10:00' }; b.b = { dow: +$('#batch-b-dow').value, at: $('#batch-b-at').value || '19:00' }; b.mid = $('#batch-mid').checked; });
});
