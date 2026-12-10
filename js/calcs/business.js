(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const money = (x) => F.money(x);

  UC.add({
    id: 'break-even', cat: 'business', name: 'Break-Even Analysis', glyph: 'BEP', popular: true, charts: true,
    desc: 'Units and revenue needed to cover costs',
    keywords: 'break even point fixed variable cost contribution margin',
    inputs: [
      { id: 'fixed', label: 'Fixed costs (per period)', type: 'number', unit: '$', value: 25000 },
      { id: 'price', label: 'Price per unit', type: 'number', unit: '$', value: 80, half: true },
      { id: 'vc', label: 'Variable cost per unit', type: 'number', unit: '$', value: 45, half: true },
      { id: 'target', label: 'Target profit (optional)', type: 'number', unit: '$', value: 10000, optional: true },
      { id: 'sold', label: 'Expected units sold (optional)', type: 'number', value: 1100, optional: true }
    ],
    compute(v) {
      const cm = v.price - v.vc;
      if (cm <= 0) UC.fail('Price must exceed variable cost per unit — otherwise you never break even.');
      const be = v.fixed / cm, beRev = be * v.price, cmr = cm / v.price * 100;
      const tgt = (v.fixed + (v.target || 0)) / cm;
      const maxU = Math.ceil(Math.max(be * 2, v.sold || 0, tgt) * 1.1);
      const us = M.range(21, (i) => Math.round(maxU * i / 20));
      const res = [
        { label: 'Break-even units', value: Math.ceil(be), fmt: 'int', primary: true, note: 'exact ' + F.num(be, 2) + ' units' },
        { label: 'Break-even revenue', value: beRev, fmt: 'money' },
        { label: 'Contribution margin', value: cm, fmt: 'money', note: F.pct(cmr, 1) + ' of price' },
        v.target ? { label: 'Units for target profit', value: Math.ceil(tgt), fmt: 'int' } : null
      ];
      if (!isNaN(v.sold)) {
        const profit = v.sold * cm - v.fixed;
        res.push({ label: 'Profit at ' + F.int(v.sold) + ' units', value: profit, fmt: 'money', tone: profit >= 0 ? 'good' : 'bad' }, { label: 'Margin of safety', value: (v.sold - be) / v.sold * 100, fmt: 'pct:1' }, { label: 'Operating leverage', value: v.sold * cm / profit, fmt: 'num:2' });
      }
      return {
        results: res.filter(Boolean),
        charts: [{ type: 'line', title: 'Cost–volume–profit chart', wide: true, xLinear: true, xTitle: 'Units', labels: null,
          series: [{ label: 'Revenue', data: us.map((u) => ({ x: u, y: u * v.price })), color: UC.color(1) }, { label: 'Total cost', data: us.map((u) => ({ x: u, y: v.fixed + u * v.vc })), color: UC.color(3) }, { label: 'Fixed cost', data: us.map((u) => ({ x: u, y: v.fixed })), dashed: true, color: UC.color(8) }, { label: 'Break-even', data: [{ x: be, y: beRev }], type: 'scatter', color: UC.color(0), radius: 7 }], fmt: 'money' }],
        steps: ['Contribution margin = price − variable cost = ' + money(v.price) + ' − ' + money(v.vc) + ' = <b>' + money(cm) + '</b>', S.f('Break-even units = fixed costs ÷ CM = ' + money(v.fixed) + ' ÷ ' + money(cm) + ' = ' + F.num(be, 2)), 'Break-even revenue = units × price = <b>' + money(beRev) + '</b>']
      };
    }
  });

  UC.add({
    id: 'margin', cat: 'business', name: 'Margin & Markup', glyph: 'M%', popular: true,
    desc: 'Price from cost & margin, or margin from price',
    keywords: 'profit margin markup gross margin selling price cost',
    inputs: [
      { id: 'mode', label: 'I know', type: 'select', seg: true, options: [['cp', 'Cost & price'], ['cm', 'Cost & margin'], ['ck', 'Cost & markup'], ['pm', 'Price & margin']], value: 'cp' },
      { id: 'cost', label: 'Cost', type: 'number', unit: '$', value: 60, show: (v) => v.mode !== 'pm' },
      { id: 'price', label: 'Selling price', type: 'number', unit: '$', value: 100, show: (v) => v.mode === 'cp' || v.mode === 'pm' },
      { id: 'margin', label: 'Gross margin', type: 'number', suf: '%', value: 40, show: (v) => v.mode === 'cm' || v.mode === 'pm' },
      { id: 'markup', label: 'Markup', type: 'number', suf: '%', value: 66.67, show: (v) => v.mode === 'ck' }
    ],
    compute(v) {
      let c, p;
      if (v.mode === 'cp') { c = v.cost; p = v.price; }
      else if (v.mode === 'cm') { if (v.margin >= 100) UC.fail('Margin must be below 100%.'); c = v.cost; p = c / (1 - v.margin / 100); }
      else if (v.mode === 'ck') { c = v.cost; p = c * (1 + v.markup / 100); }
      else { p = v.price; c = p * (1 - v.margin / 100); }
      const profit = p - c;
      return {
        results: [{ label: 'Selling price', value: p, fmt: 'money', primary: v.mode !== 'cp' && v.mode !== 'pm' }, { label: 'Gross margin', value: profit / p * 100, fmt: 'pct:2', primary: v.mode === 'cp' }, { label: 'Markup', value: profit / c * 100, fmt: 'pct:2' }, { label: 'Profit per unit', value: profit, fmt: 'money' }, { label: 'Cost', value: c, fmt: 'money', primary: v.mode === 'pm' }],
        html: UC.breakdown([{ label: 'Cost', value: c, color: UC.color(8) }, { label: 'Profit', value: profit, color: UC.color(1) }]),
        steps: ['Margin = profit ÷ price = ' + money(profit) + ' ÷ ' + money(p), 'Markup = profit ÷ cost = ' + money(profit) + ' ÷ ' + money(c), S.note('Margin is always smaller than markup: a 50% margin is a 100% markup.')]
      };
    }
  });

  UC.add({
    id: 'discount', cat: 'business', name: 'Discount Calculator', glyph: '−%', popular: true,
    desc: 'Sale price with stacked discounts and tax',
    keywords: 'discount sale price percent off coupon stacked',
    inputs: [
      { id: 'price', label: 'Original price', type: 'number', unit: '$', value: 249.99 },
      { id: 'd1', label: 'Discount', type: 'number', suf: '% off', value: 25, slider: [0, 90, 1] },
      { id: 'd2', label: 'Extra discount (stacked)', type: 'number', suf: '% off', value: 10, optional: true },
      { id: 'flat', label: 'Coupon (flat amount)', type: 'number', unit: '$', value: 0, optional: true },
      { id: 'tax', label: 'Sales tax', type: 'number', suf: '%', value: 0, optional: true }
    ],
    compute(v) {
      const a = v.price * (1 - v.d1 / 100), b = a * (1 - (v.d2 || 0) / 100), c = Math.max(0, b - (v.flat || 0));
      const final = c * (1 + (v.tax || 0) / 100), saved = v.price - c;
      return {
        results: [{ label: 'You pay', value: final, fmt: 'money', primary: true, note: v.tax ? 'incl. ' + v.tax + '% tax' : '' }, { label: 'You save', value: saved, fmt: 'money', tone: 'good' }, { label: 'Effective discount', value: saved / v.price * 100, fmt: 'pct:2', note: v.d2 ? 'not ' + (v.d1 + v.d2) + '% — stacked discounts multiply' : '' }, { label: 'Price before tax', value: c, fmt: 'money' }],
        steps: [money(v.price) + ' × (1 − ' + v.d1 + '%) = ' + money(a), v.d2 ? money(a) + ' × (1 − ' + v.d2 + '%) = ' + money(b) : null, v.flat ? money(b) + ' − coupon ' + money(v.flat) + ' = ' + money(c) : null, v.tax ? money(c) + ' × (1 + ' + v.tax + '%) = <b>' + money(final) + '</b>' : null]
      };
    }
  });

  UC.add({
    id: 'commission', cat: 'business', name: 'Commission Calculator', glyph: 'COM',
    desc: 'Flat or tiered sales commission',
    keywords: 'sales commission tiered rate earnings',
    inputs: [
      { id: 'sales', label: 'Sales amount', type: 'number', unit: '$', value: 180000 },
      { id: 'mode', label: 'Structure', type: 'select', seg: true, options: [['flat', 'Flat rate'], ['tier', 'Tiered']], value: 'tier' },
      { id: 'rate', label: 'Commission rate', type: 'number', suf: '%', value: 5, show: (v) => v.mode === 'flat' },
      { id: 'tiers', label: 'Tiers — up to amount, rate % (last = above)', type: 'textarea', rows: 4, value: '50000, 3\n100000, 5\n200000, 7\n0, 10', show: (v) => v.mode === 'tier' },
      { id: 'base', label: 'Base salary for the period', type: 'number', unit: '$', value: 0, optional: true }
    ],
    compute(v) {
      let com = 0; const rows = [];
      if (v.mode === 'flat') { com = v.sales * v.rate / 100; rows.push(['All sales', v.sales, v.rate, com]); }
      else {
        const tiers = v.tiers.split('\n').map(M.nums).filter((t) => t.length >= 2);
        let prev = 0;
        for (const [cap, r] of tiers) {
          const top = cap > 0 ? Math.min(cap, v.sales) : v.sales;
          if (top > prev) { const amt = (top - prev) * r / 100; com += amt; rows.push([F.money(prev, 0) + ' – ' + (cap > 0 ? F.money(cap, 0) : '∞'), top - prev, r, amt]); }
          if (cap <= 0 || cap >= v.sales) break;
          prev = cap;
        }
      }
      return {
        results: [{ label: 'Commission', value: com, fmt: 'money', primary: true }, { label: 'Effective rate', value: com / v.sales * 100, fmt: 'pct:2' }, { label: 'Total pay', value: com + (v.base || 0), fmt: 'money' }],
        tables: [{ title: 'Tier breakdown', cols: ['Band', 'Sales in band', 'Rate', 'Commission'], fmts: ['text', 'money', 'pct', 'money'], rows, foot: ['Total', v.sales, '', com] }]
      };
    }
  });

  UC.add({
    id: 'ltv-cac', cat: 'business', name: 'Customer Lifetime Value & CAC', glyph: 'LTV', charts: true,
    desc: 'LTV, CAC, LTV:CAC ratio and payback months',
    keywords: 'ltv clv cac customer lifetime value acquisition cost saas unit economics churn',
    inputs: [
      { id: 'arpu', label: 'Avg revenue per customer / month', type: 'number', unit: '$', value: 79 },
      { id: 'gm', label: 'Gross margin', type: 'number', suf: '%', value: 78, half: true },
      { id: 'churn', label: 'Monthly churn', type: 'number', suf: '%', value: 3, half: true },
      { id: 'spend', label: 'Sales & marketing spend', type: 'number', unit: '$', value: 60000, half: true },
      { id: 'newc', label: 'New customers acquired', type: 'number', value: 200, half: true }
    ],
    compute(v) {
      const life = 1 / (v.churn / 100), ltv = v.arpu * v.gm / 100 * life, cac = v.spend / v.newc, ratio = ltv / cac, pb = cac / (v.arpu * v.gm / 100);
      const months = M.range(37, (m) => m);
      return {
        results: [{ label: 'LTV : CAC', value: F.num(ratio, 2) + ' : 1', primary: true, tone: ratio >= 3 ? 'good' : ratio >= 1 ? 'warn' : 'bad', note: ratio >= 3 ? 'Healthy (≥ 3:1)' : 'Below the 3:1 benchmark' }, { label: 'Customer lifetime value', value: ltv, fmt: 'money' }, { label: 'Customer acquisition cost', value: cac, fmt: 'money' }, { label: 'CAC payback', value: pb, fmt: 'num:1', note: 'months' }, { label: 'Avg lifetime', value: life, fmt: 'num:1', note: 'months' }],
        charts: [{ type: 'line', title: 'Cumulative gross profit per customer', wide: true, labels: months.map((m) => 'M' + m), series: [{ label: 'Cumulative profit (with churn)', data: months.map((m) => v.arpu * v.gm / 100 * (1 - Math.pow(1 - v.churn / 100, m)) / (v.churn / 100)), fill: true }, { label: 'CAC', data: months.map(() => cac), dashed: true, color: UC.color(3) }], fmt: 'money' }],
        steps: [S.f('LTV = ARPU × gross margin ÷ churn = ' + money(v.arpu) + ' × ' + v.gm + '% ÷ ' + v.churn + '% = ' + money(ltv)), S.f('CAC = spend ÷ new customers = ' + money(cac))]
      };
    }
  });

  UC.add({
    id: 'runway', cat: 'business', name: 'Startup Runway & Burn', glyph: 'RWY', charts: true,
    desc: 'Months of cash left, with revenue growth',
    keywords: 'runway burn rate startup cash months left',
    inputs: [
      { id: 'cash', label: 'Cash in bank', type: 'number', unit: '$', value: 1500000 },
      { id: 'exp', label: 'Monthly expenses', type: 'number', unit: '$', value: 140000, half: true },
      { id: 'expg', label: 'Expense growth', type: 'number', suf: '%/mo', value: 2, half: true },
      { id: 'rev', label: 'Monthly revenue', type: 'number', unit: '$', value: 40000, half: true },
      { id: 'revg', label: 'Revenue growth', type: 'number', suf: '%/mo', value: 8, half: true }
    ],
    compute(v) {
      let c = v.cash, e = v.exp, r = v.rev, m = 0, profitable = null;
      const cash = [c], revs = [r], exps = [e];
      while (c > 0 && m < 120) { c += r - e; m++; if (r >= e && profitable == null) profitable = m; e *= 1 + v.expg / 100; r *= 1 + v.revg / 100; cash.push(Math.max(0, c)); revs.push(r); exps.push(e); if (profitable && m > profitable + 12) break; }
      const net = v.exp - v.rev;
      return {
        results: [{ label: c > 0 ? 'Default alive' : 'Runway', value: c > 0 ? 'Profitable in ' + profitable + ' mo' : F.months(m), primary: true, tone: c > 0 ? 'good' : m < 12 ? 'bad' : 'warn', note: c > 0 ? 'Revenue overtakes costs before cash runs out' : 'Cash out ' + F.date(M.addMonths(M.today(), m), { month: 'long', year: 'numeric' }) }, { label: 'Net burn (now)', value: net, fmt: 'money' }, { label: 'Simple runway', value: net > 0 ? v.cash / net : Infinity, fmt: 'num:1', note: 'months at current burn' }],
        charts: [{ type: 'line', title: 'Cash, revenue & expenses', wide: true, labels: cash.map((_, i) => 'M' + i), series: [{ label: 'Cash', data: cash, fill: true }, { label: 'Revenue', data: revs, color: UC.color(1), axis: 'y2' }, { label: 'Expenses', data: exps, color: UC.color(3), axis: 'y2' }], fmt: 'money', y2Fmt: 'money' }]
      };
    }
  });

  UC.add({
    id: 'eoq', cat: 'business', name: 'Economic Order Quantity', glyph: 'EOQ', charts: true,
    desc: 'Optimal order size, reorder point & inventory costs',
    keywords: 'eoq economic order quantity inventory reorder point holding cost',
    inputs: [
      { id: 'D', label: 'Annual demand (units)', type: 'number', value: 12000 },
      { id: 'S', label: 'Cost per order', type: 'number', unit: '$', value: 75, half: true },
      { id: 'H', label: 'Holding cost / unit / year', type: 'number', unit: '$', value: 2.5, half: true },
      { id: 'lead', label: 'Lead time', type: 'number', suf: 'days', value: 7, half: true },
      { id: 'safety', label: 'Safety stock', type: 'number', value: 150, half: true }
    ],
    compute(v) {
      const q = Math.sqrt(2 * v.D * v.S / v.H), rop = v.D / 365 * v.lead + v.safety;
      const cost = (Q) => v.D / Q * v.S + Q / 2 * v.H;
      const qs = M.range(40, (i) => q * (0.2 + i * 0.07));
      return {
        results: [{ label: 'Optimal order quantity', value: q, fmt: 'num:0', primary: true }, { label: 'Orders per year', value: v.D / q, fmt: 'num:1' }, { label: 'Reorder point', value: rop, fmt: 'num:0', note: 'units on hand' }, { label: 'Annual ordering + holding cost', value: cost(q), fmt: 'money' }, { label: 'Days between orders', value: 365 / (v.D / q), fmt: 'num:1' }],
        charts: [{ type: 'line', title: 'Total inventory cost vs order size', wide: true, xLinear: true, xTitle: 'Order quantity', labels: null, series: [{ label: 'Total', data: qs.map((x) => ({ x, y: cost(x) })) }, { label: 'Ordering', data: qs.map((x) => ({ x, y: v.D / x * v.S })), dashed: true, color: UC.color(2) }, { label: 'Holding', data: qs.map((x) => ({ x, y: x / 2 * v.H })), dashed: true, color: UC.color(1) }], fmt: 'money' }],
        steps: [S.f('EOQ = √(2DS / H) = √(2 × ' + v.D + ' × ' + v.S + ' / ' + v.H + ') = ' + F.num(q, 2))]
      };
    }
  });

  UC.add({
    id: 'freelance-rate', cat: 'business', name: 'Freelance Hourly Rate', glyph: '$/h', charts: true,
    desc: 'What to charge to hit your income goal',
    keywords: 'freelance hourly rate consultant contractor pricing billable',
    inputs: [
      { id: 'goal', label: 'Desired take-home per year', type: 'number', unit: '$', value: 90000 },
      { id: 'exp', label: 'Business expenses per year', type: 'number', unit: '$', value: 12000, half: true },
      { id: 'tax', label: 'Tax rate', type: 'number', suf: '%', value: 28, half: true },
      { id: 'weeks', label: 'Working weeks / year', type: 'number', value: 46, half: true },
      { id: 'hours', label: 'Hours / week', type: 'number', value: 40, half: true },
      { id: 'bill', label: 'Billable share of hours', type: 'number', suf: '%', value: 65 },
      { id: 'profit', label: 'Profit margin buffer', type: 'number', suf: '%', value: 10, optional: true }
    ],
    compute(v) {
      const gross = v.goal / (1 - v.tax / 100) + v.exp;
      const total = gross * (1 + (v.profit || 0) / 100);
      const billable = v.weeks * v.hours * v.bill / 100;
      const rate = total / billable;
      return {
        results: [{ label: 'Minimum hourly rate', value: rate, fmt: 'money', primary: true }, { label: 'Day rate (8h)', value: rate * 8, fmt: 'money' }, { label: 'Billable hours / year', value: billable, fmt: 'int' }, { label: 'Revenue needed', value: total, fmt: 'money' }],
        charts: [{ type: 'doughnut', title: 'Where revenue goes', labels: ['Take-home', 'Taxes', 'Expenses', 'Profit buffer'], series: [{ data: [v.goal, gross - v.exp - v.goal, v.exp, total - gross] }], fmt: 'money' }]
      };
    }
  });

  UC.add({
    id: 'depreciation', cat: 'business', name: 'Depreciation', glyph: 'DEP', charts: true,
    desc: 'Straight-line, declining balance & sum-of-years schedules',
    keywords: 'depreciation straight line declining balance double ddb sum of years digits syd asset',
    inputs: [
      { id: 'cost', label: 'Asset cost', type: 'number', unit: '$', value: 50000 },
      { id: 'salvage', label: 'Salvage value', type: 'number', unit: '$', value: 5000, half: true },
      { id: 'life', label: 'Useful life', type: 'number', suf: 'yrs', value: 8, half: true },
      { id: 'method', label: 'Show schedule for', type: 'select', options: [['sl', 'Straight-line'], ['ddb', 'Double declining balance'], ['db150', '150% declining balance'], ['syd', 'Sum-of-years digits']], value: 'ddb' }
    ],
    compute(v) {
      const n = Math.round(v.life), base = v.cost - v.salvage;
      const sched = (m) => {
        let bv = v.cost; const out = []; const syd = n * (n + 1) / 2;
        for (let y = 1; y <= n; y++) {
          let d;
          if (m === 'sl') d = base / n;
          else if (m === 'syd') d = base * (n - y + 1) / syd;
          else { const f = m === 'ddb' ? 2 : 1.5; d = bv * f / n; const sl = (bv - v.salvage) / (n - y + 1); if (sl > d) d = sl; }
          d = Math.min(d, bv - v.salvage);
          bv -= d; out.push({ y, d, bv });
        }
        return out;
      };
      const all = { sl: sched('sl'), ddb: sched('ddb'), db150: sched('db150'), syd: sched('syd') };
      const s = all[v.method];
      const names = { sl: 'Straight-line', ddb: 'Double declining', db150: '150% DB', syd: 'Sum-of-years' };
      return {
        results: [{ label: 'Year-1 depreciation', value: s[0].d, fmt: 'money', primary: true, note: names[v.method] }, { label: 'Depreciable base', value: base, fmt: 'money' }, { label: 'Straight-line per year', value: base / n, fmt: 'money' }, { label: 'Book value at end', value: s[n - 1].bv, fmt: 'money' }],
        charts: [{ type: 'line', title: 'Book value by method', wide: true, labels: ['Y0'].concat(s.map((r) => 'Y' + r.y)), series: Object.keys(all).map((k, i) => ({ label: names[k], data: [v.cost].concat(all[k].map((r) => r.bv)), color: UC.color(i) })), fmt: 'money', points: true }],
        tables: [{ title: 'Schedule — ' + names[v.method], cols: ['Year', 'Depreciation', 'Accumulated', 'Book value'], fmts: ['int', 'money', 'money', 'money'], rows: s.map((r) => [r.y, r.d, v.cost - r.bv, r.bv]) }],
        steps: [v.method === 'sl' ? S.f('D = (cost − salvage) / life') : v.method === 'syd' ? S.f('Dᵧ = (cost − salvage) × (n − y + 1) / (n(n+1)/2)') : S.f('Dᵧ = book value × ' + (v.method === 'ddb' ? '2' : '1.5') + ' / n  (switches to straight-line when larger)')]
      };
    }
  });

  UC.add({
    id: 'profit-margin', cat: 'business', name: 'Profit & Loss Margins', glyph: 'P&L', charts: true,
    desc: 'Gross, operating & net margin from an income statement',
    keywords: 'gross operating net profit margin ebit income statement',
    inputs: [
      { id: 'rev', label: 'Revenue', type: 'number', unit: '$', value: 1200000 },
      { id: 'cogs', label: 'Cost of goods sold', type: 'number', unit: '$', value: 520000 },
      { id: 'opex', label: 'Operating expenses', type: 'number', unit: '$', value: 380000 },
      { id: 'int', label: 'Interest', type: 'number', unit: '$', value: 25000, half: true },
      { id: 'tax', label: 'Taxes', type: 'number', unit: '$', value: 60000, half: true }
    ],
    compute(v) {
      const gp = v.rev - v.cogs, op = gp - v.opex, np = op - v.int - v.tax;
      return {
        results: [{ label: 'Net profit margin', value: np / v.rev * 100, fmt: 'pct:2', primary: true, note: 'net profit ' + money(np) }, { label: 'Gross margin', value: gp / v.rev * 100, fmt: 'pct:2' }, { label: 'Operating margin', value: op / v.rev * 100, fmt: 'pct:2' }, { label: 'Gross profit', value: gp, fmt: 'money' }, { label: 'Operating profit (EBIT)', value: op, fmt: 'money' }],
        charts: [{ type: 'bar', title: 'Revenue waterfall', wide: true, labels: ['Revenue', 'COGS', 'Gross profit', 'OpEx', 'EBIT', 'Interest', 'Tax', 'Net profit'], series: [{ label: 'Amount', data: [v.rev, -v.cogs, gp, -v.opex, op, -v.int, -v.tax, np], colors: [UC.color(0), UC.color(3), UC.color(1), UC.color(3), UC.color(1), UC.color(3), UC.color(3), UC.color(2)] }], fmt: 'money', legend: false }]
      };
    }
  });

  UC.add({
    id: 'ad-metrics', cat: 'business', name: 'Marketing Metrics (CPM, CPC, ROAS)', glyph: 'ROAS',
    desc: 'Ad campaign KPIs from spend, impressions & sales',
    keywords: 'cpm cpc ctr roas cpa conversion rate advertising marketing',
    inputs: [
      { id: 'spend', label: 'Ad spend', type: 'number', unit: '$', value: 5000 },
      { id: 'imp', label: 'Impressions', type: 'number', value: 850000, half: true },
      { id: 'clicks', label: 'Clicks', type: 'number', value: 12400, half: true },
      { id: 'conv', label: 'Conversions', type: 'number', value: 310, half: true },
      { id: 'rev', label: 'Revenue', type: 'number', unit: '$', value: 21700, half: true }
    ],
    compute(v) {
      return {
        results: [{ label: 'ROAS', value: v.rev / v.spend, fmt: 'num:2', primary: true, note: '× return on ad spend', tone: v.rev >= v.spend ? 'good' : 'bad' }, { label: 'CPM', value: v.spend / v.imp * 1000, fmt: 'money' }, { label: 'CPC', value: v.spend / v.clicks, fmt: 'money' }, { label: 'CTR', value: v.clicks / v.imp * 100, fmt: 'pct:2' }, { label: 'Conversion rate', value: v.conv / v.clicks * 100, fmt: 'pct:2' }, { label: 'CPA', value: v.spend / v.conv, fmt: 'money' }, { label: 'AOV', value: v.rev / v.conv, fmt: 'money' }, { label: 'Ad ROI', value: (v.rev - v.spend) / v.spend * 100, fmt: 'pct:1' }],
        charts: [{ type: 'bar', title: 'Funnel', horizontal: true, labels: ['Impressions', 'Clicks', 'Conversions'], series: [{ label: 'Count', data: [v.imp, v.clicks, v.conv], colors: [UC.color(2), UC.color(0), UC.color(1)] }], legend: false, options: { scales: { x: { type: 'logarithmic' } } } }]
      };
    }
  });

  UC.add({
    id: 'growth-projection', cat: 'business', name: 'Revenue Growth Projection', glyph: 'GRW', charts: true,
    desc: 'Project revenue with monthly or yearly growth',
    keywords: 'revenue growth projection forecast mrr arr',
    inputs: [
      { id: 'start', label: 'Current revenue (per month)', type: 'number', unit: '$', value: 50000 },
      { id: 'g', label: 'Growth rate', type: 'number', suf: '%', value: 6, half: true },
      { id: 'per', label: 'per', type: 'select', options: [['m', 'Month'], ['y', 'Year']], value: 'm', half: true },
      { id: 'months', label: 'Projection horizon', type: 'number', suf: 'months', value: 36 }
    ],
    compute(v) {
      const gm = v.per === 'm' ? v.g / 100 : Math.pow(1 + v.g / 100, 1 / 12) - 1;
      const pts = M.range(v.months + 1, (m) => v.start * Math.pow(1 + gm, m));
      return {
        results: [{ label: 'Monthly revenue at end', value: pts[v.months], fmt: 'money', primary: true }, { label: 'Run-rate (ARR)', value: pts[v.months] * 12, fmt: 'money' }, { label: 'Total over period', value: M.sum(pts.slice(1)), fmt: 'money' }, { label: 'Annualized growth', value: (Math.pow(1 + gm, 12) - 1) * 100, fmt: 'pct:1' }, { label: 'Doubling time', value: Math.log(2) / Math.log(1 + gm), fmt: 'num:1', note: 'months' }],
        charts: [{ type: 'area', title: 'Monthly revenue', wide: true, labels: pts.map((_, i) => 'M' + i), series: [{ label: 'Revenue', data: pts }], fmt: 'money' }]
      };
    }
  });

  UC.add({
    id: 'inventory-turnover', cat: 'business', name: 'Inventory Turnover', glyph: 'ITO',
    desc: 'Turnover ratio and days sales of inventory',
    keywords: 'inventory turnover dsi days sales ratio',
    inputs: [
      { id: 'cogs', label: 'Cost of goods sold (annual)', type: 'number', unit: '$', value: 900000 },
      { id: 'b', label: 'Beginning inventory', type: 'number', unit: '$', value: 140000, half: true },
      { id: 'e', label: 'Ending inventory', type: 'number', unit: '$', value: 160000, half: true }
    ],
    compute(v) {
      const avg = (v.b + v.e) / 2, t = v.cogs / avg;
      return { results: [{ label: 'Inventory turnover', value: t, fmt: 'num:2', primary: true, note: 'times per year' }, { label: 'Days sales of inventory', value: 365 / t, fmt: 'num:1', note: 'days' }, { label: 'Average inventory', value: avg, fmt: 'money' }], steps: [S.f('Turnover = COGS ÷ average inventory = ' + money(v.cogs) + ' ÷ ' + money(avg))] };
    }
  });

  UC.add({
    id: 'pricing-elasticity', cat: 'business', name: 'Price Elasticity of Demand', glyph: 'εd',
    desc: 'Midpoint elasticity and revenue effect of a price change',
    keywords: 'price elasticity demand elastic inelastic midpoint',
    inputs: [
      { id: 'p1', label: 'Old price', type: 'number', unit: '$', value: 20, half: true },
      { id: 'p2', label: 'New price', type: 'number', unit: '$', value: 24, half: true },
      { id: 'q1', label: 'Old quantity', type: 'number', value: 1000, half: true },
      { id: 'q2', label: 'New quantity', type: 'number', value: 850, half: true }
    ],
    compute(v) {
      const e = ((v.q2 - v.q1) / ((v.q1 + v.q2) / 2)) / ((v.p2 - v.p1) / ((v.p1 + v.p2) / 2));
      const kind = Math.abs(e) > 1 ? 'Elastic' : Math.abs(e) < 1 ? 'Inelastic' : 'Unit elastic';
      return { results: [{ label: 'Elasticity', value: e, fmt: 'num:3', primary: true, note: kind + ' demand' }, { label: 'Revenue before', value: v.p1 * v.q1, fmt: 'money' }, { label: 'Revenue after', value: v.p2 * v.q2, fmt: 'money', tone: v.p2 * v.q2 >= v.p1 * v.q1 ? 'good' : 'bad' }], steps: [S.f('E = (ΔQ / avg Q) ÷ (ΔP / avg P)')] };
    }
  });
})(window.UC);
