(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const money = (x) => F.money(x);
  const COMP = [[1, 'Annually'], [2, 'Semi-annually'], [4, 'Quarterly'], [12, 'Monthly'], [365, 'Daily'], [0, 'Continuously']];
  const monthlyRate = (annual, n) => (n === 0 ? Math.exp(annual / 100 / 12) - 1 : Math.pow(1 + annual / 100 / n, n / 12) - 1);

  UC.add({
    id: 'compound-interest', cat: 'investing', name: 'Compound Interest', glyph: 'Cⁿ', popular: true, charts: true,
    desc: 'Growth with contributions, any compounding & inflation',
    keywords: 'compound interest growth savings future value contributions',
    related: ['sip', 'retirement', 'rule-of-72', 'inflation'],
    inputs: [
      { id: 'P', label: 'Initial deposit', type: 'number', unit: '$', value: 10000, slider: [0, 1000000, 500] },
      { id: 'rate', label: 'Annual interest rate', type: 'number', suf: '%', value: 8, slider: [0, 30, 0.1] },
      { id: 'years', label: 'Years', type: 'number', suf: 'yrs', value: 20, slider: [1, 60, 1] },
      { id: 'n', label: 'Compounding', type: 'select', options: COMP, value: 12 },
      { type: 'section', label: 'Regular contributions' },
      { id: 'C', label: 'Contribution', type: 'number', unit: '$', value: 500, half: true },
      { id: 'cf', label: 'Every', type: 'select', options: [[12, 'Month'], [1, 'Year']], value: 12, half: true },
      { id: 'inc', label: 'Increase contributions yearly by', type: 'number', suf: '%', value: 0, half: true, optional: true },
      { id: 'timing', label: 'Deposit at', type: 'select', options: [['end', 'End of period'], ['begin', 'Start of period']], value: 'end', half: true },
      { type: 'section', label: 'Purchasing power' },
      { id: 'infl', label: 'Inflation rate', type: 'number', suf: '%', value: 3, optional: true }
    ],
    compute(v) {
      const rm = monthlyRate(v.rate, v.n);
      let bal = v.P, contrib = v.P, C = v.C;
      const rows = [], months = Math.round(v.years * 12);
      let yInt = 0, yC = 0;
      for (let m = 1; m <= months; m++) {
        const dep = v.cf === 12 ? C : (((m - 1) % 12 === 0 && v.timing === 'begin') || (m % 12 === 0 && v.timing === 'end') ? C : 0);
        if (v.timing === 'begin') { bal += dep; contrib += dep; yC += dep; }
        const it = bal * rm; bal += it; yInt += it;
        if (v.timing === 'end') { bal += dep; contrib += dep; yC += dep; }
        if (m % 12 === 0 || m === months) {
          const y = Math.ceil(m / 12);
          rows.push({ y, bal, contrib, interest: bal - contrib, yInt, yC, real: bal / Math.pow(1 + (v.infl || 0) / 100, m / 12) });
          yInt = 0; yC = 0;
          C *= 1 + (v.inc || 0) / 100;
        }
      }
      const fv = bal, interest = fv - contrib;
      const ear = v.n === 0 ? (Math.exp(v.rate / 100) - 1) * 100 : (Math.pow(1 + v.rate / 100 / v.n, v.n) - 1) * 100;
      const real = fv / Math.pow(1 + (v.infl || 0) / 100, v.years);
      const fvP = v.n === 0 ? v.P * Math.exp(v.rate / 100 * v.years) : v.P * Math.pow(1 + v.rate / 100 / v.n, v.n * v.years);
      const comp = v.n === 0 ? 'e^(rt)' : '(1 + r/n)^(n·t)';
      return {
        results: [
          { label: 'Future value', value: fv, fmt: 'money', primary: true, note: 'after ' + v.years + ' years' },
          { label: 'Total contributions', value: contrib, fmt: 'money' },
          { label: 'Interest earned', value: interest, fmt: 'money', tone: 'good' },
          { label: 'Effective annual rate', value: ear, fmt: 'pct:3' },
          { label: 'Growth multiple', value: fv / Math.max(contrib, 1e-9), fmt: 'num:2', note: '× your money' },
          v.infl ? { label: 'In today’s money', value: real, fmt: 'money', note: 'at ' + v.infl + '% inflation' } : null
        ].filter(Boolean),
        charts: [
          { type: 'bar', title: 'Growth year by year', wide: true, stacked: true, labels: rows.map((r) => 'Y' + r.y),
            series: [{ label: 'Contributions', data: rows.map((r) => r.contrib), color: UC.color(7) }, { label: 'Interest', data: rows.map((r) => r.interest) },
              v.infl ? { label: 'Real value (inflation-adjusted)', data: rows.map((r) => r.real), type: 'line', color: UC.color(2), stack: 'r' } : null].filter(Boolean), fmt: 'money' },
          { type: 'doughnut', title: 'Final balance composition', labels: ['Initial deposit', 'Added contributions', 'Interest'], series: [{ data: [v.P, contrib - v.P, interest], colors: [UC.color(8), UC.color(7), UC.color(0)] }], fmt: 'money' },
          { type: 'bar', title: 'Interest earned each year', labels: rows.map((r) => 'Y' + r.y), series: [{ label: 'Interest', data: rows.map((r) => r.yInt), color: UC.color(1) }], fmt: 'money' }
        ],
        tables: [{ title: 'Yearly breakdown', cols: ['Year', 'Deposits', 'Interest', 'Total deposits', 'Total interest', 'Balance'].concat(v.infl ? ['Real value'] : []), fmts: ['int', 'money', 'money', 'money', 'money', 'money', 'money'],
          rows: rows.map((r) => [r.y, r.yC, r.yInt, r.contrib, r.interest, r.bal].concat(v.infl ? [r.real] : [])) }],
        steps: [
          S.h('Initial deposit'),
          S.f('A = P × ' + comp),
          'A = ' + money(v.P) + (v.n === 0 ? ' × e^(' + v.rate / 100 + ' × ' + v.years + ')' : ' × (1 + ' + v.rate / 100 + '/' + v.n + ')^(' + v.n + ' × ' + v.years + ')') + ' = <b>' + money(fvP) + '</b>',
          S.h('Contributions'),
          'Equivalent monthly rate = ' + (v.n === 0 ? 'e^(r/12) − 1' : '(1 + r/n)^(n/12) − 1') + ' = <b>' + F.num(rm * 100, 6) + '%</b>',
          'Each ' + (v.cf === 12 ? 'monthly' : 'yearly') + ' deposit of ' + money(v.C) + (v.inc ? ' (rising ' + v.inc + '%/yr)' : '') + ' compounds from the date it is made, giving <b>' + money(fv - fvP) + '</b>.',
          'Total = ' + money(fvP) + ' + ' + money(fv - fvP) + ' = <b>' + money(fv) + '</b>',
          v.infl ? 'Real value = ' + money(fv) + ' ÷ (1 + ' + v.infl + '%)^' + v.years + ' = <b>' + money(real) + '</b>' : null
        ]
      };
    },
    about: '<p>Compound interest earns interest on previously earned interest. The more frequently it compounds, the higher the <b>effective annual rate</b> — continuous compounding is the mathematical limit, <code>e<sup>rt</sup></code>.</p><p>Contributions are simulated month by month using the equivalent monthly rate, so any mix of compounding and deposit frequency is exact.</p>'
  });

  UC.add({
    id: 'sip', cat: 'investing', name: 'SIP Calculator', glyph: 'SIP', popular: true, charts: true,
    desc: 'Systematic investment plan returns, with optional step-up',
    keywords: 'sip mutual fund systematic investment plan step up india',
    related: ['lumpsum', 'swp', 'compound-interest'],
    inputs: [
      { id: 'P', label: 'Monthly investment', type: 'number', unit: '$', value: 10000, slider: [500, 500000, 500] },
      { id: 'rate', label: 'Expected return (p.a.)', type: 'number', suf: '%', value: 12, slider: [1, 30, 0.1] },
      { id: 'years', label: 'Time period', type: 'number', suf: 'yrs', value: 15, slider: [1, 50, 1] },
      { id: 'step', label: 'Annual step-up', type: 'number', suf: '%', value: 0, slider: [0, 50, 1], optional: true },
      { id: 'infl', label: 'Inflation (for real value)', type: 'number', suf: '%', value: 6, optional: true }
    ],
    compute(v) {
      const i = v.rate / 1200;
      let bal = 0, inv = 0, P = v.P;
      const rows = [];
      for (let m = 1; m <= v.years * 12; m++) {
        bal = (bal + P) * (1 + i); inv += P;
        if (m % 12 === 0) { rows.push({ y: m / 12, bal, inv }); P *= 1 + (v.step || 0) / 100; }
      }
      const n = v.years * 12;
      const flat = v.P * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
      const xirr = v.rate;
      return {
        results: [
          { label: 'Maturity value', value: bal, fmt: 'money', primary: true, note: 'invested ' + money(inv) },
          { label: 'Total invested', value: inv, fmt: 'money' },
          { label: 'Estimated returns', value: bal - inv, fmt: 'money', tone: 'good' },
          { label: 'Wealth gain', value: (bal / inv - 1) * 100, fmt: 'pct:1' },
          v.step ? { label: 'Extra vs flat SIP', value: bal - flat, fmt: 'money', tone: 'good' } : null,
          v.infl ? { label: 'Real value today', value: bal / Math.pow(1 + v.infl / 100, v.years), fmt: 'money' } : null
        ].filter(Boolean),
        charts: [
          { type: 'area', title: 'Investment growth', labels: rows.map((r) => 'Y' + r.y), series: [{ label: 'Value', data: rows.map((r) => r.bal) }, { label: 'Invested', data: rows.map((r) => r.inv), color: UC.color(7) }], fmt: 'money' },
          { type: 'doughnut', title: 'Invested vs returns', labels: ['Invested', 'Returns'], series: [{ data: [inv, bal - inv], colors: [UC.color(7), UC.color(1)] }], fmt: 'money' }
        ],
        tables: [{ title: 'Year-wise growth', cols: ['Year', 'Invested', 'Returns', 'Value'], fmts: ['int', 'money', 'money', 'money'], rows: rows.map((r) => [r.y, r.inv, r.bal - r.inv, r.bal]) }],
        steps: [
          S.f('FV = P × [((1 + i)ⁿ − 1) / i] × (1 + i)'),
          'i = ' + v.rate + '% ÷ 12 = ' + F.num(i, 6) + ', n = ' + n + ' months',
          'Flat SIP: ' + money(v.P) + ' × [(' + F.num(Math.pow(1 + i, n), 6) + ' − 1) / ' + F.num(i, 6) + '] × ' + F.num(1 + i, 6) + ' = <b>' + money(flat) + '</b>',
          v.step ? 'With a ' + v.step + '% annual step-up the instalment grows each year, giving <b>' + money(bal) + '</b>.' : null,
          S.note('Assumes contributions at the start of each month (standard SIP convention); XIRR ≈ ' + xirr + '%.')
        ]
      };
    }
  });

  UC.add({
    id: 'lumpsum', cat: 'investing', name: 'Lump Sum Investment', glyph: 'LS', charts: true,
    desc: 'One-time investment growth with CAGR',
    keywords: 'lumpsum one time investment mutual fund',
    inputs: [
      { id: 'P', label: 'Investment', type: 'number', unit: '$', value: 100000, slider: [1000, 10000000, 1000] },
      { id: 'rate', label: 'Expected return (p.a.)', type: 'number', suf: '%', value: 12, slider: [1, 30, 0.1] },
      { id: 'years', label: 'Years', type: 'number', suf: 'yrs', value: 10, slider: [1, 50, 1] }
    ],
    compute(v) {
      const fv = v.P * Math.pow(1 + v.rate / 100, v.years);
      const pts = M.range(v.years + 1, (y) => v.P * Math.pow(1 + v.rate / 100, y));
      return {
        results: [{ label: 'Future value', value: fv, fmt: 'money', primary: true }, { label: 'Gains', value: fv - v.P, fmt: 'money', tone: 'good' }, { label: 'Multiple', value: fv / v.P, fmt: 'num:2' }, { label: 'Doubling time', value: Math.log(2) / Math.log(1 + v.rate / 100), fmt: 'years' }],
        charts: [{ type: 'area', title: 'Value over time', wide: true, labels: pts.map((_, i) => 'Y' + i), series: [{ label: 'Value', data: pts }], fmt: 'money' }],
        steps: [S.f('FV = P × (1 + r)ᵗ = ' + money(v.P) + ' × ' + F.num(1 + v.rate / 100, 4) + '^' + v.years + ' = ' + money(fv))]
      };
    }
  });

  UC.add({
    id: 'swp', cat: 'investing', name: 'SWP (Withdrawal Plan)', glyph: 'SWP', charts: true,
    desc: 'How long a corpus lasts with regular withdrawals',
    keywords: 'swp systematic withdrawal plan corpus last drawdown',
    inputs: [
      { id: 'corpus', label: 'Starting corpus', type: 'number', unit: '$', value: 1000000 },
      { id: 'w', label: 'Monthly withdrawal', type: 'number', unit: '$', value: 8000 },
      { id: 'rate', label: 'Expected return', type: 'number', suf: '%', value: 8, half: true },
      { id: 'inc', label: 'Withdrawal increase', type: 'number', suf: '%/yr', value: 0, half: true },
      { id: 'years', label: 'Plan horizon', type: 'number', suf: 'yrs', value: 30 }
    ],
    compute(v) {
      const i = v.rate / 1200; let b = v.corpus, w = v.w, tw = 0, m = 0; const bal = [b];
      while (m < v.years * 12) { m++; b = b * (1 + i) - w; tw += w; if (m % 12 === 0) { bal.push(Math.max(0, b)); w *= 1 + v.inc / 100; } if (b <= 0) break; }
      const lasted = b <= 0 ? m : null;
      const sustainable = v.corpus * i;
      return {
        results: [
          { label: lasted ? 'Corpus runs out after' : 'Balance after ' + v.years + ' yrs', value: lasted ? F.months(lasted) : Math.max(0, b), fmt: lasted ? 'text' : 'money', primary: true, tone: lasted ? 'warn' : 'good' },
          { label: 'Total withdrawn', value: tw + (b < 0 ? b : 0), fmt: 'money' },
          { label: 'Perpetual withdrawal', value: sustainable, fmt: 'money', note: 'returns only, corpus untouched' }
        ],
        charts: [{ type: 'area', title: 'Corpus over time', wide: true, labels: bal.map((_, y) => 'Y' + y), series: [{ label: 'Balance', data: bal }], fmt: 'money' }],
        steps: ['Each month: balance × (1 + ' + F.num(i * 100, 4) + '%) − withdrawal.', 'Withdrawing only ' + money(sustainable) + '/month keeps the corpus intact forever.']
      };
    }
  });

  UC.add({
    id: 'retirement', cat: 'investing', name: 'Retirement Planner', glyph: 'RET', popular: true, charts: true,
    desc: 'Corpus needed, projected savings & shortfall',
    keywords: 'retirement planning pension corpus nest egg 401k',
    related: ['fire', 'swp', 'compound-interest'],
    inputs: [
      { id: 'age', label: 'Current age', type: 'number', value: 32, third: true },
      { id: 'ret', label: 'Retire at', type: 'number', value: 60, third: true },
      { id: 'life', label: 'Plan until', type: 'number', value: 90, third: true },
      { id: 'saved', label: 'Current savings', type: 'number', unit: '$', value: 60000 },
      { id: 'monthly', label: 'Monthly contribution', type: 'number', unit: '$', value: 1200, slider: [0, 20000, 50] },
      { id: 'inc', label: 'Contribution growth', type: 'number', suf: '%/yr', value: 3, half: true },
      { id: 'pre', label: 'Return before retiring', type: 'number', suf: '%', value: 8, half: true },
      { id: 'post', label: 'Return in retirement', type: 'number', suf: '%', value: 5, half: true },
      { id: 'infl', label: 'Inflation', type: 'number', suf: '%', value: 3, half: true },
      { id: 'need', label: 'Monthly income needed (today’s money)', type: 'number', unit: '$', value: 5000 },
      { id: 'other', label: 'Pension / social security (today’s money)', type: 'number', unit: '$', value: 1500, optional: true }
    ],
    compute(v) {
      if (v.ret <= v.age || v.life <= v.ret) UC.fail('Ages must satisfy: current < retirement < plan-until.');
      const yrsToRet = v.ret - v.age, yrsRet = v.life - v.ret;
      let bal = v.saved, c = v.monthly;
      const ages = [], bals = [], need = [];
      const ip = v.pre / 1200;
      for (let y = 0; y < yrsToRet; y++) {
        ages.push(v.age + y); bals.push(bal);
        for (let m = 0; m < 12; m++) bal = bal * (1 + ip) + c;
        c *= 1 + v.inc / 100;
      }
      const corpus = bal;
      const gap0 = Math.max(0, v.need - (v.other || 0)) * Math.pow(1 + v.infl / 100, yrsToRet);
      const realR = (1 + v.post / 100) / (1 + v.infl / 100) - 1;
      const realM = Math.pow(1 + realR, 1 / 12) - 1;
      const required = realM === 0 ? gap0 * yrsRet * 12 : gap0 * (1 - Math.pow(1 + realM, -yrsRet * 12)) / realM * (1 + realM);
      let b = corpus, w = gap0, runOut = null;
      const ipost = v.post / 1200;
      for (let y = 0; y < yrsRet; y++) {
        ages.push(v.ret + y); bals.push(Math.max(0, b));
        for (let m = 0; m < 12; m++) { b = b * (1 + ipost) - w; }
        if (b <= 0 && runOut == null) runOut = v.ret + y + 1;
        w *= 1 + v.infl / 100;
      }
      ages.push(v.life); bals.push(Math.max(0, b));
      const short = required - corpus;
      const n = yrsToRet * 12;
      const extraNeeded = short > 0 ? short * ip / (Math.pow(1 + ip, n) - 1) : 0;
      return {
        results: [
          { label: short > 0 ? 'Projected shortfall' : 'On track — surplus', value: Math.abs(short), fmt: 'money0', primary: true, tone: short > 0 ? 'bad' : 'good', note: short > 0 ? 'Save ≈ ' + money(extraNeeded) + ' more per month to close the gap' : 'Your plan covers retirement to age ' + v.life },
          { label: 'Projected corpus at ' + v.ret, value: corpus, fmt: 'money0' },
          { label: 'Corpus required', value: required, fmt: 'money0' },
          { label: 'Monthly need at retirement', value: gap0, fmt: 'money', note: 'inflated to ' + (new Date().getFullYear() + yrsToRet) },
          { label: 'Money lasts until', value: runOut ? 'Age ' + runOut : 'Beyond ' + v.life, tone: runOut ? 'bad' : 'good' },
          { label: 'Real return in retirement', value: realR * 100, fmt: 'pct:2' }
        ],
        charts: [{ type: 'area', title: 'Lifetime wealth projection', sub: 'accumulation then drawdown', wide: true, labels: ages.map((a) => a),
          series: [{ label: 'Portfolio', data: bals }, { label: 'Required at retirement', data: ages.map((a) => (a === v.ret ? required : null)), type: 'scatter', color: UC.color(3), radius: 6 }], fmt: 'money', xTitle: 'Age' }],
        steps: [
          'Years to retirement: ' + yrsToRet + '; retirement length: ' + yrsRet + ' years.',
          'Income gap today = ' + money(v.need) + ' − ' + money(v.other || 0) + ' = ' + money(v.need - (v.other || 0)) + '/mo; inflated ' + yrsToRet + ' yrs at ' + v.infl + '% → <b>' + money(gap0) + '</b>/mo',
          'Real return = (1 + ' + v.post + '%) ÷ (1 + ' + v.infl + '%) − 1 = ' + F.pct(realR * 100, 3),
          S.f('Required = W × [1 − (1 + r)^−n] / r × (1 + r)  (inflation-growing annuity, paid monthly in advance)'),
          'Required corpus = <b>' + money(required) + '</b>; projected = <b>' + money(corpus) + '</b>'
        ]
      };
    }
  });

  UC.add({
    id: 'fire', cat: 'investing', name: 'FIRE Calculator', glyph: 'FI', charts: true,
    desc: 'Financial independence number & years to retire early',
    keywords: 'fire financial independence retire early 4% rule safe withdrawal',
    inputs: [
      { id: 'exp', label: 'Annual expenses', type: 'number', unit: '$', value: 48000 },
      { id: 'nw', label: 'Current invested assets', type: 'number', unit: '$', value: 120000 },
      { id: 'save', label: 'Annual savings', type: 'number', unit: '$', value: 36000 },
      { id: 'ret', label: 'Real return (after inflation)', type: 'number', suf: '%', value: 5, half: true },
      { id: 'swr', label: 'Safe withdrawal rate', type: 'number', suf: '%', value: 4, half: true }
    ],
    compute(v) {
      const target = v.exp / (v.swr / 100);
      let b = v.nw, y = 0; const pts = [b];
      while (b < target && y < 100) { b = b * (1 + v.ret / 100) + v.save; y++; pts.push(b); }
      const lean = 0.7 * target, fat = 1.5 * target;
      return {
        results: [
          { label: 'Years to FI', value: y >= 100 ? '100+' : y, fmt: 'int', primary: true, note: 'FI in ' + (new Date().getFullYear() + y) },
          { label: 'FIRE number', value: target, fmt: 'money0' },
          { label: 'Lean FIRE (70%)', value: lean, fmt: 'money0' },
          { label: 'Fat FIRE (150%)', value: fat, fmt: 'money0' },
          { label: 'Savings rate', value: v.save / (v.save + v.exp) * 100, fmt: 'pct:1', note: 'of income (savings + spending)' },
          { label: 'Progress', value: v.nw / target * 100, fmt: 'pct:1' }
        ],
        charts: [{ type: 'line', title: 'Path to financial independence', wide: true, labels: pts.map((_, i) => 'Y' + i), series: [{ label: 'Net worth', data: pts, fill: true }, { label: 'FIRE number', data: pts.map(() => target), color: UC.color(3), dashed: true }], fmt: 'money' }],
        steps: [S.f('FIRE number = annual expenses ÷ SWR = ' + money(v.exp) + ' ÷ ' + v.swr + '% = ' + money(target)), 'Each year: assets × (1 + ' + v.ret + '%) + ' + money(v.save) + ' until the target is reached.']
      };
    }
  });

  UC.add({
    id: 'cagr', cat: 'investing', name: 'CAGR Calculator', glyph: 'CAGR', charts: true,
    desc: 'Compound annual growth rate between two values',
    keywords: 'cagr compound annual growth rate return',
    inputs: [
      { id: 'a', label: 'Beginning value', type: 'number', unit: '$', value: 10000 },
      { id: 'b', label: 'Ending value', type: 'number', unit: '$', value: 25000 },
      { id: 'years', label: 'Number of years', type: 'number', suf: 'yrs', value: 6 }
    ],
    compute(v) {
      if (v.a <= 0 || v.years <= 0) UC.fail('Beginning value and years must be positive.');
      const c = (Math.pow(v.b / v.a, 1 / v.years) - 1) * 100;
      const pts = M.range(Math.ceil(v.years) + 1, (y) => v.a * Math.pow(1 + c / 100, Math.min(y, v.years)));
      return {
        results: [{ label: 'CAGR', value: c, fmt: 'pct:2', primary: true }, { label: 'Absolute return', value: (v.b / v.a - 1) * 100, fmt: 'pct:2' }, { label: 'Multiple', value: v.b / v.a, fmt: 'num:3' }],
        charts: [{ type: 'line', title: 'Smoothed growth path', labels: pts.map((_, i) => 'Y' + i), series: [{ label: 'Value', data: pts, fill: true, points: true }], fmt: 'money' }],
        steps: [S.f('CAGR = (End ÷ Start)^(1/years) − 1'), '= (' + money(v.b) + ' ÷ ' + money(v.a) + ')^(1/' + v.years + ') − 1 = ' + F.num(v.b / v.a, 6) + '^' + F.num(1 / v.years, 6) + ' − 1 = <b>' + F.pct(c, 4) + '</b>']
      };
    }
  });

  UC.add({
    id: 'roi', cat: 'investing', name: 'ROI Calculator', glyph: 'ROI',
    desc: 'Return on investment, total and annualized',
    keywords: 'roi return on investment gain annualized',
    inputs: [
      { id: 'cost', label: 'Amount invested', type: 'number', unit: '$', value: 5000 },
      { id: 'ret', label: 'Amount returned', type: 'number', unit: '$', value: 7200 },
      { id: 'useDates', label: 'Use dates for annualized ROI', type: 'toggle', value: true },
      { id: 'd1', label: 'Invested on', type: 'date', value: '2022-01-15', half: true, show: (v) => v.useDates },
      { id: 'd2', label: 'Returned on', type: 'date', half: true, show: (v) => v.useDates },
      { id: 'yrs', label: 'Holding period', type: 'number', suf: 'yrs', value: 3, show: (v) => !v.useDates }
    ],
    compute(v) {
      const gain = v.ret - v.cost, roi = gain / v.cost * 100;
      const yrs = v.useDates ? (M.parseDate(v.d2) - M.parseDate(v.d1)) / (365.25 * 864e5) : v.yrs;
      const ann = yrs > 0 ? (Math.pow(v.ret / v.cost, 1 / yrs) - 1) * 100 : NaN;
      return {
        results: [{ label: 'ROI', value: roi, fmt: 'pct:2', primary: true, tone: roi >= 0 ? 'good' : 'bad' }, { label: 'Gain / loss', value: gain, fmt: 'money' }, { label: 'Annualized ROI', value: ann, fmt: 'pct:2' }, { label: 'Holding period', value: yrs, fmt: 'years:2' }],
        steps: ['ROI = (returned − invested) ÷ invested = ' + money(gain) + ' ÷ ' + money(v.cost) + ' = <b>' + F.pct(roi) + '</b>', 'Annualized = (returned ÷ invested)^(1/' + F.num(yrs, 3) + ') − 1 = <b>' + F.pct(ann) + '</b>']
      };
    }
  });

  UC.add({
    id: 'fd', cat: 'investing', name: 'Fixed Deposit (FD)', glyph: 'FD', charts: true,
    desc: 'Maturity amount for term deposits / CDs',
    keywords: 'fd fixed deposit cd certificate of deposit term deposit maturity',
    inputs: [
      { id: 'P', label: 'Deposit amount', type: 'number', unit: '$', value: 100000, slider: [1000, 10000000, 1000] },
      { id: 'rate', label: 'Interest rate', type: 'number', suf: '%', value: 7, slider: [0, 15, 0.05] },
      { id: 'years', label: 'Tenure (years)', type: 'number', value: 5, half: true },
      { id: 'months', label: '+ months', type: 'number', value: 0, half: true, optional: true },
      { id: 'n', label: 'Compounding', type: 'select', options: [[4, 'Quarterly'], [12, 'Monthly'], [2, 'Half-yearly'], [1, 'Yearly'], [-1, 'Simple (payout)']], value: 4 },
      { id: 'tds', label: 'Tax on interest', type: 'number', suf: '%', value: 0, optional: true }
    ],
    compute(v) {
      const t = v.years + (v.months || 0) / 12;
      const amt = v.n === -1 ? v.P * (1 + v.rate / 100 * t) : v.P * Math.pow(1 + v.rate / 100 / v.n, v.n * t);
      const int = amt - v.P, tax = int * (v.tds || 0) / 100;
      const pts = M.range(Math.ceil(t) + 1, (y) => (v.n === -1 ? v.P * (1 + v.rate / 100 * Math.min(y, t)) : v.P * Math.pow(1 + v.rate / 100 / v.n, v.n * Math.min(y, t))));
      return {
        results: [
          { label: 'Maturity amount', value: amt - tax, fmt: 'money', primary: true },
          { label: 'Interest earned', value: int, fmt: 'money', tone: 'good' },
          v.tds ? { label: 'Tax deducted', value: tax, fmt: 'money' } : null,
          { label: 'Effective annual yield', value: v.n === -1 ? v.rate : (Math.pow(1 + v.rate / 100 / v.n, v.n) - 1) * 100, fmt: 'pct:3' }
        ].filter(Boolean),
        charts: [{ type: 'bar', title: 'Value by year', labels: pts.map((_, i) => 'Y' + i), series: [{ label: 'Value', data: pts }], fmt: 'money' }],
        steps: [v.n === -1 ? S.f('A = P(1 + rt)') : S.f('A = P(1 + r/n)^(n·t) = ' + money(v.P) + ' × (1 + ' + v.rate / 100 + '/' + v.n + ')^(' + v.n + ' × ' + F.num(t, 3) + ') = ' + money(amt))]
      };
    }
  });

  UC.add({
    id: 'rd', cat: 'investing', name: 'Recurring Deposit (RD)', glyph: 'RD', charts: true,
    desc: 'Monthly deposits with quarterly compounding',
    keywords: 'rd recurring deposit monthly savings bank',
    inputs: [
      { id: 'R', label: 'Monthly deposit', type: 'number', unit: '$', value: 5000 },
      { id: 'rate', label: 'Interest rate', type: 'number', suf: '%', value: 6.8 },
      { id: 'months', label: 'Tenure', type: 'number', suf: 'months', value: 60 }
    ],
    compute(v) {
      const r = v.rate / 100;
      let mat = 0; const pts = [];
      for (let k = 1; k <= v.months; k++) {
        const tYears = (v.months - k + 1) / 12;
        mat += v.R * Math.pow(1 + r / 4, 4 * tYears);
        if (k % 12 === 0 || k === v.months) {
          let val = 0; for (let j = 1; j <= k; j++) val += v.R * Math.pow(1 + r / 4, 4 * (k - j + 1) / 12);
          pts.push([k, val, v.R * k]);
        }
      }
      return {
        results: [{ label: 'Maturity value', value: mat, fmt: 'money', primary: true }, { label: 'Total deposited', value: v.R * v.months, fmt: 'money' }, { label: 'Interest earned', value: mat - v.R * v.months, fmt: 'money', tone: 'good' }],
        charts: [{ type: 'bar', title: 'Growth', stacked: true, labels: pts.map((p) => 'M' + p[0]), series: [{ label: 'Deposited', data: pts.map((p) => p[2]), color: UC.color(7) }, { label: 'Interest', data: pts.map((p) => p[1] - p[2]) }], fmt: 'money' }],
        steps: [S.f('M = Σ R × (1 + r/4)^(4 × t_k)'), 'Each instalment compounds quarterly for its remaining tenure t_k (in years).']
      };
    }
  });

  UC.add({
    id: 'ppf', cat: 'investing', name: 'PPF Calculator', glyph: 'PPF', charts: true,
    desc: 'Public Provident Fund maturity (India)',
    keywords: 'ppf public provident fund india tax free',
    inputs: [
      { id: 'A', label: 'Yearly investment', type: 'number', unit: '$', value: 150000, note: 'Limit ₹500 – ₹1,50,000 per year' },
      { id: 'rate', label: 'Interest rate', type: 'number', suf: '%', value: 7.1 },
      { id: 'years', label: 'Duration', type: 'number', suf: 'yrs', value: 15, note: 'Minimum 15, extendable in blocks of 5' }
    ],
    compute(v) {
      let b = 0; const rows = [];
      for (let y = 1; y <= v.years; y++) { const open = b; b = (b + v.A) * (1 + v.rate / 100); rows.push([y, open, v.A, b - open - v.A, b]); }
      return {
        results: [{ label: 'Maturity value', value: b, fmt: 'money', primary: true }, { label: 'Total invested', value: v.A * v.years, fmt: 'money' }, { label: 'Total interest', value: b - v.A * v.years, fmt: 'money', tone: 'good' }],
        charts: [{ type: 'bar', title: 'Balance by year', stacked: true, labels: rows.map((r) => 'Y' + r[0]), series: [{ label: 'Invested', data: rows.map((r) => v.A * r[0]), color: UC.color(7) }, { label: 'Interest', data: rows.map((r) => r[4] - v.A * r[0]) }], fmt: 'money' }],
        tables: [{ title: 'Year-wise', cols: ['Year', 'Opening', 'Deposit', 'Interest', 'Closing'], fmts: ['int', 'money', 'money', 'money', 'money'], rows }],
        steps: ['Deposit made at the start of each year (before 5 April for full interest).', S.f('F = A × [((1 + i)ⁿ − 1) / i] × (1 + i)')]
      };
    }
  });

  UC.add({
    id: 'annuity', cat: 'investing', name: 'Annuity Calculator', glyph: 'ANN', charts: true,
    desc: 'Payout from a lump sum, or value of a payment stream',
    keywords: 'annuity payout pension present value future value',
    inputs: [
      { id: 'mode', label: 'Calculate', type: 'select', seg: true, options: [['payout', 'Payout from lump sum'], ['pv', 'Present value'], ['fv', 'Future value']], value: 'payout' },
      { id: 'P', label: 'Lump sum', type: 'number', unit: '$', value: 500000, show: (v) => v.mode === 'payout' },
      { id: 'pmt', label: 'Payment per period', type: 'number', unit: '$', value: 2000, show: (v) => v.mode !== 'payout' },
      { id: 'rate', label: 'Annual rate', type: 'number', suf: '%', value: 5, half: true },
      { id: 'years', label: 'Years', type: 'number', suf: 'yrs', value: 25, half: true },
      { id: 'ppy', label: 'Payments per year', type: 'select', options: [[12, 'Monthly'], [4, 'Quarterly'], [1, 'Annually']], value: 12, half: true },
      { id: 'type', label: 'Timing', type: 'select', options: [[0, 'Ordinary (end)'], [1, 'Due (start)']], value: 0, half: true }
    ],
    compute(v) {
      const r = v.rate / 100 / v.ppy, n = v.years * v.ppy;
      let out, label, steps;
      if (v.mode === 'payout') { out = -M.pmt(r, n, v.P, 0, v.type); label = 'Payout per period'; steps = S.f('PMT = PV × r / ((1 − (1+r)^−n)(1 + r·type)) = ' + money(out)); }
      else if (v.mode === 'pv') { out = -M.pv(r, n, v.pmt, 0, v.type); label = 'Present value'; steps = S.f('PV = PMT × (1 − (1+r)^−n)/r × (1 + r·type) = ' + money(Math.abs(out))); }
      else { out = -M.fv(r, n, v.pmt, 0, v.type); label = 'Future value'; steps = S.f('FV = PMT × ((1+r)ⁿ − 1)/r × (1 + r·type) = ' + money(Math.abs(out))); }
      out = Math.abs(out);
      const total = v.mode === 'payout' ? out * n : v.pmt * n;
      const bal = [];
      if (v.mode === 'payout') { let b = v.P; for (let y = 0; y <= v.years; y++) { bal.push(Math.max(0, b)); for (let k = 0; k < v.ppy; k++) { if (v.type) b -= out; b *= 1 + r; if (!v.type) b -= out; } } }
      return {
        results: [{ label, value: out, fmt: 'money', primary: true }, { label: 'Total payments', value: total, fmt: 'money' }, { label: 'Interest component', value: Math.abs(total - out), fmt: 'money', note: v.mode === 'payout' ? 'earned during payout' : '' }],
        charts: bal.length ? [{ type: 'area', title: 'Remaining balance', labels: bal.map((_, i) => 'Y' + i), series: [{ label: 'Balance', data: bal }], fmt: 'money' }] : [],
        steps: [steps]
      };
    }
  });

  UC.add({
    id: 'bond', cat: 'investing', name: 'Bond Price & Yield', glyph: 'BND', charts: true,
    desc: 'Price, YTM, current yield, duration & convexity',
    keywords: 'bond price yield to maturity ytm duration convexity coupon',
    inputs: [
      { id: 'mode', label: 'Solve for', type: 'select', seg: true, options: [['price', 'Price from yield'], ['ytm', 'Yield from price']], value: 'price' },
      { id: 'face', label: 'Face value', type: 'number', unit: '$', value: 1000, half: true },
      { id: 'coupon', label: 'Coupon rate', type: 'number', suf: '%', value: 5, half: true },
      { id: 'years', label: 'Years to maturity', type: 'number', value: 10, half: true },
      { id: 'freq', label: 'Coupons per year', type: 'select', options: [[2, 'Semi-annual'], [1, 'Annual'], [4, 'Quarterly'], [12, 'Monthly']], value: 2, half: true },
      { id: 'ytm', label: 'Yield to maturity', type: 'number', suf: '%', value: 6, show: (v) => v.mode === 'price' },
      { id: 'price', label: 'Market price', type: 'number', unit: '$', value: 925.61, show: (v) => v.mode === 'ytm' }
    ],
    compute(v) {
      const f = v.freq, n = Math.round(v.years * f), c = v.face * v.coupon / 100 / f;
      const priceAt = (y) => { const r = y / 100 / f; let p = 0; for (let t = 1; t <= n; t++) p += c / Math.pow(1 + r, t); return p + v.face / Math.pow(1 + r, n); };
      let ytm, price;
      if (v.mode === 'price') { ytm = v.ytm; price = priceAt(ytm); } else { price = v.price; ytm = M.bisect((y) => priceAt(y) - price, -50, 200); }
      const r = ytm / 100 / f;
      let mac = 0, conv = 0;
      for (let t = 1; t <= n; t++) { const cf = c + (t === n ? v.face : 0), pv = cf / Math.pow(1 + r, t); mac += t * pv; conv += pv * t * (t + 1); }
      mac = mac / price / f;
      const mod = mac / (1 + r);
      conv = conv / (price * Math.pow(1 + r, 2) * f * f);
      const ys = M.range(41, (i) => Math.max(0.1, ytm - 5 + i * 0.25));
      return {
        results: [
          { label: v.mode === 'price' ? 'Bond price' : 'Yield to maturity', value: v.mode === 'price' ? price : ytm, fmt: v.mode === 'price' ? 'money' : 'pct:3', primary: true, note: price > v.face ? 'trading at a premium' : price < v.face ? 'trading at a discount' : 'at par' },
          { label: 'Current yield', value: c * f / price * 100, fmt: 'pct:3' },
          { label: 'Macaulay duration', value: mac, fmt: 'num:3', note: 'years' },
          { label: 'Modified duration', value: mod, fmt: 'num:3', note: '% price change per 1% yield' },
          { label: 'Convexity', value: conv, fmt: 'num:2' },
          { label: 'Coupon per period', value: c, fmt: 'money' }
        ],
        charts: [{ type: 'line', title: 'Price–yield curve', wide: true, xLinear: true, xTitle: 'Yield %', xFmt: 'pct', labels: null,
          series: [{ label: 'Price', data: ys.map((y) => ({ x: y, y: priceAt(y) })), fill: true }, { label: 'This bond', data: [{ x: ytm, y: price }], type: 'scatter', color: UC.color(3), radius: 6 }], fmt: 'money', beginAtZero: false }],
        steps: [S.f('Price = Σ C/(1+r)ᵗ + F/(1+r)ⁿ'), 'C = ' + money(c) + ', r = ' + F.num(r * 100, 4) + '% per period, n = ' + n, 'Duration measures interest-rate sensitivity: a 1% rise in yield ≈ ' + F.pct(-mod, 2) + ' price change.']
      };
    }
  });

  UC.add({
    id: 'dividend', cat: 'investing', name: 'Dividend & DRIP', glyph: 'DIV', charts: true,
    desc: 'Dividend income growth with reinvestment',
    keywords: 'dividend yield drip reinvestment income stocks',
    inputs: [
      { id: 'inv', label: 'Initial investment', type: 'number', unit: '$', value: 25000 },
      { id: 'yield', label: 'Dividend yield', type: 'number', suf: '%', value: 3.5, half: true },
      { id: 'dg', label: 'Dividend growth', type: 'number', suf: '%/yr', value: 6, half: true },
      { id: 'pg', label: 'Share price growth', type: 'number', suf: '%/yr', value: 5, half: true },
      { id: 'add', label: 'Annual contribution', type: 'number', unit: '$', value: 3000, half: true },
      { id: 'years', label: 'Years', type: 'number', value: 20, half: true },
      { id: 'tax', label: 'Dividend tax', type: 'number', suf: '%', value: 15, half: true },
      { id: 'drip', label: 'Reinvest dividends (DRIP)', type: 'toggle', value: true }
    ],
    compute(v) {
      let price = 100, shares = v.inv / price, dps = price * v.yield / 100, totalDiv = 0;
      const rows = [];
      for (let y = 1; y <= v.years; y++) {
        const div = shares * dps * (1 - v.tax / 100); totalDiv += div;
        price *= 1 + v.pg / 100;
        if (v.drip) shares += div / price;
        shares += v.add / price;
        dps *= 1 + v.dg / 100;
        rows.push([y, shares * price, div, totalDiv, shares * dps * (1 - v.tax / 100)]);
      }
      const last = rows[rows.length - 1];
      return {
        results: [
          { label: 'Annual income in year ' + v.years, value: last[4], fmt: 'money', primary: true, note: money(last[4] / 12) + ' per month' },
          { label: 'Portfolio value', value: last[1], fmt: 'money' },
          { label: 'Total dividends received', value: totalDiv, fmt: 'money' },
          { label: 'Yield on cost', value: last[4] / (v.inv + v.add * v.years) * 100, fmt: 'pct:2' }
        ],
        charts: [
          { type: 'bar', title: 'Annual dividend income', labels: rows.map((r) => 'Y' + r[0]), series: [{ label: 'Net dividends', data: rows.map((r) => r[2]), color: UC.color(1) }], fmt: 'money' },
          { type: 'area', title: 'Portfolio value', labels: rows.map((r) => 'Y' + r[0]), series: [{ label: 'Value', data: rows.map((r) => r[1]) }], fmt: 'money' }
        ],
        tables: [{ title: 'Projection', cols: ['Year', 'Portfolio', 'Dividends', 'Cumulative', 'Next-year income'], fmts: ['int', 'money', 'money', 'money', 'money'], rows }]
      };
    }
  });

  UC.add({
    id: 'stock-profit', cat: 'investing', name: 'Stock Profit / Loss', glyph: 'P/L',
    desc: 'Gain after commissions and taxes',
    keywords: 'stock profit loss trade gain shares capital gains',
    inputs: [
      { id: 'shares', label: 'Number of shares', type: 'number', value: 100 },
      { id: 'buy', label: 'Buy price', type: 'number', unit: '$', value: 142.5, half: true },
      { id: 'sell', label: 'Sell price', type: 'number', unit: '$', value: 168.2, half: true },
      { id: 'cb', label: 'Buy commission', type: 'number', unit: '$', value: 0, half: true },
      { id: 'cs', label: 'Sell commission', type: 'number', unit: '$', value: 0, half: true },
      { id: 'tax', label: 'Capital gains tax', type: 'number', suf: '%', value: 15 }
    ],
    compute(v) {
      const cost = v.shares * v.buy + v.cb, proceeds = v.shares * v.sell - v.cs, gross = proceeds - cost;
      const tax = Math.max(0, gross) * v.tax / 100, net = gross - tax;
      return {
        results: [
          { label: 'Net profit', value: net, fmt: 'money', primary: true, tone: net >= 0 ? 'good' : 'bad' },
          { label: 'Return', value: gross / cost * 100, fmt: 'pct:2' },
          { label: 'Total cost', value: cost, fmt: 'money' }, { label: 'Proceeds', value: proceeds, fmt: 'money' },
          { label: 'Tax', value: tax, fmt: 'money' }, { label: 'Break-even sell price', value: (cost + v.cs) / v.shares, fmt: 'money' }
        ]
      };
    }
  });

  UC.add({
    id: 'stock-average', cat: 'investing', name: 'Average Cost (DCA)', glyph: 'AVG', charts: true,
    desc: 'Average buy price across multiple purchases',
    keywords: 'stock average down cost basis dollar cost averaging',
    inputs: [
      { id: 'buys', label: 'Purchases — one per line: shares, price', type: 'textarea', rows: 6, value: '50, 120\n30, 98.5\n40, 87.2\n25, 110' },
      { id: 'cur', label: 'Current price (optional)', type: 'number', unit: '$', value: 115, optional: true }
    ],
    compute(v) {
      const rows = v.buys.split('\n').map((l) => M.nums(l)).filter((p) => p.length >= 2);
      if (!rows.length) UC.fail('Add purchases as: shares, price');
      const sh = M.sum(rows.map((r) => r[0])), cost = M.sum(rows.map((r) => r[0] * r[1])), avg = cost / sh;
      const val = isNaN(v.cur) ? null : sh * v.cur;
      return {
        results: [{ label: 'Average cost per share', value: avg, fmt: 'money', primary: true }, { label: 'Total shares', value: sh, fmt: 'num' }, { label: 'Total invested', value: cost, fmt: 'money' },
          val != null ? { label: 'Unrealized P/L', value: val - cost, fmt: 'money', tone: val >= cost ? 'good' : 'bad', note: F.pct((val / cost - 1) * 100) } : null].filter(Boolean),
        charts: [{ type: 'bar', title: 'Purchase prices vs average', labels: rows.map((_, i) => 'Buy ' + (i + 1)), series: [{ label: 'Price', data: rows.map((r) => r[1]) }, { label: 'Average', type: 'line', data: rows.map(() => avg), color: UC.color(3), dashed: true }], fmt: 'money', beginAtZero: false }]
      };
    }
  });

  UC.add({
    id: 'rule-of-72', cat: 'investing', name: 'Rule of 72', glyph: '72', charts: true,
    desc: 'How fast money doubles (or halves)',
    keywords: 'rule of 72 doubling time 69 70',
    inputs: [{ id: 'r', label: 'Annual rate', type: 'number', suf: '%', value: 8, slider: [0.5, 50, 0.5] }],
    compute(v) {
      const exact = Math.log(2) / Math.log(1 + v.r / 100);
      const rates = M.range(20, (i) => (i + 1) * 1.5);
      return {
        results: [{ label: 'Exact doubling time', value: exact, fmt: 'years:2', primary: true }, { label: 'Rule of 72', value: 72 / v.r, fmt: 'years:2' }, { label: 'Rule of 69.3', value: 69.3 / v.r, fmt: 'years:2' }, { label: 'Tripling time', value: Math.log(3) / Math.log(1 + v.r / 100), fmt: 'years:2' }],
        charts: [{ type: 'line', title: 'Doubling time by rate', xLinear: true, xTitle: 'Rate %', labels: null, series: [{ label: 'Exact', data: rates.map((r) => ({ x: r, y: Math.log(2) / Math.log(1 + r / 100) })) }, { label: 'Rule of 72', data: rates.map((r) => ({ x: r, y: 72 / r })), dashed: true, color: UC.color(2) }] }],
        steps: [S.f('t = ln 2 / ln(1 + r) = 0.6931 / ' + F.num(Math.log(1 + v.r / 100), 6) + ' = ' + F.num(exact, 3) + ' years')]
      };
    }
  });

  UC.add({
    id: 'npv-irr', cat: 'investing', name: 'NPV & IRR', glyph: 'NPV', charts: true,
    desc: 'Net present value, IRR, MIRR, payback & PI',
    keywords: 'npv irr mirr net present value internal rate of return payback discounted cash flow dcf',
    inputs: [
      { id: 'rate', label: 'Discount rate', type: 'number', suf: '%', value: 10, half: true },
      { id: 'reinv', label: 'Reinvestment rate (MIRR)', type: 'number', suf: '%', value: 8, half: true },
      { id: 'flows', label: 'Cash flows (year 0 first; negative = outflow)', type: 'textarea', rows: 4, value: '-50000, 12000, 15000, 18000, 20000, 22000' }
    ],
    compute(v) {
      const cf = M.nums(v.flows);
      if (cf.length < 2) UC.fail('Enter at least two cash flows.');
      const r = v.rate / 100, npv = M.npv(r, cf), irr = M.irr(cf) * 100;
      const neg = cf.map((c) => Math.min(c, 0)), pos = cf.map((c) => Math.max(c, 0)), n = cf.length - 1;
      const pvNeg = -M.npv(r, neg), fvPos = pos.reduce((s, c, t) => s + c * Math.pow(1 + v.reinv / 100, n - t), 0);
      const mirr = (Math.pow(fvPos / pvNeg, 1 / n) - 1) * 100;
      let cum = 0, dcum = 0, pb = null, dpb = null;
      const cumA = [], dcumA = [];
      cf.forEach((c, t) => {
        const prev = cum, dprev = dcum; cum += c; dcum += c / Math.pow(1 + r, t);
        if (pb == null && t > 0 && cum >= 0 && prev < 0) pb = t - 1 + -prev / c;
        if (dpb == null && t > 0 && dcum >= 0 && dprev < 0) dpb = t - 1 + -dprev / (c / Math.pow(1 + r, t));
        cumA.push(cum); dcumA.push(dcum);
      });
      const pi = (npv + pvNeg) / pvNeg;
      const rates = M.range(41, (i) => i);
      return {
        results: [
          { label: 'Net present value', value: npv, fmt: 'money', primary: true, tone: npv >= 0 ? 'good' : 'bad', note: npv >= 0 ? 'Accept — creates value at ' + v.rate + '%' : 'Reject — destroys value at ' + v.rate + '%' },
          { label: 'IRR', value: irr, fmt: 'pct:2' }, { label: 'MIRR', value: mirr, fmt: 'pct:2' },
          { label: 'Payback period', value: pb == null ? 'Never' : F.num(pb, 2) + ' yrs' }, { label: 'Discounted payback', value: dpb == null ? 'Never' : F.num(dpb, 2) + ' yrs' },
          { label: 'Profitability index', value: pi, fmt: 'num:3' }
        ],
        charts: [
          { type: 'bar', title: 'Cash flows & cumulative position', labels: cf.map((_, t) => 'Y' + t), series: [{ label: 'Cash flow', data: cf, colors: cf.map((c) => (c >= 0 ? UC.color(1) : UC.color(3))) }, { label: 'Cumulative', type: 'line', data: cumA, color: UC.color(0) }, { label: 'Discounted cumulative', type: 'line', data: dcumA, color: UC.color(2), dashed: true }], fmt: 'money', beginAtZero: false },
          { type: 'line', title: 'NPV profile', xLinear: true, xTitle: 'Discount rate %', labels: null, series: [{ label: 'NPV', data: rates.map((x) => ({ x, y: M.npv(x / 100, cf) })), fill: true }], fmt: 'money', beginAtZero: false }
        ],
        tables: [{ title: 'Discounting', cols: ['Year', 'Cash flow', 'Discount factor', 'Present value', 'Cumulative PV'], fmts: ['int', 'money', 'num:5', 'money', 'money'], rows: cf.map((c, t) => [t, c, 1 / Math.pow(1 + r, t), c / Math.pow(1 + r, t), dcumA[t]]) }],
        steps: [S.f('NPV = Σ CFₜ / (1 + r)ᵗ'), cf.map((c, t) => F.money(c, 0) + '/' + F.num(Math.pow(1 + r, t), 4)).join(' + ') + ' = <b>' + money(npv) + '</b>', 'IRR is the rate where NPV = 0 → <b>' + F.pct(irr, 3) + '</b> (solved numerically).', 'MIRR = (FV of inflows at ' + v.reinv + '% ÷ PV of outflows)^(1/' + n + ') − 1 = <b>' + F.pct(mirr, 3) + '</b>']
      };
    }
  });

  UC.add({
    id: 'tvm', cat: 'investing', name: 'Time Value of Money', glyph: 'TVM',
    desc: 'Financial-calculator style solver: N, I/Y, PV, PMT, FV',
    keywords: 'tvm time value of money financial calculator ba ii plus hp12c pv fv pmt nper rate',
    inputs: [
      { id: 'solve', label: 'Solve for', type: 'select', seg: true, options: [['fv', 'FV'], ['pv', 'PV'], ['pmt', 'PMT'], ['n', 'N'], ['rate', 'I/Y']], value: 'fv' },
      { id: 'n', label: 'N — number of periods', type: 'number', value: 120, show: (v) => v.solve !== 'n' },
      { id: 'rate', label: 'I/Y — rate per year', type: 'number', suf: '%', value: 6, show: (v) => v.solve !== 'rate' },
      { id: 'ppy', label: 'Periods per year', type: 'number', value: 12 },
      { id: 'pv', label: 'PV — present value', type: 'number', unit: '$', value: -10000, show: (v) => v.solve !== 'pv', note: 'Cash out is negative, cash in is positive' },
      { id: 'pmt', label: 'PMT — payment', type: 'number', unit: '$', value: -200, show: (v) => v.solve !== 'pmt' },
      { id: 'fv', label: 'FV — future value', type: 'number', unit: '$', value: 0, show: (v) => v.solve !== 'fv' },
      { id: 'type', label: 'Payments at beginning (annuity due)', type: 'toggle', value: false }
    ],
    compute(v) {
      const r = v.rate / 100 / v.ppy, t = v.type ? 1 : 0;
      let out, fmt = 'money', label;
      switch (v.solve) {
        case 'fv': out = M.fv(r, v.n, v.pmt, v.pv, t); label = 'Future value (FV)'; break;
        case 'pv': out = M.pv(r, v.n, v.pmt, v.fv, t); label = 'Present value (PV)'; break;
        case 'pmt': out = M.pmt(r, v.n, v.pv, v.fv, t); label = 'Payment (PMT)'; break;
        case 'n': out = M.nper(v.rate / 100 / v.ppy, v.pmt, v.pv, v.fv, t); fmt = 'num:3'; label = 'Number of periods (N)'; break;
        case 'rate': out = M.rate(v.n, v.pmt, v.pv, v.fv, t) * v.ppy * 100; fmt = 'pct:4'; label = 'Annual rate (I/Y)'; break;
      }
      if (!isFinite(out)) UC.fail('No solution — check the cash-flow signs (money out negative, money in positive).');
      return {
        results: [{ label, value: out, fmt, primary: true, note: v.solve === 'n' ? '= ' + F.num(out / v.ppy, 2) + ' years' : '' }],
        steps: [S.f('PV·(1+r)ⁿ + PMT·(1 + r·type)·((1+r)ⁿ − 1)/r + FV = 0'), 'r = ' + F.num(v.rate / v.ppy, 6) + '% per period' + (v.solve === 'rate' ? ' (solved numerically)' : '')]
      };
    },
    about: '<p>Uses the same sign convention as the HP-12C and TI BA II Plus: money you pay out is negative, money you receive is positive. Solve for any one of the five variables.</p>'
  });

  UC.add({
    id: 'real-return', cat: 'investing', name: 'Real Rate of Return', glyph: 'RRR',
    desc: 'Inflation- and tax-adjusted return (Fisher equation)',
    keywords: 'real return inflation adjusted fisher equation after tax',
    inputs: [
      { id: 'nom', label: 'Nominal return', type: 'number', suf: '%', value: 9 },
      { id: 'infl', label: 'Inflation', type: 'number', suf: '%', value: 4 },
      { id: 'tax', label: 'Tax on returns', type: 'number', suf: '%', value: 0, optional: true }
    ],
    compute(v) {
      const after = v.nom * (1 - (v.tax || 0) / 100);
      const real = ((1 + after / 100) / (1 + v.infl / 100) - 1) * 100;
      return {
        results: [{ label: 'Real return', value: real, fmt: 'pct:3', primary: true, tone: real >= 0 ? 'good' : 'bad' }, { label: 'After-tax nominal', value: after, fmt: 'pct:3' }, { label: 'Approximation (r − π)', value: after - v.infl, fmt: 'pct:3' }],
        steps: [S.f('1 + real = (1 + nominal) / (1 + inflation)'), '(1 + ' + F.num(after / 100, 5) + ') / (1 + ' + v.infl / 100 + ') − 1 = <b>' + F.pct(real, 4) + '</b>']
      };
    }
  });

  UC.add({
    id: 'position-size', cat: 'investing', name: 'Trading Position Size', glyph: 'POS',
    desc: 'Shares to buy for a given risk, plus risk/reward',
    keywords: 'position size risk management stop loss trading risk reward',
    inputs: [
      { id: 'acct', label: 'Account size', type: 'number', unit: '$', value: 50000 },
      { id: 'risk', label: 'Risk per trade', type: 'number', suf: '%', value: 1, slider: [0.1, 10, 0.1] },
      { id: 'entry', label: 'Entry price', type: 'number', unit: '$', value: 84.2, third: true },
      { id: 'stop', label: 'Stop loss', type: 'number', unit: '$', value: 80.5, third: true },
      { id: 'target', label: 'Target', type: 'number', unit: '$', value: 93, third: true }
    ],
    compute(v) {
      const riskAmt = v.acct * v.risk / 100, per = Math.abs(v.entry - v.stop);
      if (!per) UC.fail('Entry and stop must differ.');
      const sh = Math.floor(riskAmt / per), pos = sh * v.entry, rr = Math.abs(v.target - v.entry) / per;
      return {
        results: [{ label: 'Position size', value: sh, fmt: 'int', primary: true, note: 'shares / units' }, { label: 'Position value', value: pos, fmt: 'money' }, { label: 'Max loss', value: sh * per, fmt: 'money', tone: 'bad' }, { label: 'Potential profit', value: sh * Math.abs(v.target - v.entry), fmt: 'money', tone: 'good' }, { label: 'Risk : reward', value: '1 : ' + F.num(rr, 2) }, { label: '% of account', value: pos / v.acct * 100, fmt: 'pct:1' }],
        steps: ['Risk amount = ' + money(v.acct) + ' × ' + v.risk + '% = ' + money(riskAmt), 'Risk per share = |entry − stop| = ' + money(per), 'Shares = ' + money(riskAmt) + ' ÷ ' + money(per) + ' = <b>' + sh + '</b>']
      };
    }
  });
})(window.UC);
