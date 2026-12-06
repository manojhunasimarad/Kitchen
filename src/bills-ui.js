/* ---------- Add a bill or order (Shopping, Kitchen reset list) ----------
   Photos of a supermarket bill, screenshots of an online order (Blinkit, Zepto, Instamart, BigBasket, Amazon) or an
   invoice PDF go to Gemini with your own key (see Kitchen AI), which returns the store, date, total and each line
   matched to the pantry. You review and untick, then Save: pantry items become Have, the reset list ticks itself,
   cleaning jobs restart from the bill date, and the purchase goes into S.set.buys for "when, where, how much". */
const KBL = KitchenBills;
let billState = null;  // {busy, msg, bill, imgs}
const billKnown = () => D.pantry.map(p => p.key).concat(KR.ITEMS.filter(x => !x.key).map(x => x.id));
const BILL_SCHEMA = { type: 'OBJECT', properties: {
  store: { type: 'STRING', description: 'Shop or app name, e.g. DMart, More, Ratnadeep, Blinkit, Zepto, Swiggy Instamart, BigBasket, Amazon Fresh' },
  channel: { type: 'STRING', enum: ['store', 'online'] },
  date: { type: 'STRING', description: 'Purchase or delivery date as YYYY-MM-DD, empty if not shown' },
  total: { type: 'NUMBER', description: 'Amount paid in rupees' },
  items: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
    name: { type: 'STRING', description: 'Item as written, shortened' }, key: { type: 'STRING', description: 'Matching key from the list, or empty' },
    qty: { type: 'STRING', description: 'Pack size or quantity, e.g. 1 kg, 2 x 500 ml, 6 pcs' }, price: { type: 'NUMBER', description: 'Line amount in rupees' },
    sure: { type: 'BOOLEAN' } }, required: ['name'] } } }, required: ['items'] };
