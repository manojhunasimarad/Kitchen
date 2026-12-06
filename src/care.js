/* Clean & water: the jobs people forget (bottle mouthpieces, cooker gaskets, tiffin seals, purifier filters),
   when each is due, and home water readings checked against BIS IS 10500:2012. Pure: the same module runs in the
   browser and in Node tests. Intervals are typical guidance from the sources named on each job; a brand's own
   manual comes first. */
(function (root) {
  'use strict';
  const S = {
    nsf: ['NSF germ study: sponges, cutting boards', 'https://www.nsf.org/consumer-resources/studies-surveys-infographics/germ-studies/germiest-items-home'],
    nsfk: ['NSF: clean the germiest kitchen items', 'https://www.nsf.org/consumer-resources/articles/clean-germiest-kitchen-items'],
    bottle: ['Kitchen items to clean or replace (water bottles daily)', 'https://www.yahoo.com/lifestyle/7-kitchen-items-cleaned-replaced-130455578.html'],
    prestige: ['Prestige: maintaining your pressure cooker', 'https://prestige.co.uk/blogs/the-hob-hub/maintaining-your-pressure-cooker'],
    meyer: ['Meyer: replace gaskets and safety plugs every 12 months', 'https://help.meyergroup.co.uk/hc/en-gb/articles/360003607378-How-often-should-I-replace-the-parts-on-my-pressure-cooker'],
    ro: ['Purifier filters: 6–12 months, membrane 2–3 years', 'https://www.zerobonline.com/are-you-drinking-clean-water-or-is-it-time-to-service-your-water-purifier/'],
    bis: ['BIS IS 10500:2012 drinking water (PIB extract)', 'https://pib.gov.in/PressReleasePage.aspx?PRID=1843385'],
    fsg: ['FoodSafety.gov: clean, separate, cook, chill', 'https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety']
  };
  /* every: days between jobs. kit: equipment the job needs (from Settings → Kitchen equipment); off by default when false. */
  const TASKS = [
    // every day
    { id: 'bottle', s: 'Water bottles', area: 'Water', every: 1, t: 'Water bottles: inside, cap, mouthpiece and straw', how: 'Hot soapy water and a long bottle brush; scrub the thread of the cap and the mouthpiece, where slime hides. Leave open, upside down, to dry fully.', src: 'bottle' },
    { id: 'sponge', area: 'Sink', every: 1, t: 'Sponge and scrubber: rinse, wring and dry', how: 'Rinse out food, squeeze hard and stand it up to dry, away from the sink bottom. A wet sponge left in the sink breeds bacteria overnight.', src: 'nsf' },
    { id: 'tiffin', s: 'Lunch box seals', area: 'Dishes', every: 1, t: 'Lunch boxes: pull out the lid seals', how: 'Lift the silicone ring out of each lid, wash ring and groove, dry both before refitting. Do the same for flask lids.', src: 'nsfk' },
    { id: 'gasket', s: 'Cooker gasket wash', area: 'Cookers', every: 1, t: 'Pressure cooker: gasket out, wash, dry', how: 'After each use take the gasket out of the lid, wash it and the lid rim, let both dry before storing. Store the lid upside down or loose so the gasket breathes.', src: 'prestige', kit: 'cooker' },
    { id: 'tawa', area: 'Pans', every: 1, t: 'Iron tawa: wash, dry on the flame, thin oil', how: 'Wash without leaving it to soak, heat on the stove until bone dry, then rub a few drops of oil over it with a paper towel. Stops rust.', src: 'nsfk' },
    { id: 'board', s: 'Board & knife after raw meat', area: 'Counter', every: 1, t: 'Cutting board, knife and pull chopper after raw meat or fish', how: 'Hot soapy water straight after use, before vegetables touch them. Keep one board for raw meat and fish.', src: 'fsg' },
    { id: 'counter', area: 'Counter', every: 1, t: 'Counter, stove top and sink drain', how: 'Wipe spills and oil splashes on the stove top while warm; scrub the sink and pick out the drain strainer.', src: 'nsf' },
    { id: 'cloth', area: 'Sink', every: 2, t: 'Kitchen towels and dishcloths: fresh ones', how: 'Swap for clean ones and wash used ones hot. Separate towels for hands and for dishes.', src: 'nsf' },
    // weekly
    { id: 'bottle-deep', s: 'Bottle deep clean', area: 'Water', every: 7, t: 'Water bottles and jug: deep clean', how: 'Fill with warm water, 1 tsp baking soda (or a splash of vinegar), leave 15 minutes, brush, rinse well. Take apart the straw and valve if it has one.', src: 'bottle' },
    { id: 'fridge', s: 'Fridge shelves', area: 'Fridge', every: 7, t: 'Fridge: wipe shelves, throw what’s past use-by', how: 'Check the Use-first list, bin anything slimy or old, wipe spills (especially under meat), and keep raw meat on the bottom shelf.', src: 'fsg', kit: 'fridge' },
    { id: 'airfryer', area: 'Machines', every: 7, t: 'Air fryer basket, tray and under the element', how: 'Soak basket and tray in hot soapy water; when cold and unplugged, wipe the top inside where oil collects.', src: 'nsfk', kit: 'airfryer' },
    { id: 'sandwich', area: 'Machines', every: 7, t: 'Sandwich maker plates and hinge', how: 'Unplugged and warm (not hot), wipe plates with a damp cloth; a soft brush for crumbs in the hinge and edges.', src: 'nsfk', kit: 'sandwich' },
    { id: 'mixer', area: 'Machines', every: 7, t: 'Mixer jars: blade base and lid gasket', how: 'Pull the rubber lid gasket, scrub under the blade with a brush, dry the jars open. Masala paste hides under the blade.', src: 'nsfk' },
    { id: 'chopper', area: 'Machines', every: 7, t: 'Pull chopper: take apart blades and cord', how: 'Separate blade and lid, brush the blade hub, dry fully before closing.', src: 'nsfk' },
    { id: 'vent', s: 'Cooker vent & safety valve', area: 'Cookers', every: 7, t: 'Pressure cooker: vent tube and safety valve', how: 'Run water through the vent tube and clear it with a toothpick; look at the safety valve for food or melt. Never use a cooker with a blocked vent.', src: 'prestige', kit: 'cooker' },
    { id: 'bin', area: 'Counter', every: 7, t: 'Dustbin: wash and dry', how: 'Wash with soap, dry in the sun if you can, new liner.', src: 'nsf' },
    { id: 'holder', area: 'Dishes', every: 7, t: 'Spoon stand, cutlery holder and dish rack', how: 'Water collects at the bottom; wash, scrub the base and dry.', src: 'nsfk' },
    { id: 'sponge-new', s: 'New sponge', area: 'Sink', every: 14, t: 'Replace the sponge and scrubber', how: 'Washing only helps for a while; a fresh sponge every one to two weeks.', src: 'nsf' },
    { id: 'burner', area: 'Stove', every: 14, t: 'Burner caps and pan supports: soak and clear holes', how: 'Soak caps in hot soapy water, clear blocked holes with a pin, dry completely before refitting. Yellow flames mean blocked holes.', src: 'nsfk' },
    { id: 'jars', area: 'Pantry', every: 14, t: 'Oil bottle neck, spice box and masala dabba', how: 'Wipe the oily neck and cap, clean the spice box lid, and check for insects or damp in atta, rava and dals.', src: 'fsg' },
    // monthly and beyond
    { id: 'tds', s: 'Water TDS & pH check', area: 'Water', every: 30, t: 'Check drinking water: TDS and pH', how: 'Measure with a TDS meter and pH strips and log it below. A sudden jump in purified-water TDS means the purifier needs a service.', src: 'bis' },
    { id: 'fridge-deep', s: 'Fridge seal & drawers', area: 'Fridge', every: 30, t: 'Fridge door seal, drawers and drip tray', how: 'Take out the drawers and wash; clean the door seal folds with a soft brush; check the drain hole at the back is clear.', src: 'nsfk', kit: 'fridge' },
    { id: 'lpg', s: 'Gas hose check', area: 'Stove', every: 30, t: 'Gas hose and regulator: look for cracks, smell for gas', how: 'Bend the hose gently and look for cracks; soapy water on joints shows leaks as bubbles. Never use a flame to check. Call your gas agency if in doubt.', src: 'fsg' },
    { id: 'pans', area: 'Pans', every: 90, t: 'Non-stick pans and cutting boards: replace if worn', how: 'Peeling or deeply scratched non-stick, and boards with deep grooves that stay stained or smelly, should go.', src: 'nsfk' },
    { id: 'ro-pre', s: 'Purifier filters', area: 'Water', every: 180, t: 'Purifier: sediment and carbon filters', how: 'Usually every 6 to 12 months; sooner if flow slows or taste or smell changes. Book the brand service.', src: 'ro', kit: 'purifier' },
    { id: 'tank', area: 'Water', every: 180, t: 'Water tank / sump cleaning (ask the owner)', how: 'Overhead tanks and sumps need a clean and disinfection; ask when it was last done.', src: 'bis' },
    { id: 'ro-service', s: 'Purifier service', area: 'Water', every: 365, t: 'Purifier: full service and UV lamp', how: 'A full service once a year; UV lamps are usually replaced yearly.', src: 'ro', kit: 'purifier' },
    { id: 'gasket-new', s: 'New cooker gasket', area: 'Cookers', every: 365, t: 'Pressure cooker: new gasket and safety plug', how: 'Replace yearly whatever it looks like, or sooner if hard, cracked or leaking steam. Buy the brand and size printed on the lid.', src: 'meyer', kit: 'cooker' },
    { id: 'lab', s: 'Water lab test', area: 'Water', every: 365, t: 'Lab test of drinking water', how: 'A lab test covers bacteria and metals that a TDS meter can’t see. State water labs and NABL labs test against IS 10500.', src: 'bis' },
    { id: 'ro-membrane', s: 'RO membrane', area: 'Water', every: 730, t: 'Purifier: RO membrane', how: 'Usually every 2 to 3 years, or when purified TDS keeps climbing after new filters.', src: 'ro', kit: 'purifier' }
  ];
  const YMD = /^\d{4}-\d{2}-\d{2}$/;
  const dayNum = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5);
  const addDays = (s, n) => new Date((dayNum(s) + n) * 864e5).toISOString().slice(0, 10);
  /* care = {since, done: {id: date}, off: {id: true}}, kit = {cooker, fridge, airfryer, sandwich, purifier}
     → [{task, last, due, late, unknown}] for jobs that are on, soonest first. Jobs never ticked: daily ones are
     due from the first day, weekly and fortnightly ones are spread over the first week (not 20 jobs on day one),
     and monthly-or-longer ones are `unknown` until you say when you last did them (no due date, no reminder). */
  function schedule(care, today, kit) {
    const done = (care && care.done) || {}, off = (care && care.off) || {}, since = YMD.test((care && care.since) || '') ? care.since : today;
    return TASKS.map((t, i) => [t, i]).filter(([t]) => !off[t.id] && (!t.kit || !kit || kit[t.kit] !== false)).map(([t, i]) => {
      const last = YMD.test(done[t.id] || '') ? done[t.id] : null;
      if (!last && t.every >= 30) return { task: t, last: null, due: null, late: -1e9, unknown: true };
      const due = last ? addDays(last, t.every) : addDays(since, i % Math.min(t.every, 7));
      return { task: t, last, due, late: dayNum(today) - dayNum(due) };
    }).sort((a, b) => b.late - a.late || a.task.every - b.task.every);
  }
  const dueOn = (care, day, kit) => schedule(care, day, kit).filter(x => x.due && x.due <= day);
  /* For the phone: the jobs due on each of the next n days, assuming nothing more gets ticked. Daily jobs are
     left out of the text once there are bigger ones, so the notification names what you'd forget. */
  const label = t => t.s || t.t.split(':')[0];
  function plan(care, today, kit, n = 35) {
    const out = {};
    for (let i = 0; i < n; i++) {
      const d = addDays(today, i), due = dueOn(care, d, kit), big = due.filter(x => x.task.every > 1);
      const list = (big.length ? big : due).map(x => label(x.task));
      if (list.length) out[d] = (big.length ? big.length + (big.length > 1 ? ' jobs' : ' job') + ' due: ' : '') + list.slice(0, 4).join(' · ') + (list.length > 4 ? ' +' + (list.length - 4) : '');
    }
    return out;
  }
  /* A water reading against IS 10500:2012: pH 6.5–8.5 with no relaxation; TDS acceptable up to 500 mg/L,
     tolerated up to 2000 only where there is no other source. The standard sets no lower TDS limit. */
  function water(r) {
    const out = [];
    if (r && Number.isFinite(r.tds)) {
      if (r.tds > 2000) out.push({ k: 'tds', s: 'bad', t: 'TDS ' + r.tds + ' mg/L is above even the 2000 limit for water with no alternative. Don’t drink it; use purified or packaged water and get it tested.' });
      else if (r.tds > 500) out.push({ k: 'tds', s: 'warn', t: 'TDS ' + r.tds + ' mg/L is above the 500 acceptable limit (allowed up to 2000 only with no other source). Use a purifier, and check it is working.' });
      else out.push({ k: 'tds', s: 'ok', t: 'TDS ' + r.tds + ' mg/L is within the 500 acceptable limit.' + (r.tds < 50 ? ' Very low readings are normal for RO water; IS 10500 sets no minimum, and minerals come from food.' : '') });
    }
    if (r && Number.isFinite(r.ph)) {
      if (r.ph < 6.5 || r.ph > 8.5) out.push({ k: 'ph', s: 'bad', t: 'pH ' + r.ph + ' is outside 6.5–8.5, which IS 10500 does not relax. Check with a second strip, then get the water tested.' });
      else out.push({ k: 'ph', s: 'ok', t: 'pH ' + r.ph + ' is within 6.5–8.5.' });
    }
    return out;
  }
  function validCare(c, ids) {
    if (c == null) return true;
    if (typeof c !== 'object' || Array.isArray(c)) return false;
    const known = ids || TASKS.map(t => t.id);
    if (c.since != null && !YMD.test(c.since)) return false;
    if (c.done && Object.entries(c.done).some(([k, d]) => !known.includes(k) || !YMD.test(d))) return false;
    if (c.off && Object.keys(c.off).some(k => !known.includes(k))) return false;
    if (c.water && (!Array.isArray(c.water) || c.water.length > 400 || c.water.some(w => !w || !YMD.test(w.d) || (w.tds != null && !(w.tds >= 0 && w.tds < 10000)) || (w.ph != null && !(w.ph >= 0 && w.ph <= 14))))) return false;
    if (c.remind && (typeof c.remind !== 'object' || !/^\d\d:\d\d$/.test(c.remind.at || '00:00'))) return false;
    return true;
  }
  const api = { label, TASKS, SOURCES: S, schedule, dueOn, plan, water, validCare, addDays };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KitchenCare = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
