(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const money = (x) => F.money(x);
  const esc = UC.esc;
  const lines = (s) => String(s || '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const nameNums = (l) => {
    const m = l.match(/^([^:=]+?)\s*[:=]\s*(.*)$/) || l.match(/^([^,;\t]*[A-Za-z][^,;\t]*?)\s*[,;\t]\s*(.*)$/);
    return m ? { name: m[1].trim(), nums: M.nums(m[2].replace(/[^\d.\-\s,;]/g, ' ')) } : { name: l, nums: [] };
  };
  const pm = (s) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(s || '')); return m ? +m[1] * 60 + +m[2] : NaN; };
  const clock = (min) => { min = ((Math.round(min) % 1440) + 1440) % 1440; const h = Math.floor(min / 60), m = min % 60; return ((h + 11) % 12 + 1) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };

  UC.add({
    id: 'tip', cat: 'everyday', name: 'Tip & Bill Splitter', glyph: 'TIP', popular: true, charts: true,
    desc: 'Tip, tax and each person’s share — evenly or by what they ordered',
    keywords: 'tip calculator gratuity restaurant bill split share per person uneven',
    related: ['expense-split', 'discount', 'sales-tax'],
    inputs: [
      { id: 'bill', label: 'Bill subtotal (before tax)', type: 'number', unit: '$', value: 84 },
      { id: 'tax', label: 'Tax', type: 'number', unit: '$', value: 7.14, half: true, optional: true },
      { id: 'on', label: 'Tip on', type: 'select', seg: true, options: [['pre', 'Pre-tax'], ['post', 'Total']], value: 'pre', half: true },
      { id: 'pct', label: 'Tip', type: 'number', suf: '%', value: 18, slider: [0, 35, 1] },
      { id: 'mode', label: 'Split', type: 'select', seg: true, options: [['even', 'Evenly'], ['items', 'By what each ordered']], value: 'even' },
      { id: 'n', label: 'People', type: 'number', value: 3, step: 1, min: 1, show: (v) => v.mode !== 'items' },
      { id: 'who', label: 'Each person’s items (Name: amount)', type: 'textarea', rows: 4, value: 'Alex: 32.50\nSam: 24\nJo: 18, 9.50', show: (v) => v.mode === 'items' },
      { id: 'round', label: 'Round each share up to a whole amount', type: 'toggle', value: false }
    ],
    compute(v) {
      if (!(v.bill > 0)) UC.fail('Enter the bill amount.');
      const tax = isNaN(v.tax) ? 0 : v.tax, base = v.on === 'post' ? v.bill + tax : v.bill, tip = base * v.pct / 100, total = v.bill + tax + tip;
      let people;
      if (v.mode === 'items') {
        people = lines(v.who).map(nameNums).filter((p) => p.nums.length).map((p) => ({ name: p.name, items: M.sum(p.nums) }));
        if (!people.length) UC.fail('Add lines like “Alex: 32.50”.');
        const left = v.bill - M.sum(people.map((p) => p.items));
        if (Math.abs(left) > 0.005) people.forEach((p) => { p.items += left / people.length; });
        people.forEach((p) => { p.share = p.items / v.bill; });
        people.left = left;
      } else {
        const n = Math.max(1, Math.round(v.n));
        people = M.range(n, (i) => ({ name: 'Person ' + (i + 1), items: v.bill / n, share: 1 / n }));
      }
      people.forEach((p) => { p.tax = tax * p.share; p.tip = tip * p.share; p.total = p.items + p.tax + p.tip; p.pay = v.round ? Math.ceil(p.total - 1e-9) : p.total; });
      const paid = M.sum(people.map((p) => p.pay)), even = v.mode !== 'items';
      return {
        results: [
          even ? { label: 'Each person pays', value: people[0].pay, fmt: 'money', primary: true, note: people.length + ' people' } : { label: 'Total with tip', value: total, fmt: 'money', primary: true, note: people.length + ' people — see shares below' },
          { label: 'Tip', value: tip, fmt: 'money', note: v.pct + '% of ' + (v.on === 'post' ? 'total' : 'subtotal') },
          even ? { label: 'Total with tip', value: total, fmt: 'money' } : null,
          { label: 'Effective tip on total paid', value: (paid - v.bill - tax) / base * 100, fmt: 'pct:1', note: v.round ? 'after rounding up' : '' },
          v.round ? { label: 'Extra from rounding', value: paid - total, fmt: 'money', tone: 'good', note: 'goes to the tip' } : null,
          !even && Math.abs(people.left) > 0.005 ? { label: people.left > 0 ? 'Unassigned (shared evenly)' : 'Items exceed bill by', value: Math.abs(people.left), fmt: 'money', tone: 'warn' } : null
        ].filter(Boolean),
        charts: even ? [{ type: 'doughnut', title: 'Where the money goes', labels: ['Food & drink', 'Tax', 'Tip'], series: [{ data: [v.bill, tax, tip] }], fmt: 'money' }] : [{ type: 'bar', title: 'Each person’s share', stacked: true, labels: people.map((p) => p.name), series: [{ label: 'Items', data: people.map((p) => p.items) }, { label: 'Tax', data: people.map((p) => p.tax) }, { label: 'Tip', data: people.map((p) => p.tip) }], fmt: 'money' }],
        tables: [
          { title: 'Shares', cols: ['Person', 'Items', 'Tax', 'Tip', 'Pays'], fmts: ['text', 'money', 'money', 'money', 'money'], rows: people.map((p) => [p.name, p.items, p.tax, p.tip, p.pay]), foot: ['Total', v.bill, tax, tip + paid - total, paid] },
          { title: 'Tip options', cols: ['Tip %', 'Tip', 'Total', 'Per person (even)'], fmts: ['pct', 'money', 'money', 'money'], rows: [10, 12, 15, 18, 20, 22, 25].map((p) => { const t = base * p / 100, r = [p, t, v.bill + tax + t, (v.bill + tax + t) / people.length]; if (p === v.pct) r._hl = true; return r; }) }
        ],
        steps: ['Tip = ' + money(base) + ' × ' + v.pct + '% = ' + money(tip), 'Total = ' + money(v.bill) + ' + ' + money(tax) + ' tax + ' + money(tip) + ' tip = <b>' + money(total) + '</b>', even ? 'Per person = ' + money(total) + ' ÷ ' + people.length + ' = ' + money(total / people.length) : 'Tax and tip are shared in proportion to what each person ordered']
      };
    }
  });

  UC.add({
    id: 'expense-split', cat: 'everyday', name: 'Group Expense Splitter', glyph: 'OWE', charts: true,
    desc: 'Who owes whom after a trip or shared house — fewest payments',
    keywords: 'split expenses group trip settle up who owes whom splitwise roommates shared costs',
    related: ['tip', 'party-budget'],
    inputs: [{ id: 'paid', label: 'What each person paid (Name: amounts)', type: 'textarea', rows: 6, value: 'Alice: 120, 45.50\nBob: 80\nCarla: 210\nDan: 0', note: 'One person per line. Separate multiple payments with commas. Include people who paid nothing with 0.' }],
    compute(v) {
      const map = new Map();
      lines(v.paid).map(nameNums).forEach((p) => map.set(p.name, (map.get(p.name) || 0) + M.sum(p.nums)));
      const ppl = [...map].map(([name, paid]) => ({ name, paid }));
      if (ppl.length < 2) UC.fail('Enter at least two people.');
      const total = M.sum(ppl.map((p) => p.paid)), share = total / ppl.length;
      ppl.forEach((p) => { p.bal = p.paid - share; });
      const cred = ppl.filter((p) => p.bal > 0.005).map((p) => ({ name: p.name, amt: p.bal })).sort((a, b) => b.amt - a.amt);
      const debt = ppl.filter((p) => p.bal < -0.005).map((p) => ({ name: p.name, amt: -p.bal })).sort((a, b) => b.amt - a.amt);
      const tx = [];
      let i = 0, j = 0;
      while (i < debt.length && j < cred.length) {
        const x = Math.min(debt[i].amt, cred[j].amt);
        tx.push([debt[i].name, cred[j].name, x]);
        debt[i].amt -= x; cred[j].amt -= x;
        if (debt[i].amt < 0.005) i++;
        if (cred[j].amt < 0.005) j++;
      }
      return {
        results: [{ label: 'Payments needed', value: tx.length ? tx.length : 'All square', fmt: tx.length ? 'int' : 'text', primary: true, note: tx.map((t) => esc(t[0]) + ' → ' + esc(t[1]) + ' <b>' + money(t[2]) + '</b>').join('<br>') }, { label: 'Total spent', value: total, fmt: 'money' }, { label: 'Fair share each', value: share, fmt: 'money', note: ppl.length + ' people' }],
        html: tx.length ? '<div class="card-title"><b>Settle up</b></div><table class="mini-table"><tr><th>From</th><th>To</th><th class="r">Amount</th></tr>' + tx.map((t) => '<tr><td>' + esc(t[0]) + '</td><td>' + esc(t[1]) + '</td><td class="r">' + money(t[2]) + '</td></tr>').join('') + '</table>' : '',
        charts: [{ type: 'bar', title: 'Balance (+ is owed, − owes)', labels: ppl.map((p) => p.name), series: [{ label: 'Balance', data: ppl.map((p) => p.bal), colors: ppl.map((p) => (p.bal >= 0 ? UC.color(1) : UC.color(3))) }], fmt: 'money', legend: false }],
        tables: [{ title: 'Balances', cols: ['Person', 'Paid', 'Fair share', 'Balance'], fmts: ['text', 'money', 'money', 'money'], rows: ppl.map((p) => [p.name, p.paid, share, p.bal]) }],
        steps: ['Total = ' + money(total) + ', fair share = ' + money(total) + ' ÷ ' + ppl.length + ' = ' + money(share), 'Balance = paid − fair share', 'Largest debtor pays largest creditor until everyone is square (at most n − 1 payments)']
      };
    }
  });

  const EFF = { l100: (km, e) => km * e / 100, kml: (km, e) => km / e, mpg: (km, e) => km / 1.609344 / e * 3.785411784, mpguk: (km, e) => km / 1.609344 / e * 4.54609 };
  const PU = { L: 1, gal: 3.785411784, galuk: 4.54609 };
  UC.add({
    id: 'trip-fuel-cost', cat: 'everyday', name: 'Trip Fuel Cost', glyph: 'FUEL',
    desc: 'Fuel needed and cost for a road trip, split between passengers',
    keywords: 'fuel cost trip gas cost road trip petrol mileage mpg l/100km driving cost calculator',
    related: ['car-co2', 'ev-vs-gas', 'expense-split'],
    inputs: [
      { id: 'd', label: 'Distance (one way)', type: 'number', value: 420, half: true },
      { id: 'du', label: 'Distance unit', type: 'select', seg: true, options: [['km', 'km'], ['mi', 'miles']], value: 'km', half: true },
      { id: 'eff', label: 'Fuel economy', type: 'number', value: 7.5, half: true },
      { id: 'effu', label: 'Economy unit', type: 'select', options: [['l100', 'L/100 km'], ['mpg', 'mpg (US)'], ['mpguk', 'mpg (UK)'], ['kml', 'km/L']], value: 'l100', half: true },
      { id: 'price', label: 'Fuel price', type: 'number', unit: '$', value: 1.85, half: true },
      { id: 'pu', label: 'Price per', type: 'select', options: [['L', 'litre'], ['gal', 'US gallon'], ['galuk', 'UK gallon']], value: 'L', half: true },
      { id: 'rt', label: 'Round trip', type: 'toggle', value: true },
      { id: 'pax', label: 'People sharing', type: 'number', value: 2, half: true, step: 1, min: 1 },
      { id: 'extra', label: 'Tolls & parking', type: 'number', unit: '$', value: 0, half: true, optional: true }
    ],
    compute(v) {
      if (!(v.eff > 0) || !(v.d >= 0)) UC.fail('Enter a positive distance and fuel economy.');
      const km = v.d * (v.du === 'mi' ? 1.609344 : 1) * (v.rt ? 2 : 1), L = EFF[v.effu](km, v.eff), vol = L / PU[v.pu];
      const fuel = vol * v.price, extra = isNaN(v.extra) ? 0 : v.extra, cost = fuel + extra, pax = Math.max(1, Math.round(v.pax));
      const per = v.du === 'mi' ? km / 1.609344 : km, unitN = v.pu === 'L' ? 'L' : 'gal';
      return {
        results: [{ label: 'Trip cost', value: cost, fmt: 'money', primary: true, note: F.num(vol, 1) + ' ' + unitN + ' of fuel' }, { label: 'Per person', value: cost / pax, fmt: 'money', note: pax + (pax === 1 ? ' person' : ' people') }, { label: 'Cost per ' + (v.du === 'mi' ? 'mile' : 'km'), value: fuel / per, fmt: 'money:3' }, { label: 'Total distance', value: per, fmt: 'int', note: v.du === 'mi' ? 'miles' : 'km' }, { label: 'Fuel', value: L, fmt: 'num:1', note: 'litres · ' + F.num(L / 3.785411784, 1) + ' US gal' }],
        tables: [{ title: 'Price sensitivity', cols: ['Fuel price', 'Trip cost', 'Per person'], fmts: ['money', 'money', 'money'], rows: [-0.2, -0.1, 0, 0.1, 0.2].map((k) => { const p = v.price * (1 + k), c = vol * p + extra, r = [p, c, c / pax]; if (!k) r._hl = true; return r; }) }],
        steps: ['Distance = ' + F.num(km, 1) + ' km' + (v.rt ? ' (round trip)' : ''), 'Fuel = ' + F.num(L, 2) + ' L = ' + F.num(vol, 2) + ' ' + unitN, 'Cost = ' + F.num(vol, 2) + ' × ' + money(v.price) + (extra ? ' + ' + money(extra) : '') + ' = <b>' + money(cost) + '</b>']
      };
    }
  });

  const TURKEY = { no: [[8, 2.75], [12, 3], [14, 3.75], [18, 4.25], [20, 4.5], [24, 5]], yes: [[8, 3], [12, 3.5], [14, 4], [18, 4.25], [20, 4.75], [24, 5.25]] };
  const lerp = (pts, x) => {
    if (x <= pts[0][0]) return pts[0][1] * x / pts[0][0];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, fa] = pts[i - 1], [b, fb] = pts[i]; return fa + (fb - fa) * (x - a) / (b - a); }
    const [a, fa] = pts[pts.length - 2], [b, fb] = pts[pts.length - 1];
    return fb + (fb - fa) / (b - a) * (x - b);
  };
  const MEAT = { turkey: ['Turkey', 325, 165, 30], chicken: ['Whole chicken', 350, 165, 15], beef: ['Beef roast', 325, 0, 20], pork: ['Pork loin roast', 350, 145, 15], lamb: ['Leg of lamb', 325, 0, 15], ham: ['Ham (fully cooked, reheat)', 325, 140, 15] };
  const DONE = { rare: [15, 125], medium: [20, 140], well: [25, 160] };
  UC.add({
    id: 'roast-time', cat: 'everyday', name: 'Turkey & Roast Cooking Time', glyph: 'ROAST',
    desc: 'Oven time, thawing time and when to start so dinner is on time',
    keywords: 'turkey roasting time cooking time thanksgiving roast chicken beef lamb pork ham oven minutes per pound thaw',
    related: ['recipe-scaler', 'cooking-weight'],
    inputs: [
      { id: 'meat', label: 'What are you roasting?', type: 'select', options: Object.keys(MEAT).map((k) => [k, MEAT[k][0]]), value: 'turkey' },
      { id: 'w', label: 'Weight', type: 'number', value: 14, half: true },
      { id: 'wu', label: 'Unit', type: 'select', seg: true, options: [['lb', 'lb'], ['kg', 'kg']], value: 'lb', half: true },
      { id: 'stuffed', label: 'Stuffed bird', type: 'toggle', value: false, show: (v) => v.meat === 'turkey' || v.meat === 'chicken' },
      { id: 'done', label: 'Doneness', type: 'select', seg: true, options: [['rare', 'Rare'], ['medium', 'Medium'], ['well', 'Well done']], value: 'medium', show: (v) => v.meat === 'beef' || v.meat === 'lamb' },
      { id: 'serve', label: 'Serve dinner at', type: 'time', value: '18:00' }
    ],
    compute(v) {
      const lb = v.wu === 'kg' ? v.w / 0.45359237 : v.w;
      if (!(lb > 0) || lb > 60) UC.fail('Enter a weight up to 60 lb (27 kg).');
      const m = MEAT[v.meat];
      let hrs, rule, internal = m[2];
      if (v.meat === 'turkey') { hrs = lerp(TURKEY[v.stuffed ? 'yes' : 'no'], lb); rule = 'USDA roasting chart at 325 °F (' + (v.stuffed ? 'stuffed' : 'unstuffed') + '), interpolated'; }
      else if (v.meat === 'chicken') { hrs = (lb * 20 + 15 + (v.stuffed ? 15 : 0)) / 60; rule = '20 min per lb + 15 min' + (v.stuffed ? ' + 15 min for stuffing' : ''); }
      else if (v.meat === 'beef' || v.meat === 'lamb') { const d = DONE[v.done]; hrs = lb * d[0] / 60; internal = d[1]; rule = d[0] + ' min per lb (' + v.done + ')'; }
      else if (v.meat === 'pork') { hrs = lb * 20 / 60; rule = '20 min per lb'; }
      else { hrs = lb * 13 / 60; rule = '13 min per lb'; }
      const rest = m[3], serve = pm(v.serve), start = serve - rest - hrs * 60;
      const isBird = v.meat === 'turkey' || v.meat === 'chicken';
      return {
        results: [
          { label: 'Oven time', value: Math.floor(hrs) + ' h ' + Math.round((hrs % 1) * 60) + ' min', primary: true, note: 'at ' + m[1] + ' °F (' + Math.round((m[1] - 32) / 1.8) + ' °C) · ' + rule },
          isNaN(serve) ? null : { label: 'Put it in the oven at', value: clock(start), tone: 'good', note: 'then rest ' + rest + ' min before carving' },
          { label: 'Done at internal temp', value: internal + ' °F', note: Math.round((internal - 32) / 1.8) + ' °C' + (isBird ? ' in the thickest part of the thigh' : ' (remove ~5 °F early; it rises while resting)') },
          isBird ? { label: 'Thaw in the fridge', value: Math.ceil(lb / 4.5) + ' days', note: '24 h per 4–5 lb' } : null,
          isBird ? { label: 'Or thaw in cold water', value: F.num(lb * 0.5, 1) + ' hours', note: '30 min per lb, change water every 30 min' } : null,
          { label: 'Weight', value: F.num(lb, 1) + ' lb · ' + F.num(lb * 0.45359237, 2) + ' kg' }
        ].filter(Boolean),
        tables: v.meat === 'turkey' ? [{ title: 'USDA turkey times (325 °F)', cols: ['Weight', 'Unstuffed', 'Stuffed'], rows: [['8–12 lb', '2¾–3 h', '3–3½ h'], ['12–14 lb', '3–3¾ h', '3½–4 h'], ['14–18 lb', '3¾–4¼ h', '4–4¼ h'], ['18–20 lb', '4¼–4½ h', '4¼–4¾ h'], ['20–24 lb', '4½–5 h', '4¾–5¼ h']] }] : [],
        steps: [rule + ' → ' + F.num(hrs, 2) + ' h', isNaN(serve) ? '' : 'Start = serve time − rest (' + rest + ' min) − cook time = ' + clock(start)],
        note: 'Times are guides — always confirm with a meat thermometer. Stuffing must also reach 165 °F (74 °C).'
      };
    }
  });

  const UF = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };
  const UFR = '[½⅓⅔¼¾⅛⅜⅝⅞]';
  function readQty(s) {
    let m;
    if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)/))) return [+m[1] + m[2] / m[3], m[0].length];
    if ((m = s.match(/^(\d+)\/(\d+)/))) return [m[1] / m[2], m[0].length];
    if ((m = s.match(new RegExp('^(\\d+)\\s*(' + UFR + ')')))) return [+m[1] + UF[m[2]], m[0].length];
    if ((m = s.match(new RegExp('^' + UFR)))) return [UF[m[0]], m[0].length];
    if ((m = s.match(/^\d+(?:[.,]\d+)?/))) return [Number(m[0].replace(',', '.')), m[0].length];
    return null;
  }
  const FR = [[0, ''], [1 / 8, '1/8'], [1 / 4, '1/4'], [1 / 3, '1/3'], [3 / 8, '3/8'], [1 / 2, '1/2'], [5 / 8, '5/8'], [2 / 3, '2/3'], [3 / 4, '3/4'], [7 / 8, '7/8'], [1, '']];
  function niceQty(x, metric) {
    if (metric || x >= 20) return F.num(x >= 100 ? Math.round(x / 5) * 5 : x, x >= 10 ? 0 : x >= 1 ? 1 : 2);
    let w = Math.floor(x), f = x - w, best = FR[0];
    for (const c of FR) if (Math.abs(c[0] - f) < Math.abs(best[0] - f)) best = c;
    if (best[0] === 1) { w += 1; best = FR[0]; }
    if (!w && !best[1]) return '1/8';
    return (w ? w + (best[1] ? ' ' : '') : '') + best[1];
  }
  UC.add({
    id: 'recipe-scaler', cat: 'everyday', name: 'Recipe Scaler', glyph: '×½',
    desc: 'Scale ingredient quantities — fractions like 1 ½ handled',
    keywords: 'recipe scaler resize servings ingredients double half cooking baking fractions converter',
    related: ['cooking-weight', 'roast-time'],
    inputs: [
      { id: 'from', label: 'Recipe serves', type: 'number', value: 4, half: true },
      { id: 'to', label: 'I want to serve', type: 'number', value: 6, half: true },
      { id: 'rec', label: 'Ingredients (one per line)', type: 'textarea', rows: 9, value: '2 1/4 cups flour\n1 tsp baking soda\n1/2 tsp salt\n1 cup butter\n3/4 cup sugar\n2 eggs\n1 ½ tsp vanilla\n340 g chocolate chips\nPinch of cinnamon' }
    ],
    compute(v) {
      if (!(v.from > 0 && v.to > 0)) UC.fail('Servings must be positive.');
      const k = v.to / v.from, rows = [];
      for (const l of lines(v.rec)) {
        const q = readQty(l);
        if (!q) { rows.push([l, l]); continue; }
        let rest = l.slice(q[1]), q2 = null;
        const rm = rest.match(/^\s*(?:-|–|to)\s*/);
        if (rm) { const r2 = readQty(rest.slice(rm[0].length)); if (r2) { q2 = r2[0]; rest = rest.slice(rm[0].length + r2[1]); } }
        const metric = /^\s*(g|kg|mg|ml|mL|l|L|grams?|kilograms?|millilit(re|er)s?|lit(re|er)s?|cl|dl)\b/.test(rest);
        rows.push([l, niceQty(q[0] * k, metric) + (q2 != null ? '–' + niceQty(q2 * k, metric) : '') + rest]);
      }
      if (!rows.length) UC.fail('Enter at least one ingredient.');
      return {
        results: [{ label: 'Scale factor', value: k, fmt: 'num:3', primary: true, note: '× every quantity · ' + v.from + ' → ' + v.to + ' servings' }, { label: 'Ingredients', value: rows.length, fmt: 'int' }],
        html: '<div class="card-title"><b>Scaled recipe</b></div><table class="mini-table"><tr><th>Original</th><th>Scaled ×' + F.num(k, 3) + '</th></tr>' + rows.map((r) => '<tr><td>' + esc(r[0]) + '</td><td><b>' + esc(r[1]) + '</b></td></tr>').join('') + '</table>',
        tables: [{ title: 'Scaled recipe', cols: ['Original', 'Scaled'], rows }],
        steps: ['Factor = ' + v.to + ' ÷ ' + v.from + ' = ' + F.num(k, 4), 'Each leading quantity is multiplied, then rounded to the nearest kitchen fraction (⅛, ¼, ⅓, ½ …); metric weights stay decimal'],
        note: 'Eggs, leavening and spices may need judgement when scaling a lot. Baking times change with pan size.'
      };
    }
  });

  UC.add({
    id: 'pizza-compare', cat: 'everyday', name: 'Pizza Size Value', glyph: '🍕', charts: true,
    desc: 'Which pizza deal gives the most pizza per dollar',
    keywords: 'pizza size comparison price per square inch value large vs medium deal',
    related: ['unit-price'],
    inputs: [
      { id: 'u', label: 'Size unit', type: 'select', seg: true, options: [['in', 'inches'], ['cm', 'cm']], value: 'in' },
      { type: 'section', label: 'Pizza A' },
      { id: 'd1', label: 'Diameter', type: 'number', value: 12, third: true },
      { id: 'p1', label: 'Price', type: 'number', unit: '$', value: 13.99, third: true },
      { id: 'n1', label: 'How many', type: 'number', value: 2, third: true },
      { type: 'section', label: 'Pizza B' },
      { id: 'd2', label: 'Diameter', type: 'number', value: 18, third: true },
      { id: 'p2', label: 'Price', type: 'number', unit: '$', value: 22.99, third: true },
      { id: 'n2', label: 'How many', type: 'number', value: 1, third: true },
      { id: 'crust', label: 'Crust width to ignore (optional)', type: 'number', value: 0, optional: true }
    ],
    compute(v) {
      if (!(v.d1 > 0 && v.d2 > 0 && v.p1 > 0 && v.p2 > 0 && v.n1 > 0 && v.n2 > 0)) UC.fail('Enter sizes, prices and quantities above zero.');
      const c = isNaN(v.crust) ? 0 : v.crust, u = v.u === 'in' ? 'in²' : 'cm²';
      const area = (d) => Math.PI * Math.pow(Math.max(0, d / 2 - c), 2);
      const A = area(v.d1) * v.n1, B = area(v.d2) * v.n2, pa = v.p1 * v.n1, pb = v.p2 * v.n2;
      const ua = pa / A, ub = pb / B, better = ua <= ub ? 'A' : 'B';
      const unitA = v.u === 'in' ? 1 : 100;
      return {
        results: [{ label: 'Better value', value: 'Pizza ' + better, primary: true, tone: 'good', note: F.pct((Math.max(ua, ub) / Math.min(ua, ub) - 1) * 100, 0) + ' more pizza per dollar' }, { label: 'A: price per ' + (unitA === 1 ? 'in²' : '100 cm²'), value: ua * unitA, fmt: 'money:3', note: F.num(A, 0) + ' ' + u + ' for ' + money(pa) }, { label: 'B: price per ' + (unitA === 1 ? 'in²' : '100 cm²'), value: ub * unitA, fmt: 'money:3', note: F.num(B, 0) + ' ' + u + ' for ' + money(pb) }, { label: 'B has', value: B / A, fmt: 'num:2', note: '× the pizza of A' }, { label: 'One B equals', value: area(v.d2) / area(v.d1), fmt: 'num:2', note: 'A-size pizzas' }],
        charts: [{ type: 'bar', title: 'Total pizza area', labels: ['Pizza A', 'Pizza B'], series: [{ label: u, data: [A, B], colors: [better === 'A' ? UC.color(1) : UC.color(8), better === 'B' ? UC.color(1) : UC.color(8)] }], legend: false }],
        steps: [S.f('Area = π × (d/2)² × quantity'), 'A: π × ' + F.num(v.d1 / 2 - c, 2) + '² × ' + v.n1 + ' = ' + F.num(A, 1) + ' ' + u, 'B: π × ' + F.num(v.d2 / 2 - c, 2) + '² × ' + v.n2 + ' = ' + F.num(B, 1) + ' ' + u, 'Price per ' + u + ': A ' + F.money(ua, 4) + ' vs B ' + F.money(ub, 4)],
        note: 'Doubling the diameter quadruples the pizza — big pizzas are almost always the better deal.'
      };
    }
  });

  const UNITS = { g: ['m', 1], kg: ['m', 1000], oz: ['m', 28.349523125], lb: ['m', 453.59237], ml: ['v', 1], l: ['v', 1000], floz: ['v', 29.5735295625], gal: ['v', 3785.411784], ct: ['c', 1] };
  const UOPT = [['g', 'g'], ['kg', 'kg'], ['oz', 'oz'], ['lb', 'lb'], ['ml', 'ml'], ['l', 'L'], ['floz', 'fl oz'], ['gal', 'gal (US)'], ['ct', 'count']];
  const item = (k, p, q, u, opt) => [{ type: 'section', label: 'Item ' + k }, { id: 'p' + k, label: 'Price', type: 'number', unit: '$', value: p, third: true, optional: opt }, { id: 'q' + k, label: 'Size', type: 'number', value: q, third: true, optional: opt }, { id: 'u' + k, label: 'Unit', type: 'select', options: UOPT, value: u, third: true }];
  UC.add({
    id: 'unit-price', cat: 'everyday', name: 'Unit Price Comparison', glyph: '$/oz', popular: true, charts: true,
    desc: 'Compare up to 4 package sizes to find the best deal',
    keywords: 'unit price comparison grocery best deal per ounce per kg bulk value shopping',
    related: ['pizza-compare', 'discount'],
    inputs: [].concat(item('A', 3.49, 500, 'g'), item('B', 5.99, 1, 'kg'), item('C', 2.29, 12, 'oz', true), item('D', '', '', 'lb', true)),
    compute(v) {
      const its = ['A', 'B', 'C', 'D'].filter((k) => v['p' + k] > 0 && v['q' + k] > 0).map((k) => { const u = UNITS[v['u' + k]]; return { k, dim: u[0], base: v['q' + k] * u[1], price: v['p' + k], label: 'Item ' + k + ' (' + v['q' + k] + ' ' + UOPT.find((o) => o[0] === v['u' + k])[1] + ')' }; });
      if (its.length < 1) UC.fail('Enter price and size for at least one item.');
      if (new Set(its.map((x) => x.dim)).size > 1) UC.fail('Items mix weight, volume and count — compare like with like.');
      const dim = its[0].dim, imp = /oz|lb|floz|gal/.test(v['u' + its[0].k]);
      const per = dim === 'c' ? [1, 'item'] : dim === 'm' ? (imp ? [28.349523125, 'oz'] : [100, '100 g']) : (imp ? [29.5735295625, 'fl oz'] : [100, '100 ml']);
      const alt = dim === 'c' ? null : dim === 'm' ? (imp ? [453.59237, 'lb'] : [1000, 'kg']) : (imp ? [3785.411784, 'gal'] : [1000, 'L']);
      its.forEach((x) => { x.unit = x.price / x.base * per[0]; });
      const best = its.reduce((a, b) => (b.unit < a.unit ? b : a)), worst = its.reduce((a, b) => (b.unit > a.unit ? b : a));
      return {
        results: [{ label: 'Best deal', value: best.label, primary: true, tone: 'good', note: F.money(best.unit, 3) + ' per ' + per[1] }].concat(its.map((x) => ({ label: x.label, value: x.unit, fmt: 'money:3', note: 'per ' + per[1] + (alt ? ' · ' + F.money(x.price / x.base * alt[0]) + ' per ' + alt[1] : '') + (x === best ? '' : ' · +' + F.pct((x.unit / best.unit - 1) * 100, 0)), tone: x === best ? 'good' : undefined }))).concat(its.length > 1 ? [{ label: 'Saving vs worst', value: (1 - best.unit / worst.unit) * 100, fmt: 'pct:1' }] : []),
        charts: [{ type: 'bar', title: 'Price per ' + per[1], horizontal: true, labels: its.map((x) => x.label), series: [{ label: 'Price per ' + per[1], data: its.map((x) => x.unit), colors: its.map((x) => (x === best ? UC.color(1) : UC.color(8))) }], fmt: 'money', legend: false }],
        steps: its.map((x) => x.label + ': ' + money(x.price) + ' ÷ ' + F.sig(x.base, 6) + (dim === 'c' ? ' items' : dim === 'm' ? ' g' : ' ml') + ' × ' + F.sig(per[0], 6) + ' = ' + F.money(x.unit, 4) + ' per ' + per[1])
      };
    }
  });

  const LETTER = [[97, 'A+'], [93, 'A'], [90, 'A−'], [87, 'B+'], [83, 'B'], [80, 'B−'], [77, 'C+'], [73, 'C'], [70, 'C−'], [67, 'D+'], [63, 'D'], [60, 'D−'], [-Infinity, 'F']];
  const letter = (p) => LETTER.find((x) => p >= x[0])[1];
  const gTone = (p) => (p >= 80 ? 'good' : p >= 65 ? 'warn' : 'bad');
  UC.add({
    id: 'grade-calc', cat: 'everyday', name: 'Weighted Grade Calculator', glyph: 'A+', popular: true, charts: true,
    desc: 'Course grade from weighted categories — and what you need on the rest',
    keywords: 'grade calculator weighted average class grade homework exams percentage letter grade school',
    related: ['final-grade', 'gpa'],
    inputs: [
      { id: 'rows', label: 'Category, weight %, score (leave score blank if not graded yet)', type: 'textarea', rows: 6, value: 'Homework, 20, 92\nQuizzes, 15, 85\nMidterm, 25, 78\nProject, 15, 45/50\nFinal exam, 25,' },
      { id: 'goal', label: 'Target course grade', type: 'number', suf: '%', value: 85 }
    ],
    compute(v) {
      const cats = lines(v.rows).map((l) => {
        const parts = l.split(/[,;\t]/).map((x) => x.trim());
        const w = parseFloat(parts[1]), sRaw = parts[2] || '';
        const fr = sRaw.match(/^([\d.]+)\s*\/\s*([\d.]+)/);
        const s = fr ? fr[1] / fr[2] * 100 : sRaw === '' ? NaN : parseFloat(sRaw);
        return { name: parts[0], w, s };
      }).filter((c) => c.w > 0);
      if (!cats.length) UC.fail('Enter lines like “Homework, 20, 92”.');
      const done = cats.filter((c) => !isNaN(c.s)), todo = cats.filter((c) => isNaN(c.s));
      if (!done.length) UC.fail('Enter at least one score.');
      const W = M.sum(cats.map((c) => c.w)), Wd = M.sum(done.map((c) => c.w)), pts = M.sum(done.map((c) => c.w * c.s));
      const cur = pts / Wd, Wr = W - Wd, need = Wr > 0 ? (v.goal * W - pts) / Wr : NaN;
      return {
        results: [
          { label: 'Current grade', value: cur, fmt: 'pct:2', primary: true, note: letter(cur) + ' · based on ' + F.num(Wd, 1) + '% of the course graded', tone: gTone(cur) },
          Wr > 0 ? { label: 'Needed on remaining work', value: need, fmt: 'pct:1', note: 'average on ' + todo.map((c) => esc(c.name)).join(', ') + ' to reach ' + v.goal + '%', tone: need > 100 ? 'bad' : need > 90 ? 'warn' : 'good' } : null,
          { label: 'Points earned so far', value: pts / W, fmt: 'pct:2', note: 'of the whole course (worst case if you score 0 on the rest)' },
          Wr > 0 ? { label: 'Best possible', value: (pts + Wr * 100) / W, fmt: 'pct:1', note: 'with 100% on everything left' } : null,
          Math.abs(W - 100) > 0.01 ? { label: 'Weights add up to', value: W, fmt: 'pct:1', tone: 'warn', note: 'normalised to 100%' } : null
        ].filter(Boolean),
        charts: [{ type: 'bar', title: 'Score by category', labels: done.map((c) => c.name + ' (' + c.w + '%)'), series: [{ label: 'Score', data: done.map((c) => c.s), colors: done.map((c) => UC.color(c.s >= 80 ? 1 : c.s >= 65 ? 0 : 3)) }], fmt: 'pct', legend: false, yMax: 100 }],
        tables: [{ title: 'Categories', cols: ['Category', 'Weight', 'Score', 'Contribution'], fmts: ['text', 'pct', 'pct:1', 'pct:2'], rows: cats.map((c) => [c.name, c.w, isNaN(c.s) ? '—' : c.s, isNaN(c.s) ? '—' : c.w * c.s / W]) }],
        steps: [S.f('Grade = Σ(weight × score) ÷ Σ(weight of graded items)'), done.map((c) => c.w + ' × ' + F.num(c.s, 1)).join(' + ') + ' = ' + F.num(pts, 1), F.num(pts, 1) + ' ÷ ' + F.num(Wd, 1) + ' = <b>' + F.num(cur, 2) + '%</b>', Wr > 0 ? 'Needed = (' + v.goal + ' × ' + F.num(W, 1) + ' − ' + F.num(pts, 1) + ') ÷ ' + F.num(Wr, 1) + ' = ' + F.num(need, 1) + '%' : '']
      };
    }
  });

  UC.add({
    id: 'final-grade', cat: 'everyday', name: 'Final Exam Grade Needed', glyph: 'FINAL', charts: true,
    desc: 'What you need on the final to get the grade you want',
    keywords: 'final exam grade needed calculator what do i need on my final score',
    related: ['grade-calc', 'gpa'],
    inputs: [{ id: 'cur', label: 'Current grade', type: 'number', suf: '%', value: 84 }, { id: 'w', label: 'Final exam weight', type: 'number', suf: '%', value: 30, slider: [1, 100, 1] }, { id: 'goal', label: 'Grade you want', type: 'number', suf: '%', value: 85 }],
    compute(v) {
      if (!(v.w > 0 && v.w <= 100)) UC.fail('Final weight must be between 0 and 100%.');
      const w = v.w / 100, need = (v.goal - v.cur * (1 - w)) / w;
      const xs = M.range(21, (i) => i * 5);
      return {
        results: [{ label: 'You need on the final', value: need, fmt: 'pct:1', primary: true, tone: need > 100 ? 'bad' : need > 90 ? 'warn' : 'good', note: need > 100 ? 'Not reachable without extra credit' : need <= 0 ? 'Already secured — even a 0 gets you there' : 'to finish with ' + v.goal + '% (' + letter(v.goal) + ')' }, { label: 'If you ace it (100%)', value: v.cur * (1 - w) + 100 * w, fmt: 'pct:1' }, { label: 'If you score 0', value: v.cur * (1 - w), fmt: 'pct:1' }],
        charts: [{ type: 'line', title: 'Course grade by final exam score', xLinear: true, xTitle: 'Final exam score (%)', yTitle: 'Course grade (%)', series: [{ label: 'Course grade', data: xs.map((x) => ({ x, y: v.cur * (1 - w) + x * w })), fill: true }, { label: 'Target', data: xs.map((x) => ({ x, y: v.goal })), dashed: true, color: UC.color(3) }], fmt: 'pct' }],
        tables: [{ title: 'Needed for each letter', cols: ['Final grade', 'Score needed on exam'], rows: [[93, 'A'], [90, 'A−'], [87, 'B+'], [83, 'B'], [80, 'B−'], [77, 'C+'], [73, 'C'], [70, 'C−'], [60, 'D−']].map(([g, l]) => { const n = (g - v.cur * (1 - w)) / w; return [l + ' (' + g + '%)', n > 100 ? 'Not possible (' + F.num(n, 1) + '%)' : n <= 0 ? 'Guaranteed' : F.num(n, 1) + '%']; }) }],
        steps: [S.f('Needed = (target − current × (1 − w)) ÷ w'), '(' + v.goal + ' − ' + v.cur + ' × ' + F.num(1 - w, 2) + ') ÷ ' + F.num(w, 2) + ' = <b>' + F.num(need, 2) + '%</b>']
      };
    }
  });

  const GP = { 'A+': 4, A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, 'C-': 1.7, 'D+': 1.3, D: 1, 'D-': 0.7, F: 0 };
  UC.add({
    id: 'gpa', cat: 'everyday', name: 'GPA Calculator', glyph: 'GPA', popular: true,
    desc: 'Semester and cumulative GPA from letter grades and credits',
    keywords: 'gpa calculator grade point average college semester cumulative credits letter grades 4.0',
    related: ['grade-calc', 'final-grade'],
    inputs: [
      { id: 'rows', label: 'Course, credits, grade (letter or points)', type: 'textarea', rows: 6, value: 'Calculus, 4, A-\nPhysics, 4, B+\nEnglish, 3, A\nHistory, 3, B\nLab, 1, A' },
      { id: 'plus', label: 'A+ counts as 4.3', type: 'toggle', value: false },
      { type: 'section', label: 'Cumulative (optional)' },
      { id: 'pg', label: 'Previous GPA', type: 'number', value: 3.4, half: true, optional: true },
      { id: 'pc', label: 'Previous credits', type: 'number', value: 45, half: true, optional: true }
    ],
    compute(v) {
      const cs = lines(v.rows).map((l) => {
        const p = l.split(/[,;\t]/).map((x) => x.trim());
        const g = (p[2] || '').toUpperCase().replace('−', '-');
        let pts = g === 'A+' && v.plus ? 4.3 : GP[g];
        if (pts == null && g !== '') { const n = parseFloat(g); pts = n > 5 ? GP[letter(n).replace('−', '-')] : n; }
        return { name: p[0], cr: parseFloat(p[1]), g: p[2] || '', pts };
      }).filter((c) => c.cr > 0 && c.pts != null && isFinite(c.pts));
      if (!cs.length) UC.fail('Enter lines like “Calculus, 4, A-”.');
      const cr = M.sum(cs.map((c) => c.cr)), qp = M.sum(cs.map((c) => c.cr * c.pts)), gpa = qp / cr;
      const cum = v.pg >= 0 && v.pc > 0 ? (qp + v.pg * v.pc) / (cr + v.pc) : NaN;
      return {
        results: [{ label: 'Semester GPA', value: gpa, fmt: 'fixed:2', primary: true, tone: gpa >= 3.5 ? 'good' : gpa >= 2.5 ? undefined : 'warn', note: gpa >= 3.9 ? 'Summa territory' : gpa >= 3.5 ? 'Dean’s list range at many schools' : gpa < 2 ? 'Below 2.0 — academic probation risk' : '' }, isNaN(cum) ? null : { label: 'Cumulative GPA', value: cum, fmt: 'fixed:2', note: F.num(cr + v.pc, 1) + ' total credits' }, { label: 'Credits', value: cr, fmt: 'num:1' }, { label: 'Quality points', value: qp, fmt: 'num:2' }].filter(Boolean),
        tables: [{ title: 'Courses', cols: ['Course', 'Credits', 'Grade', 'Points', 'Quality pts'], fmts: ['text', 'num:1', 'text', 'fixed:1', 'num:1'], rows: cs.map((c) => [c.name, c.cr, c.g, c.pts, c.cr * c.pts]) }],
        steps: [S.f('GPA = Σ(credits × grade points) ÷ Σ credits'), F.num(qp, 2) + ' ÷ ' + F.num(cr, 1) + ' = <b>' + F.fixed(gpa, 3) + '</b>', isNaN(cum) ? '' : 'Cumulative = (' + F.num(qp, 2) + ' + ' + v.pg + ' × ' + v.pc + ') ÷ ' + F.num(cr + v.pc, 1) + ' = ' + F.fixed(cum, 3)],
        note: 'Standard US 4.0 scale: A 4.0, A− 3.7, B+ 3.3, B 3.0 … Numeric grades above 5 are treated as percentages.'
      };
    }
  });

  const DOG = { small: [15, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80], medium: [15, 24, 28, 32, 36, 42, 47, 51, 56, 60, 65, 69, 74, 78, 83, 87], large: [15, 24, 28, 32, 36, 45, 50, 55, 61, 66, 72, 77, 82, 88, 93, 99], giant: [12, 22, 31, 38, 45, 49, 56, 64, 71, 79, 86, 93, 100, 107, 114, 121] };
  const CAT = M.range(25, (i) => (i === 0 ? 15 : i === 1 ? 24 : 24 + 4 * (i - 1)));
  const humanAge = (tbl, y) => (y <= 1 ? tbl[0] * y : y >= tbl.length ? tbl[tbl.length - 1] + (y - tbl.length) * (tbl[tbl.length - 1] - tbl[tbl.length - 2]) : tbl[Math.floor(y) - 1] + (tbl[Math.floor(y)] - tbl[Math.floor(y) - 1]) * (y % 1));
  UC.add({
    id: 'pet-age', cat: 'everyday', name: 'Dog & Cat Age in Human Years', glyph: 'PET', charts: true,
    desc: 'Convert your pet’s age to human years by species and size',
    keywords: 'dog age cat age human years pet age calculator dog years puppy kitten senior',
    related: ['age'],
    inputs: [
      { id: 'pet', label: 'Pet', type: 'select', seg: true, options: [['dog', 'Dog'], ['cat', 'Cat']], value: 'dog' },
      { id: 'size', label: 'Dog size (adult weight)', type: 'select', options: [['small', 'Small (≤ 20 lb / 9 kg)'], ['medium', 'Medium (21–50 lb / 10–23 kg)'], ['large', 'Large (51–100 lb / 23–45 kg)'], ['giant', 'Giant (> 100 lb / 45 kg)']], value: 'medium', show: (v) => v.pet === 'dog' },
      { id: 'y', label: 'Age', type: 'number', suf: 'years', value: 6, half: true },
      { id: 'mo', label: '+ months', type: 'number', suf: 'months', value: 0, half: true, optional: true }
    ],
    compute(v) {
      const y = v.y + (isNaN(v.mo) ? 0 : v.mo) / 12;
      if (!(y > 0) || y > 35) UC.fail('Enter an age between 0 and 35 years.');
      const tbl = v.pet === 'cat' ? CAT : DOG[v.size], h = humanAge(tbl, y);
      const stage = v.pet === 'cat' ? (y < 0.5 ? 'Kitten' : y < 2 ? 'Junior' : y < 7 ? 'Prime adult' : y < 11 ? 'Mature' : y < 15 ? 'Senior' : 'Geriatric') : (y < 1 ? 'Puppy' : y < 2 ? 'Adolescent' : h < 50 ? 'Adult' : h < 65 ? 'Mature' : 'Senior');
      const xs = M.range(41, (i) => i * 0.5);
      return {
        results: [{ label: 'Age in human years', value: h, fmt: 'num:0', primary: true, note: stage }, v.pet === 'dog' && y >= 1 ? { label: 'Epigenetic clock estimate', value: 16 * Math.log(y) + 31, fmt: 'num:0', note: 'UCSD 2019: 16·ln(age) + 31 (Labradors)' } : null, { label: 'Old “×7” rule', value: y * 7, fmt: 'num:0', note: 'outdated — overstates young pets' }, { label: 'Life stage', value: stage }].filter(Boolean),
        charts: [{ type: 'line', title: 'Human-equivalent age', wide: true, xLinear: true, xTitle: 'Pet age (years)', yTitle: 'Human years', series: [['small', 'Small dog'], ['medium', 'Medium dog'], ['large', 'Large dog'], ['giant', 'Giant dog']].map(([k, l], i) => ({ label: l, data: xs.map((x) => ({ x, y: humanAge(DOG[k], x) })), color: UC.color(i), width: v.pet === 'dog' && v.size === k ? 3.2 : 1.5 })).concat([{ label: 'Cat', data: xs.map((x) => ({ x, y: humanAge(CAT, x) })), color: UC.color(4), dashed: true, width: v.pet === 'cat' ? 3.2 : 1.5 }, { label: 'Your pet', type: 'scatter', data: [{ x: y, y: h }], color: UC.color(3), radius: 7 }]) }],
        steps: [v.pet === 'cat' ? 'Cats: 15 human years at age 1, 24 at age 2, then +4 per year' : 'Dogs: ~15 human years at age 1 and ~24 at 2; after that larger breeds age faster', 'Age ' + F.num(y, 2) + ' → <b>' + F.num(h, 1) + ' human years</b> (interpolated from the vets’ chart)']
      };
    }
  });

  UC.add({
    id: 'dice-roller', cat: 'everyday', name: 'Dice Roller & Coin Flip', glyph: '⚂', charts: true,
    desc: 'Roll any dice or flip coins — with a simulation histogram',
    keywords: 'dice roller roll dice coin flip toss heads tails random d20 d6 simulator',
    related: ['dice', 'random', 'probability'],
    inputs: [
      { id: 'm', label: 'Mode', type: 'select', seg: true, options: [['dice', 'Roll dice'], ['coin', 'Flip coins']], value: 'dice' },
      { id: 'n', label: 'Number of dice', type: 'number', value: 2, half: true, step: 1, min: 1, show: (v) => v.m === 'dice' },
      { id: 's', label: 'Sides', type: 'select', options: [[4, 'd4'], [6, 'd6'], [8, 'd8'], [10, 'd10'], [12, 'd12'], [20, 'd20'], [100, 'd100']], value: 6, half: true, show: (v) => v.m === 'dice' },
      { id: 'sims', label: 'Simulate this many rolls / flips', type: 'number', value: 1000, slider: [10, 100000, 10] }
    ],
    compute(v) {
      const R = (k) => 1 + Math.floor(Math.random() * k), sims = Math.round(v.sims);
      if (!(sims >= 1 && sims <= 1e6)) UC.fail('Simulate between 1 and 1,000,000 times.');
      if (v.m === 'coin') {
        let h = 0, run = 0, best = 0, last = -1;
        const seq = [], pts = [], every = Math.max(1, Math.floor(sims / 200));
        for (let i = 1; i <= sims; i++) { const c = Math.random() < 0.5 ? 1 : 0; h += c; run = c === last ? run + 1 : 1; last = c; best = Math.max(best, run); if (i <= 60) seq.push(c ? 'H' : 'T'); if (i % every === 0 || i === sims) pts.push({ x: i, y: h / i * 100 }); }
        return {
          results: [{ label: 'First flip', value: seq[0] === 'H' ? 'Heads' : 'Tails', primary: true, note: 'change any input to flip again' }, { label: 'Heads', value: h, fmt: 'int', note: F.pct(h / sims * 100, 2) }, { label: 'Tails', value: sims - h, fmt: 'int', note: F.pct((sims - h) / sims * 100, 2) }, { label: 'Longest streak', value: best, fmt: 'int', note: 'expected ≈ ' + F.num(Math.log2(sims), 1) }],
          html: '<div class="card-title"><b>First ' + seq.length + ' flips</b></div><div class="big-out">' + seq.join(' ') + '</div>',
          charts: [{ type: 'line', title: 'Running share of heads', wide: true, xLinear: true, xTitle: 'Flips', series: [{ label: '% heads', data: pts }, { label: '50%', data: [{ x: 1, y: 50 }, { x: sims, y: 50 }], dashed: true, color: UC.color(3) }], fmt: 'pct', beginAtZero: false }],
          steps: ['Each flip is independent with P(heads) = ½', 'Law of large numbers: the share of heads drifts toward 50% as flips increase']
        };
      }
      const n = Math.round(v.n), s = Number(v.s);
      if (!(n >= 1 && n <= 50)) UC.fail('Roll between 1 and 50 dice.');
      let dist = [1];
      for (let d = 0; d < n; d++) { const nx = new Array(dist.length + s - 1).fill(0); dist.forEach((p, i) => { for (let f = 0; f < s; f++) nx[i + f] += p / s; }); dist = nx; }
      const counts = new Array(n * s - n + 1).fill(0), roll = M.range(n, () => R(s));
      let tot = 0;
      for (let i = 0; i < sims; i++) { let sum = 0; for (let d = 0; d < n; d++) sum += R(s); counts[sum - n]++; tot += sum; }
      const sum = M.sum(roll), mean = n * (s + 1) / 2, mode = dist.indexOf(Math.max(...dist)) + n;
      return {
        results: [{ label: 'You rolled', value: sum, fmt: 'int', primary: true, note: n > 1 ? roll.join(' + ') : n + 'd' + s + ' · change any input to roll again' }, { label: 'Expected average', value: mean, fmt: 'num:2', note: 'simulated: ' + F.num(tot / sims, 3) }, { label: 'Range', value: n + ' – ' + n * s }, { label: 'Most likely sum', value: mode, fmt: 'int', note: F.pct(dist[mode - n] * 100, 2) + ' chance' }, { label: 'Std deviation', value: Math.sqrt(n * (s * s - 1) / 12), fmt: 'num:2' }],
        charts: [{ type: 'bar', title: sims + ' simulated rolls of ' + n + 'd' + s, wide: true, labels: counts.map((_, i) => String(i + n)), series: [{ label: 'Observed', data: counts }, { label: 'Expected', type: 'line', data: dist.map((p) => p * sims), color: UC.color(3), points: true }] }],
        steps: [S.f('E[sum] = n × (s + 1) / 2 = ' + n + ' × ' + (s + 1) + ' / 2 = ' + mean), 'Expected counts come from convolving the uniform distribution of one die ' + n + ' times']
      };
    }
  });

  UC.add({
    id: 'appliance-energy', cat: 'everyday', name: 'Electricity Cost by Appliance', glyph: 'kWh', charts: true,
    desc: 'Monthly kWh and cost for every appliance in your home',
    keywords: 'electricity bill appliance energy cost kwh watts usage power consumption home',
    related: ['solar-payback', 'carbon-footprint'],
    inputs: [
      { id: 'rows', label: 'Appliance, watts, hours per day, quantity', type: 'textarea', rows: 8, value: 'Refrigerator, 150, 10\nAir conditioner, 1500, 5\nLED bulbs, 9, 5, 10\nTV, 100, 4\nLaptop, 60, 6\nWashing machine, 500, 1\nWater heater, 4000, 1.5\nMicrowave, 1100, 0.3' },
      { id: 'price', label: 'Electricity price', type: 'number', unit: '$', suf: '/kWh', value: 0.16, half: true },
      { id: 'grid', label: 'Grid CO₂', type: 'number', suf: 'kg/kWh', value: 0.4, half: true, optional: true }
    ],
    compute(v) {
      const ap = lines(v.rows).map((l) => { const p = l.split(/[,;\t]/).map((x) => x.trim()); const q = p[3] === undefined || p[3] === '' ? 1 : parseFloat(p[3]); return { name: p[0], w: parseFloat(p[1]), h: parseFloat(p[2]), q }; }).filter((a) => a.w >= 0 && a.h >= 0 && a.q >= 0);
      if (!ap.length) UC.fail('Enter lines like “TV, 100, 4”.');
      if (ap.some((a) => a.h > 24)) UC.fail('Hours per day cannot exceed 24.');
      ap.forEach((a) => { a.day = a.w * a.h * a.q / 1000; a.mon = a.day * 30.44; a.cost = a.mon * v.price; });
      const kwh = M.sum(ap.map((a) => a.mon)), cost = kwh * v.price, top = ap.reduce((a, b) => (b.mon > a.mon ? b : a));
      return {
        results: [{ label: 'Monthly cost', value: cost, fmt: 'money', primary: true, note: F.int(kwh) + ' kWh per month' }, { label: 'Yearly cost', value: cost * 12, fmt: 'money0' }, { label: 'Daily use', value: kwh / 30.44, fmt: 'num:1', note: 'kWh' }, { label: 'Biggest user', value: top.name, note: F.pct(top.mon / kwh * 100, 0) + ' · ' + money(top.cost) + '/mo' }, isNaN(v.grid) ? null : { label: 'CO₂ per year', value: kwh * 12 * v.grid / 1000, fmt: 'num:2', note: 'tonnes' }].filter(Boolean),
        charts: [{ type: 'doughnut', title: 'Share of monthly cost', labels: ap.map((a) => a.name), series: [{ data: ap.map((a) => +a.cost.toFixed(2)) }], fmt: 'money' }, { type: 'bar', title: 'kWh per month', horizontal: true, labels: ap.map((a) => a.name), series: [{ label: 'kWh', data: ap.map((a) => a.mon) }], legend: false }],
        tables: [{ title: 'Appliances', cols: ['Appliance', 'Watts × qty', 'Hours/day', 'kWh/month', 'Cost/month', 'Cost/year'], fmts: ['text', 'num', 'num:1', 'num:1', 'money', 'money'], rows: ap.map((a) => [a.name, a.w * a.q, a.h, a.mon, a.cost, a.cost * 12]), foot: ['Total', '', '', kwh, cost, cost * 12] }],
        steps: [S.f('kWh/day = watts × hours × quantity ÷ 1000'), S.f('Monthly cost = kWh/day × 30.44 × price'), 'Total = ' + F.num(kwh, 1) + ' kWh × ' + money(v.price) + ' = <b>' + money(cost) + '</b>'],
        note: 'Fridges and ACs cycle on and off — enter the hours the compressor actually runs (≈ 8–12 h/day for a fridge).'
      };
    }
  });

  const PER = { day: 365.25, workday: 260.89, week: 52.18, month: 12 };
  UC.add({
    id: 'habit-cost', cat: 'everyday', name: 'Habit Cost (Latte Factor)', glyph: '☕', popular: true, charts: true,
    desc: 'What a daily habit really costs — and what it could grow to if invested',
    keywords: 'habit cost latte factor coffee smoking daily spending invested opportunity cost',
    related: ['subscriptions', 'cost-of-delay', 'compound-interest'],
    inputs: [
      { id: 'cost', label: 'Cost each time', type: 'number', unit: '$', value: 5.5, half: true },
      { id: 'times', label: 'Times', type: 'number', value: 1, half: true },
      { id: 'per', label: 'Per', type: 'select', seg: true, options: [['day', 'Day'], ['workday', 'Workday'], ['week', 'Week'], ['month', 'Month']], value: 'workday' },
      { id: 'yrs', label: 'Years', type: 'number', suf: 'yrs', value: 20, slider: [1, 50, 1], half: true },
      { id: 'r', label: 'Investment return', type: 'number', suf: '%/yr', value: 7, half: true },
      { id: 'inf', label: 'Price increase', type: 'number', suf: '%/yr', value: 3, half: true },
      { id: 'wage', label: 'Your hourly pay (optional)', type: 'number', unit: '$', value: 30, half: true, optional: true }
    ],
    compute(v) {
      const yearly = v.cost * v.times * PER[v.per], yrs = Math.round(v.yrs), i = v.r / 1200;
      let spent = 0, inv = 0;
      const S1 = [0], I1 = [0];
      for (let y = 0; y < yrs; y++) { const mo = yearly / 12 * Math.pow(1 + v.inf / 100, y); for (let k = 0; k < 12; k++) { spent += mo; inv = inv * (1 + i) + mo; } S1.push(spent); I1.push(inv); }
      return {
        results: [{ label: 'If invested instead', value: inv, fmt: 'money0', primary: true, note: 'after ' + yrs + ' years at ' + v.r + '%', tone: 'good' }, { label: 'Cost per year', value: yearly, fmt: 'money0', note: money(yearly / 12) + ' per month' }, { label: 'Total spent over ' + yrs + ' yrs', value: spent, fmt: 'money0' }, { label: 'Growth you’d miss', value: inv - spent, fmt: 'money0' }, v.wage > 0 ? { label: 'Work hours per year', value: yearly / v.wage, fmt: 'num:0', note: 'pre-tax hours to pay for it' } : null].filter(Boolean),
        charts: [{ type: 'line', title: 'Spent vs invested', wide: true, labels: S1.map((_, y) => 'Y' + y), series: [{ label: 'Invested value', data: I1, fill: true, color: UC.color(1) }, { label: 'Money spent', data: S1, fill: true, color: UC.color(3) }], fmt: 'money' }],
        steps: ['Yearly = ' + money(v.cost) + ' × ' + v.times + ' × ' + PER[v.per] + ' = ' + money(yearly), 'Each month’s cost is invested at ' + v.r + '%/yr compounded monthly; price rises ' + v.inf + '%/yr', 'After ' + yrs + ' years: <b>' + F.money0(inv) + '</b>']
      };
    }
  });

  UC.add({
    id: 'ev-vs-gas', cat: 'everyday', name: 'Electric vs Gas Car Cost', glyph: 'EV', charts: true,
    desc: 'Total cost of ownership, break-even year and CO₂',
    keywords: 'ev vs gas electric car cost comparison petrol total cost of ownership break even savings',
    related: ['trip-fuel-cost', 'car-co2', 'auto-loan'],
    inputs: [
      { id: 'du', label: 'Units', type: 'select', seg: true, options: [['km', 'km · L/100 km'], ['mi', 'miles · mpg']], value: 'km' },
      { id: 'dist', label: 'Distance per year', type: 'number', value: 15000, half: true },
      { id: 'yrs', label: 'Years of ownership', type: 'number', value: 8, half: true, slider: [1, 20, 1] },
      { type: 'section', label: 'Gas car' },
      { id: 'gp', label: 'Purchase price', type: 'number', unit: '$', value: 32000, half: true },
      { id: 'gm', label: 'Maintenance / yr', type: 'number', unit: '$', value: 900, half: true },
      { id: 'gl', label: 'Consumption', type: 'number', suf: 'L/100 km', value: 7.5, half: true, show: (v) => v.du !== 'mi' },
      { id: 'mpg', label: 'Fuel economy', type: 'number', suf: 'mpg', value: 30, half: true, show: (v) => v.du === 'mi' },
      { id: 'fp', label: 'Fuel price', type: 'number', unit: '$', suf: '/L', value: 1.6, half: true, show: (v) => v.du !== 'mi' },
      { id: 'fpg', label: 'Fuel price', type: 'number', unit: '$', suf: '/gal', value: 3.5, half: true, show: (v) => v.du === 'mi' },
      { type: 'section', label: 'Electric car' },
      { id: 'ep', label: 'Purchase price (after incentives)', type: 'number', unit: '$', value: 38000, half: true },
      { id: 'em', label: 'Maintenance / yr', type: 'number', unit: '$', value: 500, half: true },
      { id: 'ek', label: 'Consumption per 100 km / mi', type: 'number', suf: 'kWh', value: 17, half: true },
      { id: 'kp', label: 'Electricity price', type: 'number', unit: '$', suf: '/kWh', value: 0.16, half: true },
      { id: 'grid', label: 'Grid CO₂', type: 'number', suf: 'kg/kWh', value: 0.4, optional: true }
    ],
    compute(v) {
      const mi = v.du === 'mi', yrs = Math.round(v.yrs);
      const liters = mi ? v.dist / v.mpg * 3.785411784 : v.dist * v.gl / 100, gFuel = mi ? v.dist / v.mpg * v.fpg : liters * v.fp;
      const kwh = v.dist * v.ek / 100, eFuel = kwh * v.kp;
      const gY = gFuel + v.gm, eY = eFuel + v.em;
      const G = M.range(yrs + 1, (y) => v.gp + gY * y), E = M.range(yrs + 1, (y) => v.ep + eY * y);
      const be = eY < gY ? (v.ep - v.gp) / (gY - eY) : NaN;
      const grid = isNaN(v.grid) ? 0.4 : v.grid, gCO2 = liters * 2.31 / 1000, eCO2 = kwh * grid / 1000;
      const save = G[yrs] - E[yrs], unit = mi ? 'mile' : 'km';
      return {
        results: [{ label: save >= 0 ? 'EV saves you' : 'Gas car saves you', value: Math.abs(save), fmt: 'money0', primary: true, tone: save >= 0 ? 'good' : 'warn', note: 'over ' + yrs + ' years' }, { label: 'Break-even', value: be <= 0 ? 'Immediately' : isNaN(be) ? 'Never' : F.num(be, 1) + ' years', tone: be <= yrs ? 'good' : 'warn' }, { label: 'Gas: fuel per year', value: gFuel, fmt: 'money0', note: F.money(gFuel / v.dist, 3) + ' per ' + unit }, { label: 'EV: charging per year', value: eFuel, fmt: 'money0', note: F.money(eFuel / v.dist, 3) + ' per ' + unit }, { label: 'CO₂ per year', value: 'Gas ' + F.num(gCO2, 2) + ' t · EV ' + F.num(eCO2, 2) + ' t', note: 'tailpipe vs grid', wide: true }],
        charts: [{ type: 'line', title: 'Cumulative cost of ownership', wide: true, labels: G.map((_, y) => 'Y' + y), series: [{ label: 'Gas car', data: G, color: UC.color(3) }, { label: 'Electric car', data: E, color: UC.color(1) }], fmt: 'money', beginAtZero: false, points: true }],
        steps: ['Gas running cost = ' + money(gFuel) + ' fuel + ' + money(v.gm) + ' maintenance = ' + money(gY) + '/yr', 'EV running cost = ' + F.int(kwh) + ' kWh × ' + money(v.kp) + ' + ' + money(v.em) + ' = ' + money(eY) + '/yr', 'Break-even = price gap ÷ yearly saving = ' + money(v.ep - v.gp) + ' ÷ ' + money(gY - eY)],
        note: 'Ignores financing, insurance and resale value; EV charging at public fast chargers can cost 2–3× home rates.'
      };
    }
  });

  const PARTY = {
    wedding: [['Venue & catering', 45], ['Photo & video', 12], ['Attire & beauty', 10], ['Flowers & decor', 10], ['Music & entertainment', 8], ['Cake', 2], ['Stationery', 2], ['Transport', 2], ['Favors & gifts', 3], ['Contingency', 6]],
    birthday: [['Food & drinks', 40], ['Venue', 20], ['Entertainment', 15], ['Decorations', 10], ['Cake', 8], ['Favors', 4], ['Invitations', 3]],
    corporate: [['Catering', 35], ['Venue', 30], ['AV & tech', 12], ['Entertainment', 8], ['Decor', 5], ['Printing & swag', 4], ['Staff & contingency', 6]]
  };
  UC.add({
    id: 'party-budget', cat: 'everyday', name: 'Wedding & Party Budget', glyph: 'PARTY', charts: true,
    desc: 'Split an event budget into categories and cost per guest',
    keywords: 'wedding budget party budget event planner breakdown per guest birthday corporate',
    related: ['expense-split', 'budget'],
    inputs: [
      { id: 'type', label: 'Event', type: 'select', seg: true, options: [['wedding', 'Wedding'], ['birthday', 'Party'], ['corporate', 'Corporate'], ['custom', 'Custom']], value: 'wedding' },
      { id: 'budget', label: 'Total budget', type: 'number', unit: '$', value: 30000, half: true },
      { id: 'guests', label: 'Guests', type: 'number', value: 100, half: true },
      { id: 'custom', label: 'Category: % (one per line)', type: 'textarea', rows: 5, value: 'Venue: 30\nFood: 40\nMusic: 15\nDecor: 15', show: (v) => v.type === 'custom' }
    ],
    compute(v) {
      let cats = v.type === 'custom' ? lines(v.custom).map(nameNums).filter((x) => x.nums.length).map((x) => [x.name, x.nums[0]]) : PARTY[v.type];
      if (!cats.length) UC.fail('Enter categories like “Venue: 30”.');
      const tp = M.sum(cats.map((c) => c[1]));
      if (!(tp > 0)) UC.fail('Percentages must add up to more than 0.');
      const rows = cats.map((c) => [c[0], c[1] / tp * 100, v.budget * c[1] / tp, v.guests > 0 ? v.budget * c[1] / tp / v.guests : NaN]);
      return {
        results: [{ label: 'Per guest', value: v.guests > 0 ? v.budget / v.guests : NaN, fmt: 'money', primary: true, note: F.int(v.guests) + ' guests' }].concat(rows.slice(0, 3).map((r) => ({ label: r[0], value: r[2], fmt: 'money0', note: F.pct(r[1], 0) }))).concat(Math.abs(tp - 100) > 0.01 ? [{ label: 'Percentages added to', value: tp, fmt: 'pct:1', tone: 'warn', note: 'scaled to 100%' }] : []),
        charts: [{ type: 'doughnut', title: 'Budget breakdown', labels: rows.map((r) => r[0]), series: [{ data: rows.map((r) => r[2]) }], fmt: 'money', wide: true }],
        tables: [{ title: 'Allocation', cols: ['Category', 'Share', 'Amount', 'Per guest'], fmts: ['text', 'pct:1', 'money0', 'money'], rows, foot: ['Total', 100, v.budget, v.guests > 0 ? v.budget / v.guests : ''] }],
        steps: ['Amount = budget × category share', v.type === 'custom' ? 'Your percentages are normalised to 100%' : 'Typical industry allocation for a ' + v.type + ' event — adjust to your priorities']
      };
    }
  });

  const HOME = { studio: ['Studio', 25, '10 ft truck'], b1: ['1 bedroom', 40, '10–12 ft truck'], b2: ['2 bedrooms', 60, '15 ft truck'], b3: ['3 bedrooms', 90, '20 ft truck'], b4: ['4 bedrooms', 120, '26 ft truck'], b5: ['5+ bedrooms', 150, '26 ft truck + extra trip'] };
  UC.add({
    id: 'moving-boxes', cat: 'everyday', name: 'Moving Box Estimator', glyph: 'BOX', charts: true,
    desc: 'How many boxes, how much tape and what size truck',
    keywords: 'moving boxes estimator how many boxes packing supplies tape truck size move house',
    related: ['party-budget'],
    inputs: [
      { id: 'home', label: 'Home size', type: 'select', options: Object.keys(HOME).map((k) => [k, HOME[k][0]]), value: 'b2' },
      { id: 'ppl', label: 'People', type: 'number', value: 2, half: true, step: 1, min: 1 },
      { id: 'style', label: 'Stuff level', type: 'select', options: [[0.75, 'Minimalist'], [1, 'Average'], [1.3, 'Lots of stuff']], value: 1, half: true },
      { id: 'books', label: 'Large book / media collection', type: 'toggle', value: false }
    ],
    compute(v) {
      const h = HOME[v.home], tot = Math.round(h[1] * v.style + 6 * Math.max(0, Math.round(v.ppl) - 1) + (v.books ? 10 : 0));
      const t = [['Small (books, cans)', Math.round(tot * 0.35) + (v.books ? 6 : 0)], ['Medium (kitchen, toys)', Math.round(tot * 0.4)], ['Large (linens, lamps)', Math.round(tot * 0.2)], ['Wardrobe', Math.max(1, Math.round(tot * 0.05))]];
      const n = M.sum(t.map((x) => x[1]));
      return {
        results: [{ label: 'Boxes needed', value: n, fmt: 'int', primary: true, note: h[0] + ' · ' + Math.round(v.ppl) + ' people' }].concat(t.map((x) => ({ label: x[0], value: x[1], fmt: 'int' }))).concat([{ label: 'Packing tape', value: Math.ceil(n / 10), fmt: 'int', note: 'rolls (≈ 1 per 10 boxes)' }, { label: 'Packing paper', value: Math.ceil(n / 25) * 10, fmt: 'int', note: 'lb (≈ 10 lb per 25 boxes)' }, { label: 'Truck', value: h[2] }, { label: 'Packing time', value: n * 12 / 60, fmt: 'num:0', note: 'hours at ~12 min per box' }]),
        charts: [{ type: 'doughnut', title: 'Box sizes', labels: t.map((x) => x[0]), series: [{ data: t.map((x) => x[1]) }], fmt: 'int' }],
        steps: ['Base for ' + h[0] + ': ' + h[1] + ' boxes × ' + v.style + ' (stuff level)', '+ 6 per extra person' + (v.books ? ' + 10 for books' : ''), 'Split ≈ 35% small, 40% medium, 20% large, 5% wardrobe'],
        note: 'Rule-of-thumb estimate. Heavy items go in small boxes; keep each box under ~50 lb (23 kg).'
      };
    }
  });

  UC.add({
    id: 'reading-goal', cat: 'everyday', name: 'Reading Time & Books per Year', glyph: 'READ', charts: true,
    desc: 'How long a book takes and how many you can read a year',
    keywords: 'reading time books per year reading speed wpm pages reading goal challenge',
    related: ['habit-cost'],
    inputs: [
      { id: 'm', label: 'Mode', type: 'select', seg: true, options: [['time', 'I read X min/day'], ['goal', 'I want X books/year']], value: 'time' },
      { id: 'pages', label: 'Pages per book', type: 'number', value: 320, half: true },
      { id: 'wpp', label: 'Words per page', type: 'number', value: 275, half: true },
      { id: 'wpm', label: 'Reading speed', type: 'number', suf: 'wpm', value: 238, slider: [100, 700, 1], hint: 'Average adult silent reading ≈ 238 wpm (non-fiction) to 260 wpm (fiction)' },
      { id: 'min', label: 'Reading per day', type: 'number', suf: 'min', value: 30, show: (v) => v.m !== 'goal' },
      { id: 'goal', label: 'Books per year goal', type: 'number', value: 24, show: (v) => v.m === 'goal' }
    ],
    compute(v) {
      if (!(v.pages > 0 && v.wpp > 0 && v.wpm > 0)) UC.fail('Pages, words per page and speed must be positive.');
      const bookMin = v.pages * v.wpp / v.wpm;
      const perDay = v.m === 'goal' ? v.goal * bookMin / 365 : v.min, books = 365 * perDay / bookMin;
      const xs = [5, 10, 15, 20, 30, 45, 60, 90, 120];
      return {
        results: [v.m === 'goal' ? { label: 'Read per day', value: perDay, fmt: 'num:0', primary: true, note: 'minutes · ' + F.num(v.goal * v.pages / 365, 0) + ' pages/day' } : { label: 'Books per year', value: books, fmt: 'num:1', primary: true, note: 'at ' + v.min + ' min/day' }, { label: 'Time per book', value: Math.floor(bookMin / 60) + ' h ' + Math.round(bookMin % 60) + ' min', note: F.num(v.pages * v.wpp, 0) + ' words' }, { label: 'Days per book', value: bookMin / perDay, fmt: 'num:1' }, { label: 'Pages per day', value: perDay * v.wpm / v.wpp, fmt: 'num:0' }, { label: 'Hours per year', value: perDay * 365 / 60, fmt: 'num:0' }],
        charts: [{ type: 'bar', title: 'Books per year by daily reading time', labels: xs.map((x) => x + ' min'), series: [{ label: 'Books / year', data: xs.map((x) => 365 * x / bookMin), colors: xs.map((x) => (Math.abs(x - perDay) < 1e-9 ? UC.color(1) : UC.color(0))) }], fmt: 'num:1', legend: false }],
        steps: [S.f('Book time = pages × words/page ÷ wpm'), v.pages + ' × ' + v.wpp + ' ÷ ' + v.wpm + ' = ' + F.num(bookMin, 0) + ' min', v.m === 'goal' ? 'Daily minutes = ' + v.goal + ' × ' + F.num(bookMin, 0) + ' ÷ 365 = <b>' + F.num(perDay, 1) + '</b>' : 'Books/yr = 365 × ' + v.min + ' ÷ ' + F.num(bookMin, 0) + ' = <b>' + F.num(books, 1) + '</b>']
      };
    }
  });
})(window.UC);