function billShrink(file) {
  return new Promise((ok, bad) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.85)); };
    img.onerror = () => { URL.revokeObjectURL(url); bad(new Error('Couldn’t open ' + file.name + '.')); };
    img.src = url;
  });
}
async function billPdfText(file) {
  const lib = await b3Lib(), doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  let text = '';
  for (let n = 1; n <= Math.min(doc.numPages, 6); n++) { const pg = await doc.getPage(n); text += KitchenReport.linesFromItems((await pg.getTextContent()).items) + '\n'; }
  try { doc.destroy(); } catch (e) {}
  return text.slice(0, 30000);
}
function openBill() { if (typeof closeDrawer === 'function') closeDrawer(); billState = billState && billState.busy ? billState : { msg: '' }; drawBill(); openSheet('billdlg'); }
function drawBill() {
  const b = billState || {}, el = $('#bill-in'); if (!el) return;
  let body;
  if (!aiKey()) body = '<p>Reading a bill needs Kitchen AI with your free Gemini key (about a minute to set up, then it stays on this phone).</p><button type="button" class="btn primary" data-open-ai="">Set up Kitchen AI</button>' +
    '<p class="small">Without a key you can still tick items as bought on the Shopping list.</p>';
  else if (b.busy) body = '<div class="bill-wait"><span class="spin" aria-hidden="true"></span> Reading ' + esc(b.msg || 'your bill') + '…</div>' + (b.imgs || []).map(u => '<img class="bill-thumb" alt="" src="' + u + '">').join('');
  else if (b.bill) {
    const x = b.bill, sum = x.items.reduce((a, i) => a + (i.price || 0), 0);
    body = '<div class="bill-head"><label>Where<input type="text" id="bill-store" value="' + esc(x.store) + '"></label><label>When<input type="date" id="bill-date" value="' + esc(x.date) + '" max="' + todayStr() + '"></label>' +
      '<label>How<select id="bill-via"><option value="store"' + (x.via === 'store' ? ' selected' : '') + '>In the shop</option><option value="online"' + (x.via === 'online' ? ' selected' : '') + '>Online order</option></select></label>' +
      '<label>Paid ₹<input type="number" id="bill-total" inputmode="decimal" value="' + (x.total != null ? x.total : Math.round(sum)) + '"></label></div>' +
      '<p class="small">' + x.items.length + ' lines read. Ticked ones are saved; matched items become <b>Have</b> in your pantry. Untick anything wrong.</p>' +
      '<ul class="rows bill-rows">' + x.items.map((it, i) => '<li class="row"><input type="checkbox" data-bill-keep="' + i + '"' + (it.key ? ' checked' : '') + ' aria-label="Keep ' + esc(it.name) + '"><span class="lbl"><span class="plain">' + esc(it.name) + '</span><span class="sm">' +
        esc([it.qty, it.key ? '→ ' + (PDEF[it.key] ? PDEF[it.key].label : (KR.ITEMS.find(r => r.id === it.key) || {}).n) + (it.sure ? '' : ' (check)') : 'not in your pantry list'].filter(Boolean).join(' · ')) + '</span></span><span class="meta">' + (it.price != null ? '₹' + esc(String(it.price)) : '') + '</span></li>').join('') + '</ul>' +
      '<div class="rz-foot"><button type="button" class="btn" data-bill-again>Read another</button><button type="button" class="btn primary" data-bill-save>Save purchase</button></div>';
  } else body = (b.msg ? '<p class="warn-line">' + esc(b.msg) + '</p>' : '') +
    '<p>Add a photo of a supermarket bill, screenshots of an online order (Blinkit, Zepto, Instamart, BigBasket, Amazon), or the invoice PDF. Long bill? Add several photos together.</p>' +
    '<div class="bill-pick"><label class="btn primary">📷 Take a photo<input type="file" accept="image/*" capture="environment" data-bill-file hidden></label>' +
    '<label class="btn">🖼 Screenshots or photos<input type="file" accept="image/*" multiple data-bill-file hidden></label><label class="btn">📄 Invoice PDF<input type="file" accept="application/pdf" data-bill-file hidden></label></div>' +
    '<p class="small">Gemini reads the images with your key; nothing is stored except the items you save. Keep the bill flat, in good light, the whole width in frame.</p>';
  el.innerHTML = '<div class="dlg-top"><h2 id="bill-title">Add a bill or order</h2><button class="close" type="button" data-close="billdlg" aria-label="Close">×</button></div>' + body;
}
async function billRead(files) {
  files = [...(files || [])].slice(0, 6); if (!files.length) return;
  billState = { busy: true, msg: files.length > 1 ? files.length + ' images' : files[0].name, imgs: [] }; drawBill();
  const keys = D.pantry.map(p => p.key + ' = ' + p.label).concat(KR.ITEMS.filter(x => !x.key).map(x => x.id + ' = ' + x.n)).join('\n');
  const ask = 'This is a grocery purchase from India: a supermarket bill, an online grocery order screenshot or an invoice. Read the store or app name, the purchase or delivery date, the total paid, and every purchased line with its quantity and line amount in rupees. Skip delivery fees, taxes, discounts and savings lines. For each line set key to the best match from this list, or empty if nothing fits (snacks, toiletries, etc.); set sure=false when you are guessing. Today is ' + todayStr() + '.\nKEYS\n' + keys;
  try {
    const parts = [];
    for (const f of files) {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) parts.push({ text: 'INVOICE TEXT\n' + await billPdfText(f) });
      else { const u = await billShrink(f); billState.imgs.push(u); parts.push({ inline_data: { mime_type: 'image/jpeg', data: u.split(',')[1] } }); }
    }
    drawBill();
    parts.push({ text: ask });
    const out = aiJSON(await aiGenerate({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json', responseSchema: BILL_SCHEMA } }));
    const bill = KBL.clean(out, billKnown(), todayStr());
    billState = bill.items.length ? { bill } : { msg: 'No items could be read. Try a sharper photo with the whole bill in frame.' };
  } catch (e) { billState = { msg: e.message === 'no-key' ? '' : aiErrText(e) }; }
  drawBill();
}
function billSave() {
  const x = billState && billState.bill; if (!x) return;
  x.store = ($('#bill-store').value || '').trim().slice(0, 60) || x.store;
  const d = $('#bill-date').value; if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d <= todayStr()) x.date = d;
  x.via = $('#bill-via').value === 'online' ? 'online' : 'store';
  const t = parseFloat($('#bill-total').value); x.total = Number.isFinite(t) && t >= 0 ? Math.round(t * 100) / 100 : x.total;
  const keep = [...document.querySelectorAll('[data-bill-keep]:checked')].map(i => +i.dataset.billKeep);
  const rec = KBL.record(x, keep);
  apply(s => {
    const buys = s.set.buys = Array.isArray(s.set.buys) ? s.set.buys : []; buys.push(rec); if (buys.length > 500) buys.splice(0, buys.length - 500);
    const r = s.set.reset, care = s.set.care = (s.set.care && typeof s.set.care === 'object') ? s.set.care : {};
    rec.items.forEach(it => {
      if (!it.key) return;
      if (PDEF[it.key]) setPantry(s, it.key, 0);
      const ri = KR.ITEMS.find(z => z.id === it.key || z.key === it.key);
      if (ri && ri.care) (care.done ||= {})[ri.care] = rec.d;
      if (r && r.list) r.list.online.concat(r.list.shop).forEach(l => { if (l.key === it.key || l.id === 'i-' + it.key || (ri && l.id === 'i-' + ri.id)) (r.got ||= {})[l.id] = true; });
    });
  });
  billState = null; closeD('billdlg'); selectTab('shop', false);
}
function buysHTML() {
  const buys = Array.isArray(S.set.buys) ? S.set.buys : [], m = KBL.monthly(buys);
  const recent = buys.slice().sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 8);
  return '<section class="sec"><h2>Bills and orders</h2><div class="toolbar"><button type="button" class="btn primary" data-bill-open>📷 Add a bill or order</button></div>' +
    (m.length ? '<p class="small">Spent ' + m.slice(0, 3).map(x => esc(new Date(x.m + '-01').toLocaleDateString('en-IN', { month: 'short' })) + ' ₹' + x.total.toLocaleString('en-IN') + ' (' + x.n + ')').join(' · ') + '</p>' : '<p class="small">Snap the bill after a shop, or screenshot the order: the pantry, the reset list and your cleaning jobs update, and you can see when and where you last bought something.</p>') +
    recent.map((b, i) => '<details class="recipe-details"><summary>' + esc(shortDate(b.d)) + ' · ' + esc(b.store) + ' · ' + b.items.length + ' items' + (b.total != null ? ' · ₹' + esc(b.total.toLocaleString('en-IN')) : '') + '</summary><ul class="plain">' +
      b.items.map(it => '<li>' + esc(it.name) + (it.qty ? ' · ' + esc(it.qty) : '') + (it.price != null ? ' · ₹' + esc(String(it.price)) : '') + '</li>').join('') + '</ul><button type="button" class="linkish" data-bill-del="' + buys.indexOf(b) + '">Delete this record</button></details>').join('') + '</section>';
}
/* "last bought 3 Dec at DMart, ₹62" under a pantry item */
function lastBoughtText(k) { const L = KBL.lastBought(S.set.buys)[k]; return L ? 'Last bought ' + shortDate(L.d) + ' at ' + L.store + (L.price != null ? ', ₹' + L.price : '') : ''; }
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-bill-open],[data-bill-save],[data-bill-again],[data-bill-del]'); if (!el) return;
  if (el.dataset.billOpen != null) { openBill(); return; }
  if (el.dataset.billSave != null) { billSave(); return; }
  if (el.dataset.billAgain != null) { billState = { msg: '' }; drawBill(); return; }
  if (el.dataset.billDel != null) { const i = +el.dataset.billDel; apply(s => { if (Array.isArray(s.set.buys)) s.set.buys.splice(i, 1); }); }
});
document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-bill-file]')) { const f = e.target.files; billRead(f).finally(() => { e.target.value = ''; }); } });
