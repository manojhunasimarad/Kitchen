/* ---------- Cookbook library: about 2,000 recipes from your six cookbooks ----------
   The website only carries an index (title, Indian name, book, chapter, pages, servings). The full recipes and
   their photos come from your own zip files: "Add my recipes" reads them on this device and keeps them in the
   browser's storage (IndexedDB). Nothing is uploaded, and nothing from the zips is ever put on the website. */
const LIB = D.library || { books: [], types: {}, recipes: [] };
const LIBR = {}; LIB.recipes.forEach(r => { LIBR[r.id] = r; });
const LIBB = {}; LIB.books.forEach(b => { LIBB[b.code] = b; });
const LIB_DIET = { veg: "Veg", egg: "Egg", nonveg: "Non-veg" };
let libLimit = 60, libFull = null, libCounts = null, libMsg = "", libBusy = false, libOpenId = null, libHay = null, libRefs = null;
const libUrls = [];

function libDb(mode, store, fn) {
  return new Promise((res, rej) => {
    const o = indexedDB.open("kfz-library", 1);
    o.onupgradeneeded = () => { ["recipes", "img", "ref"].forEach(n => { if (!o.result.objectStoreNames.contains(n)) o.result.createObjectStore(n); }); };
    o.onerror = () => rej(o.error);
    o.onsuccess = () => {
      const db = o.result, tx = db.transaction(store, mode), st = tx.objectStore(store); const q = fn(st);
      tx.oncomplete = () => { db.close(); res(q && q.result); }; tx.onerror = () => { db.close(); rej(tx.error); }; tx.onabort = () => { db.close(); rej(tx.error || new Error("Storage full or blocked")); };
    };
  });
}
async function libPutMany(store, pairs) { if (pairs.length) await libDb("readwrite", store, st => { pairs.forEach(([k, v]) => st.put(v, k)); }); }

async function libCheck(force) {
  if (libCounts && !force) return;
  try {
    const [r, i, f] = await Promise.all(["recipes", "img", "ref"].map(s => libDb("readonly", s, st => st.count())));
    libCounts = { recipes: r || 0, img: i || 0, ref: f || 0 };
    if (libCounts.recipes && !libFull) {
      const keys = await libDb("readonly", "recipes", st => st.getAllKeys()), vals = await libDb("readonly", "recipes", st => st.getAll());
      libFull = {}; keys.forEach((k, n) => { libFull[k] = vals[n]; }); libHay = null;
    }
  } catch (e) { libCounts = { recipes: 0, img: 0, ref: 0, err: 1 }; libMsg = "This browser can't keep files, so full recipes can't be stored here."; }
  if (currentTab === "lib") renderLib();
}

