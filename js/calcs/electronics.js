(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const n = (x, d) => F.sig(x, d || 6);
  const TAU = 2 * Math.PI;
  const PRE = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f']];
  const si = (x, u, d) => {
    if (typeof x !== 'number' || isNaN(x)) return '—';
    if (!isFinite(x)) return (x < 0 ? '−' : '') + '∞ ' + u;
    if (x === 0) return '0 ' + u;
    const a = Math.abs(x), p = PRE.find((q) => a >= q[0] * 0.9999995) || PRE[PRE.length - 1];
    return F.sig(x / p[0], d || 4) + ' ' + p[1] + u;
  };
  const RU = [[1, 'Ω'], [1e3, 'kΩ'], [1e6, 'MΩ']], CU = [[1e-12, 'pF'], [1e-9, 'nF'], [1e-6, 'µF'], [1e-3, 'mF'], [1, 'F']];
  const LU = [[1e-9, 'nH'], [1e-6, 'µH'], [1e-3, 'mH'], [1, 'H']], FU = [[1, 'Hz'], [1e3, 'kHz'], [1e6, 'MHz'], [1e9, 'GHz']];
  const tscale = (t) => (t < 1e-6 ? [1e-9, 'ns'] : t < 1e-3 ? [1e-6, 'µs'] : t < 1 ? [1e-3, 'ms'] : [1, 's']);
  const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  const E24 = E12.concat([1.1, 1.3, 1.6, 2, 2.4, 3, 3.6, 4.3, 5.1, 6.2, 7.5, 9.1]).sort((a, b) => a - b);
  const eVal = (x, ser, mode) => {
    const d = Math.floor(Math.log10(x)), c = [];
    for (let k = d - 1; k <= d + 1; k++) for (const s of ser) c.push(Number((s * Math.pow(10, k)).toPrecision(3)));
    if (mode === 'up') return c.filter((y) => y >= x * (1 - 1e-9)).sort((a, b) => a - b)[0];
    return c.reduce((b, y) => (Math.abs(Math.log(y / x)) < Math.abs(Math.log(b / x)) ? y : b));
  };
  const MULT = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9, R: 1 };
  function parseSI(tok, defMul) {
    const t = String(tok).trim().replace(/(Ω|ohms?|Ohms?|F|H)$/, '');
    let m = /^R(\d+)$/.exec(t); if (m) return Number('0.' + m[1]);
    m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([pnuµμmkKMGR])?(\d*)$/.exec(t);
    if (!m) UC.fail('Can’t read “' + tok + '” — use values like 470, 4.7k, 4k7, 100n or 2.2u.');
    if (m[3] && !m[2]) UC.fail('Can’t read “' + tok + '”.');
    const base = Number(m[3] ? m[1] + '.' + m[3] : m[1]);
    return m[2] ? base * MULT[m[2]] : base * (defMul || 1);
  }
  const logX = (u) => ({ scales: { x: { type: 'logarithmic', ticks: { autoSkip: false, maxRotation: 0, callback: (val) => { const l = Math.log10(val); return Math.abs(l - Math.round(l)) < 1e-6 ? si(val, u, 3) : ''; } } } } });

  UC.add({
    id: 'ohms-law', cat: 'electronics', name: 'Ohm’s Law Calculator', glyph: 'V=IR', popular: true,
    desc: 'Voltage, current, resistance & power from any two values',
    keywords: 'ohms law voltage current resistance power watts amps volts ohm vir',
    inputs: [
      { type: 'info', html: 'Enter any <b>two</b> values and leave the others empty.' },
      { id: 'V', label: 'Voltage V', type: 'number', suf: 'V', value: 12, half: true, optional: true },
      { id: 'I', label: 'Current I', type: 'number', suf: 'A', value: '', half: true, optional: true },
      { id: 'R', label: 'Resistance R', type: 'number', suf: 'Ω', value: 220, half: true, optional: true },
      { id: 'P', label: 'Power P', type: 'number', suf: 'W', value: '', half: true, optional: true }
    ],
    compute(v) {
      const has = ['V', 'I', 'R', 'P'].filter((k) => !isNaN(v[k]));
      if (has.length < 2) UC.fail('Enter at least two of V, I, R and P.');
      const [a, b] = has, k = a + b; let V, I, Rr, P; const st = [];
      if (k === 'VI') { V = v.V; I = v.I; Rr = V / I; P = V * I; st.push(S.f('R = V / I'), S.f('P = V · I')); }
      else if (k === 'VR') { V = v.V; Rr = v.R; I = V / Rr; P = V * V / Rr; st.push(S.f('I = V / R'), S.f('P = V² / R')); }
      else if (k === 'VP') { V = v.V; P = v.P; I = P / V; Rr = V * V / P; st.push(S.f('I = P / V'), S.f('R = V² / P')); }
      else if (k === 'IR') { I = v.I; Rr = v.R; V = I * Rr; P = I * I * Rr; st.push(S.f('V = I · R'), S.f('P = I² · R')); }
      else if (k === 'IP') { I = v.I; P = v.P; V = P / I; Rr = P / (I * I); st.push(S.f('V = P / I'), S.f('R = P / I²')); }
      else { Rr = v.R; P = v.P; if (P / Rr < 0) UC.fail('P and R must have the same sign.'); I = Math.sqrt(P / Rr); V = Math.sqrt(P * Rr); st.push(S.f('I = √(P / R)'), S.f('V = √(P · R)')); }
      if (![V, I, Rr, P].every(isFinite)) UC.fail('Division by zero — check the inputs.');
      const unk = ['V', 'I', 'R', 'P'].filter((x) => !has.slice(0, 2).includes(x));
      const val = { V: si(V, 'V'), I: si(I, 'A'), R: si(Rr, 'Ω'), P: si(P, 'W') }, lab = { V: 'Voltage', I: 'Current', R: 'Resistance', P: 'Power' };
      return {
        results: unk.map((x, i) => ({ label: lab[x], value: val[x], primary: i === 0 })).concat(has.slice(0, 2).map((x) => ({ label: lab[x] + ' (given)', value: val[x] }))),
        note: has.length > 2 ? 'More than two values entered — using ' + a + ' and ' + b + '.' : '',
        steps: st.concat([S.f('V = ' + n(V) + ' V, I = ' + n(I) + ' A, R = ' + n(Rr) + ' Ω, P = ' + n(P) + ' W')])
      };
    },
    related: ['resistor-combination', 'voltage-divider', 'led-resistor'],
    about: '<p>Ohm’s law <code>V = I·R</code> combined with the power law <code>P = V·I</code> gives the full wheel: P = I²R = V²/R. Any two quantities determine the other two.</p>'
  });

  const COL = { black: '#1b1b1b', brown: '#7b4a1e', red: '#d0312d', orange: '#f08a24', yellow: '#f2c81c', green: '#2f9e44', blue: '#1c6dd0', violet: '#8a3fc7', grey: '#9a9a9a', white: '#f4f4f4', gold: '#c9a227', silver: '#c4c8cc', none: null };
  const NAMES = Object.keys(COL), cap = (s) => s[0].toUpperCase() + s.slice(1);
  const MUL = { black: 1, brown: 10, red: 100, orange: 1e3, yellow: 1e4, green: 1e5, blue: 1e6, violet: 1e7, grey: 1e8, white: 1e9, gold: 0.1, silver: 0.01 };
  const TOL = { brown: 1, red: 2, green: 0.5, blue: 0.25, violet: 0.1, grey: 0.05, gold: 5, silver: 10, none: 20 };
  const TC = { black: 250, brown: 100, red: 50, orange: 15, yellow: 25, green: 20, blue: 10, violet: 5, grey: 1 };
  const DIG = NAMES.slice(0, 10).map((c, i) => [c, cap(c) + ' (' + i + ')']);
  function resSvg(bands, nb) {
    const body = nb === 4 ? '#d8c08e' : '#86acd0', xs = nb === 4 ? [100, 128, 156, 246] : nb === 5 ? [96, 120, 144, 168, 246] : [94, 116, 138, 160, 236, 262];
    let s = '<svg viewBox="0 0 360 100" width="100%" style="max-width:440px;display:block;margin:6px auto" role="img" aria-label="Resistor ' + bands.join(' ') + '">' +
      '<line x1="4" y1="50" x2="356" y2="50" stroke="#a7a7a7" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="68" y="20" width="224" height="60" rx="24" fill="' + body + '" stroke="rgba(0,0,0,.3)"/>';
    bands.forEach((b, i) => { if (COL[b]) s += '<rect x="' + xs[i] + '" y="20" width="14" height="60" fill="' + COL[b] + '"' + (b === 'white' || b === 'silver' ? ' stroke="rgba(0,0,0,.25)"' : '') + '/>'; });
    return s + '<rect x="68" y="20" width="224" height="20" rx="10" fill="rgba(255,255,255,.18)"/></svg>';
  }
  UC.add({
    id: 'resistor-color-code', cat: 'electronics', name: 'Resistor Color Code', glyph: '▮▮▮', popular: true,
    desc: 'Decode 4, 5 & 6-band resistors — or find the bands for a value',
    keywords: 'resistor color code colour bands 4 band 5 band 6 band decoder ohms tolerance temperature coefficient',
    inputs: [
      { id: 'mode', label: 'Mode', type: 'select', seg: true, options: [['dec', 'Colors → value'], ['enc', 'Value → colors']], value: 'dec' },
      { id: 'nb', label: 'Bands', type: 'select', seg: true, options: [[4, '4 band'], [5, '5 band'], [6, '6 band']], value: 4 },
      { id: 'b1', label: '1st digit', type: 'select', options: DIG, value: 'yellow', third: true, show: (v) => v.mode === 'dec' },
      { id: 'b2', label: '2nd digit', type: 'select', options: DIG, value: 'violet', third: true, show: (v) => v.mode === 'dec' },
      { id: 'b3', label: '3rd digit', type: 'select', options: DIG, value: 'black', third: true, show: (v) => v.mode === 'dec' && v.nb >= 5 },
      { id: 'mul', label: 'Multiplier', type: 'select', options: Object.keys(MUL).map((c) => [c, cap(c) + ' (×' + F.sig(MUL[c], 3) + ')']), value: 'red', third: true, show: (v) => v.mode === 'dec' },
      { id: 'R', label: 'Resistance', type: 'number', value: 4.7, half: true, show: (v) => v.mode === 'enc' },
      { id: 'ru', label: 'Unit', type: 'select', options: RU, value: 1e3, half: true, show: (v) => v.mode === 'enc' },
      { id: 'tol', label: 'Tolerance', type: 'select', options: Object.keys(TOL).map((c) => [c, cap(c) + ' (±' + TOL[c] + '%)']), value: 'gold', third: true },
      { id: 'tc', label: 'Temp. coefficient', type: 'select', options: Object.keys(TC).map((c) => [c, cap(c) + ' (' + TC[c] + ' ppm/K)']), value: 'brown', third: true, show: (v) => v.nb === 6 }
    ],
    compute(v) {
      const nb = Number(v.nb), nd = nb === 4 ? 2 : 3;
      let digits, mul, Rv, note = '';
      if (v.mode === 'dec') {
        digits = [v.b1, v.b2, v.b3].slice(0, nd); mul = v.mul;
        Rv = Number(digits.map((c) => NAMES.indexOf(c)).join('')) * MUL[mul];
      } else {
        const Rin = v.R * v.ru; if (!(Rin > 0)) UC.fail('Enter a positive resistance.');
        let e = Math.floor(Math.log10(Rin)) - (nd - 1), sig = Math.round(Rin / Math.pow(10, e));
        if (sig >= Math.pow(10, nd)) { sig = Math.round(sig / 10); e++; }
        if (e < -2 || e > 9) UC.fail('That value is outside the color-code range (0.1 Ω – 999 GΩ).');
        digits = String(sig).padStart(nd, '0').split('').map((d) => NAMES[Number(d)]);
        mul = Object.keys(MUL).find((c) => Math.abs(Math.log10(MUL[c]) - e) < 1e-9);
        Rv = sig * Math.pow(10, e);
        if (Math.abs(Rv - Rin) / Rin > 1e-9) note = 'Rounded to ' + nd + ' significant digits: ' + si(Rv, 'Ω', 4) + '.';
        const std = eVal(Rin, E24, 'near'); if (Math.abs(std - Rin) / Rin > 1e-6) note += (note ? ' ' : '') + 'Nearest E24 standard value: ' + si(std, 'Ω', 3) + '.';
      }
      const bands = digits.concat([mul, v.tol]).concat(nb === 6 ? [v.tc] : []), t = TOL[v.tol];
      return {
        results: [{ label: 'Resistance', value: si(Rv, 'Ω', 4), primary: true, note: '± ' + t + '% · ' + n(Rv, 8) + ' Ω' }, { label: 'Minimum', value: si(Rv * (1 - t / 100), 'Ω', 5) }, { label: 'Maximum', value: si(Rv * (1 + t / 100), 'Ω', 5) }, nb === 6 ? { label: 'Temperature coefficient', value: TC[v.tc] + ' ppm/K' } : null, { label: 'Bands', value: bands.map(cap).join(' · '), wide: true }].filter(Boolean),
        note,
        html: '<div class="card-title"><b>Your resistor</b><span>' + nb + '-band · read from the side opposite the tolerance band</span></div>' + resSvg(bands, nb),
        steps: [S.f('Digits ' + digits.map((c) => NAMES.indexOf(c)).join('') + ' × ' + F.sig(MUL[mul], 3) + ' = ' + n(Rv) + ' Ω'), 'Tolerance band ' + cap(v.tol) + ' = ±' + t + '%']
      };
    },
    related: ['smd-resistor-code', 'resistor-combination', 'ohms-law']
  });

  const E96 = [100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130, 133, 137, 140, 143, 147, 150, 154, 158, 162, 165, 169, 174, 178, 182, 187, 191, 196, 200, 205, 210, 215, 221, 226, 232, 237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309, 316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412, 422, 432, 442, 453, 464, 475, 487, 499, 511, 523, 536, 549, 562, 576, 590, 604, 619, 634, 649, 665, 681, 698, 715, 732, 750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976];
  const EIAL = { Z: 0.001, Y: 0.01, R: 0.01, X: 0.1, S: 0.1, A: 1, B: 10, H: 10, C: 100, D: 1e3, E: 1e4, F: 1e5 };
  UC.add({
    id: 'smd-resistor-code', cat: 'electronics', name: 'SMD Resistor Code', glyph: '472',
    desc: 'Decode 3-digit, 4-digit, R-notation and EIA-96 SMD markings',
    keywords: 'smd resistor code marking 3 digit 4 digit eia-96 eia96 r notation surface mount chip resistor',
    inputs: [{ id: 'code', label: 'Code printed on the resistor', type: 'text', value: '472', placeholder: 'e.g. 472, 1002, 4R7, 01C' }, { type: 'info', html: 'Examples: <code>103</code> = 10 kΩ, <code>4991</code> = 4.99 kΩ, <code>R22</code> = 0.22 Ω, <code>68X</code> = 49.9 Ω (EIA-96).' }],
    compute(v) {
      const c = String(v.code).trim().toUpperCase().replace(/\s+/g, ''); let Rv, kind, tol, st;
      let m;
      if (/^0+$/.test(c)) { Rv = 0; kind = 'Zero-ohm jumper'; tol = '—'; st = 'All zeros = 0 Ω link.'; }
      else if ((m = /^(\d{2})([ZYRXSABHCDEF])$/.exec(c)) && Number(m[1]) >= 1 && Number(m[1]) <= 96) { Rv = E96[Number(m[1]) - 1] * EIAL[m[2]]; kind = 'EIA-96 (1%)'; tol = '±1%'; st = 'Code ' + m[1] + ' → ' + E96[Number(m[1]) - 1] + ', letter ' + m[2] + ' → ×' + EIAL[m[2]]; }
      else if ((m = /^(\d*)R(\d*)$/.exec(c)) && (m[1] || m[2])) { Rv = Number((m[1] || '0') + '.' + (m[2] || '0')); kind = 'R notation (decimal point)'; tol = 'typically ±1–5%'; st = 'R marks the decimal point: ' + c + ' = ' + Rv + ' Ω'; }
      else if (/^\d{3}$/.test(c)) { Rv = Number(c.slice(0, 2)) * Math.pow(10, Number(c[2])); kind = '3-digit (E24, usually ±5%)'; tol = '±5%'; st = c.slice(0, 2) + ' × 10^' + c[2] + ' = ' + n(Rv) + ' Ω'; }
      else if (/^\d{4}$/.test(c)) { Rv = Number(c.slice(0, 3)) * Math.pow(10, Number(c[3])); kind = '4-digit (E96, usually ±1%)'; tol = '±1%'; st = c.slice(0, 3) + ' × 10^' + c[3] + ' = ' + n(Rv) + ' Ω'; }
      else UC.fail('Unrecognized code. Use 3 or 4 digits (472, 1002), R-notation (4R7) or EIA-96 (01C).');
      return { results: [{ label: 'Resistance', value: si(Rv, 'Ω', 4), primary: true, note: n(Rv, 8) + ' Ω' }, { label: 'Code type', value: kind }, { label: 'Tolerance', value: tol }], steps: [st] };
    },
    related: ['resistor-color-code']
  });

  UC.add({
    id: 'resistor-combination', cat: 'electronics', name: 'Series & Parallel Resistors', glyph: 'R∥R',
    desc: 'Total resistance, current & power for any list of resistors',
    keywords: 'resistors in series parallel equivalent resistance total combination network',
    inputs: [
      { id: 'list', label: 'Resistor values (Ω — k, M suffixes OK)', type: 'textarea', value: '100\n220\n4.7k\n1k', rows: 5 },
      { id: 'V', label: 'Applied voltage (optional)', type: 'number', suf: 'V', value: 12, optional: true }
    ],
    compute(v) {
      const rs = String(v.list).split(/[\s,;]+/).filter(Boolean).map((t) => parseSI(t, 1));
      if (!rs.length) UC.fail('Enter at least one resistor.'); if (rs.some((r) => !(r > 0))) UC.fail('Resistances must be positive.');
      const Rs = M.sum(rs), Rp = 1 / M.sum(rs.map((r) => 1 / r)), V = v.V, hv = !isNaN(V);
      const rows = rs.map((r, i) => [i + 1, si(r, 'Ω'), r / Rs * 100, Rp / r * 100].concat(hv ? [si(V * r / Rs, 'V'), si(V / r, 'A'), si(V * V / r, 'W')] : []));
      return {
        results: [{ label: 'Series total', value: si(Rs, 'Ω', 5), primary: true, note: 'R = R₁ + R₂ + …' }, { label: 'Parallel total', value: si(Rp, 'Ω', 5), note: '1/R = 1/R₁ + 1/R₂ + …' }, { label: 'Count', value: rs.length, fmt: 'int' }, hv ? { label: 'Series current', value: si(V / Rs, 'A'), note: 'power ' + si(V * V / Rs, 'W') } : null, hv ? { label: 'Parallel current', value: si(V / Rp, 'A'), note: 'power ' + si(V * V / Rp, 'W') } : null].filter(Boolean),
        tables: [{ title: 'Per resistor', cols: ['#', 'R', 'Series V share', 'Parallel I share'].concat(hv ? ['V (series)', 'I (parallel)', 'P (parallel)'] : []), rows, fmts: ['int', 'text', 'pct:2', 'pct:2'] }],
        steps: [S.f('R_series = ' + rs.map((r) => n(r, 4)).join(' + ') + ' = ' + n(Rs) + ' Ω'), S.f('1/R_parallel = ' + rs.map((r) => '1/' + n(r, 4)).join(' + ') + ' = ' + n(1 / Rp) + ' S → R = ' + n(Rp) + ' Ω')]
      };
    },
    related: ['capacitor-combination', 'ohms-law', 'voltage-divider']
  });

  UC.add({
    id: 'capacitor-combination', cat: 'electronics', name: 'Series & Parallel Capacitors', glyph: 'C∥C',
    desc: 'Equivalent capacitance, charge & stored energy',
    keywords: 'capacitors in series parallel equivalent capacitance total combination farad',
    inputs: [
      { id: 'list', label: 'Capacitor values (p, n, u suffixes OK)', type: 'textarea', value: '10\n4.7\n22', rows: 4 },
      { id: 'cu', label: 'Unit for bare numbers', type: 'select', options: CU, value: 1e-6, half: true },
      { id: 'V', label: 'Voltage (optional)', type: 'number', suf: 'V', value: 12, optional: true, half: true }
    ],
    compute(v) {
      const cs = String(v.list).split(/[\s,;]+/).filter(Boolean).map((t) => parseSI(t, v.cu));
      if (!cs.length) UC.fail('Enter at least one capacitor.'); if (cs.some((c) => !(c > 0))) UC.fail('Capacitances must be positive.');
      const Cp = M.sum(cs), Cs = 1 / M.sum(cs.map((c) => 1 / c)), V = v.V, hv = !isNaN(V);
      return {
        results: [{ label: 'Parallel total', value: si(Cp, 'F', 5), primary: true, note: 'C = C₁ + C₂ + …' }, { label: 'Series total', value: si(Cs, 'F', 5), note: '1/C = 1/C₁ + 1/C₂ + …' }, hv ? { label: 'Parallel: charge & energy', value: si(Cp * V, 'C'), note: si(0.5 * Cp * V * V, 'J') + ' stored' } : null, hv ? { label: 'Series: charge & energy', value: si(Cs * V, 'C'), note: si(0.5 * Cs * V * V, 'J') + ' stored' } : null].filter(Boolean),
        tables: hv ? [{ title: 'Series voltage split', cols: ['#', 'C', 'Voltage across (series)', 'Charge (parallel)'], rows: cs.map((c, i) => [i + 1, si(c, 'F'), si(Cs * V / c, 'V'), si(c * V, 'C')]), fmts: ['int'] }] : [],
        steps: [S.f('C_parallel = ' + cs.map((c) => si(c, 'F')).join(' + ') + ' = ' + si(Cp, 'F', 6)), S.f('1/C_series = Σ 1/Cᵢ → C = ' + si(Cs, 'F', 6)), S.note('In series every capacitor carries the same charge, so the smallest capacitor takes the largest voltage.')]
      };
    },
    related: ['resistor-combination', 'rc-time-constant']
  });

  UC.add({
    id: 'voltage-divider', cat: 'electronics', name: 'Voltage Divider', glyph: 'Vout',
    desc: 'Output voltage, loading effect, or the R2 for a target voltage',
    keywords: 'voltage divider resistor divider vout r1 r2 potential divider load',
    inputs: [
      { id: 'mode', label: 'Find', type: 'select', seg: true, options: [['vout', 'Output voltage'], ['r2', 'R2 for target']], value: 'vout' },
      { id: 'vin', label: 'Input voltage', type: 'number', suf: 'V', value: 12, half: true },
      { id: 'vt', label: 'Target output', type: 'number', suf: 'V', value: 3.3, half: true, show: (v) => v.mode === 'r2' },
      { id: 'ru', label: 'Resistor unit', type: 'select', options: RU, value: 1e3, half: true },
      { id: 'r1', label: 'R1 (top)', type: 'number', value: 10, half: true },
      { id: 'r2', label: 'R2 (bottom)', type: 'number', value: 4.7, half: true, show: (v) => v.mode === 'vout' },
      { id: 'rl', label: 'Load resistance (optional)', type: 'number', value: '', optional: true, half: true }
    ],
    compute(v) {
      const u = v.ru, R1 = v.r1 * u, RLd = v.rl * u, hasL = v.rl > 0, par = (a, b) => (hasL ? a * b / (a + b) : a);
      if (!(R1 > 0)) UC.fail('R1 must be positive.');
      let R2, st = [];
      if (v.mode === 'vout') R2 = v.r2 * u;
      else {
        if (!(v.vt > 0 && v.vt < v.vin)) UC.fail('Target must be between 0 and the input voltage.');
        const Re = v.vt * R1 / (v.vin - v.vt); st.push(S.f('R2_eff = Vout·R1 / (Vin − Vout) = ' + n(Re) + ' Ω'));
        if (hasL && Re >= RLd) UC.fail('Load is too heavy — reduce R1.');
        R2 = hasL ? 1 / (1 / Re - 1 / RLd) : Re; if (hasL) st.push(S.f('R2 = 1 / (1/R2_eff − 1/R_L) = ' + n(R2) + ' Ω'));
      }
      if (!(R2 > 0)) UC.fail('R2 must be positive.');
      const Re = par(R2, RLd), Vo = v.vin * Re / (R1 + Re), I = v.vin / (R1 + Re), Vu = v.vin * R2 / (R1 + R2);
      const res = [{ label: v.mode === 'vout' ? 'Output voltage' : 'Required R2', value: v.mode === 'vout' ? si(Vo, 'V', 5) : si(R2, 'Ω', 5), primary: true, note: v.mode === 'vout' ? 'ratio ' + n(Vo / v.vin, 4) : '' }];
      if (v.mode === 'r2') { const s24 = eVal(R2, E24), Vs = v.vin * par(s24, RLd) / (R1 + par(s24, RLd)); res.push({ label: 'Nearest E24 value', value: si(s24, 'Ω', 3), note: 'gives ' + si(Vs, 'V', 4) + ' (' + F.pct((Vs / v.vt - 1) * 100, 2) + ')' }); }
      res.push({ label: 'Divider current', value: si(I, 'A') }, { label: 'Power in R1', value: si(I * I * R1, 'W') }, { label: 'Power in R2', value: si(Vo * Vo / R2, 'W') });
      if (hasL) res.push({ label: 'Unloaded output', value: si(Vu, 'V', 5), note: 'load drops it by ' + F.pct((1 - Vo / Vu) * 100, 2), tone: Vo / Vu < 0.95 ? 'warn' : undefined });
      res.push({ label: 'Output (Thevenin) resistance', value: si(R1 * R2 / (R1 + R2), 'Ω') });
      return { results: res, steps: st.concat([S.f('Vout = Vin · R2' + (hasL ? '∥R_L' : '') + ' / (R1 + R2' + (hasL ? '∥R_L' : '') + ') = ' + n(v.vin) + ' × ' + n(Re) + ' / ' + n(R1 + Re) + ' = ' + n(Vo) + ' V')]) };
    },
    related: ['ohms-law', 'resistor-combination']
  });

  const LEDV = { red: [2.0, 'Red'], orange: [2.1, 'Orange'], yellow: [2.1, 'Yellow'], green: [2.2, 'Green (standard)'], tgreen: [3.0, 'True green'], blue: [3.2, 'Blue'], white: [3.2, 'White'], uv: [3.4, 'UV'], ir: [1.3, 'Infrared'] };
  UC.add({
    id: 'led-resistor', cat: 'electronics', name: 'LED Resistor Calculator', glyph: 'LED',
    desc: 'Current-limiting resistor value, power rating & standard part',
    keywords: 'led resistor current limiting series resistor forward voltage ma',
    inputs: [
      { id: 'vs', label: 'Supply voltage', type: 'number', suf: 'V', value: 5, half: true },
      { id: 'col', label: 'LED color', type: 'select', options: Object.keys(LEDV).map((k) => [k, LEDV[k][1] + ' (~' + LEDV[k][0] + ' V)']).concat([['custom', 'Custom Vf']]), value: 'red', half: true },
      { id: 'vf', label: 'Forward voltage', type: 'number', suf: 'V', value: 2, half: true, show: (v) => v.col === 'custom' },
      { id: 'ma', label: 'LED current', type: 'number', suf: 'mA', value: 20, half: true },
      { id: 'cnt', label: 'LEDs in series', type: 'number', value: 1, half: true, step: 1, min: 1 },
      { id: 'ser', label: 'Standard series', type: 'select', seg: true, options: [['E12', 'E12'], ['E24', 'E24']], value: 'E12', half: true }
    ],
    compute(v) {
      const vf = v.col === 'custom' ? v.vf : LEDV[v.col][0], I = v.ma / 1000, nL = Math.max(1, Math.round(v.cnt)), drop = v.vs - nL * vf;
      if (!(I > 0)) UC.fail('Current must be positive.');
      if (drop <= 0) UC.fail('Supply (' + v.vs + ' V) is not above the total LED forward voltage (' + n(nL * vf, 4) + ' V).');
      const Rr = drop / I, Rs = eVal(Rr, v.ser === 'E24' ? E24 : E12, 'up'), Ia = drop / Rs, Pr = Ia * Ia * Rs;
      const rating = [0.125, 0.25, 0.5, 1, 2, 3, 5, 10].find((w) => w >= 2 * Pr) || 2 * Pr;
      return {
        results: [{ label: 'Exact resistor', value: si(Rr, 'Ω', 4), note: '(Vs − n·Vf) / I' }, { label: 'Standard resistor (' + v.ser + ')', value: si(Rs, 'Ω', 3), primary: true, note: 'next value up → ' + F.num(Ia * 1000, 2) + ' mA' }, { label: 'Resistor power', value: si(Pr, 'W'), note: 'use ≥ ' + (rating < 1 ? '1/' + Math.round(1 / rating) : rating) + ' W' }, { label: 'LED power (each)', value: si(vf * Ia, 'W') }, { label: 'Efficiency', value: nL * vf / v.vs * 100, fmt: 'pct:1', note: 'power reaching the LEDs', tone: nL * vf / v.vs < 0.4 ? 'warn' : undefined }],
        steps: [S.f('R = (Vs − n·Vf) / I = (' + n(v.vs) + ' − ' + nL + ' × ' + n(vf) + ') / ' + n(I) + ' = ' + n(Rr) + ' Ω'), S.f('Round up to ' + si(Rs, 'Ω', 3) + ' → I = ' + n(drop) + ' / ' + n(Rs) + ' = ' + n(Ia * 1000, 4) + ' mA'), S.f('P = I²R = ' + n(Pr) + ' W (double it for the rating)')]
      };
    },
    related: ['ohms-law', 'resistor-color-code']
  });

  UC.add({
    id: 'rc-time-constant', cat: 'electronics', name: 'RC Time Constant', glyph: 'τ=RC', charts: true,
    desc: 'Capacitor charge & discharge curves, τ and 5τ',
    keywords: 'rc time constant tau capacitor charging discharging exponential resistor capacitor circuit',
    inputs: [
      { id: 'r', label: 'Resistance', type: 'number', value: 10, half: true }, { id: 'ru', label: 'Unit', type: 'select', options: RU, value: 1e3, half: true },
      { id: 'c', label: 'Capacitance', type: 'number', value: 100, half: true }, { id: 'cu', label: 'Unit', type: 'select', options: CU, value: 1e-6, half: true },
      { id: 'vs', label: 'Supply / initial voltage', type: 'number', suf: 'V', value: 5, half: true },
      { id: 't', label: 'Time of interest (optional)', type: 'number', suf: 's', value: '', optional: true, half: true }
    ],
    compute(v) {
      const Rr = v.r * v.ru, C = v.c * v.cu, tau = Rr * C;
      if (!(tau > 0)) UC.fail('R and C must be positive.');
      const [ts, tl] = tscale(5 * tau), pts = (f) => M.range(101, (i) => { const t = 5 * tau * i / 100; return { x: t / ts, y: f(t) }; });
      const ch = (t) => v.vs * (1 - Math.exp(-t / tau)), dis = (t) => v.vs * Math.exp(-t / tau), ht = !isNaN(v.t);
      return {
        results: [{ label: 'Time constant τ', value: si(tau, 's', 4), primary: true, note: '63.2% charged after τ' }, { label: 'Full charge (5τ)', value: si(5 * tau, 's', 4), note: '99.3%' }, { label: 'Time to 50%', value: si(tau * Math.LN2, 's', 4), note: 'τ · ln 2' }, { label: 'Initial current', value: si(v.vs / Rr, 'A') }, { label: 'Stored energy (full)', value: si(0.5 * C * v.vs * v.vs, 'J') }, { label: 'Cutoff frequency', value: si(1 / (TAU * tau), 'Hz', 4), note: '1 / (2πRC)' }].concat(ht ? [{ label: 'Voltage at t (charging)', value: si(ch(v.t), 'V', 4), note: 'discharging: ' + si(dis(v.t), 'V', 4) }] : []),
        charts: [{ type: 'line', title: 'Capacitor voltage', sub: 'charging and discharging through R', wide: true, xLinear: true, xTitle: 'time (' + tl + ')', yTitle: 'Vc (V)', labels: null, series: [{ label: 'Charging', data: pts(ch), fill: true }, { label: 'Discharging', data: pts(dis), color: UC.color(2) }, { label: 'Current (charging) ×R', data: pts((t) => v.vs * Math.exp(-t / tau)), color: UC.color(8), dashed: true, width: 1.2, hidden: true }] }],
        tables: [{ title: 'Time constants', cols: ['Multiple', 'Time', '% charged', 'V charging', 'V discharging'], rows: [0.5, 1, 2, 3, 4, 5].map((k) => [k + ' τ', si(k * tau, 's', 4), (1 - Math.exp(-k)) * 100, ch(k * tau), dis(k * tau)]), fmts: ['text', 'text', 'pct:2', 'num:4', 'num:4'] }],
        steps: [S.f('τ = R · C = ' + si(Rr, 'Ω') + ' × ' + si(C, 'F') + ' = ' + si(tau, 's', 5)), S.f('Charging: V(t) = Vs · (1 − e^(−t/τ))'), S.f('Discharging: V(t) = V₀ · e^(−t/τ)'), ht ? S.f('At t = ' + n(v.t) + ' s: V = ' + n(ch(v.t), 5) + ' V (charging)') : null]
      };
    },
    related: ['rl-time-constant', 'filter-cutoff', 'timer-555']
  });

  UC.add({
    id: 'rl-time-constant', cat: 'electronics', name: 'RL Time Constant', glyph: 'τ=L/R', charts: true,
    desc: 'Inductor current rise & decay, τ and stored energy',
    keywords: 'rl time constant tau inductor current rise decay resistor inductor circuit',
    inputs: [
      { id: 'r', label: 'Resistance', type: 'number', value: 100, half: true }, { id: 'ru', label: 'Unit', type: 'select', options: RU, value: 1, half: true },
      { id: 'l', label: 'Inductance', type: 'number', value: 10, half: true }, { id: 'lu', label: 'Unit', type: 'select', options: LU, value: 1e-3, half: true },
      { id: 'vs', label: 'Supply voltage', type: 'number', suf: 'V', value: 12 }
    ],
    compute(v) {
      const Rr = v.r * v.ru, L = v.l * v.lu, tau = L / Rr, Im = v.vs / Rr;
      if (!(tau > 0 && isFinite(tau))) UC.fail('R and L must be positive.');
      const [ts, tl] = tscale(5 * tau), pts = (f) => M.range(101, (i) => { const t = 5 * tau * i / 100; return { x: t / ts, y: f(t) * 1000 }; });
      return {
        results: [{ label: 'Time constant τ', value: si(tau, 's', 4), primary: true, note: 'L / R' }, { label: 'Final current', value: si(Im, 'A', 4), note: 'V / R' }, { label: 'Time to 99.3% (5τ)', value: si(5 * tau, 's', 4) }, { label: 'Stored energy', value: si(0.5 * L * Im * Im, 'J'), note: '½LI²' }, { label: 'Cutoff frequency', value: si(Rr / (TAU * L), 'Hz', 4), note: 'R / (2πL)' }],
        charts: [{ type: 'line', title: 'Inductor current', wide: true, xLinear: true, xTitle: 'time (' + tl + ')', yTitle: 'I (mA)', labels: null, series: [{ label: 'Rise', data: pts((t) => Im * (1 - Math.exp(-t / tau))), fill: true }, { label: 'Decay', data: pts((t) => Im * Math.exp(-t / tau)), color: UC.color(2) }] }],
        tables: [{ title: 'Time constants', cols: ['Multiple', 'Time', 'I rising', 'I decaying'], rows: [1, 2, 3, 4, 5].map((k) => [k + ' τ', si(k * tau, 's', 4), si(Im * (1 - Math.exp(-k)), 'A', 4), si(Im * Math.exp(-k), 'A', 4)]) }],
        steps: [S.f('τ = L / R = ' + si(L, 'H') + ' / ' + si(Rr, 'Ω') + ' = ' + si(tau, 's', 5)), S.f('I(t) = (V/R) · (1 − e^(−t/τ))'), S.f('E = ½ L I² = ' + n(0.5 * L * Im * Im) + ' J')]
      };
    },
    related: ['rc-time-constant', 'reactance-impedance']
  });

  const FT = [['rcl', 'RC low-pass (1st order)'], ['rch', 'RC high-pass (1st order)'], ['rll', 'RL low-pass (1st order)'], ['rlh', 'RL high-pass (1st order)'], ['bp', 'Series RLC band-pass (across R)'], ['lp2', 'RLC low-pass (2nd order, across C)']];
  UC.add({
    id: 'filter-cutoff', cat: 'electronics', name: 'Filter Cutoff & Bode Plot', glyph: 'f꜀', charts: true,
    desc: 'Cutoff/center frequency, Q and magnitude & phase response',
    keywords: 'filter cutoff frequency low pass high pass band pass rc rl rlc bode plot -3db corner frequency q factor',
    inputs: [
      { id: 'type', label: 'Filter type', type: 'select', options: FT, value: 'rcl' },
      { id: 'r', label: 'Resistance', type: 'number', value: 1, half: true }, { id: 'ru', label: 'Unit', type: 'select', options: RU, value: 1e3, half: true },
      { id: 'c', label: 'Capacitance', type: 'number', value: 100, half: true, show: (v) => !/^rl[lh]$/.test(v.type) }, { id: 'cu', label: 'Unit', type: 'select', options: CU, value: 1e-9, half: true, show: (v) => !/^rl[lh]$/.test(v.type) },
      { id: 'l', label: 'Inductance', type: 'number', value: 10, half: true, show: (v) => !/^rc/.test(v.type) }, { id: 'lu', label: 'Unit', type: 'select', options: LU, value: 1e-3, half: true, show: (v) => !/^rc/.test(v.type) },
      { id: 'ft', label: 'Test frequency (optional)', type: 'number', suf: 'Hz', value: '', optional: true }
    ],
    compute(v) {
      const Rr = v.r * v.ru, C = v.c * v.cu, L = v.l * v.lu, t = v.type;
      if (!(Rr > 0)) UC.fail('Resistance must be positive.');
      if (t !== 'rll' && t !== 'rlh' && !(C > 0)) UC.fail('Capacitance must be positive.');
      if (!/^rc/.test(t) && !(L > 0)) UC.fail('Inductance must be positive.');
      const first = /^r[cl][lh]$/.test(t), fc = /^rc/.test(t) ? 1 / (TAU * Rr * C) : first ? Rr / (TAU * L) : 1 / (TAU * Math.sqrt(L * C));
      const Q = first ? NaN : Math.sqrt(L / C) / Rr;
      const H = (f) => {
        const x = f / fc;
        if (t === 'rcl' || t === 'rll') return [1 / Math.sqrt(1 + x * x), -Math.atan(x) * 180 / Math.PI];
        if (t === 'rch' || t === 'rlh') return [x / Math.sqrt(1 + x * x), 90 - Math.atan(x) * 180 / Math.PI];
        if (t === 'bp') { const y = Q * (x - 1 / x); return [1 / Math.sqrt(1 + y * y), -Math.atan(y) * 180 / Math.PI]; }
        return [1 / Math.sqrt(Math.pow(1 - x * x, 2) + Math.pow(x / Q, 2)), -Math.atan2(x / Q, 1 - x * x) * 180 / Math.PI];
      };
      const fs = M.range(181, (i) => fc * Math.pow(10, -3 + 6 * i / 180)), db = (f) => 20 * Math.log10(H(f)[0]);
      const res = [{ label: first ? 'Cutoff frequency (−3 dB)' : t === 'bp' ? 'Center frequency f₀' : 'Natural frequency f₀', value: si(fc, 'Hz', 5), primary: true, note: 'ω = ' + si(TAU * fc, 'rad/s', 4) }];
      if (first) res.push({ label: 'Time constant τ', value: si(1 / (TAU * fc), 's', 4) }, { label: 'Roll-off', value: '20 dB/decade', note: '6 dB/octave' });
      else res.push({ label: 'Quality factor Q', value: Q, fmt: 'sig:4', note: t === 'lp2' ? (Q > 0.7071 ? 'peaking ' + F.num(20 * Math.log10(Q / Math.sqrt(1 - 1 / (4 * Q * Q))) || 0, 2) + ' dB' : 'no peaking (Q ≤ 0.707)') : '' }, t === 'bp' ? { label: 'Bandwidth', value: si(fc / Q, 'Hz', 4), note: 'f₀ / Q' } : { label: 'Roll-off', value: '40 dB/decade' }, { label: 'Damping ratio ζ', value: 1 / (2 * Q), fmt: 'sig:4' });
      if (v.ft > 0) { const [g, ph] = H(v.ft); res.push({ label: 'At ' + si(v.ft, 'Hz', 4), value: F.num(20 * Math.log10(g), 2) + ' dB', note: 'gain ' + n(g, 4) + ' · phase ' + F.num(ph, 1) + '°' }); }
      return {
        results: res,
        charts: [{ type: 'line', title: 'Bode magnitude', sub: 'gain in dB vs frequency (log scale)', wide: true, xLinear: true, xTitle: 'Frequency (Hz)', yTitle: 'Gain (dB)', beginAtZero: false, labels: null, series: [{ label: 'Gain (dB)', data: fs.map((f) => ({ x: f, y: db(f) })), width: 2.6 }, { label: '−3 dB', data: [{ x: fs[0], y: -3 }, { x: fs[180], y: -3 }], dashed: true, width: 1, color: UC.color(8) }], options: logX('Hz') },
          { type: 'line', title: 'Bode phase', wide: true, xLinear: true, xTitle: 'Frequency (Hz)', yTitle: 'Phase (°)', beginAtZero: false, labels: null, series: [{ label: 'Phase (°)', data: fs.map((f) => ({ x: f, y: H(f)[1] })), color: UC.color(2) }], options: logX('Hz') }],
        steps: [first ? S.f(/^rc/.test(t) ? 'f꜀ = 1 / (2πRC) = 1 / (2π × ' + si(Rr, 'Ω') + ' × ' + si(C, 'F') + ') = ' + si(fc, 'Hz', 5) : 'f꜀ = R / (2πL) = ' + si(Rr, 'Ω') + ' / (2π × ' + si(L, 'H') + ') = ' + si(fc, 'Hz', 5)) : S.f('f₀ = 1 / (2π√(LC)) = ' + si(fc, 'Hz', 5)), first ? null : S.f('Q = (1/R)·√(L/C) = ' + n(Q, 5)), S.f(t === 'rcl' || t === 'rll' ? '|H| = 1 / √(1 + (f/f꜀)²)' : t === 'rch' || t === 'rlh' ? '|H| = (f/f꜀) / √(1 + (f/f꜀)²)' : t === 'bp' ? '|H| = 1 / √(1 + Q²(f/f₀ − f₀/f)²)' : '|H| = 1 / √((1 − x²)² + (x/Q)²),  x = f/f₀')]
      };
    },
    related: ['rc-time-constant', 'lc-resonance', 'reactance-impedance', 'decibel']
  });

  UC.add({
    id: 'lc-resonance', cat: 'electronics', name: 'LC Resonant Frequency', glyph: 'f₀',
    desc: 'Resonant frequency of an LC tank — or the L or C for a target',
    keywords: 'lc resonant frequency resonance tank circuit oscillator inductor capacitor tuning',
    inputs: [
      { id: 'mode', label: 'Find', type: 'select', seg: true, options: [['f', 'Frequency'], ['C', 'Capacitance'], ['L', 'Inductance']], value: 'f' },
      { id: 'l', label: 'Inductance', type: 'number', value: 10, half: true, show: (v) => v.mode !== 'L' }, { id: 'lu', label: 'Unit', type: 'select', options: LU, value: 1e-6, half: true, show: (v) => v.mode !== 'L' },
      { id: 'c', label: 'Capacitance', type: 'number', value: 100, half: true, show: (v) => v.mode !== 'C' }, { id: 'cu', label: 'Unit', type: 'select', options: CU, value: 1e-12, half: true, show: (v) => v.mode !== 'C' },
      { id: 'f', label: 'Target frequency', type: 'number', value: 10.7, half: true, show: (v) => v.mode !== 'f' }, { id: 'fu', label: 'Unit', type: 'select', options: FU, value: 1e6, half: true, show: (v) => v.mode !== 'f' }
    ],
    compute(v) {
      let L = v.l * v.lu, C = v.c * v.cu, f = v.f * v.fu;
      if (v.mode === 'f') { if (!(L > 0 && C > 0)) UC.fail('L and C must be positive.'); f = 1 / (TAU * Math.sqrt(L * C)); }
      else if (v.mode === 'C') { if (!(L > 0 && f > 0)) UC.fail('L and f must be positive.'); C = 1 / (Math.pow(TAU * f, 2) * L); }
      else { if (!(C > 0 && f > 0)) UC.fail('C and f must be positive.'); L = 1 / (Math.pow(TAU * f, 2) * C); }
      return {
        results: [{ label: { f: 'Resonant frequency', C: 'Required capacitance', L: 'Required inductance' }[v.mode], value: { f: si(f, 'Hz', 5), C: si(C, 'F', 5), L: si(L, 'H', 5) }[v.mode], primary: true }, { label: 'Angular frequency ω₀', value: si(TAU * f, 'rad/s', 4) }, { label: 'Period', value: si(1 / f, 's', 4) }, { label: 'Wavelength (free space)', value: si(299792458 / f, 'm', 4) }, { label: 'Reactance at f₀', value: si(TAU * f * L, 'Ω', 4), note: 'X_L = X_C' }, { label: 'Characteristic impedance', value: si(Math.sqrt(L / C), 'Ω', 4), note: '√(L/C)' }],
        steps: [S.f('f₀ = 1 / (2π√(LC))'), S.f({ f: 'f₀ = 1 / (2π√(' + si(L, 'H') + ' × ' + si(C, 'F') + ')) = ' + si(f, 'Hz', 6), C: 'C = 1 / ((2πf)²·L) = ' + si(C, 'F', 6), L: 'L = 1 / ((2πf)²·C) = ' + si(L, 'H', 6) }[v.mode])]
      };
    },
    related: ['filter-cutoff', 'reactance-impedance']
  });

  UC.add({
    id: 'reactance-impedance', cat: 'electronics', name: 'Reactance & Impedance', glyph: 'X, Z', charts: true,
    desc: 'Capacitive & inductive reactance and series RLC impedance',
    keywords: 'reactance impedance capacitive inductive xc xl series rlc phase angle ac circuit',
    inputs: [
      { id: 'f', label: 'Frequency', type: 'number', value: 1, half: true }, { id: 'fu', label: 'Unit', type: 'select', options: FU, value: 1e3, half: true },
      { id: 'r', label: 'Resistance (series)', type: 'number', suf: 'Ω', value: 100 },
      { id: 'useL', label: 'Include inductor', type: 'toggle', value: true },
      { id: 'l', label: 'Inductance', type: 'number', value: 10, half: true, show: (v) => v.useL }, { id: 'lu', label: 'Unit', type: 'select', options: LU, value: 1e-3, half: true, show: (v) => v.useL },
      { id: 'useC', label: 'Include capacitor', type: 'toggle', value: true },
      { id: 'c', label: 'Capacitance', type: 'number', value: 1, half: true, show: (v) => v.useC }, { id: 'cu', label: 'Unit', type: 'select', options: CU, value: 1e-6, half: true, show: (v) => v.useC },
      { id: 'vr', label: 'Applied voltage (optional, RMS)', type: 'number', suf: 'V', value: 10, optional: true }
    ],
    compute(v) {
      const f = v.f * v.fu, L = v.useL ? v.l * v.lu : 0, C = v.useC ? v.c * v.cu : 0;
      if (!(f > 0)) UC.fail('Frequency must be positive.'); if (v.useC && !(C > 0)) UC.fail('Capacitance must be positive.');
      const XL = (q) => TAU * q * L, XC = (q) => (C ? 1 / (TAU * q * C) : 0), Z = (q) => Math.hypot(v.r, XL(q) - XC(q));
      const X = XL(f) - XC(f), z = Z(f), ph = Math.atan2(X, v.r) * 180 / Math.PI, f0 = L && C ? 1 / (TAU * Math.sqrt(L * C)) : NaN;
      const fc = isNaN(f0) ? f : f0, fs = M.range(121, (i) => fc * Math.pow(10, -2 + 4 * i / 120));
      const res = [{ label: 'Impedance |Z|', value: si(z, 'Ω', 5), primary: true, note: 'Z = ' + n(v.r, 5) + (X >= 0 ? ' + j' : ' − j') + n(Math.abs(X), 5) + ' Ω' }, { label: 'Phase angle', value: ph, fmt: 'num:2', note: '° · ' + (Math.abs(X) < 1e-9 * z ? 'resistive' : X > 0 ? 'inductive (current lags)' : 'capacitive (current leads)') }, v.useL ? { label: 'Inductive reactance X_L', value: si(XL(f), 'Ω', 5), note: '2πfL' } : null, v.useC ? { label: 'Capacitive reactance X_C', value: si(XC(f), 'Ω', 5), note: '1 / (2πfC)' } : null, { label: 'Net reactance', value: si(X, 'Ω', 5) }, { label: 'Power factor', value: v.r / z, fmt: 'num:4' }, !isNaN(f0) ? { label: 'Resonant frequency', value: si(f0, 'Hz', 4) } : null];
      if (!isNaN(v.vr)) res.push({ label: 'Current', value: si(v.vr / z, 'A', 4), note: 'real power ' + si(Math.pow(v.vr / z, 2) * v.r, 'W', 4) });
      const ser = [{ label: '|Z|', data: fs.map((q) => ({ x: q, y: Z(q) })), width: 2.6 }];
      if (v.useL) ser.push({ label: 'X_L', data: fs.map((q) => ({ x: q, y: XL(q) })), color: UC.color(1), dashed: true });
      if (v.useC) ser.push({ label: 'X_C', data: fs.map((q) => ({ x: q, y: XC(q) })), color: UC.color(2), dashed: true });
      ser.push({ label: 'Your f', type: 'scatter', data: [{ x: f, y: z }], color: UC.color(3), radius: 6 });
      return {
        results: res.filter(Boolean),
        charts: [{ type: 'line', title: 'Impedance vs frequency', sub: 'log–log', wide: true, xLinear: true, xTitle: 'Frequency (Hz)', yTitle: 'Ω', labels: null, series: ser, options: { scales: { x: logX('Hz').scales.x, y: { type: 'logarithmic' } } } }],
        steps: [v.useL ? S.f('X_L = 2πfL = 2π × ' + n(f) + ' × ' + si(L, 'H') + ' = ' + n(XL(f)) + ' Ω') : null, v.useC ? S.f('X_C = 1 / (2πfC) = 1 / (2π × ' + n(f) + ' × ' + si(C, 'F') + ') = ' + n(XC(f)) + ' Ω') : null, S.f('|Z| = √(R² + (X_L − X_C)²) = √(' + n(v.r) + '² + ' + n(X) + '²) = ' + n(z) + ' Ω'), S.f('φ = atan((X_L − X_C) / R) = ' + n(ph, 4) + '°')]
      };
    },
    related: ['lc-resonance', 'filter-cutoff', 'ac-power']
  });

  UC.add({
    id: 'ac-power', cat: 'electronics', name: 'AC Power & Power Factor', glyph: 'kVA', charts: true,
    desc: 'Real, reactive & apparent power plus power-factor correction',
    keywords: 'ac power real reactive apparent power factor kw kvar kva three phase single phase correction capacitor',
    inputs: [
      { id: 'ph', label: 'System', type: 'select', seg: true, options: [[1, 'Single-phase'], [3, 'Three-phase']], value: 1 },
      { id: 'v', label: 'Voltage (RMS, line-to-line for 3φ)', type: 'number', suf: 'V', value: 230, half: true },
      { id: 'i', label: 'Current (RMS)', type: 'number', suf: 'A', value: 10, half: true },
      { id: 'pf', label: 'Power factor', type: 'number', value: 0.8, half: true, slider: [0.05, 1, 0.01] },
      { id: 'tpf', label: 'Target power factor', type: 'number', value: 0.95, half: true, slider: [0.05, 1, 0.01] },
      { id: 'f', label: 'Frequency', type: 'select', seg: true, options: [[50, '50 Hz'], [60, '60 Hz']], value: 50 }
    ],
    compute(v) {
      if (!(v.pf > 0 && v.pf <= 1)) UC.fail('Power factor must be between 0 and 1.');
      const k = Number(v.ph) === 3 ? Math.sqrt(3) : 1, Sa = k * v.v * v.i, P = Sa * v.pf, Q = Sa * Math.sin(Math.acos(v.pf)), phi = Math.acos(v.pf) * 180 / Math.PI;
      const t = Math.min(1, Math.max(v.tpf, v.pf)), Q2 = P * Math.tan(Math.acos(t)), Qc = Q - Q2, S2 = P / t, f = Number(v.f);
      const Cc = Number(v.ph) === 3 ? Qc / (3 * TAU * f * v.v * v.v) : Qc / (TAU * f * v.v * v.v);
      return {
        results: [{ label: 'Real power P', value: P / 1000, fmt: 'num:3', primary: true, note: 'kW' }, { label: 'Reactive power Q', value: Q / 1000, fmt: 'num:3', note: 'kVAR' }, { label: 'Apparent power S', value: Sa / 1000, fmt: 'num:3', note: 'kVA' }, { label: 'Phase angle φ', value: phi, fmt: 'num:2', note: '°' }, { label: 'Correction needed', value: Qc / 1000, fmt: 'num:3', note: 'kVAR to reach PF ' + t }, { label: 'Correction capacitance', value: si(Cc, 'F', 4), note: Number(v.ph) === 3 ? 'per phase, delta-connected' : 'in parallel with the load' }, { label: 'Current after correction', value: v.i * v.pf / t, fmt: 'num:2', note: 'A (was ' + n(v.i, 4) + ' A)' }],
        charts: [{ type: 'bar', title: 'Power triangle — before vs after correction', labels: ['Real P (kW)', 'Reactive Q (kVAR)', 'Apparent S (kVA)'], series: [{ label: 'Before', data: [P, Q, Sa].map((x) => x / 1000) }, { label: 'After', data: [P, Q2, S2].map((x) => x / 1000), color: UC.color(1) }], fmt: 'num:2' }],
        steps: [S.f('S = ' + (k > 1 ? '√3 · ' : '') + 'V · I = ' + n(Sa) + ' VA'), S.f('P = S · PF = ' + n(P) + ' W'), S.f('Q = S · sin(acos PF) = ' + n(Q) + ' VAR'), S.f('Q_c = P · (tan φ₁ − tan φ₂) = ' + n(Qc) + ' VAR'), S.f('C = Q_c / (' + (k > 1 ? '3 · ' : '') + '2πf · V²) = ' + si(Cc, 'F', 5))]
      };
    },
    related: ['electricity-cost', 'reactance-impedance', 'wire-voltage-drop']
  });

  const AWG = [[-3, '4/0'], [-2, '3/0'], [-1, '2/0'], [0, '1/0']].concat(M.range(30, (i) => [i + 1, String(i + 1)]));
  const awgD = (g) => 0.127 * Math.pow(92, (36 - g) / 39);
  const MM2 = [0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240];
  const COND = { cu: [1.724e-8, 0.00393, 'Copper'], al: [2.826e-8, 0.00403, 'Aluminium'] };
  UC.add({
    id: 'wire-voltage-drop', cat: 'electronics', name: 'Wire Size & Voltage Drop', glyph: 'AWG',
    desc: 'Voltage drop, losses and the smallest gauge for ≤ 3% drop',
    keywords: 'voltage drop wire gauge awg mm2 cable size copper aluminum length current resistance',
    inputs: [
      { id: 'sys', label: 'Size system', type: 'select', seg: true, options: [['awg', 'AWG'], ['mm', 'mm²']], value: 'awg' },
      { id: 'awg', label: 'Wire gauge', type: 'select', options: AWG.map((a) => [a[0], a[1] + ' AWG']), value: 12, half: true, show: (v) => v.sys === 'awg' },
      { id: 'mm', label: 'Cross-section', type: 'select', options: MM2.map((a) => [a, a + ' mm²']), value: 2.5, half: true, show: (v) => v.sys === 'mm' },
      { id: 'mat', label: 'Conductor', type: 'select', options: Object.keys(COND).map((k) => [k, COND[k][2]]), value: 'cu', half: true },
      { id: 'len', label: 'One-way length', type: 'number', value: 30, half: true }, { id: 'lu', label: 'Unit', type: 'select', options: [['m', 'metres'], ['ft', 'feet']], value: 'm', half: true },
      { id: 'i', label: 'Load current', type: 'number', suf: 'A', value: 15, half: true }, { id: 'v', label: 'Source voltage', type: 'number', suf: 'V', value: 120, half: true },
      { id: 'cir', label: 'Circuit', type: 'select', seg: true, options: [['1', 'DC / single-phase'], ['3', 'Three-phase']], value: '1' },
      { id: 'temp', label: 'Conductor temperature', type: 'number', suf: '°C', value: 20 }
    ],
    compute(v) {
      const [rho20, al] = COND[v.mat], rho = rho20 * (1 + al * (v.temp - 20)), L = v.len * (v.lu === 'ft' ? 0.3048 : 1), k = v.cir === '3' ? Math.sqrt(3) : 2;
      if (!(L > 0 && v.i >= 0 && v.v > 0)) UC.fail('Length, current and voltage must be positive.');
      const sizes = v.sys === 'awg' ? AWG.map((a) => ({ id: a[0], name: a[1] + ' AWG', d: awgD(a[0]), A: Math.PI / 4 * awgD(a[0]) ** 2 })) : MM2.map((a) => ({ id: a, name: a + ' mm²', d: Math.sqrt(4 * a / Math.PI), A: a }));
      sizes.forEach((s) => { s.r = rho / (s.A * 1e-6); s.vd = k * L * v.i * s.r; s.pct = s.vd / v.v * 100; });
      const cur = sizes.find((s) => String(s.id) === String(v.sys === 'awg' ? v.awg : v.mm)) || sizes[0];
      const ok = sizes.filter((s) => s.pct <= 3).sort((a, b) => a.A - b.A)[0];
      return {
        results: [{ label: 'Voltage drop', value: cur.vd, fmt: 'num:3', primary: true, note: 'V · ' + F.pct(cur.pct, 2) + ' of supply', tone: cur.pct <= 3 ? 'good' : cur.pct <= 5 ? 'warn' : 'bad' }, { label: 'Voltage at load', value: v.v - cur.vd, fmt: 'num:2', note: 'V' }, { label: 'Power lost in wire', value: cur.vd * v.i * (v.cir === '3' ? Math.sqrt(3) : 1), fmt: 'num:2', note: 'W total' }, { label: 'Conductor resistance', value: cur.r * 1000, fmt: 'sig:4', note: 'Ω/km · ' + n(cur.r * 304.8, 4) + ' Ω/1000 ft' }, { label: 'Wire diameter', value: cur.d, fmt: 'num:3', note: 'mm · ' + n(cur.A, 4) + ' mm²' }, { label: 'Smallest size for ≤ 3% drop', value: ok ? ok.name : 'none in table', tone: ok ? undefined : 'bad' }],
        tables: [{ title: 'All sizes', cols: ['Size', 'Diameter (mm)', 'Area (mm²)', 'Ω/km', 'Drop (V)', 'Drop %'], rows: sizes.map((s) => { const r = [s.name, s.d, s.A, s.r * 1000, s.vd, s.pct]; if (s === cur) r._hl = true; return r; }), fmts: ['text', 'num:3', 'num:3', 'sig:4', 'num:3', 'pct:2'] }],
        steps: [v.sys === 'awg' ? S.f('d = 0.127 mm × 92^((36 − AWG)/39) = ' + n(cur.d, 4) + ' mm') : null, S.f('ρ(T) = ρ₂₀ · (1 + α(T − 20)) = ' + F.sci(rho, 4) + ' Ω·m'), S.f('R′ = ρ / A = ' + n(cur.r * 1000, 5) + ' Ω/km'), S.f('V_drop = ' + (k === 2 ? '2' : '√3') + ' × L × I × R′ = ' + (k === 2 ? '2' : '1.732') + ' × ' + n(L) + ' m × ' + n(v.i) + ' A × ' + n(cur.r, 5) + ' Ω/m = ' + n(cur.vd, 5) + ' V'), S.note('Resistive drop only (ignores reactance); always check ampacity tables and local electrical code.')]
      };
    },
    related: ['wire-resistance', 'ohms-law', 'ac-power']
  });

  UC.add({
    id: 'battery-life', cat: 'electronics', name: 'Battery Life Calculator', glyph: 'mAh', charts: true,
    desc: 'Runtime from capacity and load — including sleep/active duty cycles',
    keywords: 'battery life runtime mah capacity load current duty cycle sleep current hours lipo',
    inputs: [
      { id: 'cap', label: 'Battery capacity', type: 'number', suf: 'mAh', value: 2000, half: true },
      { id: 'der', label: 'Usable capacity', type: 'number', suf: '%', value: 85, half: true, hint: 'Derating for temperature, ageing and cut-off voltage' },
      { id: 'mode', label: 'Load', type: 'select', seg: true, options: [['c', 'Constant'], ['d', 'Duty cycle']], value: 'c' },
      { id: 'load', label: 'Load current', type: 'number', suf: 'mA', value: 150, show: (v) => v.mode === 'c' },
      { id: 'act', label: 'Active current', type: 'number', suf: 'mA', value: 25, third: true, show: (v) => v.mode === 'd' },
      { id: 'slp', label: 'Sleep current', type: 'number', suf: 'mA', value: 0.05, third: true, show: (v) => v.mode === 'd' },
      { id: 'duty', label: 'Time active', type: 'number', suf: '%', value: 2, third: true, show: (v) => v.mode === 'd' },
      { id: 'vb', label: 'Nominal voltage (optional)', type: 'number', suf: 'V', value: 3.7, optional: true }
    ],
    compute(v) {
      const avg = v.mode === 'c' ? v.load : v.act * v.duty / 100 + v.slp * (1 - v.duty / 100);
      if (!(avg > 0 && v.cap > 0)) UC.fail('Capacity and current must be positive.');
      const usable = v.cap * v.der / 100, h = usable / avg;
      const pts = M.range(51, (i) => ({ x: h * i / 50 / (h > 72 ? 24 : 1), y: 100 - 100 * i / 50 * v.der / 100 }));
      return {
        results: [{ label: 'Battery life', value: h, fmt: 'num:2', primary: true, note: 'hours · ' + (h >= 24 ? F.num(h / 24, 1) + ' days' : F.num(h * 60, 0) + ' min') + (h >= 24 * 60 ? ' · ' + F.num(h / 24 / 30.44, 1) + ' months' : '') }, { label: 'Average current', value: avg, fmt: 'sig:4', note: 'mA' }, { label: 'Usable capacity', value: usable, fmt: 'num:0', note: 'mAh' }, !isNaN(v.vb) ? { label: 'Energy', value: v.cap * v.vb / 1000, fmt: 'num:2', note: 'Wh · average power ' + si(avg / 1000 * v.vb, 'W') } : null, { label: 'C-rate', value: avg / v.cap, fmt: 'sig:3', note: 'C' }].filter(Boolean),
        charts: [{ type: 'line', title: 'State of charge', wide: true, xLinear: true, xTitle: h > 72 ? 'days' : 'hours', yTitle: '% remaining', labels: null, series: [{ label: 'Charge', data: pts, fill: true, tension: 0 }], fmt: 'pct:0', yMax: 100 }],
        steps: [v.mode === 'd' ? S.f('I_avg = I_active × D + I_sleep × (1 − D) = ' + n(v.act) + ' × ' + n(v.duty / 100) + ' + ' + n(v.slp) + ' × ' + n(1 - v.duty / 100) + ' = ' + n(avg) + ' mA') : null, S.f('Life = capacity × usable% / I_avg = ' + n(v.cap) + ' × ' + n(v.der / 100) + ' / ' + n(avg) + ' = ' + n(h) + ' h'), S.note('Real capacity falls at high C-rates and low temperatures (Peukert effect).')]
      };
    },
    related: ['electricity-cost', 'ohms-law']
  });

  const RHO = { cu: [1.68e-8, 0.00404, 'Copper'], cua: [1.724e-8, 0.00393, 'Copper (annealed, IACS)'], al: [2.65e-8, 0.00429, 'Aluminium'], ag: [1.59e-8, 0.0038, 'Silver'], au: [2.44e-8, 0.0034, 'Gold'], w: [5.6e-8, 0.0045, 'Tungsten'], ni: [6.99e-8, 0.006, 'Nickel'], fe: [9.71e-8, 0.00651, 'Iron'], brass: [6.3e-8, 0.0015, 'Brass'], ss: [6.9e-7, 0.00094, 'Stainless steel'], nicr: [1.1e-6, 0.0004, 'Nichrome'], cnst: [4.9e-7, 0.000008, 'Constantan'], custom: [NaN, 0, 'Custom'] };
  UC.add({
    id: 'wire-resistance', cat: 'electronics', name: 'Wire Resistance (Resistivity)', glyph: 'ρL/A',
    desc: 'Resistance of a conductor from material, length, size & temperature',
    keywords: 'wire resistance resistivity conductor length cross section diameter temperature coefficient nichrome copper',
    inputs: [
      { id: 'mat', label: 'Material', type: 'select', options: Object.keys(RHO).map((k) => [k, RHO[k][2] + (k === 'custom' ? '' : ' (' + F.sci(RHO[k][0], 3) + ' Ω·m)')]), value: 'cu' },
      { id: 'rho', label: 'Resistivity at 20 °C', type: 'number', suf: 'Ω·m', value: 1e-7, half: true, show: (v) => v.mat === 'custom' },
      { id: 'alpha', label: 'Temperature coefficient α', type: 'number', suf: '1/K', value: 0.004, half: true, show: (v) => v.mat === 'custom' },
      { id: 'len', label: 'Length', type: 'number', value: 10, half: true }, { id: 'lu', label: 'Unit', type: 'select', options: [['m', 'metres'], ['ft', 'feet']], value: 'm', half: true },
      { id: 'size', label: 'Size by', type: 'select', seg: true, options: [['d', 'Diameter'], ['a', 'Area'], ['awg', 'AWG']], value: 'd' },
      { id: 'd', label: 'Diameter', type: 'number', suf: 'mm', value: 1, half: true, show: (v) => v.size === 'd' },
      { id: 'a', label: 'Cross-section', type: 'number', suf: 'mm²', value: 1.5, half: true, show: (v) => v.size === 'a' },
      { id: 'awg', label: 'Gauge', type: 'select', options: AWG.map((x) => [x[0], x[1] + ' AWG']), value: 18, half: true, show: (v) => v.size === 'awg' },
      { id: 't', label: 'Temperature', type: 'number', suf: '°C', value: 20, half: true }
    ],
    compute(v) {
      const [r0, a0] = v.mat === 'custom' ? [v.rho, v.alpha] : RHO[v.mat];
      const A = v.size === 'd' ? Math.PI / 4 * v.d * v.d : v.size === 'a' ? v.a : Math.PI / 4 * awgD(Number(v.awg)) ** 2, L = v.len * (v.lu === 'ft' ? 0.3048 : 1);
      if (!(A > 0 && L > 0 && r0 > 0)) UC.fail('Size, length and resistivity must be positive.');
      const rho = r0 * (1 + a0 * (v.t - 20)), Rw = rho * L / (A * 1e-6), dEq = Math.sqrt(4 * A / Math.PI), g = 36 - 39 * Math.log(dEq / 0.127) / Math.log(92);
      return {
        results: [{ label: 'Resistance', value: si(Rw, 'Ω', 5), primary: true, note: 'at ' + n(v.t, 4) + ' °C' }, { label: 'Per metre', value: si(Rw / L, 'Ω/m', 4), note: n(Rw / L * 304.8, 4) + ' Ω/1000 ft' }, { label: 'Conductance', value: si(1 / Rw, 'S', 4) }, { label: 'Cross-section', value: A, fmt: 'sig:4', note: 'mm² · ⌀ ' + n(dEq, 4) + ' mm' }, { label: 'Nearest AWG', value: g < -3 ? 'thicker than 4/0' : g > 40 ? 'thinner than 40' : (Math.round(g) <= 0 ? ['1/0', '2/0', '3/0', '4/0'][-Math.round(g)] : Math.round(g)) + ' AWG', note: 'exact ' + F.num(g, 2) }, { label: 'Resistivity at T', value: rho, fmt: 'sci:4', note: 'Ω·m' }],
        steps: [S.f('A = ' + n(A) + ' mm² = ' + F.sci(A * 1e-6, 4) + ' m²'), S.f('ρ(T) = ρ₂₀ · (1 + α(T − 20)) = ' + F.sci(r0, 4) + ' × (1 + ' + a0 + ' × ' + n(v.t - 20) + ') = ' + F.sci(rho, 5) + ' Ω·m'), S.f('R = ρ · L / A = ' + F.sci(rho, 4) + ' × ' + n(L) + ' / ' + F.sci(A * 1e-6, 4) + ' = ' + n(Rw) + ' Ω')]
      };
    },
    related: ['wire-voltage-drop', 'ohms-law']
  });

  UC.add({
    id: 'decibel', cat: 'electronics', name: 'Decibel Calculator (dB, dBm)', glyph: 'dB',
    desc: 'Power & voltage ratios ↔ dB, and watts ↔ dBm',
    keywords: 'decibel db dbm dbw gain loss power ratio voltage ratio amplitude attenuation',
    inputs: [
      { id: 'mode', label: 'Convert', type: 'select', options: [['p', 'Power ratio → dB'], ['v', 'Voltage / current ratio → dB'], ['db', 'dB → ratios'], ['w', 'Watts → dBm'], ['dbm', 'dBm → watts']], value: 'p' },
      { id: 'p1', label: 'Reference power P₁', type: 'number', suf: 'W', value: 1, half: true, show: (v) => v.mode === 'p' }, { id: 'p2', label: 'Power P₂', type: 'number', suf: 'W', value: 2, half: true, show: (v) => v.mode === 'p' },
      { id: 'v1', label: 'Reference V₁', type: 'number', suf: 'V', value: 1, half: true, show: (v) => v.mode === 'v' }, { id: 'v2', label: 'Voltage V₂', type: 'number', suf: 'V', value: 10, half: true, show: (v) => v.mode === 'v' },
      { id: 'db', label: 'Level', type: 'number', suf: 'dB', value: 3, show: (v) => v.mode === 'db' },
      { id: 'w', label: 'Power', type: 'number', suf: 'W', value: 0.1, show: (v) => v.mode === 'w' },
      { id: 'dbm', label: 'Level', type: 'number', suf: 'dBm', value: 20, show: (v) => v.mode === 'dbm' }
    ],
    compute(v) {
      let dB, res, st;
      if (v.mode === 'p') { if (!(v.p1 > 0 && v.p2 > 0)) UC.fail('Powers must be positive.'); dB = 10 * Math.log10(v.p2 / v.p1); st = S.f('dB = 10·log₁₀(P₂/P₁) = 10·log₁₀(' + n(v.p2 / v.p1) + ') = ' + n(dB)); }
      else if (v.mode === 'v') { if (!(v.v1 > 0 && v.v2 > 0)) UC.fail('Voltages must be positive.'); dB = 20 * Math.log10(v.v2 / v.v1); st = S.f('dB = 20·log₁₀(V₂/V₁) = 20·log₁₀(' + n(v.v2 / v.v1) + ') = ' + n(dB)); }
      else if (v.mode === 'db') { dB = v.db; st = S.f('Power ratio = 10^(dB/10),  voltage ratio = 10^(dB/20)'); }
      if (v.mode === 'w' || v.mode === 'dbm') {
        const W = v.mode === 'w' ? v.w : 1e-3 * Math.pow(10, v.dbm / 10); if (!(W > 0)) UC.fail('Power must be positive.');
        const dbm = 10 * Math.log10(W / 1e-3);
        res = [{ label: v.mode === 'w' ? 'Level' : 'Power', value: v.mode === 'w' ? F.num(dbm, 3) + ' dBm' : si(W, 'W', 5), primary: true }, { label: 'dBW', value: dbm - 30, fmt: 'num:3' }, { label: 'Power', value: si(W, 'W', 5) }, { label: 'RMS voltage into 50 Ω', value: si(Math.sqrt(W * 50), 'V', 4), note: 'into 75 Ω: ' + si(Math.sqrt(W * 75), 'V', 4) }, { label: 'dBµV (50 Ω)', value: 20 * Math.log10(Math.sqrt(W * 50) / 1e-6), fmt: 'num:2' }];
        st = S.f(v.mode === 'w' ? 'dBm = 10·log₁₀(P / 1 mW) = ' + n(dbm) : 'P = 1 mW × 10^(dBm/10) = ' + n(W) + ' W');
      } else res = [{ label: 'Level', value: F.num(dB, 3) + ' dB', primary: true, note: dB >= 0 ? 'gain' : 'loss / attenuation' }, { label: 'Power ratio', value: Math.pow(10, dB / 10), fmt: 'sig:6' }, { label: 'Voltage / current ratio', value: Math.pow(10, dB / 20), fmt: 'sig:6' }];
      return {
        results: res,
        tables: [{ title: 'Common levels', cols: ['dB', 'Power ratio', 'Voltage ratio'], rows: [-40, -20, -10, -6, -3, -1, 0, 1, 3, 6, 10, 20, 40].map((d) => [d, Math.pow(10, d / 10), Math.pow(10, d / 20)]), fmts: ['num:0', 'sig:4', 'sig:4'] }],
        steps: [st]
      };
    },
    related: ['filter-cutoff']
  });

  UC.add({
    id: 'timer-555', cat: 'electronics', name: '555 Timer Calculator', glyph: '555', charts: true,
    desc: 'Astable frequency & duty cycle or monostable pulse width, with waveforms',
    keywords: '555 timer astable monostable oscillator frequency duty cycle pulse width ne555',
    inputs: [
      { id: 'mode', label: 'Mode', type: 'select', seg: true, options: [['a', 'Astable'], ['m', 'Monostable']], value: 'a' },
      { id: 'r1', label: 'R1', type: 'number', suf: 'kΩ', value: 1, half: true, show: (v) => v.mode === 'a' },
      { id: 'r2', label: 'R2', type: 'number', suf: 'kΩ', value: 10, half: true, show: (v) => v.mode === 'a' },
      { id: 'rm', label: 'R', type: 'number', suf: 'kΩ', value: 100, half: true, show: (v) => v.mode === 'm' },
      { id: 'c', label: 'C', type: 'number', suf: 'µF', value: 10, half: true },
      { id: 'vcc', label: 'Supply Vcc', type: 'number', suf: 'V', value: 9, half: true }
    ],
    compute(v) {
      const C = v.c * 1e-6, Vc = v.vcc, out = [], cap = [];
      if (!(C > 0)) UC.fail('Capacitance must be positive.');
      if (v.mode === 'a') {
        const R1 = v.r1 * 1e3, R2 = v.r2 * 1e3; if (!(R1 > 0 && R2 > 0)) UC.fail('R1 and R2 must be positive.');
        const tH = Math.LN2 * (R1 + R2) * C, tL = Math.LN2 * R2 * C, T = tH + tL, f = 1 / T, D = tH / T, [ts, tl] = tscale(3 * T);
        for (let c = 0; c < 3; c++) {
          const t0 = c * T;
          for (let i = 0; i <= 30; i++) { const t = tH * i / 30; cap.push({ x: (t0 + t) / ts, y: Vc - (2 / 3) * Vc * Math.exp(-t / ((R1 + R2) * C)) }); }
          for (let i = 1; i <= 30; i++) { const t = tL * i / 30; cap.push({ x: (t0 + tH + t) / ts, y: (2 / 3) * Vc * Math.exp(-t / (R2 * C)) }); }
          out.push({ x: t0 / ts, y: Vc }, { x: (t0 + tH) / ts, y: Vc }, { x: (t0 + tH) / ts, y: 0 }, { x: (t0 + T) / ts, y: 0 });
        }
        return {
          results: [{ label: 'Frequency', value: si(f, 'Hz', 5), primary: true }, { label: 'Duty cycle', value: D * 100, fmt: 'pct:2', note: 'always > 50% in this circuit — add a diode across R2 for lower' }, { label: 'Period', value: si(T, 's', 4) }, { label: 'High time', value: si(tH, 's', 4), note: '0.693·(R1 + R2)·C' }, { label: 'Low time', value: si(tL, 's', 4), note: '0.693·R2·C' }, { label: 'Discharge current (peak)', value: si(Vc / R1, 'A'), tone: Vc / R1 > 0.2 ? 'bad' : undefined, note: 'keep R1 ≥ 1 kΩ' }],
          charts: [{ type: 'line', title: 'Waveforms', sub: 'output and capacitor voltage', wide: true, xLinear: true, xTitle: 'time (' + tl + ')', yTitle: 'V', labels: null, series: [{ label: 'Output', data: out, tension: 0, width: 2.4 }, { label: 'Capacitor', data: cap, color: UC.color(2) }, { label: '⅔ Vcc', data: [{ x: 0, y: 2 * Vc / 3 }, { x: 3 * T / ts, y: 2 * Vc / 3 }], color: UC.color(8), dashed: true, width: 1 }, { label: '⅓ Vcc', data: [{ x: 0, y: Vc / 3 }, { x: 3 * T / ts, y: Vc / 3 }], color: UC.color(8), dashed: true, width: 1 }] }],
          steps: [S.f('t_high = ln 2 · (R1 + R2) · C = 0.693 × ' + n(R1 + R2) + ' × ' + n(C) + ' = ' + n(tH) + ' s'), S.f('t_low = ln 2 · R2 · C = ' + n(tL) + ' s'), S.f('f = 1 / (t_high + t_low) = 1.443 / ((R1 + 2R2)·C) = ' + n(f) + ' Hz'), S.f('Duty = (R1 + R2) / (R1 + 2R2) = ' + n(D * 100, 4) + '%')]
        };
      }
      const Rm = v.rm * 1e3; if (!(Rm > 0)) UC.fail('R must be positive.');
      const T = Math.log(3) * Rm * C, [ts, tl] = tscale(1.5 * T);
      for (let i = 0; i <= 60; i++) { const t = T * i / 60; cap.push({ x: t / ts, y: Vc * (1 - Math.exp(-t / (Rm * C))) }); }
      cap.push({ x: T / ts, y: 0 }, { x: 1.5 * T / ts, y: 0 });
      out.push({ x: 0, y: Vc }, { x: T / ts, y: Vc }, { x: T / ts, y: 0 }, { x: 1.5 * T / ts, y: 0 });
      return {
        results: [{ label: 'Pulse width', value: si(T, 's', 5), primary: true, note: '1.1 · R · C' }, { label: 'Max retrigger rate', value: si(1 / T, 'Hz', 4) }],
        charts: [{ type: 'line', title: 'Monostable pulse', wide: true, xLinear: true, xTitle: 'time (' + tl + ')', yTitle: 'V', labels: null, series: [{ label: 'Output', data: out, tension: 0, width: 2.4 }, { label: 'Capacitor', data: cap, color: UC.color(2), tension: 0 }] }],
        steps: [S.f('t = ln 3 · R · C ≈ 1.1 × ' + n(Rm) + ' × ' + n(C) + ' = ' + n(T) + ' s')]
      };
    },
    related: ['rc-time-constant']
  });

  UC.add({
    id: 'electricity-cost', cat: 'electronics', name: 'Electricity Cost Calculator', glyph: 'kWh', popular: true, charts: true,
    desc: 'Running cost of any appliance per day, month and year',
    keywords: 'electricity cost energy bill kwh appliance power consumption watts running cost per hour',
    inputs: [
      { id: 'w', label: 'Power rating', type: 'number', suf: 'W', value: 1500, half: true },
      { id: 'qty', label: 'Quantity', type: 'number', value: 1, half: true, step: 1 },
      { id: 'h', label: 'Hours used per day', type: 'number', suf: 'h', value: 3, slider: [0, 24, 0.25], half: true },
      { id: 'd', label: 'Days used per month', type: 'number', suf: 'days', value: 30, half: true },
      { id: 'rate', label: 'Electricity rate per kWh', type: 'number', unit: '$', value: 0.15 }
    ],
    compute(v) {
      if (!(v.w >= 0 && v.h >= 0 && v.rate >= 0)) UC.fail('Values must be non-negative.');
      if (v.h > 24) UC.fail('A day has only 24 hours.');
      const kwd = v.w * v.qty * v.h / 1000, kwm = kwd * v.d, kwy = kwm * 12, cd = kwd * v.rate, cm = kwm * v.rate, cy = kwy * v.rate;
      return {
        results: [{ label: 'Cost per month', value: cm, fmt: 'money', primary: true, note: F.num(kwm, 2) + ' kWh' }, { label: 'Cost per day of use', value: cd, fmt: 'money', note: F.num(kwd, 3) + ' kWh' }, { label: 'Cost per year', value: cy, fmt: 'money', note: F.num(kwy, 1) + ' kWh' }, { label: 'Cost per hour', value: v.w * v.qty / 1000 * v.rate, fmt: 'money:4' }, { label: 'Annual CO₂ (approx.)', value: kwy * 0.4, fmt: 'num:0', note: 'kg at 0.4 kg/kWh grid average' }],
        charts: [{ type: 'bar', title: 'Running cost', labels: ['Day', 'Week', 'Month', 'Year'], series: [{ label: 'Cost', data: [cd, cm * 12 / 52, cm, cy] }], fmt: 'money' }],
        steps: [S.f('Energy/day = ' + n(v.w) + ' W × ' + n(v.qty) + ' × ' + n(v.h) + ' h ÷ 1000 = ' + n(kwd) + ' kWh'), S.f('Monthly = ' + n(kwd) + ' × ' + n(v.d) + ' days = ' + n(kwm) + ' kWh'), S.f('Cost = kWh × rate = ' + n(kwm) + ' × ' + F.money(v.rate, 3) + ' = ' + F.money(cm))]
      };
    },
    related: ['ac-power', 'battery-life', 'ohms-law']
  });
})(window.UC);
