(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const money = (x) => F.money(x);

  const FREQ = [[12, 'Monthly'], [26, 'Bi-weekly'], [52, 'Weekly'], [4, 'Quarterly'], [1, 'Yearly']];
  const freqName = (p) => ({ 12: 'month', 26: 'two weeks', 52: 'week', 4: 'quarter', 1: 'year', 24: 'half-month', 365: 'day' }[p] || 'period');

  function amortize(o) {
    const ppy = o.ppy || 12, r = o.rate / 100 / ppy, n = Math.round(o.n);
    const pmt = o.pmt != null ? o.pmt : -M.pmt(r, n, o.P);
    const rows = [];
    let bal = o.P, totalInt = 0, totalPaid = 0, i = 0;
    const start = o.start || M.today();
    while (bal > 0.005 && i < 5000) {
      i++;
      const interest = bal * r;
      let principal = pmt - interest;
      let extra = (o.extra || 0) + (o.lumpAt && o.lumpAt === i ? (o.lump || 0) : 0);
      if (o.extraYearly && i % ppy === 0) extra += o.extraYearly;
      if (principal < 0 && !extra && i > 1 && o.pmt != null) return { neverPaysOff: true, pmt, rows, totalInterest: Infinity };
      if (principal + extra > bal) { extra = Math.max(0, bal - principal); if (principal > bal) { principal = bal; extra = 0; } }
      bal -= principal + extra;
      totalInt += interest; totalPaid += principal + interest + extra;
      const date = ppy === 12 ? M.addMonths(start, i - 1) : new Date(start.getTime() + (i - 1) * 365.25 / ppy * 864e5);
      rows.push({ i, date, payment: principal + interest, principal, interest, extra, balance: Math.max(0, bal) });
      if (i > n * 3 && o.pmt == null) break;
    }
    return { pmt, rows, totalInterest: totalInt, totalPaid, periods: rows.length, payoff: rows.length ? rows[rows.length - 1].date : start };
  }

  function yearly(rows, ppy) {
    const out = [];
    rows.forEach((r) => {
      const y = Math.floor((r.i - 1) / ppy);
      if (!out[y]) out[y] = { year: y + 1, principal: 0, interest: 0, extra: 0, paid: 0, balance: 0, date: r.date };
      const o = out[y];
      o.principal += r.principal + r.extra; o.interest += r.interest; o.extra += r.extra; o.paid += r.payment + r.extra; o.balance = r.balance; o.date = r.date;
    });
    return out;
  }
  UC.fin = { amortize, yearly, FREQ };

  function schedTables(a, ppy, label) {
    const ys = yearly(a.rows, ppy);
    return [
      { title: 'Yearly schedule', cols: ['Year', 'Ending', 'Principal', 'Interest', 'Total paid', 'Balance'], fmts: ['int', 'text', 'money', 'money', 'money', 'money'],
        rows: ys.map((y) => [y.year, F.date(y.date, { year: 'numeric', month: 'short' }), y.principal, y.interest, y.paid, y.balance]),
        foot: ['Total', '', M.sum(ys.map((y) => y.principal)), a.totalInterest, a.totalPaid, ''] },
      { title: (label || 'Payment') + ' schedule', cols: ['#', 'Date', 'Payment', 'Principal', 'Interest', 'Extra', 'Balance'], fmts: ['int', 'text', 'money', 'money', 'money', 'money', 'money'],
        rows: a.rows.map((r) => [r.i, F.date(r.date), r.payment, r.principal, r.interest, r.extra, r.balance]) }
    ];
  }

  UC.add({
    id: 'loan', cat: 'loans', name: 'Loan / EMI Calculator', glyph: 'EMI', popular: true, charts: true,
    desc: 'Payments, total interest & full amortization schedule',
    keywords: 'emi personal loan amortization repayment installment prepayment',
    related: ['mortgage', 'refinance', 'loan-compare', 'apr'],
    inputs: [
      { id: 'P', label: 'Loan amount', type: 'number', unit: '$', value: 250000, slider: [1000, 2000000, 1000] },
      { id: 'rate', label: 'Interest rate (annual)', type: 'number', suf: '%', value: 8.5, slider: [0, 30, 0.05] },
      { id: 'years', label: 'Loan term', type: 'number', suf: 'years', value: 20, slider: [1, 40, 1], half: true },
      { id: 'months', label: '+ months', type: 'number', suf: 'mo', value: 0, half: true, optional: true },
      { id: 'ppy', label: 'Payment frequency', type: 'select', options: FREQ, value: 12 },
      { id: 'start', label: 'First payment from', type: 'date' },
      { type: 'section', label: 'Prepayments (optional)' },
      { id: 'extra', label: 'Extra payment every period', type: 'number', unit: '$', value: 0, optional: true },
      { id: 'extraYearly', label: 'Extra payment every year', type: 'number', unit: '$', value: 0, optional: true },
      { id: 'lump', label: 'One-time lump sum', type: 'number', unit: '$', value: 0, half: true, optional: true },
      { id: 'lumpAt', label: 'Paid at payment #', type: 'number', value: 24, half: true, optional: true }
    ],
    compute(v) {
      if (v.P <= 0) UC.fail('Loan amount must be greater than zero.');
      const ppy = v.ppy, n = Math.round(((v.years || 0) + (v.months || 0) / 12) * ppy);
      if (n < 1) UC.fail('Loan term must be at least one payment.');
      const start = M.parseDate(v.start);
      const base = amortize({ P: v.P, rate: v.rate, n, ppy, start });
      const hasExtra = (v.extra || 0) + (v.extraYearly || 0) + (v.lump || 0) > 0;
      const a = hasExtra ? amortize({ P: v.P, rate: v.rate, n, ppy, start, extra: v.extra || 0, extraYearly: v.extraYearly || 0, lump: v.lump || 0, lumpAt: v.lumpAt || 1 }) : base;
      const r = v.rate / 100 / ppy;
      const yb = yearly(base.rows, ppy), ya = yearly(a.rows, ppy);
      const results = [
        { label: 'Payment per ' + freqName(ppy), value: base.pmt, fmt: 'money', primary: true, note: n + ' payments · payoff ' + F.date(a.payoff, { month: 'long', year: 'numeric' }) },
        { label: 'Total interest', value: a.totalInterest, fmt: 'money' },
        { label: 'Total of payments', value: a.totalPaid, fmt: 'money' },
        { label: 'Interest / principal', value: a.totalInterest / v.P * 100, fmt: 'pct:1' },
        { label: 'Payoff date', value: F.date(a.payoff) }
      ];
      if (hasExtra) {
        results.push({ divider: 'Impact of prepayments' },
          { label: 'Interest saved', value: base.totalInterest - a.totalInterest, fmt: 'money', tone: 'good' },
          { label: 'Time saved', value: F.months((base.periods - a.periods) * 12 / ppy), tone: 'good' },
          { label: 'Payments needed', value: a.periods, fmt: 'int' });
      }
      const labels = yb.map((y) => 'Y' + y.year);
      return {
        results,
        charts: [
          { type: 'doughnut', title: 'Where your money goes', labels: ['Principal', 'Interest'], series: [{ data: [v.P, a.totalInterest] }], fmt: 'money' },
          { type: 'area', title: 'Outstanding balance', sub: hasExtra ? 'with vs. without prepayments' : 'end of each year', labels,
            series: [{ label: 'Balance', data: yb.map((y) => y.balance) }].concat(hasExtra ? [{ label: 'With prepayments', data: labels.map((_, i) => (ya[i] ? ya[i].balance : 0)), color: UC.color(1) }] : []), fmt: 'money' },
          { type: 'bar', title: 'Principal vs interest each year', wide: true, labels: ya.map((y) => 'Y' + y.year), stacked: true,
            series: [{ label: 'Principal', data: ya.map((y) => y.principal) }, { label: 'Interest', data: ya.map((y) => y.interest), color: UC.color(3) }], fmt: 'money' }
        ],
        tables: schedTables(a, ppy),
        steps: [
          S.h('Payment formula (reducing balance)'),
          S.f('PMT = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1)'),
          'Periodic rate <b>r</b> = ' + v.rate + '% ÷ ' + ppy + ' = <b>' + F.num(r * 100, 6) + '%</b> per ' + freqName(ppy),
          'Number of payments <b>n</b> = ' + F.num((v.years || 0) + (v.months || 0) / 12, 3) + ' years × ' + ppy + ' = <b>' + n + '</b>',
          r ? '(1 + r)ⁿ = (1 + ' + F.num(r, 8) + ')<sup>' + n + '</sup> = <b>' + F.num(Math.pow(1 + r, n), 6) + '</b>' : 'Zero interest: payment = P ÷ n',
          'PMT = ' + money(v.P) + ' × ' + F.num(r, 8) + ' × ' + F.num(Math.pow(1 + r, n), 6) + ' ÷ ' + F.num(Math.pow(1 + r, n) - 1, 6) + ' = <b>' + money(base.pmt) + '</b>',
          'Each period, interest = balance × r; the rest of the payment reduces principal. First payment: interest ' + money(v.P * r) + ', principal ' + money(base.pmt - v.P * r) + '.',
          'Total interest = total paid − principal = ' + money(a.totalPaid) + ' − ' + money(v.P) + ' = <b>' + money(a.totalInterest) + '</b>'
        ]
      };
    },
    about: '<p>Uses the standard reducing-balance (annuity) method used by banks worldwide for EMIs, personal, auto and home loans. Interest is charged on the outstanding balance each period, so early payments are interest-heavy and later payments are mostly principal.</p><p><b>Prepayments</b> go straight to principal, shortening the loan while keeping the payment fixed — the schedule shows exactly how much interest and time you save.</p>'
  });

  UC.add({
    id: 'mortgage', cat: 'loans', name: 'Mortgage Calculator', glyph: 'MTG', popular: true, charts: true,
    desc: 'PITI with taxes, insurance, PMI, HOA & amortization',
    keywords: 'home loan house mortgage piti pmi property tax escrow',
    related: ['affordability', 'refinance', 'rent-vs-buy', 'loan'],
    inputs: [
      { id: 'price', label: 'Home price', type: 'number', unit: '$', value: 450000, slider: [20000, 3000000, 5000] },
      { id: 'down', label: 'Down payment', type: 'number', suf: '%', value: 20, slider: [0, 100, 0.5], half: true },
      { id: 'rate', label: 'Interest rate', type: 'number', suf: '%', value: 6.75, slider: [0, 15, 0.05], half: true },
      { id: 'years', label: 'Loan term', type: 'select', seg: true, options: [[10, '10 yr'], [15, '15 yr'], [20, '20 yr'], [25, '25 yr'], [30, '30 yr']], value: 30 },
      { id: 'start', label: 'First payment', type: 'date', value: 'today+30' },
      { type: 'section', label: 'Taxes, insurance & fees' },
      { id: 'tax', label: 'Property tax (annual)', type: 'number', suf: '% of price', value: 1.1, half: true },
      { id: 'ins', label: 'Home insurance (annual)', type: 'number', unit: '$', value: 1500, half: true },
      { id: 'pmi', label: 'PMI (if < 20% down)', type: 'number', suf: '%/yr', value: 0.6, half: true },
      { id: 'hoa', label: 'HOA dues (monthly)', type: 'number', unit: '$', value: 0, half: true },
      { id: 'extra', label: 'Extra principal per month', type: 'number', unit: '$', value: 0, optional: true }
    ],
    compute(v) {
      const downAmt = v.price * v.down / 100, P = v.price - downAmt;
      if (P <= 0) return { results: [{ label: 'No loan needed', value: 'Paid in full', primary: true }] };
      const start = M.parseDate(v.start);
      const a = amortize({ P, rate: v.rate, n: v.years * 12, ppy: 12, start, extra: v.extra || 0 });
      const base = v.extra ? amortize({ P, rate: v.rate, n: v.years * 12, ppy: 12, start }) : a;
      const taxM = v.price * v.tax / 100 / 12, insM = v.ins / 12;
      const needPmi = v.down < 20;
      const pmiM = needPmi ? P * v.pmi / 100 / 12 : 0;
      let pmiMonths = 0;
      if (needPmi) { const row = a.rows.find((r) => r.balance <= 0.8 * v.price); pmiMonths = row ? row.i : a.periods; }
      const total = a.pmt + taxM + insM + pmiM + v.hoa;
      const ys = yearly(a.rows, 12);
      const totalCost = a.totalPaid + downAmt + (taxM + insM + v.hoa) * a.periods + pmiM * pmiMonths;
      return {
        results: [
          { label: 'Monthly payment (PITI)', value: total, fmt: 'money', primary: true, note: 'Principal & interest ' + money(a.pmt) + ' + escrow & fees' },
          { label: 'Loan amount', value: P, fmt: 'money' },
          { label: 'Down payment', value: downAmt, fmt: 'money' },
          { label: 'Total interest', value: a.totalInterest, fmt: 'money' },
          { label: 'Payoff date', value: F.date(a.payoff, { month: 'short', year: 'numeric' }) },
          { label: 'Total cost of home', value: totalCost, fmt: 'money', note: 'incl. down payment, interest, tax, insurance' },
          needPmi ? { label: 'PMI ends after', value: F.months(pmiMonths), note: 'when balance ≤ 80% of price' } : { label: 'PMI', value: 'Not required', tone: 'good' },
          v.extra ? { label: 'Interest saved by extra', value: base.totalInterest - a.totalInterest, fmt: 'money', tone: 'good' } : null,
          v.extra ? { label: 'Paid off sooner by', value: F.months(base.periods - a.periods), tone: 'good' } : null
        ].filter(Boolean),
        html: '<div class="card-title"><b>Monthly breakdown</b></div>' + UC.breakdown([
          { label: 'Principal & interest', value: a.pmt }, { label: 'Property tax', value: taxM }, { label: 'Home insurance', value: insM },
          { label: 'PMI', value: pmiM }, { label: 'HOA', value: v.hoa }].filter((x) => x.value > 0)),
        charts: [
          { type: 'doughnut', title: 'Lifetime cost breakdown', labels: ['Principal', 'Interest', 'Property tax', 'Insurance', 'PMI', 'HOA'],
            series: [{ data: [P, a.totalInterest, taxM * a.periods, insM * a.periods, pmiM * pmiMonths, v.hoa * a.periods] }], fmt: 'money' },
          { type: 'line', title: 'Equity vs balance', labels: ys.map((y) => 'Y' + y.year),
            series: [{ label: 'Loan balance', data: ys.map((y) => y.balance), fill: true, color: UC.color(3) }, { label: 'Equity (no appreciation)', data: ys.map((y) => v.price - y.balance), fill: true, color: UC.color(1) }], fmt: 'money' },
          { type: 'bar', title: 'Annual principal vs interest', wide: true, stacked: true, labels: ys.map((y) => 'Y' + y.year),
            series: [{ label: 'Principal', data: ys.map((y) => y.principal) }, { label: 'Interest', data: ys.map((y) => y.interest), color: UC.color(3) }], fmt: 'money' }
        ],
        tables: schedTables(a, 12),
        steps: [
          'Loan amount = price − down payment = ' + money(v.price) + ' − ' + money(downAmt) + ' = <b>' + money(P) + '</b>',
          S.f('M = P · r(1+r)ⁿ / ((1+r)ⁿ − 1),  r = ' + F.num(v.rate / 12, 5) + '%, n = ' + v.years * 12),
          'Principal & interest = <b>' + money(a.pmt) + '</b>',
          'Property tax = ' + money(v.price) + ' × ' + v.tax + '% ÷ 12 = <b>' + money(taxM) + '</b>/mo',
          'Insurance = ' + money(v.ins) + ' ÷ 12 = <b>' + money(insM) + '</b>/mo',
          needPmi ? 'PMI = ' + money(P) + ' × ' + v.pmi + '% ÷ 12 = <b>' + money(pmiM) + '</b>/mo, removed once the balance reaches 80% of the home value (' + money(0.8 * v.price) + ')' : 'Down payment ≥ 20%, so no PMI.',
          'Total monthly = ' + [a.pmt, taxM, insM, pmiM, v.hoa].filter((x) => x).map(money).join(' + ') + ' = <b>' + money(total) + '</b>'
        ]
      };
    },
    about: '<p>PITI = <b>P</b>rincipal, <b>I</b>nterest, <b>T</b>axes and <b>I</b>nsurance, plus PMI and HOA where applicable. Private mortgage insurance typically applies to conventional loans with less than 20% down and is cancelled once the loan-to-value ratio reaches 80%.</p>'
  });

  UC.add({
    id: 'auto-loan', cat: 'loans', name: 'Auto Loan Calculator', glyph: 'CAR', charts: true,
    desc: 'Car payment with trade-in, sales tax & fees',
    keywords: 'car vehicle auto loan payment financing trade-in',
    inputs: [
      { id: 'price', label: 'Vehicle price', type: 'number', unit: '$', value: 38000, slider: [1000, 200000, 500] },
      { id: 'down', label: 'Down payment', type: 'number', unit: '$', value: 5000, half: true },
      { id: 'trade', label: 'Trade-in value', type: 'number', unit: '$', value: 0, half: true },
      { id: 'owed', label: 'Owed on trade-in', type: 'number', unit: '$', value: 0, half: true },
      { id: 'tax', label: 'Sales tax', type: 'number', suf: '%', value: 7, half: true },
      { id: 'fees', label: 'Title, registration & fees', type: 'number', unit: '$', value: 900 },
      { id: 'rate', label: 'Interest rate (APR)', type: 'number', suf: '%', value: 6.9, slider: [0, 25, 0.1] },
      { id: 'months', label: 'Term', type: 'select', seg: true, options: [[36, '36'], [48, '48'], [60, '60'], [72, '72'], [84, '84 mo']], value: 60 },
      { id: 'taxFin', label: 'Finance taxes & fees in loan', type: 'toggle', value: true }
    ],
    compute(v) {
      const taxAmt = Math.max(0, v.price - v.trade) * v.tax / 100;
      const upfront = taxAmt + v.fees;
      const P = v.price - v.down - v.trade + v.owed + (v.taxFin ? upfront : 0);
      if (P <= 0) return { results: [{ label: 'Nothing to finance', value: money(0), primary: true }] };
      const a = amortize({ P, rate: v.rate, n: v.months, ppy: 12 });
      return {
        results: [
          { label: 'Monthly payment', value: a.pmt, fmt: 'money', primary: true, note: v.months + ' months at ' + v.rate + '% APR' },
          { label: 'Amount financed', value: P, fmt: 'money' },
          { label: 'Sales tax', value: taxAmt, fmt: 'money' },
          { label: 'Total interest', value: a.totalInterest, fmt: 'money' },
          { label: 'Upfront cash', value: v.down + (v.taxFin ? 0 : upfront), fmt: 'money' },
          { label: 'Total cost', value: a.totalPaid + v.down + v.trade - v.owed + (v.taxFin ? 0 : upfront), fmt: 'money' }
        ],
        charts: [
          { type: 'doughnut', title: 'Total cost breakdown', labels: ['Vehicle', 'Interest', 'Tax', 'Fees'], series: [{ data: [v.price, a.totalInterest, taxAmt, v.fees] }], fmt: 'money' },
          { type: 'bar', title: 'Payment by term length', labels: ['36', '48', '60', '72', '84'].map((x) => x + ' mo'),
            series: [{ label: 'Monthly payment', data: [36, 48, 60, 72, 84].map((n) => -M.pmt(v.rate / 1200, n, P)) }, { label: 'Total interest', data: [36, 48, 60, 72, 84].map((n) => -M.pmt(v.rate / 1200, n, P) * n - P), color: UC.color(3) }], fmt: 'money' }
        ],
        tables: schedTables(a, 12),
        steps: [
          'Taxable amount = price − trade-in = ' + money(v.price - v.trade) + '; tax = ' + money(taxAmt),
          'Financed = price − down − trade-in + owed on trade' + (v.taxFin ? ' + tax + fees' : '') + ' = <b>' + money(P) + '</b>',
          S.f('PMT = P·r / (1 − (1+r)^−n) = ' + money(a.pmt))
        ]
      };
    }
  });

  UC.add({
    id: 'credit-card', cat: 'loans', name: 'Credit Card Payoff', glyph: 'CC', charts: true,
    desc: 'Months to debt-free and the true cost of minimum payments',
    keywords: 'credit card debt payoff minimum payment apr',
    inputs: [
      { id: 'bal', label: 'Card balance', type: 'number', unit: '$', value: 8000, slider: [100, 100000, 100] },
      { id: 'apr', label: 'APR', type: 'number', suf: '%', value: 22.9, slider: [0, 40, 0.1] },
      { id: 'mode', label: 'Plan', type: 'select', seg: true, options: [['pay', 'Fixed payment'], ['target', 'Target date']], value: 'pay' },
      { id: 'pay', label: 'Monthly payment', type: 'number', unit: '$', value: 300, show: (v) => v.mode === 'pay' },
      { id: 'months', label: 'Pay off within', type: 'number', suf: 'months', value: 24, show: (v) => v.mode === 'target' },
      { id: 'minPct', label: 'Minimum payment % (for comparison)', type: 'number', suf: '%', value: 2, half: true },
      { id: 'minFloor', label: 'Minimum floor', type: 'number', unit: '$', value: 25, half: true }
    ],
    compute(v) {
      const r = v.apr / 1200;
      const pay = v.mode === 'pay' ? v.pay : -M.pmt(r, v.months, v.bal);
      if (pay <= v.bal * r) UC.fail('Payment of ' + money(pay) + ' does not even cover the monthly interest (' + money(v.bal * r) + '). Increase it.');
      const sim = (fn) => { let b = v.bal, i = 0, int = 0; const bals = [b]; while (b > 0.005 && i < 1200) { const it = b * r; let p = Math.min(fn(b), b + it); b = b + it - p; int += it; i++; bals.push(b); } return { months: i, int, bals }; };
      const plan = sim(() => pay);
      const min = sim((b) => Math.max(v.minFloor, b * v.minPct / 100));
      const len = Math.max(plan.bals.length, Math.min(min.bals.length, 600));
      const labels = M.range(len, (i) => i);
      return {
        results: [
          { label: v.mode === 'pay' ? 'Debt-free in' : 'Required monthly payment', value: v.mode === 'pay' ? F.months(plan.months) : pay, fmt: v.mode === 'pay' ? 'text' : 'money', primary: true, note: 'Payoff ' + F.date(M.addMonths(M.today(), plan.months), { month: 'long', year: 'numeric' }) },
          { label: 'Total interest', value: plan.int, fmt: 'money' },
          { label: 'Total paid', value: v.bal + plan.int, fmt: 'money' },
          { divider: 'Minimum payments only' },
          { label: 'Time to pay off', value: min.months >= 1200 ? '100+ years' : F.months(min.months), tone: 'bad' },
          { label: 'Interest on minimums', value: min.int, fmt: 'money', tone: 'bad' },
          { label: 'You save', value: min.int - plan.int, fmt: 'money', tone: 'good' }
        ],
        charts: [{ type: 'line', title: 'Balance over time', sub: 'your plan vs minimum payments', wide: true, labels: labels.map((i) => (i % 12 === 0 ? 'Y' + i / 12 : 'M' + i)),
          series: [{ label: 'Your plan', data: labels.map((i) => (plan.bals[i] != null ? plan.bals[i] : 0)), fill: true }, { label: 'Minimum payments', data: labels.map((i) => (min.bals[i] != null ? min.bals[i] : null)), color: UC.color(3), dashed: true }], fmt: 'money' }],
        steps: [
          'Monthly rate = ' + v.apr + '% ÷ 12 = ' + F.num(r * 100, 4) + '%',
          'Each month: interest = balance × ' + F.num(r * 100, 4) + '%, then the payment is subtracted.',
          v.mode === 'pay' ? S.f('n = −ln(1 − rB/P) / ln(1 + r) = ' + F.num(-Math.log(1 - r * v.bal / pay) / Math.log(1 + r), 2) + ' months') : S.f('P = B·r / (1 − (1+r)^−n) = ' + money(pay)),
          'Minimum payment model: ' + v.minPct + '% of balance, at least ' + money(v.minFloor) + '.'
        ]
      };
    }
  });

  UC.add({
    id: 'debt-payoff', cat: 'loans', name: 'Debt Snowball vs Avalanche', glyph: 'DSA', charts: true,
    desc: 'Plan multiple debts and compare payoff strategies',
    keywords: 'debt snowball avalanche multiple debts payoff plan',
    inputs: [
      { id: 'debts', label: 'Debts — one per line: name, balance, APR %, minimum payment', type: 'textarea', rows: 6,
        value: 'Credit card, 6500, 24.9, 160\nCar loan, 14000, 7.5, 320\nStudent loan, 22000, 5.2, 240\nStore card, 1200, 29.9, 40' },
      { id: 'extra', label: 'Extra monthly budget (above minimums)', type: 'number', unit: '$', value: 300 },
      { id: 'method', label: 'Strategy', type: 'select', seg: true, options: [['avalanche', 'Avalanche (highest APR)'], ['snowball', 'Snowball (smallest balance)']], value: 'avalanche' }
    ],
    compute(v) {
      const debts = v.debts.split('\n').map((l) => l.split(',').map((s) => s.trim())).filter((p) => p.length >= 4)
        .map((p) => ({ name: p[0], bal: parseFloat(p[1]), apr: parseFloat(p[2]), min: parseFloat(p[3]) })).filter((d) => d.bal > 0 && isFinite(d.apr) && d.min >= 0);
      if (!debts.length) UC.fail('Add at least one debt as: name, balance, APR, minimum');
      const run = (method) => {
        const ds = debts.map((d) => Object.assign({}, d, { paidOff: null, interest: 0 }));
        const budget = M.sum(ds.map((d) => d.min)) + v.extra;
        const hist = ds.map(() => []);
        let month = 0, totalInt = 0;
        while (ds.some((d) => d.bal > 0.005) && month < 600) {
          month++;
          ds.forEach((d) => { if (d.bal > 0) { const it = d.bal * d.apr / 1200; d.bal += it; d.interest += it; totalInt += it; } });
          let left = budget;
          ds.forEach((d) => { if (d.bal > 0) { const p = Math.min(d.min, d.bal); d.bal -= p; left -= p; } });
          const order = ds.filter((d) => d.bal > 0.005).sort((a, b) => (method === 'avalanche' ? b.apr - a.apr : a.bal - b.bal));
          for (const d of order) { if (left <= 0) break; const p = Math.min(left, d.bal); d.bal -= p; left -= p; }
          ds.forEach((d, i) => { if (d.bal <= 0.005 && d.paidOff == null) { d.bal = 0; d.paidOff = month; } hist[i].push(Math.max(0, d.bal)); });
        }
        return { ds, month, totalInt, hist };
      };
      const A = run(v.method), B = run(v.method === 'avalanche' ? 'snowball' : 'avalanche');
      if (A.month >= 600) UC.fail('Budget too small — the debts never get paid off. Increase the extra payment.');
      const labels = M.range(A.month + 1, (i) => 'M' + i);
      const order = A.ds.slice().sort((a, b) => a.paidOff - b.paidOff);
      return {
        results: [
          { label: 'Debt-free in', value: F.months(A.month), primary: true, note: F.date(M.addMonths(M.today(), A.month), { month: 'long', year: 'numeric' }) + ' using ' + v.method },
          { label: 'Total interest', value: A.totalInt, fmt: 'money' },
          { label: 'Total debt', value: M.sum(debts.map((d) => d.bal)), fmt: 'money' },
          { label: 'Monthly budget', value: M.sum(debts.map((d) => d.min)) + v.extra, fmt: 'money' },
          { label: 'vs ' + (v.method === 'avalanche' ? 'snowball' : 'avalanche'), value: B.totalInt - A.totalInt, fmt: 'money', note: (B.totalInt - A.totalInt >= 0 ? 'interest saved' : 'more interest') + ', ' + (B.month - A.month) + ' months difference', tone: B.totalInt - A.totalInt >= 0 ? 'good' : 'bad' }
        ],
        charts: [
          { type: 'area', title: 'Balances by debt', wide: true, stacked: true, labels: ['M0'].concat(labels.slice(1)), series: A.ds.map((d, i) => ({ label: d.name, data: [debts[i].bal].concat(A.hist[i]), fill: true })), fmt: 'money' },
          { type: 'bar', title: 'Interest paid per debt', labels: A.ds.map((d) => d.name), series: [{ label: v.method, data: A.ds.map((d) => d.interest) }, { label: v.method === 'avalanche' ? 'snowball' : 'avalanche', data: B.ds.map((d) => d.interest), color: UC.color(4) }], fmt: 'money' }
        ],
        tables: [{ title: 'Payoff order', cols: ['Order', 'Debt', 'Balance', 'APR', 'Minimum', 'Paid off', 'Interest'], fmts: ['int', 'text', 'money', 'pct', 'money', 'text', 'money'],
          rows: order.map((d, i) => [i + 1, d.name, debts.find((x) => x.name === d.name).bal, d.apr, d.min, F.months(d.paidOff) + ' (' + F.date(M.addMonths(M.today(), d.paidOff), { month: 'short', year: 'numeric' }) + ')', d.interest]) }],
        steps: [
          'Every month, interest is added to each debt and all minimum payments are made.',
          'The leftover budget (' + money(v.extra) + ' + freed-up minimums) goes to the ' + (v.method === 'avalanche' ? 'highest-APR debt (mathematically cheapest)' : 'smallest balance (fastest psychological wins)') + '.',
          'When a debt is cleared, its minimum “rolls over” to the next target — the snowball effect.'
        ]
      };
    }
  });

  UC.add({
    id: 'refinance', cat: 'loans', name: 'Refinance Calculator', glyph: 'RFI', charts: true,
    desc: 'Monthly savings, break-even point & lifetime savings',
    keywords: 'refinance mortgage refi break even closing costs',
    inputs: [
      { type: 'section', label: 'Current loan' },
      { id: 'bal', label: 'Remaining balance', type: 'number', unit: '$', value: 300000 },
      { id: 'rate1', label: 'Current rate', type: 'number', suf: '%', value: 7.25, half: true },
      { id: 'left', label: 'Years remaining', type: 'number', suf: 'yrs', value: 27, half: true },
      { type: 'section', label: 'New loan' },
      { id: 'rate2', label: 'New rate', type: 'number', suf: '%', value: 6.1, half: true },
      { id: 'term2', label: 'New term', type: 'number', suf: 'yrs', value: 30, half: true },
      { id: 'costs', label: 'Closing costs', type: 'number', unit: '$', value: 6000, half: true },
      { id: 'cashOut', label: 'Cash out', type: 'number', unit: '$', value: 0, half: true },
      { id: 'roll', label: 'Roll closing costs into loan', type: 'toggle', value: false }
    ],
    compute(v) {
      const p1 = -M.pmt(v.rate1 / 1200, v.left * 12, v.bal);
      const P2 = v.bal + v.cashOut + (v.roll ? v.costs : 0);
      const p2 = -M.pmt(v.rate2 / 1200, v.term2 * 12, P2);
      const save = p1 - p2;
      const be = save > 0 ? (v.roll ? 0 : v.costs) / save : Infinity;
      const total1 = p1 * v.left * 12, total2 = p2 * v.term2 * 12 + (v.roll ? 0 : v.costs);
      const horizon = Math.max(v.left, v.term2) * 12;
      const labels = M.range(Math.ceil(horizon / 12) + 1, (y) => 'Y' + y);
      const cum = labels.map((_, y) => { const m = y * 12; return Math.min(m, v.left * 12) * p1 - (Math.min(m, v.term2 * 12) * p2 + (v.roll ? 0 : v.costs)); });
      return {
        results: [
          { label: 'Monthly savings', value: save, fmt: 'money', primary: true, tone: save >= 0 ? 'good' : 'bad', note: money(p1) + ' → ' + money(p2) },
          { label: 'Break-even', value: isFinite(be) ? F.months(Math.ceil(be)) : 'Never', note: 'to recover closing costs' },
          { label: 'Lifetime savings', value: total1 - total2 + v.cashOut, fmt: 'money', tone: total1 - total2 + v.cashOut >= 0 ? 'good' : 'bad', note: v.cashOut ? 'incl. cash received' : '' },
          { label: 'New loan amount', value: P2, fmt: 'money' },
          { label: 'Remaining interest — current', value: total1 - v.bal, fmt: 'money' },
          { label: 'Total interest — new', value: p2 * v.term2 * 12 - P2, fmt: 'money' }
        ],
        charts: [{ type: 'area', title: 'Cumulative savings from refinancing', wide: true, labels, series: [{ label: 'Net savings', data: cum, color: UC.color(1) }], fmt: 'money', beginAtZero: false }],
        steps: [
          'Current payment = PMT(' + v.rate1 + '%/12, ' + v.left * 12 + ', ' + money(v.bal) + ') = <b>' + money(p1) + '</b>',
          'New payment = PMT(' + v.rate2 + '%/12, ' + v.term2 * 12 + ', ' + money(P2) + ') = <b>' + money(p2) + '</b>',
          'Break-even = closing costs ÷ monthly savings = ' + money(v.roll ? 0 : v.costs) + ' ÷ ' + money(save) + ' = <b>' + (isFinite(be) ? F.num(be, 1) + ' months' : 'never') + '</b>',
          S.note('A longer new term can lower the payment but raise lifetime interest — watch the lifetime figure, not just the monthly one.')
        ]
      };
    }
  });

  UC.add({
    id: 'loan-compare', cat: 'loans', name: 'Loan Comparison', glyph: 'A|B', charts: true,
    desc: 'Compare two loan offers side by side',
    keywords: 'compare loans offers which loan is better',
    inputs: [
      { id: 'P', label: 'Loan amount', type: 'number', unit: '$', value: 200000 },
      { type: 'section', label: 'Offer A' },
      { id: 'r1', label: 'Rate', type: 'number', suf: '%', value: 7.2, third: true },
      { id: 'y1', label: 'Term', type: 'number', suf: 'yrs', value: 20, third: true },
      { id: 'f1', label: 'Fees', type: 'number', unit: '$', value: 1500, third: true },
      { type: 'section', label: 'Offer B' },
      { id: 'r2', label: 'Rate', type: 'number', suf: '%', value: 6.8, third: true },
      { id: 'y2', label: 'Term', type: 'number', suf: 'yrs', value: 25, third: true },
      { id: 'f2', label: 'Fees', type: 'number', unit: '$', value: 4000, third: true }
    ],
    compute(v) {
      const calc = (r, y, f) => { const p = -M.pmt(r / 1200, y * 12, v.P); const tot = p * y * 12 + f; const apr = M.rate(y * 12, -p, v.P - f) * 1200; return { p, tot, int: tot - v.P - f, apr }; };
      const A = calc(v.r1, v.y1, v.f1), B = calc(v.r2, v.y2, v.f2);
      const better = A.tot <= B.tot ? 'A' : 'B';
      const n = Math.max(v.y1, v.y2);
      const bal = (r, y) => M.range(n + 1, (k) => (k >= y ? 0 : M.pv(r / 1200, (y - k) * 12, M.pmt(r / 1200, y * 12, v.P))));
      return {
        results: [
          { label: 'Cheaper overall', value: 'Offer ' + better, primary: true, note: 'saves ' + money(Math.abs(A.tot - B.tot)) + ' in total cost' },
          { label: 'A — monthly', value: A.p, fmt: 'money' }, { label: 'B — monthly', value: B.p, fmt: 'money' },
          { label: 'A — total cost', value: A.tot, fmt: 'money' }, { label: 'B — total cost', value: B.tot, fmt: 'money' },
          { label: 'A — effective APR', value: A.apr, fmt: 'pct:3' }, { label: 'B — effective APR', value: B.apr, fmt: 'pct:3' }
        ],
        charts: [
          { type: 'bar', title: 'Cost comparison', labels: ['Monthly ×100', 'Interest', 'Fees', 'Total cost'], series: [{ label: 'Offer A', data: [A.p * 100, A.int, v.f1, A.tot] }, { label: 'Offer B', data: [B.p * 100, B.int, v.f2, B.tot], color: UC.color(2) }], fmt: 'money' },
          { type: 'line', title: 'Balance over time', labels: M.range(n + 1, (k) => 'Y' + k), series: [{ label: 'Offer A', data: bal(v.r1, v.y1) }, { label: 'Offer B', data: bal(v.r2, v.y2), color: UC.color(2) }], fmt: 'money' }
        ],
        steps: ['Effective APR folds fees into the rate: solve for r where PV of payments = amount − fees.', 'Offer A APR ' + F.pct(A.apr, 3) + ' vs Offer B ' + F.pct(B.apr, 3) + '.']
      };
    }
  });

  UC.add({
    id: 'affordability', cat: 'loans', name: 'Home Affordability', glyph: 'AFF', charts: true,
    desc: 'How much house can you afford (28/36 rule)',
    keywords: 'how much house can i afford dti debt to income',
    inputs: [
      { id: 'income', label: 'Annual gross income', type: 'number', unit: '$', value: 120000, slider: [10000, 1000000, 1000] },
      { id: 'debts', label: 'Monthly debt payments', type: 'number', unit: '$', value: 600 },
      { id: 'down', label: 'Down payment saved', type: 'number', unit: '$', value: 80000 },
      { id: 'rate', label: 'Mortgage rate', type: 'number', suf: '%', value: 6.75, half: true },
      { id: 'years', label: 'Term', type: 'number', suf: 'yrs', value: 30, half: true },
      { id: 'taxIns', label: 'Tax + insurance', type: 'number', suf: '%/yr of price', value: 1.5, half: true },
      { id: 'front', label: 'Front-end DTI', type: 'number', suf: '%', value: 28, third: true },
      { id: 'back', label: 'Back-end DTI', type: 'number', suf: '%', value: 36, third: true }
    ],
    compute(v) {
      const mi = v.income / 12;
      const maxHousing = Math.min(mi * v.front / 100, mi * v.back / 100 - v.debts);
      const r = v.rate / 1200, n = v.years * 12;
      const f = (-M.pmt(r, n, 1));
      const price = (maxHousing + v.down * f) / (v.taxIns / 1200 + f);
      const loan = Math.max(0, price - v.down);
      const prices = [0.6, 0.8, 1, 1.2, 1.4].map((k) => price * k);
      return {
        results: [
          { label: 'You can afford up to', value: Math.max(0, price), fmt: 'money0', primary: true, note: 'home price' },
          { label: 'Max monthly housing', value: maxHousing, fmt: 'money' },
          { label: 'Loan amount', value: loan, fmt: 'money0' },
          { label: 'Principal & interest', value: loan * f, fmt: 'money' },
          { label: 'Tax & insurance', value: price * v.taxIns / 1200, fmt: 'money' },
          { label: 'Down payment %', value: v.down / price * 100, fmt: 'pct:1' }
        ],
        charts: [{ type: 'bar', title: 'Total DTI at different prices', labels: prices.map((p) => F.moneyShort(p)),
          series: [{ label: 'Back-end DTI %', data: prices.map((p) => ((Math.max(0, p - v.down) * f + p * v.taxIns / 1200 + v.debts) / mi) * 100), colors: prices.map((p, i) => (i <= 2 ? UC.color(1) : UC.color(3))) }], fmt: 'pct' }],
        steps: [
          'Front-end limit: ' + v.front + '% × ' + money(mi) + ' = ' + money(mi * v.front / 100),
          'Back-end limit: ' + v.back + '% × ' + money(mi) + ' − debts ' + money(v.debts) + ' = ' + money(mi * v.back / 100 - v.debts),
          'Housing budget = the lower of the two = <b>' + money(maxHousing) + '</b>',
          'Solve price: price × ' + v.taxIns + '%/12 + (price − down) × ' + F.num(f, 6) + ' = budget → <b>' + money(price) + '</b>'
        ]
      };
    }
  });

  UC.add({
    id: 'rent-vs-buy', cat: 'loans', name: 'Rent vs Buy', glyph: 'RvB', charts: true,
    desc: 'Net-worth comparison of renting and buying over time',
    keywords: 'rent or buy home renting buying comparison',
    inputs: [
      { id: 'price', label: 'Home price', type: 'number', unit: '$', value: 500000 },
      { id: 'down', label: 'Down payment', type: 'number', suf: '%', value: 20, half: true },
      { id: 'rate', label: 'Mortgage rate', type: 'number', suf: '%', value: 6.5, half: true },
      { id: 'years', label: 'Mortgage term', type: 'number', suf: 'yrs', value: 30, half: true },
      { id: 'horizon', label: 'Compare over', type: 'number', suf: 'yrs', value: 15, half: true },
      { id: 'own', label: 'Ownership costs (tax, upkeep, ins.)', type: 'number', suf: '%/yr', value: 2.5, half: true },
      { id: 'appr', label: 'Home appreciation', type: 'number', suf: '%/yr', value: 3.5, half: true },
      { id: 'buyCost', label: 'Buying closing costs', type: 'number', suf: '%', value: 3, half: true },
      { id: 'sellCost', label: 'Selling costs', type: 'number', suf: '%', value: 6, half: true },
      { type: 'section', label: 'Renting' },
      { id: 'rent', label: 'Monthly rent', type: 'number', unit: '$', value: 2400, half: true },
      { id: 'rentInc', label: 'Rent increase', type: 'number', suf: '%/yr', value: 3.5, half: true },
      { id: 'inv', label: 'Investment return on savings', type: 'number', suf: '%/yr', value: 7 }
    ],
    compute(v) {
      const loan = v.price * (1 - v.down / 100), r = v.rate / 1200, pmt = -M.pmt(r, v.years * 12, loan);
      let bal = loan, home = v.price, rent = v.rent, port = v.price * v.down / 100 + v.price * v.buyCost / 100;
      const buyNW = [v.price - loan - v.price * v.sellCost / 100], rentNW = [port];
      let totalRent = 0, totalOwn = 0;
      for (let y = 1; y <= v.horizon; y++) {
        let ownCash = 0;
        for (let mth = 0; mth < 12; mth++) {
          const it = bal * r; const pp = bal > 0 ? Math.min(pmt - it, bal) : 0; bal = Math.max(0, bal - pp);
          const ownM = (bal > 0 || pp > 0 ? pp + it : 0) + home * v.own / 1200;
          ownCash += ownM;
          const diff = ownM - rent;
          port = port * (1 + v.inv / 1200) + diff;
          totalRent += rent;
        }
        totalOwn += ownCash;
        home *= 1 + v.appr / 100;
        rent *= 1 + v.rentInc / 100;
        buyNW.push(home * (1 - v.sellCost / 100) - bal);
        rentNW.push(port);
      }
      const diff = buyNW[v.horizon] - rentNW[v.horizon];
      const crossIdx = buyNW.findIndex((b, i) => i > 0 && b > rentNW[i]);
      return {
        results: [
          { label: diff >= 0 ? 'Buying wins by' : 'Renting wins by', value: Math.abs(diff), fmt: 'money0', primary: true, note: 'net worth after ' + v.horizon + ' years', tone: diff >= 0 ? 'good' : 'warn' },
          { label: 'Net worth — buying', value: buyNW[v.horizon], fmt: 'money0' },
          { label: 'Net worth — renting', value: rentNW[v.horizon], fmt: 'money0' },
          { label: 'Buying breaks even', value: crossIdx > 0 ? 'Year ' + crossIdx : 'Not within horizon' },
          { label: 'Monthly mortgage (P&I)', value: pmt, fmt: 'money' },
          { label: 'Total rent paid', value: totalRent, fmt: 'money0' }
        ],
        charts: [{ type: 'line', title: 'Net worth: buy vs rent', wide: true, labels: buyNW.map((_, i) => 'Y' + i),
          series: [{ label: 'Buy (home equity after selling costs)', data: buyNW, fill: true }, { label: 'Rent (invested savings)', data: rentNW, color: UC.color(2), fill: true }], fmt: 'money' }],
        steps: [
          'Buyer: pays mortgage + ownership costs; net worth = home value × (1 − selling costs) − loan balance.',
          'Renter: invests the down payment & closing costs, plus every month’s difference between owning and renting costs, at ' + v.inv + '%/yr.',
          S.note('A simplified model that ignores taxes and mortgage-interest deductions.')
        ]
      };
    }
  });

  UC.add({
    id: 'apr', cat: 'loans', name: 'APR Calculator', glyph: 'APR',
    desc: 'True annual cost of a loan including fees',
    keywords: 'apr annual percentage rate fees true cost',
    inputs: [
      { id: 'P', label: 'Loan amount', type: 'number', unit: '$', value: 100000 },
      { id: 'rate', label: 'Nominal rate', type: 'number', suf: '%', value: 7, half: true },
      { id: 'years', label: 'Term', type: 'number', suf: 'yrs', value: 10, half: true },
      { id: 'fees', label: 'Upfront fees (financed or paid)', type: 'number', unit: '$', value: 2500 }
    ],
    compute(v) {
      const n = v.years * 12, p = -M.pmt(v.rate / 1200, n, v.P);
      const apr = M.rate(n, -p, v.P - v.fees) * 1200;
      const ear = (Math.pow(1 + apr / 1200, 12) - 1) * 100;
      return {
        results: [
          { label: 'Real APR', value: apr, fmt: 'pct:3', primary: true, note: 'vs nominal ' + v.rate + '%' },
          { label: 'Monthly payment', value: p, fmt: 'money' },
          { label: 'Effective annual rate', value: ear, fmt: 'pct:3' },
          { label: 'Total interest + fees', value: p * n - v.P + v.fees, fmt: 'money' }
        ],
        steps: ['Payment on the full amount: ' + money(p), 'You effectively receive ' + money(v.P - v.fees) + ' after fees.', 'Solve r such that PV(r, ' + n + ', ' + money(p) + ') = ' + money(v.P - v.fees) + ' → r = ' + F.num(apr / 12, 5) + '%/mo → APR <b>' + F.pct(apr, 3) + '</b>']
      };
    }
  });

  UC.add({
    id: 'balloon', cat: 'loans', name: 'Balloon & Interest-Only Loan', glyph: 'BAL', charts: true,
    desc: 'Payments and the balloon due at the end',
    keywords: 'balloon payment interest only loan',
    inputs: [
      { id: 'P', label: 'Loan amount', type: 'number', unit: '$', value: 250000 },
      { id: 'rate', label: 'Rate', type: 'number', suf: '%', value: 7, half: true },
      { id: 'amort', label: 'Amortization period', type: 'number', suf: 'yrs', value: 30, half: true },
      { id: 'balloonY', label: 'Balloon due after', type: 'number', suf: 'yrs', value: 7, half: true },
      { id: 'io', label: 'Interest-only', type: 'toggle', value: false }
    ],
    compute(v) {
      const r = v.rate / 1200, n = v.balloonY * 12;
      const p = v.io ? v.P * r : -M.pmt(r, v.amort * 12, v.P);
      const balloon = v.io ? v.P : -M.fv(r, n, -p, v.P) * -1;
      const bl = M.range(v.balloonY + 1, (y) => (v.io ? v.P : M.fv(r, y * 12, -p, v.P) * -1));
      return {
        results: [
          { label: 'Monthly payment', value: p, fmt: 'money', primary: true },
          { label: 'Balloon payment due', value: Math.abs(balloon), fmt: 'money', tone: 'warn', note: 'after ' + v.balloonY + ' years' },
          { label: 'Total paid before balloon', value: p * n, fmt: 'money' },
          { label: 'Interest paid', value: p * n - (v.P - Math.abs(balloon)), fmt: 'money' }
        ],
        charts: [{ type: 'area', title: 'Balance until balloon', labels: bl.map((_, i) => 'Y' + i), series: [{ label: 'Balance', data: bl.map(Math.abs) }], fmt: 'money' }],
        steps: [v.io ? 'Interest-only payment = P × r = ' + money(p) : 'Payment amortized over ' + v.amort + ' yrs = ' + money(p), 'Balance after ' + n + ' payments = FV = <b>' + money(Math.abs(balloon)) + '</b>']
      };
    }
  });

  UC.add({
    id: 'ltv', cat: 'loans', name: 'Loan-to-Value & Home Equity', glyph: 'LTV',
    desc: 'LTV, CLTV and borrowable equity',
    keywords: 'ltv cltv home equity heloc',
    inputs: [
      { id: 'value', label: 'Property value', type: 'number', unit: '$', value: 520000 },
      { id: 'first', label: 'First mortgage balance', type: 'number', unit: '$', value: 310000 },
      { id: 'second', label: 'Other liens / HELOC', type: 'number', unit: '$', value: 0 },
      { id: 'maxCltv', label: 'Lender max CLTV', type: 'number', suf: '%', value: 85 }
    ],
    compute(v) {
      const ltv = v.first / v.value * 100, cltv = (v.first + v.second) / v.value * 100;
      const avail = Math.max(0, v.value * v.maxCltv / 100 - v.first - v.second);
      return {
        results: [
          { label: 'Combined LTV', value: cltv, fmt: 'pct:2', primary: true, tone: cltv <= 80 ? 'good' : cltv <= 95 ? 'warn' : 'bad' },
          { label: 'LTV (first mortgage)', value: ltv, fmt: 'pct:2' },
          { label: 'Home equity', value: v.value - v.first - v.second, fmt: 'money' },
          { label: 'Borrowable equity', value: avail, fmt: 'money', note: 'at ' + v.maxCltv + '% CLTV' }
        ],
        html: UC.breakdown([{ label: 'First mortgage', value: v.first }, { label: 'Other liens', value: v.second }, { label: 'Equity', value: v.value - v.first - v.second }])
      };
    }
  });
})(window.UC);