/* --- a small zip reader that works on the File itself, one entry at a time, so a 200 MB zip never sits in memory --- */
async function zipList(file) {
  const tailLen = Math.min(file.size, 65557), tail = new DataView(await file.slice(file.size - tailLen).arrayBuffer());
  let e = -1; for (let i = tailLen - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error(file.name + " is not a zip file.");
  let count = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), off = tail.getUint32(e + 16, true);
  if (off === 0xffffffff || count === 0xffff) {  // zip64
    const loc = e - 20; if (loc >= 0 && tail.getUint32(loc, true) === 0x07064b50) {
      const z64 = Number(tail.getBigUint64(loc + 8, true)), rec = new DataView(await file.slice(z64, z64 + 56).arrayBuffer());
      count = Number(rec.getBigUint64(32, true)); size = Number(rec.getBigUint64(40, true)); off = Number(rec.getBigUint64(48, true));
    }
  }
  const cd = new DataView(await file.slice(off, off + size).arrayBuffer()), dec = new TextDecoder(), out = [];
  for (let p = 0, n = 0; n < count && p + 46 <= cd.byteLength; n++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const method = cd.getUint16(p + 10, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true);
    let csize = cd.getUint32(p + 20, true), local = cd.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nl));
    if (csize === 0xffffffff || local === 0xffffffff) {  // zip64 extra field
      let q = p + 46 + nl; const end = q + xl;
      while (q + 4 <= end) {
        const id = cd.getUint16(q, true), len = cd.getUint16(q + 2, true);
        if (id === 1) { let r = q + 4; if (cd.getUint32(p + 24, true) === 0xffffffff) r += 8; if (csize === 0xffffffff) { csize = Number(cd.getBigUint64(r, true)); r += 8; } if (local === 0xffffffff) local = Number(cd.getBigUint64(r, true)); }
        q += 4 + len;
      }
    }
    if (!name.endsWith("/")) out.push({ name, method, csize, local });
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function zipBlob(file, ent, type) {
  const h = new DataView(await file.slice(ent.local, ent.local + 30).arrayBuffer());
  const start = ent.local + 30 + h.getUint16(26, true) + h.getUint16(28, true);
  const raw = file.slice(start, start + ent.csize);
  if (ent.method === 0) return new Blob([await raw.arrayBuffer()], { type: type || "" });
  if (ent.method === 8 && typeof DecompressionStream === "function") return new Blob([await new Response(raw.stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()], { type: type || "" });
  throw new Error("Can't read " + ent.name + " (compression " + ent.method + ").");
}
const zipText = async (file, ent) => (await zipBlob(file, ent)).text();

// only what the recipe view needs
function libSlim(r) {
  return { title: r.title, alt: r.alt_names || [], serves: r.serves || "", origin: r.origin || "", prep: r.prep_time || "", cook: r.cook_time || "",
    desc: r.description || [], ing: (r.ingredients || []).map(g => ({ g: g.group || "", items: g.items || [] })), method: r.method || [], notes: r.notes || [],
    images: r.images || [], ocr: !!r.ocr, path: r.path || "" };
}
async function libImport(files) {
  files = [...(files || [])]; if (!files.length || libBusy) return;
  libBusy = true; let ni = 0, nf = 0; const got = new Set();
  const nrOf = () => [...got].filter(id => LIBR[id]).length;
  const say = m => { libMsg = m; if (currentTab === "lib") { const el = $("#lib-msg"); if (el) el.textContent = m; else renderLib(); } };
  try {
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
    for (const file of files) {
      say("Opening " + file.name + "…");
      const ents = await zipList(file);
      const all = ents.find(x => /(^|\/)all_recipes\.json$/.test(x.name));
      if (all) {
        say("Reading recipes from " + file.name + "…");
        const list = JSON.parse(await zipText(file, all)), pairs = [];
        list.forEach(r => { if (r && r.id) { pairs.push([r.id, libSlim(r)]); got.add(r.id); } });
        for (let i = 0; i < pairs.length; i += 300) await libPutMany("recipes", pairs.slice(i, i + 300));
      } else {  // a recipes/veg or recipes/nonveg zip: read each recipe.json
        let have = new Set(); try { have = new Set(await libDb("readonly", "recipes", st => st.getAllKeys())); } catch (e) {}
        const rj = ents.filter(x => /(^|\/)recipes\/(veg|nonveg)\/[^/]+\/[^/]+\/recipe\.json$/.test(x.name));
        for (let i = 0; i < rj.length; i += 100) {
          const pairs = [];
          for (const x of rj.slice(i, i + 100)) { try { const r = JSON.parse(await zipText(file, x)); if (r.id && !have.has(r.id) && !got.has(r.id)) { pairs.push([r.id, libSlim(r)]); got.add(r.id); } } catch (e) {} }
          await libPutMany("recipes", pairs); say("Recipes from " + file.name + ": " + got.size + "…");
        }
      }
      const imgs = ents.filter(x => /(^|\/)recipes\/((?:veg|nonveg)\/[^/]+\/[^/]+\/images\/[^/]+\.(jpe?g|png|webp))$/i.test(x.name));
      for (let i = 0; i < imgs.length; i += 25) {
        const pairs = [];
        for (const x of imgs.slice(i, i + 25)) {
          const key = x.name.replace(/^.*?recipes\//, ""), ext = key.split(".").pop().toLowerCase();
          pairs.push([key, await zipBlob(file, x, ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg")]);
        }
        await libPutMany("img", pairs); ni += pairs.length;
        if (i % 200 === 0) say("Photos from " + file.name + ": " + ni + " of " + imgs.length + "…");
      }
      const refs = ents.filter(x => /(^|\/)reference\/[^/]+\/[^/]+\.md$/.test(x.name)), rp = [];
      for (const x of refs) rp.push([x.name.replace(/^.*?reference\//, ""), await zipText(file, x)]);
      await libPutMany("ref", rp); nf += rp.length;
    }
    const nr = nrOf();
    libMsg = "Added " + [nr && nr + " recipes", ni && ni + " photos", nf && nf + " book notes"].filter(Boolean).join(", ") + " to this device." +
      (nr && !ni ? " Add the veg and non-veg zips too if you want the photos." : "") + (ni && !nr && !(libCounts && libCounts.recipes) ? " Add Indian_Recipes_3_index_and_reference.zip for the full text." : "");
    libFull = null; libHay = null; libRefs = null; libCounts = null;
  } catch (e) {
    libMsg = "Stopped: " + (e && e.message ? e.message : e) + (got.size || ni ? " (what was read so far is kept; add the file again to finish)." : "");
    libFull = null; libCounts = null;
  }
  libBusy = false; await libCheck(true);
}
async function libRemove() {
  if (!confirm("Remove the full recipes and photos from this device? The index, Want to try and Cooked stay.")) return;
  try { for (const s of ["recipes", "img", "ref"]) await libDb("readwrite", s, st => st.clear()); } catch (e) {}
  libFull = null; libHay = null; libRefs = null; libCounts = null; libMsg = "Removed from this device."; libCheck(true);
}

function libState() { const b = (S.set.lib && typeof S.set.lib === "object") ? S.set.lib : {}; return { want: b.want || {}, cooked: b.cooked || {} }; }
function libToggle(what, id) {
  apply(s => {
    const b = s.set.lib = (s.set.lib && typeof s.set.lib === "object") ? s.set.lib : {};
    const m = b[what] = b[what] || {};
    if (m[id]) delete m[id]; else m[id] = what === "cooked" ? todayStr() : now();
    if (what === "cooked" && m[id] && b.want) delete b.want[id];
  });
  if (libOpenId === id && $("#libdlg").open) libFoot();
}
const libPages = r => r.pg ? (r.pg[1] > r.pg[0] ? "pp. " + r.pg[0] + "–" + r.pg[1] : "p. " + r.pg[0]) : "";
function libAsk(r) {
  const f = libFull && libFull[r.id], b = LIBB[r.b];
  let txt = "I'm cooking \"" + r.t + "\"" + (r.alt ? " (" + r.alt.join(", ") + ")" : "") + " from my copy of " + b.title + " by " + b.author + ", " + libPages(r) + ".";
  if (f) {
    const body = "\n\nIngredients:\n" + f.ing.map(g => (g.g ? g.g + ":\n" : "") + g.items.map(i => "- " + i).join("\n")).join("\n") + "\n\nMethod:\n" + f.method.map((m, i) => (i + 1) + ". " + m).join("\n");
    txt += body.length < 5500 ? body : " I'll paste the recipe.";
  } else txt += " I'll paste or describe the recipe.";
  txt += "\n\nHelp me cook it in my Bengaluru kitchen: gas stove, pressure cooker, air fryer, no oven. Give grams, flame, minutes and doneness cues, Indian names for foreign ingredients, and what I can prep ahead." +
    (r.ocr ? " The text was read by OCR, so fractions may be wrong; flag anything that looks off." : "");
  return "https://claude.ai/new?q=" + encodeURIComponent(txt);
}
function libHaystack(id) {
  if (!libHay) libHay = {};
  if (libHay[id] == null) {
    const r = LIBR[id], f = libFull && libFull[id], b = LIBB[r.b];
    libHay[id] = [r.t, (r.alt || []).join(" "), r.ch, r.or, b.title, b.author, LIB.types[r.ty], f ? f.ing.map(g => g.items.join(" ")).join(" ") : ""].join(" ").toLowerCase();
  }
  return libHay[id];
}
function libHeadHTML(st) {
  const c = libCounts, have = c && c.recipes;
  const pick = '<label class="btn sm' + (have ? "" : " primary") + '">' + (have ? "Add more zips" : "Add my recipes") +
    '<input type="file" id="lib-file" accept=".zip,application/zip" multiple hidden' + (libBusy ? " disabled" : "") + "></label>";
  return "<b>" + LIB.recipes.length + " recipes from your six cookbooks</b>" +
    '<br><span class="small">' + LIB.books.map(b => esc(b.title) + " (" + b.n + ")").join(" · ") + ". Beef and pork dishes are left out; lamb works with mutton.</span>" +
    '<br><span class="small">' + Object.keys(st.want).filter(id => LIBR[id]).length + " want to try · " + Object.keys(st.cooked).filter(id => LIBR[id]).length + " cooked</span>" +
    '<div class="b3-copy">' + (c === null ? '<span class="small">Checking this device…</span>' : have
      ? "<b>Full recipes are on this device</b> (" + (libFull ? Object.keys(libFull).filter(id => LIBR[id]).length : c.recipes) + " recipes, " + c.img + " photos). Tap <b>Open</b> on any dish; it works offline."
      : "<b>Cook from the full recipes inside the app.</b> Pick <i>Indian_Recipes_3_index_and_reference.zip</i> (the text) and, for photos, the veg and non-veg zips. They're read on this device and never uploaded or put on the website.") +
      '<div class="toolbar">' + pick + (have ? '<button type="button" class="btn sm" id="lib-rm">Remove from this device</button>' : "") +
      '<span class="small" id="lib-msg" aria-live="polite">' + esc(libMsg) + "</span></div></div>";
}
function renderLib() {
  libCheck();
  const st = libState();
  $("#lib-head").innerHTML = libHeadHTML(st);
  const bk = $("#lib-book"), ty = $("#lib-type");
  if (!bk.options.length) bk.innerHTML = '<option value="">All books</option>' + LIB.books.map(b => '<option value="' + b.code + '">' + esc(b.title) + "</option>").join("");
  if (!ty.options.length) ty.innerHTML = '<option value="">All dish types</option>' + Object.entries(LIB.types).map(([k, v]) => '<option value="' + k + '">' + esc(v) + "</option>").join("");
  const q = $("#lib-q").value.trim().toLowerCase(), bv = bk.value, tv = ty.value, diet = $("#lib-diet").value, show = $("#lib-show").value;
  const noOven = $("#lib-oven").checked && !!libFull, words = q ? q.split(/\s+/) : [];
  let list = LIB.recipes.filter(r => {
    if (bv && r.b !== bv) return false;
    if (tv && r.ty !== tv) return false;
    if (diet && r.d !== diet) return false;
    if (show === "want" && !st.want[r.id]) return false;
    if (show === "cooked" && !st.cooked[r.id]) return false;
    if (show === "new" && st.cooked[r.id]) return false;
    if (show === "photo" && !r.img) return false;
    if (noOven) { const f = libFull[r.id]; if (f && /\b(oven|grill|griddle pan under)\b/i.test(f.method.join(" "))) return false; }
    if (words.length) { const h = libHaystack(r.id); if (!words.every(w => h.includes(w))) return false; }
    return true;
  });
  if (show === "want") list = list.slice().sort((a, b) => st.want[b.id] - st.want[a.id]);
  $("#lib-count").textContent = list.length + " of " + LIB.recipes.length + " recipes" + (words.length && !libFull ? " · add your recipes to search ingredients too" : "");
  $("#lib-oven-wrap").hidden = !libFull;
  $("#lib-rows").innerHTML = list.slice(0, libLimit).map(r => {
    const done = st.cooked[r.id], want = st.want[r.id], b = LIBB[r.b];
    return '<li class="row' + (done ? " done" : "") + '"><span class="lbl"><span class="plain"><b>' + esc(r.t) + "</b>" + (r.alt ? ' <i class="small">' + esc(r.alt.join(" · ")) + "</i>" : "") + "</span>" +
      '<span class="sm">' + esc(b.title) + " · " + esc(LIB.types[r.ty]) + " · " + LIB_DIET[r.d] + (r.sv ? " · " + esc(r.sv) : "") + (r.or ? " · " + esc(r.or.replace(/[\s:;,.]+$/, "")) : "") + (done ? " · cooked " + esc(done) : "") + "</span>" +
      (r.tm ? '<span class="sm">' + esc(r.tm) + "</span>" : "") +
      '</span><span class="meta"><span class="chip">' + libPages(r) + "</span>" + (r.img ? '<span class="chip">Photo</span>' : "") +
      (libFull && libFull[r.id] ? '<button type="button" class="chip p" data-libopen="' + esc(r.id) + '">Open</button>' : "") +
      '<button type="button" class="chip' + (want ? " on" : "") + '" data-lib="want|' + esc(r.id) + '" aria-pressed="' + !!want + '">' + (want ? "★ Want to try" : "☆ Want to try") + "</button>" +
      '<button type="button" class="chip' + (done ? " on" : "") + '" data-lib="cooked|' + esc(r.id) + '" aria-pressed="' + !!done + '">' + (done ? "✓ Cooked" : "Cooked it") + "</button>" +
      '<a class="chip" href="' + libAsk(r) + '" target="_blank" rel="noopener">Ask Claude</a></span></li>';
  }).join("") + (list.length > libLimit ? '<li class="row"><button type="button" class="btn" id="lib-more">Show more (' + (list.length - libLimit) + " left)</button></li>" : "") ||
    '<li class="empty">No recipe matches. Clear a filter or the search.</li>';
  libRefsHTML();
}
async function libRefsHTML() {
  const box = $("#lib-refs"); if (!box) return;
  if (!libCounts || !libCounts.ref) { $("#lib-refs-wrap").hidden = true; return; }
  $("#lib-refs-wrap").hidden = false;
  if (!libRefs) { try { const k = await libDb("readonly", "ref", st => st.getAllKeys()); libRefs = (k || []).sort(); } catch (e) { libRefs = []; } }
  if (box.dataset.n == libRefs.length) return;
  box.dataset.n = libRefs.length;
  const groups = {}; libRefs.forEach(k => { const [book] = k.split("/"); (groups[book] = groups[book] || []).push(k); });
  const bookName = slug => { const b = LIB.books.find(x => slug.startsWith(x.code)); return b ? b.title : slug; };
  box.innerHTML = Object.entries(groups).map(([g, ks]) => '<p class="small"><b>' + esc(bookName(g)) + "</b><br>" +
    ks.map(k => '<button type="button" class="linkish" data-libref="' + esc(k) + '">' + esc(k.split("/").pop().replace(/^\d+-/, "").replace(/\.md$/, "").replace(/-/g, " ")) + "</button>").join(" · ") + "</p>").join("");
}
function libMd(t) {  // the book notes are plain markdown: headings, lists and paragraphs
  return t.split(/\n{2,}/).map(p => {
    p = p.trim(); if (!p) return "";
    const h = p.match(/^(#{1,4})\s+(.*)$/s); if (h) return "<h3>" + esc(h[2]) + "</h3>";
    if (/^[-*]\s/.test(p)) return '<ul class="plain">' + p.split(/\n(?=[-*]\s)/).map(l => "<li>" + esc(l.replace(/^[-*]\s+/, "")) + "</li>").join("") + "</ul>";
    return "<p>" + esc(p).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, " ") + "</p>";
  }).join("");
}
async function libShowRef(k) {
  const t = await libDb("readonly", "ref", st => st.get(k)); libOpenId = null;
  $("#lib-in").innerHTML = '<div class="dlg-top"><h2 id="lib-title">' + esc(k.split("/").pop().replace(/^\d+-/, "").replace(/\.md$/, "").replace(/-/g, " ")) + '</h2><button class="close" type="button" data-close="libdlg" aria-label="Close">×</button></div><div class="lib-ref">' + libMd(t || "") + "</div>";
  libShow();
}
function libShow() { const d = $("#libdlg"); if (!d.open) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); } d.scrollTop = 0; }
async function libOpen(id) {
  const r = LIBR[id], f = libFull && libFull[id]; if (!r || !f) return;
  libOpenId = id; const b = LIBB[r.b];
  libUrls.splice(0).forEach(u => URL.revokeObjectURL(u));
  const sec = (title, body) => body ? '<section class="sec"><h3>' + title + "</h3>" + body + "</section>" : "";
  const facts = [["Serves", f.serves], ["Prep", f.prep], ["Cook", f.cook], ["From", f.origin]].filter(x => x[1]);
  $("#lib-in").innerHTML =
    '<div class="dlg-top"><h2 id="lib-title">' + esc(r.t) + '</h2><button class="close" type="button" data-close="libdlg" aria-label="Close">×</button></div>' +
    '<p class="dlg-sub">' + esc([(f.alt || []).join(" · "), b.title + " · " + b.author, libPages(r), LIB.types[r.ty], LIB_DIET[r.d]].filter(Boolean).join(" · ")) + "</p>" +
    (facts.length ? '<div class="facts-row">' + facts.map(x => "<div><b>" + esc(x[0]) + "</b><span>" + esc(x[1]) + "</span></div>").join("") + "</div>" : "") +
    (f.ocr ? '<p class="banner">Read by OCR from a scanned page: fractions can be wrong (a "%" is often ½ or ¼). Check amounts against the page photo below.</p>' : "") +
    (r.bp ? '<p class="banner">The book offers beef or pork as one option here; use the lamb, mutton or chicken it also lists.</p>' : "") +
    '<div class="actbar" id="lib-foot"></div>' +
    '<div class="lib-photos" id="lib-photos"></div>' +
    f.desc.map(p => '<p class="intro-p">' + esc(p) + "</p>").join("") +
    sec("Ingredients", f.ing.map(g => (g.g ? '<p class="lbl-s">' + esc(g.g) + "</p>" : "") + '<ul class="plain lib-ing">' + g.items.map(i => "<li>" + esc(i) + "</li>").join("") + "</ul>").join("")) +
    sec("Method", f.method.length ? '<ol class="method">' + f.method.map((s, i) => {
      const tm = s.match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*(?:min(?:ute)?s?)\b/);
      const timer = tm && +tm[1] > 0 && +tm[1] <= 240 ? '<button type="button" class="btn sm timer-btn" data-timer="' + (+tm[1] * 60) + '" data-timer-label="' + esc(r.t + " · step " + (i + 1)) + '">⏱ ' + esc(tm[1] + (tm[2] ? "–" + tm[2] : "")) + " min</button>" : "";
      return '<li><label class="step-check"><input type="checkbox" aria-label="Done step ' + (i + 1) + '"><span>' + esc(s.replace(/^\d+\.\s*/, "")) + "</span></label>" + timer + "</li>";
    }).join("") + "</ol>" : "") +
    sec("Notes", f.notes.length ? f.notes.map(n => '<p class="intro-p">' + esc(n) + "</p>").join("") : "") +
    '<p class="ref">From your copy of ' + esc(b.title) + ", " + libPages(r) + ". Kept on this device only.</p>";
  libFoot(); libShow();
  const box = $("#lib-photos");
  for (const im of f.images) {
    try {
      const blob = await libDb("readonly", "img", st => st.get(f.path + "/" + im));
      if (!blob || libOpenId !== id) continue;
      const u = URL.createObjectURL(blob); libUrls.push(u);
      const a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener";
      const img = document.createElement("img"); img.src = u; img.alt = r.t + (/page-/.test(im) ? " (book page)" : ""); img.loading = "lazy";
      a.appendChild(img); box.appendChild(a);
    } catch (e) {}
  }
  if (f.images.length && !box.children.length) box.innerHTML = '<p class="small">This recipe has ' + f.images.length + " photo" + (f.images.length > 1 ? "s" : "") + " in the " + (r.d === "veg" ? "veg" : "non-veg") + " zip. Add that zip to see " + (f.images.length > 1 ? "them" : "it") + ".</p>";
}
function libFoot() {
  const r = LIBR[libOpenId], st = libState(), el = $("#lib-foot"); if (!r || !el) return;
  el.innerHTML = '<button type="button" class="chip' + (st.want[r.id] ? " on" : "") + '" data-lib="want|' + esc(r.id) + '">' + (st.want[r.id] ? "★ Want to try" : "☆ Want to try") + "</button>" +
    '<button type="button" class="chip' + (st.cooked[r.id] ? " on" : "") + '" data-lib="cooked|' + esc(r.id) + '">' + (st.cooked[r.id] ? "✓ Cooked" : "Cooked it") + "</button>" +
    '<a class="chip" href="' + libAsk(r) + '" target="_blank" rel="noopener">Ask Claude about this recipe</a>';
}
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "lib-file") { libImport(t.files); t.value = ""; return; }
  if (t.id && t.id.startsWith("lib-") && t.id !== "lib-q") { libLimit = 60; renderLib(); }
});
document.addEventListener("input", e => { if (e.target.id === "lib-q") { libLimit = 60; renderLib(); } });
document.addEventListener("click", e => {
  const el = e.target.closest && e.target.closest("[data-lib],[data-libopen],[data-libref],#lib-more,#lib-rm,#lib-clear"); if (!el) return;
  if (el.id === "lib-more") { libLimit += 120; renderLib(); return; }
  if (el.id === "lib-rm") { libRemove(); return; }
  if (el.id === "lib-clear") { ["lib-q", "lib-book", "lib-type", "lib-diet", "lib-show"].forEach(id => { $("#" + id).value = ""; }); $("#lib-oven").checked = false; libLimit = 60; renderLib(); return; }
  if (el.dataset.libopen) { libOpen(el.dataset.libopen); return; }
  if (el.dataset.libref) { libShowRef(el.dataset.libref); return; }
  if (el.dataset.lib) { const [what, id] = el.dataset.lib.split("|"); libToggle(what, id); }
});
