/* ---------- Dish choices: no repeats until you allow them, skip for now or forever, a weekly fast ----------
   S.set.noRepeat: true → a breakfast or main you've cooked or eaten isn't suggested again until you tap
     "Allow again" (S.set.allow[id] = date), or "Allow all again" (S.set.noRepeatFrom = date).
   S.set.skip[id]: "forever" or a YYYY-MM-DD date it comes back on.
   S.set.fast: {on, dow (Mon 0 … Sun 6), sl ('b' or 'd')} — one fasting-friendly meal that day, nothing else.
   All of it feeds recentAround(), so the planner, Surprise and ⟳ swaps all respect it. */
const choiceSet = () => ({ skip: (S.set.skip && typeof S.set.skip === 'object') ? S.set.skip : {}, allow: (S.set.allow && typeof S.set.allow === 'object') ? S.set.allow : {} });
function skipState(id, ds) {
  const v = choiceSet().skip[id]; if (!v) return null;
  if (v === 'forever') return 'forever';
  return v > (ds || todayStr()) ? v : null;
}
const hardSkip = (id, ds) => !!skipState(id, ds);
/* when each breakfast or main was last cooked or eaten, as far as the app knows */
function usedDates() {
  const memo = varietyMemo(); if (memo.used) return memo.used;
  const out = {}, put = (id, d) => { if (R[id] && mainCourse(R[id]) && (!out[id] || d > out[id])) out[id] = d; };
  V.logEntries(S.set.cooked).forEach(e => put(e.id, e.date));
  Object.entries(S.done).forEach(([k, ts]) => { if (k.startsWith('r-') && Number.isFinite(ts)) put(k.slice(2), ymd(new Date(ts > 1e12 ? ts : ts * 1000))); });
  // meals ticked as eaten in the last 60 days
  const today = todayStr();
  for (let i = 1; i <= 60; i++) {
    const ds = V.addDays(today, -i), q = S.plan[ds]; if (!q || !q.m) continue;
    SLOTS.forEach(sl => { if (eaten(ds, sl)) (q.m?.[sl] || []).forEach(([id]) => put(id, ds)); });
  }
  const from = S.set.noRepeatFrom || '', allow = choiceSet().allow;
  Object.keys(out).forEach(id => { if (out[id] < from || (allow[id] && out[id] <= allow[id])) delete out[id]; });
  return (memo.used = out);
}
/* extra "too recent" entries for recentAround(): skipped dishes, and (no-repeat on) anything already used */
function choiceBlocks(ds) {
  const out = {}, skip = choiceSet().skip;
  Object.keys(skip).forEach(id => { const s = skipState(id, ds); if (s && R[id]) out[id] = { date: s === 'forever' ? ds : s, days: -9999, src: 'skip', until: s }; });
  if (S.set.noRepeat) Object.entries(usedDates()).forEach(([id, d]) => { if (!out[id] && d < ds) out[id] = { date: d, days: V.between(ds, d), src: 'cooked', used: true }; });
  return out;
}
const planGap = () => { const g = S.set.noRepeat ? Math.max(7, varietyGap()) : varietyGap(); return strict3() ? Math.max(3, g) : g; };

/* ---------- the weekly fast ---------- */
const fastCfg = () => { const f = S.set.fast; return f && typeof f === 'object' ? { on: f.on !== false, dow: Number.isInteger(f.dow) ? f.dow : 1, sl: f.sl === 'b' ? 'b' : 'd' } : { on: true, dow: 1, sl: 'd' }; };
const isFastDay = ds => { const f = fastCfg(); return f.on && dayIdx(parseYmd(ds)) === f.dow; };
const FASTDISH = () => D.recipes.filter(r => r.fast);
function fastMenu(ds, near) {
  const f = fastCfg(), rng = seeded(ds + '|fast'), list = FASTDISH().filter(r => !hardSkip(r.id, ds));
  const fresh = list.filter(r => !near[r.id] && (f.sl === 'd' ? true : r.course === 'breakfast'));
  const pick = pickWeighted(fresh.length ? fresh : list, rng);
  const m = { b: [], l: [], d: [] }; if (pick) m[f.sl] = [[pick.id, 1]];
  return m;
}

