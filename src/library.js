/* ---------- Cookbook library: about 2,100 recipes from your six cookbooks ----------
   The website only carries an index (title, Indian name, book, chapter, pages, servings). The full recipes and
   their photos come from your own zip files: "Add my recipes" reads them on this device and keeps them in the
   browser's storage (IndexedDB). Nothing is uploaded, and nothing from the zips is ever put on the website.
   660 Curries and Indian Cookery also carry an index made from your own PDF copies: main pantry items,
   oven/overnight flags, the book's base recipes, the page in your PDF (read it in the app) and "What the book
   teaches". Every dish opens a sheet, with or without the full recipe on this device. */
const LIB = D.library || { books: [], types: {}, recipes: [] };
const LIBR = {}; LIB.recipes.forEach(r => { LIBR[r.id] = r; });
const LIBB = {}; LIB.books.forEach(b => { LIBB[b.code] = b; });
const LIB_DIET = { veg: "Veg", egg: "Egg", nonveg: "Non-veg" };
let libLimit = 40, libFull = null, libCounts = null, libMsg = "", libBusy = false, libOpenId = null, libHay = null, libRefs = null;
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
  if (libOpenId && $("#libdlg").open) libOpen(libOpenId, true);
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

/* --- Want to try / Cooked it (synced with the rest of your data) --- */
function libState() { const b = (S.set.lib && typeof S.set.lib === "object") ? S.set.lib : {}; return { want: b.want || {}, cooked: b.cooked || {} }; }
function libToggle(what, id) {
  apply(s => {
    const b = s.set.lib = (s.set.lib && typeof s.set.lib === "object") ? s.set.lib : {};
    const m = b[what] = b[what] || {};
    if (m[id]) delete m[id]; else m[id] = what === "cooked" ? todayStr() : now();
    if (what === "cooked" && m[id] && b.want) delete b.want[id];
  });
  if (libOpenId === id && $("#libdlg").open) libFoot();
  if (b3Reading && b3Reading.id === id && $("#b3read").open) b3ReaderFoot();
}
// The old Bookshelf kept its own marks under set.book3 with its own ids; move them into the library once.
const LIB_X = {}; LIB.recipes.forEach(r => { if (r.x) LIB_X[r.x] = r.id; });
let libMigrating = false;
function libMigrate() {
  if (libMigrating || !S.set.book3) return;
  libMigrating = true;
  setTimeout(() => {
    libMigrating = false;
    apply(s => {
      const o = s.set.book3; delete s.set.book3; if (!o || typeof o !== "object") return;
      const b = s.set.lib = (s.set.lib && typeof s.set.lib === "object") ? s.set.lib : {};
      ["want", "cooked"].forEach(w => { Object.entries(o[w] || {}).forEach(([old, v]) => { const id = LIB_X[old]; if (!id) return; b[w] = b[w] || {}; if (!b[w][id]) b[w][id] = v; }); });
      if (b.want && b.cooked) Object.keys(b.cooked).forEach(id => { delete b.want[id]; });
    });
  }, 0);
}

/* --- small helpers --- */
const libPages = r => [r.pg ? (r.pg[1] > r.pg[0] ? "pp. " + r.pg[0] + "–" + r.pg[1] : "p. " + r.pg[0]) : "", r.pp ? "PDF p. " + r.pp : ""].filter(Boolean).join(" · ");
const MI_BOOKS = [...new Set(LIB.recipes.filter(r => r.mi && r.mi.length).map(r => r.b))];  // books whose dishes list their main pantry items
const libServes = sv => (sv || "").replace(/^serves\s*/i, "Serves ").replace(/\b[A-Z]{2,}\b/g, m => m.toLowerCase());
const libMissing = r => (r.mi || []).filter(k => PDEF[k] && pstate(k) === 2);
const libHasFull = id => !!(libFull && libFull[id]);
const LIB_FLAG = { oven: "Needs an oven", grill: "Needs a grill", overnight: "Overnight step", cooker: "Pressure cooker" };
function libNoOven(r) {
  if (r.fl && (r.fl.includes("oven") || r.fl.includes("grill"))) return false;
  const f = libFull && libFull[r.id];
  return !(f && /\b(oven|grill|griddle pan under)\b/i.test(f.method.join(" ")));
}
function libAsk(r) {
  const f = libFull && libFull[r.id], b = LIBB[r.b];
  let txt = "I'm cooking \"" + r.t + "\"" + (r.alt ? " (" + r.alt.join(", ") + ")" : "") + " from my copy of " + b.title + " by " + b.author + (libPages(r) ? ", " + libPages(r) : "") + ".";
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
    libHay[id] = [r.t, (r.alt || []).join(" "), r.ch, r.or, b.title, b.author, LIB.types[r.ty], (r.mi || []).map(k => PDEF[k] ? PDEF[k].label : k).join(" "),
      f ? f.ing.map(g => g.items.join(" ")).join(" ") : ""].join(" ").toLowerCase();
  }
  return libHay[id];
}

