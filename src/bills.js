/* Bills and orders: what was bought, where, when and for how much, read from a supermarket bill photo or an
   online order screenshot/invoice, then reviewed by you before it touches the pantry. Pure: runs in the browser
   and in Node tests. */
(function (root) {
  'use strict';
  const YMD = /^\d{4}-\d{2}-\d{2}$/;
  const num = v => { const n = typeof v === 'string' ? parseFloat(v.replace(/[₹,\s]/g, '')) : v; return Number.isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 100) / 100 : null; };
  /* Clean what the reader returned: keys must be known (pantry keys or reset items), date must be real and not
     in the future (else today), prices numbers. Duplicate keys merge. */
  function clean(out, known, today) {
    const o = out && typeof out === 'object' ? out : {}, items = [], at = {};
    (Array.isArray(o.items) ? o.items : []).slice(0, 150).forEach(it => {
      if (!it || typeof it !== 'object') return;
      const name = String(it.name || '').trim().slice(0, 80); if (!name) return;
      const key = known.includes(it.key) ? it.key : '';
      const row = { name, key, qty: String(it.qty || '').trim().slice(0, 20), price: num(it.price), sure: it.sure !== false && !!key };
      if (key && at[key] != null) { const r = items[at[key]]; r.name += ' + ' + name; if (row.price != null) r.price = Math.round(((r.price || 0) + row.price) * 100) / 100; return; }
      if (key) at[key] = items.length;
      items.push(row);
    });
    const d = YMD.test(o.date || '') && o.date <= today ? o.date : today;
    const via = o.channel === 'online' ? 'online' : 'store';
    return { date: d, store: String(o.store || '').trim().slice(0, 60) || (via === 'online' ? 'Online order' : 'Store'), via, total: num(o.total), items };
  }
  /* A saved purchase: only the rows you kept. */
  function record(bill, keepIdx) {
    const items = bill.items.filter((_, i) => keepIdx.includes(i)).map(({ name, key, qty, price }) => ({ name, key, qty, price }));
    return { d: bill.date, store: bill.store, via: bill.via, total: bill.total, items };
  }
  /* key → {d, store, price} of the most recent purchase */
  function lastBought(buys) {
    const out = {};
    (buys || []).slice().sort((a, b) => a.d < b.d ? -1 : 1).forEach(b => b.items.forEach(it => { if (it.key) out[it.key] = { d: b.d, store: b.store, price: it.price }; }));
    return out;
  }
  /* spend per calendar month, newest first: [{m: 'YYYY-MM', total, n}] */
  function monthly(buys) {
    const m = {};
    (buys || []).forEach(b => { const k = b.d.slice(0, 7), t = b.total != null ? b.total : b.items.reduce((a, x) => a + (x.price || 0), 0); (m[k] ||= { m: k, total: 0, n: 0 }); m[k].total += t; m[k].n++; });
    return Object.values(m).map(x => ({ ...x, total: Math.round(x.total) })).sort((a, b) => a.m < b.m ? 1 : -1);
  }
  function valid(buys) {
    if (buys == null) return true;
    if (!Array.isArray(buys) || buys.length > 500) return false;
    return buys.every(b => b && YMD.test(b.d) && typeof b.store === 'string' && Array.isArray(b.items) && b.items.length <= 150 &&
      b.items.every(it => it && typeof it.name === 'string' && (it.price == null || Number.isFinite(it.price))));
  }
  const api = { clean, record, lastBought, monthly, valid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KitchenBills = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
