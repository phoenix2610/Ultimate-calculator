(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const money = (x) => F.money(x);

  const PRESETS = {
    us_single: { name: 'United States — federal, single (2025)', ded: 15750, br: [[11925, 10], [48475, 12], [103350, 22], [197300, 24], [250525, 32], [626350, 35], [Infinity, 37]] },
    us_mfj: { name: 'United States — federal, married jointly (2025)', ded: 31500, br: [[23850, 10], [96950, 12], [206700, 22], [394600, 24], [501050, 32], [751600, 35], [Infinity, 37]] },
    us_hoh: { name: 'United States — federal, head of household (2025)', ded: 23625, br: [[17000, 10], [64850, 12], [103350, 22], [197300, 24], [250500, 32], [626350, 35], [Infinity, 37]] },
    in_new: { name: 'India — new regime (FY 2025-26)', ded: 75000, cess: 4, rebate: { upto: 1200000, max: 60000 }, br: [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]] },
    in_old: { name: 'India — old regime (below 60)', ded: 50000, cess: 4, rebate: { upto: 500000, max: 12500 }, br: [[250000, 0], [500000, 5], [1000000, 20], [Infinity, 30]] },
    uk: { name: 'United Kingdom — England (2025/26)', ded: 0, uk: true, br: [[12570, 0], [50270, 20], [125140, 40], [Infinity, 45]] },
    custom: { name: 'Custom brackets', ded: 0, br: [] }
  };

  function taxFromBrackets(income, br) {
    let tax = 0, prev = 0; const parts = [];
    for (const [cap, rate] of br) {
      if (income <= prev) break;
      const amt = Math.min(income, cap) - prev;
      const t = amt * rate / 100;
      tax += t; parts.push({ from: prev, to: Math.min(income, cap), cap, rate, amt, t });
      prev = cap;
    }
    return { tax, parts };
  }

  UC.add({
    id: 'income-tax', cat: 'tax', name: 'Income Tax Calculator', glyph: 'TAX', popular: true, charts: true,
    desc: 'Progressive tax with US, India, UK presets or your own brackets',
    keywords: 'income tax bracket federal india new regime old regime uk paye marginal effective rate',
    related: ['salary', 'paycheck', 'gst'],
    inputs: [
      { id: 'preset', label: 'Tax system', type: 'select', options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].name]), value: 'us_single' },
      { id: 'income', label: 'Annual gross income', type: 'number', unit: '$', value: 95000, slider: [0, 1000000, 1000] },
      { id: 'deduct', label: 'Other deductions / exemptions', type: 'number', unit: '$', value: 0, optional: true },
      { id: 'useStd', label: 'Apply standard deduction / allowance', type: 'toggle', value: true, show: (v) => v.preset !== 'custom' },
      { id: 'brackets', label: 'Brackets — up to amount, rate % (use 0 for “and above”)', type: 'textarea', rows: 5, value: '10000, 0\n40000, 10\n100000, 20\n0, 30', show: (v) => v.preset === 'custom' },
      { id: 'customDed', label: 'Standard deduction', type: 'number', unit: '$', value: 0, show: (v) => v.preset === 'custom', optional: true }
    ],
    compute(v) {
      const P = PRESETS[v.preset];
      let br = P.br, ded = v.preset === 'custom' ? (v.customDed || 0) : (v.useStd ? P.ded : 0);
      if (v.preset === 'custom') br = v.brackets.split('\n').map(M.nums).filter((x) => x.length >= 2).map(([c, r]) => [c > 0 ? c : Infinity, r]);
      if (!br.length) UC.fail('Enter at least one bracket.');
      if (P.uk) {
        const pa = Math.max(0, 12570 - Math.max(0, v.income - 100000) / 2);
        br = [[pa, 0], [pa + 37700, 20], [125140, 40], [Infinity, 45]];
      }
      const taxable = Math.max(0, v.income - ded - (v.deduct || 0));
      const r = taxFromBrackets(taxable, br);
      let tax = r.tax, rebate = 0, relief = 0, cess = 0;
      const steps = ['Taxable income = ' + money(v.income) + ' − deductions ' + money(ded + (v.deduct || 0)) + ' = <b>' + money(taxable) + '</b>'];
      r.parts.forEach((p) => steps.push(money(p.from) + ' – ' + (isFinite(p.cap) ? money(p.cap) : '∞') + ' at ' + p.rate + '%: ' + money(p.amt) + ' × ' + p.rate + '% = <b>' + money(p.t) + '</b>'));
      if (P.rebate) {
        if (taxable <= P.rebate.upto) { rebate = Math.min(tax, P.rebate.max); steps.push('Section 87A rebate (taxable ≤ ' + money(P.rebate.upto) + '): −' + money(rebate)); }
        else if (v.preset === 'in_new') { const excess = taxable - P.rebate.upto; if (tax > excess) { relief = tax - excess; steps.push('Marginal relief: tax limited to income above ' + money(P.rebate.upto) + ' → −' + money(relief)); } }
      }
      tax -= rebate + relief;
      if (P.cess) { cess = tax * P.cess / 100; steps.push('Health & education cess ' + P.cess + '% = ' + money(cess)); tax += cess; }
      const marginal = (r.parts.length ? r.parts[r.parts.length - 1].rate : 0) * (P.cess ? 1 + P.cess / 100 : 1);
      return {
        results: [
          { label: 'Total income tax', value: tax, fmt: 'money', primary: true, note: 'take-home ' + money(v.income - tax) + ' / yr' },
          { label: 'Effective rate', value: v.income ? tax / v.income * 100 : 0, fmt: 'pct:2' },
          { label: 'Marginal rate', value: marginal, fmt: 'pct:2' },
          { label: 'Taxable income', value: taxable, fmt: 'money' },
          { label: 'Monthly take-home', value: (v.income - tax) / 12, fmt: 'money' },
          rebate ? { label: 'Rebate applied', value: rebate, fmt: 'money', tone: 'good' } : null
        ].filter(Boolean),
        charts: [
          { type: 'bar', title: 'Tax by bracket', labels: r.parts.map((p) => p.rate + '%'), series: [{ label: 'Income in bracket', data: r.parts.map((p) => p.amt), color: UC.color(7) }, { label: 'Tax', data: r.parts.map((p) => p.t), color: UC.color(3) }], fmt: 'money' },
          { type: 'doughnut', title: 'Where your income goes', labels: ['Take-home', 'Income tax'], series: [{ data: [Math.max(0, v.income - tax), tax], colors: [UC.color(1), UC.color(3)] }], fmt: 'money' },
          { type: 'line', title: 'Effective vs marginal rate by income', wide: true, xLinear: true, xFmt: 'money', xTitle: 'Gross income', labels: null,
            series: (() => { const xs = M.range(60, (i) => (i + 1) * Math.max(v.income, 50000) * 2.5 / 60); const eff = xs.map((x) => { const t = Math.max(0, x - ded - (v.deduct || 0)); let tt = taxFromBrackets(t, br).tax; if (P.rebate && t <= P.rebate.upto) tt -= Math.min(tt, P.rebate.max); if (P.cess) tt *= 1 + P.cess / 100; return { x, y: tt / x * 100 }; }); return [{ label: 'Effective rate', data: eff, fill: true }, { label: 'You', data: [{ x: v.income, y: v.income ? tax / v.income * 100 : 0 }], type: 'scatter', color: UC.color(3), radius: 6 }]; })(), fmt: 'pct' }
        ],
        steps,
        note: 'Estimates for planning only — excludes state/local taxes, credits, surcharges and social-security contributions. Always confirm with official guidance.'
      };
    },
    about: '<p>Progressive systems tax each slice of income at its own rate — moving into a higher bracket only affects the income <i>above</i> that threshold. Your <b>effective rate</b> (total tax ÷ income) is therefore always below your <b>marginal rate</b> (the rate on your next unit of income).</p>'
  });

  UC.add({
    id: 'salary', cat: 'tax', name: 'Salary Converter', glyph: 'SAL', popular: true, charts: true,
    desc: 'Hourly ↔ daily ↔ weekly ↔ monthly ↔ annual pay',
    keywords: 'salary hourly wage annual monthly weekly biweekly converter pay',
    inputs: [
      { id: 'amt', label: 'Pay amount', type: 'number', unit: '$', value: 35 },
      { id: 'per', label: 'Per', type: 'select', seg: true, options: [['hour', 'Hour'], ['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year']], value: 'hour' },
      { id: 'hpd', label: 'Hours per day', type: 'number', value: 8, third: true },
      { id: 'dpw', label: 'Days per week', type: 'number', value: 5, third: true },
      { id: 'hol', label: 'Paid leave + holidays', type: 'number', suf: 'days', value: 0, third: true, note: 'Unpaid days off reduce annual pay' }
    ],
    compute(v) {
      const days = 52 * v.dpw - v.hol, hours = days * v.hpd;
      const yearly = { hour: v.amt * hours, day: v.amt * days, week: v.amt * 52 * (days / (52 * v.dpw)), month: v.amt * 12, year: v.amt }[v.per];
      const rows = [['Hourly', yearly / hours], ['Daily', yearly / days], ['Weekly', yearly / 52], ['Bi-weekly', yearly / 26], ['Semi-monthly', yearly / 24], ['Monthly', yearly / 12], ['Quarterly', yearly / 4], ['Annual', yearly]];
      return {
        results: [{ label: 'Annual salary', value: yearly, fmt: 'money', primary: true, note: F.int(hours) + ' working hours per year' }].concat(rows.slice(0, 7).map((r) => ({ label: r[0], value: r[1], fmt: 'money' }))),
        charts: [{ type: 'bar', title: 'Pay by period', labels: rows.slice(0, 7).map((r) => r[0]), series: [{ label: 'Pay', data: rows.slice(0, 7).map((r) => r[1]) }], fmt: 'money', options: { scales: { y: { type: 'logarithmic' } } } }]
      };
    }
  });

  UC.add({
    id: 'paycheck', cat: 'tax', name: 'Hourly Paycheck & Overtime', glyph: 'PAY',
    desc: 'Gross and net pay with overtime and deductions',
    keywords: 'paycheck hourly overtime time and a half net pay deductions',
    inputs: [
      { id: 'rate', label: 'Hourly rate', type: 'number', unit: '$', value: 28 },
      { id: 'hours', label: 'Regular hours', type: 'number', value: 40, half: true },
      { id: 'ot', label: 'Overtime hours', type: 'number', value: 6, half: true },
      { id: 'mult', label: 'Overtime multiplier', type: 'number', suf: '×', value: 1.5, half: true },
      { id: 'per', label: 'Pay period', type: 'select', options: [[52, 'Weekly'], [26, 'Bi-weekly'], [24, 'Semi-monthly'], [12, 'Monthly']], value: 52, half: true },
      { id: 'tax', label: 'Estimated tax withholding', type: 'number', suf: '%', value: 18, half: true },
      { id: 'other', label: 'Other deductions per check', type: 'number', unit: '$', value: 45, half: true }
    ],
    compute(v) {
      const reg = v.rate * v.hours, otp = v.rate * v.mult * v.ot, gross = reg + otp, tax = gross * v.tax / 100, net = gross - tax - v.other;
      return {
        results: [{ label: 'Net pay', value: net, fmt: 'money', primary: true, note: 'gross ' + money(gross) }, { label: 'Regular pay', value: reg, fmt: 'money' }, { label: 'Overtime pay', value: otp, fmt: 'money' }, { label: 'Tax withheld', value: tax, fmt: 'money' }, { label: 'Annual gross', value: gross * v.per, fmt: 'money' }, { label: 'Annual net', value: net * v.per, fmt: 'money' }],
        html: UC.breakdown([{ label: 'Take-home', value: net, color: UC.color(1) }, { label: 'Tax', value: tax, color: UC.color(3) }, { label: 'Other deductions', value: v.other, color: UC.color(8) }])
      };
    }
  });

  UC.add({
    id: 'gst', cat: 'tax', name: 'GST / VAT Calculator', glyph: 'GST', popular: true,
    desc: 'Add or remove GST/VAT, with CGST/SGST split',
    keywords: 'gst vat value added tax inclusive exclusive cgst sgst igst',
    inputs: [
      { id: 'amt', label: 'Amount', type: 'number', unit: '$', value: 1000 },
      { id: 'rate', label: 'Rate', type: 'select', seg: true, options: [[5, '5%'], [12, '12%'], [18, '18%'], [20, '20%'], [28, '28%'], ['c', 'Custom']], value: 18 },
      { id: 'custom', label: 'Custom rate', type: 'number', suf: '%', value: 7.5, show: (v) => v.rate === 'c' },
      { id: 'mode', label: 'Amount is', type: 'select', seg: true, options: [['add', 'Before tax (add)'], ['remove', 'Tax-inclusive (remove)']], value: 'add' }
    ],
    compute(v) {
      const r = (v.rate === 'c' ? v.custom : v.rate) / 100;
      const net = v.mode === 'add' ? v.amt : v.amt / (1 + r), tax = net * r, gross = net + tax;
      return {
        results: [{ label: v.mode === 'add' ? 'Total incl. tax' : 'Net amount (excl. tax)', value: v.mode === 'add' ? gross : net, fmt: 'money', primary: true }, { label: 'Tax amount', value: tax, fmt: 'money' }, { label: 'CGST (half)', value: tax / 2, fmt: 'money' }, { label: 'SGST (half)', value: tax / 2, fmt: 'money' }, { label: 'Net', value: net, fmt: 'money' }, { label: 'Gross', value: gross, fmt: 'money' }],
        steps: [v.mode === 'add' ? S.f('Tax = net × rate = ' + money(net) + ' × ' + r * 100 + '%') : S.f('Net = gross ÷ (1 + rate) = ' + money(v.amt) + ' ÷ ' + (1 + r))]
      };
    }
  });

  UC.add({
    id: 'sales-tax', cat: 'tax', name: 'Sales Tax Calculator', glyph: 'STX',
    desc: 'Add sales tax or back it out of a total',
    keywords: 'sales tax state local reverse',
    inputs: [
      { id: 'amt', label: 'Amount', type: 'number', unit: '$', value: 89.99 },
      { id: 'state', label: 'State rate', type: 'number', suf: '%', value: 6.25, half: true },
      { id: 'local', label: 'Local rate', type: 'number', suf: '%', value: 2, half: true },
      { id: 'mode', label: 'Amount is', type: 'select', seg: true, options: [['pre', 'Pre-tax'], ['post', 'Total incl. tax']], value: 'pre' }
    ],
    compute(v) {
      const r = (v.state + v.local) / 100, pre = v.mode === 'pre' ? v.amt : v.amt / (1 + r);
      return { results: [{ label: v.mode === 'pre' ? 'Total with tax' : 'Pre-tax price', value: v.mode === 'pre' ? pre * (1 + r) : pre, fmt: 'money', primary: true }, { label: 'Sales tax', value: pre * r, fmt: 'money' }, { label: 'Combined rate', value: r * 100, fmt: 'pct:3' }] };
    }
  });

  UC.add({
    id: 'capital-gains', cat: 'tax', name: 'Capital Gains Tax', glyph: 'CGT',
    desc: 'Short- vs long-term gains tax estimate',
    keywords: 'capital gains tax short term long term stocks property',
    inputs: [
      { id: 'buy', label: 'Purchase price (incl. costs)', type: 'number', unit: '$', value: 40000 },
      { id: 'sell', label: 'Sale price (net of costs)', type: 'number', unit: '$', value: 65000 },
      { id: 'term', label: 'Holding period', type: 'select', seg: true, options: [['long', 'Long-term'], ['short', 'Short-term']], value: 'long' },
      { id: 'lt', label: 'Long-term rate', type: 'number', suf: '%', value: 15, half: true },
      { id: 'st', label: 'Short-term (ordinary) rate', type: 'number', suf: '%', value: 24, half: true },
      { id: 'exempt', label: 'Exemption / allowance', type: 'number', unit: '$', value: 0, optional: true }
    ],
    compute(v) {
      const gain = v.sell - v.buy, taxable = Math.max(0, gain - (v.exempt || 0));
      const rate = v.term === 'long' ? v.lt : v.st, tax = taxable * rate / 100;
      const alt = taxable * (v.term === 'long' ? v.st : v.lt) / 100;
      return { results: [{ label: 'Tax due', value: tax, fmt: 'money', primary: true }, { label: 'Capital gain', value: gain, fmt: 'money', tone: gain >= 0 ? 'good' : 'bad' }, { label: 'After-tax profit', value: gain - tax, fmt: 'money' }, { label: v.term === 'long' ? 'Saved vs short-term' : 'Extra vs long-term', value: Math.abs(alt - tax), fmt: 'money' }] };
    }
  });

  UC.add({
    id: 'tax-equiv-yield', cat: 'tax', name: 'Tax-Equivalent Yield', glyph: 'TEY',
    desc: 'Compare tax-free and taxable investment yields',
    keywords: 'tax equivalent yield municipal bond tax free',
    inputs: [
      { id: 'y', label: 'Tax-free yield', type: 'number', suf: '%', value: 3.4 },
      { id: 't', label: 'Your marginal tax rate', type: 'number', suf: '%', value: 32 }
    ],
    compute(v) {
      return { results: [{ label: 'Tax-equivalent yield', value: v.y / (1 - v.t / 100), fmt: 'pct:3', primary: true, note: 'a taxable investment must beat this' }], steps: [S.f('TEY = tax-free yield ÷ (1 − tax rate) = ' + v.y + '% ÷ ' + (1 - v.t / 100))] };
    }
  });

  UC.add({
    id: 'self-employment', cat: 'tax', name: 'Self-Employment Tax (US)', glyph: 'SE',
    desc: 'Social Security + Medicare on net self-employment income',
    keywords: 'self employment tax 1099 social security medicare freelancer us',
    inputs: [{ id: 'net', label: 'Net self-employment earnings', type: 'number', unit: '$', value: 85000 }],
    compute(v) {
      const base = v.net * 0.9235, ss = Math.min(base, 176100) * 0.124, med = base * 0.029, add = Math.max(0, base - 200000) * 0.009;
      const total = ss + med + add;
      return { results: [{ label: 'Self-employment tax', value: total, fmt: 'money', primary: true }, { label: 'Social Security (12.4%)', value: ss, fmt: 'money' }, { label: 'Medicare (2.9%)', value: med, fmt: 'money' }, { label: 'Deductible half', value: (ss + med) / 2, fmt: 'money' }], steps: ['Taxable base = 92.35% × ' + money(v.net) + ' = ' + money(base), 'Social Security wage base 2025: $176,100'], note: 'Estimate based on 2025 rates; additional Medicare tax assumes single filer threshold.' };
    }
  });

  UC.add({
    id: 'gratuity', cat: 'tax', name: 'Gratuity Calculator (India)', glyph: 'GRT',
    desc: 'Payment of Gratuity Act formula',
    keywords: 'gratuity india 15/26 employee',
    inputs: [
      { id: 'sal', label: 'Last drawn basic + DA (monthly)', type: 'number', pre: '₹', value: 60000 },
      { id: 'yrs', label: 'Years of service', type: 'number', value: 12 },
      { id: 'covered', label: 'Covered under the Gratuity Act', type: 'toggle', value: true }
    ],
    compute(v) {
      const y = Math.round(v.yrs), g = v.covered ? v.sal * 15 / 26 * y : v.sal * 15 / 30 * Math.floor(v.yrs);
      return { results: [{ label: 'Gratuity', value: Math.min(g, 2000000), fmt: 'num:0', primary: true, note: '₹ — capped at ₹20 lakh tax-free' }], steps: [S.f(v.covered ? 'G = salary × 15/26 × years (rounded)' : 'G = salary × 15/30 × completed years')] };
    }
  });
})(window.UC);
