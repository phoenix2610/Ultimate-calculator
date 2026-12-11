(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const parseTime = (s) => {
    const p = String(s).trim().split(':').map(Number);
    if (p.some(isNaN)) return NaN;
    return p.reduce((a, x) => a * 60 + x, 0);
  };
  const DIST = [['5', '5 km'], ['10', '10 km'], ['21.0975', 'Half marathon'], ['42.195', 'Marathon'], ['1.609344', '1 mile'], ['custom', 'Custom']];

  UC.add({
    id: 'pace', cat: 'fitness', name: 'Running Pace Calculator', glyph: 'PACE', popular: true, charts: true,
    desc: 'Pace, speed, finish time & split table',
    keywords: 'running pace speed min per km mile marathon splits',
    inputs: [
      { id: 'dist', label: 'Distance', type: 'select', options: DIST, value: '10' },
      { id: 'custom', label: 'Custom distance', type: 'number', suf: 'km', value: 15, show: (v) => v.dist === 'custom' },
      { id: 'time', label: 'Finish time (h:mm:ss)', type: 'text', value: '0:52:30' }
    ],
    compute(v) {
      const km = v.dist === 'custom' ? v.custom : Number(v.dist), sec = parseTime(v.time);
      if (!(sec > 0) || !(km > 0)) UC.fail('Enter time as h:mm:ss or mm:ss.');
      const pk = sec / km, pm = pk * 1.609344;
      const rows = []; for (let k = 1; k <= Math.ceil(km); k++) rows.push([Math.min(k, km) + ' km', F.hms(pk * Math.min(k, km))]);
      return {
        results: [{ label: 'Pace per km', value: F.hms(pk).replace(/^0:/, ''), primary: true, note: F.num(3600 / pk, 2) + ' km/h' }, { label: 'Pace per mile', value: F.hms(pm).replace(/^0:/, '') }, { label: 'Speed', value: 3600 / pm, fmt: 'num:2', note: 'mph' }, { label: 'Distance', value: km, fmt: 'num:3', note: 'km · ' + F.num(km / 1.609344, 2) + ' mi' }],
        tables: [{ title: 'Even splits', cols: ['Split', 'Elapsed'], rows }],
        steps: ['Pace = time ÷ distance = ' + sec + ' s ÷ ' + km + ' km = ' + F.num(pk, 1) + ' s/km']
      };
    }
  });

  UC.add({
    id: 'race-predictor', cat: 'fitness', name: 'Race Time Predictor', glyph: 'RACE', charts: true,
    desc: 'Riegel formula predictions from a recent race',
    keywords: 'race time predictor riegel marathon prediction',
    inputs: [
      { id: 'dist', label: 'Recent race distance', type: 'select', options: DIST.slice(0, 5), value: '10' },
      { id: 'time', label: 'Your time (h:mm:ss)', type: 'text', value: '0:48:00' },
      { id: 'k', label: 'Fatigue exponent', type: 'number', value: 1.06 }
    ],
    compute(v) {
      const d1 = Number(v.dist), t1 = parseTime(v.time);
      if (!(t1 > 0)) UC.fail('Enter a valid time.');
      const targets = [['1 mile', 1.609344], ['5 km', 5], ['10 km', 10], ['15 km', 15], ['Half marathon', 21.0975], ['30 km', 30], ['Marathon', 42.195], ['50 km ultra', 50]];
      const rows = targets.map(([n, d]) => { const t = t1 * Math.pow(d / d1, v.k); return [n, F.hms(t), F.hms(t / d).replace(/^0:/, '') + ' /km']; });
      return {
        results: [{ label: 'Predicted marathon', value: rows[6][1], primary: true }, { label: 'Half marathon', value: rows[4][1] }, { label: '10 km', value: rows[2][1] }, { label: '5 km', value: rows[1][1] }],
        tables: [{ title: 'Predictions', cols: ['Distance', 'Time', 'Pace'], rows }],
        steps: [S.f('T₂ = T₁ × (D₂ / D₁)^' + v.k)]
      };
    }
  });

  UC.add({
    id: 'heart-rate', cat: 'fitness', name: 'Heart Rate Zones', glyph: 'BPM', popular: true, charts: true,
    desc: 'Max HR and Karvonen training zones',
    keywords: 'heart rate zones max hr karvonen target cardio',
    inputs: [
      { id: 'age', label: 'Age', type: 'number', value: 35, half: true },
      { id: 'rest', label: 'Resting heart rate', type: 'number', suf: 'bpm', value: 62, half: true },
      { id: 'formula', label: 'Max HR formula', type: 'select', options: [['tanaka', 'Tanaka: 208 − 0.7 × age'], ['fox', 'Fox: 220 − age'], ['gulati', 'Gulati (women): 206 − 0.88 × age'], ['custom', 'Known max HR']], value: 'tanaka' },
      { id: 'max', label: 'Max heart rate', type: 'number', suf: 'bpm', value: 185, show: (v) => v.formula === 'custom' }
    ],
    compute(v) {
      const max = { tanaka: 208 - 0.7 * v.age, fox: 220 - v.age, gulati: 206 - 0.88 * v.age, custom: v.max }[v.formula];
      const hrr = max - v.rest;
      const zones = [['Z1 Recovery', 50, 60], ['Z2 Endurance', 60, 70], ['Z3 Tempo', 70, 80], ['Z4 Threshold', 80, 90], ['Z5 VO₂ max', 90, 100]];
      const z = zones.map(([n, a, b]) => [n, Math.round(v.rest + hrr * a / 100), Math.round(v.rest + hrr * b / 100)]);
      return {
        results: [{ label: 'Maximum heart rate', value: max, fmt: 'int', primary: true, note: 'bpm' }, { label: 'Heart rate reserve', value: hrr, fmt: 'int' }].concat(z.map((x) => ({ label: x[0], value: x[1] + '–' + x[2] + ' bpm' }))),
        charts: [{ type: 'bar', title: 'Training zones (Karvonen)', horizontal: true, labels: z.map((x) => x[0]), series: [{ label: 'Range', data: z.map((x) => [x[1], x[2]]), colors: [UC.color(2), UC.color(1), UC.color(0), UC.color(5), UC.color(3)] }], legend: false, beginAtZero: false }],
        steps: [S.f('Target = resting + (max − resting) × intensity'), 'HRR = ' + F.int(max) + ' − ' + v.rest + ' = ' + F.int(hrr)]
      };
    }
  });

  UC.add({
    id: 'one-rep-max', cat: 'fitness', name: 'One-Rep Max (1RM)', glyph: '1RM', charts: true,
    desc: 'Estimated max and percentage chart',
    keywords: 'one rep max 1rm strength epley brzycki lifting percentage',
    inputs: [{ id: 'w', label: 'Weight lifted', type: 'number', value: 100, half: true }, { id: 'reps', label: 'Reps', type: 'number', value: 5, half: true }],
    compute(v) {
      if (v.reps < 1 || v.reps > 30) UC.fail('Use 1–30 reps for a reliable estimate.');
      const f = { Epley: v.w * (1 + v.reps / 30), Brzycki: v.w * 36 / (37 - v.reps), Lombardi: v.w * Math.pow(v.reps, 0.1), "O'Conner": v.w * (1 + v.reps / 40), Lander: 100 * v.w / (101.3 - 2.67123 * v.reps), Wathan: 100 * v.w / (48.8 + 53.8 * Math.exp(-0.075 * v.reps)) };
      const avg = v.reps === 1 ? v.w : M.mean(Object.values(f));
      const pct = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50];
      const repsAt = { 100: 1, 95: 2, 90: 4, 85: 6, 80: 8, 75: 10, 70: 12, 65: 15, 60: 20, 55: 24, 50: 30 };
      return {
        results: [{ label: 'Estimated 1RM', value: avg, fmt: 'num:1', primary: true, note: 'average of 6 formulas' }].concat(Object.keys(f).map((k) => ({ label: k, value: f[k], fmt: 'num:1' }))),
        tables: [{ title: 'Training percentages', cols: ['% of 1RM', 'Weight', '≈ Reps'], fmts: ['pct', 'num:1', 'int'], rows: pct.map((p) => [p, avg * p / 100, repsAt[p]]) }]
      };
    }
  });

  UC.add({
    id: 'calories-burned', cat: 'fitness', name: 'Calories Burned', glyph: 'MET', charts: true,
    desc: 'Energy used by activity (MET method)',
    keywords: 'calories burned exercise met activity running walking cycling swimming',
    inputs: [
      { id: 'act', label: 'Activity', type: 'select', options: [[3.5, 'Walking (5 km/h)'], [4.3, 'Brisk walking (6.4 km/h)'], [8.3, 'Running (8 km/h)'], [9.8, 'Running (9.7 km/h)'], [11.5, 'Running (11 km/h)'], [7.5, 'Cycling (moderate)'], [10, 'Cycling (fast)'], [5.8, 'Swimming (leisure)'], [9.8, 'Swimming (laps, vigorous)'], [6, 'Weight training (vigorous)'], [3, 'Yoga'], [7.3, 'Aerobics'], [8, 'Basketball'], [7, 'Soccer (casual)'], [7.3, 'Tennis (singles)'], [12.3, 'Jump rope'], [8.8, 'Stair climbing'], [5, 'Dancing'], [6, 'Hiking'], [4.8, 'Golf (walking)'], [9, 'Rowing (vigorous)'], [2.3, 'Housework (light)']], value: 8.3 },
      { id: 'kg', label: 'Body weight', type: 'number', suf: 'kg', value: 75, half: true },
      { id: 'min', label: 'Duration', type: 'number', suf: 'min', value: 45, half: true }
    ],
    compute(v) {
      const kcal = v.act * 3.5 * v.kg / 200 * v.min;
      return { results: [{ label: 'Calories burned', value: kcal, fmt: 'int', primary: true, note: 'kcal' }, { label: 'Per hour', value: kcal / v.min * 60, fmt: 'int' }, { label: 'Fat equivalent', value: kcal / 7.7, fmt: 'num:0', note: 'grams' }, { label: 'MET value', value: v.act, fmt: 'num:1' }], steps: [S.f('kcal/min = MET × 3.5 × kg ÷ 200 = ' + v.act + ' × 3.5 × ' + v.kg + ' ÷ 200')] };
    }
  });

  UC.add({
    id: 'vo2max', cat: 'fitness', name: 'VO₂ Max Estimator', glyph: 'VO₂',
    desc: 'Cooper 12-minute test or heart-rate ratio method',
    keywords: 'vo2 max cooper test aerobic fitness',
    inputs: [
      { id: 'm', label: 'Method', type: 'select', seg: true, options: [['cooper', 'Cooper 12-min run'], ['hr', 'Heart-rate ratio']], value: 'cooper' },
      { id: 'd', label: 'Distance covered in 12 min', type: 'number', suf: 'm', value: 2600, show: (v) => v.m === 'cooper' },
      { id: 'max', label: 'Max HR', type: 'number', suf: 'bpm', value: 188, half: true, show: (v) => v.m === 'hr' },
      { id: 'rest', label: 'Resting HR', type: 'number', suf: 'bpm', value: 58, half: true, show: (v) => v.m === 'hr' }
    ],
    compute(v) {
      const vo = v.m === 'cooper' ? (v.d - 504.9) / 44.73 : 15.3 * v.max / v.rest;
      const lvl = vo >= 52 ? 'Excellent' : vo >= 45 ? 'Good' : vo >= 38 ? 'Average' : vo >= 32 ? 'Below average' : 'Poor';
      return { results: [{ label: 'VO₂ max', value: vo, fmt: 'num:1', primary: true, note: 'ml/kg/min · ' + lvl + ' (adult male norms)' }] };
    }
  });

  UC.add({
    id: 'steps', cat: 'fitness', name: 'Steps ↔ Distance', glyph: 'STP',
    desc: 'Convert steps to distance and calories',
    keywords: 'steps to km miles pedometer walking stride',
    inputs: [{ id: 'steps', label: 'Steps', type: 'number', value: 10000 }, { id: 'h', label: 'Height', type: 'number', suf: 'cm', value: 175, half: true }, { id: 'kg', label: 'Weight', type: 'number', suf: 'kg', value: 75, half: true }],
    compute(v) {
      const stride = v.h * 0.415 / 100, km = v.steps * stride / 1000;
      return { results: [{ label: 'Distance', value: km, fmt: 'num:2', primary: true, note: 'km · ' + F.num(km / 1.609344, 2) + ' miles' }, { label: 'Stride length', value: stride * 100, fmt: 'num:0', note: 'cm' }, { label: 'Calories (approx.)', value: km * v.kg * 0.57, fmt: 'int' }, { label: 'Walking time', value: km / 5 * 60, fmt: 'num:0', note: 'minutes at 5 km/h' }] };
    }
  });

  UC.add({
    id: 'dots', cat: 'fitness', name: 'Powerlifting Score (DOTS / Wilks)', glyph: 'DOTS',
    desc: 'Compare strength across bodyweights',
    keywords: 'dots wilks ipf powerlifting score total',
    inputs: [
      { id: 'sex', label: 'Sex', type: 'select', seg: true, options: [['m', 'Male'], ['f', 'Female']], value: 'm' },
      { id: 'bw', label: 'Bodyweight', type: 'number', suf: 'kg', value: 83, half: true },
      { id: 'total', label: 'Total lifted', type: 'number', suf: 'kg', value: 600, half: true }
    ],
    compute(v) {
      const bw = v.bw, poly = (c) => c[0] + c[1] * bw + c[2] * bw * bw + c[3] * Math.pow(bw, 3) + c[4] * Math.pow(bw, 4);
      const dc = v.sex === 'm' ? [-307.75076, 24.0900756, -0.1918759221, 0.0007391293, -0.000001093] : [-57.96288, 13.6175032, -0.1126655495, 0.0005158568, -0.0000010706];
      const dots = v.total * 500 / poly(dc);
      const wc = v.sex === 'm' ? [-216.0475144, 16.2606339, -0.002388645, -0.00113732, 7.01863e-6, -1.291e-8] : [594.31747775582, -27.23842536447, 0.82112226871, -0.00930733913, 4.731582e-5, -9.054e-8];
      const wd = wc.reduce((s, c, i) => s + c * Math.pow(bw, i), 0);
      return { results: [{ label: 'DOTS score', value: dots, fmt: 'num:2', primary: true }, { label: 'Wilks (2017-)', value: v.total * 500 / wd, fmt: 'num:2' }, { label: 'Total ÷ bodyweight', value: v.total / v.bw, fmt: 'num:2' }] };
    }
  });

  UC.add({
    id: 'plates', cat: 'fitness', name: 'Barbell Plate Loader', glyph: 'BAR',
    desc: 'Which plates to load on each side',
    keywords: 'barbell plates loading calculator gym',
    inputs: [
      { id: 'target', label: 'Target weight', type: 'number', value: 142.5, half: true },
      { id: 'bar', label: 'Bar weight', type: 'number', value: 20, half: true },
      { id: 'set', label: 'Plate set', type: 'select', options: [['kg', 'kg: 25, 20, 15, 10, 5, 2.5, 1.25'], ['lb', 'lb: 45, 35, 25, 10, 5, 2.5']], value: 'kg' }
    ],
    compute(v) {
      const plates = v.set === 'kg' ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5];
      let side = (v.target - v.bar) / 2; if (side < 0) UC.fail('Target is lighter than the bar.');
      const used = [];
      for (const p of plates) while (side >= p - 1e-9) { used.push(p); side -= p; }
      const colors = { 25: '#E5737F', 20: '#6F9BF2', 15: '#E3B25C', 10: '#4FC39A', 5: '#eee9df', 2.5: '#555', 1.25: '#999', 45: '#6F9BF2', 35: '#E3B25C' };
      const svg = '<svg viewBox="0 0 420 120" style="width:100%;max-width:520px"><rect x="0" y="54" width="420" height="12" rx="4" fill="var(--muted)"/><rect x="90" y="44" width="10" height="32" rx="2" fill="var(--muted)"/>' +
        used.map((p, i) => { const hh = 40 + p / plates[0] * 60; return '<rect x="' + (104 + i * 18) + '" y="' + (60 - hh / 2) + '" width="15" height="' + hh + '" rx="3" fill="' + (colors[p] || UC.color(i)) + '"/>'; }).join('') + '</svg>';
      return { results: [{ label: 'Each side', value: used.length ? used.join(' + ') : 'Empty bar', primary: true }, { label: 'Loaded total', value: v.bar + 2 * M.sum(used), fmt: 'num:2' }, side > 1e-6 ? { label: 'Not loadable', value: side * 2, fmt: 'num:2', tone: 'warn' } : null].filter(Boolean), html: '<div class="card-title"><b>One side of the bar</b></div>' + svg };
    }
  });
})(window.UC);