/* ---------- lab results steer the planner ---------- */
function healthLike() {
  if (typeof LABS === 'undefined' || !S.labs) return null;
  const st = k => { const L = LABS.find(x => x.k === k); return L ? labStatus(L) : null; };
  const lipids = ['tg', 'ldl', 'tc'].some(k => st(k)?.s === 'high') || st('hdl')?.s === 'low';
  const protein = st('urea')?.s === 'low';
  const sugar = ['fbs', 'hba1c'].some(k => st(k)?.s === 'high');
  if (!lipids && !protein && !sugar) return null;
  return r => (!lipids || r.nutr.f < 16) && (!protein || r.nutr.p >= 12) && (!sugar || r.nutr.c < 75);
}
function healthLine() {
  if (typeof LABS === 'undefined') return '';
  const st = k => { const L = LABS.find(x => x.k === k); return L ? labStatus(L) : null; }, bits = [];
  if (['tg', 'ldl', 'tc'].some(k => st(k)?.s === 'high') || st('hdl')?.s === 'low') bits.push('lower-fat dishes (triglycerides / HDL)');
  if (st('urea')?.s === 'low') bits.push('at least 12 g protein a serving (low urea)');
  if (['fbs', 'hba1c'].some(k => st(k)?.s === 'high')) bits.push('fewer carbs (blood sugar)');
  if (st('vitd')?.s === 'low') bits.push('eggs and fish when on the menu (vitamin D)');
  return bits.length ? 'From your blood tests, the planner picks ' + bits.join(', ') + ' first.' : '';
}

/* ---------- Today → Variety card: the controls ---------- */
function choicesHTML() {
  const f = fastCfg(), skip = choiceSet().skip, today = todayStr(), used = usedDates();
  const skipped = Object.keys(skip).filter(id => R[id] && skipState(id, today));
  const usedIds = Object.keys(used).filter(id => R[id]).sort((a, b) => used[b] < used[a] ? -1 : 1);
  const hl = healthLine();
  return '<div class="choices">' +
    '<label class="toggle"><input type="checkbox" id="set-norepeat"' + (S.set.noRepeat ? ' checked' : '') + '> <b>No repeats until I allow them</b></label>' +
    '<p class="hint">' + (S.set.noRepeat ? 'A breakfast or main you’ve cooked or eaten won’t be suggested again, and no dish repeats within the week. Allow one back below, or all of them. If a meal runs out of new dishes, one you’ve had comes back rather than leaving it empty.' : 'Off: dishes come back after the number of days set below.') + '</p>' +
    '<label class="toggle"><input type="checkbox" id="set-fast-on"' + (f.on ? ' checked' : '') + '> <b>Weekly fast</b></label>' +
    '<div class="toolbar"><select id="set-fast-dow" aria-label="Fasting day">' + WEEKDAY.map((w, i) => '<option value="' + i + '"' + (i === f.dow ? ' selected' : '') + '>' + w + '</option>').join('') + '</select>' +
    '<select id="set-fast-sl" aria-label="Fasting meal"><option value="d"' + (f.sl === 'd' ? ' selected' : '') + '>One meal: dinner</option><option value="b"' + (f.sl === 'b' ? ' selected' : '') + '>One meal: breakfast</option></select></div>' +
    '<p class="hint">That day plans only one meal, from fasting-friendly dishes (sabudana, potato, makhana, paneer, fruit with curd), cooked in ghee with sendha namak if you keep a vrat. Fruit through the day is up to you.</p>' +
    (hl ? '<p class="hint"><b>Health:</b> ' + esc(hl) + '</p>' : '') +
    '<h3 class="var-h">Skipped</h3>' + (skipped.length ? '<ul class="plain var-list">' + skipped.map(id => '<li>' + esc(R[id].title) + ' <span class="small">' + (skip[id] === 'forever' ? 'forever' : 'until ' + esc(shortDate(skip[id]))) + '</span> <button type="button" class="btn sm" data-unskip="' + esc(id) + '">Bring back</button></li>').join('') + '</ul>' : '<p class="small">Nothing skipped. Tap ⊘ next to any dish on Today to skip it for this week, a month or forever.</p>') +
    (S.set.noRepeat ? '<h3 class="var-h">Had already (' + usedIds.length + ')</h3>' + (usedIds.length ? '<ul class="plain var-list">' + usedIds.slice(0, 40).map(id => '<li>' + esc(R[id].title) + ' <span class="small">' + esc(shortDate(used[id])) + '</span> <button type="button" class="btn sm" data-allow="' + esc(id) + '">Allow again</button></li>').join('') + '</ul><button type="button" class="btn sm" id="allow-all">Allow all again</button>' : '<p class="small">Nothing yet. Dishes land here when you tick a meal as eaten or log a recipe as cooked.</p>') : '') +
    '</div>';
}

