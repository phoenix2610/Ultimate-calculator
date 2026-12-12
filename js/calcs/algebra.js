(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const n = (x, d) => F.num(x, d == null ? 6 : d);
  const cx = (re, im) => (Math.abs(im) < 1e-12 ? n(re) : n(re) + (im < 0 ? ' − ' : ' + ') + n(Math.abs(im)) + 'i');
  const fx = (src) => { const f = UC.expr.compile(src); return (x) => { try { return f({ vars: { x } }); } catch (e) { return NaN; } }; };

  function sample(f, a, b, N) { return M.range(N + 1, (i) => { const x = a + (b - a) * i / N; const y = f(x); return { x, y: isFinite(y) && Math.abs(y) < 1e12 ? y : null }; }); }
  function roots(f, a, b, N) {
    const out = []; N = N || 2000; let px = a, py = f(a);
    for (let i = 1; i <= N; i++) {
      const x = a + (b - a) * i / N, y = f(x);
      if (isFinite(y) && isFinite(py)) {
        if (y === 0) out.push(x);
        else if (Math.sign(y) !== Math.sign(py) && py !== 0) { const r = M.bisect(f, px, x, 1e-13); if (Math.abs(f(r)) < 1e-6 * Math.max(1, Math.abs(py), Math.abs(y))) out.push(r); }
      }
      px = x; py = y;
    }
    return out.filter((r, i) => i === 0 || Math.abs(r - out[i - 1]) > 1e-7);
  }
  UC.calc = { sample, roots, fx };

  UC.add({
    id: 'quadratic', cat: 'algebra', name: 'Quadratic Equation Solver', glyph: 'ax²', popular: true, charts: true,
    desc: 'Roots (real or complex), vertex, discriminant & graph',
    keywords: 'quadratic equation formula roots solver parabola discriminant vertex',
    inputs: [{ id: 'a', label: 'a', type: 'number', value: 1, third: true }, { id: 'b', label: 'b', type: 'number', value: -3, third: true }, { id: 'c', label: 'c', type: 'number', value: -10, third: true }],
    compute(v) {
      const { a, b, c } = v;
      if (a === 0) { if (b === 0) UC.fail('Not an equation (a = b = 0).'); return { results: [{ label: 'Linear root', value: -c / b, fmt: 'num:8', primary: true }] }; }
      const D = b * b - 4 * a * c, vx = -b / (2 * a), vy = c - b * b / (4 * a);
      let r1, r2, kind;
      if (D > 0) { const q = -0.5 * (b + Math.sign(b || 1) * Math.sqrt(D)); r1 = n(q / a); r2 = n(c / q); kind = 'Two real roots'; }
      else if (D === 0) { r1 = r2 = n(vx); kind = 'One repeated root'; }
      else { r1 = cx(vx, Math.sqrt(-D) / (2 * a)); r2 = cx(vx, -Math.sqrt(-D) / (2 * a)); kind = 'Complex conjugate roots'; }
      const span = Math.max(4, D > 0 ? Math.abs(Math.sqrt(D) / a) : 4);
      const pts = sample((x) => a * x * x + b * x + c, vx - span, vx + span, 200);
      return {
        results: [{ label: 'Roots', value: r1 === r2 ? 'x = ' + r1 : 'x₁ = ' + r1 + ',  x₂ = ' + r2, primary: true, note: kind }, { label: 'Discriminant Δ', value: D, fmt: 'num:6' }, { label: 'Vertex', value: '(' + n(vx) + ', ' + n(vy) + ')' }, { label: 'Axis of symmetry', value: 'x = ' + n(vx) }, { label: 'y-intercept', value: c, fmt: 'num:6' }, { label: 'Opens', value: a > 0 ? 'Upward (minimum)' : 'Downward (maximum)' }],
        charts: [{ type: 'line', title: 'y = ' + a + 'x² ' + (b < 0 ? '− ' : '+ ') + Math.abs(b) + 'x ' + (c < 0 ? '− ' : '+ ') + Math.abs(c), wide: true, xLinear: true, labels: null, series: [{ label: 'f(x)', data: pts, tension: 0 }, { label: 'Vertex & roots', type: 'scatter', data: [{ x: vx, y: vy }].concat(D >= 0 ? [{ x: (-b + Math.sqrt(D)) / (2 * a), y: 0 }, { x: (-b - Math.sqrt(D)) / (2 * a), y: 0 }] : []), color: UC.color(3), radius: 6 }], beginAtZero: false }],
        steps: [S.f('x = (−b ± √(b² − 4ac)) / 2a'), 'Δ = b² − 4ac = ' + n(b * b) + ' − ' + n(4 * a * c) + ' = <b>' + n(D) + '</b>', D >= 0 ? '√Δ = ' + n(Math.sqrt(D)) : '√Δ = ' + n(Math.sqrt(-D)) + 'i', 'x = (' + n(-b) + ' ± ' + (D >= 0 ? n(Math.sqrt(D)) : n(Math.sqrt(-D)) + 'i') + ') / ' + n(2 * a), 'Vertex: x = −b/2a = ' + n(vx) + ', y = ' + n(vy)]
      };
    }
  });

  function polyRoots(co) {
    while (co.length > 1 && Math.abs(co[0]) < 1e-14) co = co.slice(1);
    const deg = co.length - 1; if (deg < 1) return [];
    const a = co.map((c) => c / co[0]);
    let z = M.range(deg, (k) => [Math.cos(2 * Math.PI * k / deg + 0.4) * 1.1, Math.sin(2 * Math.PI * k / deg + 0.4) * 1.1]);
    const mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
    const div = (p, q) => { const d = q[0] * q[0] + q[1] * q[1]; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; };
    const ev = (x) => a.reduce((acc, c) => { const m2 = mul(acc, x); return [m2[0] + c, m2[1]]; }, [0, 0]);
    for (let it = 0; it < 800; it++) {
      let delta = 0;
      z = z.map((zi, i) => { let den = [1, 0]; z.forEach((zj, j) => { if (i !== j) den = mul(den, [zi[0] - zj[0], zi[1] - zj[1]]); }); const d = div(ev(zi), den); delta = Math.max(delta, Math.hypot(d[0], d[1])); return [zi[0] - d[0], zi[1] - d[1]]; });
      if (delta < 1e-14) break;
    }
    return z.map(([re, im]) => [Math.abs(re) < 1e-10 ? 0 : re, Math.abs(im) < 1e-9 ? 0 : im]).sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  }

  UC.add({
    id: 'polynomial', cat: 'algebra', name: 'Polynomial Root Finder', glyph: 'Pₙ', charts: true,
    desc: 'All real & complex roots of any polynomial (incl. cubic, quartic)',
    keywords: 'polynomial roots cubic quartic quintic equation solver durand kerner',
    inputs: [{ id: 'co', label: 'Coefficients, highest power first', type: 'text', value: '1, -6, 11, -6', note: 'e.g. 1, 0, -2, 5 means x³ − 2x + 5' }],
    compute(v) {
      const co = M.nums(v.co); if (co.length < 2) UC.fail('Enter at least two coefficients.');
      const rs = polyRoots(co), deg = co.length - 1;
      const f = (x) => co.reduce((a, c) => a * x + c, 0);
      const real = rs.filter((r) => r[1] === 0).map((r) => r[0]);
      const span = Math.max(3, ...real.map(Math.abs)) * 1.4;
      const terms = co.map((c, i) => { const p = deg - i; if (!c) return ''; const s = (c < 0 ? ' − ' : ' + ') + (Math.abs(c) === 1 && p ? '' : n(Math.abs(c), 4)) + (p ? 'x' + (p > 1 ? F.sup(p) : '') : ''); return s; }).join('').replace(/^ \+ /, '').replace(/^ − /, '−');
      return {
        results: [{ label: 'Polynomial', value: terms + ' = 0', primary: true, note: 'degree ' + deg + ' · ' + real.length + ' real root' + (real.length === 1 ? '' : 's') }].concat(rs.map((r, i) => ({ label: 'x' + (i + 1), value: cx(r[0], r[1]) }))),
        charts: [{ type: 'line', title: 'Graph', wide: true, xLinear: true, labels: null, series: [{ label: 'p(x)', data: sample(f, -span, span, 300), tension: 0 }, { label: 'Real roots', type: 'scatter', data: real.map((x) => ({ x, y: 0 })), color: UC.color(3), radius: 6 }], beginAtZero: false, options: { scales: { y: { suggestedMin: -10, suggestedMax: 10 } } } }],
        steps: ['Roots found numerically with the Durand–Kerner (Weierstrass) method, which converges to all complex roots simultaneously.', 'Check: sum of roots = ' + n(-co[1] / co[0]) + ' (= −a₁/a₀), product = ' + n(Math.pow(-1, deg) * co[deg] / co[0])]
      };
    }
  });

  function parseMatrix(s) {
    const rows = String(s).trim().split(/\n|;/).map((r) => M.nums(r)).filter((r) => r.length);
    if (!rows.length) throw new UC.InputError('Enter a matrix: one row per line, values separated by spaces or commas.');
    const c = rows[0].length; if (rows.some((r) => r.length !== c)) throw new UC.InputError('All rows must have the same number of entries.');
    return rows;
  }
  function det(A) {
    const m = A.map((r) => r.slice()), N = m.length; let d = 1;
    for (let i = 0; i < N; i++) {
      let p = i; for (let r = i + 1; r < N; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
      if (Math.abs(m[p][i]) < 1e-14) return 0;
      if (p !== i) { [m[p], m[i]] = [m[i], m[p]]; d = -d; }
      d *= m[i][i];
      for (let r = i + 1; r < N; r++) { const f = m[r][i] / m[i][i]; for (let c = i; c < N; c++) m[r][c] -= f * m[i][c]; }
    }
    return d;
  }
  function rref(A) {
    const m = A.map((r) => r.slice()); const R = m.length, C = m[0].length; let lead = 0, rank = 0;
    for (let r = 0; r < R && lead < C; r++, lead++) {
      let i = r; while (Math.abs(m[i][lead]) < 1e-12) { i++; if (i === R) { i = r; lead++; if (lead === C) return { m, rank }; } }
      [m[i], m[r]] = [m[r], m[i]];
      const lv = m[r][lead]; m[r] = m[r].map((x) => x / lv);
      for (let k = 0; k < R; k++) if (k !== r) { const f = m[k][lead]; m[k] = m[k].map((x, j) => x - f * m[r][j]); }
      rank++;
    }
    return { m, rank };
  }
  function inverse(A) {
    const N = A.length; const aug = A.map((r, i) => r.concat(M.range(N, (j) => (i === j ? 1 : 0))));
    const { m, rank } = rref(aug); if (rank < N || Math.abs(det(A)) < 1e-14) return null;
    return m.map((r) => r.slice(N));
  }
  const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
  const matHtml = (A) => '<table class="mini-table">' + A.map((r) => '<tr>' + r.map((x) => '<td class="r">' + F.num(Math.abs(x) < 1e-12 ? 0 : x, 6) + '</td>').join('') + '</tr>').join('') + '</table>';
  UC.matrix = { parseMatrix, det, rref, inverse, mul };

  UC.add({
    id: 'linear-system', cat: 'algebra', name: 'System of Linear Equations', glyph: 'Ax=b',
    desc: 'Solve n equations in n unknowns (Gauss-Jordan)',
    keywords: 'linear system equations simultaneous solve gaussian elimination cramer 2x2 3x3',
    inputs: [{ id: 'A', label: 'Augmented matrix [A | b] — one equation per line', type: 'textarea', rows: 4, value: '2 1 -1 8\n-3 -1 2 -11\n-2 1 2 -3', note: 'Example: 2x + y − z = 8 → “2 1 -1 8”' }],
    compute(v) {
      const A = parseMatrix(v.A), N = A.length;
      if (A[0].length !== N + 1) UC.fail('For ' + N + ' equations, each line needs ' + (N + 1) + ' numbers (coefficients + constant).');
      const coef = A.map((r) => r.slice(0, N)), d = det(coef);
      const { m, rank } = rref(A);
      const rankA = rref(coef).rank;
      if (rankA < rank) return { results: [{ label: 'Solution', value: 'No solution (inconsistent)', primary: true, tone: 'bad' }] };
      if (rankA < N) return { results: [{ label: 'Solution', value: 'Infinitely many solutions', primary: true, tone: 'warn', note: 'rank ' + rankA + ' < ' + N }], html: '<div class="card-title"><b>Reduced row echelon form</b></div>' + matHtml(m) };
      const names = N <= 4 ? ['x', 'y', 'z', 'w'] : M.range(N, (i) => 'x' + (i + 1));
      return {
        results: [{ label: 'Solution', value: m.map((r, i) => names[i] + ' = ' + n(r[N])).join(',  '), primary: true }, { label: 'Determinant', value: d, fmt: 'num:6' }].concat(m.map((r, i) => ({ label: names[i], value: r[N], fmt: 'num:10' }))),
        html: '<div class="card-title"><b>Reduced row echelon form</b></div>' + matHtml(m),
        steps: ['Form the augmented matrix and apply row operations (swap, scale, add multiples) until the left block is the identity.', 'The last column then holds the solution.']
      };
    }
  });

  UC.add({
    id: 'matrix', cat: 'algebra', name: 'Matrix Calculator', glyph: '[M]',
    desc: 'Determinant, inverse, transpose, rank, multiply & more',
    keywords: 'matrix determinant inverse transpose rank multiply add rref eigenvalues trace',
    inputs: [
      { id: 'op', label: 'Operation', type: 'select', options: [['det', 'Determinant, rank & trace'], ['inv', 'Inverse'], ['tr', 'Transpose'], ['rref', 'Row echelon (RREF)'], ['eig', 'Eigenvalues'], ['mul', 'A × B'], ['add', 'A + B'], ['sub', 'A − B'], ['pow', 'Aⁿ']], value: 'det' },
      { id: 'A', label: 'Matrix A', type: 'textarea', rows: 4, value: '4 -2 1\n3 6 -4\n2 1 8' },
      { id: 'B', label: 'Matrix B', type: 'textarea', rows: 4, value: '1 0 2\n0 1 0\n3 0 1', show: (v) => ['mul', 'add', 'sub'].includes(v.op) },
      { id: 'p', label: 'Power n', type: 'number', value: 3, show: (v) => v.op === 'pow' }
    ],
    compute(v) {
      const A = parseMatrix(v.A), sq = A.length === A[0].length;
      const need = () => { if (!sq) UC.fail('This operation needs a square matrix.'); };
      let out, res = [];
      switch (v.op) {
        case 'det': { need(); const d = det(A); res = [{ label: 'Determinant', value: d, fmt: 'num:8', primary: true }, { label: 'Rank', value: rref(A).rank, fmt: 'int' }, { label: 'Trace', value: M.sum(A.map((r, i) => r[i])), fmt: 'num:8' }, { label: 'Invertible', value: Math.abs(d) > 1e-12 ? 'Yes' : 'No (singular)' }]; break; }
        case 'inv': need(); out = inverse(A); if (!out) UC.fail('Matrix is singular (determinant 0) — no inverse.'); res = [{ label: 'Inverse exists', value: 'det = ' + n(det(A)), primary: true }]; break;
        case 'tr': out = A[0].map((_, j) => A.map((r) => r[j])); res = [{ label: 'Transpose', value: out.length + ' × ' + out[0].length, primary: true }]; break;
        case 'rref': { const r = rref(A); out = r.m; res = [{ label: 'Rank', value: r.rank, fmt: 'int', primary: true }]; break; }
        case 'eig': {
          need();
          const N = A.length; let Mk = M.range(N, () => M.range(N, () => 0)); const c = [1];
          for (let k = 1; k <= N; k++) {
            Mk = mul(A, Mk).map((r, i) => r.map((x, j) => x + (i === j ? c[k - 1] : 0)));
            c.push(-M.sum(mul(A, Mk).map((r, i) => r[i])) / k);
          }
          const ev = polyRoots(c);
          res = [{ label: 'Eigenvalues', value: ev.map((e) => cx(e[0], e[1])).join(',  '), primary: true }, { label: 'Characteristic polynomial coefficients', value: c.map((x) => n(x, 4)).join(', ') }];
          break;
        }
        case 'pow': { need(); let R = M.range(A.length, (i) => M.range(A.length, (j) => (i === j ? 1 : 0))); for (let k = 0; k < Math.round(v.p); k++) R = mul(R, A); out = R; res = [{ label: 'Aⁿ computed', value: 'n = ' + Math.round(v.p), primary: true }]; break; }
        default: {
          const B = parseMatrix(v.B);
          if (v.op === 'mul') { if (A[0].length !== B.length) UC.fail('Columns of A must equal rows of B.'); out = mul(A, B); }
          else { if (A.length !== B.length || A[0].length !== B[0].length) UC.fail('A and B must be the same size.'); out = A.map((r, i) => r.map((x, j) => (v.op === 'add' ? x + B[i][j] : x - B[i][j]))); }
          res = [{ label: 'Result size', value: out.length + ' × ' + out[0].length, primary: true }];
        }
      }
      return { results: res, html: out ? '<div class="card-title"><b>Result</b></div>' + matHtml(out) : '' };
    }
  });

  UC.add({
    id: 'derivative', cat: 'algebra', name: 'Derivative Calculator', glyph: 'd/dx', charts: true,
    desc: 'Numerical derivative, tangent line and f′ graph',
    keywords: 'derivative differentiate slope tangent line calculus numerical',
    inputs: [{ id: 'f', label: 'f(x)', type: 'text', value: 'x^3 - 2x^2 + sin(x)' }, { id: 'x0', label: 'At x =', type: 'number', value: 1.5, half: true }, { id: 'span', label: 'Graph ± range', type: 'number', value: 4, half: true }],
    compute(v) {
      const f = fx(v.f), x0 = v.x0, h = 1e-4 * Math.max(1, Math.abs(x0));
      const d1 = (x) => (-f(x + 2 * h) + 8 * f(x + h) - 8 * f(x - h) + f(x - 2 * h)) / (12 * h);
      const d2 = (x) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
      const y0 = f(x0), m = d1(x0);
      if (!isFinite(y0)) UC.fail('f(x) is undefined at x = ' + x0);
      const a = x0 - v.span, b = x0 + v.span;
      return {
        results: [{ label: 'f′(' + x0 + ')', value: m, fmt: 'num:8', primary: true, note: 'slope of the tangent' }, { label: 'f(' + x0 + ')', value: y0, fmt: 'num:8' }, { label: 'f″(' + x0 + ')', value: d2(x0), fmt: 'num:6', note: d2(x0) > 0 ? 'concave up' : 'concave down' }, { label: 'Tangent line', value: 'y = ' + n(m) + 'x ' + (y0 - m * x0 < 0 ? '− ' : '+ ') + n(Math.abs(y0 - m * x0)) }],
        charts: [{ type: 'line', title: 'f(x), f′(x) and tangent', wide: true, xLinear: true, labels: null, beginAtZero: false, series: [{ label: 'f(x)', data: sample(f, a, b, 300), tension: 0 }, { label: 'f′(x)', data: sample(d1, a, b, 300), color: UC.color(2), dashed: true, tension: 0 }, { label: 'Tangent', data: [{ x: a, y: y0 + m * (a - x0) }, { x: b, y: y0 + m * (b - x0) }], color: UC.color(3), tension: 0 }, { label: 'Point', type: 'scatter', data: [{ x: x0, y: y0 }], color: UC.color(3), radius: 6 }] }],
        steps: [S.f("f′(x) ≈ [−f(x+2h) + 8f(x+h) − 8f(x−h) + f(x−2h)] / 12h"), 'Five-point central difference with h = ' + F.sci(h, 2) + ' (error ∝ h⁴).']
      };
    }
  });

  UC.add({
    id: 'integral', cat: 'algebra', name: 'Definite Integral', glyph: '∫', charts: true,
    desc: 'Area under a curve (adaptive Simpson) with shaded graph',
    keywords: 'integral integration area under curve definite simpson calculus',
    inputs: [{ id: 'f', label: 'f(x)', type: 'text', value: 'exp(-x^2)' }, { id: 'a', label: 'Lower limit a', type: 'number', value: -2, half: true }, { id: 'b', label: 'Upper limit b', type: 'number', value: 2, half: true }],
    compute(v) {
      const f = fx(v.f);
      const simpson = (a, b, fa, fm, fb) => (b - a) / 6 * (fa + 4 * fm + fb);
      let evals = 0;
      const adapt = (a, b, fa, fm, fb, whole, eps, depth) => {
        const m = (a + b) / 2, lm = (a + m) / 2, rm = (m + b) / 2, flm = f(lm), frm = f(rm); evals += 2;
        const left = simpson(a, m, fa, flm, fm), right = simpson(m, b, fm, frm, fb);
        if (depth <= 0 || Math.abs(left + right - whole) <= 15 * eps) return left + right + (left + right - whole) / 15;
        return adapt(a, m, fa, flm, fm, left, eps / 2, depth - 1) + adapt(m, b, fm, frm, fb, right, eps / 2, depth - 1);
      };
      const a = v.a, b = v.b, fa = f(a), fb = f(b), fm = f((a + b) / 2);
      const I = adapt(a, b, fa, fm, fb, simpson(a, b, fa, fm, fb), 1e-10, 40);
      if (!isFinite(I)) UC.fail('Integral did not converge — check the function is defined on [a, b].');
      const pad = (b - a) * 0.25;
      return {
        results: [{ label: '∫ f(x) dx from ' + a + ' to ' + b, value: I, fmt: 'num:10', primary: true }, { label: 'Average value', value: I / (b - a), fmt: 'num:8' }, { label: 'Function evaluations', value: evals + 3, fmt: 'int' }],
        charts: [{ type: 'line', title: 'Area under f(x)', wide: true, xLinear: true, labels: null, beginAtZero: false, series: [{ label: 'Area', data: sample(f, a, b, 200), fill: true, tension: 0 }, { label: 'f(x)', data: sample(f, a - pad, b + pad, 300), color: UC.color(2), tension: 0, width: 1.5 }] }],
        steps: [S.f('∫ₐᵇ f(x)dx ≈ (b−a)/6 · [f(a) + 4f(m) + f(b)]'), 'Applied recursively, halving intervals until the error estimate is below 10⁻¹⁰ (adaptive Simpson’s rule with Richardson correction).']
      };
    }
  });

  UC.add({
    id: 'equation-solver', cat: 'algebra', name: 'Equation Solver', glyph: 'f=g', charts: true,
    desc: 'Solve any equation f(x) = g(x) numerically',
    keywords: 'equation solver solve for x root finder intersection numerical',
    inputs: [{ id: 'l', label: 'Left side', type: 'text', value: 'cos(x)', half: true }, { id: 'r', label: 'Right side', type: 'text', value: 'x/3', half: true }, { id: 'a', label: 'Search from', type: 'number', value: -10, half: true }, { id: 'b', label: 'to', type: 'number', value: 10, half: true }],
    compute(v) {
      const L = fx(v.l), R = fx(v.r), g = (x) => L(x) - R(x);
      const rs = roots(g, v.a, v.b, 4000);
      return {
        results: [{ label: rs.length ? rs.length + ' solution' + (rs.length > 1 ? 's' : '') : 'No solutions in range', value: rs.length ? rs.map((x) => 'x = ' + n(x, 8)).join(',  ') : '—', primary: true }],
        charts: [{ type: 'line', title: 'Intersections', wide: true, xLinear: true, labels: null, beginAtZero: false, series: [{ label: v.l, data: sample(L, v.a, v.b, 400), tension: 0 }, { label: v.r, data: sample(R, v.a, v.b, 400), color: UC.color(2), tension: 0 }, { label: 'Solutions', type: 'scatter', data: rs.map((x) => ({ x, y: L(x) })), color: UC.color(3), radius: 6 }] }],
        steps: ['Rewrite as h(x) = (' + v.l + ') − (' + v.r + ') = 0.', 'Scan [' + v.a + ', ' + v.b + '] for sign changes, then refine each with bisection to ~1e-13.']
      };
    }
  });

  UC.add({
    id: 'summation', cat: 'algebra', name: 'Summation (Σ) & Product (Π)', glyph: 'Σ',
    desc: 'Evaluate Σ and Π of an expression in n',
    keywords: 'summation sigma series sum product pi notation',
    inputs: [{ id: 'e', label: 'Expression in n', type: 'text', value: '1/n^2' }, { id: 'a', label: 'From n =', type: 'number', value: 1, half: true }, { id: 'b', label: 'To n =', type: 'number', value: 1000, half: true }],
    compute(v) {
      const f = UC.expr.compile(v.e); const a = Math.round(v.a), b = Math.round(v.b);
      if (b - a > 1e7) UC.fail('Range too large (max 10 million terms).');
      let s = 0, p = 1; for (let k = a; k <= b; k++) { const y = f({ vars: { n: k, k, i: k, x: k } }); s += y; p *= y; }
      return { results: [{ label: 'Σ', value: s, fmt: 'num:12', primary: true }, { label: 'Π', value: p, fmt: 'sig:12' }, { label: 'Terms', value: b - a + 1, fmt: 'int' }] };
    }
  });

  UC.add({
    id: 'complex', cat: 'algebra', name: 'Complex Numbers', glyph: 'a+bi',
    desc: 'Arithmetic, polar form, powers & roots',
    keywords: 'complex numbers imaginary polar rectangular modulus argument euler de moivre',
    inputs: [
      { id: 'a', label: 'z₁ real', type: 'number', value: 3, half: true }, { id: 'b', label: 'z₁ imaginary', type: 'number', value: 4, half: true },
      { id: 'c', label: 'z₂ real', type: 'number', value: 1, half: true }, { id: 'd', label: 'z₂ imaginary', type: 'number', value: -2, half: true },
      { id: 'k', label: 'Power / root of z₁', type: 'number', value: 3 }
    ],
    compute(v) {
      const { a, b, c, d } = v, r = Math.hypot(a, b), th = Math.atan2(b, a), den = c * c + d * d, k = v.k;
      const roots2 = M.range(Math.max(1, Math.round(k)), (j) => { const rr = Math.pow(r, 1 / k), t = (th + 2 * Math.PI * j) / k; return cx(rr * Math.cos(t), rr * Math.sin(t)); });
      return {
        results: [{ label: 'z₁ in polar form', value: n(r) + ' ∠ ' + n(th * 180 / Math.PI, 4) + '°', primary: true, note: '= ' + n(r) + '·e^(' + n(th, 5) + 'i)' }, { label: 'z₁ + z₂', value: cx(a + c, b + d) }, { label: 'z₁ − z₂', value: cx(a - c, b - d) }, { label: 'z₁ × z₂', value: cx(a * c - b * d, a * d + b * c) }, { label: 'z₁ ÷ z₂', value: den ? cx((a * c + b * d) / den, (b * c - a * d) / den) : 'undefined' }, { label: '|z₁|', value: r, fmt: 'num:8' }, { label: 'conj(z₁)', value: cx(a, -b) }, { label: 'z₁^' + k, value: cx(Math.pow(r, k) * Math.cos(k * th), Math.pow(r, k) * Math.sin(k * th)) }, { label: k + '-th roots of z₁', value: roots2.join(';  '), wide: true }],
        steps: [S.f('De Moivre: (r∠θ)ⁿ = rⁿ∠(nθ)')]
      };
    }
  });

  UC.add({
    id: 'vector', cat: 'algebra', name: 'Vector Calculator', glyph: 'v⃗',
    desc: 'Dot, cross, magnitude, angle & projection',
    keywords: 'vector dot product cross product magnitude angle projection unit vector',
    inputs: [{ id: 'u', label: 'Vector u', type: 'text', value: '3, -2, 5', half: true }, { id: 'w', label: 'Vector v', type: 'text', value: '1, 4, -1', half: true }],
    compute(v) {
      const u = M.nums(v.u), w = M.nums(v.w);
      if (u.length !== w.length || u.length < 2) UC.fail('Vectors must have the same dimension (2 or more).');
      const dot = M.sum(u.map((x, i) => x * w[i])), mu = Math.hypot(...u), mw = Math.hypot(...w);
      const ang = Math.acos(M.clamp(dot / (mu * mw), -1, 1)) * 180 / Math.PI;
      const vec = (a) => '⟨' + a.map((x) => n(x, 4)).join(', ') + '⟩';
      const cross = u.length === 3 ? [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]] : null;
      return {
        results: [{ label: 'Dot product u·v', value: dot, fmt: 'num:8', primary: true }, cross ? { label: 'Cross product u×v', value: vec(cross) } : null, { label: '|u|', value: mu, fmt: 'num:6' }, { label: '|v|', value: mw, fmt: 'num:6' }, { label: 'Angle between', value: ang, fmt: 'num:4', note: 'degrees' }, { label: 'u + v', value: vec(u.map((x, i) => x + w[i])) }, { label: 'u − v', value: vec(u.map((x, i) => x - w[i])) }, { label: 'proj_v u', value: vec(w.map((x) => x * dot / (mw * mw))) }, { label: 'unit u', value: vec(u.map((x) => x / mu)) }, cross ? { label: 'Parallelogram area', value: Math.hypot(...cross), fmt: 'num:6' } : null].filter(Boolean)
      };
    }
  });

  UC.add({
    id: 'limit', cat: 'algebra', name: 'Limit Estimator', glyph: 'lim',
    desc: 'Numerically estimate one- and two-sided limits',
    keywords: 'limit calculus approach left right sided',
    inputs: [{ id: 'f', label: 'f(x)', type: 'text', value: 'sin(x)/x' }, { id: 'a', label: 'x → ', type: 'text', value: '0', note: 'Use “inf” or “-inf” for limits at infinity' }],
    compute(v) {
      const f = fx(v.f), s = v.a.trim().toLowerCase();
      const seq = (g) => M.range(9, (k) => g(Math.pow(10, -(k + 1))));
      if (s === 'inf' || s === '-inf') {
        const sg = s === 'inf' ? 1 : -1; const vals = M.range(8, (k) => f(sg * Math.pow(10, k + 1)));
        return { results: [{ label: 'Limit', value: vals[7], fmt: 'num:8', primary: true }], tables: [{ title: 'Convergence', cols: ['x', 'f(x)'], fmts: ['sci', 'num:10'], rows: vals.map((y, k) => [sg * Math.pow(10, k + 1), y]) }] };
      }
      const a = Number(s); if (!isFinite(a)) UC.fail('Enter a number, inf or -inf.');
      const L = seq((h) => f(a - h)), R = seq((h) => f(a + h));
      const l = L[8], r = R[8], same = Math.abs(l - r) < 1e-5 * Math.max(1, Math.abs(l));
      return { results: [{ label: same ? 'Limit' : 'Limit does not exist (sides differ)', value: same ? (l + r) / 2 : NaN, fmt: 'num:8', primary: true }, { label: 'Left-hand', value: l, fmt: 'num:8' }, { label: 'Right-hand', value: r, fmt: 'num:8' }], tables: [{ title: 'Approach', cols: ['h', 'f(a − h)', 'f(a + h)'], fmts: ['sci', 'num:10', 'num:10'], rows: L.map((y, k) => [Math.pow(10, -(k + 1)), y, R[k]]) }] };
    }
  });
})(window.UC);
