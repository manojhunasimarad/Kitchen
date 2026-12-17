const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/cookcore.js');

const DAL = { id: 'dal', title: 'Dal palak', ready: ['Onion, chopped', 'Garlic, sliced'], steps: [
  'Cook the dal (3 whistles). Rinse ¼ cup / 50 g toor and ¼ cup / 50 g moong dal; pressure-cook with about 600 ml water for 3 whistles',
  'Tadka (4 min). Heat 1 tbsp ghee; add cumin, garlic, onion and chilli and fry until light golden; add 1 tomato and cook soft.',
  'Spinach (3 min). Add the spinach and stir until just wilted and bright green.',
  'Simmer (3 min). Add the dal, thin with hot water if needed, simmer 2–3 minutes and finish with lemon.'] };
const CHICKEN = { id: 'ck', title: 'Chicken curry', ready: ['Onions, sliced', 'Tomatoes, chopped', 'Ginger-garlic paste'], steps: [
  'Marinate. Mix the chicken with the marinade and leave it while you chop (20 minutes is plenty; never more than 2 hours without a fridge).',
  'Onions. Heat the oil on medium. Add the whole spices for 20 seconds, then the onions. Cook 10–12 minutes, stirring every minute, until deep golden-brown.',
  'Ginger-garlic. Add the paste and chillies and cook 1 minute, until the raw smell has gone.',
  'Tomatoes. Add the tomatoes and salt and cook 5–6 minutes until mushy, with oil showing at the edges.',
  'Bhuna. Add the chicken with its marinade and cook on high for 5–6 minutes, stirring, until the chicken is white outside.',
  'Simmer. Add the hot water, bring to a boil, then cover and simmer on low for 15–18 minutes. (Or close the cooker: 2 whistles on medium, then let the pressure drop.)',
  'Finish. Garam masala and coriander. Adjust the gravy with water or by simmering uncovered.'] };

