const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
test('the built page has no top-level name declared twice (one clash stops the whole app)', () => {
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8'), seen = {}, dup = [];
  for (const m of html.matchAll(/^(?:const|let|class|function) ([A-Za-z_$][\w$]*)\b/gm)) { if (seen[m[1]]) dup.push(m[1]); seen[m[1]] = 1; }
  assert.deepEqual(dup, []);
});
