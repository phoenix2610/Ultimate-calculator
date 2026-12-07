(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const money = (x) => F.money(x);

  UC.add({
    id: 'simple-interest', cat: 'finance', name: 'Simple Interest', glyph: 'SI', charts: true,
    desc: 'Interest on principal only — I = P·r·t',
    keywords: 'simple interest principal rate time',
    inputs: [
      { id: 'P', label: 'Principal', type: 'number', unit: '$', value: 10000 },
      { id: 'r', label: 'Annual rate', type: 'number', suf: '%', value: 6, half: true },
      { id: 't', label: 'Time', type: 'number', value: 5, half: true },
      { id: 'unit', label: 'Time unit', type: 'select', seg: true, options: [['y', 'Years'], ['m', 'Months'], ['d', 'Days']], value: 'y' }
    ],
    compute(v) {
      const t = v.unit === 'y' ? v.t : v.unit === 'm' ? v.t / 12 : v.t / 365;
      const I = v.P * v.r / 100 * t;
      const yrs = Math.max(1, Math.ceil(t));
      return {
        results: [{ label: 'Interest', value: I, fmt: 'money', primary: true }, { label: 'Total amount', value: v.P + I, fmt: 'money' }, { label: 'vs compound (annual)', value: v.P * Math.pow(1 + v.r / 100, t) - v.P - I, fmt: 'money', note: 'extra interest compounding would earn' }],
        charts: [{ type: 'line', title: 'Simple vs compound growth', labels: M.range(yrs + 1, (y) => 'Y' + y), series: [{ label: 'Simple', data: M.range(yrs + 1, (y) => v.P * (1 + v.r / 100 * y)) }, { label: 'Compound', data: M.range(yrs + 1, (y) => v.P * Math.pow(1 + v.r / 100, y)), color: UC.color(1), dashed: true }], fmt: 'money', beginAtZero: false }],
        steps: [S.f('I = P × r × t = ' + money(v.P) + ' × ' + v.r / 100 + ' × ' + F.num(t, 4) + ' = ' + money(I))]
      };
    }
  });

  UC.add({
    id: 'savings-goal', cat: 'finance', name: 'Savings Goal', glyph: 'GOAL', charts: true,
    desc: 'How much to save each month to hit a target',
    keywords: 'savings goal target monthly saving plan',
    inputs: [
      { id: 'goal', label: 'Goal amount', type: 'number', unit: '$', value: 50000 },
      { id: 'have', label: 'Already saved', type: 'number', unit: '$', value: 5000 },
      { id: 'years', label: 'Time to goal', type: 'number', suf: 'yrs', value: 4, half: true },
      { id: 'rate', label: 'Interest / return', type: 'number', suf: '%', value: 4.5, half: true }
    ],
    compute(v) {
      const i = v.rate / 1200, n = Math.round(v.years * 12);
      const need = Math.max(0, -M.pmt(i, n, -v.have, v.goal));
      const pts = []; let b = v.have;
      for (let m = 0; m <= n; m++) { if (m % 3 === 0 || m === n) pts.push([m, b]); b = b * (1 + i) + need; }
      return {
        results: [{ label: 'Save per month', value: need, fmt: 'money', primary: true }, { label: 'Total you deposit', value: need * n, fmt: 'money' }, { label: 'Interest helps with', value: v.goal - v.have - need * n, fmt: 'money', tone: 'good' }, { label: 'Per week', value: need * 12 / 52, fmt: 'money' }],
        charts: [{ type: 'area', title: 'Path to your goal', wide: true, labels: pts.map((p) => 'M' + p[0]), series: [{ label: 'Balance', data: pts.map((p) => p[1]) }, { label: 'Goal', data: pts.map(() => v.goal), dashed: true, color: UC.color(3) }], fmt: 'money' }],
        steps: [S.f('PMT = (FV − PV(1+i)ⁿ) × i / ((1+i)ⁿ − 1)'), 'i = ' + F.num(i * 100, 4) + '%, n = ' + n + ' → <b>' + money(need) + '</b>/month']
      };
    }
  });

  UC.add({
    id: 'inflation', cat: 'finance', name: 'Inflation Calculator', glyph: 'INF', popular: true, charts: true,
    desc: 'Future cost and lost purchasing power',
    keywords: 'inflation purchasing power future cost cpi',
    inputs: [
      { id: 'amt', label: 'Amount today', type: 'number', unit: '$', value: 1000 },
      { id: 'rate', label: 'Inflation rate', type: 'number', suf: '%/yr', value: 3.5, slider: [0, 25, 0.1] },
      { id: 'years', label: 'Years', type: 'number', suf: 'yrs', value: 20, slider: [1, 60, 1] }
    ],
    compute(v) {
      const k = Math.pow(1 + v.rate / 100, v.years);
      const pts = M.range(v.years + 1, (y) => Math.pow(1 + v.rate / 100, y));
      return {
        results: [{ label: 'Future cost', value: v.amt * k, fmt: 'money', primary: true, note: 'what ' + money(v.amt) + ' of goods will cost' }, { label: 'Future purchasing power', value: v.amt / k, fmt: 'money', note: 'what ' + money(v.amt) + ' will buy, in today’s money' }, { label: 'Value lost', value: (1 - 1 / k) * 100, fmt: 'pct:1', tone: 'bad' }, { label: 'Prices double in', value: Math.log(2) / Math.log(1 + v.rate / 100), fmt: 'years:1' }],
        charts: [{ type: 'line', title: 'Cost vs purchasing power', wide: true, labels: pts.map((_, i) => 'Y' + i), series: [{ label: 'Cost of the same basket', data: pts.map((p) => v.amt * p), fill: true, color: UC.color(3) }, { label: 'Purchasing power', data: pts.map((p) => v.amt / p), fill: true, color: UC.color(2) }], fmt: 'money' }],
        steps: [S.f('Future cost = A × (1 + i)ᵗ = ' + money(v.amt) + ' × ' + F.num(k, 6)), S.f('Purchasing power = A ÷ (1 + i)ᵗ')]
      };
    }
  });

  UC.add({
    id: 'budget', cat: 'finance', name: 'Budget Planner (50/30/20)', glyph: '50·30', charts: true,
    desc: 'Split income into needs, wants & savings — compare to actual',
    keywords: 'budget 50 30 20 rule needs wants savings monthly budget planner',
    inputs: [
      { id: 'income', label: 'Monthly take-home income', type: 'number', unit: '$', value: 6000 },
      { id: 'split', label: 'Rule', type: 'select', options: [['50/30/20', '50 / 30 / 20 (classic)'], ['70/20/10', '70 / 20 / 10'], ['60/20/20', '60 / 20 / 20'], ['80/20/0', '80 / 20 (pay yourself first)']], value: '50/30/20' },
      { type: 'section', label: 'Your actual spending (optional)' },
      { id: 'housing', label: 'Housing', type: 'number', unit: '$', value: 1800, half: true, optional: true },
      { id: 'food', label: 'Groceries & food', type: 'number', unit: '$', value: 650, half: true, optional: true },
      { id: 'transport', label: 'Transport', type: 'number', unit: '$', value: 400, half: true, optional: true },
      { id: 'utilities', label: 'Utilities & bills', type: 'number', unit: '$', value: 300, half: true, optional: true },
      { id: 'fun', label: 'Entertainment & dining', type: 'number', unit: '$', value: 500, half: true, optional: true },
      { id: 'shopping', label: 'Shopping & other', type: 'number', unit: '$', value: 400, half: true, optional: true },
      { id: 'saving', label: 'Savings & investing', type: 'number', unit: '$', value: 900, half: true, optional: true },
      { id: 'debt', label: 'Extra debt payments', type: 'number', unit: '$', value: 200, half: true, optional: true }
    ],
    compute(v) {
      const [a, b, c] = v.split.split('/').map(Number);
      const g = (x) => (isNaN(x) ? 0 : x);
      const needs = g(v.housing) + g(v.food) + g(v.transport) + g(v.utilities), wants = g(v.fun) + g(v.shopping), save = g(v.saving) + g(v.debt);
      const left = v.income - needs - wants - save;
      return {
        results: [
          { label: 'Needs (' + a + '%)', value: v.income * a / 100, fmt: 'money', primary: true, note: 'Wants ' + money(v.income * b / 100) + ' · Savings ' + money(v.income * c / 100) },
          { label: 'Actual needs', value: needs, fmt: 'money', tone: needs <= v.income * a / 100 ? 'good' : 'bad', note: F.pct(needs / v.income * 100, 1) + ' of income' },
          { label: 'Actual wants', value: wants, fmt: 'money', tone: wants <= v.income * b / 100 ? 'good' : 'bad', note: F.pct(wants / v.income * 100, 1) },
          { label: 'Actual savings', value: save, fmt: 'money', tone: save >= v.income * c / 100 ? 'good' : 'warn', note: F.pct(save / v.income * 100, 1) },
          { label: left >= 0 ? 'Unallocated' : 'Overspent', value: Math.abs(left), fmt: 'money', tone: left >= 0 ? 'good' : 'bad' }
        ],
        charts: [
          { type: 'doughnut', title: 'Target split', labels: ['Needs', 'Wants', 'Savings'], series: [{ data: [a, b, c].map((p) => v.income * p / 100) }], fmt: 'money' },
          { type: 'bar', title: 'Target vs actual', labels: ['Needs', 'Wants', 'Savings'], series: [{ label: 'Target', data: [a, b, c].map((p) => v.income * p / 100), color: UC.color(7) }, { label: 'Actual', data: [needs, wants, save] }], fmt: 'money' },
          { type: 'polarArea', title: 'Spending categories', labels: ['Housing', 'Food', 'Transport', 'Utilities', 'Fun', 'Shopping', 'Savings', 'Debt'], series: [{ data: [v.housing, v.food, v.transport, v.utilities, v.fun, v.shopping, v.saving, v.debt].map(g) }], fmt: 'money', wide: true }
        ]
      };
    }
  });

  UC.add({
    id: 'net-worth', cat: 'finance', name: 'Net Worth', glyph: 'NW', charts: true,
    desc: 'Assets minus liabilities with breakdown',
    keywords: 'net worth assets liabilities balance sheet wealth',
    inputs: [
      { type: 'section', label: 'Assets' },
      { id: 'cash', label: 'Cash & savings', type: 'number', unit: '$', value: 25000, half: true },
      { id: 'inv', label: 'Investments', type: 'number', unit: '$', value: 140000, half: true },
      { id: 'ret', label: 'Retirement accounts', type: 'number', unit: '$', value: 90000, half: true },
      { id: 'home', label: 'Real estate', type: 'number', unit: '$', value: 420000, half: true },
      { id: 'veh', label: 'Vehicles', type: 'number', unit: '$', value: 22000, half: true },
      { id: 'oth', label: 'Other assets', type: 'number', unit: '$', value: 10000, half: true },
      { type: 'section', label: 'Liabilities' },
      { id: 'mort', label: 'Mortgage', type: 'number', unit: '$', value: 280000, half: true },
      { id: 'auto', label: 'Auto loans', type: 'number', unit: '$', value: 12000, half: true },
      { id: 'stud', label: 'Student loans', type: 'number', unit: '$', value: 18000, half: true },
      { id: 'cc', label: 'Credit cards & other', type: 'number', unit: '$', value: 4000, half: true }
    ],
    compute(v) {
      const A = [['Cash', v.cash], ['Investments', v.inv], ['Retirement', v.ret], ['Real estate', v.home], ['Vehicles', v.veh], ['Other', v.oth]];
      const L = [['Mortgage', v.mort], ['Auto', v.auto], ['Student', v.stud], ['Cards & other', v.cc]];
      const ta = M.sum(A.map((x) => x[1])), tl = M.sum(L.map((x) => x[1]));
      return {
        results: [{ label: 'Net worth', value: ta - tl, fmt: 'money', primary: true, tone: ta >= tl ? 'good' : 'bad' }, { label: 'Total assets', value: ta, fmt: 'money' }, { label: 'Total liabilities', value: tl, fmt: 'money' }, { label: 'Debt-to-asset ratio', value: tl / ta * 100, fmt: 'pct:1' }, { label: 'Liquid net worth', value: v.cash + v.inv - v.cc, fmt: 'money', note: 'cash + investments − card debt' }],
        charts: [
          { type: 'doughnut', title: 'Assets', labels: A.map((x) => x[0]), series: [{ data: A.map((x) => x[1]) }], fmt: 'money' },
          { type: 'doughnut', title: 'Liabilities', labels: L.map((x) => x[0]), series: [{ data: L.map((x) => x[1]), colors: [UC.color(3), UC.color(5), UC.color(4), UC.color(9)] }], fmt: 'money' }
        ]
      };
    }
  });

  UC.add({
    id: 'emergency-fund', cat: 'finance', name: 'Emergency Fund', glyph: 'EF', charts: true,
    desc: 'Target safety net and time to build it',
    keywords: 'emergency fund rainy day savings months expenses',
    inputs: [
      { id: 'exp', label: 'Essential monthly expenses', type: 'number', unit: '$', value: 3500 },
      { id: 'months', label: 'Months of cover', type: 'select', seg: true, options: [[3, '3'], [6, '6'], [9, '9'], [12, '12 mo']], value: 6 },
      { id: 'have', label: 'Currently saved', type: 'number', unit: '$', value: 4000 },
      { id: 'save', label: 'You can save monthly', type: 'number', unit: '$', value: 600 },
      { id: 'rate', label: 'Savings account APY', type: 'number', suf: '%', value: 4, optional: true }
    ],
    compute(v) {
      const target = v.exp * v.months, gap = Math.max(0, target - v.have);
      const i = (v.rate || 0) / 1200;
      const n = gap === 0 ? 0 : i ? Math.ceil(M.nper(i, -v.save, -v.have, target)) : Math.ceil(gap / v.save);
      const pts = []; let b = v.have; for (let m = 0; m <= Math.max(n, 1); m++) { pts.push(Math.min(b, target * 1.05)); b = b * (1 + i) + v.save; }
      return {
        results: [{ label: 'Emergency fund target', value: target, fmt: 'money', primary: true }, { label: 'Still needed', value: gap, fmt: 'money' }, { label: 'Time to fully fund', value: n === 0 ? 'Done ✓' : F.months(n), tone: n === 0 ? 'good' : undefined }, { label: 'Current coverage', value: v.have / v.exp, fmt: 'num:1', note: 'months' }],
        charts: [{ type: 'area', title: 'Building your safety net', wide: true, labels: pts.map((_, i2) => 'M' + i2), series: [{ label: 'Fund', data: pts }, { label: 'Target', data: pts.map(() => target), dashed: true, color: UC.color(1) }], fmt: 'money' }]
      };
    }
  });

  UC.add({
    id: 'apy', cat: 'finance', name: 'APR ↔ APY Converter', glyph: 'APY',
    desc: 'Nominal vs effective annual rates for any compounding',
    keywords: 'apy apr nominal effective annual rate ear conversion compounding',
    inputs: [
      { id: 'dir', label: 'Convert', type: 'select', seg: true, options: [['toApy', 'APR → APY'], ['toApr', 'APY → APR']], value: 'toApy' },
      { id: 'rate', label: 'Rate', type: 'number', suf: '%', value: 12 },
      { id: 'n', label: 'Compounding periods per year', type: 'select', options: [[1, 'Annually (1)'], [2, 'Semi-annually (2)'], [4, 'Quarterly (4)'], [12, 'Monthly (12)'], [52, 'Weekly (52)'], [365, 'Daily (365)'], [0, 'Continuous']], value: 12 }
    ],
    compute(v) {
      const r = v.rate / 100;
      const out = v.dir === 'toApy' ? (v.n === 0 ? Math.exp(r) - 1 : Math.pow(1 + r / v.n, v.n) - 1) : (v.n === 0 ? Math.log(1 + r) : v.n * (Math.pow(1 + r, 1 / v.n) - 1));
      const table = [1, 2, 4, 12, 52, 365, 0].map((n) => [n === 0 ? 'Continuous' : n + '×/yr', v.dir === 'toApy' ? (n === 0 ? Math.exp(r) - 1 : Math.pow(1 + r / n, n) - 1) * 100 : (n === 0 ? Math.log(1 + r) : n * (Math.pow(1 + r, 1 / n) - 1)) * 100]);
      return {
        results: [{ label: v.dir === 'toApy' ? 'APY (effective)' : 'APR (nominal)', value: out * 100, fmt: 'pct:4', primary: true }],
        tables: [{ title: 'By compounding frequency', cols: ['Compounding', v.dir === 'toApy' ? 'APY' : 'APR'], fmts: ['text', 'pct:4'], rows: table }],
        steps: [v.dir === 'toApy' ? S.f('APY = (1 + APR/n)ⁿ − 1') : S.f('APR = n × ((1 + APY)^(1/n) − 1)')]
      };
    }
  });

  UC.add({
    id: 'millionaire', cat: 'finance', name: 'When Will I Be a Millionaire?', glyph: '$1M', charts: true,
    desc: 'Time to reach any wealth target',
    keywords: 'millionaire target wealth goal how long',
    inputs: [
      { id: 'goal', label: 'Target', type: 'number', unit: '$', value: 1000000 },
      { id: 'have', label: 'Current savings', type: 'number', unit: '$', value: 50000 },
      { id: 'add', label: 'Monthly investment', type: 'number', unit: '$', value: 1500, slider: [0, 20000, 50] },
      { id: 'rate', label: 'Annual return', type: 'number', suf: '%', value: 8, slider: [0, 20, 0.1] },
      { id: 'age', label: 'Your age', type: 'number', value: 30, optional: true }
    ],
    compute(v) {
      const i = v.rate / 1200; let b = v.have, m = 0; const pts = [b];
      while (b < v.goal && m < 1200) { b = b * (1 + i) + v.add; m++; if (m % 12 === 0) pts.push(b); }
      if (m >= 1200) UC.fail('At this rate the goal takes over 100 years.');
      pts.push(b);
      return {
        results: [{ label: 'Time to goal', value: F.months(m), primary: true, note: F.date(M.addMonths(M.today(), m), { month: 'long', year: 'numeric' }) + (isNaN(v.age) ? '' : ' · at age ' + Math.floor(v.age + m / 12)) }, { label: 'You contribute', value: v.have + v.add * m, fmt: 'money' }, { label: 'Growth does the rest', value: b - v.have - v.add * m, fmt: 'money', tone: 'good' }],
        charts: [{ type: 'area', title: 'Road to ' + F.moneyShort(v.goal), wide: true, labels: pts.map((_, k) => 'Y' + k), series: [{ label: 'Wealth', data: pts }, { label: 'Target', data: pts.map(() => v.goal), color: UC.color(3), dashed: true }], fmt: 'money' }]
      };
    }
  });

  UC.add({
    id: 'cost-of-delay', cat: 'finance', name: 'Cost of Waiting to Invest', glyph: 'WAIT', charts: true,
    desc: 'How much procrastination really costs',
    keywords: 'cost of delay waiting to invest start early',
    inputs: [
      { id: 'add', label: 'Monthly investment', type: 'number', unit: '$', value: 500 },
      { id: 'rate', label: 'Annual return', type: 'number', suf: '%', value: 8 },
      { id: 'until', label: 'Investing until (years from now)', type: 'number', value: 35 },
      { id: 'delay', label: 'Delay', type: 'number', suf: 'yrs', value: 5, slider: [0, 20, 1] }
    ],
    compute(v) {
      const i = v.rate / 1200;
      const fvOf = (yrs) => (yrs <= 0 ? 0 : -M.fv(i, yrs * 12, v.add, 0));
      const now = fvOf(v.until), later = fvOf(v.until - v.delay);
      const ds = M.range(16, (d) => d);
      return {
        results: [{ label: 'Cost of waiting ' + v.delay + ' yrs', value: now - later, fmt: 'money', primary: true, tone: 'bad' }, { label: 'Start now', value: now, fmt: 'money' }, { label: 'Start later', value: later, fmt: 'money' }, { label: 'Lost per year of delay', value: (now - later) / Math.max(1, v.delay), fmt: 'money' }],
        charts: [{ type: 'bar', title: 'Final wealth by years of delay', wide: true, labels: ds.map((d) => d + 'y'), series: [{ label: 'Wealth', data: ds.map((d) => fvOf(v.until - d)), colors: ds.map((d) => (d === v.delay ? UC.color(3) : UC.color(0))) }], fmt: 'money' }]
      };
    }
  });

  UC.add({
    id: 'subscriptions', cat: 'finance', name: 'Subscription Cost Audit', glyph: 'SUB', charts: true,
    desc: 'True yearly & lifetime cost of your subscriptions',
    keywords: 'subscriptions netflix spotify recurring cost audit',
    inputs: [
      { id: 'list', label: 'One per line: name, monthly cost', type: 'textarea', rows: 7, value: 'Streaming video, 15.49\nMusic, 10.99\nCloud storage, 2.99\nGym, 45\nNews, 12\nSoftware, 20' },
      { id: 'years', label: 'If invested instead for', type: 'number', suf: 'yrs', value: 10, half: true },
      { id: 'rate', label: 'at return', type: 'number', suf: '%', value: 7, half: true }
    ],
    compute(v) {
      const items = v.list.split('\n').map((l) => { const i = l.lastIndexOf(','); return i < 0 ? null : [l.slice(0, i).trim(), parseFloat(l.slice(i + 1))]; }).filter((x) => x && isFinite(x[1]));
      const mo = M.sum(items.map((x) => x[1]));
      const fv = -M.fv(v.rate / 1200, v.years * 12, mo, 0);
      return {
        results: [{ label: 'Per year', value: mo * 12, fmt: 'money', primary: true, note: money(mo) + ' per month' }, { label: 'Over ' + v.years + ' years', value: mo * 12 * v.years, fmt: 'money' }, { label: 'If invested instead', value: fv, fmt: 'money', tone: 'good' }, { label: 'Per day', value: mo * 12 / 365, fmt: 'money' }],
        charts: [{ type: 'bar', title: 'Annual cost by subscription', horizontal: true, labels: items.map((x) => x[0]), series: [{ label: 'Per year', data: items.map((x) => x[1] * 12) }], fmt: 'money', height: Math.max(200, items.length * 36) }]
      };
    }
  });

  UC.add({
    id: 'savings-rate', cat: 'finance', name: 'Savings Rate', glyph: 'SR',
    desc: 'What share of income you keep — and what it means',
    keywords: 'savings rate percentage of income',
    inputs: [
      { id: 'inc', label: 'Monthly take-home income', type: 'number', unit: '$', value: 7000 },
      { id: 'spend', label: 'Monthly spending', type: 'number', unit: '$', value: 4800 }
    ],
    compute(v) {
      const s = (v.inc - v.spend) / v.inc;
      const r = 0.05, target = 25 * v.spend * 12, yearly = (v.inc - v.spend) * 12;
      const yrs = yearly > 0 ? Math.log(target * r / yearly + 1) / Math.log(1 + r) : Infinity;
      return {
        results: [{ label: 'Savings rate', value: s * 100, fmt: 'pct:1', primary: true, tone: s >= 0.2 ? 'good' : s >= 0.1 ? 'warn' : 'bad' }, { label: 'Saved per year', value: yearly, fmt: 'money' }, { label: 'Years to FI from zero', value: isFinite(yrs) ? yrs : NaN, fmt: 'years:1', note: '5% real return, 4% rule' }],
        html: UC.gauge({ value: s * 100, min: 0, max: 80, text: F.pct(s * 100, 0), bands: [{ to: 10, color: '#E5737F', label: '< 10%' }, { to: 20, color: '#E3B25C', label: '10–20%' }, { to: 50, color: '#4FC39A', label: '20–50%' }, { to: 80, color: '#6F9BF2', label: '50%+' }] })
      };
    }
  });

  UC.add({
    id: 'lease-vs-buy', cat: 'finance', name: 'Car Lease vs Buy', glyph: 'LvB', charts: true,
    desc: 'Compare the true cost of leasing and financing',
    keywords: 'car lease vs buy leasing financing comparison residual money factor',
    inputs: [
      { id: 'price', label: 'Car price', type: 'number', unit: '$', value: 42000 },
      { type: 'section', label: 'Lease' },
      { id: 'lpay', label: 'Monthly lease payment', type: 'number', unit: '$', value: 520, half: true },
      { id: 'lterm', label: 'Lease term', type: 'number', suf: 'mo', value: 36, half: true },
      { id: 'ldown', label: 'Due at signing', type: 'number', unit: '$', value: 3000, half: true },
      { id: 'lfees', label: 'Disposition & other fees', type: 'number', unit: '$', value: 500, half: true },
      { type: 'section', label: 'Buy' },
      { id: 'bdown', label: 'Down payment', type: 'number', unit: '$', value: 6000, half: true },
      { id: 'rate', label: 'Loan APR', type: 'number', suf: '%', value: 6.5, half: true },
      { id: 'bterm', label: 'Loan term', type: 'number', suf: 'mo', value: 60, half: true },
      { id: 'resale', label: 'Resale value after lease term', type: 'number', suf: '% of price', value: 58, half: true }
    ],
    compute(v) {
      const leaseCost = v.lpay * v.lterm + v.ldown + v.lfees;
      const P = v.price - v.bdown, pmt = -M.pmt(v.rate / 1200, v.bterm, P);
      const paid = pmt * Math.min(v.lterm, v.bterm) + v.bdown;
      const bal = v.lterm >= v.bterm ? 0 : M.pv(v.rate / 1200, v.bterm - v.lterm, -pmt);
      const equity = v.price * v.resale / 100 - bal;
      const buyCost = paid - equity;
      return {
        results: [{ label: leaseCost < buyCost ? 'Leasing is cheaper by' : 'Buying is cheaper by', value: Math.abs(leaseCost - buyCost), fmt: 'money', primary: true, note: 'over ' + v.lterm + ' months' }, { label: 'Net cost — lease', value: leaseCost, fmt: 'money' }, { label: 'Net cost — buy', value: buyCost, fmt: 'money', note: 'payments − equity in car' }, { label: 'Loan payment', value: pmt, fmt: 'money' }, { label: 'Equity after ' + v.lterm + ' mo', value: equity, fmt: 'money' }],
        charts: [{ type: 'bar', title: 'Cost comparison', labels: ['Lease', 'Buy'], series: [{ label: 'Cash paid', data: [leaseCost, paid] }, { label: 'Net cost', data: [leaseCost, buyCost], color: UC.color(2) }], fmt: 'money' }]
      };
    }
  });

  UC.add({
    id: 'credit-utilization', cat: 'finance', name: 'Credit Utilization', glyph: 'UTL',
    desc: 'Utilization ratio and how it affects your score',
    keywords: 'credit utilization ratio credit score',
    inputs: [
      { id: 'bal', label: 'Total card balances', type: 'number', unit: '$', value: 2400 },
      { id: 'lim', label: 'Total credit limits', type: 'number', unit: '$', value: 15000 }
    ],
    compute(v) {
      const u = v.bal / v.lim * 100;
      return {
        results: [{ label: 'Utilization', value: u, fmt: 'pct:1', primary: true, tone: u < 10 ? 'good' : u < 30 ? 'warn' : 'bad' }, { label: 'Pay down to reach 30%', value: Math.max(0, v.bal - 0.3 * v.lim), fmt: 'money' }, { label: 'Pay down to reach 10%', value: Math.max(0, v.bal - 0.1 * v.lim), fmt: 'money' }],
        html: UC.gauge({ value: u, min: 0, max: 100, text: F.pct(u, 0), bands: [{ to: 10, color: '#4FC39A', label: 'Excellent' }, { to: 30, color: '#D9B26A', label: 'Good' }, { to: 50, color: '#E3B25C', label: 'Fair' }, { to: 100, color: '#E5737F', label: 'High' }] })
      };
    }
  });
})(window.UC);