/* ⊘ on a dish: skip it */
function skipSheet(sl, i) {
  const p = planOf(selDate), row = (p.m[sl] || [])[+i]; if (!row || !R[row[0]]) return;
  const r = R[row[0]], d = $('#get');
  $('#get-in').innerHTML = '<div class="dlg-top"><h2 id="get-title">Skip ' + esc(r.title) + '?</h2><button class="close" type="button" data-close="get" aria-label="Close">×</button></div>' +
    '<p class="small">It’s swapped for something else now, and kept off the plan for as long as you choose. Bring it back any time under Today → Variety.</p>' +
    '<div class="getbtns">' + [['7', 'Not this week'], ['30', 'Skip for a month'], ['forever', 'Never suggest it']].map(([v, l]) => '<button type="button" class="btn' + (v === '7' ? ' primary' : '') + '" data-skipdo="' + sl + '|' + i + '|' + v + '" data-closeafter="1">' + l + '</button>').join('') + '</div>';
  if (!d.open) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
}
function skipDo(sl, i, v) {
  const p = planOf(selDate), row = (p.m[sl] || [])[+i]; if (!row) return;
  const id = row[0];
  apply(s => { (s.set.skip = (s.set.skip && typeof s.set.skip === 'object') ? s.set.skip : {})[id] = v === 'forever' ? 'forever' : V.addDays(todayStr(), +v); });
  // a day you edited keeps its dishes, so swap it there directly
  const q = S.plan[selDate]; if (q && !q.auto && (q.m[sl] || []).some(x => x[0] === id)) swapDish(sl, (q.m[sl] || []).findIndex(x => x[0] === id));
  closeD('get');
}

