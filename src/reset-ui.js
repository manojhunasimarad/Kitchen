/* ---------- Kitchen reset (menu → Kitchen reset, Clean & water, Shopping) ----------
   A sheet that walks through Cleaning → Tools and boxes → Pantry → Fridge, one group per page: tap Keep, Throw,
   Ran out or Don't have on each thing. The last page builds the list for N days and M people; "Add to Shopping"
   saves it in S.set.reset.list, marks those pantry items Out, and shows it at the top of Shopping. Ticking a line
   bought marks the pantry item Have and, for a sponge, gasket or board, ticks the matching Clean & water job. */
const KR = KitchenReset;
const RLBL = ['Keep', 'Throw', 'Ran out', 'Don’t have'], RCLS = ['k', 't', 'o', 'n'];
let rStep = 0;
const rState = () => (S.set.reset && typeof S.set.reset === 'object') ? S.set.reset : {};
function rSave(fn) { apply(s => { const r = s.set.reset = (s.set.reset && typeof s.set.reset === 'object') ? s.set.reset : {}; fn(r, s); }); }
function openReset(step) { rStep = step != null ? step : Math.min(rState().step || 0, KR.GROUPS.length); drawReset(); openSheet('resetdlg'); }
function rBar() {
  const st = rState().st || {};
  return '<div class="rz-bar" role="list">' + KR.GROUPS.map(([g, name], i) => {
    const its = KR.ITEMS.filter(x => x.g === g), n = its.filter(x => st[x.id] != null).length;
    return '<button type="button" role="listitem" class="rz-seg' + (i === rStep ? ' cur' : '') + (n === its.length ? ' full' : '') + '" data-rz-go="' + i + '" aria-label="' + esc(name + ': ' + n + ' of ' + its.length) + '"><i style="width:' + Math.round(100 * n / its.length) + '%"></i><span>' + esc(name) + '</span></button>';
  }).join('') + '<button type="button" role="listitem" class="rz-seg list' + (rStep === KR.GROUPS.length ? ' cur' : '') + '" data-rz-go="' + KR.GROUPS.length + '"><i style="width:0"></i><span>List</span></button></div>';
}
function rItems() {
  const [g, name, sub] = KR.GROUPS[rStep], st = rState().st || {}, its = KR.ITEMS.filter(x => x.g === g);
  return '<p class="rz-sub">' + esc(sub) + '. Unsure about a smell? Throw it.</p><ul class="rz-list">' + its.map(it => {
    const v = st[it.id];
    return '<li class="rz-item' + (v != null ? ' v' + RCLS[v] : '') + '"><div class="rz-name">' + esc(it.n) + '</div><div class="rz-hint">Throw if: ' + esc(it.hint) + '</div>' +
      '<div class="rz-pick" role="group" aria-label="' + esc(it.n) + '">' + RLBL.map((l, j) => '<button type="button" class="rz-b ' + RCLS[j] + '" aria-pressed="' + (v === j) + '" data-rz="' + it.id + '|' + j + '">' + l + '</button>').join('') + '</div></li>';
  }).join('') + '</ul>' +
  (its.some(x => st[x.id] == null) ? '<button type="button" class="linkish rz-rest" data-rz-rest="' + g + '">Mark the rest Keep</button>' : '');
}
function rListHTML() {
  const r = rState(), L = KR.list(r), skip = r.skip || {}, done = KR.progress(r.st);
  const stepper = (id, v, lo, hi, lbl) => '<div class="rz-num"><span>' + lbl + '</span><button type="button" class="btn sm" data-rz-num="' + id + '|-1" aria-label="Fewer"' + (v <= lo ? ' disabled' : '') + '>−</button><b>' + v + '</b><button type="button" class="btn sm" data-rz-num="' + id + '|1" aria-label="More"' + (v >= hi ? ' disabled' : '') + '>+</button></div>';
  const grp = (t, icon, a, link) => a.length ? '<div class="rz-out"><h3>' + icon + ' ' + t + ' <span class="m-num">' + a.length + '</span></h3><ul class="plain">' + a.map(x => '<li>' + esc(x.text) + (link ? ' <a class="ref" target="_blank" rel="noopener" href="' + esc(appOf().url + encodeURIComponent(x.text.split(',')[0])) + '">Find</a>' : '') + '</li>').join('') + '</ul></div>' : '';
  return '<p class="rz-sub">' + done + ' of ' + KR.ITEMS.length + ' things checked.' + (done < KR.ITEMS.length ? ' <button type="button" class="linkish" data-rz-go="0">Check the rest</button>' : '') + '</p>' +
    '<div class="rz-nums">' + stepper('days', L.days, 1, 7, 'Days') + stepper('people', L.people, 1, 8, 'People') + '</div>' +
    '<details class="recipe-details"><summary>Fresh food for ' + L.days + (L.days > 1 ? ' days' : ' day') + ' · untick what you have</summary><div class="rz-fresh">' +
    KR.FRESH.map(f => '<label><input type="checkbox" data-rz-fresh="' + f.id + '"' + (skip[f.id] ? '' : ' checked') + '> ' + esc(f.n) + ' <span class="small">' + esc(KR.amount(f, L.days, L.people)) + '</span></label>').join('') + '</div></details>' +
    grp('Order online', '🛒', L.online, true) + grp('Buy in person', '🧺', L.shop, false) +
    (L.toss.length ? '<div class="rz-out toss"><h3>🗑 Throw out <span class="m-num">' + L.toss.length + '</span></h3><p class="small">' + esc(L.toss.join(', ')) + '</p></div>' : '') +
    '<p class="small">Online goes to ' + esc(appOf().label) + ' (change it in Settings). Amounts are for ' + L.people + (L.people > 1 ? ' people' : ' person') + ' eating at home; scale up if guests come.</p>';
}
function drawReset() {
  const last = rStep === KR.GROUPS.length;
  $('#reset-in').innerHTML = '<div class="dlg-top"><h2 id="reset-title">Kitchen reset · ' + esc(last ? 'Your list' : KR.GROUPS[rStep][1]) + '</h2><button class="close" type="button" data-close="resetdlg" aria-label="Close">×</button></div>' +
    rBar() + '<div id="rz-body">' + (last ? rListHTML() : rItems()) + '</div>' +
    '<div class="rz-foot">' + (rStep ? '<button type="button" class="btn" data-rz-go="' + (rStep - 1) + '">Back</button>' : '<span></span>') +
    (last ? '<span class="rz-acts"><button type="button" class="btn" id="rz-share">Share</button><button type="button" class="btn primary" id="rz-apply">Add to Shopping</button></span>'
      : '<button type="button" class="btn primary" data-rz-go="' + (rStep + 1) + '">' + (rStep === KR.GROUPS.length - 1 ? 'See my list' : 'Next: ' + esc(KR.GROUPS[rStep + 1][1])) + '</button>') + '</div>';
}
function rText(L) {
  const a = (t, x) => x.length ? '\n' + t + '\n' + x.map(y => '- ' + y.text).join('\n') + '\n' : '';
  return 'Kitchen reset · ' + L.days + ' days' + a('ORDER ONLINE', L.online) + a('BUY IN PERSON', L.shop) + (L.toss.length ? '\nThrown out: ' + L.toss.join(', ') : '');
}
/* the saved list, shown on Shopping */
function resetShopHTML() {
  const r = rState(), L = r.list; if (!L || !(L.online.length + L.shop.length)) return '<section class="sec rz-entry"><h2>Kitchen reset</h2><p class="small">Go through every shelf, drawer and the fridge, decide keep or throw, and get one list for the next few days.</p><button type="button" class="btn primary" data-rz-open="0">Start kitchen reset</button></section>';
  const got = r.got || {}, left = L.online.concat(L.shop).filter(x => !got[x.id]).length;
  const rows = (a, online) => '<ul class="rows">' + a.map(x => '<li class="row' + (got[x.id] ? ' done' : '') + '"><input type="checkbox" data-rz-got="' + x.id + '"' + (got[x.id] ? ' checked' : '') + ' aria-label="Bought ' + esc(x.text) + '"><span class="lbl"><span class="plain">' + esc(x.text) + '</span></span>' +
    (online ? '<span class="meta"><a class="btn sm" target="_blank" rel="noopener" href="' + esc(appOf().url + encodeURIComponent(x.text.split(',')[0])) + '">Order</a></span>' : '') + '</li>').join('') + '</ul>';
  return '<section class="sec rz-entry"><h2>Kitchen reset list <span class="m-num">' + left + ' left</span></h2><p class="small">From ' + esc(shortDate(L.on)) + ', for ' + L.days + (L.days > 1 ? ' days' : ' day') + '. Tick as you buy; the pantry updates.</p>' +
    (L.online.length ? '<h3>🛒 Order online</h3>' + rows(L.online, true) : '') + (L.shop.length ? '<h3>🧺 Buy in person</h3>' + rows(L.shop, false) : '') +
    '<div class="toolbar"><button type="button" class="btn primary" data-bill-open>📷 Bill or order</button><button type="button" class="btn" data-rz-open="' + KR.GROUPS.length + '">Edit</button><button type="button" class="btn" id="rz-share2">Share</button><button type="button" class="linkish" id="rz-clear">Clear list</button></div></section>';
}
function rShare(txt) {
  if (APP && APP.shareText) { try { APP.shareText(txt); return; } catch (e) {} }
  if (navigator.share) { navigator.share({ text: txt }).catch(() => {}); return; }
  if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
}
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-rz],[data-rz-go],[data-rz-rest],[data-rz-num],[data-rz-open],#rz-apply,#rz-share,#rz-share2,#rz-clear'); if (!el) return;
  if (el.dataset.rzOpen != null) { if (typeof closeDrawer === 'function') closeDrawer(); openReset(el.dataset.rzOpen === '' ? null : +el.dataset.rzOpen); return; }
  if (el.dataset.rz) { const [id, v] = el.dataset.rz.split('|'); rSave(r => { (r.st ||= {})[id] = +v; }); drawReset(); return; }
  if (el.dataset.rzGo != null) { rStep = Math.max(0, Math.min(KR.GROUPS.length, +el.dataset.rzGo)); rSave(r => { r.step = rStep; }); drawReset(); const b = $('#reset-in'); if (b) b.scrollTop = 0; return; }
  if (el.dataset.rzRest) { const g = el.dataset.rzRest; rSave(r => { const st = r.st ||= {}; KR.ITEMS.filter(x => x.g === g && st[x.id] == null).forEach(x => { st[x.id] = 0; }); }); drawReset(); return; }
  if (el.dataset.rzNum) { const [k, d] = el.dataset.rzNum.split('|'); rSave(r => { r[k] = Math.max(1, Math.min(k === 'days' ? 7 : 8, (+r[k] || (k === 'days' ? 3 : 1)) + +d)); }); drawReset(); return; }
  if (el.id === 'rz-share' || el.id === 'rz-share2') { rShare(rText(el.id === 'rz-share' ? KR.list(rState()) : rState().list)); return; }
  if (el.id === 'rz-clear') { rSave(r => { delete r.list; r.got = {}; }); return; }
  if (el.id === 'rz-apply') {
    const L = KR.list(rState()); L.on = todayStr();
    rSave((r, s) => { r.list = L; r.got = {}; L.online.concat(L.shop).forEach(x => { if (x.key && PDEF[x.key]) setPantry(s, x.key, 2); }); });
    closeD('resetdlg'); selectTab('shop', false); return;
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.rzFresh) { const id = t.dataset.rzFresh, on = t.checked; rSave(r => { const k = r.skip ||= {}; if (on) delete k[id]; else k[id] = true; }); drawReset(); return; }
  if (t.dataset && t.dataset.rzGot) {
    const id = t.dataset.rzGot, on = t.checked, L = rState().list; if (!L) return;
    const x = L.online.concat(L.shop).find(y => y.id === id); if (!x) return;
    rSave((r, s) => { (r.got ||= {})[id] = on; if (!on) delete r.got[id];
      if (on && x.key && PDEF[x.key]) setPantry(s, x.key, 0);
      if (on && x.care) { const c = s.set.care = (s.set.care && typeof s.set.care === 'object') ? s.set.care : {}; (c.done ||= {})[x.care] = todayStr(); } });
  }
});