/* --- the list: book pills, quick filters, one tappable card per dish --- */
const libF = { book: "", diet: "", show: "", ready: false, noOven: false };
const LIB_SHOW = [["want", "☆ Want to try"], ["cooked", "✓ Cooked"], ["new", "Not cooked yet"], ["photo", "With photo"]];
const pill = (attr, on, label, n) => '<button type="button" class="pill" ' + attr + ' aria-pressed="' + !!on + '">' + label + (n != null ? '<span class="n">' + n + "</span>" : "") + "</button>";
function libHeadHTML(st) {
  const c = libCounts, have = c && c.recipes, nWant = Object.keys(st.want).filter(id => LIBR[id]).length, nDone = Object.keys(st.cooked).filter(id => LIBR[id]).length;
  const status = c === null ? "Checking this device…" : have
    ? "✓ Full recipes on this device · tap any dish"
    : "Tap any dish to open it. Full recipes need your zips:";
  return '<div class="lib-hero"><h2>' + LIB.recipes.length.toLocaleString("en-IN") + " recipes · " + LIB.books.length + " cookbooks</h2>" +
    '<p class="small lib-status">' + esc(status) + (have ? "" : ' <button type="button" class="linkish" data-libfiles>add them</button>') +
    (nWant || nDone ? " · ★ " + nWant + " · ✓ " + nDone : "") + ' <span id="lib-msg" aria-live="polite">' + esc(libMsg) + "</span></p></div>";
}
function libFilesHTML() {
  const c = libCounts, have = c && c.recipes;
  const zip = '<label class="btn sm' + (have ? "" : " primary") + '">' + (have ? "Add more zips" : "Add my recipe zips") + '<input type="file" id="lib-file" accept=".zip,application/zip" multiple hidden' + (libBusy ? " disabled" : "") + "></label>";
  return '<div class="lib-file"><b>Recipe zips</b><span class="small muted">' + (have
      ? c.recipes + " recipes and " + c.img + " photos saved on this device."
      : "<i>Indian_Recipes_3_index_and_reference.zip</i> gives the full text; the veg and non-veg zips add photos.") + "</span>" +
    '<div class="toolbar">' + zip + (have ? '<button type="button" class="btn sm" id="lib-rm">Remove</button>' : "") + "</div></div>" +
    PDF_BOOKS.map(b => {
      const on = pdfHas[b.code], t = esc(b.title);
      return '<div class="lib-file"><b>' + t + ' PDF</b><span class="small muted">' + (!pdfChecked ? "Checking…" : on
          ? "Saved on this device. " + t + " dishes and lessons get <b>Read in my PDF</b>, offline too."
          : "Optional: read the book’s own pages for each " + t + " dish and lesson.") + "</span>" +
        '<div class="toolbar"><label class="btn sm">' + (on ? "Replace PDF" : "Add my " + t + " PDF") + '<input type="file" data-pdfbook="' + b.code + '" accept="application/pdf,.pdf" hidden></label>' +
        (on ? '<button type="button" class="btn sm" data-pdfrm="' + b.code + '">Remove</button>' : "") + "</div>" +
        (pdfMsg[b.code] ? '<span class="small">' + esc(pdfMsg[b.code]) + "</span>" : "") + "</div>";
    }).join("") +
    '<p class="small muted">Files are read on this device and never uploaded or put on the website. Add them on each device you use.</p>';
}
function renderLib() {
  libCheck(); pdfCheck(); libMigrate();
  const st = libState();
  $("#lib-head").innerHTML = libHeadHTML(st);
  $("#lib-files-in").innerHTML = libFilesHTML();
  const bks = $("#lib-books"), bkKey = libF.book || "all";
  bks.innerHTML = pill('data-libbook=""', !libF.book, "All", LIB.recipes.length) +
    LIB.books.map(b => pill('data-libbook="' + b.code + '"', libF.book === b.code, esc(b.title), b.n)).join("");
  if (bks.dataset.k !== bkKey) { bks.dataset.k = bkKey; const on = bks.querySelector('[aria-pressed="true"]'); if (on) bks.scrollLeft = on.offsetLeft - 12; }
  const ty = $("#lib-type");
  if (!ty.options.length) ty.innerHTML = '<option value="">All dish types</option>' + Object.entries(LIB.types).map(([k, v]) => '<option value="' + k + '">' + esc(v) + "</option>").join("");
  $("#lib-quick").innerHTML = [["veg", "Veg"], ["egg", "Egg"], ["nonveg", "Non-veg"]].map(([k, v]) => pill('data-libdiet="' + k + '"', libF.diet === k, '<span class="dot ' + k + '" aria-hidden="true"></span>' + v)).join("") +
    LIB_SHOW.map(([k, v]) => pill('data-libshow="' + k + '"', libF.show === k, v)).join("") +
    (!libF.book || MI_BOOKS.includes(libF.book) ? pill("data-libready", libF.ready, "Have the main items") : "") + pill("data-libnooven", libF.noOven, "No oven");
  libLessonsRender();
  const q = $("#lib-q").value.trim().toLowerCase(), tv = ty.value, words = q ? q.split(/\s+/) : [];
  let list = LIB.recipes.filter(r => {
    if (libF.book && r.b !== libF.book) return false;
    if (tv && r.ty !== tv) return false;
    if (libF.diet && r.d !== libF.diet) return false;
    if (libF.show === "want" && !st.want[r.id]) return false;
    if (libF.show === "cooked" && !st.cooked[r.id]) return false;
    if (libF.show === "new" && st.cooked[r.id]) return false;
    if (libF.show === "photo" && !r.img) return false;
    if (libF.ready && (!r.mi || !r.mi.length || libMissing(r).length)) return false;
    if (libF.noOven && !libNoOven(r)) return false;
    if (words.length) { const h = libHaystack(r.id); if (!words.every(w => h.includes(w))) return false; }
    return true;
  });
  if (libF.show === "want") list = list.slice().sort((a, b) => st.want[b.id] - st.want[a.id]);
  else if (words.length) list = list.slice().sort((a, b) => Number(b.t.toLowerCase().includes(q)) - Number(a.t.toLowerCase().includes(q)));
  const filtered = !!(libF.book || libF.diet || libF.show || libF.ready || libF.noOven || tv || q);
  $("#lib-count").innerHTML = list.length.toLocaleString("en-IN") + (list.length === 1 ? " dish" : " dishes") +
    (libF.ready ? " · main items checked for " + MI_BOOKS.map(c => LIBB[c].title).join(" and ") + " dishes" : "") + (words.length && !libFull ? " · add your zips to search ingredients too" : "") +
    (filtered ? ' <button type="button" class="linkish" id="lib-clear">Clear filters</button>' : "");
  $("#lib-rows").innerHTML = list.slice(0, libLimit).map(r => {
    const done = st.cooked[r.id], want = st.want[r.id], b = LIBB[r.b], miss = libMissing(r);
    const sub = [libF.book ? "" : b.title, LIB.types[r.ty], libServes(r.sv)].filter(Boolean).join(" · ");
    return '<li><button type="button" class="lib-card' + (done ? " done" : "") + '" data-libopen="' + esc(r.id) + '">' +
      '<span class="dot ' + r.d + '" role="img" aria-label="' + LIB_DIET[r.d] + '"></span>' +
      '<span class="lc-main"><span class="lc-t">' + esc(r.t) + "</span>" + (r.alt ? '<span class="lc-alt">' + esc(r.alt.join(" · ")) + "</span>" : "") +
      '<span class="lc-sub">' + esc(sub) + "</span>" + (miss.length ? '<span class="lc-need">Out of ' + esc(miss.map(k => PDEF[k].label).join(", ")) + "</span>" : "") + "</span>" +
      '<span class="lc-end">' + (done ? '<span class="lc-mark done">✓ Cooked</span>' : want ? '<span class="lc-mark want">★</span>' : "") + '<span class="lc-chev" aria-hidden="true">›</span></span></button></li>';
  }).join("") + (list.length > libLimit ? '<li><button type="button" class="btn lib-more" id="lib-more">Show more (' + (list.length - libLimit).toLocaleString("en-IN") + " left)</button></li>" : "") ||
    '<li class="empty">No dish matches. <button type="button" class="linkish" id="lib-clear">Clear filters</button></li>';
  libRefsHTML();
}
const LIB_SETS = LIB.lessons || [];
function libLessonsRender() {
  const box = $("#lib-learn"), sig = PDF_BOOKS.filter(b => pdfHas[b.code]).map(b => b.code).join(",");
  if (box.dataset.sig !== sig) {  // first time, and again when a PDF is added or removed (keeps open sets open)
    const open = [...box.querySelectorAll("details[open]")].map(d => d.dataset.lessonbook);
    box.innerHTML = LIB_SETS.map(L => '<details class="filters" data-lessonbook="' + L.book + '"' + (open.includes(L.book) ? " open" : "") + "><summary>" + esc(L.title) + '</summary><div class="lib-lessons">' + libLessonsHTML(L) + "</div></details>").join("");
    box.dataset.sig = sig;
  }
  let any = false;
  box.querySelectorAll("[data-lessonbook]").forEach(d => { d.hidden = !!(libF.book && libF.book !== d.dataset.lessonbook); any = any || !d.hidden; });
  box.hidden = !any;
}
function libLessonsHTML(L) {
  const pages = l => !l.pages || !l.pages.length ? "" : '<div class="needs">' + (pdfHas[L.book]
    ? '<button type="button" class="chip" data-pdfread="' + L.book + '" data-page="' + l.pages[0] + '" data-to="' + l.pages[l.pages.length - 1] + '" data-title="' + esc(l.title) + '">📖 Read in my PDF, ' + esc(libSpan(l.pages)) + "</button>"
    : '<span class="lbl-s">In your PDF: ' + esc(libSpan(l.pages)) + "</span>") + "</div>";
  return '<p class="small muted">' + esc(L.intro) + "</p>" + L.items.map(l => '<div class="lesson"><h3>' + esc(l.title) + "</h3><ul>" + l.points.map(p => "<li>" + esc(p) + "</li>").join("") + "</ul>" + pages(l) +
    (l.pantry.length ? '<div class="needs">' + l.pantry.filter(k => PDEF[k]).map(k => pstate(k) === 2 ? '<button type="button" class="chip out" data-get="' + k + '">Get ' + esc(PDEF[k].label) + "</button>" : '<span class="chip have">' + esc(PDEF[k].label) + "</span>").join("") + "</div>" : "") +
    (l.dishes.length ? '<div class="needs"><span class="lbl-s">Try it in</span>' + l.dishes.filter(id => LIBR[id]).map(id => '<button type="button" class="chip" data-libopen="' + esc(id) + '">' + esc(LIBR[id].t) + "</button>").join("") + "</div>" : "") +
    "</div>").join("");
}
const libSpan = p => p[p.length - 1] > p[0] ? "pp. " + p[0] + "–" + p[p.length - 1] : "p. " + p[0];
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

