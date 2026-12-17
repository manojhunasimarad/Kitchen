/* Cook with me: the pure parts, shared with Node tests.
   - stepInfo: how long a recipe step takes, and whether it runs on its own (a cooker, a simmer, the air fryer)
     or needs the cook's hands (chopping, frying, rolling).
   - A live session across one or more dishes for one cook: pots that run on their own go on first, the cook works
     on the dish with the longest way to go meanwhile, a pan on the flame is never left mid-way, and a pot whose timer
     has ended comes next. Times are minutes from the start of the session.
   - simulate: the finish time from where you are now, at your pace (learned per kind of work).
   - parse: what was said, in English or Kannada (Kannada script is transliterated first), as a command.
   - summary: how it went, the one thing to fix, and the new pace per kind of work. */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------ steps */
  const FR = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
  const num = s => { if (!s) return NaN; const m = String(s).match(/^(\d+(?:\.\d+)?)?\s*([½¼¾⅓⅔])?$/); if (!m) return NaN; return (m[1] ? +m[1] : 0) + (m[2] ? FR[m[2]] : 0); };
  const N = '(\\d+(?:\\.\\d+)?\\s*[½¼¾⅓⅔]?|[½¼¾⅓⅔])';
  const TIME_RE = new RegExp(N + '(?:\\s*(?:–|-|to)\\s*' + N + ')?\\s*(hours?|hrs?\\b|minutes?|mins?\\b|seconds?|secs?\\b)', 'gi');
  /** Every duration in a text, in minutes: [{lo, hi}]. Alternatives in brackets and limits ("never more than 2 hours") don't count. */
  function times(text) {
    const t = String(text || '')
      .replace(/\((?:or|alternatively)\b[^)]*\)/gi, ' ')
      .replace(/\b(?:never|no|not) (?:more|longer) than\b[^.;,)]*/gi, ' ')
      .replace(/\b(?:up to|at most|within)\s+\d[^.;,)]*/gi, ' ')
      .replace(new RegExp(N + '\\s*(minutes?|mins?)\\s+to\\s+' + N + '\\s*hours?', 'gi'), '$1 $2');
    const out = []; let m; TIME_RE.lastIndex = 0;
    while ((m = TIME_RE.exec(t))) {
      const a = num(m[1].trim()), b = m[2] ? num(m[2].trim()) : a, u = m[3].toLowerCase();
      if (!Number.isFinite(a)) continue;
      const k = /^h/.test(u) ? 60 : /^s/.test(u) ? 1 / 60 : 1;
      out.push({ lo: a * k, hi: (Number.isFinite(b) ? Math.max(a, b) : a) * k });
    }
    return out;
  }
  const PASSIVE = /\b(simmer|pressure[- ]?cook|whistles?|dum\b|cover(?:ed)? and cook|cook,? covered|with (?:a|the) lid on|lid on|bake|air[- ]?fr(?:y|ies|ied)|sandwich maker|steam(?:s|ed)? (?:for|on)|boil(?:s)? (?:for|on)|soak|marinat|ferment|rest(?:s)?\b|let (?:it |them |the \w+ )?(?:cool|rest|stand|sit|drain|steam|soak|set)|set aside|leave (?:it|them|to))/i;
  const STIRRING = /\bstirring (?:every|constantly|continuously|often|all the time|now and then)|keep stirring|stir (?:constantly|continuously|all the time|every)|without stopping|toss on high/i;
  const AHEAD = /\b(soak|ferment|overnight|sprout|set (?:the )?curd)/i;
  const KINDS = [
    ['grind', /\b(grind|blend|mixie|mixer|whizz|pur[eé]e)/i],
    ['knead', /\b(knead|dough)\b/i],
    ['roll', /\b(roll(?:s|ed|ing)?|shape|flatten|spread (?:a|the) (?:ladle|batter)|chapatis?|rotis?|phulkas?|parathas?|dosas?|pooris?|chillas?)\b/i],
    ['chop', /\b(chop|slice|dice|mince|grate|peel|cut|julienne|shred)/i],
    ['fry', /\b(fry|fries|fried|stir-fry|saut[eé]|roast|bhuna|temper|tadka|stir)/i]
  ];
  const DEFAULT_MINS = { chop: 6, grind: 3, knead: 8, roll: 12, fry: 4, other: 3, wait: 10 };
  const ON_FLAME = /\b(heat|pan|kadai|kadhai|tawa|fry|stir|saut|roast|temper|tadka|bhuna|add|cook|boil|simmer)\b/i;
  const r1 = n => Math.round(n * 10) / 10;

  const stripAlt = t => String(t).replace(/\((?:or|alternatively)\b[^)]*\)/gi, ' ');
  /** One recipe step: {label, text, lo, hi, est, passive, ahead, kind, flame} (minutes). lo is when to check a pot
      that cooks by itself; hi is the most a hands-on step should take; est is the cook's own time. */
  function stepInfo(step) {
    const text = String(step || '').replace(/[\uE000\uE001]/g, '').trim(), core = stripAlt(text);
    const m = core.match(/^([^.]{2,48})\.\s+([\s\S]*)$/);
    const sent = (core.match(/^[^.]*/) || [core])[0].trim(), words = sent.split(/\s+/);
    const label = (m ? m[1] : words.length <= 7 ? sent : words.slice(0, 6).join(' ').replace(/[,;:]$/, '') + '…').trim();
    const body = m ? m[2] : core, first = (m ? m[1] + '. ' : '') + ((body.match(/^[\s\S]*?(?:\.\s+(?=[A-Z(])|$)/) || [body])[0]);
    const inLabel = m ? times((label.match(/\(([^)]*)\)/) || ['', ''])[1]).filter(x => x.hi >= 1) : [];   // only "Grind (2 min)." style
    const all = times(core), lead = times(first);
    const ahead = AHEAD.test(first) && Math.max(0, ...all.map(x => x.lo)) >= 60;
    const passive = !ahead && (PASSIVE.test(first) || /whistles?\b|pressure[- ]?cook/i.test(core)) && !STIRRING.test(core);   // a cooker anywhere in the step
    let lo, hi;
    if (inLabel.length) { lo = inLabel[0].lo; hi = inLabel[0].hi; }
    else if (all.length) { lo = Math.max(...(passive && lead.length ? lead : all).map(x => x.lo)); hi = all.reduce((a, x) => a + x.hi, 0); }
    const w = core.match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*whistles?/i);
    if (w && !inLabel.length) {
      lo = 6 + 3 * +w[1]; hi = 6 + 3 * +(w[2] || w[1]);
      if (/pressure (?:to )?(?:drop|release|settle|come down)|let the pressure|release (?:the )?pressure naturally/i.test(core)) { lo += 10; hi += 10; }
    }
    const pot = passive && (lo || 0) >= 3;
    let kind = pot ? 'wait' : 'other';
    if (!pot) for (const [k, re] of KINDS) if (re.test(core)) { kind = k; break; }
    if (!(hi > 0)) { hi = DEFAULT_MINS[kind]; lo = lo || hi; }
    const est = Math.max(1, r1(pot ? 1.5 : hi));      // a pot takes the cook a minute or two to put on
    return { label, text, lo: r1(Math.max(1, lo || hi)), hi: r1(hi), est, passive: pot, ahead, kind, flame: !pot && kind !== 'chop' && kind !== 'grind' && kind !== 'knead' && ON_FLAME.test(core) };
  }

  /* ------------------------------------------------------------ the session */
  /** dishes: [{id, title, steps: [text], ready: [text], readyMins}]. A "ready" list (what to chop and measure)
      becomes the dish's first card. Steps that start "Or …" are alternatives of the step before. */
  function newSession(dishes, opts = {}) {
    const ds = (dishes || []).map(d => {
      const cards = [], ahead = [];
      (d.steps || []).forEach((s, si) => {
        const c = stepInfo(s);
        if (/^or\b/i.test(c.label) && cards.length) { cards[cards.length - 1].alt = c.text; return; }
        if (c.ahead) { ahead.push(c.text); return; }
        c.step = si; cards.push(c);
      });
      // what to chop and measure comes just before the first hands-on step: a cooker or a marinade goes on first
      if (d.ready && d.ready.length) {
        const mins = d.readyMins || Math.min(20, Math.round(2 + 1.5 * d.ready.length)), at = cards.findIndex(c => !c.passive);
        cards.splice(at < 0 ? cards.length : at, 0, { label: 'Get ready', text: 'Get these ready for ' + d.title + ': ' + d.ready.join('; ') + '.', lo: mins, hi: mins, est: mins, passive: false, ahead: false, kind: 'chop', flame: false, ready: true });
      }
      return { id: d.id, title: d.title, cards, i: 0, until: null, ahead, last: !!d.last };
    }).filter(d => d.cards.length);
    return { dishes: ds, log: [], cur: null, last: null, pace: Object.assign({}, opts.pace || {}), start: 0 };
  }
  const left = d => d.i < d.cards.length;
  const paceFor = (st, kind) => {
    const p0 = st.pace[kind] || st.pace.all || 1;
    const live = st.log.filter(l => !l.skipped && !l.passive && l.kind === kind && l.est >= 1);
    if (!live.length) return p0;
    const ratio = Math.max(.4, Math.min(3, live.reduce((a, l) => a + l.mins, 0) / live.reduce((a, l) => a + l.est, 0)));
    const w = Math.min(.7, .25 * live.length);
    return p0 * (1 - w) + ratio * w;
  };
  const cost = (st, c) => c.passive ? c.est + c.lo : c.est * paceFor(st, c.kind);
  const remaining = (st, d) => d.cards.slice(d.i).reduce((a, c) => a + cost(st, c), 0);
  /** What to do next at minute `now`: {dish, card} or {wait: true, dish, until} or null when everything is done. */
  function pick(st, now) {
    let open = st.dishes.filter(left);
    if (!open.length) return null;
    if (open.some(d => !d.last)) open = open.filter(d => !d.last);      // "last" dishes (dinner, boxing up) wait for the rest
    const ready = open.filter(d => d.until == null || d.until <= now || d.cards[d.i].ready);   // chopping needn't wait for the marinade
    if (!ready.length) { const d = open.reduce((a, b) => (a.until <= b.until ? a : b)); return { wait: true, dish: d, until: d.until }; }
    const at = d => ({ dish: d, card: d.cards[d.i] });
    // a pan already on the flame: finish what follows in it first
    const L = st.last && st.dishes.find(d => d.id === st.last.id);
    if (L && st.last.flame && left(L) && ready.includes(L) && !L.cards[L.i].passive) return at(L);
    // a pot whose time is up
    const due = ready.filter(d => d.until != null && d.until <= now).sort((a, b) => a.until - b.until);
    if (due.length) return at(due[0]);
    // a pot to put on: it then cooks by itself
    const order = (a, b) => remaining(st, b) - remaining(st, a) || st.dishes.indexOf(a) - st.dishes.indexOf(b);
    const pots = ready.filter(d => d.cards[d.i].passive).sort(order);
    if (pots.length) return at(pots[0]);
    return at(ready.sort(order)[0]);
  }
  /** Start the next card (or a wait) at `now`; returns it. */
  function begin(st, now) {
    const p = pick(st, now);
    st.cur = p ? { id: p.dish.id, i: p.wait ? -1 : p.dish.i, wait: !!p.wait, until: p.until, start: now } : null;
    return p;
  }
  /** The current card is done at `now` (skipped: not used to learn your pace). Then the next one begins. */
  function done(st, now, skipped) {
    const c = st.cur;
    if (c && c.wait) {                    // moving on from a wait: the pot was ready early, or its time is up
      st.waited = (st.waited || 0) + Math.max(0, Math.min(now, c.until) - c.start);
      const d = st.dishes.find(x => x.id === c.id); if (d && d.until > now) d.until = now;
    }
    if (c && !c.wait) {
      const d = st.dishes.find(x => x.id === c.id), card = d.cards[c.i];
      st.log.push({ id: d.id, i: c.i, label: card.label, kind: card.kind, passive: card.passive, est: card.est, start: c.start, end: now, mins: r1(now - c.start), skipped: !!skipped, prevUntil: d.until, prevLast: st.last });
      d.i = c.i + 1;
      d.until = card.passive && !skipped ? now + card.lo : (card.passive ? null : (d.until != null && d.until > now ? d.until : null));
      st.last = { id: d.id, flame: !!card.flame && !skipped };
    }
    return begin(st, now);
  }
  /** Undo the last done card and go back to it. */
  function back(st, now) {
    const l = st.log.pop(); if (!l) return begin(st, now);
    const d = st.dishes.find(x => x.id === l.id);
    d.i = l.i; d.until = l.prevUntil; st.last = l.prevLast;
    st.cur = { id: d.id, i: l.i, wait: false, start: now };
    return { dish: d, card: d.cards[l.i] };
  }
  /** Add an extra timer to the current dish (say "timer 5 minutes"): it can't move on until then. */
  function addTimer(st, now, mins) {
    const c = st.cur; if (!c || c.wait) return null;
    const d = st.dishes.find(x => x.id === c.id);
    return { id: d.id + ':t' + Math.round(now * 60), title: d.title, end: now + mins };
  }
  /** When everything will be done, starting from the state at `now`, at the learned pace. */
  function simulate(st, now) {
    const sim = { dishes: st.dishes.map(d => ({ id: d.id, cards: d.cards, i: d.i, until: d.until })), log: st.log, pace: st.pace, last: st.last };
    let t = now;
    const c = st.cur;
    if (c && !c.wait) {
      const d = sim.dishes.find(x => x.id === c.id), card = d.cards[c.i];
      const spent = now - c.start, need = card.passive ? card.est : card.est * paceFor(st, card.kind);
      t = now + Math.max(.5, need - spent);
      d.i = c.i + 1; if (card.passive) d.until = t + card.lo;
      sim.last = { id: d.id, flame: !!card.flame };
    }
    for (let guard = 0; guard < 500; guard++) {
      const p = pick(sim, t); if (!p) break;
      if (p.wait) { t = p.until; continue; }
      const card = p.card;
      t += card.passive ? card.est : card.est * paceFor(st, card.kind);
      p.dish.i++; p.dish.until = card.passive ? t + card.lo : card.ready ? p.dish.until : null;
      sim.last = { id: p.dish.id, flame: !!card.flame };
    }
    const end = Math.max(t, ...sim.dishes.map(d => d.until || 0));
    return { end: r1(end), mins: r1(end - now) };
  }
  /** Where the session stands: {planned, eta, diff (+ late, − early), done, total}. */
  function standing(st, now, planned) {
    const eta = simulate(st, now).end, total = st.dishes.reduce((a, d) => a + d.cards.length, 0), dn = st.dishes.reduce((a, d) => a + d.i, 0);
    return { planned, eta, diff: Math.round(eta - planned), done: dn, total, left: Math.max(0, Math.round(eta - now)) };
  }

  /* ------------------------------------------------------------ what was said */
  const KN = {
    v: { 'ಅ': 'a', 'ಆ': 'aa', 'ಇ': 'i', 'ಈ': 'ii', 'ಉ': 'u', 'ಊ': 'uu', 'ಋ': 'ru', 'ಎ': 'e', 'ಏ': 'ee', 'ಐ': 'ai', 'ಒ': 'o', 'ಓ': 'oo', 'ಔ': 'au' },
    c: { 'ಕ': 'k', 'ಖ': 'kh', 'ಗ': 'g', 'ಘ': 'gh', 'ಙ': 'n', 'ಚ': 'ch', 'ಛ': 'chh', 'ಜ': 'j', 'ಝ': 'jh', 'ಞ': 'n', 'ಟ': 't', 'ಠ': 'th', 'ಡ': 'd', 'ಢ': 'dh', 'ಣ': 'n', 'ತ': 't', 'ಥ': 'th', 'ದ': 'd', 'ಧ': 'dh', 'ನ': 'n', 'ಪ': 'p', 'ಫ': 'ph', 'ಬ': 'b', 'ಭ': 'bh', 'ಮ': 'm', 'ಯ': 'y', 'ರ': 'r', 'ಱ': 'r', 'ಲ': 'l', 'ವ': 'v', 'ಶ': 'sh', 'ಷ': 'sh', 'ಸ': 's', 'ಹ': 'h', 'ಳ': 'l', 'ೞ': 'l' },
    s: { 'ಾ': 'aa', 'ಿ': 'i', 'ೀ': 'ii', 'ು': 'u', 'ೂ': 'uu', 'ೃ': 'ru', 'ೆ': 'e', 'ೇ': 'ee', 'ೈ': 'ai', 'ೊ': 'o', 'ೋ': 'oo', 'ೌ': 'au' }
  };
  /** Kannada script to rough Latin letters ("ಮುಂದೆ" → "munde", "ಆಯ್ತು" → "aaytu"); other text is kept. */
  function translit(s) {
    const a = [...String(s || '')]; let out = '';
    for (let i = 0; i < a.length; i++) {
      const ch = a[i], nx = a[i + 1];
      if (/[೦-೯]/.test(ch)) { out += String(ch.charCodeAt(0) - 0x0CE6); continue; }
      if (KN.v[ch]) { out += KN.v[ch]; continue; }
      if (KN.c[ch]) {
        let c = KN.c[ch]; if (nx === '಼') { c = ch === 'ಫ' ? 'f' : ch === 'ಜ' ? 'z' : c; i++; }
        const n2 = a[i + 1];
        if (n2 === '್') { out += c; i++; }
        else if (KN.s[n2]) { out += c + KN.s[n2]; i++; }
        else out += c + 'a';
        continue;
      }
      if (ch === 'ಂ') { out += /[ಪಫಬಭಮ]/.test(nx || '') || !nx || /\s/.test(nx) ? 'm' : 'n'; continue; }
      if (ch === 'ಃ') { out += 'h'; continue; }
      if (ch === '್' || ch === '಼') continue;
      out += ch;
    }
    return out;
  }
  /** For matching: Latin, lower case, long vowels and aspirates folded ("aaytu" = "aytu", "mundhe" = "munde"). */
  function fold(s) {
    return translit(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[’'`]/g, '').replace(/[^a-z0-9\s:]/g, ' ')
      .replace(/([aeiou])\1+/g, '$1').replace(/([kgcjtdpb])h/g, '$1').replace(/ee/g, 'e').replace(/oo/g, 'o')
      .replace(/\s+/g, ' ').trim();
  }
  const NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
    ondu: 1, ond: 1, eradu: 2, mooru: 3, muru: 3, naalku: 4, nalku: 4, aidu: 5, aaru: 6, elu: 7, entu: 8, ombattu: 9, hattu: 10, hadinaidu: 15, ippattu: 20, ippattaidu: 25, muvattu: 30, nalavattu: 40, aivattu: 50 };
  const NUMF = Object.fromEntries(Object.entries(NUMS).map(([k, v]) => [fold(k), v]));
  /* a phrase anywhere; a single word only in a short command (so "is it ok to add water" stays a question) */
  const has = (t, words, maxWords = 5) => { const ws = t.split(' '); return words.some(w => { const f = fold(w); return f.includes(' ') ? (' ' + t + ' ').includes(' ' + f + ' ') : ws.length <= maxWords && ws.some(x => x === f || (f.length >= 5 && x.startsWith(f))); }); };
  const KANNADA_WORDS = ['mundhe', 'munde', 'aaytu', 'aytu', 'aithu', 'aitu', 'ayitu', 'aagide', 'mugitu', 'mugiyitu', 'matte', 'matthe', 'innondsala', 'innond sala', 'innondu sala', 'innomme', 'heli', 'hindhe', 'hinde', 'hindakke', 'hegide', 'hengide', 'eshtu', 'yeshtu', 'innu', 'nillu', 'nillisu', 'swalpa', 'iri', 'shuru', 'bidu', 'bidi', 'beda', 'bedi', 'saaku', 'mugisu', 'nimisha', 'nimsha', 'nimishada', 'haudu', 'howdu', 'sahaya', 'enu', 'yenu', 'maadi', 'madu', 'irli', 'sari'];
  /** What a heard phrase means. alts: other guesses from the recogniser (tried in order). */
  function parse(text, alts) {
    const list = [text].concat(alts || []).filter(Boolean);
    let firstQ = null;
    for (const raw of list) {
      const r = parseOne(raw);
      if (r.cmd !== 'question' && r.cmd !== 'none') return r;
      if (r.cmd === 'question' && !firstQ) firstQ = r;
    }
    return firstQ || { cmd: 'none', lang: 'en', text: String(text || '') };
  }
  function parseOne(raw) {
    const t = fold(raw), script = /[\u0C80-\u0CFF]/.test(String(raw || ''));
    const lang = script || has(t, KANNADA_WORDS) ? 'kn' : 'en';
    const R = (cmd, extra) => Object.assign({ cmd, lang, text: String(raw || '').trim() }, extra || {});
    if (!t) return R('none');
    const words = t.split(' ');
    let n = null;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (/^\d+$/.test(w)) { n = +w; break; }
      if (NUMF[w] != null) { n = NUMF[w]; if (NUMF[words[i + 1]] != null && NUMF[w] >= 20) n += NUMF[words[i + 1]]; break; }
    }
    if (has(t, ['claude', 'ask claude', 'klod', 'klad', 'cloud'], 12)) return R('claude');
    if (n != null && n > 0 && n <= 240 && has(t, ['timer', 'taimar', 'minute', 'minutes', 'min', 'mins', 'nimisha', 'nimsha', 'nimishada', 'alarm'], 8)) return R('timer', { mins: n });
    if (has(t, ['yes', 'yeah', 'yep', 'haudu', 'howdu', 'ha', 'sure', 'confirm'], 3)) return R('yes');
    if (has(t, ['no', 'nope', 'beda', 'illa', 'cancel'], 2)) return R('no');
    if (has(t, ['how am i doing', 'how is it going', 'how am i going', 'am i late', 'am i on time', 'status', 'stetas', 'on time', 'behind', 'ahead', 'hegide', 'hengide', 'late agide', 'eshtu late', 'yeshtu late'])) return R('status');
    if (has(t, ['how long', 'time left', 'how much time', 'how much longer', 'minutes left', 'when will', 'finish time', 'eshtu time', 'eshtu taim', 'eshtu samaya', 'innu eshtu', 'yeshtu time', 'yeshtu taim', 'eshtu hottu'])) return R('left');
    if (has(t, ["what's next", 'whats next', 'what is next', 'what next', 'after this', 'what comes next', 'munde enu', 'mundenu', 'munde yenu'])) return R('preview');
    if (has(t, ['what do i do', 'what now', 'what should i do', 'enu madli', 'enu maadli', 'yenu madli'])) return R('repeat');
    if (has(t, ['help', 'what can i say', 'commands', 'sahaya'])) return R('help');
    if (has(t, ['end session', 'stop cooking', 'finish cooking', 'end cooking', 'i am done cooking', 'im done cooking', 'thats all', 'saaku', 'mugisu', 'end'], 3)) return R('end');
    if (has(t, ['pause', 'pas', 'hold on', 'wait', 'stop talking', 'quiet', 'nillu', 'nillisu', 'swalpa iri', 'ondu nimisha', 'one second', 'one sec'], 4)) return R('pause');
    if (has(t, ['resume', 'resyum', 'start again', 'carry on', 'shuru', 'shuru madu', 'shuru maadi', "let's go", 'lets go'], 4)) return R('resume');
    if (has(t, ['back', 'byak', 'previous', 'go back', 'undo', 'hinde', 'hindhe', 'hindakke'], 4)) return R('back');
    if (has(t, ['repeat', 'ripit', 'again', 'say again', 'say that again', 'pardon', 'sorry', 'come again', 'matte', 'matthe', 'matte heli', 'innond sala', 'innondu sala', 'innomme'], 4)) return R('repeat');
    if (has(t, ['skip', 'leave it', 'dont have', 'do not have', 'bidu', 'bidi', 'skip madi', 'skip maadi'], 4)) return R('skip');
    if (has(t, ['next', 'nekst', 'done', 'finished', 'go on', 'move on', 'mundhe', 'munde', 'aaytu', 'aytu', 'aithu', 'aitu', 'ayitu', 'aagide', 'agide', 'mugitu', 'mugiyitu'], 5)) return R('next');
    if (has(t, ['ok', 'okay', 'oke', 'sari', 'dan', 'continue'], 2)) return R('next');
    if (words.length >= 3) return R('question');
    return R('none');
  }

  /* ------------------------------------------------------------ what it says */
  const SAY = {
    ok: { en: '', kn: 'ಸರಿ.' },
    timer: { en: 'Timer for {n} minutes.', kn: '{n} ನಿಮಿಷದ ಟೈಮರ್ ಇಟ್ಟಿದೀನಿ.' },
    timeup: { en: '{dish}: time’s up. Check it, and turn the flame off if it’s done.', kn: '{dish}: ಟೈಮ್ ಆಯ್ತು. ಒಮ್ಮೆ ನೋಡಿ, ಆಗಿದ್ರೆ ಸ್ಟವ್ ಆಫ್ ಮಾಡಿ.' },
    ahead: { en: '{n} minutes ahead of plan. You’ll be done about {at}.', kn: 'ಪ್ಲಾನ್‌ಗಿಂತ {n} ನಿಮಿಷ ಮುಂದಿದ್ದೀರ. {at}ಕ್ಕೆ ಮುಗಿಯುತ್ತೆ.' },
    ontime: { en: 'Right on plan. You’ll be done about {at}.', kn: 'ಸರಿಯಾದ ಟೈಮ್‌ನಲ್ಲಿದ್ದೀರ. {at}ಕ್ಕೆ ಮುಗಿಯುತ್ತೆ.' },
    behind: { en: '{n} minutes behind plan: done about {at}. {tip}', kn: 'ಪ್ಲಾನ್‌ಗಿಂತ {n} ನಿಮಿಷ ಲೇಟ್ ಆಗಿದೆ. {at}ಕ್ಕೆ ಮುಗಿಯುತ್ತೆ.' },
    left: { en: 'About {n} minutes to go: done around {at}.', kn: 'ಇನ್ನು ಸುಮಾರು {n} ನಿಮಿಷ. {at}ಕ್ಕೆ ಮುಗಿಯುತ್ತೆ.' },
    pause: { en: 'Paused. Say resume when you’re back.', kn: 'ಸರಿ, ಕಾಯ್ತೀನಿ. ಬಂದ್ಮೇಲೆ ಶುರು ಅನ್ನಿ.' },
    resume: { en: 'Back to it.', kn: 'ಶುರು ಮಾಡೋಣ.' },
    sorry: { en: 'Sorry, I didn’t catch that. Say next, repeat, or timer five minutes.', kn: 'ಸರಿಯಾಗಿ ಕೇಳಿಸ್ಲಿಲ್ಲ. ಮುಂದೆ, ಮತ್ತೆ ಹೇಳಿ, ಅಥವಾ ಟೈಮರ್ ಐದು ನಿಮಿಷ ಅನ್ನಿ.' },
    wait: { en: '{dish} needs {n} more minutes. Meanwhile: {filler}', kn: '{dish} ಆಗೋಕೆ ಇನ್ನೂ {n} ನಿಮಿಷ ಇದೆ. ಅಲ್ಲಿವರೆಗೆ: {filler}' },
    end: { en: 'End the session? Say yes to finish.', kn: 'ಮುಗಿಸಬೇಕಾ? ಹೌದು ಅನ್ನಿ.' },
    skip: { en: 'Skipped.', kn: 'ಬಿಟ್ಟೆ.' },
    back: { en: 'Going back.', kn: 'ಹಿಂದಕ್ಕೆ ಹೋಗೋಣ.' },
    claude: { en: 'Opening Claude with your question and what you’re cooking. Tap the voice button there to talk.', kn: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಜೊತೆ Claude ಓಪನ್ ಮಾಡ್ತಿದೀನಿ.' },
    nokey: { en: 'I can only follow commands here. Say ask Claude, and I’ll open Claude with your question.', kn: 'ಇಲ್ಲಿ ಕಮಾಂಡ್ ಮಾತ್ರ ಅರ್ಥ ಆಗುತ್ತೆ. ಆಸ್ಕ್ Claude ಅನ್ನಿ, Claude ಓಪನ್ ಮಾಡ್ತೀನಿ.' },
    alldone: { en: 'All done!', kn: 'ಎಲ್ಲಾ ಮುಗೀತು!' },
    help: { en: 'Say next or done, back, repeat, skip, pause, timer five minutes, what’s next, how am I doing, how long, or ask Claude. Kannada works too: mundhe, aaytu, matte heli, hegide, eshtu time.', kn: 'ಮುಂದೆ, ಆಯ್ತು, ಹಿಂದೆ, ಮತ್ತೆ ಹೇಳಿ, ಟೈಮರ್ ಐದು ನಿಮಿಷ, ಹೇಗಿದೆ, ಎಷ್ಟು ಟೈಮ್, ಅಥವಾ ಆಸ್ಕ್ Claude ಅನ್ನಿ.' }
  };
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v && v[k] != null ? v[k] : '');
  /** A phrase in English or Kannada; Kannada falls back to English when it has no text. */
  function say(key, lang, vars) { const p = SAY[key]; if (!p) return ''; return fill(lang === 'kn' && p.kn ? p.kn : p.en, vars).replace(/\s+/g, ' ').trim(); }
  const FILLERS = ['wash the pans you’ve finished with', 'wipe the counter and put the spices back', 'fill the water bottles', 'chop onions for tomorrow into a box', 'set out the boxes and labels for packing', 'soak tomorrow’s dal or chana'];
  const filler = n => FILLERS[Math.abs(n | 0) % FILLERS.length];
  const TIPS = {
    chop: 'Chop with the pull-cord chopper, or the night before, while the cooker runs.',
    fry: 'Keep the next ingredients measured beside the stove, so each stage follows straight on; onions brown faster in a wider pan.',
    grind: 'Grind pastes for the week in one go and keep them in the fridge.',
    knead: 'Knead dough for two days at once; it keeps in a closed box in the fridge.',
    roll: 'Roll all the rotis first, then cook two at a time on two burners.',
    other: 'Read the next step while this one cooks, and keep everything measured before the stove goes on.'
  };

  /* ------------------------------------------------------------ how it went */
  const hm = m => { m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; };
  const KIND_NAME = { chop: 'chopping and measuring', fry: 'frying and stirring', grind: 'grinding', knead: 'kneading', roll: 'rolling and flatbreads', other: 'other steps' };
  /** The end of a session: words to show and say, and the pace to keep for next time. */
  function summary(st, now, planned, titleOf) {
    const mins = Math.round(now), over = Math.round(now - planned), used = st.log.filter(l => !l.skipped && !l.passive);
    const ok = used.filter(l => l.mins <= 4 * l.est + 10 && l.mins >= .2 * l.est);
    const byKind = {};
    ok.forEach(l => { const k = byKind[l.kind] || (byKind[l.kind] = { est: 0, mins: 0, n: 0 }); k.est += l.est; k.mins += l.mins; k.n++; });
    const pace = Object.assign({}, st.pace), learned = [];
    Object.entries(byKind).forEach(([k, v]) => {
      const ratio = Math.max(.5, Math.min(3, v.mins / v.est)), old = st.pace[k] || 1, nw = Math.round((old * .6 + ratio * .4) * 100) / 100;
      pace[k] = nw; learned.push({ kind: k, old, now: nw, n: v.n });
    });
    const tot = ok.reduce((a, l) => ({ est: a.est + l.est, mins: a.mins + l.mins }), { est: 0, mins: 0 });
    if (tot.est) pace.all = Math.round(((st.pace.all || 1) * .6 + Math.max(.5, Math.min(3, tot.mins / tot.est)) * .4) * 100) / 100;
    const worst = ok.map(l => ({ l, extra: l.mins - l.est * (st.pace[l.kind] || 1) })).filter(x => x.extra >= 4 && x.l.mins >= 1.5 * x.l.est * (st.pace[x.l.kind] || 1)).sort((a, b) => b.extra - a.extra)[0];
    const waited = Math.round(st.waited || 0), skipped = st.log.filter(l => l.skipped).length;
    const title = id => (titleOf ? titleOf(id) : id) || id;
    const lines = [];
    lines.push('Done in ' + hm(mins) + (Math.abs(over) < 3 ? ', right on the ' + hm(planned) + ' planned.' : over > 0 ? ': ' + over + ' minutes over the ' + hm(planned) + ' planned.' : ': ' + (-over) + ' minutes under the ' + hm(planned) + ' planned.'));
    if (worst) lines.push(worst.l.label + ' (' + title(worst.l.id) + ') took ' + Math.round(worst.l.mins) + ' minutes against ' + Math.round(worst.l.est) + '. Next time: ' + (TIPS[worst.l.kind] || TIPS.other));
    if (waited >= 5) lines.push('You waited ' + waited + ' minutes on pots. Use that time to wash up or chop for tomorrow.');
    const dishes = st.dishes.filter(d => !left(d)).length;
    lines.push(over <= 0 && dishes ? 'Well done: ' + dishes + (dishes > 1 ? ' dishes' : ' dish') + ', on time.' : dishes ? dishes + (dishes > 1 ? ' dishes' : ' dish') + ' cooked. Each session teaches the planner your real times.' : 'Nothing finished this time; the timings you did log still count.');
    const slow = learned.filter(x => x.now >= 1.15).sort((a, b) => b.now - a.now)[0];
    if (slow) lines.push('Your estimates now allow ' + Math.round((slow.now - 1) * 100) + '% more time for ' + KIND_NAME[slow.kind] + '.');
    if (skipped) lines.push(skipped + ' step' + (skipped > 1 ? 's' : '') + ' skipped.');
    return { mins, planned: Math.round(planned), over, waited, skipped, lines, pace, learned, worst: worst ? { label: worst.l.label, id: worst.l.id, kind: worst.l.kind, mins: worst.l.mins, est: worst.l.est } : null };
  }

  const api = { times, stepInfo, newSession, pick, begin, done, back, addTimer, simulate, standing, paceFor, translit, fold, parse, say, filler, hm, summary, TIPS, SAY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KitchenCookAlong = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