test('durations: ranges, fractions, seconds, hours; limits and alternatives are ignored', () => {
  assert.deepStrictEqual(K.times('Cook 1½–2 minutes, then 30 seconds'), [{ lo: 1.5, hi: 2 }, { lo: .5, hi: .5 }]);
  assert.deepStrictEqual(K.times('soak 3–4 hours'), [{ lo: 180, hi: 240 }]);
  assert.deepStrictEqual(K.times('leave it (20 minutes is plenty; never more than 2 hours without a fridge)'), [{ lo: 20, hi: 20 }]);
  assert.deepStrictEqual(K.times('marinate (45 minutes to 2 hours)'), [{ lo: 45, hi: 45 }]);
});
test('steps: pots run by themselves, stirring needs the cook, soaking is done ahead', () => {
  const sim = K.stepInfo(CHICKEN.steps[5]);
  assert.strictEqual(sim.passive, true); assert.strictEqual(sim.lo, 15);            // the bracketed cooker option doesn't count
  const on = K.stepInfo(CHICKEN.steps[1]);
  assert.strictEqual(on.passive, false); assert.strictEqual(on.kind, 'fry'); assert.ok(on.flame); assert.ok(on.est >= 12);
  const dal = K.stepInfo(DAL.steps[0]);
  assert.strictEqual(dal.passive, true); assert.strictEqual(dal.lo, 15);             // 3 whistles ≈ 15 minutes
  assert.strictEqual(K.stepInfo('Soak first. Rinse the dal and soak 3–4 hours. Drain before grinding.').ahead, true);
  assert.strictEqual(K.stepInfo('Grind (2 min). Grind with the ginger to a smooth batter.').hi, 2);
  assert.strictEqual(K.stepInfo('Air-fry. 8–10 minutes, turning once at 5.').passive, true);
  const md = K.stepInfo('Cook. Wash the dal 3 times. Pressure-cook with the water and turmeric, 2 whistles on medium, and let the pressure drop. (Or simmer in an open pot for 20 minutes.)');
  assert.strictEqual(md.passive, true); assert.strictEqual(md.lo, 22);              // the cooker is in the second sentence
});
test('the session puts pots on first, chops during the marinade, and never leaves a pan mid-way', () => {
  const st = K.newSession([DAL, CHICKEN]);
  assert.strictEqual(st.dishes[1].cards[1].label, 'Get ready');                       // after the marinade, before the onions
  const seq = []; let t = 0, p = K.begin(st, 0);
  for (let g = 0; g < 40 && p; g++) {
    if (p.wait) { t = p.until; p = K.begin(st, t); continue; }
    seq.push(p.dish.id + ':' + p.card.label);
    t += p.card.est; p = K.done(st, t);
  }
  assert.deepStrictEqual(seq.slice(0, 3), ['ck:Marinate', 'dal:Cook the dal (3 whistles)', 'ck:Get ready']);
  const on = seq.indexOf('ck:Onions');
  assert.deepStrictEqual(seq.slice(on, on + 5), ['ck:Onions', 'ck:Ginger-garlic', 'ck:Tomatoes', 'ck:Bhuna', 'ck:Simmer']);
  assert.ok(seq.indexOf('dal:Get ready') > seq.indexOf('ck:Get ready'));
  assert.strictEqual(seq.length, 4 + 1 + 7 + 1);
  assert.strictEqual(K.pick(st, t + 60), null);
});
test('back undoes the last step; simulate and standing give the finish time', () => {
  const st = K.newSession([DAL, CHICKEN]);
  const plan = K.simulate(st, 0).end;
  assert.ok(plan > 40 && plan < 90, 'planned ' + plan);
  K.begin(st, 0); K.done(st, 2); K.done(st, 4);
  assert.strictEqual(st.dishes[1].i, 1); assert.strictEqual(st.dishes[0].i, 1);
  const p = K.back(st, 5);
  assert.strictEqual(p.dish.id, 'dal'); assert.strictEqual(st.dishes[0].i, 0); assert.strictEqual(st.dishes[0].until, null);
  K.done(st, 6);
  const s = K.standing(st, 6, plan);
  assert.ok(s.diff >= 0 && s.diff <= 6, 'diff ' + s.diff);
  // slow chopping pushes the finish later
  const slow = K.newSession([CHICKEN]); K.begin(slow, 0); K.done(slow, 2);          // marinade on
  K.done(slow, 2 + 30);                                                              // chopping took 30, not 9
  assert.ok(K.standing(slow, 32, K.simulate(K.newSession([CHICKEN]), 0).end).diff >= 10);   // the marinade hid 11 of the 21 extra minutes
});
test('commands in English and Kannada, by word or in script', () => {
  const c = (t, alts) => K.parse(t, alts);
  assert.strictEqual(c('next').cmd, 'next'); assert.strictEqual(c('Done!').cmd, 'next');
  assert.deepStrictEqual([c('ಮುಂದೆ').cmd, c('ಮುಂದೆ').lang], ['next', 'kn']);
  assert.strictEqual(c('aaytu').cmd, 'next'); assert.strictEqual(c('aaytu').lang, 'kn');
  assert.strictEqual(c('ಮತ್ತೆ ಹೇಳಿ').cmd, 'repeat');
  assert.deepStrictEqual([c('set a timer for 10 minutes').cmd, c('set a timer for 10 minutes').mins], ['timer', 10]);
  assert.strictEqual(c('ಐದು ನಿಮಿಷ ಟೈಮರ್').mins, 5);
  assert.strictEqual(c('twenty five minutes timer').mins, 25);
  assert.strictEqual(c('how am I doing').cmd, 'status'); assert.strictEqual(c('ಹೇಗಿದೆ').cmd, 'status');
  assert.strictEqual(c('ಎಷ್ಟು ಟೈಮ್ ಬೇಕು').cmd, 'left');
  assert.strictEqual(c("what's next").cmd, 'preview');
  assert.strictEqual(c('ask Claude why the gravy is watery').cmd, 'claude');
  assert.strictEqual(c('is it ok to add more water now').cmd, 'question');      // "ok" inside a question isn't "next"
  assert.strictEqual(c('put the lid back on the pan before the onions burn').cmd, 'question');
  assert.strictEqual(c('mumble', ['nekst']).cmd, 'next');                         // the recogniser's second guess
  assert.strictEqual(K.translit('ಆಯ್ತು'), 'aaytu'); assert.strictEqual(K.translit('ಮುಂದೆ'), 'munde');
});
test('phrases come in the language you used', () => {
  assert.strictEqual(K.say('timer', 'en', { n: 5 }), 'Timer for 5 minutes.');
  assert.ok(/ನಿಮಿಷ/.test(K.say('timer', 'kn', { n: 5 })));
  assert.strictEqual(K.say('ok', 'en'), '');
});
test('summary: over or under plan, the slowest step with a fix, and the pace learned', () => {
  const st = K.newSession([CHICKEN], { pace: { chop: 1 } });
  K.begin(st, 0); K.done(st, 1.5); K.done(st, 1.5 + 20);                              // chopping: 20 against 9
  let t = 21.5; for (let i = 0; i < 6; i++) { const c = st.dishes[0].cards[st.dishes[0].i]; t += c.passive ? 1.5 : c.est; if (c.passive) { K.done(st, t); t += c.lo; } else K.done(st, t); }
  const s = K.summary(st, t, 60, id => id === 'ck' ? 'Chicken curry' : id);
  assert.ok(/over|under|right on/.test(s.lines[0]));
  assert.ok(s.worst && s.worst.kind === 'chop' && /pull-cord chopper/.test(s.lines[1]));
  assert.ok(s.pace.chop > 1.3 && s.pace.chop < 1.8, 'chop pace ' + s.pace.chop);
  assert.ok(s.lines.some(l => /more time for chopping/.test(l)));
});

test('a "last" dish (dinner, boxing up) waits until the other dishes are done', () => {
  const st = K.newSession([{ id: 'end', title: 'To finish', steps: ['Phulkas (12 min). Roll and cook 3 phulkas.'], last: true }, DAL]);
  const seq = []; let t = 0, p = K.begin(st, 0);
  for (let g = 0; g < 20 && p; g++) { if (p.wait) { t = p.until; p = K.begin(st, t); continue; } seq.push(p.dish.id); t += p.card.est; p = K.done(st, t); }
  assert.strictEqual(seq[seq.length - 1], 'end');
  assert.ok(seq.filter(x => x === 'dal').length === 5);
});