/* --- the dish sheet: opens for every dish; the full recipe shows when it's on this device --- */
function libExtrasHTML(r) {
  const parts = [];
  if (r.mi && r.mi.length) parts.push('<div class="lib-x"><span class="lbl-s">Main items</span><div class="needs">' + r.mi.filter(k => PDEF[k]).map(k => pstate(k) === 2
    ? '<button type="button" class="chip out" data-get="' + k + '">Get ' + esc(PDEF[k].label) + "</button>" : '<span class="chip have">✓ ' + esc(PDEF[k].label) + "</span>").join("") + "</div></div>");
  if (r.fl && r.fl.length) parts.push('<div class="lib-x"><span class="lbl-s">Heads-up</span><div class="needs">' + r.fl.map(f => '<span class="chip">' + esc(LIB_FLAG[f] || f) + "</span>").join("") + "</div></div>");
  if (r.us && r.us.length) parts.push('<div class="lib-x"><span class="lbl-s">Uses the book’s base recipes</span><div class="needs">' + r.us.filter(u => LIBR[u]).map(u => '<button type="button" class="chip" data-libopen="' + esc(u) + '">' + esc(LIBR[u].t) + " ›</button>").join("") + "</div></div>");
  const ls = LIB_SETS.flatMap(L => L.items.filter(l => l.dishes.includes(r.id)));
  if (ls.length) parts.push('<div class="lib-x"><span class="lbl-s">What this dish teaches</span><ul class="plain">' + ls.map(l => "<li><b>" + esc(l.title) + "</b>: " + esc(l.points[0]) + "</li>").join("") + "</ul></div>");
  return parts.join("");
}
function libGetHTML(r) {
  if (pdfReady(r)) return "";
  const t = esc(LIBB[r.b].title), pdfIn = '<input type="file" data-pdfbook="' + r.b + '" accept="application/pdf,.pdf" hidden>';
  if (!r.pg && r.pp) return '<div class="lib-unlock"><b>This one is in your PDF copy</b><span class="small muted">Your recipe zips don’t include it. Add your ' + t + " PDF to read the book’s pages here; it stays on this device.</span>" +
    '<div class="toolbar"><label class="btn sm primary">Add my PDF' + pdfIn + "</label></div></div>";
  return '<div class="lib-unlock"><b>The full recipe isn’t on this device yet</b>' +
    '<span class="small muted">' + (r.pp ? "Add your recipe zips for the recipe with step ticks and timers, or your " + t + " PDF to read the book’s pages." : "Add your recipe zips to read it here, with step ticks and timers.") +
    " Files stay on this device.</span>" +
    '<div class="toolbar"><label class="btn sm primary">Add my recipe zips<input type="file" id="lib-file" accept=".zip,application/zip" multiple hidden></label>' +
    (r.pp ? '<label class="btn sm">Add my PDF' + pdfIn + "</label>" : "") + "</div></div>";
}
async function libOpen(id, keepScroll) {
  const r = LIBR[id]; if (!r) return;
  const f = libFull && libFull[id], d = $("#libdlg"), y = keepScroll && d.open ? d.scrollTop : 0;
  libOpenId = id; const b = LIBB[r.b];
  libUrls.splice(0).forEach(u => URL.revokeObjectURL(u));
  const sec = (title, body) => body ? '<section class="sec"><h3>' + title + "</h3>" + body + "</section>" : "";
  const facts = [["Yield", libServes(f ? f.serves : r.sv)], ["Prep", f && f.prep], ["Cook", f && f.cook], ["Time", !f && r.tm], ["From", f ? f.origin : r.or], ["Chapter", r.ch]].filter(x => x[1]);
  const read = pdfReady(r) ? '<button type="button" class="btn sm' + (f ? "" : " primary") + '" data-b3read="' + esc(r.id) + '">📖 Read in my PDF</button>' : "";
  $("#lib-in").innerHTML =
    '<div class="dlg-top"><h2 id="lib-title"><span class="dot ' + r.d + '" role="img" aria-label="' + LIB_DIET[r.d] + '"></span> ' + esc(r.t) + '</h2><button class="close" type="button" data-close="libdlg" aria-label="Close">×</button></div>' +
    '<p class="dlg-sub">' + esc([((f && f.alt) || r.alt || []).join(" · "), b.title + " · " + b.author + (libPages(r) ? ", " + libPages(r) : ""), LIB.types[r.ty]].filter(Boolean).join(" · ")) + "</p>" +
    (facts.length ? '<div class="facts-row">' + facts.map(x => "<div><b>" + esc(x[0]) + "</b><span>" + esc(String(x[1]).replace(/[\s:;,.]+$/, "")) + "</span></div>").join("") + "</div>" : "") +
    '<div class="actbar" id="lib-foot"></div>' + (read ? '<div class="actbar">' + read + "</div>" : "") +
    (f && f.ocr ? '<p class="banner">Read by OCR from a scanned page: fractions can be wrong (a "%" is often ½ or ¼). Check amounts against the page photo below.</p>' : "") +
    (r.bp ? '<p class="banner">The book offers beef or pork as one option here; use the lamb, mutton or chicken it also lists.</p>' : "") +
    libExtrasHTML(r) + (f ? "" : libGetHTML(r)) +
    (f ? (f.images.length ? '<div class="lib-photos" id="lib-photos"></div>' : "") +
      f.desc.map(p => '<p class="intro-p">' + esc(p) + "</p>").join("") +
      sec("Ingredients", f.ing.map(g => (g.g ? '<p class="lbl-s">' + esc(g.g) + "</p>" : "") + '<ul class="plain lib-ing">' + g.items.map(i => "<li>" + esc(i) + "</li>").join("") + "</ul>").join("")) +
      sec("Method", f.method.length ? '<ol class="method">' + f.method.map((s, i) => {
        const tm = s.match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*(?:min(?:ute)?s?)\b/);
        const timer = tm && +tm[1] > 0 && +tm[1] <= 240 ? '<button type="button" class="btn sm timer-btn" data-timer="' + (+tm[1] * 60) + '" data-timer-label="' + esc(r.t + " · step " + (i + 1)) + '">⏱ ' + esc(tm[1] + (tm[2] ? "–" + tm[2] : "")) + " min</button>" : "";
        return '<li><label class="step-check"><input type="checkbox" aria-label="Done step ' + (i + 1) + '"><span>' + esc(s.replace(/^\d+\.\s*/, "")) + "</span></label>" + timer + "</li>";
      }).join("") + "</ol>" : "") +
      sec("Notes", f.notes.length ? f.notes.map(n => '<p class="intro-p">' + esc(n) + "</p>").join("") : "") +
      '<p class="ref">From your copy of ' + esc(b.title) + (libPages(r) ? ", " + libPages(r) : "") + ". Kept on this device only.</p>" : "");
  libFoot(); libShow(); if (y) d.scrollTop = y;
  const box = $("#lib-photos"); if (!f || !box) return;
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
  el.innerHTML = '<button type="button" class="chip big' + (st.want[r.id] ? " on" : "") + '" data-lib="want|' + esc(r.id) + '" aria-pressed="' + !!st.want[r.id] + '">' + (st.want[r.id] ? "★ Want to try" : "☆ Want to try") + "</button>" +
    '<button type="button" class="chip big' + (st.cooked[r.id] ? " on" : "") + '" data-lib="cooked|' + esc(r.id) + '" aria-pressed="' + !!st.cooked[r.id] + '">' + (st.cooked[r.id] ? "✓ Cooked " + esc(st.cooked[r.id]) : "Cooked it") + "</button>" +
    '<a class="chip big" href="' + libAsk(r) + '" target="_blank" rel="noopener">Ask Claude</a>';
}

