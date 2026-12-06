/* Kitchen reset: walk through every drawer, shelf and the fridge, mark each thing Keep, Throw, Ran out or
   Don't have, and get one shopping list for the next few days, split into what to order online and what to buy
   in person. Pure: the same module runs in the browser and in Node tests. */
(function (root) {
  'use strict';
  /* id, group, name, throw-if hint, what to buy if thrown or out, where (online|shop), pantry key, care job
     that buying it completes */
  const GROUPS = [
    ['clean', 'Cleaning', 'Sponges, cloths and what you wash with'],
    ['tools', 'Tools and boxes', 'Boards, pans, seals and bottles'],
    ['dry', 'Pantry', 'Flours, dals, oil and spices'],
    ['fridge', 'Fridge', 'Leftovers, dairy and vegetables']
  ];
  const ITEMS = [
    ['sponge', 'clean', 'Sponge / scrub pad', 'Older than 2 weeks, smells, or falling apart', 'Scrub sponges, pack of 3', 'online', null, 'sponge-new'],
    ['steel', 'clean', 'Steel scrubber', 'Rusty, shedding bits, or food stuck in it', 'Steel scrubbers, 2', 'online'],
    ['cloth', 'clean', 'Dish towels and cloths', 'Still smells or stained after a hot wash', 'Kitchen towels, 3', 'online', null, 'cloth'],
    ['brush', 'clean', 'Bottle brush', 'Bristles bent flat or gone black', 'Bottle brush', 'online'],
    ['soap', 'clean', 'Dish soap or bar', 'Nearly empty', 'Dishwash liquid, 500 ml', 'online'],
    ['strainer', 'clean', 'Sink strainer', 'Cracked, or slime that won’t scrub off', 'Sink strainer', 'online'],
    ['bags', 'clean', 'Dustbin bags', 'Last few left', 'Garbage bags, 1 roll', 'online'],
    ['board', 'tools', 'Cutting board', 'Deep grooves that stay stained or smelly', 'Cutting board', 'online', null, 'pans'],
    ['nonstick', 'tools', 'Non-stick pan', 'Coating peeling or deep scratches', 'Non-stick pan', 'online', null, 'pans'],
    ['boxes', 'tools', 'Plastic boxes', 'Cracked, warped, or smelly after washing', 'Food storage boxes, set', 'online'],
    ['seals', 'tools', 'Lunch-box lid seals', 'Cracked, or black spots that won’t clean', 'Spare lid seals or a new lunch box', 'online', null, 'tiffin'],
    ['gasket', 'tools', 'Cooker gaskets (3 L and 5 L)', 'Hard, cracked, leaks steam, or over a year old', 'Cooker gaskets for 3 L and 5 L (brand on the lid)', 'shop', null, 'gasket-new'],
    ['bottle', 'tools', 'Water bottles', 'Cloudy, cracked, or smelly after a deep clean', 'Steel water bottle', 'online', null, 'bottle-deep'],
    ['ladle', 'tools', 'Spatulas and ladles', 'Melted edges or cracked handles', 'Spatula', 'online'],
    ['atta', 'dry', 'Atta', 'Insects, damp lumps, or musty smell', 'Atta, 2 kg', 'online', 'atta'],
    ['rice', 'dry', 'Rice', 'Weevils or musty smell', 'Rice, 2 kg', 'online', 'rice'],
    ['rava', 'dry', 'Rava', 'Insects or webbing', 'Rava, 500 g', 'online', 'rava'],
    ['besan', 'dry', 'Besan', 'Bitter smell or insects', 'Besan, 500 g', 'online', 'besan'],
    ['poha', 'dry', 'Poha', 'Insects or stale smell', 'Poha, 500 g', 'online', 'poha'],
    ['toor', 'dry', 'Toor dal', 'Small holes in the grains or insects', 'Toor dal, 1 kg', 'online', 'toor'],
    ['moong', 'dry', 'Moong dal', 'Small holes in the grains or insects', 'Moong dal, 500 g', 'online', 'moongdal'],
    ['oats', 'dry', 'Oats', 'Insects or stale smell', 'Oats, 1 kg', 'online', 'oats'],
    ['ragi', 'dry', 'Ragi', 'Insects or musty smell', 'Ragi flour, 500 g', 'online', 'ragi'],
    ['soya', 'dry', 'Soya chunks', 'Musty or off smell', 'Soya chunks, 200 g', 'online', 'soya'],
    ['peanuts', 'dry', 'Peanuts and nuts', 'Bitter, paint-like taste (rancid)', 'Peanuts, 500 g', 'online', 'peanuts'],
    ['oil', 'dry', 'Cooking oil', 'Sticky bottle and a sharp, crayon-like smell', 'Cooking oil, 1 L', 'online', 'oil'],
    ['spices', 'dry', 'Spice powders', 'No smell when rubbed, clumped, or over a year old', 'Turmeric, chilli and coriander powder', 'online', 'turmeric'],
    ['garam', 'dry', 'Garam masala and ready masalas', 'No aroma or clumped', 'Garam masala', 'online', 'garam'],
    ['salt', 'dry', 'Salt, sugar and jaggery', 'Damp or ants', 'Jaggery, 500 g', 'online', 'jaggery'],
    ['ghee', 'dry', 'Ghee and butter', 'Sour or sharp smell, or mould', 'Ghee, 200 ml', 'online', 'ghee'],
    ['pb', 'dry', 'Peanut butter', 'Bitter or sharp smell, or mould', 'Peanut butter', 'online', 'peanutbutter'],
    ['tea', 'dry', 'Tea or coffee', 'Nearly finished', 'Tea', 'online', 'tea'],
    ['left', 'fridge', 'Cooked leftovers', 'Older than 3 to 4 days', '', 'shop'],
    ['milkold', 'fridge', 'Milk and curd', 'Past date, sour or lumpy', '', 'shop'],
    ['eggold', 'fridge', 'Eggs', 'Cracked, or they float in water', '', 'shop'],
    ['veg', 'fridge', 'Vegetables and greens', 'Slimy, mouldy, or soft and wrinkled', '', 'shop'],
    ['paste', 'fridge', 'Ginger-garlic paste and batter', 'Mould, or batter older than 3 days', 'Ginger-garlic paste', 'shop'],
    ['sauce', 'fridge', 'Opened sauces and pickles', 'Mould, bulging lid, or past date', '', 'shop']
  ].map(([id, g, n, hint, buy, via, key, care]) => ({ id, g, n, hint, buy, via, key: key || null, care: care || null }));
  /* Fresh food for one person per day; scaled by days and people. Bunches round up per 3 days. */
  const FRESH = [
    ['eggs', 'Eggs', 5, '', 'eggs'], ['chicken', 'Chicken', 250, 'g', 'chicken'], ['milk', 'Milk', 500, 'ml', 'milk'],
    ['curd', 'Curd', 200, 'g', 'curd'], ['paneer', 'Paneer', 70, 'g', 'paneer'], ['onion', 'Onion', 330, 'g', 'onion'],
    ['tomato', 'Tomato', 250, 'g', 'tomato'], ['potato', 'Potato', 170, 'g', 'potato'], ['ginger', 'Ginger', 30, 'g', 'ginger'],
    ['garlic', 'Garlic', 30, 'g', 'garlic'], ['herbs', 'Green chillies, coriander, curry leaves', 1 / 3, 'bunch', 'coriander'],
    ['lemon', 'Lemons', 1, '', 'lemon'], ['greens', 'Palak or methi', 1 / 3, 'bunch', 'spinach'],
    ['veg2', 'Two other vegetables (beans, carrot, capsicum, cabbage)', 170, 'g', 'beans'],
    ['cucumber', 'Cucumber', 0.7, '', 'cucumber'], ['banana', 'Bananas', 2, '', 'banana'], ['fruit', 'One seasonal fruit', 170, 'g', null]
  ].map(([id, n, per, unit, key]) => ({ id, n, per, unit, key }));
  const VIA = { keep: 0, toss: 1, out: 2, none: 3 };
  function amount(f, days, people) {
    const x = f.per * days * people;
    if (f.unit === 'g' || f.unit === 'ml') { const v = Math.ceil(x / 50) * 50; return v >= 1000 ? String(+(v / 1000).toFixed(2)) + (f.unit === 'g' ? ' kg' : ' L') : v + ' ' + f.unit; }
    const n = Math.max(1, Math.ceil(x));
    return f.unit ? n + ' ' + f.unit + (n > 1 ? 'es' : '') : String(n);
  }
  /* r = {st: {id: 0..3}, days, people, skip: {freshId: true}} → {online, shop, toss, fresh}; each line {id, text, key, care} */
  function list(r) {
    const st = (r && r.st) || {}, days = Math.min(14, Math.max(1, +(r && r.days) || 3)), people = Math.min(12, Math.max(1, +(r && r.people) || 1)), skip = (r && r.skip) || {};
    const online = [], shop = [], toss = [];
    ITEMS.forEach(it => {
      const v = st[it.id];
      if (v === VIA.toss) toss.push(it.n);
      if ((v === VIA.toss || v === VIA.out) && it.buy) (it.via === 'online' ? online : shop).push({ id: 'i-' + it.id, text: it.buy, key: it.key, care: it.care });
    });
    const fresh = FRESH.filter(f => !skip[f.id]).map(f => ({ id: 'f-' + f.id, text: f.n + ', ' + amount(f, days, people), key: f.key }));
    return { online, shop: shop.concat(fresh), toss, days, people };
  }
  const progress = st => ITEMS.filter(it => (st || {})[it.id] != null).length;
  function valid(r) {
    if (r == null) return true;
    if (typeof r !== 'object' || Array.isArray(r)) return false;
    if (r.st && Object.entries(r.st).some(([k, v]) => !ITEMS.some(i => i.id === k) || ![0, 1, 2, 3].includes(v))) return false;
    if (r.got && (typeof r.got !== 'object' || Array.isArray(r.got))) return false;
    if (r.days != null && !(r.days >= 1 && r.days <= 14)) return false;
    if (r.people != null && !(r.people >= 1 && r.people <= 12)) return false;
    return true;
  }
  const api = { GROUPS, ITEMS, FRESH, VIA, amount, list, progress, valid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KitchenReset = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
