/* Reading a lab report PDF into Me & health, on this device.
   pdf.js pulls the text out of the PDF in the browser; nothing is uploaded. Only the numbers the app knows
   (the blood tests listed under Me & health) are kept, in your saved data, with the report date. The parser
   is plain text in, values out, so the same code runs in Node tests. */
(function (root) {
  'use strict';
  // names are compared with everything but letters and digits removed, upper case
  const NAMES = {
    hb: /^(HAEMOGLOBIN|HEMOGLOBIN)(HB)?$|^HB$|^HGB$/,
    ferritin: /^(SERUM)?FERRITIN$/,
    vitd: /^(TOTAL)?(25OH)?VITAMIND(TOTAL)?(25OH)?(D3)?$|^25HYDROXYVITAMIND$|^VITD(25OH)?$/,
    b12: /^(SERUM)?VITAMINB12$|^(SERUM)?COBALAMIN$|^B12$/,
    fbs: /^(PLASMA|BLOOD)?(GLUCOSE|SUGAR)FASTING(FBS)?$|^FASTING(PLASMA|BLOOD)?(GLUCOSE|SUGAR)(FBS)?$|^FBS$/,
    hba1c: /^(HBA1C|GLYCATEDHA?EMOGLOBIN|GLYCOSYLATEDHA?EMOGLOBIN)(HBA1C)?$/,
    tc: /^(TOTAL|SERUM)?CHOLESTEROL(TOTAL)?$/,
    ldl: /^LDL(CHOLESTEROL)?(DIRECT)?$/,
    hdl: /^HDL(CHOLESTEROL)?(DIRECT)?$/,
    tg: /^(SERUM)?TRIGLYCERIDES?$/,
    tsh: /^TSH(THYROIDSTIMULATINGHORMONE)?(ULTRASENSITIVE)?$|^THYROIDSTIMULATINGHORMONE(TSH)?$/,
    ua: /^(SERUM)?URICACID$/,
    creat: /^(SERUM)?CREATININE$/,
    zinc: /^(SERUM)?ZINC$/,
    urea: /^(BLOOD|SERUM)?UREA$/,
  };
  const NUM = String.raw`(\d+(?:\.\d+)?)`;
  // NAME  VALUE  LOW - HIGH  (unit) — the layout most Indian lab reports use, often two columns per line
  const ROW = new RegExp(String.raw`([A-Za-z][A-Za-z0-9 ()/\-.,'&]*?)\s+` + NUM + String.raw`\s+` + NUM + String.raw`\s*[-–]\s*` + NUM, 'g');
  const UNIT_WORD = /^(g\/dl|mg\/dl|%|million|pg|fl|cells|lakhs|ng\/ml|pg\/ml|µg\/dl|ug\/dl|mg\/l|meq\/l|u\/l|uiu\/ml|miu\/l|ng\/dl|mmol\/l|iu\/l|-)$/i;
  const norm = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  function keyOf(name) {
    let words = name.trim().split(/\s+/);
    while (words.length > 1 && UNIT_WORD.test(words[0])) words = words.slice(1);  // the previous column's unit
    const n = norm(words.join(' '));
    for (const [k, re] of Object.entries(NAMES)) if (re.test(n)) return k;
    return null;
  }
  function parse(text) {
    const out = { values: {}, ranges: {}, date: null, sex: null, age: null };
    const lines = String(text || '').split(/\r?\n/);
    for (const line of lines) {
      ROW.lastIndex = 0; let m;
      while ((m = ROW.exec(line))) {
        const k = keyOf(m[1]);
        if (k && out.values[k] == null) { out.values[k] = +m[2]; out.ranges[k] = [+m[3], +m[4]]; }
      }
    }
    const d = String(text).match(/(?:date\s*of\s*(?:test|collection|sample|report)|collected\s*on|sample\s*date|report\s*date)\s*[:\-]?\s*(\d{1,2})[-\/. ](\d{1,2}|[A-Za-z]{3})[-\/. ](\d{4})/i);
    if (d) {
      const mon = isNaN(+d[2]) ? ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(d[2].toLowerCase()) + 1 : +d[2];
      if (mon >= 1 && mon <= 12 && +d[1] >= 1 && +d[1] <= 31) out.date = d[3] + '-' + String(mon).padStart(2, '0') + '-' + String(+d[1]).padStart(2, '0');
    }
    const g = String(text).match(/(?:gender|sex)\s*(?:\/\s*age)?\s*:?\s*(male|female)\s*(?:\/\s*(\d{1,3})\s*y)?/i);
    if (g) { out.sex = g[1].toLowerCase() === 'female' ? 'f' : 'm'; if (g[2]) out.age = +g[2]; }
    return out;
  }
  // pdf.js text items → lines (same y), left to right, so two-column tables read like the printed page
  function linesFromItems(items) {
    const rows = [];
    items.filter(it => it.str && it.str.trim()).forEach(it => {
      const y = it.transform[5], x = it.transform[4];
      let row = rows.find(r => Math.abs(r.y - y) <= 2.5);
      if (!row) rows.push(row = { y, parts: [] });
      row.parts.push([x, it.str]);
    });
    rows.sort((a, b) => b.y - a.y);
    return rows.map(r => r.parts.sort((a, b) => a[0] - b[0]).map(p => p[1].trim()).join(' ')).join('\n');
  }
  const api = { parse, keyOf, linesFromItems, NAMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KitchenReport = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