/* --- your own cookbook PDFs (660 Curries, Indian Cookery), kept on this device only (IndexedDB), shown with pdf.js --- */
const PDF_BOOKS = LIB.books.filter(b => b.pdf);                     // books whose index has pages of the owner's PDF
const pdfKey = code => code === "iyer" ? "b3" : "pdf-" + code;     // 660 Curries keeps its old key, so a saved copy still opens
const pdfHas = {}, pdfDoc = {}, pdfMsg = {};                        // per book: saved here?, open document, last message
const PDF_ORDER = {}; LIB.recipes.forEach(r => { if (r.pp) (PDF_ORDER[r.b] = PDF_ORDER[r.b] || []).push(r); });
Object.values(PDF_ORDER).forEach(a => a.sort((x, y) => x.pp - y.pp));
const pdfReady = r => !!(r && r.pp && pdfHas[r.b]);
let pdfChecked = false, pdfChecking = false, b3Reading = null, b3Zoom = 1;
function b3Idb(mode, fn) {
  return new Promise((res, rej) => {
    const o = indexedDB.open("kfz-books", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("files");
    o.onerror = () => rej(o.error);
    o.onsuccess = () => { const tx = o.result.transaction("files", mode), st = tx.objectStore("files"); const q = fn(st); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); };
  });
}
async function b3Lib() {
  const lib = await import(new URL("vendor/pdfjs/pdf.min.js", location.href).href);
  lib.GlobalWorkerOptions.workerSrc = new URL("vendor/pdfjs/pdf.worker.min.js", location.href).href;
  return lib;
}
async function pdfCheck() {
  if (pdfChecked || pdfChecking) return;
  pdfChecking = true;
  try { const k = (await b3Idb("readonly", st => st.getAllKeys())) || []; PDF_BOOKS.forEach(b => { pdfHas[b.code] = k.includes(pdfKey(b.code)); }); }
  catch (e) { PDF_BOOKS.forEach(b => { pdfMsg[b.code] = "This browser can't keep files, so the PDF reader isn't available here."; }); }
  pdfChecked = true; pdfChecking = false;
  if (currentTab === "lib") renderLib();
}
async function pdfOpen(code) {
  if (pdfDoc[code]) return pdfDoc[code];
  const buf = await b3Idb("readonly", st => st.get(pdfKey(code)));
  if (!buf) throw new Error("No copy of " + ((LIBB[code] || {}).title || "this book") + " saved on this device.");
  const lib = await b3Lib();
  pdfDoc[code] = await lib.getDocument({ data: new Uint8Array(buf) }).promise;
  return pdfDoc[code];
}
function b3Refresh() { if (currentTab === "lib") renderLib(); if (libOpenId && $("#libdlg").open) libOpen(libOpenId, true); }
async function pdfAdd(code, file) {
  const bk = LIBB[code]; if (!file || !bk) return;
  pdfMsg[code] = "Reading " + file.name + "…"; b3Refresh();
  try {
    const buf = await file.arrayBuffer();
    const lib = await b3Lib();
    const doc = await lib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
    await b3Idb("readwrite", st => st.put(buf, pdfKey(code)));
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    if (pdfDoc[code]) { try { pdfDoc[code].destroy(); } catch (e) {} }
    pdfDoc[code] = doc; pdfHas[code] = true;
    pdfMsg[code] = doc.numPages === bk.pdf ? "PDF saved on this device." :
      "Saved, but this copy has " + doc.numPages + " pages, not " + bk.pdf + ", so the page numbers may not line up. Is it the right book?";
  } catch (e) { pdfMsg[code] = "Couldn't save that file: " + (e && e.message ? e.message : e); }
  b3Refresh();
}
async function pdfRemove(code) {
  const bk = LIBB[code]; if (!bk || !confirm("Remove your " + bk.title + " PDF from this device?")) return;
  try { await b3Idb("readwrite", st => st.delete(pdfKey(code))); } catch (e) {}
  if (pdfDoc[code]) { try { pdfDoc[code].destroy(); } catch (e) {} }
  delete pdfDoc[code]; pdfHas[code] = false; pdfMsg[code] = "PDF removed from this device."; b3Refresh();
}
// a dish runs from its page to the page before the next dish (capped, so chapter ends don't run on)
function b3Span(r) {
  const o = PDF_ORDER[r.b] || [], i = o.indexOf(r), nx = o[i + 1];
  return [r.pp, Math.max(r.pp, Math.min(nx && nx.pp > r.pp ? nx.pp - 1 : r.pp + 3, r.pp + 7))];
}
async function b3Read(id, page) {
  const r = LIBR[id]; if (!r || !r.pp) return;
  await pdfReader({ id, book: r.b, page: page || r.pp, span: b3Span(r), title: r.t });
}
async function pdfReadPages(book, from, to, title) { await pdfReader({ id: null, book, page: from, span: [from, Math.max(from, to || from)], title }); }
async function pdfReader(st) {
  const d = $("#b3read");
  b3Reading = st;
  $("#b3r-t").textContent = st.title;
  if (!d.open) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); }
  b3ReaderFoot();
  await b3Draw();
}
function b3ReaderFoot() {
  const r = LIBR[b3Reading.id], [a, b] = b3Reading.span, what = r ? "Recipe on page" : "Page";
  const where = '<span class="small">' + (b > a ? what + "s " + a + "–" + b : what + " " + a) + "</span>";
  if (!r) { $("#b3r-foot").innerHTML = where; return; }
  const st = libState();
  $("#b3r-foot").innerHTML = where +
    '<button type="button" class="chip' + (st.want[r.id] ? " on" : "") + '" data-lib="want|' + esc(r.id) + '">' + (st.want[r.id] ? "★ Want to try" : "☆ Want to try") + "</button>" +
    '<button type="button" class="chip' + (st.cooked[r.id] ? " on" : "") + '" data-lib="cooked|' + esc(r.id) + '">' + (st.cooked[r.id] ? "✓ Cooked" : "Cooked it") + "</button>" +
    '<a class="chip" href="' + libAsk(r) + '" target="_blank" rel="noopener">Ask Claude</a>' +
    (r.us || []).filter(u => LIBR[u] && LIBR[u].pp).map(u => '<button type="button" class="chip" data-b3read="' + esc(u) + '">' + esc(LIBR[u].t) + "</button>").join("");
}
async function b3Draw() {
  const box = $("#b3r-pages"), pg = b3Reading.page;
  box.innerHTML = '<p class="small">Opening page ' + pg + "…</p>";
  try {
    const doc = await pdfOpen(b3Reading.book);
    const page = await doc.getPage(Math.min(Math.max(1, pg), doc.numPages));
    const base = page.getViewport({ scale: 1 }), w = Math.min(box.clientWidth - 16, 900) * b3Zoom;
    const scale = w / base.width, dpr = Math.min(window.devicePixelRatio || 1, 3), vp = page.getViewport({ scale: scale * dpr });
    const c = document.createElement("canvas"); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
    c.style.width = Math.floor(vp.width / dpr) + "px"; c.style.height = Math.floor(vp.height / dpr) + "px";
    c.setAttribute("aria-label", "Page " + pg + " of your copy");
    await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    if (b3Reading.page !== pg) return;  // a newer page was asked for while this one drew
    box.innerHTML = ""; box.appendChild(c); box.scrollTop = 0;
    $("#b3r-n").textContent = pg + "/" + doc.numPages;
  } catch (e) {
    box.innerHTML = '<p class="small">' + esc(e && e.message ? e.message : String(e)) + "</p>";
  }
}
// swipe left or right on the page to turn it (only at normal size, so zoomed pages can still be panned)
(function () {
  let x0 = null, y0 = 0;
  document.addEventListener("touchstart", e => { if (e.target.closest && e.target.closest("#b3r-pages") && e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } else x0 = null; }, { passive: true });
  document.addEventListener("touchend", e => {
    if (x0 === null || b3Zoom > 1.01) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) b3Turn(dx < 0 ? 1 : -1);
  }, { passive: true });
})();
function b3Turn(d) { if (!b3Reading) return; b3Reading.page = Math.max(1, b3Reading.page + d); b3Draw(); }

