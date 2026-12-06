/* ---------- Clean & water (menu → Clean & water, and a line on Today) ----------
   S.set.care = {done: {id: date}, off: {id: true}, purifier: bool, water: [{d, tds, ph, src}], remind: {on, at}}.
   Jobs and rules live in src/care.js (tested in tests/care.test.cjs). On the Android app a daily notification at
   remind.at lists what's due that day; the page sends the next 35 days' text, so it works without opening the app. */
const KC = KitchenCare;
const careState = () => (S.set.care && typeof S.set.care === 'object') ? S.set.care : {};
const careKit = () => { const h = household(), c = careState(); return { cooker: (h.cooker3 + h.cooker5) > 0, fridge: h.fridge !== false, airfryer: h.airfryer > 0, sandwich: h.sandwich > 0, purifier: c.purifier !== false }; };
const careRemind = () => { const r = careState().remind || {}; return { on: r.on !== false, at: /^\d\d:\d\d$/.test(r.at || '') ? r.at : '21:30' }; };
function careSave(fn) { apply(s => { const c = s.set.care = (s.set.care && typeof s.set.care === 'object') ? s.set.care : {}; fn(c); }); }
const careSrc = k => { const x = KC.SOURCES[k]; return x ? '<a class="ref" href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>' : ''; };
function careDueLabel(x, today) {
  if (x.late > 0) return x.last ? x.late + (x.late === 1 ? ' day' : ' days') + ' late' : 'never ticked';
  if (x.late === 0) return 'today';
  const n = -x.late; return n === 1 ? 'tomorrow' : 'in ' + n + ' days';
}
const everyText = n => n === 1 ? 'daily' : n === 2 ? 'every 2 days' : n === 7 ? 'weekly' : n === 14 ? 'every 2 weeks' : n === 30 ? 'monthly' : n === 90 ? 'every 3 months' : n === 180 ? 'every 6 months' : n === 365 ? 'yearly' : n === 730 ? 'every 2 years' : 'every ' + n + ' days';
function careRow(x, today) {
  const t = x.task;
  return '<li class="care-row' + (x.late > 0 ? ' late' : '') + '"><div class="care-main"><button type="button" class="btn sm' + (x.late >= 0 ? ' primary' : '') + '" data-care-done="' + t.id + '" aria-label="Done: ' + esc(t.t) + '">✓ Done</button>' +
    '<details><summary><b>' + esc(t.t) + '</b> <span class="small">' + esc(t.area + ' · ' + everyText(t.every) + ' · ' + careDueLabel(x, today)) + '</span></summary>' +
    '<p class="small">' + esc(t.how) + '</p><p class="small">' + careSrc(t.src) + (x.last ? ' · last done ' + esc(shortDate(x.last)) : '') +
    ' · <button type="button" class="linkish" data-care-off="' + t.id + '">I don’t have this / skip it</button></p></details></div></li>';
}
function careTodayHTML() {
  const today = todayStr(), due = KC.dueOn(careState(), today, careKit());
  if (!due.length) return '';
  const big = due.filter(x => x.task.every > 1);
  return '<div class="care-today"><span><b>Clean today</b> ' + esc((big.length ? big : due).slice(0, 3).map(x => KC.label(x.task)).join(' · ')) + (due.length > 3 ? ' +' + (due.length - 3) : '') + '</span>' +
    '<button type="button" class="btn sm" data-go="care">' + due.length + ' job' + (due.length > 1 ? 's' : '') + '</button></div>';
}
function waterHTML() {
  const c = careState(), log = (c.water || []).slice(-8).reverse(), last = log[0];
  const st = last ? KC.water(last) : [];
  return '<section class="sec"><h2>Drinking water</h2>' +
    '<p class="small">Log what a TDS meter and pH strips read. Limits are from BIS IS 10500:2012: pH 6.5–8.5, TDS acceptable up to 500 mg/L (up to 2000 only where there’s no other source). A TDS meter only measures dissolved salts; it can’t see bacteria, so get a lab test once a year. ' + careSrc('bis') + '</p>' +
    '<div class="fgrid"><label>Source<select id="w-src"><option>Purifier / RO</option><option>Tap</option><option>20 L can</option><option>Bottled</option></select></label>' +
    '<label>TDS (mg/L or ppm)<input type="number" id="w-tds" inputmode="numeric" min="0" max="9999"></label><label>pH<input type="number" id="w-ph" inputmode="decimal" step="0.1" min="0" max="14"></label></div>' +
    '<div class="toolbar"><button type="button" class="btn primary" id="w-add">Save reading</button></div>' +
    (st.length ? '<ul class="plain">' + st.map(x => '<li class="' + (x.s === 'ok' ? '' : 'warn-line') + '">' + (x.s === 'ok' ? '✓ ' : '⚠ ') + esc(x.t) + '</li>').join('') + '</ul>' : '') +
    (log.length ? '<details class="recipe-details"><summary>Readings (' + (c.water || []).length + ')</summary><ul class="plain">' + log.map((w, i) => '<li>' + esc(shortDate(w.d) + ' · ' + (w.src || '') + (w.tds != null ? ' · TDS ' + w.tds : '') + (w.ph != null ? ' · pH ' + w.ph : '')) + ' <button type="button" class="x" data-w-rm="' + ((c.water || []).length - 1 - i) + '" aria-label="Delete reading">×</button></li>').join('') + '</ul></details>' : '') +
    '<label class="toggle"><input type="checkbox" id="care-purifier"' + (c.purifier !== false ? ' checked' : '') + '> I have a water purifier (filter and service reminders)</label></section>';
}
function careReminderHTML() {
  const r = careRemind();
  const cal = () => { const [h, m] = r.at.split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0); if (d < new Date()) d.setDate(d.getDate() + 1);
    const f = x => x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0') + 'T' + String(x.getHours()).padStart(2, '0') + String(x.getMinutes()).padStart(2, '0') + '00', e = new Date(d.getTime() + 10 * 60000);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Kitchen: clean & water jobs') + '&details=' + encodeURIComponent(location.origin + location.pathname + '#care') + '&dates=' + f(d) + '/' + f(e) + '&recur=' + encodeURIComponent('RRULE:FREQ=DAILY'); };
  return '<section class="sec"><h2>Reminder</h2><label class="toggle"><input type="checkbox" id="care-remind-on"' + (r.on ? ' checked' : '') + '> Remind me each day what’s due</label>' +
    '<label class="f">At<input type="time" id="care-remind-at" value="' + esc(r.at) + '"></label>' +
    (APP && APP.setCare ? '<p class="small">The app shows a notification at this time on days something is due, naming the bigger jobs (the filter change, not the daily wipe). Tap it to open this page.</p>'
      : '<p class="small">Notifications need the Android app (update it to the latest build). Here you can add a daily calendar reminder instead: <a class="btn sm" target="_blank" rel="noopener" href="' + esc(cal()) + '">Add to Google Calendar</a></p>') + '</section>';
}
function renderCare() {
  const today = todayStr(), c = careState(), list = KC.schedule(c, today, careKit());
  const ask = list.filter(x => x.unknown);
  const due = list.filter(x => !x.unknown && x.late >= 0), soon = list.filter(x => x.late < 0 && x.late >= -14).sort((a, b) => a.due < b.due ? -1 : 1);
  const later = list.filter(x => x.late < -14).sort((a, b) => a.due < b.due ? -1 : 1);
  const off = KC.TASKS.filter(t => (c.off || {})[t.id]);
  const first = typeof useFirst === 'function' ? useFirst() : [];
  $('#care-out').innerHTML =
    '<div class="rz-entry"><b>Kitchen reset</b> <span class="small">Go through every shelf, drawer and the fridge: keep or throw, then one list for the next few days.</span><div class="toolbar"><button type="button" class="btn primary" data-rz-open="">' + (KR.progress(rState().st) ? 'Continue reset' : 'Start reset') + '</button></div></div>' +
    '<p class="small">The cleaning that usually gets missed — bottle mouthpieces, cooker gaskets, tiffin seals, purifier filters — with how to do each and when. Tick ✓ Done and it comes back when it’s next due. Intervals are typical guidance; your appliance’s manual comes first.</p>' +
    (ask.length ? '<section class="sec"><h2>When did you last…? (' + ask.length + ')</h2><p class="small">Once, so the longer jobs start from the right date. Not sure counts as overdue.</p><ul class="plain care-list">' +
      ask.map(x => '<li><b>' + esc(x.task.t) + '</b> <span class="small">' + esc(everyText(x.task.every)) + '</span><div class="toolbar"><button type="button" class="btn sm" data-care-last="' + x.task.id + '|0">Recently</button><button type="button" class="btn sm" data-care-last="' + x.task.id + '|h">About half that ago</button><button type="button" class="btn sm" data-care-last="' + x.task.id + '|x">Longer / not sure</button><button type="button" class="linkish" data-care-off="' + x.task.id + '">Doesn’t apply</button></div></li>').join('') + '</ul></section>' : '') +
    '<section class="sec"><h2>Due now (' + due.length + ')</h2>' + (due.length ? '<ul class="plain care-list">' + due.map(x => careRow(x, today)).join('') + '</ul>' : '<p class="empty">All done.</p>') + '</section>' +
    '<section class="sec"><h2>Next two weeks</h2>' + (soon.length ? '<ul class="plain care-list">' + soon.map(x => careRow(x, today)).join('') + '</ul>' : '<p class="empty">Nothing else.</p>') + '</section>' +
    (later.length ? '<details class="recipe-details"><summary>Later (' + later.length + ')</summary><ul class="plain care-list">' + later.map(x => careRow(x, today)).join('') + '</ul></details>' : '') +
    '<section class="sec"><h2>Safe to eat</h2><p class="small">' + (first.length ? 'Use these first, they’re getting old: ' + esc(first.slice(0, 5).map(f => PDEF[f.k].label).join(', ')) + '. ' : '') +
    'Cooked food goes in the fridge within 2 hours and keeps 3–4 days; reheat once, until steaming. Raw meat on the bottom shelf, its own board. When in doubt, throw it out. ' + careSrc('fsg') + '</p></section>' +
    waterHTML() + careReminderHTML() +
    (off.length ? '<details class="recipe-details"><summary>Skipped jobs (' + off.length + ')</summary><ul class="plain">' + off.map(t => '<li>' + esc(t.t) + ' <button type="button" class="btn sm" data-care-on="' + t.id + '">Bring back</button></li>').join('') + '</ul></details>' : '');
}
/* the phone's copy of what's due, refreshed whenever the data changes */
let lastCareSync = '';
/* the day the jobs started counting from, saved once so weekly jobs keep their spread */
setTimeout(() => { try { if (S && S.set && !careState().since) careSave(c => { c.since ||= todayStr(); }); } catch (e) {} }, 0);
function syncCare() {
  if (!APP || !APP.setCare) return;
  const r = careRemind(), payload = JSON.stringify({ on: r.on, at: r.at, days: r.on ? KC.plan(careState(), todayStr(), careKit()) : {} });
  if (payload === lastCareSync) return;
  lastCareSync = payload;
  try { APP.setCare(payload); } catch (e) {}
}
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-care-last],[data-care-done],[data-care-off],[data-care-on],#w-add,[data-w-rm]'); if (!el) return;
  if (el.dataset.careLast) { const [id, w] = el.dataset.careLast.split('|'), t = KC.TASKS.find(x => x.id === id); if (!t) return;
    const back = w === '0' ? 0 : w === 'h' ? Math.floor(t.every / 2) : t.every;
    careSave(c => { (c.done ||= {})[id] = KC.addDays(todayStr(), -back); }); return; }
  if (el.dataset.careDone) { const id = el.dataset.careDone; careSave(c => { (c.done ||= {})[id] = todayStr(); }); return; }
  if (el.dataset.careOff) { const id = el.dataset.careOff; careSave(c => { (c.off ||= {})[id] = true; }); return; }
  if (el.dataset.careOn) { const id = el.dataset.careOn; careSave(c => { if (c.off) delete c.off[id]; }); return; }
  if (el.dataset.wRm != null) { const i = +el.dataset.wRm; careSave(c => { (c.water ||= []).splice(i, 1); }); return; }
  const num = id => { const v = $(id).value.trim(); const n = Number(v); return v === '' || !Number.isFinite(n) ? null : n; };
  const tds = num('#w-tds'), ph = num('#w-ph');
  if (tds == null && ph == null) return;
  if ((tds != null && (tds < 0 || tds >= 10000)) || (ph != null && (ph < 0 || ph > 14))) return;
  const src = $('#w-src').value;
  careSave(c => { const w = c.water ||= []; w.push({ d: todayStr(), src, tds: tds == null ? null : Math.round(tds), ph }); if (w.length > 400) w.splice(0, w.length - 400); (c.done ||= {}).tds = todayStr(); });
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'care-purifier') careSave(c => { c.purifier = t.checked; });
  else if (t.id === 'care-remind-on' || t.id === 'care-remind-at') careSave(c => { c.remind = { on: $('#care-remind-on').checked, at: $('#care-remind-at').value || '21:30' }; });
});
