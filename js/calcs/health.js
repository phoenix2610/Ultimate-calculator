(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;

  const metric = (v) => v.units === 'metric';
  function bodyInputs(opts) {
    opts = opts || {};
    const a = [{ id: 'units', label: 'Units', type: 'select', seg: true, options: [['metric', 'Metric (kg, cm)'], ['imperial', 'Imperial (lb, ft)']], value: 'metric' }];
    if (opts.sex !== false) a.push({ id: 'sex', label: 'Sex', type: 'select', seg: true, options: [['m', 'Male'], ['f', 'Female']], value: 'm', half: opts.age !== false });
    if (opts.age !== false) a.push({ id: 'age', label: 'Age', type: 'number', suf: 'yrs', value: 32, half: opts.sex !== false });
    if (opts.weight !== false) {
      a.push({ id: 'kg', label: 'Weight', type: 'number', suf: 'kg', value: 75, show: metric, slider: [30, 200, 0.5] });
      a.push({ id: 'lb', label: 'Weight', type: 'number', suf: 'lb', value: 165, show: (v) => !metric(v), slider: [66, 440, 1] });
    }
    a.push({ id: 'cm', label: 'Height', type: 'number', suf: 'cm', value: 178, show: metric, slider: [120, 220, 0.5] });
    a.push({ id: 'ft', label: 'Height', type: 'number', suf: 'ft', value: 5, show: (v) => !metric(v), half: true });
    a.push({ id: 'in', label: '+', type: 'number', suf: 'in', value: 10, show: (v) => !metric(v), half: true });
    return a;
  }
  function body(v) {
    const kg = metric(v) ? v.kg : v.lb * 0.45359237;
    const cm = metric(v) ? v.cm : (v.ft * 12 + v.in) * 2.54;
    return { kg, cm, m: cm / 100 };
  }
  const wfmt = (v, kg) => (metric(v) ? F.num(kg, 1) + ' kg' : F.num(kg / 0.45359237, 1) + ' lb');
  UC.health = { bodyInputs, body };

  const ACT = [[1.2, 'Sedentary (little or no exercise)'], [1.375, 'Light (1–3 days/week)'], [1.55, 'Moderate (3–5 days/week)'], [1.725, 'Active (6–7 days/week)'], [1.9, 'Very active (physical job + training)']];
  const bmr = (sex, kg, cm, age) => 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161);

  UC.add({
    id: 'bmi', cat: 'health', name: 'BMI Calculator', glyph: 'BMI', popular: true, charts: true,
    desc: 'Body mass index with healthy weight range',
    keywords: 'bmi body mass index obesity overweight healthy weight',
    related: ['body-fat', 'ideal-weight', 'tdee'],
    inputs: bodyInputs({ sex: false, age: false }),
    compute(v) {
      const b = body(v), bmi = b.kg / (b.m * b.m);
      const cats = [[16, 'Severe thinness', 'bad'], [17, 'Moderate thinness', 'warn'], [18.5, 'Mild thinness', 'warn'], [25, 'Normal', 'good'], [30, 'Overweight', 'warn'], [35, 'Obese class I', 'bad'], [40, 'Obese class II', 'bad'], [Infinity, 'Obese class III', 'bad']];
      const c = cats.find((x) => bmi < x[0]);
      const lo = 18.5 * b.m * b.m, hi = 24.9 * b.m * b.m;
      const prime = bmi / 25, ponderal = b.kg / Math.pow(b.m, 3);
      const hs = M.range(31, (i) => 140 + i * 2.5);
      return {
        results: [
          { label: 'Your BMI', value: bmi, fmt: 'num:1', primary: true, note: c[1], tone: c[2] },
          { label: 'Healthy weight range', value: wfmt(v, lo) + ' – ' + wfmt(v, hi) },
          { label: bmi > 25 ? 'To lose for BMI 25' : bmi < 18.5 ? 'To gain for BMI 18.5' : 'Within healthy range', value: bmi > 25 ? wfmt(v, b.kg - 25 * b.m * b.m) : bmi < 18.5 ? wfmt(v, lo - b.kg) : '✓', tone: 'good' },
          { label: 'BMI Prime', value: prime, fmt: 'num:2' },
          { label: 'Ponderal index', value: ponderal, fmt: 'num:1', note: 'kg/m³' }
        ],
        html: UC.gauge({ value: bmi, min: 12, max: 42, text: F.num(bmi, 1), bands: [{ to: 18.5, color: '#6F9BF2', label: 'Under' }, { to: 25, color: '#4FC39A', label: 'Normal' }, { to: 30, color: '#E3B25C', label: 'Over' }, { to: 35, color: '#E08A5E', label: 'Obese I' }, { to: 42, color: '#E5737F', label: 'Obese II+' }] }),
        charts: [{ type: 'line', title: 'Healthy weight band by height', wide: true, xLinear: true, xTitle: 'Height (cm)', labels: null,
          series: [{ label: 'BMI 25 (upper)', data: hs.map((h) => ({ x: h, y: 25 * Math.pow(h / 100, 2) })), color: UC.color(5) }, { label: 'BMI 18.5 (lower)', data: hs.map((h) => ({ x: h, y: 18.5 * Math.pow(h / 100, 2) })), color: UC.color(2), fill: true, fillTo: '-1' }, { label: 'You', data: [{ x: b.cm, y: b.kg }], type: 'scatter', color: UC.color(3), radius: 7 }], fmt: 'num', yTitle: 'Weight (kg)', beginAtZero: false }],
        steps: [S.f('BMI = weight(kg) ÷ height(m)² = ' + F.num(b.kg, 2) + ' ÷ ' + F.num(b.m, 3) + '² = ' + F.num(bmi, 2))]
      };
    },
    about: '<p>BMI is a quick screening measure, not a diagnosis — it does not distinguish muscle from fat. WHO adult categories: under 18.5 underweight, 18.5–24.9 normal, 25–29.9 overweight, 30+ obese. Some Asian guidelines use 23 and 27.5 as cut-offs.</p>'
  });

  UC.add({
    id: 'bmr', cat: 'health', name: 'BMR Calculator', glyph: 'BMR', charts: true,
    desc: 'Basal metabolic rate by three formulas',
    keywords: 'bmr basal metabolic rate mifflin st jeor harris benedict katch mcardle',
    inputs: bodyInputs().concat([{ id: 'bf', label: 'Body fat % (for Katch-McArdle)', type: 'number', suf: '%', value: 18, optional: true }]),
    compute(v) {
      const b = body(v);
      const mif = bmr(v.sex, b.kg, b.cm, v.age);
      const hb = v.sex === 'm' ? 88.362 + 13.397 * b.kg + 4.799 * b.cm - 5.677 * v.age : 447.593 + 9.247 * b.kg + 3.098 * b.cm - 4.33 * v.age;
      const km = isNaN(v.bf) ? null : 370 + 21.6 * b.kg * (1 - v.bf / 100);
      return {
        results: [{ label: 'BMR (Mifflin-St Jeor)', value: mif, fmt: 'int', primary: true, note: 'kcal/day at complete rest' }, { label: 'Harris-Benedict (revised)', value: hb, fmt: 'int' }, km ? { label: 'Katch-McArdle', value: km, fmt: 'int' } : null].filter(Boolean),
        charts: [{ type: 'bar', title: 'Daily calories by activity level', labels: ACT.map((a) => a[1].split(' (')[0]), series: [{ label: 'kcal/day', data: ACT.map((a) => mif * a[0]) }] }],
        steps: [S.f('Mifflin: 10·kg + 6.25·cm − 5·age ' + (v.sex === 'm' ? '+ 5' : '− 161')), '= 10×' + F.num(b.kg, 1) + ' + 6.25×' + F.num(b.cm, 1) + ' − 5×' + v.age + (v.sex === 'm' ? ' + 5' : ' − 161') + ' = <b>' + F.int(mif) + ' kcal</b>']
      };
    }
  });

  UC.add({
    id: 'tdee', cat: 'health', name: 'Calorie & TDEE Calculator', glyph: 'TDEE', popular: true, charts: true,
    desc: 'Daily calories to maintain, lose or gain weight',
    keywords: 'tdee calories maintenance cut bulk weight loss gain daily calorie needs',
    inputs: bodyInputs().concat([{ id: 'act', label: 'Activity level', type: 'select', options: ACT, value: 1.55 }]),
    compute(v) {
      const b = body(v), base = bmr(v.sex, b.kg, b.cm, v.age), t = base * v.act;
      const goals = [['Extreme loss', -1000], ['Weight loss', -500], ['Mild loss', -250], ['Maintain', 0], ['Mild gain', 250], ['Weight gain', 500]];
      const floor = v.sex === 'm' ? 1500 : 1200;
      return {
        results: [{ label: 'Maintenance calories', value: t, fmt: 'int', primary: true, note: 'kcal/day (TDEE)' }, { label: 'BMR', value: base, fmt: 'int' }].concat(goals.filter((g) => g[1]).map((g) => ({ label: g[0] + ' (' + (g[1] > 0 ? '+' : '') + F.num(g[1] / 7700 * 7, 2) + ' kg/wk)', value: Math.max(floor, t + g[1]), fmt: 'int', tone: t + g[1] < floor ? 'warn' : undefined }))),
        charts: [{ type: 'bar', title: 'Calorie targets', labels: goals.map((g) => g[0]), series: [{ label: 'kcal/day', data: goals.map((g) => t + g[1]), colors: goals.map((g) => (g[1] < 0 ? UC.color(2) : g[1] > 0 ? UC.color(5) : UC.color(0))) }], legend: false }],
        steps: ['BMR (Mifflin-St Jeor) = ' + F.int(base) + ' kcal', 'TDEE = BMR × activity factor ' + v.act + ' = <b>' + F.int(t) + ' kcal</b>', '≈ 7,700 kcal ≈ 1 kg of body fat, so a 500 kcal/day deficit ≈ 0.45 kg per week.']
      };
    }
  });

  UC.add({
    id: 'body-fat', cat: 'health', name: 'Body Fat (US Navy)', glyph: 'BF%', charts: true,
    desc: 'Body fat percentage from tape measurements',
    keywords: 'body fat percentage navy method waist neck hip',
    inputs: [
      { id: 'sex', label: 'Sex', type: 'select', seg: true, options: [['m', 'Male'], ['f', 'Female']], value: 'm' },
      { id: 'kg', label: 'Weight', type: 'number', suf: 'kg', value: 80, half: true },
      { id: 'h', label: 'Height', type: 'number', suf: 'cm', value: 178, half: true },
      { id: 'neck', label: 'Neck', type: 'number', suf: 'cm', value: 38, third: true },
      { id: 'waist', label: 'Waist (navel)', type: 'number', suf: 'cm', value: 86, third: true },
      { id: 'hip', label: 'Hip', type: 'number', suf: 'cm', value: 96, third: true, show: (v) => v.sex === 'f' }
    ],
    compute(v) {
      const bf = v.sex === 'm' ? 495 / (1.0324 - 0.19077 * Math.log10(v.waist - v.neck) + 0.15456 * Math.log10(v.h)) - 450 : 495 / (1.29579 - 0.35004 * Math.log10(v.waist + v.hip - v.neck) + 0.221 * Math.log10(v.h)) - 450;
      if (!isFinite(bf) || bf <= 0) UC.fail('Measurements look inconsistent — waist must be larger than neck.');
      const cats = v.sex === 'm' ? [[6, 'Essential fat'], [14, 'Athletes'], [18, 'Fitness'], [25, 'Average'], [99, 'Obese']] : [[14, 'Essential fat'], [21, 'Athletes'], [25, 'Fitness'], [32, 'Average'], [99, 'Obese']];
      const c = cats.find((x) => bf < x[0]);
      const fat = v.kg * bf / 100;
      return {
        results: [{ label: 'Body fat', value: bf, fmt: 'pct:1', primary: true, note: c[1] }, { label: 'Fat mass', value: fat, fmt: 'num:1', note: 'kg' }, { label: 'Lean mass', value: v.kg - fat, fmt: 'num:1', note: 'kg' }],
        html: UC.gauge({ value: bf, min: 0, max: 45, text: F.pct(bf, 1), bands: cats.map((x, i) => ({ to: Math.min(45, x[0]), color: ['#6F9BF2', '#4FC39A', '#9ED39A', '#E3B25C', '#E5737F'][i], label: x[1] })) }),
        charts: [{ type: 'doughnut', title: 'Body composition', labels: ['Fat mass', 'Lean mass'], series: [{ data: [fat, v.kg - fat], colors: [UC.color(5), UC.color(1)] }] }]
      };
    }
  });

  UC.add({
    id: 'ideal-weight', cat: 'health', name: 'Ideal Body Weight', glyph: 'IBW', charts: true,
    desc: 'Robinson, Miller, Devine & Hamwi formulas compared',
    keywords: 'ideal body weight ibw devine robinson miller hamwi',
    inputs: bodyInputs({ age: false, weight: false }),
    compute(v) {
      const b = body(v), inOver = Math.max(0, b.cm / 2.54 - 60), male = v.sex === 'm';
      const f = [['Robinson (1983)', male ? 52 + 1.9 * inOver : 49 + 1.7 * inOver], ['Miller (1983)', male ? 56.2 + 1.41 * inOver : 53.1 + 1.36 * inOver], ['Devine (1974)', male ? 50 + 2.3 * inOver : 45.5 + 2.3 * inOver], ['Hamwi (1964)', male ? 48 + 2.7 * inOver : 45.5 + 2.2 * inOver], ['Healthy BMI 22', 22 * b.m * b.m]];
      const avg = M.mean(f.map((x) => x[1]));
      return {
        results: [{ label: 'Average ideal weight', value: wfmt(v, avg), primary: true }].concat(f.map((x) => ({ label: x[0], value: wfmt(v, x[1]) }))),
        charts: [{ type: 'bar', title: 'By formula', horizontal: true, labels: f.map((x) => x[0]), series: [{ label: 'kg', data: f.map((x) => x[1]) }], legend: false, beginAtZero: false }]
      };
    }
  });

  UC.add({
    id: 'macros', cat: 'health', name: 'Macro Calculator', glyph: 'P·C·F', charts: true,
    desc: 'Protein, carbs and fat targets for your goal',
    keywords: 'macros macronutrients protein carbs fat keto diet',
    inputs: [
      { id: 'cal', label: 'Daily calories', type: 'number', suf: 'kcal', value: 2300, slider: [1000, 5000, 10] },
      { id: 'plan', label: 'Plan', type: 'select', options: [['bal', 'Balanced 30/40/30'], ['lowcarb', 'Low carb 40/20/40'], ['highp', 'High protein 40/35/25'], ['keto', 'Keto 25/5/70'], ['zone', 'Zone 30/40/30'], ['endur', 'Endurance 20/55/25'], ['custom', 'Custom']], value: 'bal' },
      { id: 'p', label: 'Protein %', type: 'number', value: 30, third: true, show: (v) => v.plan === 'custom' },
      { id: 'c', label: 'Carbs %', type: 'number', value: 40, third: true, show: (v) => v.plan === 'custom' },
      { id: 'f', label: 'Fat %', type: 'number', value: 30, third: true, show: (v) => v.plan === 'custom' },
      { id: 'meals', label: 'Meals per day', type: 'number', value: 3 }
    ],
    compute(v) {
      const plans = { bal: [30, 40, 30], lowcarb: [40, 20, 40], highp: [40, 35, 25], keto: [25, 5, 70], zone: [30, 40, 30], endur: [20, 55, 25], custom: [v.p, v.c, v.f] };
      const [p, c, f] = plans[v.plan];
      if (Math.abs(p + c + f - 100) > 0.5) UC.fail('Percentages must add up to 100 (currently ' + (p + c + f) + ').');
      const g = [v.cal * p / 100 / 4, v.cal * c / 100 / 4, v.cal * f / 100 / 9];
      return {
        results: [{ label: 'Protein', value: g[0], fmt: 'num:0', primary: true, note: 'grams per day · ' + F.num(g[0] / v.meals, 0) + ' g per meal' }, { label: 'Carbohydrates', value: g[1], fmt: 'num:0', note: 'g/day' }, { label: 'Fat', value: g[2], fmt: 'num:0', note: 'g/day' }],
        charts: [{ type: 'doughnut', title: 'Calories by macro', labels: ['Protein (4 kcal/g)', 'Carbs (4 kcal/g)', 'Fat (9 kcal/g)'], series: [{ data: [p, c, f].map((x) => v.cal * x / 100), colors: [UC.color(3), UC.color(0), UC.color(2)] }] }]
      };
    }
  });

  UC.add({
    id: 'water-intake', cat: 'health', name: 'Water Intake', glyph: 'H₂O',
    desc: 'Daily hydration needs by weight, activity & climate',
    keywords: 'water intake hydration daily liters glasses',
    inputs: [
      { id: 'kg', label: 'Weight', type: 'number', suf: 'kg', value: 72 },
      { id: 'ex', label: 'Exercise per day', type: 'number', suf: 'min', value: 45 },
      { id: 'hot', label: 'Hot or humid climate', type: 'toggle', value: false }
    ],
    compute(v) {
      const L = v.kg * 0.033 + v.ex / 30 * 0.35 + (v.hot ? 0.5 : 0);
      return { results: [{ label: 'Daily water', value: L, fmt: 'num:1', primary: true, note: 'litres' }, { label: 'Glasses (250 ml)', value: Math.ceil(L / 0.25), fmt: 'int' }, { label: 'US fl oz', value: L * 33.814, fmt: 'num:0' }] };
    }
  });

  UC.add({
    id: 'pregnancy', cat: 'health', name: 'Pregnancy Due Date', glyph: 'EDD', popular: true, charts: true,
    desc: 'Due date, current week, trimester & milestones',
    keywords: 'pregnancy due date edd gestational age trimester conception naegele',
    inputs: [
      { id: 'by', label: 'Calculate from', type: 'select', seg: true, options: [['lmp', 'Last period'], ['conc', 'Conception'], ['ivf', 'IVF transfer']], value: 'lmp' },
      { id: 'date', label: 'Date', type: 'date', value: 'today-70' },
      { id: 'cycle', label: 'Average cycle length', type: 'number', suf: 'days', value: 28, show: (v) => v.by === 'lmp' },
      { id: 'embryo', label: 'Embryo age at transfer', type: 'select', options: [[3, 'Day 3'], [5, 'Day 5']], value: 5, show: (v) => v.by === 'ivf' }
    ],
    compute(v) {
      const d = M.parseDate(v.date);
      let lmp;
      if (v.by === 'lmp') lmp = new Date(d.getTime() + (v.cycle - 28) * 864e5);
      else if (v.by === 'conc') lmp = new Date(d.getTime() - 14 * 864e5);
      else lmp = new Date(d.getTime() - (14 + v.embryo) * 864e5);
      const due = new Date(lmp.getTime() + 280 * 864e5);
      const ga = Math.floor((M.today() - lmp) / 864e5);
      const wk = Math.floor(ga / 7), dy = ga % 7;
      const tri = ga < 98 ? '1st' : ga < 196 ? '2nd' : '3rd';
      const ms = [['End of 1st trimester', 13], ['Anatomy scan window', 20], ['Viability (~24 wks)', 24], ['3rd trimester begins', 28], ['Full term', 37], ['Due date', 40]];
      return {
        results: [{ label: 'Estimated due date', value: F.longDate(due), primary: true, note: ga >= 0 && ga < 300 ? (Math.ceil((due - M.today()) / 864e5)) + ' days to go' : '' },
          { label: 'Gestational age today', value: ga >= 0 ? wk + ' wks ' + dy + ' days' : 'Not yet' }, { label: 'Trimester', value: ga >= 0 && ga < 300 ? tri : '—' }, { label: 'Conception (approx.)', value: F.date(new Date(lmp.getTime() + 14 * 864e5)) }],
        html: '<div class="card-title"><b>Progress</b><span>' + F.pct(M.clamp(ga / 280 * 100, 0, 100), 0) + ' of 40 weeks</span></div>' + UC.breakdown([{ label: 'Completed', value: M.clamp(ga, 0, 280), color: UC.color(0) }, { label: 'Remaining', value: Math.max(0, 280 - ga), color: UC.color(8) }], 'int'),
        tables: [{ title: 'Milestones', cols: ['Milestone', 'Week', 'Date'], fmts: ['text', 'int', 'text'], rows: ms.map((m) => Object.assign([m[0], m[1], F.date(new Date(lmp.getTime() + m[1] * 7 * 864e5))], { _hl: wk >= m[1] })) }],
        steps: ['Naegele’s rule: due date = first day of last period + 280 days' + (v.by === 'lmp' && v.cycle !== 28 ? ', adjusted by ' + (v.cycle - 28) + ' days for cycle length' : '') + '.'],
        note: 'Only about 4% of babies arrive on the due date; most are born within two weeks either side.'
      };
    }
  });

  UC.add({
    id: 'ovulation', cat: 'health', name: 'Ovulation & Fertile Window', glyph: 'OVU',
    desc: 'Predict ovulation and the next cycles',
    keywords: 'ovulation fertile window period tracker menstrual cycle',
    inputs: [
      { id: 'lmp', label: 'First day of last period', type: 'date', value: 'today-10' },
      { id: 'cycle', label: 'Cycle length', type: 'number', suf: 'days', value: 28, half: true },
      { id: 'luteal', label: 'Luteal phase', type: 'number', suf: 'days', value: 14, half: true }
    ],
    compute(v) {
      const l = M.parseDate(v.lmp), rows = [];
      for (let k = 0; k < 6; k++) {
        const start = new Date(l.getTime() + k * v.cycle * 864e5), ov = new Date(start.getTime() + (v.cycle - v.luteal) * 864e5);
        rows.push([k + 1, F.date(start), F.date(new Date(ov.getTime() - 5 * 864e5)) + ' – ' + F.date(new Date(ov.getTime() + 864e5)), F.date(ov)]);
      }
      return { results: [{ label: 'Next ovulation', value: rows[0][3], primary: true }, { label: 'Fertile window', value: rows[0][2] }, { label: 'Next period', value: rows[1][1] }], tables: [{ title: 'Next 6 cycles', cols: ['Cycle', 'Period starts', 'Fertile window', 'Ovulation'], rows }], note: 'Predictions assume regular cycles; not a contraceptive method.' };
    }
  });

  UC.add({
    id: 'bac', cat: 'health', name: 'Blood Alcohol (BAC)', glyph: 'BAC', charts: true,
    desc: 'Widmark estimate of blood alcohol and time to sober',
    keywords: 'bac blood alcohol content drunk driving widmark',
    inputs: [
      { id: 'sex', label: 'Sex', type: 'select', seg: true, options: [['m', 'Male'], ['f', 'Female']], value: 'm' },
      { id: 'kg', label: 'Body weight', type: 'number', suf: 'kg', value: 75 },
      { id: 'drinks', label: 'Standard drinks (14 g alcohol)', type: 'number', value: 3, step: 1, min: 0 },
      { id: 'hours', label: 'Hours since first drink', type: 'number', value: 2 }
    ],
    compute(v) {
      const r = v.sex === 'm' ? 0.68 : 0.55, grams = v.drinks * 14;
      const peak = grams / (v.kg * 1000 * r) * 100;
      const bac = Math.max(0, peak - 0.015 * v.hours);
      const sober = bac / 0.015;
      const hs = M.range(Math.ceil(peak / 0.015) + 2, (h) => h);
      return {
        results: [{ label: 'Estimated BAC', value: bac, fmt: 'fixed:3', primary: true, note: '% (g/100 ml)', tone: bac >= 0.08 ? 'bad' : bac >= 0.05 ? 'warn' : 'good' }, { label: 'Sober in about', value: F.num(sober, 1) + ' hours' }, { label: 'Peak BAC', value: peak, fmt: 'fixed:3' }],
        charts: [{ type: 'area', title: 'BAC over time', wide: true, labels: hs.map((h) => h + 'h'), series: [{ label: 'BAC %', data: hs.map((h) => Math.max(0, peak - 0.015 * h)) }, { label: '0.08 limit', data: hs.map(() => 0.08), dashed: true, color: UC.color(3) }] }],
        note: '⚠ Rough estimate only. Never use this to decide whether it is safe to drive.'
      };
    }
  });

  UC.add({
    id: 'sleep', cat: 'health', name: 'Sleep Cycle Calculator', glyph: 'ZZZ',
    desc: 'Best times to sleep or wake on 90-minute cycles',
    keywords: 'sleep cycle bedtime wake up time rem 90 minutes',
    inputs: [
      { id: 'mode', label: 'I want to', type: 'select', seg: true, options: [['wake', 'Wake up at'], ['bed', 'Go to bed at']], value: 'wake' },
      { id: 't', label: 'Time', type: 'time', value: '06:30' },
      { id: 'fall', label: 'Time to fall asleep', type: 'number', suf: 'min', value: 15 }
    ],
    compute(v) {
      const [hh, mm] = v.t.split(':').map(Number);
      const base = hh * 60 + mm, out = [];
      for (let c = 6; c >= 3; c--) {
        const t = v.mode === 'wake' ? base - c * 90 - v.fall : base + v.fall + c * 90;
        const n = ((t % 1440) + 1440) % 1440;
        const d = new Date(2000, 0, 1, Math.floor(n / 60), n % 60);
        out.push([c, d.toLocaleTimeString(UC.settings.locale, { hour: 'numeric', minute: '2-digit' }), F.num(c * 1.5, 1) + ' h']);
      }
      return { results: [{ label: v.mode === 'wake' ? 'Ideal bedtime' : 'Ideal wake time', value: out[0][1], primary: true, note: '6 cycles · 9 hours' }, { label: '5 cycles (7.5 h)', value: out[1][1] }, { label: '4 cycles (6 h)', value: out[2][1] }, { label: '3 cycles (4.5 h)', value: out[3][1] }], note: 'Waking at the end of a ~90-minute cycle helps you feel less groggy.' };
    }
  });

  UC.add({
    id: 'weight-loss', cat: 'health', name: 'Weight Loss Planner', glyph: 'WLP', charts: true,
    desc: 'Timeline and calories to reach a goal weight',
    keywords: 'weight loss goal timeline calorie deficit diet plan',
    inputs: [
      { id: 'sex', label: 'Sex', type: 'select', seg: true, options: [['m', 'Male'], ['f', 'Female']], value: 'm', half: true },
      { id: 'age', label: 'Age', type: 'number', value: 35, half: true },
      { id: 'cm', label: 'Height', type: 'number', suf: 'cm', value: 175, half: true },
      { id: 'kg', label: 'Current weight', type: 'number', suf: 'kg', value: 92, half: true },
      { id: 'goal', label: 'Goal weight', type: 'number', suf: 'kg', value: 78, half: true },
      { id: 'rate', label: 'Loss per week', type: 'number', suf: 'kg', value: 0.5, half: true, slider: [0.1, 1.2, 0.05] },
      { id: 'act', label: 'Activity', type: 'select', options: ACT, value: 1.375 }
    ],
    compute(v) {
      let w = v.kg, wk = 0; const pts = [w], cals = [];
      while (w > v.goal && wk < 520) { const t = bmr(v.sex, w, v.cm, v.age) * v.act; cals.push(t - v.rate * 7700 / 7); w -= v.rate; wk++; pts.push(Math.max(w, v.goal)); }
      return {
        results: [{ label: 'Reach goal in', value: wk + ' weeks', primary: true, note: F.date(new Date(Date.now() + wk * 7 * 864e5), { month: 'long', day: 'numeric', year: 'numeric' }) }, { label: 'Daily calories (start)', value: cals[0], fmt: 'int' }, { label: 'Daily calories (end)', value: cals[cals.length - 1], fmt: 'int', note: 'TDEE falls as you lose weight' }, { label: 'Daily deficit', value: v.rate * 1100, fmt: 'int', note: 'kcal' }],
        charts: [{ type: 'line', title: 'Projected weight', wide: true, labels: pts.map((_, i) => 'W' + i), series: [{ label: 'Weight (kg)', data: pts, fill: true }], beginAtZero: false }],
        note: v.rate > 1 ? 'Losing more than 1 kg per week is aggressive — consult a professional.' : ''
      };
    }
  });

  UC.add({
    id: 'lbm', cat: 'health', name: 'Lean Body Mass', glyph: 'LBM',
    desc: 'Boer, James and Hume formulas',
    keywords: 'lean body mass lbm fat free mass',
    inputs: bodyInputs({ age: false }),
    compute(v) {
      const b = body(v), m = v.sex === 'm';
      const boer = m ? 0.407 * b.kg + 0.267 * b.cm - 19.2 : 0.252 * b.kg + 0.473 * b.cm - 48.3;
      const james = m ? 1.1 * b.kg - 128 * Math.pow(b.kg / b.cm, 2) : 1.07 * b.kg - 148 * Math.pow(b.kg / b.cm, 2);
      const hume = m ? 0.3281 * b.kg + 0.33929 * b.cm - 29.5336 : 0.29569 * b.kg + 0.41813 * b.cm - 43.2933;
      return { results: [{ label: 'Lean body mass (Boer)', value: wfmt(v, boer), primary: true, note: F.pct(boer / b.kg * 100, 1) + ' of body weight' }, { label: 'James', value: wfmt(v, james) }, { label: 'Hume', value: wfmt(v, hume) }, { label: 'Implied body fat', value: (1 - boer / b.kg) * 100, fmt: 'pct:1' }] };
    }
  });

  UC.add({
    id: 'whr', cat: 'health', name: 'Waist-to-Hip & Waist-to-Height', glyph: 'WHR',
    desc: 'Central-obesity risk ratios',
    keywords: 'waist to hip ratio whr waist to height whtr',
    inputs: [
      { id: 'sex', label: 'Sex', type: 'select', seg: true, options: [['m', 'Male'], ['f', 'Female']], value: 'm' },
      { id: 'waist', label: 'Waist', type: 'number', suf: 'cm', value: 88, third: true },
      { id: 'hip', label: 'Hip', type: 'number', suf: 'cm', value: 100, third: true },
      { id: 'h', label: 'Height', type: 'number', suf: 'cm', value: 178, third: true }
    ],
    compute(v) {
      const whr = v.waist / v.hip, whtr = v.waist / v.h, lim = v.sex === 'm' ? 0.9 : 0.85;
      return { results: [{ label: 'Waist-to-hip ratio', value: whr, fmt: 'num:2', primary: true, tone: whr < lim ? 'good' : 'bad', note: whr < lim ? 'Low risk (WHO)' : 'Increased risk (WHO ≥ ' + lim + ')' }, { label: 'Waist-to-height ratio', value: whtr, fmt: 'num:2', tone: whtr < 0.5 ? 'good' : whtr < 0.6 ? 'warn' : 'bad', note: 'keep below 0.5' }] };
    }
  });

  UC.add({
    id: 'bsa', cat: 'health', name: 'Body Surface Area', glyph: 'BSA',
    desc: 'Mosteller, DuBois & Haycock formulas',
    keywords: 'bsa body surface area mosteller dubois dosing',
    inputs: [{ id: 'kg', label: 'Weight', type: 'number', suf: 'kg', value: 70, half: true }, { id: 'cm', label: 'Height', type: 'number', suf: 'cm', value: 172, half: true }],
    compute(v) {
      const mos = Math.sqrt(v.kg * v.cm / 3600), du = 0.007184 * Math.pow(v.kg, 0.425) * Math.pow(v.cm, 0.725), hay = 0.024265 * Math.pow(v.kg, 0.5378) * Math.pow(v.cm, 0.3964);
      return { results: [{ label: 'BSA (Mosteller)', value: mos, fmt: 'num:3', primary: true, note: 'm²' }, { label: 'DuBois', value: du, fmt: 'num:3' }, { label: 'Haycock', value: hay, fmt: 'num:3' }], steps: [S.f('BSA = √(cm × kg / 3600)')] };
    }
  });

  UC.add({
    id: 'blood-pressure', cat: 'health', name: 'Blood Pressure Category', glyph: 'BP',
    desc: 'AHA category and mean arterial pressure',
    keywords: 'blood pressure hypertension systolic diastolic map',
    inputs: [{ id: 's', label: 'Systolic', type: 'number', suf: 'mmHg', value: 128, half: true }, { id: 'd', label: 'Diastolic', type: 'number', suf: 'mmHg', value: 82, half: true }],
    compute(v) {
      let c, t;
      if (v.s > 180 || v.d > 120) { c = 'Hypertensive crisis — seek care'; t = 'bad'; }
      else if (v.s >= 140 || v.d >= 90) { c = 'Stage 2 hypertension'; t = 'bad'; }
      else if (v.s >= 130 || v.d >= 80) { c = 'Stage 1 hypertension'; t = 'warn'; }
      else if (v.s >= 120) { c = 'Elevated'; t = 'warn'; }
      else { c = 'Normal'; t = 'good'; }
      return { results: [{ label: 'Category', value: c, primary: true, tone: t }, { label: 'Mean arterial pressure', value: (v.s + 2 * v.d) / 3, fmt: 'num:0', note: 'mmHg' }, { label: 'Pulse pressure', value: v.s - v.d, fmt: 'int', note: 'mmHg' }], note: 'Based on 2017 ACC/AHA guidelines. Not a diagnosis.' };
    }
  });

  UC.add({
    id: 'egfr', cat: 'health', name: 'eGFR (Kidney Function)', glyph: 'GFR',
    desc: 'CKD-EPI 2021 race-free equation',
    keywords: 'egfr gfr kidney function creatinine ckd epi',
    inputs: [
      { id: 'cr', label: 'Serum creatinine', type: 'number', suf: 'mg/dL', value: 1.0 },
      { id: 'age', label: 'Age', type: 'number', value: 50, half: true },
      { id: 'sex', label: 'Sex', type: 'select', options: [['m', 'Male'], ['f', 'Female']], value: 'm', half: true }
    ],
    compute(v) {
      const f = v.sex === 'f', k = f ? 0.7 : 0.9, a = f ? -0.241 : -0.302;
      const g = 142 * Math.pow(Math.min(v.cr / k, 1), a) * Math.pow(Math.max(v.cr / k, 1), -1.2) * Math.pow(0.9938, v.age) * (f ? 1.012 : 1);
      const st = g >= 90 ? 'G1 Normal' : g >= 60 ? 'G2 Mildly decreased' : g >= 45 ? 'G3a' : g >= 30 ? 'G3b' : g >= 15 ? 'G4 Severely decreased' : 'G5 Kidney failure';
      return { results: [{ label: 'eGFR', value: g, fmt: 'num:0', primary: true, note: 'mL/min/1.73m² · ' + st, tone: g >= 60 ? 'good' : g >= 30 ? 'warn' : 'bad' }], note: 'For information only; interpret with a clinician.' };
    }
  });
})(window.UC);