/* --- events --- */
function libGoBook(code) { libF.book = code; if (code && !MI_BOOKS.includes(code)) libF.ready = false; libLimit = 40; if (currentTab !== "lib") selectTab("lib", true); else renderLib(); }
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "lib-file") { libImport(t.files); t.value = ""; return; }
  if (t.dataset && t.dataset.pdfbook) { pdfAdd(t.dataset.pdfbook, t.files && t.files[0]); t.value = ""; return; }
  if (t.id === "lib-type") { libLimit = 40; renderLib(); }
});
document.addEventListener("input", e => { if (e.target.id === "lib-q") { libLimit = 40; renderLib(); } });
document.addEventListener("click", e => {
  const el = e.target.closest && e.target.closest("[data-lib],[data-libopen],[data-libref],[data-libbook],[data-libdiet],[data-libshow],[data-libready],[data-libnooven],[data-libfiles],[data-b3read],[data-pdfread],[data-pdfrm],#lib-more,#lib-rm,#lib-clear,#b3r-x,#b3r-prev,#b3r-next,#b3r-zi,#b3r-zo");
  if (!el) return;
  const id = el.id, ds = el.dataset;
  if (id === "lib-more") { libLimit += 80; renderLib(); return; }
  if (id === "lib-rm") { libRemove(); return; }
  if (ds.pdfrm) { pdfRemove(ds.pdfrm); return; }
  if (ds.pdfread) { pdfReadPages(ds.pdfread, +ds.page, +ds.to, ds.title); return; }
  if (id === "b3r-x") { closeD("b3read"); b3Reading = null; return; }
  if (id === "b3r-prev") { b3Turn(-1); return; }
  if (id === "b3r-next") { b3Turn(1); return; }
  if (id === "b3r-zi") { b3Zoom = Math.min(3, b3Zoom * 1.25); b3Draw(); return; }
  if (id === "b3r-zo") { b3Zoom = Math.max(0.6, b3Zoom / 1.25); b3Draw(); return; }
  if (id === "lib-clear") { $("#lib-q").value = ""; $("#lib-type").value = ""; Object.assign(libF, { book: "", diet: "", show: "", ready: false, noOven: false }); libLimit = 40; renderLib(); return; }
  if (ds.libbook != null) { libGoBook(ds.libbook); return; }
  if (ds.libdiet) { libF.diet = libF.diet === ds.libdiet ? "" : ds.libdiet; libLimit = 40; renderLib(); return; }
  if (ds.libshow) { libF.show = libF.show === ds.libshow ? "" : ds.libshow; libLimit = 40; renderLib(); return; }
  if (ds.libready != null) { libF.ready = !libF.ready; libLimit = 40; renderLib(); return; }
  if (ds.libnooven != null) { libF.noOven = !libF.noOven; libLimit = 40; renderLib(); return; }
  if (ds.libfiles != null) { const d = $("#lib-files"); d.open = true; d.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
  if (ds.b3read) { b3Read(ds.b3read); return; }
  if (ds.libopen) { libOpen(ds.libopen); return; }
  if (ds.libref) { libShowRef(ds.libref); return; }
  if (ds.lib) { const [what, rid] = ds.lib.split("|"); libToggle(what, rid); }
});
