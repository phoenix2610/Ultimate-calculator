(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const FT = 0.3048, IN = 0.0254, FT2 = 0.09290304, FT3 = 0.028316846592, YD3 = 0.764554857984, GAL = 3.785411784, LB = 0.45359237;
  const UNITS = { id: 'u', label: 'Units', type: 'select', seg: true, options: [['imp', 'Imperial (ft, in)'], ['met', 'Metric (m, cm)']], value: 'imp' };
  const met = (v) => v.u === 'met';
  const dual = (id, label, si, vi, sm, vm, o) => {
    o = o || {}; const sh = o.show;
    return [Object.assign({}, o, { id: id + 'I', label, type: 'number', suf: si, value: vi, show: (v) => !met(v) && (!sh || sh(v)) }), Object.assign({}, o, { id: id + 'M', label, type: 'number', suf: sm, value: vm, show: (v) => met(v) && (!sh || sh(v)) })];
  };
  const g = (v, id, fi, fm) => (met(v) ? v[id + 'M'] * (fm == null ? 1 : fm) : v[id + 'I'] * fi);
  const len = (v, id) => g(v, id, FT, 1);
  const sm = (v, id) => g(v, id, IN, 0.01);
  const mm = (v, id) => g(v, id, IN, 0.001);
  const A = (v, m2, d) => (met(v) ? F.num(m2, d == null ? 2 : d) + ' m²' : F.num(m2 / FT2, d == null ? 1 : d) + ' ft²');
  const Lf = (v, m, d) => (met(v) ? F.num(m, d == null ? 2 : d) + ' m' : F.num(m / FT, d == null ? 1 : d) + ' ft');
  const pos = (...xs) => { if (!xs.every((x) => x > 0)) UC.fail('Dimensions must be greater than zero.'); };
  const box = (title, body, sub) => '<div class="card-title"><b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</div>' + body;
  const DOOR = 21 * FT2, WIN = 15 * FT2;
  const openings = () => [{ id: 'doors', label: 'Doors', type: 'number', value: 1, half: true, step: 1, min: 0, hint: 'Deducts 21 ft² (1.95 m²) each' }, { id: 'wins', label: 'Windows', type: 'number', value: 2, half: true, step: 1, min: 0, hint: 'Deducts 15 ft² (1.39 m²) each' }];
  const roomDims = (l, w, h) => [].concat(dual('len', 'Room length', 'ft', l[0], 'm', l[1], { half: true }), dual('wid', 'Room width', 'ft', w[0], 'm', w[1], { half: true }), dual('hgt', 'Wall height', 'ft', h[0], 'm', h[1]));

  const BAGY = 0.6 * FT3 / (80 * LB);
  UC.add({
    id: 'concrete', cat: 'construction', name: 'Concrete Calculator', glyph: 'yd³', popular: true,
    desc: 'Slabs, footings, columns & stairs → cubic yards, m³ and premix bags',
    keywords: 'concrete calculator slab footing column stairs cubic yards m3 bags 80 lb 60 lb premix quikrete ready mix cement',
    related: ['rebar', 'gravel', 'fence'],
    inputs: [UNITS, { id: 'shape', label: 'Shape', type: 'select', seg: true, options: [['slab', 'Slab'], ['footing', 'Footing / wall'], ['column', 'Round column'], ['stairs', 'Stairs']], value: 'slab' }].concat(
      dual('len', 'Length', 'ft', 10, 'm', 3, { half: true, show: (v) => v.shape === 'slab' || v.shape === 'footing' }),
      dual('wid', 'Width', 'ft', 10, 'm', 3, { half: true, show: (v) => v.shape === 'slab' || v.shape === 'footing' }),
      dual('th', 'Thickness / depth', 'in', 4, 'cm', 10, { show: (v) => v.shape === 'slab' || v.shape === 'footing' }),
      dual('dia', 'Diameter', 'in', 12, 'cm', 30, { half: true, show: (v) => v.shape === 'column' }),
      dual('hgt', 'Height', 'ft', 8, 'm', 2.5, { half: true, show: (v) => v.shape === 'column' }),
      dual('sw', 'Stair width', 'ft', 4, 'm', 1.2, { half: true, show: (v) => v.shape === 'stairs' }),
      [{ id: 'steps', label: 'Number of steps', type: 'number', value: 4, step: 1, min: 1, half: true, show: (v) => v.shape === 'stairs' }],
      dual('rise', 'Riser height', 'in', 7, 'cm', 18, { half: true, show: (v) => v.shape === 'stairs' }),
      dual('run', 'Tread depth', 'in', 11, 'cm', 28, { half: true, show: (v) => v.shape === 'stairs' }),
      dual('plat', 'Top landing depth', 'in', 0, 'cm', 0, { show: (v) => v.shape === 'stairs', hint: '0 if none' }),
      [{ id: 'qty', label: 'Quantity', type: 'number', value: 1, step: 1, min: 1, half: true }, { id: 'waste', label: 'Waste / spillage', type: 'number', suf: '%', value: 5, half: true }],
      dual('price', 'Ready-mix price', 'per yd³', 165, 'per m³', 215, { unit: '$' })),
    compute(v) {
      let vol, how;
      if (v.shape === 'column') { const d = sm(v, 'dia'), h = len(v, 'hgt'); pos(d, h); vol = Math.PI * d * d / 4 * h; how = 'π × (d/2)² × h'; } else if (v.shape === 'stairs') {
        const w = len(v, 'sw'), r = sm(v, 'rise'), t = sm(v, 'run'), n = Math.round(v.steps), p = sm(v, 'plat') || 0; pos(w, r, t, n);
        vol = w * r * t * n * (n + 1) / 2 + w * p * n * r; how = 'W × R × T × n(n+1)/2 + landing';
      } else { const l = len(v, 'len'), w = len(v, 'wid'), t = sm(v, 'th'); pos(l, w, t); vol = l * w * t; how = 'L × W × T'; }
      const net = vol * v.qty, tot = net * (1 + v.waste / 100), cy = tot / YD3, cf = tot / FT3;
      const bags = met(v) ? [[20, 'kg'], [25, 'kg'], [40, 'kg']].map(([k]) => [k + ' kg bags', Math.ceil(tot / (k * BAGY))]) : [[40, 0.3], [60, 0.45], [80, 0.6]].map(([lb, y]) => [lb + ' lb bags', Math.ceil(cf / y)]);
      const kg = tot * 2400, cost = (met(v) ? tot : cy) * (met(v) ? v.priceM : v.priceI);
      return {
        results: [
          met(v) ? { label: 'Concrete needed', value: tot, fmt: 'num:3', primary: true, note: 'm³ · ' + F.num(cy, 2) + ' yd³' } : { label: 'Concrete needed', value: cy, fmt: 'num:2', primary: true, note: 'cubic yards · ' + F.num(tot, 2) + ' m³' },
          { label: 'Cubic feet', value: cf, fmt: 'num:1' },
          { label: 'Net volume (no waste)', value: met(v) ? net : net / YD3, fmt: 'num:3', note: met(v) ? 'm³' : 'yd³' },
          ...bags.map(([l, n], i) => ({ label: l, value: n, fmt: 'int', note: i === bags.length - 1 ? 'premix, if not ordering ready-mix' : '' })),
          { label: 'Approx. weight', value: met(v) ? kg / 1000 : kg / LB, fmt: met(v) ? 'num:2' : 'int', note: met(v) ? 'tonnes' : 'lb' },
          { label: 'Ready-mix cost', value: cost, fmt: 'money' },
          { label: 'Truck loads', value: Math.ceil(cy / 10), fmt: 'int', note: '≈ 10 yd³ (7.6 m³) per mixer truck' }
        ],
        steps: [S.f('Volume = ' + how + ' = ' + F.num(vol, 4) + ' m³ each'), S.f('× ' + v.qty + ' × (1 + ' + v.waste + '%) = ' + F.num(tot, 4) + ' m³'), S.f('1 yd³ = 27 ft³ = 0.7646 m³ → ' + F.num(cy, 3) + ' yd³'), S.note('Premix yield: 80 lb ≈ 0.60 ft³, 60 lb ≈ 0.45 ft³, 40 lb ≈ 0.30 ft³. For more than ~1 yd³, ready-mix is usually cheaper and easier.')]
      };
    },
    about: '<p>Order 5–10% extra for spillage, uneven sub-grade and form bulging. A standard 4-inch slab uses about 1.23 cubic yards per 100 ft². Weight assumes normal-weight concrete at ~2,400 kg/m³ (≈ 4,050 lb/yd³).</p>'
  });

  const buy = (v, L) => {
    if (met(v)) { let r = L; const t = [10, 5, 2.5, 1].map((s, i) => { const n = i === 3 ? Math.ceil(r - 1e-9) : Math.floor(r / s + 1e-9); r -= n * s; return [s, n]; }).filter((x) => x[1] > 0); return [t.map(([s, n]) => n + ' × ' + s + ' L').join(' + ') || '—', M.sum(t.map(([s, n]) => s * n))]; }
    const G = L / GAL; let five = Math.floor(G / 5 + 1e-9), rem = G - five * 5, gal = Math.floor(rem + 1e-9), q = Math.ceil((rem - gal) * 4 - 1e-9);
    if (q === 4) { gal++; q = 0; } if (gal + q / 4 > 3.75) { five++; gal = 0; q = 0; }
    const parts = [five ? five + ' × 5-gal' : '', gal ? gal + ' × 1-gal' : '', q ? q + ' qt' : ''].filter(Boolean);
    return [parts.join(' + ') || '—', (five * 5 + gal + q / 4) * GAL];
  };
  UC.add({
    id: 'paint', cat: 'construction', name: 'Paint Calculator', glyph: 'gal', popular: true,
    desc: 'Wall & ceiling area minus doors/windows → paint, cans & cost',
    keywords: 'paint calculator how much paint gallons liters wall area room coats coverage primer ceiling cost',
    related: ['wallpaper', 'drywall', 'square-footage'],
    inputs: [UNITS].concat(roomDims([14, 4.3], [12, 3.7], [8, 2.4]), [{ id: 'ceil', label: 'Paint the ceiling too', type: 'toggle', value: false }], openings(), [{ id: 'coats', label: 'Coats', type: 'number', value: 2, step: 1, min: 1, half: true }],
      dual('cov', 'Coverage', 'ft²/gal', 350, 'm²/L', 10, { half: true }), dual('price', 'Paint price', 'per gal', 38, 'per L', 10, { unit: '$', half: true }), [{ id: 'primer', label: 'Add one coat of primer', type: 'toggle', value: false, half: true }]),
    compute(v) {
      const l = len(v, 'len'), w = len(v, 'wid'), h = len(v, 'hgt'); pos(l, w, h, v.coats);
      const walls = 2 * (l + w) * h, op = v.doors * DOOR + v.wins * WIN, net = Math.max(0, walls - op), ceil = v.ceil ? l * w : 0, surf = net + ceil;
      const cov = met(v) ? v.covM : v.covI * FT2 / GAL; pos(cov);
      const liters = surf * v.coats / cov, prL = v.primer ? surf / (300 * FT2 / GAL) : 0;
      const [pkg, boughtL] = buy(v, liters), price = met(v) ? v.priceM : v.priceI * 1 / GAL, cost = boughtL * price;
      const vol = (L) => (met(v) ? F.num(L, 2) + ' L' : F.num(L / GAL, 2) + ' gal');
      return {
        results: [
          { label: 'Paint needed', value: met(v) ? liters : liters / GAL, fmt: 'num:2', primary: true, note: met(v) ? 'liters · ' + F.num(liters / GAL, 2) + ' US gal' : 'US gallons · ' + F.num(liters, 1) + ' L' },
          { label: 'Buy', value: pkg, note: vol(boughtL) + ' total' },
          { label: 'Paintable area', value: A(v, surf), note: v.coats + ' coat' + (v.coats > 1 ? 's' : '') + ' → ' + A(v, surf * v.coats, 0) },
          { label: 'Wall area (gross)', value: A(v, walls) },
          { label: 'Openings deducted', value: A(v, op) },
          v.primer ? { label: 'Primer', value: vol(prL), note: '1 coat at ~300 ft²/gal (7.4 m²/L)' } : null,
          { label: 'Paint cost', value: cost, fmt: 'money', note: 'for the cans purchased' }
        ].filter(Boolean),
        html: box('Surface breakdown', UC.breakdown([{ label: 'Walls (net)', value: net / (met(v) ? 1 : FT2) }, { label: 'Ceiling', value: ceil / (met(v) ? 1 : FT2), color: UC.color(2) }, { label: 'Doors & windows (excluded)', value: op / (met(v) ? 1 : FT2), color: UC.color(8) }], met(v) ? 'num:1' : 'num:0'), met(v) ? 'm²' : 'ft²'),
        steps: [S.f('Walls = 2 × (L + W) × H = ' + A(v, walls)), S.f('Net = walls − ' + v.doors + ' doors − ' + v.wins + ' windows' + (v.ceil ? ' + ceiling' : '') + ' = ' + A(v, surf)), S.f('Paint = area × coats ÷ coverage = ' + vol(liters))],
        note: 'Coverage varies: rough or porous surfaces and dramatic colour changes can need 20–30% more paint.'
      };
    }
  });

  UC.add({
    id: 'tile', cat: 'construction', name: 'Tile & Flooring Calculator', glyph: '▦',
    desc: 'Tiles or planks needed with grout joints, waste, boxes & cost',
    keywords: 'tile calculator flooring laminate vinyl plank hardwood tiles per box grout waste square feet floor',
    related: ['square-footage', 'deck', 'paint'],
    inputs: [UNITS].concat(dual('len', 'Area length', 'ft', 12, 'm', 3.6, { half: true }), dual('wid', 'Area width', 'ft', 10, 'm', 3, { half: true }), dual('tw', 'Tile width', 'in', 12, 'cm', 30, { half: true }), dual('tl', 'Tile length', 'in', 24, 'cm', 60, { half: true }), dual('gr', 'Grout joint', 'in', 0.125, 'mm', 3, { half: true, hint: '0 for click-lock flooring' }),
      [{ id: 'waste', label: 'Waste', type: 'number', suf: '%', value: 10, half: true, hint: '10% straight lay, 15% diagonal / herringbone' }, { id: 'box', label: 'Tiles per box', type: 'number', value: 8, step: 1, min: 1, half: true }, { id: 'price', label: 'Price per box', type: 'number', unit: '$', value: 52, half: true }]),
    compute(v) {
      const l = len(v, 'len'), w = len(v, 'wid'), tw = sm(v, 'tw'), tl = sm(v, 'tl'), gr = met(v) ? v.grM / 1000 : v.grI * IN; pos(l, w, tw, tl, v.box);
      const area = l * w, cell = (tw + gr) * (tl + gr), raw = Math.ceil(area / cell - 1e-9), tiles = Math.ceil(raw * (1 + v.waste / 100) - 1e-9), boxes = Math.ceil(tiles / v.box);
      const groutL = raw * (tw + tl) * gr * 0.008 * 1000;
      return {
        results: [
          { label: 'Tiles needed', value: tiles, fmt: 'int', primary: true, note: 'incl. ' + v.waste + '% waste (' + raw + ' without)' },
          { label: 'Boxes', value: boxes, fmt: 'int', note: boxes * v.box + ' tiles' },
          { label: 'Floor area', value: A(v, area) },
          { label: 'Coverage per box', value: A(v, v.box * tw * tl, 2) },
          { label: 'Total cost', value: boxes * v.price, fmt: 'money', note: F.money(boxes * v.price / (met(v) ? area : area / FT2)) + ' per ' + (met(v) ? 'm²' : 'ft²') },
          gr > 0 ? { label: 'Grout (approx.)', value: groutL * 1.8, fmt: 'num:1', note: 'kg at 8 mm joint depth · ' + F.num(groutL * 1.8 / LB, 0) + ' lb' } : null
        ].filter(Boolean),
        steps: [S.f('Area = ' + A(v, area)), S.f('Each tile + joint covers (w + g)(l + g) = ' + A(v, cell, 3)), S.f('Tiles = ⌈area ÷ cell⌉ = ' + raw + ' → × (1 + ' + v.waste + '%) = ' + tiles), S.f('Boxes = ⌈' + tiles + ' ÷ ' + v.box + '⌉ = ' + boxes)]
      };
    }
  });

  UC.add({
    id: 'wallpaper', cat: 'construction', name: 'Wallpaper Calculator', glyph: 'roll',
    desc: 'Rolls needed from room size, roll dimensions & pattern repeat',
    keywords: 'wallpaper calculator rolls how many rolls pattern repeat drop strips wall covering',
    related: ['paint', 'drywall'],
    inputs: [UNITS].concat(roomDims([14, 4.3], [12, 3.7], [8, 2.4]), openings(), dual('rw', 'Roll width', 'in', 20.5, 'cm', 53, { half: true }), dual('rl', 'Roll length', 'ft', 33, 'm', 10.05, { half: true }), dual('rep', 'Pattern repeat', 'in', 21, 'cm', 53, { half: true, hint: '0 for plain / random match' }),
      [{ id: 'waste', label: 'Extra', type: 'number', suf: '%', value: 10, half: true }, { id: 'price', label: 'Price per roll', type: 'number', unit: '$', value: 35 }]),
    compute(v) {
      const l = len(v, 'len'), w = len(v, 'wid'), h = len(v, 'hgt'), rw = sm(v, 'rw'), rl = len(v, 'rl'), rep = sm(v, 'rep') || 0; pos(l, w, h, rw, rl);
      const per = 2 * (l + w), wall = per * h, op = v.doors * DOOR + v.wins * WIN, net = Math.max(0, wall - op);
      const drop = h + rep + 0.1, spr = Math.floor(rl / drop + 1e-9);
      if (spr < 1) UC.fail('One roll is shorter than a single drop — choose longer rolls.');
      const strips = Math.ceil(net / (rw * h) - 1e-9), rolls = Math.ceil(strips / spr * (1 + v.waste / 100) - 1e-9);
      return {
        results: [
          { label: 'Rolls needed', value: rolls, fmt: 'int', primary: true, note: 'incl. ' + v.waste + '% extra' },
          { label: 'Strips (drops)', value: strips, fmt: 'int' },
          { label: 'Strips per roll', value: spr, fmt: 'int', note: 'drop ' + Lf(v, drop, 2) },
          { label: 'Wall area to cover', value: A(v, net) },
          { label: 'Perimeter', value: Lf(v, per) },
          { label: 'Cost', value: rolls * v.price, fmt: 'money' }
        ],
        steps: [S.f('Drop = wall height + pattern repeat + ~10 cm (4″) trim = ' + Lf(v, drop, 2)), S.f('Strips per roll = ⌊' + Lf(v, rl, 2) + ' ÷ ' + Lf(v, drop, 2) + '⌋ = ' + spr), S.f('Strips = ⌈net area ÷ (roll width × height)⌉ = ' + strips), S.f('Rolls = ⌈' + strips + ' ÷ ' + spr + ' × ' + (1 + v.waste / 100) + '⌉ = ' + rolls)],
        note: 'Buy all rolls from the same batch (dye lot) — shades can differ between batches.'
      };
    }
  });

  const BRICK = { mod: ['US modular brick', 193.7, 57.2, 92.1], queen: ['US queen brick', 193.7, 69.9, 79.4], uk: ['UK/EU standard brick', 215, 65, 102.5], cmu8: ['CMU block 8×8×16', 396.9, 193.7, 193.7], cmu6: ['CMU block 6×8×16', 396.9, 193.7, 142.9], blk: ['Metric block 440×215×100', 440, 215, 100] };
  UC.add({
    id: 'brick', cat: 'construction', name: 'Brick & Block Calculator', glyph: '▤',
    desc: 'Bricks or concrete blocks per wall plus mortar volume and bags',
    keywords: 'brick calculator block cmu cinder block masonry wall mortar bags how many bricks per square foot',
    related: ['concrete', 'fence'],
    inputs: [UNITS, { id: 'type', label: 'Unit type', type: 'select', options: Object.keys(BRICK).map((k) => [k, BRICK[k][0] + ' (' + BRICK[k].slice(1).join(' × ') + ' mm)']), value: 'mod' }].concat(
      dual('len', 'Wall length', 'ft', 20, 'm', 6, { half: true }), dual('hgt', 'Wall height', 'ft', 8, 'm', 2.4, { half: true }), dual('op', 'Openings area', 'ft²', 21, 'm²', 2, { half: true }), dual('j', 'Mortar joint', 'in', 0.375, 'mm', 10, { half: true }),
      [{ id: 'wy', label: 'Wythes (thickness)', type: 'select', seg: true, options: [[1, 'Single'], [2, 'Double']], value: 1 }, { id: 'waste', label: 'Waste', type: 'number', suf: '%', value: 5, half: true }, { id: 'price', label: 'Price per unit', type: 'number', unit: '$', value: 0.65, half: true }]),
    compute(v) {
      const [name, l, h, d] = BRICK[v.type].map((x, i) => (i ? x / 1000 : x)), L = len(v, 'len'), H = len(v, 'hgt'), j = mm(v, 'j'), op = met(v) ? v.opM : v.opI * FT2;
      pos(L, H); if (j < 0) UC.fail('Joint cannot be negative.');
      const area = Math.max(0, L * H - op), per = 1 / ((l + j) * (h + j)), n = area * per * v.wy, units = Math.ceil(n * (1 + v.waste / 100) - 1e-9);
      const mort = n * ((l + j) * (h + j) - l * h) * d * (1 + v.waste / 100);
      return {
        results: [
          { label: name.replace(/ .*/, '') === 'CMU' || /block/i.test(name) ? 'Blocks needed' : 'Bricks needed', value: units, fmt: 'int', primary: true, note: 'incl. ' + v.waste + '% waste' },
          { label: 'Per ' + (met(v) ? 'm²' : 'ft²') + ' of wall', value: met(v) ? per : per * FT2, fmt: 'num:2', note: v.wy > 1 ? '× ' + v.wy + ' wythes' : 'single wythe' },
          { label: 'Net wall area', value: A(v, area) },
          { label: 'Mortar volume', value: met(v) ? mort : mort / FT3, fmt: 'num:2', note: met(v) ? 'm³' : 'ft³' },
          met(v) ? { label: 'Mortar mix bags', value: Math.ceil(mort / (25 * 0.67 * FT3 / (80 * LB))), fmt: 'int', note: '25 kg bags (≈ 0.013 m³ each)' } : { label: 'Mortar mix bags', value: Math.ceil(mort / (0.67 * FT3)), fmt: 'int', note: '80 lb bags (≈ 0.67 ft³ each)' },
          { label: 'Units cost', value: units * v.price, fmt: 'money' }
        ],
        steps: [S.f('Units per area = 1 ÷ ((l + j)(h + j)) = 1 ÷ (' + F.num((l + j) * 1000, 1) + ' × ' + F.num((h + j) * 1000, 1) + ' mm²) = ' + F.num(per, 2) + ' /m²'), S.f('Units = ' + F.num(area, 2) + ' m² × ' + F.num(per, 2) + (v.wy > 1 ? ' × 2' : '') + ' = ' + F.num(n, 1)), S.f('Mortar per unit = ((l+j)(h+j) − l·h) × depth (bed + head joints)')],
        note: 'Mortar estimate covers bed and head joints only; add ~10% more for collar joints, droppings and tooling.'
      };
    }
  });

  UC.add({
    id: 'drywall', cat: 'construction', name: 'Drywall Calculator', glyph: '4×8',
    desc: 'Sheets of drywall / plasterboard plus screws, mud and tape',
    keywords: 'drywall calculator sheetrock plasterboard gypsum board sheets 4x8 4x12 screws joint compound mud tape',
    related: ['paint', 'square-footage'],
    inputs: [UNITS].concat(roomDims([14, 4.3], [12, 3.7], [8, 2.4]), [{ id: 'ceil', label: 'Include ceiling', type: 'toggle', value: true }], openings(),
      [{ id: 'shI', label: 'Sheet size', type: 'select', options: [[32, '4 × 8 ft (32 ft²)'], [40, '4 × 10 ft (40 ft²)'], [48, '4 × 12 ft (48 ft²)'], [54, '4.5 × 12 ft (54 ft²)']], value: 32, show: (v) => !met(v) }, { id: 'shM', label: 'Sheet size', type: 'select', options: [[2.88, '1.2 × 2.4 m (2.88 m²)'], [3.24, '1.2 × 2.7 m (3.24 m²)'], [3.6, '1.2 × 3.0 m (3.6 m²)']], value: 2.88, show: (v) => met(v) }, { id: 'waste', label: 'Waste', type: 'number', suf: '%', value: 10, half: true }, { id: 'price', label: 'Price per sheet', type: 'number', unit: '$', value: 16, half: true }]),
    compute(v) {
      const l = len(v, 'len'), w = len(v, 'wid'), h = len(v, 'hgt'); pos(l, w, h);
      const walls = Math.max(0, 2 * (l + w) * h - v.doors * DOOR - v.wins * WIN), ceil = v.ceil ? l * w : 0, area = walls + ceil;
      const sheet = met(v) ? v.shM : v.shI * FT2, sheets = Math.ceil(area * (1 + v.waste / 100) / sheet - 1e-9), ft2 = area / FT2;
      return {
        results: [
          { label: 'Sheets needed', value: sheets, fmt: 'int', primary: true, note: 'incl. ' + v.waste + '% waste' },
          { label: 'Board area', value: A(v, area), note: 'walls ' + A(v, walls, 0) + (v.ceil ? ' + ceiling ' + A(v, ceil, 0) : '') },
          { label: 'Screws (approx.)', value: Math.ceil(ft2 * 1.05 / 10) * 10, fmt: 'int', note: '≈ 1 per ft² (32 per 4×8 sheet)' },
          { label: 'Joint compound', value: met(v) ? ft2 * 0.138 * LB : ft2 * 0.138, fmt: 'num:0', note: met(v) ? 'kg ready-mixed (≈ ' + F.num(ft2 * 0.0101 * GAL, 0) + ' L)' : 'lb ready-mixed (≈ ' + F.num(ft2 * 0.0101, 1) + ' gal)' },
          { label: 'Joint tape', value: Lf(v, ft2 * 0.37 * FT, 0) },
          { label: 'Board cost', value: sheets * v.price, fmt: 'money' }
        ],
        steps: [S.f('Area = walls − openings' + (v.ceil ? ' + ceiling' : '') + ' = ' + A(v, area)), S.f('Sheets = ⌈area × ' + (1 + v.waste / 100) + ' ÷ sheet area⌉ = ' + sheets), S.note('Accessory rates per 1,000 ft² of board: ~1,000 screws, ~138 lb (≈10 gal) all-purpose compound, ~370 ft of tape.')]
      };
    }
  });

  UC.add({
    id: 'roofing', cat: 'construction', name: 'Roofing Calculator', glyph: '⌂',
    desc: 'Roof area from footprint & pitch → squares, shingle bundles, rafters',
    keywords: 'roofing calculator roof area pitch squares shingles bundles rafter length slope angle gable hip shed underlayment',
    related: ['stairs', 'board-feet'],
    inputs: [UNITS, { id: 'type', label: 'Roof type', type: 'select', seg: true, options: [['gable', 'Gable'], ['hip', 'Hip'], ['shed', 'Shed']], value: 'gable' }].concat(
      dual('len', 'Building length', 'ft', 40, 'm', 12, { half: true }), dual('wid', 'Building width (span)', 'ft', 28, 'm', 8.5, { half: true }), dual('oh', 'Eave overhang', 'ft', 1, 'm', 0.3),
      [{ id: 'pm', label: 'Pitch given as', type: 'select', seg: true, options: [['x12', 'Rise per 12'], ['deg', 'Degrees']], value: 'x12' }, { id: 'pitch', label: 'Pitch', type: 'number', suf: 'in 12', value: 6, slider: [1, 24, 0.5], show: (v) => v.pm === 'x12' }, { id: 'deg', label: 'Pitch angle', type: 'number', suf: '°', value: 26.57, slider: [3, 63, 0.5], show: (v) => v.pm === 'deg' },
        { id: 'waste', label: 'Waste', type: 'number', suf: '%', value: 10, half: true, hint: '~10% gable, ~15% hip' }, { id: 'bps', label: 'Bundles per square', type: 'number', value: 3, half: true }, { id: 'price', label: 'Price per bundle', type: 'number', unit: '$', value: 38 }]),
    compute(v) {
      const L = len(v, 'len'), W = len(v, 'wid'), o = len(v, 'oh') || 0; pos(L, W);
      const k = v.pm === 'deg' ? Math.tan(v.deg * Math.PI / 180) : v.pitch / 12;
      if (!(k > 0 && k < 6)) UC.fail('Enter a pitch between flat and very steep.');
      const fac = Math.sqrt(1 + k * k), Lp = L + 2 * o, Wp = W + 2 * o, area = Lp * Wp * fac, sq = area / FT2 / 100, sqW = sq * (1 + v.waste / 100), bundles = Math.ceil(sqW * v.bps - 1e-9);
      const shed = v.type === 'shed', run = shed ? Wp : Wp / 2, rafter = run * fac, rise = (shed ? W : W / 2) * k;
      const ridge = v.type === 'gable' ? Lp : v.type === 'hip' ? Math.max(0, L - W) : 0, hip = v.type === 'hip' ? Wp / 2 * Math.sqrt(2 + k * k) : 0;
      const drip = v.type === 'hip' ? 2 * (Lp + Wp) : 2 * Lp + (shed ? 2 : 4) * rafter, deg = Math.atan(k) * 180 / Math.PI;
      const rows = M.range(12, (i) => { const p = i + 1, kk = p / 12; const r = [p + '/12', Math.atan(kk) * 180 / Math.PI, Math.sqrt(1 + kk * kk), p <= 2 ? 'Low slope — membrane' : p <= 4 ? 'Low — shingles w/ extra underlayment' : p <= 9 ? 'Conventional' : 'Steep']; if (Math.abs(p - k * 12) < 0.5) r._hl = true; return r; });
      return {
        results: [
          { label: 'Roof area', value: A(v, area, met(v) ? 1 : 0), primary: true, note: F.num(sq, 2) + ' squares (100 ft² each)' },
          { label: 'Shingle bundles', value: bundles, fmt: 'int', note: F.num(sqW, 2) + ' squares incl. ' + v.waste + '% waste' },
          { label: 'Pitch', value: F.num(k * 12, 2) + '/12', note: F.num(deg, 2) + '° · ' + F.num(k * 100, 1) + '% grade' },
          { label: 'Slope factor', value: fac, fmt: 'fixed:4' },
          { label: 'Common rafter length', value: Lf(v, rafter, 2), note: 'incl. overhang, before plumb cuts' },
          { label: 'Ridge height above wall', value: Lf(v, rise, 2) },
          ridge ? { label: 'Ridge length', value: Lf(v, ridge) } : null,
          hip ? { label: 'Hip rafter length', value: Lf(v, hip, 2), note: '× 4 hips' } : null,
          { label: 'Drip edge', value: Lf(v, drip, 0) },
          { label: 'Underlayment rolls', value: Math.ceil(sqW / 10 - 1e-9), fmt: 'int', note: 'synthetic, ~10 squares per roll' },
          { label: 'Shingle cost', value: bundles * v.price, fmt: 'money' }
        ].filter(Boolean),
        tables: [{ title: 'Pitch reference', cols: ['Pitch', 'Angle (°)', 'Slope factor', 'Typical roofing'], fmts: ['text', 'num:1', 'fixed:3', 'text'], rows }],
        steps: [S.f('Slope factor = √(1 + (rise/12)²) = ' + F.num(fac, 4)), S.f('Area = (L + 2·overhang) × (W + 2·overhang) × factor = ' + A(v, area)), S.f('Squares = ft² ÷ 100 = ' + F.num(sq, 2)), S.f('Rafter = horizontal run × factor = ' + Lf(v, run, 2) + ' × ' + F.num(fac, 4))],
        note: 'For a uniform pitch, gable, hip and shed roofs over the same footprint have the same surface area — the shape changes ridges, hips and waste.'
      };
    }
  });

  UC.add({
    id: 'stairs', cat: 'construction', name: 'Stair Calculator', glyph: '⊿', popular: true,
    desc: 'Risers, treads, stringer length & comfort / code check with diagram',
    keywords: 'stair calculator stairs steps rise run riser tread stringer length angle code irc staircase',
    related: ['deck', 'roofing', 'concrete'],
    inputs: [UNITS].concat(dual('tr', 'Total rise (floor to floor)', 'in', 108, 'cm', 274), dual('mr', 'Maximum riser height', 'in', 7.75, 'cm', 19.6, { half: true, hint: 'IRC limit 7¾″; many codes 18–20 cm' }), dual('td', 'Tread depth (run)', 'in', 10.5, 'cm', 27, { half: true }), dual('wd', 'Stair width', 'in', 36, 'cm', 91)),
    compute(v) {
      const TR = sm(v, 'tr'), MR = sm(v, 'mr'), T = sm(v, 'td'), W = sm(v, 'wd'); pos(TR, MR, T);
      const n = Math.ceil(TR / MR - 1e-9), R = TR / n, treads = n - 1, run = treads * T, str = Math.hypot(TR, run), ang = Math.atan(R / T) * 180 / Math.PI;
      const u = met(v) ? 100 : 1 / IN, su = met(v) ? ' cm' : '″', d = (x, k) => F.num(x * u, k == null ? 2 : k) + su;
      const blondel = (2 * R + T) / IN, bl = blondel >= 24 && blondel <= 25.5 ? 'good' : blondel >= 23 && blondel <= 26.5 ? 'warn' : 'bad';
      const codeR = R <= 7.75 * IN + 1e-9, codeT = T >= 10 * IN - 1e-9;
      const sc = Math.min(330 / Math.max(run, 1e-6), 180 / TR), x0 = 30, y0 = 205; let p = 'M' + x0 + ' ' + y0, x = x0, y = y0;
      for (let i = 1; i <= n; i++) { y -= R * sc; p += ' L' + x.toFixed(1) + ' ' + y.toFixed(1); if (i < n) { x += T * sc; p += ' L' + x.toFixed(1) + ' ' + y.toFixed(1); } }
      const svg = '<svg viewBox="0 0 400 240" style="width:100%;max-width:480px;display:block;margin:auto" fill="none"><line x1="10" y1="' + y0 + '" x2="390" y2="' + y0 + '" stroke="var(--muted)" stroke-width="1"/><line x1="' + x + '" y1="' + y.toFixed(1) + '" x2="390" y2="' + y.toFixed(1) + '" stroke="var(--muted)" stroke-width="1"/><path d="' + p + '" stroke="var(--gold)" stroke-width="2.2" stroke-linejoin="round"/><line x1="' + x0 + '" y1="' + y0 + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--muted)" stroke-dasharray="5 4"/>' +
        '<text x="' + (x0 + (x - x0) / 2) + '" y="' + (y0 + 18) + '" text-anchor="middle" fill="var(--muted)" font-size="12">run ' + d(run, 1) + '</text><text x="' + Math.min(x + 8, 372) + '" y="' + ((y + y0) / 2) + '" fill="var(--muted)" font-size="12" text-anchor="' + (x + 8 > 330 ? 'end' : 'start') + '">rise ' + d(TR, 1) + '</text><text x="' + (x0 + (x - x0) * 0.55 + 6) + '" y="' + (y0 - (y0 - y) * 0.45 + 16) + '" fill="var(--muted)" font-size="11">stringer ' + d(str, 1) + '</text></svg>';
      const boards = [8, 10, 12, 14, 16, 18, 20].find((f) => f * FT >= str + 0.15);
      return {
        results: [
          { label: 'Number of risers', value: n, fmt: 'int', primary: true, note: treads + ' treads' },
          { label: 'Riser height', value: d(R, 3), tone: codeR ? 'good' : 'bad', note: codeR ? 'within IRC 7¾″ max' : 'exceeds IRC 7¾″ (19.7 cm)' },
          { label: 'Tread depth', value: d(T, 2), tone: codeT ? 'good' : 'bad', note: codeT ? 'meets IRC 10″ min' : 'below IRC 10″ (25.4 cm) min' },
          { label: 'Total run', value: d(run, 1), note: Lf(v, run, 2) },
          { label: 'Stringer length', value: d(str, 1), note: Lf(v, str, 2) + (boards && !met(v) ? ' → use a ' + boards + ' ft board' : '') },
          { label: 'Stair angle', value: ang, fmt: 'num:1', note: '°  (30–37° is ideal)', tone: ang >= 30 && ang <= 37 ? 'good' : ang <= 42 ? 'warn' : 'bad' },
          { label: 'Comfort 2R + T', value: d(2 * R + T, 1), tone: bl, note: 'ideal 24–25½″ (61–65 cm)' },
          { label: 'Stairwell footprint', value: A(v, run * W) }
        ],
        html: box('Side profile', svg, n + ' risers × ' + d(R, 2)),
        steps: [S.f('Risers = ⌈total rise ÷ max riser⌉ = ⌈' + d(TR) + ' ÷ ' + d(MR) + '⌉ = ' + n), S.f('Riser = ' + d(TR) + ' ÷ ' + n + ' = ' + d(R, 3)), S.f('Run = (risers − 1) × tread = ' + treads + ' × ' + d(T) + ' = ' + d(run)), S.f('Stringer ≈ √(rise² + run²) = ' + d(str)), S.note('Treads are one fewer than risers because the upper floor acts as the last step. Check local code — nosing, headroom (6′8″ / 2 m) and handrail rules also apply.')]
      };
    }
  });

  UC.add({
    id: 'deck', cat: 'construction', name: 'Deck Boards & Joists', glyph: '▥',
    desc: 'Decking boards, joists, screws and cost for a rectangular deck',
    keywords: 'deck calculator decking boards joists spacing screws composite deck materials',
    related: ['board-feet', 'stairs', 'tile'],
    inputs: [UNITS].concat(dual('len', 'Deck length (board direction)', 'ft', 16, 'm', 4.8, { half: true }), dual('dep', 'Deck depth (joist direction)', 'ft', 12, 'm', 3.6, { half: true }), dual('bw', 'Board width (actual)', 'in', 5.5, 'cm', 14, { half: true }), dual('gap', 'Gap between boards', 'in', 0.1875, 'mm', 5, { half: true }),
      dual('bl', 'Board stock length', 'ft', 16, 'm', 4.8, { half: true }), dual('js', 'Joist spacing (on centre)', 'in', 16, 'cm', 40, { half: true }), [{ id: 'waste', label: 'Waste', type: 'number', suf: '%', value: 10, half: true }, { id: 'price', label: 'Price per board', type: 'number', unit: '$', value: 24, half: true }]),
    compute(v) {
      const L = len(v, 'len'), D = len(v, 'dep'), bw = sm(v, 'bw'), gap = mm(v, 'gap') || 0, bl = len(v, 'bl'), js = sm(v, 'js'); pos(L, D, bw, bl, js);
      const rows = Math.ceil(D / (bw + gap) - 1e-9), pieces = bl >= L ? Math.ceil(rows / Math.floor(bl / L + 1e-9)) : Math.ceil(rows * L / bl - 1e-9);
      const boards = Math.ceil(pieces * (1 + v.waste / 100) - 1e-9), joists = Math.ceil(L / js - 1e-9) + 1, screws = rows * joists * 2;
      return {
        results: [
          { label: 'Deck boards', value: boards, fmt: 'int', primary: true, note: Lf(v, bl, 1) + ' boards incl. ' + v.waste + '% waste' },
          { label: 'Board rows', value: rows, fmt: 'int' },
          { label: 'Joists', value: joists, fmt: 'int', note: 'each ' + Lf(v, D, 1) + ' (+ 2 rim joists ' + Lf(v, L, 1) + ')' },
          { label: 'Deck screws', value: screws, fmt: 'int', note: '2 per board per joist · ≈ ' + Math.ceil(screws / 350) + ' boxes of 350' },
          { label: 'Deck area', value: A(v, L * D) },
          { label: 'Linear decking', value: Lf(v, rows * L, 0) },
          { label: 'Board cost', value: boards * v.price, fmt: 'money' }
        ],
        steps: [S.f('Rows = ⌈depth ÷ (board + gap)⌉ = ' + rows), S.f('Joists = ⌈length ÷ spacing⌉ + 1 = ' + joists), S.note(bl >= L ? 'Each stock board yields ' + Math.floor(bl / L + 1e-9) + ' full-length piece(s).' : 'Boards are shorter than the deck, so butt joints are needed — stagger them and land each joint on a joist.')]
      };
    }
  });

  UC.add({
    id: 'board-feet', cat: 'construction', name: 'Lumber Board-Feet Calculator', glyph: 'BF',
    desc: 'Board feet, cubic volume and cost of lumber',
    keywords: 'board feet calculator lumber wood volume bf hardwood price per board foot cubic meter timber',
    related: ['deck', 'roofing'],
    inputs: [{ id: 'u', label: 'Units', type: 'select', seg: true, options: [['imp', 'Imperial (in, ft)'], ['met', 'Metric (mm, m)']], value: 'imp' }].concat(dual('th', 'Thickness', 'in', 2, 'mm', 50, { half: true }), dual('wd', 'Width', 'in', 6, 'mm', 150, { half: true }), dual('ln', 'Length', 'ft', 8, 'm', 2.4, { half: true }),
      [{ id: 'qty', label: 'Pieces', type: 'number', value: 10, step: 1, min: 1, half: true }], dual('price', 'Price', 'per BF', 4.5, 'per m³', 1900, { unit: '$' })),
    compute(v) {
      const t = mm(v, 'th'), w = mm(v, 'wd'), l = len(v, 'ln'); pos(t, w, l, v.qty);
      const m3 = t * w * l * v.qty, bf = m3 / (144 * IN * IN * IN) / 1, bfp = bf / v.qty, cost = met(v) ? m3 * v.priceM : bf * v.priceI;
      const Lft = l / FT, nom = [[1, 4], [1, 6], [1, 8], [2, 4], [2, 6], [2, 8], [2, 10], [2, 12], [4, 4], [6, 6]];
      return {
        results: [
          { label: 'Board feet', value: bf, fmt: 'num:2', primary: true, note: F.num(bfp, 3) + ' BF per piece' },
          { label: 'Volume', value: m3, fmt: 'num:4', note: 'm³ · ' + F.num(m3 / FT3, 2) + ' ft³' },
          { label: 'Linear length', value: Lf(v, l * v.qty, 1) },
          { label: 'Total cost', value: cost, fmt: 'money', note: met(v) ? F.money(cost / bf) + ' per BF' : F.money(cost / m3) + ' per m³' }
        ],
        tables: [{ title: 'Common nominal sizes at ' + F.num(Lft, 2) + ' ft', cols: ['Nominal', 'Board feet / piece', 'Cost / piece'], fmts: ['text', 'num:2', 'money'], rows: nom.map(([a, b]) => { const x = a * b * Lft / 12; return [a + '×' + b, x, met(v) ? x * 144 * IN ** 3 * v.priceM : x * v.priceI]; }) }],
        steps: [S.f('BF = thickness(in) × width(in) × length(ft) ÷ 12'), S.f('= ' + F.num(t / IN, 3) + ' × ' + F.num(w / IN, 3) + ' × ' + F.num(Lft, 3) + ' ÷ 12 × ' + v.qty + ' = ' + F.num(bf, 3)), S.note('1 board foot = 144 in³ = 0.00236 m³. Hardwood is priced on nominal (rough) thickness, e.g. 8/4 = 2″.')]
      };
    }
  });

  const MAT = { gravel: ['Gravel', 1680], crushed: ['Crushed stone', 1600], pea: ['Pea gravel', 1520], river: ['River rock', 1550], sand: ['Sand (dry)', 1600], topsoil: ['Topsoil', 1300], fill: ['Fill dirt', 1450], dg: ['Decomposed granite', 1500], compost: ['Compost', 600], mulch: ['Bark mulch', 475] };
  UC.add({
    id: 'gravel', cat: 'construction', name: 'Gravel, Mulch & Soil Calculator', glyph: 'yd³',
    desc: 'Cubic yards, tons and bags for any landscaping material',
    keywords: 'gravel calculator mulch soil topsoil sand crushed stone cubic yards tons bags landscaping driveway',
    related: ['concrete', 'square-footage'],
    inputs: [UNITS, { id: 'mat', label: 'Material', type: 'select', options: Object.keys(MAT).map((k) => [k, MAT[k][0] + ' (~' + MAT[k][1] + ' kg/m³)']), value: 'gravel' }, { id: 'shape', label: 'Area shape', type: 'select', seg: true, options: [['rect', 'Rectangle'], ['circle', 'Circle'], ['tri', 'Triangle']], value: 'rect' }].concat(
      dual('a', 'Length / base', 'ft', 20, 'm', 6, { half: true, show: (v) => v.shape !== 'circle' }), dual('b', 'Width / height', 'ft', 10, 'm', 3, { half: true, show: (v) => v.shape !== 'circle' }), dual('dia', 'Diameter', 'ft', 12, 'm', 3.6, { show: (v) => v.shape === 'circle' }), dual('dp', 'Depth', 'in', 3, 'cm', 7.5),
      [{ id: 'per', label: 'Priced', type: 'select', seg: true, options: [['vol', 'by volume'], ['wt', 'by weight']], value: 'vol', half: true }], dual('price', 'Price', 'per yd³ / ton', 45, 'per m³ / tonne', 55, { unit: '$', half: true })),
    compute(v) {
      const dp = sm(v, 'dp'); let area;
      if (v.shape === 'circle') { const d = len(v, 'dia'); pos(d); area = Math.PI * d * d / 4; } else { const a = len(v, 'a'), b = len(v, 'b'); pos(a, b); area = v.shape === 'tri' ? a * b / 2 : a * b; }
      pos(dp);
      const m3 = area * dp, [name, rho] = MAT[v.mat], kg = m3 * rho, yd = m3 / YD3, tons = kg / LB / 2000;
      const cost = (v.per === 'vol' ? (met(v) ? m3 : yd) : met(v) ? kg / 1000 : tons) * (met(v) ? v.priceM : v.priceI);
      return {
        results: [
          met(v) ? { label: name + ' needed', value: m3, fmt: 'num:2', primary: true, note: 'm³ · ' + F.num(yd, 2) + ' yd³' } : { label: name + ' needed', value: yd, fmt: 'num:2', primary: true, note: 'cubic yards · ' + F.num(m3, 2) + ' m³' },
          { label: 'Weight', value: met(v) ? kg / 1000 : tons, fmt: 'num:2', note: met(v) ? 'tonnes · ' + F.num(tons, 2) + ' US tons' : 'US tons · ' + F.num(kg / 1000, 2) + ' tonnes' },
          { label: 'Cubic feet', value: m3 / FT3, fmt: 'num:1' },
          { label: 'Area covered', value: A(v, area) },
          met(v) ? { label: '50 L bags', value: Math.ceil(m3 / 0.05 - 1e-9), fmt: 'int' } : { label: '2 ft³ bags', value: Math.ceil(m3 / FT3 / 2 - 1e-9), fmt: 'int', note: '≈ ' + Math.ceil(m3 / FT3 / 0.5 - 1e-9) + ' × 0.5 ft³ (50 lb) bags' },
          { label: 'Estimated cost', value: cost, fmt: 'money' }
        ],
        steps: [S.f('Volume = area × depth = ' + A(v, area) + ' × ' + (met(v) ? F.num(dp * 100, 1) + ' cm' : F.num(dp / IN, 2) + ' in') + ' = ' + F.num(m3, 3) + ' m³'), S.f('Weight = volume × density = ' + F.num(m3, 3) + ' × ' + rho + ' kg/m³ = ' + F.num(kg, 0) + ' kg'), S.note('Densities are typical dry values; wet material can weigh 10–20% more. Recommended depths: mulch 2–3″, driveway gravel 4–6″, pea-gravel paths 2–3″.')]
      };
    }
  });

  UC.add({
    id: 'fence', cat: 'construction', name: 'Fence Calculator', glyph: '╫',
    desc: 'Posts, rails, pickets and post-hole concrete for a fence line',
    keywords: 'fence calculator posts rails pickets privacy fence picket fence post hole concrete bags gate',
    related: ['concrete', 'deck'],
    inputs: [UNITS].concat(dual('len', 'Total fence length', 'ft', 150, 'm', 45), dual('sp', 'Post spacing', 'ft', 8, 'm', 2.4, { half: true }), [{ id: 'gates', label: 'Gates', type: 'number', value: 1, step: 1, min: 0, half: true }], dual('gw', 'Gate width', 'ft', 4, 'm', 1.2, { half: true, show: (v) => v.gates > 0 }),
      [{ id: 'rails', label: 'Rails per section', type: 'number', value: 3, step: 1, min: 0, half: true }], dual('pw', 'Picket width', 'in', 5.5, 'cm', 14, { half: true }), dual('pg', 'Gap between pickets', 'in', 0, 'cm', 0, { half: true, hint: '0 for a privacy fence' }), dual('fh', 'Fence height', 'ft', 6, 'm', 1.8),
      dual('hd', 'Post hole diameter', 'in', 10, 'cm', 25, { half: true }), dual('hdp', 'Post hole depth', 'in', 24, 'cm', 60, { half: true }), dual('ps', 'Post size (square)', 'in', 3.5, 'cm', 9)),
    compute(v) {
      const L = len(v, 'len'), sp = len(v, 'sp'), gw = v.gates > 0 ? len(v, 'gw') : 0, pw = sm(v, 'pw'), pg = sm(v, 'pg') || 0, fh = len(v, 'fh'), hd = sm(v, 'hd'), dp = sm(v, 'hdp'), ps = sm(v, 'ps');
      pos(L, sp, pw, fh, hd, dp, ps);
      const run = L - v.gates * gw;
      if (run <= 0) UC.fail('Gates are wider than the fence.');
      if (ps >= hd) UC.fail('Post hole must be wider than the post.');
      const sec = Math.ceil(run / sp - 1e-9), posts = sec + 1 + v.gates, pickets = Math.ceil(run / (pw + pg) - 1e-9);
      const conc = (Math.PI * hd * hd / 4 - ps * ps) * dp * posts;
      return {
        results: [
          { label: 'Posts', value: posts, fmt: 'int', primary: true, note: 'each ≥ ' + Lf(v, fh + dp, 1) + ' long (height + embedment)' },
          { label: 'Sections', value: sec, fmt: 'int', note: 'actual spacing ' + Lf(v, run / sec, 2) },
          { label: 'Rails', value: sec * v.rails, fmt: 'int', note: v.rails + ' per section' },
          { label: 'Pickets / boards', value: pickets, fmt: 'int', note: Lf(v, fh, 1) + ' tall' },
          { label: 'Post-hole concrete', value: met(v) ? conc : conc / FT3, fmt: 'num:2', note: met(v) ? 'm³' : 'ft³' },
          met(v) ? { label: 'Concrete bags', value: Math.ceil(conc / (25 * BAGY) - 1e-9), fmt: 'int', note: '25 kg premix' } : { label: 'Concrete bags', value: Math.ceil(conc / FT3 / 0.375 - 1e-9), fmt: 'int', note: '50 lb fast-setting (0.375 ft³) · or ' + Math.ceil(conc / FT3 / 0.6 - 1e-9) + ' × 80 lb' },
          { label: 'Fenced length', value: Lf(v, run), note: v.gates ? 'plus ' + v.gates + ' gate(s)' : '' }
        ],
        steps: [S.f('Sections = ⌈(length − gates) ÷ spacing⌉ = ' + sec), S.f('Posts = sections + 1 + gates = ' + posts), S.f('Pickets = ⌈fence length ÷ (picket + gap)⌉ = ' + pickets), S.f('Concrete per hole = (π d²/4 − post²) × depth'), S.note('Assumes one straight run. Add one post for every corner or end of a separate run. Rule of thumb: bury ⅓ of the post’s above-ground height, below the frost line.')]
      };
    }
  });

  const dim = (s, ft) => {
    s = s.trim().replace(/[′’]/g, "'").replace(/[″”]/g, '"');
    const k = (x) => (ft ? x : x * FT);
    let m = s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|in)?)?$/i);
    if (m) return k(Number(m[1]) + (m[2] ? Number(m[2]) / 12 : 0));
    m = s.match(/^(\d+(?:\.\d+)?)\s*(?:"|in)$/i);
    if (m) return k(Number(m[1]) / 12);
    m = s.match(/^(\d+(?:\.\d+)?)\s*(m|cm)$/i);
    if (m) { const x = Number(m[1]) / (m[2].toLowerCase() === 'cm' ? 100 : 1); return ft ? x / FT : x; }
    m = s.match(/^\d+(?:\.\d+)?$/);
    return m ? Number(s) : NaN;
  };
  UC.add({
    id: 'square-footage', cat: 'construction', name: 'Square Footage of Rooms', glyph: 'ft²', charts: true, popular: true,
    desc: 'Add up many rooms (“12x14”, “10′6″ x 9′”) and subtract cut-outs',
    keywords: 'square footage calculator room area square feet square meters floor plan house size multiple rooms flooring',
    related: ['tile', 'paint', 'btu'],
    inputs: [
      { id: 'u', label: 'Dimensions in', type: 'select', seg: true, options: [['ft', 'Feet'], ['m', 'Metres']], value: 'ft' },
      { id: 'rooms', label: 'Rooms — one per line: name: length x width (prefix “-” to subtract)', type: 'textarea', rows: 8, value: 'Living room: 18\' x 14\'6"\nKitchen: 12 x 11.5\nBedroom 1: 13 x 12\nBedroom 2: 11 x 10\nBathroom: 8 x 5\nHallway: 3.5 x 12\nStair opening: -3 x 10' },
      { id: 'price', label: 'Cost per square unit (optional)', type: 'number', unit: '$', value: 4.5, optional: true }
    ],
    compute(v) {
      const rows = [], ft = v.u === 'ft';
      String(v.rooms).split('\n').forEach((line, i) => {
        line = line.trim(); if (!line || line[0] === '#') return;
        let name = 'Area ' + (i + 1), expr = line;
        const c = line.indexOf(':'); if (c >= 0) { name = line.slice(0, c).trim() || name; expr = line.slice(c + 1).trim(); }
        let sign = 1; if (/^[-−]/.test(expr)) { sign = -1; expr = expr.slice(1); }
        const parts = expr.split(/\s*(?:x|×|\*|by)\s*/i).filter((p) => p !== '');
        const d = parts.map((p) => dim(p, ft));
        if (!parts.length || parts.length > 2 || d.some((x) => !(x > 0))) UC.fail('Line ' + (i + 1) + ': could not read “' + line + '”. Use e.g. 12 x 14 or 10\'6" x 9\'.');
        rows.push([name, parts.length === 2 ? F.num(d[0], 2) + ' × ' + F.num(d[1], 2) : 'area', sign * (parts.length === 2 ? d[0] * d[1] : d[0])]);
      });
      if (!rows.length) UC.fail('Enter at least one room.');
      const tot = M.sum(rows.map((r) => r[2])), m2 = ft ? tot * FT2 : tot, f2 = m2 / FT2, un = ft ? 'ft²' : 'm²';
      return {
        results: [
          { label: 'Total area', value: tot, fmt: 'num:2', primary: true, note: un + ' · ' + rows.length + ' entries' },
          ft ? { label: 'Square metres', value: m2, fmt: 'num:2' } : { label: 'Square feet', value: f2, fmt: 'num:1' },
          { label: 'Square yards', value: f2 / 9, fmt: 'num:2' },
          { label: 'Acres', value: f2 / 43560, fmt: 'num:5' },
          v.price > 0 ? { label: 'Estimated cost', value: tot * v.price, fmt: 'money', note: F.money(v.price) + ' per ' + un } : null
        ].filter(Boolean),
        charts: [{ type: 'bar', title: 'Area by room', horizontal: true, labels: rows.map((r) => r[0]), series: [{ label: un, data: rows.map((r) => r[2]), colors: rows.map((r, i) => (r[2] < 0 ? UC.color(3) : UC.color(i % 3 ? 0 : 2))) }], legend: false, height: 60 + rows.length * 28 }],
        tables: [{ title: 'Rooms', cols: ['Room', 'Dimensions (' + (ft ? 'ft' : 'm') + ')', 'Area (' + un + ')'], fmts: ['text', 'text', 'num:2'], rows, foot: ['Total', '', tot] }],
        steps: [S.f('Area = Σ length × width = ' + rows.map((r) => F.num(r[2], 1)).join(' + ').replace(/\+ -/g, '− ') + ' = ' + F.num(tot, 2) + ' ' + un), S.note('Mixed units are converted: 14\'6" → 14.5 ft, 30in, 3.5m and 350cm are also understood.')]
      };
    }
  });

  const ESTAR = [[150, 5000], [250, 6000], [300, 7000], [350, 8000], [400, 9000], [450, 10000], [550, 12000], [700, 14000], [1000, 18000], [1200, 21000], [1400, 23000], [1500, 24000], [2000, 30000], [2500, 34000]];
  const UNITSZ = [5000, 6000, 8000, 10000, 12000, 14000, 18000, 24000, 30000, 36000, 42000, 48000, 60000];
  UC.add({
    id: 'btu', cat: 'construction', name: 'HVAC BTU Calculator', glyph: 'BTU',
    desc: 'Air-conditioner and heating size for a room by area and climate',
    keywords: 'btu calculator air conditioner size ac sizing heating hvac tons room size mini split energy star climate',
    related: ['r-value', 'square-footage', 'home-energy'],
    inputs: [UNITS].concat(roomDims([20, 6], [15, 4.5], [8, 2.4]), [
      { id: 'zone', label: 'Climate', type: 'select', options: [['1', 'Hot (zone 1 — e.g. Florida, Gulf, tropics)'], ['2', 'Warm (zone 2)'], ['3', 'Mixed / temperate (zone 3)'], ['4', 'Cool (zone 4)'], ['5', 'Cold (zone 5+)']], value: '3' },
      { id: 'ins', label: 'Insulation', type: 'select', seg: true, options: [['poor', 'Poor'], ['avg', 'Average'], ['good', 'Good']], value: 'avg' },
      { id: 'sun', label: 'Sun exposure', type: 'select', seg: true, options: [['shade', 'Shaded'], ['normal', 'Normal'], ['sunny', 'Very sunny']], value: 'normal' },
      { id: 'ppl', label: 'Regular occupants', type: 'number', value: 2, step: 1, min: 1, half: true },
      { id: 'kit', label: 'Room is a kitchen', type: 'toggle', value: false, half: true }]),
    compute(v) {
      const l = len(v, 'len'), w = len(v, 'wid'), h = len(v, 'hgt'); pos(l, w, h);
      const ft2 = l * w / FT2, hr = h / (8 * FT);
      const base = ft2 < 100 ? 5000 : ft2 > 2500 ? 34000 * ft2 / 2500 : ESTAR.find((r) => ft2 <= r[0])[1];
      const sun = { shade: 0.9, normal: 1, sunny: 1.1 }[v.sun], ins = { poor: 1.2, avg: 1, good: 0.9 }[v.ins], clim = { 1: 1.1, 2: 1.05, 3: 1, 4: 0.95, 5: 0.9 }[v.zone];
      const ppl = Math.max(0, v.ppl - 2) * 600, kit = v.kit ? 4000 : 0;
      const cool = base * hr * sun * ins * clim + ppl + kit, heat = ft2 * { 1: 32.5, 2: 37.5, 3: 42.5, 4: 47.5, 5: 55 }[v.zone] * hr * ins;
      const rec = UNITSZ.find((x) => x >= cool * 0.98) || Math.ceil(cool / 12000) * 12000;
      const rows = ESTAR.map((r, i) => { const x = [(i ? ESTAR[i - 1][0] : 100) + '–' + r[0] + ' ft²', F.num((i ? ESTAR[i - 1][0] : 100) * FT2, 0) + '–' + F.num(r[0] * FT2, 0) + ' m²', r[1]]; if (base === r[1] && ft2 >= 100 && ft2 <= 2500) x._hl = true; return x; });
      return {
        results: [
          { label: 'Cooling capacity', value: cool, fmt: 'int', primary: true, note: 'BTU/h · ' + F.num(cool / 12000, 2) + ' tons · ' + F.num(cool * 0.29307107 / 1000, 2) + ' kW' },
          { label: 'Suggested AC size', value: F.int(rec) + ' BTU/h', note: F.num(rec / 12000, 2) + ' ton · next standard size up' },
          { label: 'Heating capacity', value: heat, fmt: 'int', note: 'BTU/h · ' + F.num(heat * 0.29307107 / 1000, 2) + ' kW' },
          { label: 'Room area', value: A(v, l * w), note: 'volume ' + (met(v) ? F.num(l * w * h, 1) + ' m³' : F.num(l * w * h / FT3, 0) + ' ft³') },
          { label: 'Cooling per area', value: met(v) ? cool * 0.29307107 / (l * w) : cool / ft2, fmt: 'num:0', note: met(v) ? 'W/m²' : 'BTU/h per ft²' }
        ],
        tables: [{ title: 'ENERGY STAR room AC sizing', cols: ['Area (ft²)', 'Area (m²)', 'BTU/h'], fmts: ['text', 'text', 'int'], rows }],
        steps: [S.f('Base (ENERGY STAR, ' + F.num(ft2, 0) + ' ft²) = ' + F.int(base) + ' BTU/h'), S.f('× ceiling ' + F.num(hr, 2) + ' × sun ' + sun + ' × insulation ' + ins + ' × climate ' + clim), S.f('+ ' + F.int(ppl) + ' (600 per occupant over 2) + ' + F.int(kit) + ' (kitchen) = ' + F.int(cool) + ' BTU/h'), S.f('Heating ≈ area × ' + { 1: 32.5, 2: 37.5, 3: 42.5, 4: 47.5, 5: 55 }[v.zone] + ' BTU/h per ft² (climate rule of thumb)')],
        note: 'Rule-of-thumb sizing for a single room. Whole-house systems should be sized with a Manual J load calculation — oversized AC short-cycles and dehumidifies poorly.'
      };
    }
  });

  const RMAT = { none: ['— none —', 0], fgb: ['Fiberglass batt', 3.2], fgl: ['Blown fiberglass', 2.5], cel: ['Blown cellulose', 3.6], mw: ['Mineral wool batt', 3.3], eps: ['EPS rigid foam', 4.0], xps: ['XPS rigid foam', 5.0], iso: ['Polyiso rigid foam', 6.0], ocf: ['Open-cell spray foam', 3.7], ccf: ['Closed-cell spray foam', 6.5], ply: ['Plywood', 1.25], osb: ['OSB sheathing', 1.4], gyp: ['Gypsum drywall', 0.9], wood: ['Softwood lumber', 1.25], brick: ['Common brick', 0.2], conc: ['Concrete', 0.08], straw: ['Straw bale', 1.45] };
  const ROPT = Object.keys(RMAT).map((k) => [k, RMAT[k][0] + (RMAT[k][1] ? ' (R-' + RMAT[k][1] + '/in)' : '')]);
  UC.add({
    id: 'r-value', cat: 'construction', name: 'Insulation R-Value Calculator', glyph: 'R', charts: true,
    desc: 'Total R / RSI of a wall or roof assembly, U-factor and heat loss',
    keywords: 'insulation r-value calculator rsi u-value u-factor heat loss wall assembly fiberglass foam cellulose thermal resistance',
    related: ['btu', 'home-energy'],
    inputs: [{ id: 'u', label: 'Units', type: 'select', seg: true, options: [['imp', 'Imperial (in, R, °F)'], ['met', 'Metric (mm, RSI, °C)']], value: 'imp' }].concat(...[[1, 'fgb', 3.5, 89], [2, 'xps', 1, 25], [3, 'gyp', 0.5, 12.7]].map(([i, m, ti, tm]) => [{ id: 'm' + i, label: 'Layer ' + i, type: 'select', options: ROPT, value: m, half: true }].concat(dual('t' + i, 'Thickness', 'in', ti, 'mm', tm, { half: true, show: (v) => v['m' + i] !== 'none' }))),
      [{ id: 'film', label: 'Include air films (inside 0.68 + outside 0.17)', type: 'toggle', value: true }], dual('area', 'Area', 'ft²', 1000, 'm²', 93, { half: true }), dual('dt', 'Indoor–outdoor ΔT', '°F', 40, '°C', 22, { half: true })),
    compute(v) {
      const layers = [1, 2, 3].filter((i) => v['m' + i] !== 'none').map((i) => { const t = mm(v, 't' + i); if (!(t > 0)) UC.fail('Layer ' + i + ' thickness must be positive.'); return [RMAT[v['m' + i]][0], t / IN * RMAT[v['m' + i]][1], t]; });
      if (v.film) layers.push(['Air films', 0.85, 0]);
      if (!layers.length) UC.fail('Choose at least one layer.');
      const R = M.sum(layers.map((x) => x[1])), RSI = R * 0.1761102, U = 1 / R, Usi = 1 / RSI;
      const aM = met(v) ? v.areaM : v.areaI * FT2, dtK = met(v) ? v.dtM : v.dtI * 5 / 9, W = aM * dtK / RSI;
      return {
        results: [
          met(v) ? { label: 'Total RSI', value: RSI, fmt: 'num:2', primary: true, note: 'm²·K/W · R-' + F.num(R, 1) + ' imperial' } : { label: 'Total R-value', value: R, fmt: 'num:1', primary: true, note: 'ft²·°F·h/BTU · RSI ' + F.num(RSI, 2) },
          { label: 'U-factor', value: met(v) ? Usi : U, fmt: 'fixed:3', note: met(v) ? 'W/m²·K' : 'BTU/h·ft²·°F' },
          { label: 'Heat loss', value: met(v) ? W : W * 3.412142, fmt: 'int', note: met(v) ? 'W · ' + F.int(W * 3.412142) + ' BTU/h' : 'BTU/h · ' + F.int(W) + ' W' },
          { label: 'Daily energy', value: W * 24 / 1000, fmt: 'num:1', note: 'kWh at constant ΔT' },
          { label: 'Total thickness', value: met(v) ? M.sum(layers.map((x) => x[2])) * 1000 : M.sum(layers.map((x) => x[2])) / IN, fmt: 'num:1', note: met(v) ? 'mm' : 'in' }
        ],
        charts: [{ type: 'doughnut', title: 'Where the R-value comes from', labels: layers.map((x) => x[0]), series: [{ label: 'R', data: layers.map((x) => M.round(met(v) ? x[1] * 0.1761102 : x[1], 2)) }], fmt: 'num:2' }],
        tables: [{ title: 'Recommended levels (US DOE / IECC, wood frame)', cols: ['Climate zone', 'Attic', 'Wall cavity', 'Floor'], rows: [['1 (hot)', 'R30–R49', 'R13', 'R13'], ['2', 'R30–R60', 'R13', 'R13'], ['3', 'R30–R60', 'R20 or R13+5ci', 'R19–R25'], ['4', 'R38–R60', 'R20 or R13+5ci', 'R25–R30'], ['5–8 (cold)', 'R49–R60', 'R20+5ci or R13+10ci', 'R25–R30']] }],
        steps: [S.f('R_total = Σ thickness × R per inch' + (v.film ? ' + 0.85 (air films)' : '') + ' = ' + layers.map((x) => F.num(x[1], 2)).join(' + ') + ' = ' + F.num(R, 2)), S.f('U = 1 / R = ' + F.num(U, 4)), S.f('Q = A × ΔT ÷ R (series layers add; framing bridges lower the real-world value)')],
        note: 'R-values per inch are typical published values. Studs and joists create thermal bridges, so a whole-wall R-value is usually 10–25% lower than the cavity value.'
      };
    }
  });

  const REB_I = { 3: 0.376, 4: 0.668, 5: 1.043, 6: 1.502 }, REB_M = { 10: 0.617, 12: 0.888, 16: 1.578, 20: 2.466 };
  UC.add({
    id: 'rebar', cat: 'construction', name: 'Rebar Grid Calculator', glyph: '#4',
    desc: 'Bars, total length, laps, weight and ties for a slab grid',
    keywords: 'rebar calculator reinforcement slab grid steel bars spacing weight ties lap splice #4 12mm',
    related: ['concrete'],
    inputs: [UNITS].concat(dual('len', 'Slab length', 'ft', 20, 'm', 6, { half: true }), dual('wid', 'Slab width', 'ft', 16, 'm', 5, { half: true }), dual('sp', 'Bar spacing (on centre)', 'in', 12, 'cm', 30, { half: true }), dual('cv', 'Edge cover', 'in', 3, 'cm', 7.5, { half: true }),
      [{ id: 'barI', label: 'Bar size', type: 'select', options: [['3', '#3 (3/8″)'], ['4', '#4 (1/2″)'], ['5', '#5 (5/8″)'], ['6', '#6 (3/4″)']], value: '4', half: true, show: (v) => !met(v) }, { id: 'barM', label: 'Bar size', type: 'select', options: [['10', '10 mm'], ['12', '12 mm'], ['16', '16 mm'], ['20', '20 mm']], value: '12', half: true, show: (v) => met(v) }],
      dual('stock', 'Stock bar length', 'ft', 20, 'm', 6, { half: true }), [{ id: 'lap', label: 'Lap splice', type: 'number', suf: '× bar Ø', value: 40, half: true }, { id: 'waste', label: 'Waste', type: 'number', suf: '%', value: 5, half: true }]),
    compute(v) {
      const L = len(v, 'len'), W = len(v, 'wid'), s = sm(v, 'sp'), c = sm(v, 'cv') || 0, st = len(v, 'stock'); pos(L, W, s, st);
      const dia = met(v) ? v.barM / 1000 : v.barI / 8 * IN, kgm = met(v) ? REB_M[v.barM] : REB_I[v.barI] * LB / FT, lap = v.lap * dia;
      const Lc = L - 2 * c, Wc = W - 2 * c;
      if (Lc <= 0 || Wc <= 0) UC.fail('Edge cover is larger than the slab.');
      if (lap >= st) UC.fail('Lap length must be shorter than the stock bar.');
      const run = (x) => (x <= st ? x : x + Math.ceil((x - st) / (st - lap) - 1e-9) * lap);
      const nL = Math.floor(Wc / s + 1e-9) + 1, nW = Math.floor(Lc / s + 1e-9) + 1;
      const tot = (nL * run(Lc) + nW * run(Wc)) * (1 + v.waste / 100), bars = Math.ceil(tot / st - 1e-9), kg = tot * kgm;
      return {
        results: [
          { label: 'Stock bars', value: bars, fmt: 'int', primary: true, note: Lf(v, st, 0) + ' lengths incl. ' + v.waste + '% waste' },
          { label: 'Total length', value: Lf(v, tot, 0) },
          { label: 'Bars along length', value: nL, fmt: 'int', note: 'each ' + Lf(v, Lc, 2) + (Lc > st ? ' (spliced)' : '') },
          { label: 'Bars along width', value: nW, fmt: 'int', note: 'each ' + Lf(v, Wc, 2) + (Wc > st ? ' (spliced)' : '') },
          { label: 'Steel weight', value: met(v) ? kg : kg / LB, fmt: 'int', note: met(v) ? 'kg · ' + F.num(kgm, 3) + ' kg/m' : 'lb · ' + F.num(kgm * FT / LB, 3) + ' lb/ft' },
          { label: 'Tie points', value: nL * nW, fmt: 'int', note: 'grid intersections' },
          { label: 'Lap length', value: met(v) ? F.num(lap * 100, 1) + ' cm' : F.num(lap / IN, 1) + ' in' }
        ],
        steps: [S.f('Bars along length = ⌊(W − 2·cover) ÷ spacing⌋ + 1 = ' + nL), S.f('Bars along width = ⌊(L − 2·cover) ÷ spacing⌋ + 1 = ' + nW), S.f('Runs longer than a stock bar get a lap of ' + v.lap + ' × Ø per splice'), S.note('Stock-bar count assumes offcuts can be reused; real cutting lists may need a few more bars.')]
      };
    }
  });

  UC.add({
    id: 'home-energy', cat: 'construction', name: 'Home Electrical Load & Energy', glyph: 'kWh', charts: true,
    desc: 'Appliance list → daily kWh, monthly bill, connected load & amps',
    keywords: 'home energy calculator electricity usage appliance kwh electric bill electrical load amps panel watts',
    related: ['btu', 'r-value'],
    inputs: [
      { id: 'list', label: 'Appliances — name, watts, hours/day, quantity (optional)', type: 'textarea', rows: 10, value: 'Refrigerator, 150, 8\nAir conditioner, 1500, 6\nWater heater, 4000, 3\nLED lighting, 10, 5, 12\nTelevision, 120, 4\nComputer, 200, 6\nWashing machine, 500, 0.5\nClothes dryer, 3000, 0.7\nMicrowave, 1100, 0.3\nDishwasher, 1800, 1\nWi-Fi router, 12, 24' },
      { id: 'rate', label: 'Electricity price', type: 'number', unit: '$', suf: 'per kWh', value: 0.17, half: true },
      { id: 'volt', label: 'Supply voltage', type: 'select', options: [[120, '120 V'], [230, '230 V'], [240, '240 V']], value: 120, half: true }
    ],
    compute(v) {
      const items = [];
      String(v.list).split('\n').forEach((line, i) => {
        if (!line.trim() || line.trim()[0] === '#') return;
        const p = line.split(/[,;\t]/).map((x) => x.trim());
        const w = Number(p[1]), h = Number(p[2]), q = p[3] ? Number(p[3]) : 1;
        if (p.length < 3 || !(w >= 0) || !(h >= 0 && h <= 24) || !(q > 0)) UC.fail('Line ' + (i + 1) + ': use “name, watts, hours/day[, qty]” (hours 0–24).');
        items.push({ n: p[0] || 'Item ' + (i + 1), w, h, q, kwh: w * h * q / 1000 });
      });
      if (!items.length) UC.fail('Add at least one appliance.');
      items.sort((a, b) => b.kwh - a.kwh);
      const day = M.sum(items.map((x) => x.kwh)), mo = day * 30.4375, conn = M.sum(items.map((x) => x.w * x.q)), dem = Math.min(conn, 10000) + Math.max(0, conn - 10000) * 0.4;
      return {
        results: [
          { label: 'Monthly energy', value: mo, fmt: 'num:0', primary: true, note: 'kWh · ' + F.num(day, 1) + ' kWh/day' },
          { label: 'Monthly cost', value: mo * v.rate, fmt: 'money' },
          { label: 'Yearly cost', value: mo * 12 * v.rate, fmt: 'money', note: F.int(mo * 12) + ' kWh/yr' },
          { label: 'Connected load', value: conn, fmt: 'int', note: 'W if everything ran at once · ' + F.num(conn / v.volt, 1) + ' A' },
          { label: 'Estimated demand', value: dem / v.volt, fmt: 'num:0', note: 'A — first 10 kW at 100%, rest at 40%' },
          { label: 'Biggest user', value: items[0].n, note: F.pct(items[0].kwh / day * 100, 0) + ' of energy' }
        ],
        charts: [{ type: 'doughnut', title: 'Monthly kWh by appliance', labels: items.map((x) => x.n), series: [{ label: 'kWh', data: items.map((x) => M.round(x.kwh * 30.4375, 1)) }], fmt: 'num:1' }],
        tables: [{ title: 'Appliances', cols: ['Appliance', 'Watts', 'Hours/day', 'Qty', 'kWh/month', 'Cost/month'], fmts: ['text', 'int', 'num:2', 'int', 'num:1', 'money'], rows: items.map((x) => [x.n, x.w, x.h, x.q, x.kwh * 30.4375, x.kwh * 30.4375 * v.rate]), foot: ['Total', conn, '', '', mo, mo * v.rate] }],
        steps: [S.f('kWh/day = watts × hours × qty ÷ 1000'), S.f('Monthly = ' + F.num(day, 2) + ' × 30.44 days = ' + F.num(mo, 1) + ' kWh'), S.f('Amps = watts ÷ volts = ' + F.int(conn) + ' ÷ ' + v.volt)],
        note: 'For cycling appliances (fridge, AC, heaters) enter the hours the compressor/element actually runs, not the hours it is plugged in. Demand estimate is a simplified NEC-style factor, not a substitute for a panel load calculation.'
      };
    }
  });

  UC.add({
    id: 'pool-volume', cat: 'construction', name: 'Pool & Water Tank Volume', glyph: 'gal', charts: true,
    desc: 'Gallons / litres for pools and tanks plus fill time and water cost',
    keywords: 'pool volume calculator gallons liters swimming pool water tank capacity fill time hose flow rate cylinder',
    related: ['concrete', 'gravel'],
    inputs: [UNITS, { id: 'shape', label: 'Shape', type: 'select', seg: true, options: [['rect', 'Rectangle'], ['round', 'Round'], ['oval', 'Oval'], ['tank', 'Horizontal tank']], value: 'rect' }].concat(
      dual('len', 'Length', 'ft', 32, 'm', 10, { half: true, show: (v) => v.shape !== 'round' }), dual('wid', 'Width', 'ft', 16, 'm', 5, { half: true, show: (v) => v.shape === 'rect' || v.shape === 'oval' }), dual('dia', 'Diameter', 'ft', 24, 'm', 7, { half: true, show: (v) => v.shape === 'round' || v.shape === 'tank' }),
      dual('sh', 'Shallow-end depth', 'ft', 3.5, 'm', 1.1, { half: true, show: (v) => v.shape !== 'tank' }), dual('dp', 'Deep-end depth', 'ft', 6, 'm', 1.8, { half: true, show: (v) => v.shape !== 'tank' }),
      [{ id: 'fill', label: 'Fill level', type: 'number', suf: '%', value: 100, slider: [0, 100, 1], show: (v) => v.shape === 'tank' }], dual('flow', 'Fill flow rate', 'gal/min', 10, 'L/min', 40, { half: true }), dual('wp', 'Water price', 'per 1,000 gal', 6, 'per m³', 1.6, { unit: '$', half: true })),
    compute(v) {
      let m3, cap;
      if (v.shape === 'tank') {
        const d = len(v, 'dia'), L = len(v, 'len'), r = d / 2; pos(d, L);
        if (v.fill < 0 || v.fill > 100) UC.fail('Fill level must be 0–100%.');
        const hh = d * v.fill / 100, seg = r * r * Math.acos((r - hh) / r) - (r - hh) * Math.sqrt(Math.max(0, 2 * r * hh - hh * hh));
        m3 = seg * L; cap = Math.PI * r * r * L;
      } else {
        const s = len(v, 'sh'), dd = len(v, 'dp'); pos(s, dd); const avg = (s + dd) / 2;
        if (v.shape === 'round') { const d = len(v, 'dia'); pos(d); m3 = Math.PI * d * d / 4 * avg; } else { const L = len(v, 'len'), W = len(v, 'wid'); pos(L, W); m3 = (v.shape === 'oval' ? Math.PI / 4 : 1) * L * W * avg; }
        cap = m3;
      }
      const lit = m3 * 1000, gal = lit / GAL, flowL = met(v) ? v.flowM : v.flowI * GAL; pos(flowL);
      const min = lit / flowL, cost = met(v) ? m3 * v.wpM : gal / 1000 * v.wpI;
      const flows = met(v) ? [10, 20, 40, 60, 100, 200] : [3, 5, 10, 15, 25, 50], fl = (f) => (met(v) ? f : f * GAL);
      return {
        results: [
          met(v) ? { label: 'Water volume', value: lit, fmt: 'int', primary: true, note: 'litres · ' + F.num(m3, 2) + ' m³ · ' + F.int(gal) + ' US gal' } : { label: 'Water volume', value: gal, fmt: 'int', primary: true, note: 'US gallons · ' + F.int(lit) + ' L' },
          { label: 'Cubic ' + (met(v) ? 'metres' : 'feet'), value: met(v) ? m3 : m3 / FT3, fmt: 'num:1' },
          { label: 'Imperial gallons', value: lit / 4.54609, fmt: 'int' },
          { label: 'Water weight', value: met(v) ? lit / 1000 : lit / LB / 2000, fmt: 'num:2', note: met(v) ? 'tonnes' : 'US tons (' + F.int(lit / LB) + ' lb)' },
          { label: 'Fill time', value: F.duration(Math.round(min) * 60), note: 'at ' + (met(v) ? v.flowM + ' L/min' : v.flowI + ' gal/min') },
          { label: 'Water cost', value: cost, fmt: 'money' },
          v.shape === 'tank' ? { label: 'Tank capacity (full)', value: met(v) ? cap * 1000 : cap * 1000 / GAL, fmt: 'int', note: met(v) ? 'L' : 'US gal' } : null
        ].filter(Boolean),
        charts: [{ type: 'bar', title: 'Fill time by flow rate', labels: flows.map((f) => f + (met(v) ? ' L/min' : ' gpm')), series: [{ label: 'Hours', data: flows.map((f) => lit / fl(f) / 60) }], fmt: 'num:1', yTitle: 'hours', legend: false }],
        steps: [v.shape === 'tank' ? S.f('Segment area = r²·acos((r−h)/r) − (r−h)·√(2rh − h²);  V = area × length') : S.f('V = ' + { rect: 'L × W', round: 'π × (d/2)²', oval: 'π/4 × L × W' }[v.shape] + ' × average depth'), S.f('= ' + F.num(m3, 3) + ' m³ = ' + F.int(lit) + ' L = ' + F.int(gal) + ' US gal (1 gal = 3.785 L)'), S.f('Fill time = volume ÷ flow = ' + F.num(min, 0) + ' min')]
      };
    }
  });

  const RCAT = [['demo', 'Demolition & disposal', 1500], ['mat', 'Materials', 14000], ['lab', 'Labour', 18000], ['fix', 'Fixtures & appliances', 6500], ['perm', 'Permits & inspections', 900], ['des', 'Design / architect', 2500], ['oth', 'Other', 800]];
  UC.add({
    id: 'renovation-budget', cat: 'construction', name: 'Renovation Budget Planner', glyph: 'reno', charts: true,
    desc: 'Cost breakdown with contingency, cost per area and a cash savings plan',
    keywords: 'renovation budget remodel cost kitchen bathroom contingency planner home improvement savings plan pay cash',
    related: ['square-footage', 'paint', 'tile'],
    inputs: RCAT.map(([id, label, val]) => ({ id, label, type: 'number', unit: '$', value: val, half: true })).concat([
      { id: 'cont', label: 'Contingency', type: 'number', suf: '%', value: 15, slider: [0, 40, 1], hint: '10–20% is typical; 20%+ for older homes' },
      { id: 'u', label: 'Area units', type: 'select', seg: true, options: [['imp', 'ft²'], ['met', 'm²']], value: 'imp' }], dual('area', 'Project area', 'ft²', 200, 'm²', 18, { optional: true }), [
      { id: 'saved', label: 'Already saved', type: 'number', unit: '$', value: 10000, half: true },
      { id: 'months', label: 'Months until start', type: 'number', value: 12, step: 1, min: 1, half: true }]),
    compute(v) {
      const items = RCAT.map(([id, l]) => ({ label: l, value: Math.max(0, v[id] || 0) })), sub = M.sum(items.map((x) => x.value));
      if (!(sub > 0)) UC.fail('Enter at least one cost.');
      const cont = sub * v.cont / 100, tot = sub + cont, area = met(v) ? v.areaM : v.areaI, gap = Math.max(0, tot - v.saved);
      const all = items.concat([{ label: 'Contingency', value: cont, color: UC.color(8) }]).filter((x) => x.value > 0);
      return {
        results: [
          { label: 'Total budget', value: tot, fmt: 'money0', primary: true, note: 'incl. ' + v.cont + '% contingency' },
          { label: 'Subtotal', value: sub, fmt: 'money0' },
          { label: 'Contingency', value: cont, fmt: 'money0' },
          area > 0 ? { label: 'Cost per ' + (met(v) ? 'm²' : 'ft²'), value: tot / area, fmt: 'money' } : null,
          { label: 'Labour share', value: v.lab / sub * 100, fmt: 'pct:0', note: 'typically 30–50%' },
          { label: 'Still to save', value: gap, fmt: 'money0', tone: gap ? 'warn' : 'good' },
          { label: 'Monthly savings needed', value: gap / v.months, fmt: 'money0', note: 'to pay cash in ' + v.months + ' months — no loan or mortgage' }
        ].filter(Boolean),
        html: box('Breakdown', UC.breakdown(all, 'money0')),
        charts: [{ type: 'doughnut', title: 'Where the money goes', labels: all.map((x) => x.label), series: [{ label: 'Cost', data: all.map((x) => x.value), colors: all.map((x, i) => x.color || UC.color(i)) }], fmt: 'money0' }],
        steps: [S.f('Subtotal = ' + F.money0(sub)), S.f('Contingency = ' + v.cont + '% × subtotal = ' + F.money0(cont)), S.f('Monthly savings = (total − saved) ÷ months = ' + F.money0(gap) + ' ÷ ' + v.months)]
      };
    }
  });
})(window.UC);
