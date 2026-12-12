(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const n = (x, d) => F.num(x, d == null ? 6 : d);

  UC.add({
    id: 'percentage', cat: 'math', name: 'Percentage Calculator', glyph: '%', popular: true,
    desc: 'Every kind of percentage question, answered',
    keywords: 'percent percentage of increase decrease what percent change difference',
    inputs: [
      { id: 'mode', label: 'Question', type: 'select', options: [['of', 'What is X% of Y?'], ['is', 'X is what % of Y?'], ['whole', 'X is Y% of what?'], ['change', '% change from X to Y'], ['diff', '% difference between X and Y'], ['inc', 'Increase X by Y%'], ['dec', 'Decrease X by Y%']], value: 'of' },
      { id: 'x', label: 'X', type: 'number', value: 15, half: true },
      { id: 'y', label: 'Y', type: 'number', value: 240, half: true }
    ],
    compute(v) {
      const { x, y } = v;
      let r, f = 'num:6', steps;
      switch (v.mode) {
        case 'of': r = x / 100 * y; steps = [x + '% of ' + n(y) + ' = ' + x + ' ÷ 100 × ' + n(y) + ' = <b>' + n(r) + '</b>']; break;
        case 'is': r = x / y * 100; f = 'pct:6'; steps = [n(x) + ' ÷ ' + n(y) + ' × 100 = <b>' + n(r) + '%</b>']; break;
        case 'whole': r = x / (y / 100); steps = [n(x) + ' ÷ (' + n(y) + ' ÷ 100) = <b>' + n(r) + '</b>']; break;
        case 'change': r = (y - x) / Math.abs(x) * 100; f = 'pct:6'; steps = ['(' + n(y) + ' − ' + n(x) + ') ÷ |' + n(x) + '| × 100 = <b>' + n(r) + '%</b>']; break;
        case 'diff': r = Math.abs(x - y) / ((x + y) / 2) * 100; f = 'pct:6'; steps = ['|' + n(x) + ' − ' + n(y) + '| ÷ ((' + n(x) + ' + ' + n(y) + ') ÷ 2) × 100 = <b>' + n(r) + '%</b>']; break;
        case 'inc': r = x * (1 + y / 100); steps = [n(x) + ' × (1 + ' + y + '/100) = <b>' + n(r) + '</b>']; break;
        case 'dec': r = x * (1 - y / 100); steps = [n(x) + ' × (1 − ' + y + '/100) = <b>' + n(r) + '</b>']; break;
      }
      return { results: [{ label: 'Answer', value: r, fmt: f, primary: true, tone: v.mode === 'change' ? (r >= 0 ? 'good' : 'bad') : undefined }], steps };
    }
  });

  function frac(s) {
    s = String(s).trim();
    let m = /^(-?\d+)\s+(\d+)\/(\d+)$/.exec(s);
    if (m) { const w = +m[1], a = +m[2], b = +m[3]; return reduce((Math.abs(w) * b + a) * (w < 0 || s.startsWith('-') ? -1 : 1), b); }
    m = /^(-?\d+)\/(-?\d+)$/.exec(s);
    if (m) return reduce(+m[1], +m[2]);
    const x = Number(s);
    if (!isFinite(x)) throw new UC.InputError('Could not read “' + s + '” — use forms like 3/4, 1 1/2 or 0.75');
    return toFrac(x);
  }
  function reduce(a, b) { if (b === 0) throw new UC.InputError('Denominator cannot be zero'); const g = M.gcd(a, b) || 1; const s = b < 0 ? -1 : 1; return [s * a / g, s * b / g]; }
  function toFrac(x) {
    const s = String(x); if (s.includes('.') && s.split('.')[1].length <= 9) { const d = Math.pow(10, s.split('.')[1].length); return reduce(Math.round(x * d), d); }
    let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x;
    for (let i = 0; i < 40; i++) { const a = Math.floor(b); [h1, h0] = [a * h1 + h0, h1]; [k1, k0] = [a * k1 + k0, k1]; if (Math.abs(x - h1 / k1) < 1e-12) break; b = 1 / (b - a); }
    return reduce(h1, k1);
  }
  const fstr = ([a, b]) => (b === 1 ? String(a) : a + '/' + b);
  const mixed = ([a, b]) => { if (Math.abs(a) < b || b === 1) return fstr([a, b]); const w = Math.trunc(a / b), r = Math.abs(a % b); return w + ' ' + r + '/' + b; };
  UC.frac = { parse: frac, str: fstr, mixed, toFrac };

  UC.add({
    id: 'fraction', cat: 'math', name: 'Fraction Calculator', glyph: '½', popular: true,
    desc: 'Add, subtract, multiply, divide & simplify fractions',
    keywords: 'fraction add subtract multiply divide simplify mixed number',
    inputs: [
      { id: 'a', label: 'First fraction', type: 'text', value: '2 1/3', half: true },
      { id: 'b', label: 'Second fraction', type: 'text', value: '5/6', half: true },
      { id: 'op', label: 'Operation', type: 'select', seg: true, options: [['+', '+'], ['-', '−'], ['*', '×'], ['/', '÷']], value: '+' }
    ],
    compute(v) {
      const [a, b] = frac(v.a), [c, d] = frac(v.b);
      let r, how;
      switch (v.op) {
        case '+': r = reduce(a * d + c * b, b * d); how = '(' + a + '·' + d + ' + ' + c + '·' + b + ') / (' + b + '·' + d + ') = ' + (a * d + c * b) + '/' + (b * d); break;
        case '-': r = reduce(a * d - c * b, b * d); how = '(' + a + '·' + d + ' − ' + c + '·' + b + ') / (' + b + '·' + d + ') = ' + (a * d - c * b) + '/' + (b * d); break;
        case '*': r = reduce(a * c, b * d); how = '(' + a + '·' + c + ') / (' + b + '·' + d + ') = ' + a * c + '/' + b * d; break;
        case '/': if (c === 0) UC.fail('Cannot divide by zero.'); r = reduce(a * d, b * c); how = a + '/' + b + ' × ' + d + '/' + c + ' = ' + a * d + '/' + b * c; break;
      }
      return {
        results: [{ label: 'Result', value: fstr(r), primary: true, note: 'mixed: ' + mixed(r) }, { label: 'Decimal', value: r[0] / r[1], fmt: 'num:10' }, { label: 'Percent', value: r[0] / r[1] * 100, fmt: 'pct:4' }],
        steps: ['Convert to improper fractions: ' + fstr([a, b]) + ' and ' + fstr([c, d]), how, 'Simplify by GCD → <b>' + fstr(r) + '</b>']
      };
    }
  });

  UC.add({
    id: 'decimal-to-fraction', cat: 'math', name: 'Decimal ↔ Fraction', glyph: '.⅜',
    desc: 'Convert decimals (even repeating) to fractions',
    keywords: 'decimal to fraction convert repeating',
    inputs: [{ id: 'x', label: 'Decimal or fraction', type: 'text', value: '0.375' }, { id: 'rep', label: 'Repeating digits (e.g. 3 for 0.333…)', type: 'text', value: '', placeholder: 'optional' }],
    compute(v) {
      let f;
      if (v.rep && /^\d+$/.test(v.rep)) {
        const [ip, dp = ''] = v.x.split('.');
        const nonrep = dp, k = nonrep.length, r = v.rep.length;
        const num = Number(ip + nonrep + v.rep) - Number(ip + nonrep), den = Math.pow(10, k) * (Math.pow(10, r) - 1);
        f = reduce(num, den);
      } else f = frac(v.x);
      return { results: [{ label: 'Fraction', value: fstr(f), primary: true, note: 'mixed: ' + mixed(f) }, { label: 'Decimal', value: f[0] / f[1], fmt: 'num:12' }] };
    }
  });

  function factorize(x) {
    const out = []; let nn = x;
    for (let p = 2; p * p <= nn; p += p === 2 ? 1 : 2) while (nn % p === 0) { out.push(p); nn /= p; }
    if (nn > 1) out.push(nn);
    return out;
  }
  UC.add({
    id: 'prime', cat: 'math', name: 'Prime Checker & Factorization', glyph: 'P',
    desc: 'Primality, prime factors and divisors',
    keywords: 'prime number factorization factors divisors composite',
    inputs: [{ id: 'x', label: 'Whole number', type: 'number', value: 360360 }],
    compute(v) {
      const x = Math.round(Math.abs(v.x));
      if (x > 9007199254740991) UC.fail('Number too large for exact arithmetic.');
      if (x < 2) return { results: [{ label: String(x), value: 'Neither prime nor composite', primary: true }] };
      const f = factorize(x), isP = f.length === 1;
      const grouped = {}; f.forEach((p) => (grouped[p] = (grouped[p] || 0) + 1));
      const expr = Object.keys(grouped).map((p) => p + (grouped[p] > 1 ? F.sup(grouped[p]) : '')).join(' × ');
      const divCount = Object.values(grouped).reduce((a, e) => a * (e + 1), 1);
      const divs = []; if (divCount <= 2000) { for (let d = 1; d * d <= x; d++) if (x % d === 0) { divs.push(d); if (d * d !== x) divs.push(x / d); } divs.sort((a, b) => a - b); }
      let nextP = x + 1; while (factorize(nextP).length > 1) nextP++;
      return {
        results: [{ label: isP ? 'Prime ✓' : 'Composite', value: isP ? x + ' is prime' : expr, primary: true, tone: isP ? 'good' : undefined }, { label: 'Number of divisors', value: divCount, fmt: 'int' }, { label: 'Sum of divisors', value: divs.length ? M.sum(divs) : NaN, fmt: 'int' }, { label: 'Next prime', value: nextP, fmt: 'int' }],
        html: divs.length ? '<div class="card-title"><b>Divisors</b></div><div class="big-out">' + divs.join(', ') + '</div>' : ''
      };
    }
  });

  UC.add({
    id: 'gcd-lcm', cat: 'math', name: 'GCD & LCM', glyph: 'GCD',
    desc: 'Greatest common divisor & least common multiple of a list',
    keywords: 'gcd gcf hcf lcm greatest common factor least common multiple euclid',
    inputs: [{ id: 'list', label: 'Numbers (comma separated)', type: 'text', value: '84, 126, 210' }],
    compute(v) {
      const a = M.nums(v.list).map(Math.round);
      if (a.length < 2) UC.fail('Enter at least two integers.');
      const g = a.reduce(M.gcd), l = a.reduce(M.lcm);
      const eu = []; let x = Math.max(a[0], a[1]), y = Math.min(a[0], a[1]);
      while (y) { eu.push(x + ' = ' + Math.floor(x / y) + ' × ' + y + ' + ' + (x % y)); [x, y] = [y, x % y]; }
      return { results: [{ label: 'GCD', value: g, fmt: 'int', primary: true }, { label: 'LCM', value: l, fmt: 'int' }], steps: [S.h('Euclidean algorithm (first two numbers)')].concat(eu) };
    }
  });

  UC.add({
    id: 'roman', cat: 'math', name: 'Roman Numerals', glyph: 'XIV',
    desc: 'Convert numbers to and from Roman numerals',
    keywords: 'roman numerals convert',
    inputs: [{ id: 'x', label: 'Number or Roman numeral', type: 'text', value: '2026' }],
    compute(v) {
      const map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
      const s = v.x.trim().toUpperCase();
      if (/^\d+$/.test(s)) {
        let x = +s; if (x < 1 || x > 3999999) UC.fail('Use 1 – 3,999,999');
        let out = '';
        if (x >= 4000) { const th = Math.floor(x / 1000); x %= 1000; let t = ''; let y = th; for (const [n2, r] of map) while (y >= n2) { t += r; y -= n2; } out = t.split('').map((c) => c + '̅').join(''); }
        for (const [n2, r] of map) while (x >= n2) { out += r; x -= n2; }
        return { results: [{ label: 'Roman numeral', value: out, primary: true }] };
      }
      if (!/^[MDCLXVI]+$/.test(s)) UC.fail('Enter digits or Roman letters (I V X L C D M).');
      let total = 0; const val = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      for (let i = 0; i < s.length; i++) { const a = val[s[i]], b = val[s[i + 1]] || 0; total += a < b ? -a : a; }
      return { results: [{ label: 'Number', value: total, fmt: 'int', primary: true }] };
    }
  });

  UC.add({
    id: 'ratio', cat: 'math', name: 'Ratio & Proportion', glyph: 'a:b',
    desc: 'Solve A:B = C:D and simplify ratios',
    keywords: 'ratio proportion solve for x simplify scale',
    inputs: [
      { id: 'a', label: 'A', type: 'number', value: 3, half: true }, { id: 'b', label: 'B', type: 'number', value: 4, half: true },
      { id: 'c', label: 'C', type: 'number', value: 15, half: true }, { id: 'd', label: 'D (leave empty to solve)', type: 'number', value: '', half: true, optional: true }
    ],
    compute(v) {
      const g = M.gcd(v.a, v.b);
      const simp = Number.isInteger(v.a) && Number.isInteger(v.b) && g ? v.a / g + ' : ' + v.b / g : n(v.a / v.b) + ' : 1';
      if (isNaN(v.d)) { const d = v.b * v.c / v.a; return { results: [{ label: 'D', value: d, fmt: 'num:6', primary: true }, { label: 'Simplified A:B', value: simp }], steps: ['D = B × C ÷ A = ' + v.b + ' × ' + v.c + ' ÷ ' + v.a + ' = <b>' + n(d) + '</b>'] }; }
      const eq = Math.abs(v.a * v.d - v.b * v.c) < 1e-9;
      return { results: [{ label: 'Proportional?', value: eq ? 'Yes — equal ratios' : 'No', primary: true, tone: eq ? 'good' : 'bad' }, { label: 'A:B', value: v.a / v.b, fmt: 'num:6' }, { label: 'C:D', value: v.c / v.d, fmt: 'num:6' }] };
    }
  });

  UC.add({
    id: 'average', cat: 'math', name: 'Average Calculator', glyph: 'x̄',
    desc: 'Arithmetic, geometric, harmonic, weighted & RMS means',
    keywords: 'average mean geometric harmonic weighted rms',
    inputs: [{ id: 'list', label: 'Numbers', type: 'textarea', rows: 3, value: '12, 18, 25, 31, 47' }, { id: 'w', label: 'Weights (optional, same count)', type: 'text', value: '', optional: true }],
    compute(v) {
      const a = M.nums(v.list); if (!a.length) UC.fail('Enter some numbers.');
      const w = M.nums(v.w);
      const res = [{ label: 'Arithmetic mean', value: M.mean(a), fmt: 'num:6', primary: true, note: a.length + ' values, sum ' + n(M.sum(a)) }];
      if (a.every((x) => x > 0)) { res.push({ label: 'Geometric mean', value: Math.exp(M.mean(a.map(Math.log))), fmt: 'num:6' }, { label: 'Harmonic mean', value: a.length / M.sum(a.map((x) => 1 / x)), fmt: 'num:6' }); }
      res.push({ label: 'Root mean square', value: Math.sqrt(M.mean(a.map((x) => x * x))), fmt: 'num:6' });
      if (w.length === a.length) res.push({ label: 'Weighted mean', value: M.sum(a.map((x, i) => x * w[i])) / M.sum(w), fmt: 'num:6' });
      return { results: res };
    }
  });

  UC.add({
    id: 'rounding', cat: 'math', name: 'Rounding & Significant Figures', glyph: '≈',
    desc: 'Round to decimals, sig figs or nearest multiple',
    keywords: 'round rounding significant figures sig figs nearest decimal places',
    inputs: [
      { id: 'x', label: 'Number', type: 'text', value: '0.004567891' },
      { id: 'mode', label: 'Round to', type: 'select', seg: true, options: [['dp', 'Decimal places'], ['sf', 'Significant figures'], ['mult', 'Nearest multiple']], value: 'sf' },
      { id: 'k', label: 'Places / figures / multiple', type: 'number', value: 3 }
    ],
    compute(v) {
      const x = Number(v.x); if (!isFinite(x)) UC.fail('Enter a number.');
      const sigCount = (s) => { s = s.replace(/^-/, '').replace(/e.*$/i, ''); if (s.includes('.')) return s.replace('.', '').replace(/^0+/, '').length; return s.replace(/^0+/, '').replace(/0+$/, '').length || 1; };
      let r, note = '';
      if (v.mode === 'dp') r = x.toFixed(Math.max(0, Math.min(20, v.k)));
      else if (v.mode === 'sf') r = Number(x.toPrecision(Math.max(1, Math.min(21, v.k)))).toString();
      else { r = String(Math.round(x / v.k) * v.k); note = 'floor ' + Math.floor(x / v.k) * v.k + ' · ceil ' + Math.ceil(x / v.k) * v.k; }
      return { results: [{ label: 'Rounded', value: r, primary: true, note }, { label: 'Scientific notation', value: x.toExponential(), fmt: 'text' }, { label: 'Sig figs in input', value: sigCount(v.x.trim()), fmt: 'int' }, v.mode === 'dp' ? { label: 'Round half to even', value: bankers(x, v.k), fmt: 'num:12' } : { label: 'Engineering notation', value: eng(x), fmt: 'text' }] };
      function eng(y) { if (y === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(y)) / 3) * 3; return Number((y / Math.pow(10, e)).toPrecision(6)) + ' × 10^' + e; }
      function bankers(y, d) { const p = Math.pow(10, d), z = y * p, f = Math.floor(z), diff = z - f; const r2 = diff > 0.5 + 1e-9 ? f + 1 : diff < 0.5 - 1e-9 ? f : (f % 2 === 0 ? f : f + 1); return r2 / p; }
    }
  });

  UC.add({
    id: 'sci-notation', cat: 'math', name: 'Scientific Notation', glyph: '×10ⁿ',
    desc: 'Convert to/from scientific & engineering notation',
    keywords: 'scientific notation engineering notation e notation standard form',
    inputs: [{ id: 'x', label: 'Number (e.g. 0.000452 or 6.02e23)', type: 'text', value: '299792458' }],
    compute(v) {
      const x = Number(v.x.replace(/[,\s]/g, '').replace(/×10\^?/, 'e')); if (!isFinite(x)) UC.fail('Enter a number.');
      const e = x === 0 ? 0 : Math.floor(Math.log10(Math.abs(x))), m = x / Math.pow(10, e);
      const ee = Math.floor(e / 3) * 3;
      const pre = { '-24': 'y', '-21': 'z', '-18': 'a', '-15': 'f', '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', 0: '', 3: 'k', 6: 'M', 9: 'G', 12: 'T', 15: 'P', 18: 'E', 21: 'Z', 24: 'Y' }[ee];
      return { results: [{ label: 'Scientific', value: n(m, 10) + ' × 10' + F.sup(e), primary: true }, { label: 'E notation', value: x.toExponential() }, { label: 'Engineering', value: n(x / Math.pow(10, ee), 10) + ' × 10' + F.sup(ee) + (pre != null ? '  (' + pre + ')' : '') }, { label: 'Standard form', value: x.toLocaleString('en-US', { maximumFractionDigits: 20 }) }] };
    }
  });

  UC.add({
    id: 'log', cat: 'math', name: 'Logarithm & Exponent', glyph: 'log',
    desc: 'log in any base, powers and roots',
    keywords: 'logarithm log ln exponent power root antilog',
    inputs: [
      { id: 'mode', label: 'Calculate', type: 'select', seg: true, options: [['log', 'log_b(x)'], ['pow', 'bˣ'], ['root', 'ˣ√b']], value: 'log' },
      { id: 'b', label: 'Base b', type: 'number', value: 2, half: true },
      { id: 'x', label: 'x', type: 'number', value: 1024, half: true }
    ],
    compute(v) {
      if (v.mode === 'log') { const r = Math.log(v.x) / Math.log(v.b); return { results: [{ label: 'log' + sub(v.b) + '(' + v.x + ')', value: r, fmt: 'num:10', primary: true }, { label: 'ln(x)', value: Math.log(v.x), fmt: 'num:10' }, { label: 'log₁₀(x)', value: Math.log10(v.x), fmt: 'num:10' }, { label: 'log₂(x)', value: Math.log2(v.x), fmt: 'num:10' }], steps: [S.f('log_b(x) = ln(x) / ln(b) = ' + n(Math.log(v.x), 8) + ' / ' + n(Math.log(v.b), 8))] }; }
      if (v.mode === 'pow') return { results: [{ label: v.b + '^' + v.x, value: Math.pow(v.b, v.x), fmt: 'sig:15', primary: true }] };
      return { results: [{ label: v.x + '-th root of ' + v.b, value: UC.expr.eval('root(' + v.b + ',' + v.x + ')'), fmt: 'num:12', primary: true }] };
      function sub(b) { return String(b).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[c] || c).join(''); }
    }
  });

  UC.add({
    id: 'big-number', cat: 'math', name: 'Big Number Calculator', glyph: 'BIG',
    desc: 'Exact integer arithmetic with unlimited digits',
    keywords: 'big number bigint arbitrary precision factorial power huge integer',
    inputs: [
      { id: 'a', label: 'A (integer)', type: 'textarea', rows: 2, value: '123456789012345678901234567890' },
      { id: 'op', label: 'Operation', type: 'select', options: [['+', 'A + B'], ['-', 'A − B'], ['*', 'A × B'], ['/', 'A ÷ B (integer)'], ['%', 'A mod B'], ['**', 'A ^ B'], ['!', 'A! (factorial)'], ['gcd', 'gcd(A, B)']], value: '*' },
      { id: 'b', label: 'B (integer)', type: 'textarea', rows: 2, value: '987654321098765432109876543210', show: (v) => v.op !== '!' }
    ],
    compute(v) {
      let A, B;
      try { A = BigInt(v.a.replace(/[\s,_]/g, '')); B = v.op === '!' ? 0n : BigInt(v.b.replace(/[\s,_]/g, '')); } catch (e) { UC.fail('A and B must be whole numbers.'); }
      let r;
      switch (v.op) {
        case '+': r = A + B; break; case '-': r = A - B; break; case '*': r = A * B; break;
        case '/': if (!B) UC.fail('Division by zero'); r = A / B; break;
        case '%': if (!B) UC.fail('Division by zero'); r = A % B; break;
        case '**': if (B > 20000n) UC.fail('Exponent too large (max 20,000).'); r = A ** B; break;
        case '!': if (A > 5000n || A < 0n) UC.fail('Use 0 – 5000'); r = 1n; for (let i = 2n; i <= A; i++) r *= i; break;
        case 'gcd': { let x = A < 0n ? -A : A, y = B < 0n ? -B : B; while (y) [x, y] = [y, x % y]; r = x; break; }
      }
      const s = r.toString();
      const sum = s.replace('-', '').split('').reduce((t, c) => t + +c, 0);
      return { results: [{ label: 'Digits', value: s.replace('-', '').length, fmt: 'int', primary: true, note: 'digit sum ' + sum }, { label: 'Approx.', value: s.length > 15 ? s[0] + '.' + s.slice(1, 8) + ' × 10' + F.sup(s.replace('-', '').length - 1) : s }], html: '<div class="card-title"><b>Exact result</b></div><div class="big-out">' + s + '</div>' };
    }
  });

  UC.add({
    id: 'random', cat: 'math', name: 'Random Number Generator', glyph: 'RNG',
    desc: 'Random integers or decimals, unique or not',
    keywords: 'random number generator rng lottery pick',
    inputs: [
      { id: 'min', label: 'Min', type: 'number', value: 1, half: true }, { id: 'max', label: 'Max', type: 'number', value: 100, half: true },
      { id: 'count', label: 'How many', type: 'number', value: 6, half: true },
      { id: 'type', label: 'Type', type: 'select', options: [['int', 'Integers'], ['dec', 'Decimals']], value: 'int', half: true },
      { id: 'unique', label: 'No repeats', type: 'toggle', value: true },
      { id: 'sort', label: 'Sort results', type: 'toggle', value: false },
      { id: 'seed', label: 'Re-roll', type: 'number', value: 1, step: 1, note: 'Change or press +/− to generate a new set' }
    ],
    compute(v) {
      const c = Math.min(10000, Math.max(1, Math.round(v.count)));
      const rnd = () => { const a = new Uint32Array(1); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : (a[0] = Math.random() * 2 ** 32); return a[0] / 2 ** 32; };
      let out = [];
      if (v.type === 'int') {
        const lo = Math.ceil(v.min), hi = Math.floor(v.max), span = hi - lo + 1;
        if (v.unique && c > span) UC.fail('Range too small for ' + c + ' unique numbers.');
        const seen = new Set();
        while (out.length < c) { const x = lo + Math.floor(rnd() * span); if (v.unique && seen.has(x)) continue; seen.add(x); out.push(x); }
      } else out = M.range(c, () => v.min + rnd() * (v.max - v.min));
      if (v.sort) out.sort((a, b) => a - b);
      return { results: [{ label: c === 1 ? 'Your number' : 'First number', value: out[0], fmt: v.type === 'int' ? 'int' : 'num:6', primary: true }, { label: 'Sum', value: M.sum(out), fmt: 'num:4' }], html: '<div class="card-title"><b>Results</b><span>cryptographically secure</span></div><div class="big-out">' + out.map((x) => (v.type === 'int' ? x : x.toFixed(6))).join(', ') + '</div>' };
    }
  });

  UC.add({
    id: 'factorial', cat: 'math', name: 'Factorial, Permutations & Combinations', glyph: 'n!',
    desc: 'n!, nPr, nCr, with and without repetition',
    keywords: 'factorial permutation combination npr ncr choose combinatorics',
    inputs: [{ id: 'n', label: 'n (total items)', type: 'number', value: 10, half: true }, { id: 'r', label: 'r (chosen)', type: 'number', value: 3, half: true }],
    compute(v) {
      const nn = Math.round(v.n), r = Math.round(v.r);
      return {
        results: [{ label: 'Combinations nCr', value: M.nCr(nn, r), fmt: 'sig:15', primary: true, note: 'order doesn’t matter' }, { label: 'Permutations nPr', value: M.nPr(nn, r), fmt: 'sig:15' }, { label: 'n!', value: M.fact(nn), fmt: 'sig:15' }, { label: 'With repetition (nʳ)', value: Math.pow(nn, r), fmt: 'sig:15' }, { label: 'Multisets C(n+r−1, r)', value: M.nCr(nn + r - 1, r), fmt: 'sig:15' }],
        steps: [S.f('nCr = n! / (r!(n − r)!) = ' + nn + '! / (' + r + '! × ' + (nn - r) + '!)'), S.f('nPr = n! / (n − r)!')]
      };
    }
  });

  UC.add({
    id: 'sequence', cat: 'math', name: 'Sequences & Series', glyph: 'aₙ', charts: true,
    desc: 'Arithmetic, geometric & Fibonacci terms and sums',
    keywords: 'arithmetic geometric sequence series nth term sum fibonacci progression',
    inputs: [
      { id: 'type', label: 'Type', type: 'select', seg: true, options: [['ar', 'Arithmetic'], ['geo', 'Geometric'], ['fib', 'Fibonacci']], value: 'geo' },
      { id: 'a', label: 'First term a₁', type: 'number', value: 3, half: true, show: (v) => v.type !== 'fib' },
      { id: 'd', label: 'Common difference / ratio', type: 'number', value: 2, half: true, show: (v) => v.type !== 'fib' },
      { id: 'n', label: 'Number of terms n', type: 'number', value: 10 }
    ],
    compute(v) {
      const nn = Math.min(1000, Math.round(v.n));
      let terms;
      if (v.type === 'ar') terms = M.range(nn, (i) => v.a + i * v.d);
      else if (v.type === 'geo') terms = M.range(nn, (i) => v.a * Math.pow(v.d, i));
      else { terms = [1, 1]; while (terms.length < nn) terms.push(terms[terms.length - 1] + terms[terms.length - 2]); terms = terms.slice(0, nn); }
      const sum = M.sum(terms);
      const inf = v.type === 'geo' && Math.abs(v.d) < 1 ? v.a / (1 - v.d) : null;
      return {
        results: [{ label: 'n-th term', value: terms[nn - 1], fmt: 'sig:12', primary: true }, { label: 'Sum of n terms', value: sum, fmt: 'sig:12' }, inf != null ? { label: 'Infinite sum', value: inf, fmt: 'num:8' } : null].filter(Boolean),
        html: '<div class="big-out">' + terms.slice(0, 60).map((t) => F.sig(t, 8)).join(', ') + (nn > 60 ? ', …' : '') + '</div>',
        charts: [{ type: 'bar', title: 'Terms', labels: terms.slice(0, 50).map((_, i) => i + 1), series: [{ label: 'aₙ', data: terms.slice(0, 50) }] }],
        steps: [v.type === 'ar' ? S.f('aₙ = a₁ + (n − 1)d,  Sₙ = n(a₁ + aₙ)/2') : v.type === 'geo' ? S.f('aₙ = a₁·rⁿ⁻¹,  Sₙ = a₁(1 − rⁿ)/(1 − r)') : S.f('Fₙ = Fₙ₋₁ + Fₙ₋₂')]
      };
    }
  });

  UC.add({
    id: 'modular', cat: 'math', name: 'Modular Arithmetic', glyph: 'mod',
    desc: 'a mod n, modular exponent & inverse',
    keywords: 'modulo modular exponentiation inverse remainder congruence',
    inputs: [{ id: 'a', label: 'a', type: 'number', value: 7, third: true }, { id: 'b', label: 'exponent b', type: 'number', value: 128, third: true }, { id: 'm', label: 'modulus n', type: 'number', value: 13, third: true }],
    compute(v) {
      const a = BigInt(Math.round(v.a)), b = BigInt(Math.round(v.b)), m = BigInt(Math.round(v.m));
      if (m <= 0n) UC.fail('Modulus must be positive.');
      const mod = (x) => ((x % m) + m) % m;
      let r = 1n, base = mod(a), e = b; while (e > 0n) { if (e & 1n) r = r * base % m; base = base * base % m; e >>= 1n; }
      let [or, rr] = [mod(a), m], [os, s] = [1n, 0n];
      while (rr) { const q = or / rr; [or, rr] = [rr, or - q * rr]; [os, s] = [s, os - q * s]; }
      return { results: [{ label: 'aᵇ mod n', value: String(r), primary: true }, { label: 'a mod n', value: String(mod(a)) }, { label: 'Inverse of a mod n', value: or === 1n ? String(mod(os)) : 'none (gcd ≠ 1)' }] };
    }
  });

  UC.add({
    id: 'number-words', cat: 'math', name: 'Number to Words', glyph: 'ABC',
    desc: 'Spell out numbers (international & Indian systems)',
    keywords: 'number to words spell cheque writing',
    inputs: [{ id: 'x', label: 'Number', type: 'text', value: '1234567.89' }, { id: 'sys', label: 'System', type: 'select', seg: true, options: [['intl', 'International'], ['in', 'Indian (lakh, crore)']], value: 'intl' }],
    compute(v) {
      const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
      const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
      const two = (x) => (x < 20 ? ones[x] : tens[Math.floor(x / 10)] + (x % 10 ? '-' + ones[x % 10] : ''));
      const three = (x) => (x >= 100 ? ones[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' ' + two(x % 100) : '') : two(x));
      const s = v.x.replace(/[,\s]/g, ''); if (!/^-?\d+(\.\d+)?$/.test(s)) UC.fail('Enter a number.');
      const neg = s.startsWith('-'), [ip, dp] = s.replace('-', '').split('.');
      let N = BigInt(ip), words = [];
      if (N === 0n) words = ['zero'];
      else if (v.sys === 'intl') {
        const sc = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion'];
        let i = 0; while (N > 0n) { const c = Number(N % 1000n); if (c) words.unshift(three(c) + (sc[i] ? ' ' + sc[i] : '')); N /= 1000n; i++; }
      } else {
        const parts = []; parts.push(Number(N % 1000n)); N /= 1000n; while (N > 0n) { parts.push(Number(N % 100n)); N /= 100n; }
        const sc = ['', 'thousand', 'lakh', 'crore', 'arab', 'kharab'];
        parts.forEach((c, i) => { if (c) words.unshift((i === 0 ? three(c) : two(c)) + (sc[i] ? ' ' + sc[i] : '')); });
      }
      let out = (neg ? 'minus ' : '') + words.join(' ');
      if (dp) out += ' point ' + dp.split('').map((d) => ones[+d] || 'zero').join(' ');
      return { results: [{ label: 'In words', value: out.charAt(0).toUpperCase() + out.slice(1), primary: true }] };
    }
  });

  UC.add({
    id: 'percent-error', cat: 'math', name: 'Percent Error', glyph: 'ε%',
    desc: 'Absolute, relative and percent error',
    keywords: 'percent error relative absolute experimental theoretical',
    inputs: [{ id: 'm', label: 'Measured value', type: 'number', value: 9.6, half: true }, { id: 't', label: 'True value', type: 'number', value: 9.81, half: true }],
    compute(v) {
      return { results: [{ label: 'Percent error', value: Math.abs(v.m - v.t) / Math.abs(v.t) * 100, fmt: 'pct:4', primary: true }, { label: 'Absolute error', value: Math.abs(v.m - v.t), fmt: 'num:6' }, { label: 'Relative error', value: (v.m - v.t) / v.t, fmt: 'num:6' }], steps: [S.f('|measured − true| ÷ |true| × 100')] };
    }
  });
})(window.UC);