/* ---------- Me & health: read a lab report PDF ---------- */
let reportMsg = '';
async function reportAdd(file) {
  if (!file) return;
  reportMsg = 'Reading ' + file.name + '…'; if (currentTab === 'me') renderMe();
  try {
    const lib = await b3Lib(), doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    let text = '';
    for (let n = 1; n <= doc.numPages; n++) { const pg = await doc.getPage(n); text += KitchenReport.linesFromItems((await pg.getTextContent()).items) + '\n'; }
    try { doc.destroy(); } catch (e) {}
    const res = KitchenReport.parse(text), keys = Object.keys(res.values).filter(k => LABS.some(L => L.k === k));
    if (!keys.length) { reportMsg = 'No results found in ' + file.name + '. If it’s a scanned photo, type the values in below instead.'; renderMe(); return; }
    const date = res.date || todayStr();
    apply(s => {
      keys.forEach(k => {
        const e = s.labs[k] = s.labs[k] || {}; e.v = res.values[k];
        e.lab = res.ranges[k];  // the lab's printed range, shown for reference; the app's range still decides the advice
        const h = e.h = Array.isArray(e.h) ? e.h.filter(x => x[0] !== date) : []; h.push([date, res.values[k]]); h.sort((a, b) => a[0] < b[0] ? -1 : 1); e.h = h.slice(-12);
      });
      if (!s.labs._date || date >= s.labs._date) s.labs._date = date;
      // an object, not a list: saved data allows only objects or text under labs
      const reps = s.labs._reports = (s.labs._reports && typeof s.labs._reports === 'object' && !Array.isArray(s.labs._reports)) ? s.labs._reports : {};
      reps[date] = { file: String(file.name).slice(0, 80), n: keys.length };
      s.me = s.me || {}; if (!s.me.sex && res.sex) s.me.sex = res.sex; if (!s.me.age && res.age) s.me.age = res.age;
    });
    reportMsg = 'Added ' + keys.length + ' results from ' + date + '. The planner now uses them.';
  } catch (e) { reportMsg = 'Couldn’t read that PDF: ' + (e && e.message ? e.message : e); }
  if (currentTab === 'me') renderMe();
}
function reportCardHTML() {
  const r0 = S.labs._reports && typeof S.labs._reports === 'object' ? S.labs._reports : {}, reps = Object.keys(r0).sort().map(date => Object.assign({ date }, r0[date]));
  return '<div class="b3-copy"><b>Add a lab report (PDF)</b><p class="small">The app reads the numbers on this device and fills in the tests below. The PDF itself isn’t kept or uploaded; only the values are saved with the rest of your data. Typed-in values work too.</p>' +
    '<div class="toolbar"><label class="btn sm primary">Add report PDF<input type="file" id="report-file" accept="application/pdf,.pdf" hidden></label><span class="small" aria-live="polite">' + esc(reportMsg) + '</span></div>' +
    (reps.length ? '<p class="small">Reports: ' + reps.slice().reverse().map(r => esc(r.date) + ' (' + r.n + ' results)').join(' · ') + '</p>' : '') + '</div>';
}
function labExtraHTML(L) {
  const e = S.labs[L.k] || {}, bits = [];
  if (Array.isArray(e.lab)) bits.push('Your lab’s range ' + e.lab[0] + '–' + e.lab[1]);
  if (Array.isArray(e.h) && e.h.length > 1) bits.push('Earlier: ' + e.h.slice(0, -1).map(x => x[1] + ' (' + x[0] + ')').join(', '));
  return bits.length ? '<div class="rg">' + esc(bits.join(' · ')) + '</div>' : '';
}

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'report-file') { reportAdd(t.files && t.files[0]); t.value = ''; return; }
  if (t.id === 'set-strict3') { const on = t.checked; apply(s => { s.set.strict3 = on; }); return; }
  if (t.id === 'set-norepeat') { const on = t.checked; apply(s => { s.set.noRepeat = on; if (on && !s.set.noRepeatFrom) s.set.noRepeatFrom = V.addDays(todayStr(), -60); }); return; }
  if (t.id === 'set-fast-on' || t.id === 'set-fast-dow' || t.id === 'set-fast-sl') {
    const on = $('#set-fast-on').checked, dow = +$('#set-fast-dow').value, sl = $('#set-fast-sl').value;
    apply(s => { s.set.fast = { on, dow, sl }; });
  }
});
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-unskip],[data-allow],#allow-all,[data-skipsheet],[data-skipdo]'); if (!el) return;
  if (el.dataset.unskip) { const id = el.dataset.unskip; apply(s => { if (s.set.skip) delete s.set.skip[id]; }); return; }
  if (el.dataset.allow) { const id = el.dataset.allow; apply(s => { (s.set.allow = (s.set.allow && typeof s.set.allow === 'object') ? s.set.allow : {})[id] = todayStr(); }); return; }
  if (el.id === 'allow-all') { apply(s => { s.set.noRepeatFrom = V.addDays(todayStr(), 1); s.set.allow = {}; }); return; }
  if (el.dataset.skipsheet) { const [sl, i] = el.dataset.skipsheet.split('|'); skipSheet(sl, i); return; }
  if (el.dataset.skipdo) { const [sl, i, v] = el.dataset.skipdo.split('|'); skipDo(sl, i, v); }
});
