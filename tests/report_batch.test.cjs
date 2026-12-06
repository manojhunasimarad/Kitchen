const test = require('node:test');
const assert = require('node:assert');
const R = require('../src/report.js');
const B = require('../src/batchcore.js');

// a made-up report in the two-column layout most Indian lab reports print
const TEXT = [
  'Gender/Age : MALE / 30 Y BILL NO : 1',
  'Package : FULL BODY Date of test : 02-11-2026',
  ' HAEMOGLOBIN (HB) 13.9 13 - 17 g/dl CHOLESTEROL 210.0 0 - 200 mg/dl',
  ' RBC (RED BLOOD CELL COUNT) 5.03 4.5 - 5.5 Million HDL CHOLESTEROL 35.0 40 - 80 mg/dl',
  ' MCV (MEAN CORPUSCULAR VOLUME) 88.6 83 - 101 fl NON-HDL CHOLESTEROL 175 0 - 130 mg/dl',
  ' MCH(MEAN CORPUSCULAR HEMOGLOBIN) 28.6 27 - 32 pg VLDL CHOLESTEROL 32.8 10 - 40 mg/dl',
  ' HBA1C 5.9 4.5 - 5.7 % TSH (THYROID-STIMULATING HORMONE) 2.100 0.4 - 4.5 uIU/mL',
  ' GLUCOSE FASTING (FBS) 92 74 - 100 mg/dl TOTAL-T4 (THYROXINE T4 ) 5.5 4.5 - 11.7 ug/dL',
  ' GLUCOSE POST PRANDIAL (PPBS) - - - FREE T4 (THYROXINE FREE ) - - -',
  ' UREA 15.0 17 - 51 mg/dl TOTAL PROTEIN 7.35 6-8 g/dl',
  ' VITAMIN B12 250.00 120 - 911 pg/mL VITAMIN D 22.00 30 - 50 ng/ml',
  ' FERRITIN 90 24 - 336 ng/ml PHOSPHORUS 4.0 2.32 - 4.65 mg/dl',
  ' ZINC - - -',
].join('\n');

test('reads values, lab ranges, date and sex from a two-column report', () => {
  const r = R.parse(TEXT);
  assert.deepStrictEqual(r.values, { hb: 13.9, tc: 210, hdl: 35, hba1c: 5.9, tsh: 2.1, fbs: 92, urea: 15, b12: 250, vitd: 22, ferritin: 90 });
  assert.deepStrictEqual(r.ranges.hdl, [40, 80]);
  assert.strictEqual(r.date, '2026-11-02');
  assert.strictEqual(r.sex, 'm'); assert.strictEqual(r.age, 30);
});
test('VLDL, non-HDL and MCH are not mistaken for other tests', () => {
  for (const n of ['VLDL CHOLESTEROL', 'NON-HDL CHOLESTEROL', 'MCH(MEAN CORPUSCULAR HEMOGLOBIN)', 'LDL/HDL RATIO', 'TOTAL-T4 (THYROXINE T4 )']) assert.strictEqual(R.keyOf(n), null, n);
  assert.strictEqual(R.keyOf('mg/dl HDL CHOLESTEROL'), 'hdl');
  assert.strictEqual(R.keyOf('Vitamin D Total 25 OH'), 'vitd');
});
test('pdf.js items become lines in reading order', () => {
  const it = (s, x, y) => ({ str: s, transform: [1, 0, 0, 1, x, y] });
  assert.strictEqual(R.linesFromItems([it('17', 90, 700), it('UREA', 10, 700), it('15.0', 50, 700.5), it('-', 80, 700), it('13', 70, 700), it('NEXT', 10, 680)]), 'UREA 15.0 13 - 17\nNEXT');
});
test('keep days follow the recipe note and are capped at 4', () => {
  assert.strictEqual(B.keepDays('Fridge 3–4 days; reheat until steaming.'), 3);
  assert.strictEqual(B.keepDays('Eat within 2 hours, or cool and refrigerate up to 2 days'), 2);
  assert.strictEqual(B.keepDays('Eat hot'), 0);
  assert.strictEqual(B.keepDays('Fridge up to 1 day; reheat until steaming hot.'), 1);
  assert.strictEqual(B.keepDays('Fridge 7 days'), 4);
});
test('the session runs cookers alongside prep and respects equipment', () => {
  const res = { burner: 4, cooker3: 1, cooker5: 1, airfryer: 1, sandwich: 1 };
  const s = B.schedule([
    { id: 'rajma', label: 'Rajma', minutes: 45, needs: ['burner', 'cooker'], kind: 'cooker' },
    { id: 'dal', label: 'Dal', minutes: 30, needs: ['burner', 'cooker'], kind: 'cooker' },
    { id: 'chole', label: 'Chole', minutes: 40, needs: ['burner', 'cooker'], kind: 'cooker', big: true },
    { id: 'curry', label: 'Curry', minutes: 35, needs: ['burner'], kind: 'stove' },
    { id: 'tikka', label: 'Tikka', minutes: 20, needs: ['airfryer'], kind: 'machine' },
  ], [{ label: 'Onions', minutes: 15, tool: 'pull chopper' }], res, 1);
  const at = id => s.rows.find(r => r.id === id);
  assert.strictEqual(at('rajma').start, 0); assert.strictEqual(at('chole').start, 0); assert.strictEqual(at('dal').start, 40, 'third cooker dish waits for the first free cooker');
  assert.ok(at('chole').needs.includes('cooker5'), 'more than 6 servings goes in the 5 L cooker');
  const onions = s.rows.find(r => r.label === 'Onions'); assert.ok(onions.start < at('rajma').end, 'prep happens while the cookers run');
  assert.ok(at('curry').start >= onions.end, 'curries wait for the chopped onions');
  // never more pots on at once than burners, never two dishes in one cooker
  const pts = [...new Set(s.rows.flatMap(r => [r.start, r.end]))];
  for (const t of pts) {
    const on = s.rows.filter(r => r.start <= t && r.end > t);
    assert.ok(on.filter(r => r.needs.includes('burner')).length <= 4);
    for (const k of ['cooker3', 'cooker5', 'airfryer']) assert.ok(on.filter(r => r.needs.includes(k)).length <= 1, k);
  }
  assert.strictEqual(s.rows[s.rows.length - 1].kind, 'pack');
  assert.deepStrictEqual(B.schedule([{ id: 'x', label: 'X', minutes: 10, needs: ['airfryer'], kind: 'machine' }], [], { burner: 2, airfryer: 0 }, 1).missing.length, 1);
});
