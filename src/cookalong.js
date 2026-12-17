/* ---------- Cook with me: a hands-free, talking walk through a cooking session ----------
   Reads each step aloud and runs the pot timers. Listens for "next", "repeat", "timer 5 minutes", "how am I doing"
   in English or Kannada (Dinachari's Android app also listens after a wave over the phone). Times every step; at the
   end it says how it went and keeps your pace for each kind of work, so the next estimate is your own.
   Free: questions go to Kitchen AI when a free Gemini key is set, and "Ask Claude" opens Claude with the recipe,
   the step and the question filled in. The engine is src/cookcore.js (KitchenCookAlong). */
const CK = KitchenCookAlong;
const CW = { on: false, phase: 'start', src: null, st: null, t0: 0, planned: 0, timers: [], announced: {}, heard: '', reply: '', note: '',
  lang: 'en', listening: false, paused: 0, pauseMs: 0, confirmEnd: false, hiddenAt: 0, tick: null, rec: null, sum: null, knVoice: false, pendingQ: '', ahead: {}, busy: false };
const CW_KEY = 'kfz.cookwith';
const cwNat = () => window.DinachariNative || null;
const cwCfg = () => { const c = S.set.cook && typeof S.set.cook === 'object' ? S.set.cook : {}; return { pace: c.pace || {}, runs: Array.isArray(c.runs) ? c.runs : [], lang: ['en', 'kn', 'mix'].includes(c.lang) ? c.lang : 'mix', voice: c.voice !== false, wave: c.wave !== false, keep: !!c.keep }; };
function cwSaveCfg(fn) { apply(s => { const c = s.set.cook = s.set.cook && typeof s.set.cook === 'object' ? s.set.cook : {}; fn(c, s); }); }
const cwNow = () => (Date.now() - CW.t0) / 60000;
const cwClock = (m, lang) => { const d = new Date(CW.t0 + m * 60000); return lang === 'kn' && CW.knVoice ? (d.getHours() % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0') : d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
const cwMMSS = m => { const s = Math.max(0, Math.round(m * 60)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- what to cook: a recipe, a Today session or a batch session ---------- */
function cwMise(r, n) {
  const f = n / (r.yield || 1), items = (r.ingredients || []).flatMap(g => typeof g === 'string' ? [] : g.items || []);
  const prepRe = /chopped|sliced|grated|pur[eé]ed|minced|crushed|slit|cubes?\b|julienne|diced|strips|peeled|mashed|boiled|shredded|squeezed|paste\b|soaked|cleaned/i;
  return items.filter(i => prepRe.test(i.name + ' ' + (i.note || '')) && !/powder|masala\b/i.test(i.name))
    .map(i => { let q = ''; try { q = KitchenCore.smartQuantity(i, f); } catch (e) {} return i.name + (i.note ? ' (' + i.note + ')' : '') + (q ? ' ' + q : ''); });
}
function cwDish(id, n, shared) {
  const r = R[id]; if (!r || !(r.steps || []).length) return null;
  let ready = cwMise(r, n); if (shared) ready = ready.filter(x => !shared.test(x));
  let steps; try { steps = r.steps.map((s, i) => KitchenCore.stepText(r, i, n, true)); } catch (e) { steps = r.steps.slice(); }
  return { id, n, title: r.title, steps, ready };
}
function cwFromRecipe(id) { const d = cwDish(id, dlgId === id ? dlgServ : setv('people')); return d && { title: d.title, dishes: [d] }; }
function cwFromSession(ds, si) {
  const p = planOf(ds), se = SESS[p.s][si]; if (!se) return null;
  const tot = H.totals(p, allDishes(), household(), se.slots);
  const dishes = Object.entries(tot).filter(([id, n]) => R[id] && n > 0).map(([id, n]) => cwDish(id, n)).filter(Boolean);
  return { title: se.name + (ds === todayStr() ? '' : ' · ' + fmtDay(parseYmd(ds))), dishes };
}
function cwFromBatch(ds, at) {
  const ss = sessionsAround(ds), i = ss.findIndex(s => s.ds === ds && s.at === +at); if (i < 0) return null;
  const se = ss[i], sp = sessionPlan(se, ss[i + 1]), { prep } = sessionTasks(sp), shared = /onion|tomato|ginger|garlic/i, dishes = [];
  if (prep.length) dishes.push({ id: 'prep', n: 1, title: 'Shared prep', ready: [], steps: prep.map(x => { const [t, ...rest] = x.label.split(' · '); return t + ' (' + x.minutes + ' min). ' + (rest.join(' · ') || t) + (x.tool && x.tool !== 'hands' ? ', with the ' + x.tool : '') + '.'; }) });
  Object.entries(sp.batch).forEach(([id, b]) => { const d = cwDish(id, b.n, prep.length ? shared : null); if (d) dishes.push(d); });
  return { title: (se.main ? 'Batch cook' : 'Top-up cook') + ' · ' + fmtDay(parseYmd(se.ds)), dishes };
}
/* #cookalong (Dinachari's link): the batch session if one is today, else the next Today session that's still ahead */
function cwFromNow() {
  const ds = todayStr();
  try { if (batchCfg().on) { const s = sessionsAround(ds).find(x => x.ds === ds); if (s) { const b = cwFromBatch(s.ds, s.at); if (b && b.dishes.length) return b; } } } catch (e) {}
  const p = planOf(ds), now = nowMin(), list = SESS[p.s] || [];
  for (let si = 0; si < list.length; si++) if (Math.max(...list[si].slots.map(sl => slotTime(p, sl))) + 30 > now) { const s = cwFromSession(ds, si); if (s && s.dishes.length) return s; }
  return null;
}

/* ---------- voice out: Dinachari's voices (Indian English, Kannada), else the browser's ---------- */
function cwVoice(lang) {
  try { const vs = speechSynthesis.getVoices(), lo = lang.toLowerCase(); return vs.find(v => v.lang.replace('_', '-').toLowerCase() === lo) || vs.find(v => v.lang.toLowerCase().startsWith(lo.slice(0, 2))) || null; } catch (e) { return null; }
}
function cwHasKannada() {
  const n = cwNat(); if (n && n.voices) { try { return !!JSON.parse(n.voices()).kn; } catch (e) { return false; } }
  if (n) return false;
  return !!cwVoice('kn-IN') && /^kn/i.test(cwVoice('kn-IN').lang);
}
/* a phrase in Kannada only when a Kannada voice can say it */
const cwLine = (key, vars, lang) => { const kn = lang === 'kn' && CW.knVoice; return { text: CK.say(key, kn ? 'kn' : 'en', vars), lang: kn ? 'kn' : 'en' }; };
function cwSpeak(parts) {
  parts = (parts || []).filter(p => p && p.text);
  if (!parts.length) return;
  CW.reply = parts.filter(p => !p.card).map(p => p.text).join(' '); cwRenderReply();     // the step itself is already on screen
  if (!cwCfg().voice || CW.phase === 'start') return;
  const n = cwNat();
  if (n && n.speakAs) { parts.forEach((p, i) => { try { n.speakAs(p.text, p.lang === 'kn' ? 'kn-IN' : 'en-IN', i > 0); } catch (e) {} }); return; }
  if (n && n.speak) { try { n.speak(parts.map(p => p.text).join(' ')); } catch (e) {} return; }
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    parts.forEach(p => { const u = new SpeechSynthesisUtterance(p.text); u.lang = p.lang === 'kn' ? 'kn-IN' : 'en-IN'; const v = cwVoice(u.lang); if (v) u.voice = v; u.rate = .97; speechSynthesis.speak(u); });
  } catch (e) {}
}
function cwHush() { const n = cwNat(); try { n && n.stopSpeaking && n.stopSpeaking(); } catch (e) {} try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} }

/* ---------- voice in: Dinachari's recogniser (after a tap or a wave), else Chrome's ---------- */
function cwListen() {
  if (CW.listening) { cwStopListen(); return; }
  cwHush();
  const lang = { en: 'en-IN', kn: 'kn-IN', mix: 'mix' }[cwCfg().lang], n = cwNat();
  if (n && n.listen) {
    let r = ''; try { r = n.listen(lang); } catch (e) { r = 'error'; }
    if (r === 'permission') cwNote('Allow the microphone for Dinachari, then tap Talk again.');
    else if (r && r !== 'ok') cwNote('This phone has no speech recogniser (' + r + '). The buttons still work.');
    else { CW.listening = true; cwRenderTalk(); }
    return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { cwNote('Listening needs the Dinachari app or Chrome. Steps are still read aloud, and the buttons work.'); return; }
  const rec = new SR(); CW.rec = rec;
  rec.lang = lang === 'mix' ? 'en-IN' : lang; rec.maxAlternatives = 5; rec.interimResults = false; rec.continuous = cwCfg().keep;
  rec.onresult = e => { const r = e.results[e.results.length - 1]; if (!r || !r.isFinal) return; if (window.speechSynthesis && speechSynthesis.speaking) return; const alts = [...r].map(a => a.transcript); cwHeard(alts[0], alts.slice(1)); };
  rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { CW.rec = null; cwNote('Allow the microphone for this site, then tap Talk again.'); } };
  rec.onend = () => {
    if (CW.rec === rec && cwCfg().keep && CW.on && CW.phase === 'live') { try { rec.start(); return; } catch (e) {} }
    if (CW.rec === rec) CW.rec = null; CW.listening = false; cwRenderTalk();
  };
  try { rec.start(); CW.listening = true; cwRenderTalk(); } catch (e) { cwNote('Couldn’t start listening.'); }
}
function cwStopListen() {
  CW.listening = false; const n = cwNat(); try { n && n.stopListen && n.stopListen(); } catch (e) {}
  if (CW.rec) { const r = CW.rec; CW.rec = null; try { r.abort(); } catch (e) {} }
  cwRenderTalk();
}
window.addEventListener('dinachari-voice', e => {
  const d = (e && e.detail) || {}; if (!CW.on) return;
  if (d.type === 'result') { CW.listening = false; cwRenderTalk(); cwHeard(d.text || '', d.alts || []); }
  else if (d.type === 'ready') { CW.listening = true; cwRenderTalk(); }
  else if (d.type === 'error' || d.type === 'end') { CW.listening = false; cwRenderTalk(); if (d.type === 'error' && (d.code === 6 || d.code === 7)) cwNote('Didn’t hear a command. Tap Talk or wave, then speak.'); }
  else if (d.type === 'wave') { if (CW.phase === 'live' && !CW.listening) cwListen(); }
  else if (d.type === 'permission') { if (d.granted && CW.phase === 'live') cwListen(); else if (!d.granted) cwNote('Without the microphone, use the buttons; steps are still read aloud.'); }
});
function cwHeard(text, alts) {
  const p = CK.parse(text, alts);
  CW.heard = text; cwRenderTalk();
  if (cwCfg().lang === 'mix' && p.cmd !== 'none') CW.lang = p.lang;
  cwAct(p.cmd, p);
}

/* ---------- what each command does ---------- */
function cwCurrent() {
  const c = CW.st && CW.st.cur; if (!c) return null;
  const d = CW.st.dishes.find(x => x.id === c.id);
  return c.wait ? { wait: true, dish: d, until: c.until } : { dish: d, card: d.cards[c.i] };
}
const cwLangOf = p => (cwCfg().lang === 'mix' ? (p && p.lang) || CW.lang : cwCfg().lang);
function cwWaitLine(lang) {
  const c = cwCurrent(); if (!c || !c.wait) return null;
  return cwLine('wait', { dish: c.dish.title, n: Math.max(1, Math.ceil(c.until - cwNow())), filler: CK.filler(CW.st.log.length) }, lang);
}
function cwCardParts(p, lang) {
  if (!p) return [cwLine('alldone', {}, lang)];
  if (p.wait) return [cwWaitLine(lang)];
  const multi = CW.st.dishes.length > 1, c = p.card;
  return [{ card: true, text: (multi && !c.ready ? p.dish.title + '. ' : '') + c.text + (c.passive ? ' Say done when it’s on, and I’ll time ' + Math.round(c.lo) + ' minutes.' : ''), lang: 'en' }];
}
function cwAdvance(p, lang, pre) {
  if (!p) { cwFinish(); return; }
  const last = CW.st.log[CW.st.log.length - 1], parts = [].concat(pre || []);
  if (!pre && last && last.passive && !last.skipped && last.end === CW.st.cur.start) parts.push(cwLine('timer', { n: Math.round(CW.st.dishes.find(d => d.id === last.id).cards[last.i].lo) }, lang));
  else if (!pre) parts.push(cwLine('ok', {}, lang));
  cwSpeak(parts.concat(cwCardParts(p, lang)));
  cwRender();
}
function cwAct(cmd, p = {}) {
  if (!CW.on || CW.phase !== 'live') return;
  const lang = cwLangOf(p), st = CW.st, now = cwNow();
  if (CW.confirmEnd && cmd !== 'yes') { CW.confirmEnd = false; if (cmd === 'no') { cwRender(); return; } }
  if (CW.paused && !['resume', 'next', 'end', 'yes', 'claude', 'question', 'status', 'left', 'help'].includes(cmd)) { cwSpeak([cwLine('pause', {}, lang)]); return; }
  switch (cmd) {
    case 'next':
      if (CW.paused) { cwResume(lang); break; }
      cwAdvance(CK.done(st, now), lang); break;               // during a wait: the pot was ready early
    case 'skip': cwAdvance(CK.done(st, now, true), lang, cwLine('skip', {}, lang)); break;
    case 'back': if (!st.log.length) { cwSpeak(cwCardParts(cwCurrent(), lang)); break; } cwAdvance(CK.back(st, now), lang, cwLine('back', {}, lang)); break;
    case 'repeat': cwSpeak(cwCardParts(cwCurrent(), lang)); break;
    case 'timer': cwAddTimer(p.mins, lang); break;
    case 'status': cwStatus(lang); break;
    case 'left': { const s = CK.standing(st, now, CW.planned); cwSpeak([cwLine('left', { n: s.left, at: cwClock(s.eta, lang) }, lang)]); break; }
    case 'preview': cwPreview(); break;
    case 'pause': cwPause(lang); break;
    case 'resume': cwResume(lang); break;
    case 'help': cwSpeak([cwLine('help', {}, lang)]); break;
    case 'end': CW.confirmEnd = true; cwSpeak([cwLine('end', {}, lang)]); cwRender(); break;
    case 'yes': if (CW.confirmEnd) { CW.confirmEnd = false; cwFinish(); } break;
    case 'no': break;
    case 'claude': cwClaude(p.text, lang); break;
    case 'question': cwAsk(p.text, lang); break;
    default: cwSpeak([cwLine('sorry', {}, lang)]);
  }
  cwSave();
}
function cwAddTimer(mins, lang) {
  if (!(mins > 0)) return;
  const c = cwCurrent(), title = c && c.dish ? c.dish.title : 'Timer';
  CW.timers.push({ id: 't' + Date.now(), title, end: cwNow() + mins, mins });
  cwSpeak([cwLine('timer', { n: mins }, lang)]); cwRender();
}
function cwStatus(lang) {
  const s = CK.standing(CW.st, cwNow(), CW.planned), c = cwCurrent(), kind = c && c.card ? c.card.kind : 'other';
  const key = s.diff <= -3 ? 'ahead' : s.diff >= 3 ? 'behind' : 'ontime';
  cwSpeak([cwLine(key, { n: Math.abs(s.diff), at: cwClock(s.eta, lang), tip: key === 'behind' ? (CK.TIPS[kind] || CK.TIPS.other) : '' }, lang)]);
}
function cwPreview() {
  const c = cwCurrent(); if (!c) return;
  const copy = JSON.parse(JSON.stringify(CW.st)), now = cwNow();
  const t = c.card ? now + Math.max(.5, c.card.est * CK.paceFor(CW.st, c.card.kind) - (now - CW.st.cur.start)) : c.until;
  const nx = CK.done(copy, t);
  cwSpeak([{ text: !nx ? 'After this, you’re done.' : nx.wait ? 'After this, a wait for ' + nx.dish.title + '.' : 'After this: ' + (CW.st.dishes.length > 1 ? nx.dish.title + ', ' : '') + nx.card.label + '.', lang: 'en' }]);
}
function cwPause(lang) { if (CW.paused) return; CW.paused = Date.now(); cwSpeak([cwLine('pause', {}, lang)]); cwRender(); }
function cwResume(lang) {
  if (!CW.paused) return;
  const ms = Date.now() - CW.paused; CW.pauseMs += ms; if (CW.st.cur) CW.st.cur.start += ms / 60000; CW.paused = 0;
  cwSpeak([cwLine('resume', {}, lang)].concat(cwCardParts(cwCurrent(), lang))); cwRender();
}

/* ---------- questions: Kitchen AI (free Gemini key) answers aloud; Claude opens with everything filled in ---------- */
function cwClaudeText(question) {
  const c = cwCurrent(), d = c && c.dish, src = d && CW.src.dishes.find(x => x.id === d.id);
  let ctx = '';
  try { ctx = (src && R[src.id] ? aiRecipeText(src.id, src.n) + '\n\n' : '') + aiPlanText() + '\n\nPANTRY\n' + aiPantry(); } catch (e) {}
  const where = c && c.card ? 'Right now I’m on this step' + (d ? ' of ' + d.title : '') + ': ' + c.card.text : '';
  const q = (question || 'Help me with this step.').trim();
  return ('I’m cooking right now from my Kitchen From Zero app (Bengaluru; I have a kitchen scale, so grams please). Keep the answer short enough to read at the stove. ' + q + (where ? '\n' + where : '') + '\n\n--- context from the app ---\n' + ctx).slice(0, 7000);
}
function cwOpenClaude(text) {
  try { copyText(text); } catch (e) {}
  const url = 'https://claude.ai/new?q=' + encodeURIComponent(text);
  if (APP && APP.openExternal) { try { APP.openExternal(url); return; } catch (e) {} }
  window.open(url, '_blank', 'noopener');
}
function cwClaude(text, lang) {
  const q = String(text || CW.pendingQ || '').replace(/^\s*(?:ok(?:ay)?|hey)?[\s,]*(?:please\s+)?(?:ask\s+)?(?:claude|cloud)\b[\s,:]*/i, '').trim();
  CW.pendingQ = ''; cwSpeak([cwLine('claude', {}, lang)]); cwRender();
  setTimeout(() => cwOpenClaude(cwClaudeText(q)), 900);
}
async function cwAsk(q, lang) {
  if (!aiKey()) { CW.pendingQ = q; cwSpeak([cwLine('nokey', {}, lang)]); cwRender(); return; }
  if (CW.busy) return;
  CW.busy = true; cwNote('Asking Kitchen AI…');
  try {
    const c = cwCurrent(), src = c && c.dish && CW.src.dishes.find(x => x.id === c.dish.id);
    const ctx = (src && R[src.id] ? aiRecipeText(src.id, src.n) + '\n\n' : '') + (c && c.card ? 'THE COOK IS ON THIS STEP: ' + c.card.text + '\n\n' : '');
    const out = aiJSON(await aiGenerate({ systemInstruction: { parts: [{ text: AI_RULES + '\nThe cook is at the stove with busy hands and will hear your answer read aloud: at most 3 short sentences, no lists, no markdown. Answer in the language of the question.' }] },
      contents: [{ role: 'user', parts: [{ text: ctx + 'QUESTION: ' + q }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 2048, responseMimeType: 'application/json', responseSchema: AI_SCHEMA } }));
    const ans = String(out.answer || '').replace(/[*#_`]/g, '').trim() + (out.caution ? ' ' + out.caution : '');
    CW.note = ''; cwSpeak([{ text: ans, lang: /[\u0C80-\u0CFF]/.test(ans) && CW.knVoice ? 'kn' : 'en' }]);
  } catch (e) { CW.pendingQ = q; cwNote(aiErrText(e)); }
  CW.busy = false; cwRender();
}

/* ---------- the clock: pot timers, your own timers, waiting, and where you stand ---------- */
function cwTick() {
  if (!CW.on || CW.phase !== 'live') return;
  const now = cwNow(), up = [];
  CW.st.dishes.forEach(d => { if (d.until != null && d.until <= now) { const k = d.id + '@' + d.until; if (!CW.announced[k]) { CW.announced[k] = 1; up.push({ title: d.title, at: d.until }); } } });
  CW.timers.forEach(t => { if (!t.rang && t.end <= now) { t.rang = true; up.push({ title: t.title, at: t.end }); } });
  const heard = up.filter(u => !(CW.hiddenAt && CW.t0 + u.at * 60000 >= CW.hiddenAt));      // the phone already rang for the rest
  const lines = heard.map(u => cwLine('timeup', { dish: u.title }, CW.lang));
  if (heard.length) { try { beep(); } catch (e) {} }
  const c = CW.st.cur;
  if (c && c.wait && c.until <= now && !CW.paused) { cwAdvance(CK.done(CW.st, now), CW.lang, lines); cwSave(); return; }
  if (lines.length) cwSpeak(lines);
  if (up.length) cwSave();
  cwRenderClock();
}
function cwPending() {
  const now = cwNow(), out = [], at = m => Math.round(CW.t0 + m * 60000);
  CW.st.dishes.forEach(d => { if (d.until != null && d.until > now) out.push({ id: 'cook:' + d.id, kind: 'timer', at: at(d.until), title: d.title, say: d.title + ': time’s up. Check it, and turn the flame off if it’s done.' }); });
  CW.timers.forEach(t => { if (!t.rang && t.end > now) out.push({ id: 'cook:' + t.id, kind: 'timer', at: at(t.end), title: t.title, say: t.title + ': your ' + t.mins + ' minute timer is done.' }); });
  return out;
}
document.addEventListener('visibilitychange', () => {
  if (!CW.on || CW.phase !== 'live') return;
  const n = cwNat();
  if (document.hidden) { CW.hiddenAt = Date.now(); if (n && n.cookTimer) cwPending().forEach(t => { try { n.cookTimer(JSON.stringify(t)); } catch (e) {} }); }
  else { if (n && n.cancelCookTimers) { try { n.cancelCookTimers(); } catch (e) {} } cwTick(); CW.hiddenAt = 0; }
});

/* ---------- start, save, resume, finish ---------- */
function cwOpen(src) {
  if (CW.on && CW.phase === 'live') { cwShow(); return; }
  if (!src || !src.dishes || !src.dishes.length) { cwNote(''); return; }
  CW.src = src; CW.phase = 'start'; CW.on = true; CW.ahead = {}; CW.sum = null; CW.heard = ''; CW.reply = ''; CW.note = ''; CW.timers = []; CW.announced = {};
  CW.st = CK.newSession(src.dishes, { pace: cwCfg().pace }); CW.planned = CK.simulate(CW.st, 0).end;
  CW.knVoice = cwHasKannada(); CW.lang = cwCfg().lang === 'kn' ? 'kn' : 'en';
  cwShow();
}
function cwStart() {
  CW.t0 = Date.now(); CW.pauseMs = 0; CW.paused = 0; CW.phase = 'live'; CW.st.start = 0;
  CW.st = CK.newSession(CW.src.dishes, { pace: cwCfg().pace }); CW.planned = CK.simulate(CW.st, 0).end;
  const p = CK.begin(CW.st, 0), cfg = cwCfg(), n = cwNat(), lang = cwLangOf();
  if (n && n.wave) { try { n.wave(!!cfg.wave); } catch (e) {} }
  if (APP && APP.keepAwake) { try { APP.keepAwake(true); } catch (e) {} }
  cwSpeak([{ text: 'Let’s cook. About ' + CK.hm(CW.planned) + ', done around ' + cwClock(CW.planned) + '.', lang: 'en' }].concat(cwCardParts(p, lang)));
  cwRender(); cwSave(); cwTickOn();
}
function cwTickOn() { clearInterval(CW.tick); CW.tick = setInterval(cwTick, 1000); }
function cwSave() {
  if (!CW.on || CW.phase !== 'live') return;
  try { localStorage.setItem(CW_KEY, JSON.stringify({ v: 1, src: CW.src, st: CW.st, t0: CW.t0, planned: CW.planned, timers: CW.timers, announced: CW.announced, paused: CW.paused, pauseMs: CW.pauseMs, lang: CW.lang })); } catch (e) {}
}
function cwResumeSaved() {
  let x = null; try { x = JSON.parse(localStorage.getItem(CW_KEY) || 'null'); } catch (e) {}
  if (!x || x.v !== 1 || !x.st || Date.now() - x.t0 > 6 * 3600e3) { try { localStorage.removeItem(CW_KEY); } catch (e) {} return; }
  Object.assign(CW, { on: true, phase: 'live', src: x.src, st: x.st, t0: x.t0, planned: x.planned, timers: x.timers || [], announced: x.announced || {}, paused: x.paused || 0, pauseMs: x.pauseMs || 0, lang: x.lang || 'en', sum: null });
  CW.knVoice = cwHasKannada();
  const n = cwNat(); if (n && n.cancelCookTimers) { try { n.cancelCookTimers(); } catch (e) {} }
  if (n && n.wave) { try { n.wave(!!cwCfg().wave); } catch (e) {} }
  cwTickOn(); cwShow();
}
function cwFinish() {
  const st = CW.st, now = cwNow();
  if (CW.paused) { CW.pauseMs += Date.now() - CW.paused; CW.paused = 0; }
  clearInterval(CW.tick); cwStopListen();
  const n = cwNat(); if (n) { try { n.cancelCookTimers && n.cancelCookTimers(); n.wave && n.wave(false); } catch (e) {} }
  const sum = CK.summary(st, Math.max(0, now - CW.pauseMs / 60000), CW.planned, id => (R[id] || {}).title || (id === 'prep' ? 'shared prep' : id));
  CW.sum = sum; CW.phase = 'end';
  try { localStorage.removeItem(CW_KEY); } catch (e) {}
  const cooked = st.dishes.filter(d => R[d.id] && d.i >= d.cards.length && st.log.some(l => l.id === d.id && !l.skipped)).map(d => d.id);
  if (st.log.some(l => !l.skipped)) {
    const ds = todayStr();
    cwSaveCfg((c, s) => {
      c.pace = sum.pace;
      c.runs = (Array.isArray(c.runs) ? c.runs : []).concat([{ at: new Date().toISOString().slice(0, 16), title: CW.src.title, dishes: st.dishes.map(d => d.id), mins: sum.mins, planned: sum.planned, steps: st.log.filter(l => !l.skipped).length, worst: sum.worst ? sum.worst.label : '' }]).slice(-30);
      cooked.forEach(id => { s.set.cooked = V.logAdd(s.set.cooked, ds, id, ds); if (!s.done['r-' + id]) s.done['r-' + id] = Math.floor(Date.now() / 1000); s.days[ds] = 1; });
    });
  }
  CW.cooked = cooked;
  cwSpeak([cwLine('alldone', {}, CW.lang), { text: sum.lines.slice(0, 3).join(' '), lang: 'en' }]);
  cwRender();
}
function cwClose() {
  const d = $('#cookdlg'); if (d && d.open) d.close();
}
function cwDiscard() {
  clearInterval(CW.tick); cwStopListen(); cwHush();
  const n = cwNat(); if (n) { try { n.cancelCookTimers && n.cancelCookTimers(); n.wave && n.wave(false); } catch (e) {} }
  try { localStorage.removeItem(CW_KEY); } catch (e) {}
  CW.on = false; CW.phase = 'start'; cwClose(); cwPill();
}

/* ---------- the screen ---------- */
function cwShow() {
  let d = $('#cookdlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'cookdlg'; d.className = 'cookdlg'; d.setAttribute('aria-labelledby', 'cook-title'); d.innerHTML = '<div class="dlg-in" id="cookw-in"></div>'; document.body.appendChild(d); d.addEventListener('close', cwOnClose); }
  cwRender();
  const rd = $('#dlg'); if (rd && rd.open) rd.close();           // from a recipe: cooking takes its place
  if (d.open && document.querySelector('dialog[open]:not(#cookdlg)')) { CW.reopen = true; d.close(); CW.reopen = false; }   // bring it on top
  if (!d.open) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  if (APP && APP.keepAwake) { try { APP.keepAwake(true); } catch (e) {} }
  cwPill();
}
function cwOnClose() {
  if (CW.reopen) return;
  if (CW.phase !== 'live') { CW.on = false; cwHush(); if (CW.phase === 'end') CW.phase = 'start'; }
  if (APP && APP.keepAwake && CW.phase !== 'live') { try { APP.keepAwake(false); } catch (e) {} }
  cwStopListen(); cwPill();
}
function cwPill() {
  let p = document.getElementById('cw-pill');
  const show = CW.on && CW.phase === 'live' && !($('#cookdlg') && $('#cookdlg').open);
  if (!show) { if (p) p.hidden = true; return; }
  if (!p) { p = document.createElement('button'); p.type = 'button'; p.id = 'cw-pill'; p.className = 'btn primary'; p.dataset.cw = 'show'; document.body.appendChild(p); }
  const c = cwCurrent();
  p.hidden = false; p.textContent = '🍳 Cooking: ' + (c ? (c.wait ? 'waiting for ' + c.dish.title : c.dish.title) : CW.src.title);
}
function cwNote(t) { CW.note = t; const el = $('#cw-note'); if (el) { el.textContent = t; el.hidden = !t; } }
function cwRenderReply() { const el = $('#cw-reply'); if (el) el.textContent = CW.reply; }
function cwRenderTalk() {
  const b = $('#cw-talk'); if (b) { b.setAttribute('aria-pressed', String(!!CW.listening)); b.textContent = CW.listening ? '● Listening… (tap to stop)' : '🎙 Talk'; }
  const h = $('#cw-heard'); if (h) h.textContent = CW.heard ? 'Heard: “' + CW.heard + '”' : '';
}
function cwTimersHTML() {
  const now = cwNow(), list = [];
  CW.st.dishes.forEach(d => { if (d.until != null && (d.until > now || (d.i < d.cards.length && now - d.until < 30))) list.push({ t: d.title, left: d.until - now }); });
  CW.timers.forEach(t => { if (t.end > now || !t.rang || now - t.end < 2) list.push({ t: t.title + ' · ' + t.mins + ' min', left: t.end - now, id: t.id }); });
  return list.map(x => '<span class="cw-t' + (x.left <= 0 ? ' ring' : '') + '">' + esc(x.t) + ' · ' + (x.left > 0 ? cwMMSS(x.left) : 'done') + (x.id ? ' <button type="button" class="linkish" data-cw-tstop="' + esc(x.id) + '" aria-label="Stop timer">×</button>' : '') + '</span>').join('');
}
function cwPaceHTML() {
  const s = CK.standing(CW.st, cwNow(), CW.planned), tone = s.diff >= 3 ? 'late' : s.diff <= -3 ? 'ahead' : 'ok';
  const word = s.diff >= 3 ? s.diff + ' min behind' : s.diff <= -3 ? (-s.diff) + ' min ahead' : 'On plan';
  return '<span class="cw-pace" data-tone="' + tone + '">' + esc(word) + ' · done ~' + esc(cwClock(s.eta)) + ' · ' + esc(CK.hm(Math.max(0, cwNow()))) + ' in · step ' + Math.min(s.total, s.done + 1) + ' of ' + s.total + '</span>';
}
function cwRenderClock() {
  const t = $('#cw-timers'); if (t) t.innerHTML = cwTimersHTML();
  const p = $('#cw-pacebox'); if (p && Date.now() % 10000 < 1100) p.innerHTML = cwPaceHTML();
  const c = cwCurrent(), w = $('#cw-waitleft'); if (w && c && c.wait) w.textContent = cwMMSS(c.until - cwNow());
  cwPill();
}
function cwCardHTML() {
  const c = cwCurrent();
  if (!c) return '<div class="cw-card"><h3 class="cw-label">All done</h3></div>';
  if (c.wait) return '<div class="cw-card wait"><p class="cw-dish">Waiting</p><h3 class="cw-label">' + esc(c.dish.title) + ': <span id="cw-waitleft">' + cwMMSS(c.until - cwNow()) + '</span> to go</h3><p class="cw-text">Meanwhile: ' + esc(CK.filler(CW.st.log.length)) + '. It moves on by itself when the time is up.</p></div>';
  const card = c.card, src = CW.src.dishes.find(x => x.id === c.dish.id), raw = card.ready ? card.text : (src && src.steps[card.step]) || card.text;
  const m = String(raw).match(/^([^.]{2,48}\.)\s+([\s\S]*)$/);
  const body = esc(card.ready ? card.text.replace(/^Get these ready for [^:]+:\s*/, '') : m ? m[2] : raw).replace(/\uE000/g, '<b class="amt">').replace(/\uE001/g, '</b>');
  const n = c.dish.cards.length, k = card.passive ? 1 : CK.paceFor(CW.st, card.kind);
  const meta = card.passive ? 'Cooks by itself: I’ll time ' + Math.round(card.lo) + ' minutes from when you say done.' : 'About ' + Math.max(1, Math.round(card.est * k)) + ' min' + (Math.abs(k - 1) >= .1 ? ' at your pace (×' + (Math.round(k * 10) / 10) + ')' : '') + '.';
  return '<div class="cw-card"><p class="cw-dish">' + esc(c.dish.title) + ' · ' + (CW.st.cur.i + 1) + ' of ' + n + '</p><h3 class="cw-label">' + esc(card.label) + '</h3><p class="cw-text">' + body + '</p>' +
    (card.alt ? '<p class="cw-meta"><b>Or:</b> ' + esc(card.alt) + '</p>' : '') + '<p class="cw-meta">' + esc(meta) + '</p></div>';
}
function cwRender() {
  const box = $('#cookw-in'); if (!box || !CW.src) return;
  const top = '<div class="dlg-top"><h2 id="cook-title">Cook with me</h2><button class="close" type="button" data-cw="close" aria-label="Close">×</button></div>';
  const cfg = cwCfg(), seg = (k, v, label) => '<button type="button" data-cw-set="' + k + ':' + v + '" aria-pressed="' + (String(cfg[k]) === String(v)) + '">' + label + '</button>';
  if (CW.phase === 'start') {
    const ahead = CW.st.dishes.flatMap(d => d.ahead.map(a => ({ d, a })));
    const runs = cfg.runs.slice(-3).reverse();
    box.innerHTML = top + '<p class="dlg-sub">' + esc(CW.src.title) + ': about ' + esc(CK.hm(CW.planned)) + (Object.keys(cfg.pace).length ? ' at your pace' : '') + ', if you start now done by ' + esc(new Date(Date.now() + CW.planned * 60000).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })) + '.</p>' +
      '<ul class="plain cw-dishes">' + CW.st.dishes.map(d => { const s = CW.src.dishes.find(x => x.id === d.id); return '<li><b>' + esc(d.title) + '</b>' + (s && s.n && R[d.id] ? ' · ' + esc(String(Math.round(s.n * 100) / 100)) + (s.n === 1 ? ' serving' : ' servings') : '') + ' · ' + d.cards.length + ' steps</li>'; }).join('') + '</ul>' +
      (ahead.length ? '<div class="adv"><h3>Done ahead?</h3>' + ahead.map((x, i) => '<label class="toggle"><input type="checkbox" data-cw-ahead="' + i + '"' + (CW.ahead[i] ? ' checked' : '') + '> ' + esc(x.a) + ' <span class="small">(' + esc(x.d.title) + ')</span></label>').join('') +
        (ahead.some((x, i) => !CW.ahead[i]) ? '<p class="small warn-line">Not done? Swap that dish on Today, or use the recipe’s quick fix if it has one, before you start.</p>' : '') + '</div>' : '') +
      '<div class="f"><b>I’ll speak</b><div class="seg" role="group" aria-label="Language">' + seg('lang', 'mix', 'English + ಕನ್ನಡ') + seg('lang', 'en', 'English') + seg('lang', 'kn', 'ಕನ್ನಡ') + '</div>' +
      (cfg.lang !== 'en' && !CW.knVoice ? '<span class="small">This phone has no Kannada voice, so replies are in English. Commands in Kannada still work. To add one: Android Settings → Text-to-speech → Google → Install voice data → Kannada.</span>' : '') + '</div>' +
      '<label class="toggle"><input type="checkbox" data-cw-tog="voice"' + (cfg.voice ? ' checked' : '') + '> Read steps and replies aloud</label>' +
      (cwNat() && cwNat().wave ? '<label class="toggle"><input type="checkbox" data-cw-tog="wave"' + (cfg.wave ? ' checked' : '') + '> Wave a hand over the phone to talk (no touching it with messy hands)</label>' : '') +
      (!cwNat() && (window.SpeechRecognition || window.webkitSpeechRecognition) ? '<label class="toggle"><input type="checkbox" data-cw-tog="keep"' + (cfg.keep ? ' checked' : '') + '> Keep listening (no need to tap Talk)</label>' : '') +
      '<details class="recipe-details"><summary>What you can say</summary><p class="small">Next or done (ಮುಂದೆ, ಆಯ್ತು) · back (ಹಿಂದೆ) · repeat (ಮತ್ತೆ ಹೇಳಿ) · skip · pause / resume · timer 5 minutes (ಐದು ನಿಮಿಷ ಟೈಮರ್) · what’s next · how am I doing (ಹೇಗಿದೆ) · how long (ಎಷ್ಟು ಟೈಮ್) · ask Claude … · end. Anything else is a question: Kitchen AI answers it aloud if you’ve added the free Gemini key, or say “ask Claude” to open Claude with the step and recipe filled in.</p>' +
      '<p class="small">Each step is timed, so the next plan uses your own pace. Pots that cook by themselves go on first, and you chop while they cook.</p></details>' +
      (runs.length ? '<p class="small">Last times: ' + runs.map(r => esc(r.title) + ' ' + esc(CK.hm(r.mins)) + ' (planned ' + esc(CK.hm(r.planned)) + ')').join(' · ') + '</p>' : '') +
      '<div class="toolbar"><button type="button" class="btn primary" data-cw="start">Start cooking</button></div>';
    return;
  }
  if (CW.phase === 'end') {
    const s = CW.sum;
    box.innerHTML = top + '<p class="dlg-sub">' + esc(CW.src.title) + '</p><div class="cw-card"><h3 class="cw-label">How it went</h3><ul class="plain cw-sum">' + s.lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></div>' +
      ((CW.cooked || []).length ? '<p class="small">Marked as cooked today for the no-repeat rule: ' + esc(CW.cooked.map(id => R[id].title).join(', ')) + '.</p>' : '') +
      '<div class="toolbar"><button type="button" class="btn" data-cw="claude-review">Ask Claude how to be quicker</button><button type="button" class="btn primary" data-cw="close">Close</button></div><p class="cw-reply" id="cw-reply" aria-live="polite"></p>';
    return;
  }
  const c = cwCurrent();
  box.innerHTML = top + '<div id="cw-pacebox">' + cwPaceHTML() + '</div>' + cwCardHTML() +
    '<div class="cw-timers" id="cw-timers" aria-live="off">' + cwTimersHTML() + '</div>' +
    (CW.paused ? '<p class="banner">Paused. Pots keep cooking; their timers keep running.</p>' : '') +
    (CW.confirmEnd ? '<p class="banner">End the session? <button type="button" class="btn sm primary" data-cw="end-yes">Yes, end it</button> <button type="button" class="btn sm" data-cw="end-no">No</button></p>' : '') +
    '<div class="cw-ctrl"><button type="button" class="btn" data-cw="back">◀ Back</button><button type="button" class="btn" data-cw="repeat">↻ Again</button><button type="button" class="btn primary" data-cw="next">' + (c && c.wait ? 'Ready early ▶' : c && c.card && c.card.passive ? 'It’s on ▶' : 'Done ▶') + '</button></div>' +
    '<div class="cw-talk"><button type="button" class="btn" id="cw-talk" data-cw="talk" aria-pressed="false">🎙 Talk</button><span class="cw-heard" id="cw-heard"></span></div>' +
    '<p class="cw-reply" id="cw-reply" aria-live="polite"></p><p class="small" id="cw-note" aria-live="polite"' + (CW.note ? '' : ' hidden') + '>' + esc(CW.note) + '</p>' +
    (CW.pendingQ ? '<p class="small">“' + esc(CW.pendingQ) + '” <button type="button" class="btn sm" data-cw="claude">Ask Claude this</button></p>' : '') +
    '<div class="toolbar"><button type="button" class="btn sm" data-cw="t5">+ 5 min timer</button><button type="button" class="btn sm" data-cw="status">How am I doing?</button><button type="button" class="btn sm" data-cw="skip">Skip step</button><button type="button" class="btn sm" data-cw="' + (CW.paused ? 'resume' : 'pause') + '">' + (CW.paused ? 'Resume' : 'Pause') + '</button><button type="button" class="btn sm" data-cw="claude">Ask Claude</button><button type="button" class="btn sm" data-cw="end">End</button></div>';
  cwRenderTalk(); cwRenderReply(); cwPill();
}
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-cw],[data-cw-set],[data-cw-tstop],[data-cookwith-recipe],[data-cookwith-sess],[data-cookwith-batch]'); if (!el) return;
  if (el.dataset.cookwithRecipe) { cwOpen(cwFromRecipe(el.dataset.cookwithRecipe)); return; }
  if (el.dataset.cookwithSess) { const [ds, si] = el.dataset.cookwithSess.split('|'); cwOpen(cwFromSession(ds, +si)); return; }
  if (el.dataset.cookwithBatch) { const [ds, at] = el.dataset.cookwithBatch.split('|'); cwOpen(cwFromBatch(ds, at)); return; }
  if (el.dataset.cwSet) { const [k, v] = el.dataset.cwSet.split(':'); cwSaveCfg(c => { c[k] = v; }); if (k === 'lang') CW.lang = v === 'kn' ? 'kn' : 'en'; cwRender(); return; }
  if (el.dataset.cwTstop) { CW.timers = CW.timers.filter(t => t.id !== el.dataset.cwTstop); cwSave(); cwRenderClock(); return; }
  const a = el.dataset.cw, lang = cwLangOf();
  if (a === 'show') { cwShow(); return; }
  if (a === 'close') { cwClose(); return; }
  if (a === 'start') { cwStart(); return; }
  if (a === 'talk') { cwListen(); return; }
  if (a === 'end-yes') { CW.confirmEnd = false; cwFinish(); return; }
  if (a === 'end-no') { CW.confirmEnd = false; cwRender(); return; }
  if (a === 'claude-review') { const s = CW.sum; cwOpenClaude('I just cooked ' + CW.src.title + ' (' + CW.src.dishes.map(d => d.title).join(', ') + ') with my Kitchen From Zero app, one cook, 4 burners, 3 L and 5 L pressure cookers, air fryer, pull-cord chopper. How it went:\n' + s.lines.join('\n') + '\nStep times (actual vs estimate, minutes):\n' + CW.st.log.map(l => '- ' + l.label + ': ' + l.mins + ' vs ' + l.est + (l.skipped ? ' (skipped)' : '')).join('\n') + '\nGive me 3 specific changes to be quicker next time.'); return; }
  if (a === 't5') { cwAct('timer', { mins: 5, lang }); return; }
  if (CW.phase === 'live') cwAct(a, { lang });
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset) return;
  if (t.dataset.cwTog) { const k = t.dataset.cwTog, v = t.checked; cwSaveCfg(c => { c[k] = v; }); return; }
  if (t.dataset.cwAhead != null) { CW.ahead[t.dataset.cwAhead] = t.checked; cwRender(); }
});
/* #cookalong=id*servings,id*servings&title=…&prep=step|step&end=step|step : a session put together by hand (a
   prep night, say). prep steps run alongside the dishes; end steps (dinner, boxing up) come after everything else.
   Steps read "Title (N min). What to do." */
function cwFromLink(h) {
  const q = new URLSearchParams(h), list = (q.get('cookalong') || '').split(',').map(x => x.trim()).filter(Boolean);
  const dishes = list.map(x => { const [id, n] = x.split('*'); return R[id] ? cwDish(id, +n > 0 ? +n : 1) : null; }).filter(Boolean);
  const steps = k => (q.get(k) || '').split('|').map(x => x.trim()).filter(Boolean);
  if (steps('prep').length) dishes.unshift({ id: 'prep', n: 1, title: 'Prep for the next days', ready: [], steps: steps('prep') });
  if (steps('end').length) dishes.push({ id: 'end', n: 1, title: q.get('endtitle') || 'To finish', ready: [], steps: steps('end'), last: true });
  return dishes.length ? { title: q.get('title') || 'Cooking session', dishes } : null;
}
function cwOpenHash(h) { const s = typeof h === 'string' && h.indexOf('cookalong=') === 0 ? cwFromLink(h) : cwFromNow(); if (s) cwOpen(s); else { selectTab('today', false); } }
window.cwOpenHash = cwOpenHash;
setTimeout(() => { try { if (!CW.on) cwResumeSaved(); } catch (e) {} }, 600);
