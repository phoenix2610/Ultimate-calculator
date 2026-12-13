(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const n = (x, d) => F.num(x, d == null ? 6 : d);

  function describe(a) {
    const s = a.slice().sort((x, y) => x - y), N = s.length, mean = M.mean(s);
    const q = (p) => { const i = (N - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
    const ss = M.sum(s.map((x) => (x - mean) ** 2));
    const sd = Math.sqrt(ss / (N - 1)), psd = Math.sqrt(ss / N);
    const counts = {}; s.forEach((x) => (counts[x] = (counts[x] || 0) + 1));
    const maxc = Math.max(...Object.values(counts));
    const modes = maxc > 1 ? Object.keys(counts).filter((k) => counts[k] === maxc).map(Number) : [];
    const skew = N > 2 ? N / ((N - 1) * (N - 2)) * M.sum(s.map((x) => ((x - mean) / sd) ** 3)) : NaN;
    const kurt = N > 3 ? (N * (N + 1)) / ((N - 1) * (N - 2) * (N - 3)) * M.sum(s.map((x) => ((x - mean) / sd) ** 4)) - 3 * (N - 1) ** 2 / ((N - 2) * (N - 3)) : NaN;
    return { s, N, mean, median: q(0.5), q1: q(0.25), q3: q(0.75), min: s[0], max: s[N - 1], sd, psd, var: sd * sd, pvar: psd * psd, modes, skew, kurt, sum: M.sum(s), se: sd / Math.sqrt(N), q };
  }
  UC.describe = describe;

  function histogram(s, bins) {
    const min = s[0], max = s[s.length - 1], k = bins || Math.max(5, Math.min(20, Math.ceil(Math.log2(s.length) + 1)));
    const w = (max - min) / k || 1, counts = new Array(k).fill(0);
    s.forEach((x) => counts[Math.min(k - 1, Math.floor((x - min) / w))]++);
    return { labels: counts.map((_, i) => F.sig(min + i * w, 4) + '–' + F.sig(min + (i + 1) * w, 4)), counts };
  }

  UC.add({
    id: 'descriptive-stats', cat: 'stats', name: 'Descriptive Statistics', glyph: 'σ', popular: true, charts: true,
    desc: 'Mean, median, mode, SD, quartiles, skewness & histogram',
    keywords: 'statistics mean median mode standard deviation variance quartile range iqr skewness kurtosis histogram',
    inputs: [{ id: 'data', label: 'Data set', type: 'textarea', rows: 5, value: '23, 29, 20, 32, 23, 21, 33, 25, 30, 27, 26, 24, 31, 28, 22, 35, 19, 26, 29, 41' }],
    compute(v) {
      const a = M.nums(v.data); if (a.length < 2) UC.fail('Enter at least two numbers.');
      const d = describe(a), iqr = d.q3 - d.q1, outl = d.s.filter((x) => x < d.q1 - 1.5 * iqr || x > d.q3 + 1.5 * iqr);
      const h = histogram(d.s);
      return {
        results: [
          { label: 'Mean', value: d.mean, fmt: 'num:6', primary: true, note: 'n = ' + d.N + ', sum = ' + n(d.sum) },
          { label: 'Median', value: d.median, fmt: 'num:6' }, { label: 'Mode', value: d.modes.length ? d.modes.map((x) => n(x)).join(', ') : 'none' },
          { label: 'Std dev (sample)', value: d.sd, fmt: 'num:6' }, { label: 'Std dev (population)', value: d.psd, fmt: 'num:6' },
          { label: 'Variance (sample)', value: d.var, fmt: 'num:6' }, { label: 'Range', value: d.max - d.min, fmt: 'num:6', note: n(d.min) + ' to ' + n(d.max) },
          { label: 'Q1 / Q3', value: n(d.q1) + ' / ' + n(d.q3) }, { label: 'IQR', value: iqr, fmt: 'num:6' },
          { label: 'Skewness', value: d.skew, fmt: 'num:4' }, { label: 'Excess kurtosis', value: d.kurt, fmt: 'num:4' },
          { label: 'Std error of mean', value: d.se, fmt: 'num:6' }, { label: 'Coefficient of variation', value: d.sd / d.mean * 100, fmt: 'pct:2' },
          { label: 'Outliers (1.5×IQR)', value: outl.length ? outl.join(', ') : 'none' }
        ],
        charts: [
          { type: 'bar', title: 'Histogram', labels: h.labels, series: [{ label: 'Frequency', data: h.counts }], legend: false },
          { type: 'scatter', title: 'Values in order (sorted)', labels: null, series: [{ label: 'Value', data: d.s.map((y, i) => ({ x: i + 1, y })) }, { label: 'Mean', type: 'line', data: [{ x: 1, y: d.mean }, { x: d.N, y: d.mean }], color: UC.color(3), dashed: true, radius: 0, showLine: true }], beginAtZero: false }
        ],
        tables: [{ title: 'Frequency table', cols: ['Value', 'Count', 'Relative', 'Cumulative'], fmts: ['num:6', 'int', 'pct:2', 'pct:2'], rows: (() => { const c = {}; d.s.forEach((x) => (c[x] = (c[x] || 0) + 1)); let cum = 0; return Object.keys(c).map(Number).sort((x, y) => x - y).map((k) => { cum += c[k]; return [k, c[k], c[k] / d.N * 100, cum / d.N * 100]; }); })() }],
        steps: [S.f('x̄ = Σx / n = ' + n(d.sum) + ' / ' + d.N + ' = ' + n(d.mean)), S.f('s = √(Σ(x − x̄)² / (n − 1)) = √(' + n(d.var * (d.N - 1)) + ' / ' + (d.N - 1) + ') = ' + n(d.sd)), 'Sorted: ' + d.s.slice(0, 40).join(', ') + (d.N > 40 ? ' …' : '')]
      };
    }
  });

  UC.add({
    id: 'normal-dist', cat: 'stats', name: 'Normal Distribution', glyph: 'N(μ,σ)', charts: true,
    desc: 'Probabilities, percentiles and the bell curve',
    keywords: 'normal distribution gaussian bell curve probability z score percentile cdf pdf',
    inputs: [
      { id: 'mu', label: 'Mean μ', type: 'number', value: 100, half: true }, { id: 'sd', label: 'Std dev σ', type: 'number', value: 15, half: true },
      { id: 'mode', label: 'Find', type: 'select', options: [['lt', 'P(X < x)'], ['gt', 'P(X > x)'], ['between', 'P(a < X < b)'], ['outside', 'P(X < a or X > b)'], ['inv', 'x for a given percentile']], value: 'between' },
      { id: 'x', label: 'x (or a)', type: 'number', value: 85, half: true, show: (v) => v.mode !== 'inv' },
      { id: 'x2', label: 'b', type: 'number', value: 130, half: true, show: (v) => v.mode === 'between' || v.mode === 'outside' },
      { id: 'p', label: 'Percentile', type: 'number', suf: '%', value: 95, show: (v) => v.mode === 'inv' }
    ],
    compute(v) {
      if (v.sd <= 0) UC.fail('σ must be positive.');
      const z = (x) => (x - v.mu) / v.sd, cdf = (x) => M.normCdf(z(x));
      let p, a = v.x, b = v.x2, label, inside;
      switch (v.mode) {
        case 'lt': p = cdf(a); label = 'P(X < ' + a + ')'; inside = (x) => x <= a; break;
        case 'gt': p = 1 - cdf(a); label = 'P(X > ' + a + ')'; inside = (x) => x >= a; break;
        case 'between': p = cdf(b) - cdf(a); label = 'P(' + a + ' < X < ' + b + ')'; inside = (x) => x >= a && x <= b; break;
        case 'outside': p = 1 - (cdf(b) - cdf(a)); label = 'P(X < ' + a + ' or X > ' + b + ')'; inside = (x) => x <= a || x >= b; break;
        case 'inv': a = v.mu + v.sd * M.normInv(v.p / 100); p = v.p / 100; label = v.p + 'th percentile'; inside = (x) => x <= a; break;
      }
      const xs = M.range(241, (i) => v.mu - 4 * v.sd + i * v.sd / 30);
      const pdf = (x) => M.normPdf(z(x)) / v.sd;
      return {
        results: [v.mode === 'inv' ? { label: label, value: a, fmt: 'num:6', primary: true, note: 'z = ' + n(M.normInv(p), 4) } : { label, value: p, fmt: 'num:6', primary: true, note: F.pct(p * 100, 4) },
          { label: 'z-score' + (v.mode === 'between' || v.mode === 'outside' ? 's' : ''), value: v.mode === 'between' || v.mode === 'outside' ? n(z(a), 4) + ' and ' + n(z(b), 4) : n(z(a), 4) }, { label: 'Within ±1σ / ±2σ / ±3σ', value: '68.27% / 95.45% / 99.73%' }],
        charts: [{ type: 'line', title: 'Bell curve', wide: true, xLinear: true, labels: null, series: [{ label: 'Shaded area', data: xs.map((x) => ({ x, y: inside(x) ? pdf(x) : null })), fill: true, tension: 0.2, color: UC.color(0), fillStrength: 0.5 }, { label: 'Density', data: xs.map((x) => ({ x, y: pdf(x) })), color: UC.color(2), tension: 0.2 }], fmt: 'sig' }],
        steps: [S.f('z = (x − μ) / σ'), S.f('Φ(z) = ½[1 + erf(z/√2)]')]
      };
    }
  });

  UC.add({
    id: 'z-score', cat: 'stats', name: 'Z-Score & Percentile', glyph: 'z',
    desc: 'Standard score, percentile & p-values',
    keywords: 'z score standard score percentile p value',
    inputs: [{ id: 'x', label: 'Raw score x', type: 'number', value: 1350 }, { id: 'mu', label: 'Mean', type: 'number', value: 1050, half: true }, { id: 'sd', label: 'Std dev', type: 'number', value: 200, half: true }],
    compute(v) {
      const z = (v.x - v.mu) / v.sd, p = M.normCdf(z);
      return { results: [{ label: 'z-score', value: z, fmt: 'num:4', primary: true }, { label: 'Percentile', value: p * 100, fmt: 'pct:2' }, { label: 'P(Z > z)', value: 1 - p, fmt: 'num:6' }, { label: 'Two-tailed p-value', value: 2 * (1 - M.normCdf(Math.abs(z))), fmt: 'num:6' }], steps: [S.f('z = (' + v.x + ' − ' + v.mu + ') / ' + v.sd + ' = ' + n(z, 4))] };
    }
  });

  UC.add({
    id: 'binomial', cat: 'stats', name: 'Binomial Distribution', glyph: 'B(n,p)', charts: true,
    desc: 'Exact, at-most and at-least probabilities',
    keywords: 'binomial distribution probability successes trials coin',
    inputs: [{ id: 'n', label: 'Trials n', type: 'number', value: 20, third: true }, { id: 'p', label: 'Success prob. p', type: 'number', value: 0.3, third: true }, { id: 'k', label: 'Successes k', type: 'number', value: 6, third: true }],
    compute(v) {
      const N = Math.round(v.n), k = Math.round(v.k); if (N > 1000) UC.fail('n up to 1000.');
      const pmf = (i) => Math.exp(lnC(N, i) + i * Math.log(v.p) + (N - i) * Math.log(1 - v.p));
      function lnC(a, b) { let s = 0; for (let i = 1; i <= b; i++) s += Math.log(a - b + i) - Math.log(i); return s; }
      const all = M.range(N + 1, (i) => (v.p === 0 ? (i === 0 ? 1 : 0) : v.p === 1 ? (i === N ? 1 : 0) : pmf(i)));
      const le = M.sum(all.slice(0, k + 1));
      return {
        results: [{ label: 'P(X = ' + k + ')', value: all[k], fmt: 'num:8', primary: true }, { label: 'P(X ≤ ' + k + ')', value: le, fmt: 'num:8' }, { label: 'P(X ≥ ' + k + ')', value: 1 - le + all[k], fmt: 'num:8' }, { label: 'Mean np', value: N * v.p, fmt: 'num:4' }, { label: 'Std dev', value: Math.sqrt(N * v.p * (1 - v.p)), fmt: 'num:4' }],
        charts: [{ type: 'bar', title: 'Probability mass function', wide: true, labels: all.map((_, i) => i), series: [{ label: 'P(X = k)', data: all, colors: all.map((_, i) => (i === k ? UC.color(3) : UC.color(0))) }], legend: false, fmt: 'sig' }],
        steps: [S.f('P(X = k) = C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ')]
      };
    }
  });

  UC.add({
    id: 'poisson', cat: 'stats', name: 'Poisson Distribution', glyph: 'Pois', charts: true,
    desc: 'Probability of k events at average rate λ',
    keywords: 'poisson distribution events rate lambda',
    inputs: [{ id: 'l', label: 'Average rate λ', type: 'number', value: 4, half: true }, { id: 'k', label: 'Events k', type: 'number', value: 6, half: true }],
    compute(v) {
      const K = Math.round(v.k), top = Math.max(K + 5, Math.ceil(v.l * 2.5) + 5);
      const pmf = M.range(top + 1, (i) => Math.exp(-v.l + i * Math.log(v.l) - Math.log(M.fact(i))));
      const le = M.sum(pmf.slice(0, K + 1));
      return { results: [{ label: 'P(X = ' + K + ')', value: pmf[K], fmt: 'num:8', primary: true }, { label: 'P(X ≤ ' + K + ')', value: le, fmt: 'num:8' }, { label: 'P(X > ' + K + ')', value: 1 - le, fmt: 'num:8' }], charts: [{ type: 'bar', title: 'PMF', wide: true, labels: pmf.map((_, i) => i), series: [{ label: 'P', data: pmf, colors: pmf.map((_, i) => (i === K ? UC.color(3) : UC.color(2))) }], legend: false }] };
    }
  });

  UC.add({
    id: 'confidence-interval', cat: 'stats', name: 'Confidence Interval', glyph: 'CI', charts: true,
    desc: 'For a mean or a proportion',
    keywords: 'confidence interval margin of error mean proportion t z',
    inputs: [
      { id: 'type', label: 'For a', type: 'select', seg: true, options: [['mean', 'Mean'], ['prop', 'Proportion']], value: 'mean' },
      { id: 'xbar', label: 'Sample mean', type: 'number', value: 72.4, half: true, show: (v) => v.type === 'mean' },
      { id: 's', label: 'Sample std dev', type: 'number', value: 8.1, half: true, show: (v) => v.type === 'mean' },
      { id: 'x', label: 'Successes', type: 'number', value: 412, half: true, show: (v) => v.type === 'prop' },
      { id: 'n', label: 'Sample size n', type: 'number', value: 50, half: true },
      { id: 'cl', label: 'Confidence level', type: 'select', seg: true, options: [[90, '90%'], [95, '95%'], [99, '99%']], value: 95 }
    ],
    compute(v) {
      const z = M.normInv(1 - (1 - v.cl / 100) / 2);
      let c, se, lab;
      if (v.type === 'mean') { const t = tCrit(v.cl / 100, v.n - 1); c = v.xbar; se = v.s / Math.sqrt(v.n); var crit = t; lab = 't* = ' + n(t, 4) + ' (df = ' + (v.n - 1) + ')'; }
      else { c = v.x / v.n; se = Math.sqrt(c * (1 - c) / v.n); crit = z; lab = 'z* = ' + n(z, 4); }
      const me = crit * se;
      return { results: [{ label: v.cl + '% confidence interval', value: '(' + n(c - me, 5) + ', ' + n(c + me, 5) + ')', primary: true }, { label: 'Margin of error', value: me, fmt: 'num:6' }, { label: 'Point estimate', value: c, fmt: 'num:6' }, { label: 'Standard error', value: se, fmt: 'num:6' }, { label: 'Critical value', value: lab }], steps: [S.f('CI = estimate ± critical × SE')] };
    }
  });

  function tCdf(t, df) {
    const x = df / (df + t * t);
    const ib = incBeta(x, df / 2, 0.5);
    return t > 0 ? 1 - 0.5 * ib : 0.5 * ib;
  }
  function incBeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const lbeta = lgamma(a + b) - lgamma(a) - lgamma(b);
    const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b + lbeta);
    if (x > (a + 1) / (a + b + 2)) return 1 - incBeta(1 - x, b, a);
    let f = 1, c = 1, d = 0;
    for (let i = 0; i <= 300; i++) {
      const m = Math.floor(i / 2);
      let num = i === 0 ? 1 : i % 2 === 0 ? (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m)) : -((a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
      d = 1 + num * d; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d;
      c = 1 + num / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      const cd = c * d; f *= cd;
      if (Math.abs(1 - cd) < 1e-12) break;
    }
    return front * (f - 1) / a;
  }
  function lgamma(z) { return Math.log(Math.abs(M.gamma(z))); }
  function tCrit(conf, df) { return M.bisect((t) => tCdf(t, df) - (1 - (1 - conf) / 2), 0, 1000, 1e-10); }
  function chiCdf(x, k) { return lowerGamma(k / 2, x / 2); }
  function lowerGamma(s, x) {
    if (x <= 0) return 0;
    if (x < s + 1) { let sum = 1 / s, term = 1 / s; for (let i = 1; i < 500; i++) { term *= x / (s + i); sum += term; if (term < sum * 1e-15) break; } return sum * Math.exp(-x + s * Math.log(x) - lgamma(s)); }
    let b = x + 1 - s, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) { const an = -i * (i - s); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
    return 1 - Math.exp(-x + s * Math.log(x) - lgamma(s)) * h;
  }
  UC.dist = { tCdf, tCrit, chiCdf };

  UC.add({
    id: 't-test', cat: 'stats', name: 't-Test', glyph: 't',
    desc: 'One-sample, two-sample (Welch) and paired t-tests',
    keywords: 't test student hypothesis p value welch paired two sample significance',
    inputs: [
      { id: 'type', label: 'Test', type: 'select', seg: true, options: [['one', 'One-sample'], ['two', 'Two-sample (Welch)'], ['paired', 'Paired']], value: 'two' },
      { id: 'a', label: 'Sample A', type: 'textarea', rows: 3, value: '82, 75, 91, 68, 88, 79, 85, 90, 73, 84' },
      { id: 'b', label: 'Sample B', type: 'textarea', rows: 3, value: '71, 69, 80, 65, 74, 77, 70, 72, 68, 75', show: (v) => v.type !== 'one' },
      { id: 'mu0', label: 'Hypothesized mean μ₀', type: 'number', value: 75, show: (v) => v.type === 'one' },
      { id: 'alpha', label: 'Significance α', type: 'number', value: 0.05 }
    ],
    compute(v) {
      const A = M.nums(v.a), B = M.nums(v.b);
      let t, df, diff;
      if (v.type === 'one') { const d = describe(A); t = (d.mean - v.mu0) / d.se; df = d.N - 1; diff = d.mean - v.mu0; }
      else if (v.type === 'paired') { if (A.length !== B.length) UC.fail('Paired samples must be the same length.'); const d = describe(A.map((x, i) => x - B[i])); t = d.mean / d.se; df = d.N - 1; diff = d.mean; }
      else { const a = describe(A), b = describe(B), va = a.var / a.N, vb = b.var / b.N; t = (a.mean - b.mean) / Math.sqrt(va + vb); df = (va + vb) ** 2 / (va * va / (a.N - 1) + vb * vb / (b.N - 1)); diff = a.mean - b.mean; }
      const p = 2 * (1 - tCdf(Math.abs(t), df)), sig = p < v.alpha;
      return { results: [{ label: 'p-value (two-tailed)', value: p, fmt: 'num:6', primary: true, tone: sig ? 'good' : 'warn', note: sig ? 'Significant at α = ' + v.alpha + ' — reject H₀' : 'Not significant — fail to reject H₀' }, { label: 't statistic', value: t, fmt: 'num:4' }, { label: 'Degrees of freedom', value: df, fmt: 'num:2' }, { label: 'Mean difference', value: diff, fmt: 'num:4' }, { label: 'Critical t', value: tCrit(1 - v.alpha, df), fmt: 'num:4' }] };
    }
  });

  UC.add({
    id: 'ab-test', cat: 'stats', name: 'A/B Test Significance', glyph: 'A/B', charts: true,
    desc: 'Is your variant’s conversion lift real?',
    keywords: 'ab test split test conversion significance uplift two proportion z test',
    inputs: [
      { id: 'na', label: 'Visitors A', type: 'number', value: 10000, half: true }, { id: 'ca', label: 'Conversions A', type: 'number', value: 320, half: true },
      { id: 'nb', label: 'Visitors B', type: 'number', value: 10000, half: true }, { id: 'cb', label: 'Conversions B', type: 'number', value: 378, half: true },
      { id: 'cl', label: 'Confidence', type: 'select', seg: true, options: [[90, '90%'], [95, '95%'], [99, '99%']], value: 95 }
    ],
    compute(v) {
      const pa = v.ca / v.na, pb = v.cb / v.nb, pp = (v.ca + v.cb) / (v.na + v.nb);
      const z = (pb - pa) / Math.sqrt(pp * (1 - pp) * (1 / v.na + 1 / v.nb)), p = 2 * (1 - M.normCdf(Math.abs(z)));
      const sig = p < 1 - v.cl / 100;
      const se = (x, nn) => Math.sqrt(x * (1 - x) / nn), zc = M.normInv(1 - (1 - v.cl / 100) / 2);
      return {
        results: [{ label: sig ? 'Significant result ✓' : 'Not significant yet', value: (pb / pa - 1) * 100, fmt: 'pct:2', primary: true, tone: sig ? 'good' : 'warn', note: 'relative uplift of B over A' }, { label: 'Conversion A', value: pa * 100, fmt: 'pct:3' }, { label: 'Conversion B', value: pb * 100, fmt: 'pct:3' }, { label: 'p-value', value: p, fmt: 'num:5' }, { label: 'z-score', value: z, fmt: 'num:3' }, { label: 'Confidence', value: (1 - p) * 100, fmt: 'pct:2' }],
        charts: [{ type: 'bar', title: 'Conversion rate with ' + v.cl + '% CI', labels: ['A', 'B'], series: [{ label: 'CI range', data: [[pa - zc * se(pa, v.na), pa + zc * se(pa, v.na)].map((x) => x * 100), [pb - zc * se(pb, v.nb), pb + zc * se(pb, v.nb)].map((x) => x * 100)], colors: [UC.color(8), UC.color(1)] }], fmt: 'pct', legend: false, beginAtZero: false }]
      };
    }
  });

  UC.add({
    id: 'sample-size', cat: 'stats', name: 'Sample Size Calculator', glyph: 'n',
    desc: 'Survey sample size for a margin of error',
    keywords: 'sample size survey margin of error population confidence',
    inputs: [{ id: 'cl', label: 'Confidence', type: 'select', seg: true, options: [[90, '90%'], [95, '95%'], [99, '99%']], value: 95 }, { id: 'e', label: 'Margin of error', type: 'number', suf: '%', value: 5, half: true }, { id: 'p', label: 'Expected proportion', type: 'number', suf: '%', value: 50, half: true }, { id: 'N', label: 'Population size (optional)', type: 'number', value: '', optional: true }],
    compute(v) {
      const z = M.normInv(1 - (1 - v.cl / 100) / 2), p = v.p / 100, e = v.e / 100;
      const n0 = z * z * p * (1 - p) / (e * e), nn = isNaN(v.N) ? n0 : n0 / (1 + (n0 - 1) / v.N);
      return { results: [{ label: 'Required sample size', value: Math.ceil(nn), fmt: 'int', primary: true }, { label: 'Infinite-population size', value: Math.ceil(n0), fmt: 'int' }, { label: 'z*', value: z, fmt: 'num:4' }], steps: [S.f('n₀ = z²·p(1−p) / e²'), isNaN(v.N) ? null : S.f('n = n₀ / (1 + (n₀ − 1)/N)')] };
    }
  });

  UC.add({
    id: 'correlation', cat: 'stats', name: 'Correlation & Linear Regression', glyph: 'r', charts: true,
    desc: 'Pearson r, R², best-fit line and predictions',
    keywords: 'correlation regression linear least squares pearson r squared trend line',
    inputs: [{ id: 'x', label: 'X values', type: 'textarea', rows: 2, value: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10' }, { id: 'y', label: 'Y values', type: 'textarea', rows: 2, value: '2.3, 4.1, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.3, 19.9' }, { id: 'px', label: 'Predict Y at X =', type: 'number', value: 12, optional: true }],
    compute(v) {
      const X = M.nums(v.x), Y = M.nums(v.y); if (X.length !== Y.length || X.length < 3) UC.fail('Need ≥ 3 paired values of equal count.');
      const N = X.length, mx = M.mean(X), my = M.mean(Y);
      const sxy = M.sum(X.map((x, i) => (x - mx) * (Y[i] - my))), sxx = M.sum(X.map((x) => (x - mx) ** 2)), syy = M.sum(Y.map((y) => (y - my) ** 2));
      const b = sxy / sxx, a = my - b * mx, r = sxy / Math.sqrt(sxx * syy);
      const resid = Y.map((y, i) => y - (a + b * X[i])), se = Math.sqrt(M.sum(resid.map((e) => e * e)) / (N - 2));
      const tStat = r * Math.sqrt((N - 2) / (1 - r * r)), p = 2 * (1 - tCdf(Math.abs(tStat), N - 2));
      const lo = Math.min(...X), hi = Math.max(...X);
      return {
        results: [{ label: 'Regression line', value: 'ŷ = ' + n(b, 5) + 'x ' + (a < 0 ? '− ' : '+ ') + n(Math.abs(a), 5), primary: true }, { label: 'Pearson r', value: r, fmt: 'num:5', note: Math.abs(r) > 0.7 ? 'strong' : Math.abs(r) > 0.4 ? 'moderate' : 'weak' }, { label: 'R²', value: r * r, fmt: 'num:5' }, { label: 'Standard error', value: se, fmt: 'num:5' }, { label: 'p-value (slope)', value: p, fmt: 'num:6' }, isNaN(v.px) ? null : { label: 'Predicted Y at ' + v.px, value: a + b * v.px, fmt: 'num:5' }].filter(Boolean),
        charts: [{ type: 'scatter', title: 'Scatter plot & fit', wide: true, labels: null, series: [{ label: 'Data', data: X.map((x, i) => ({ x, y: Y[i] })) }, { label: 'Best fit', type: 'line', data: [{ x: lo, y: a + b * lo }, { x: hi, y: a + b * hi }], color: UC.color(3), showLine: true, radius: 0 }], beginAtZero: false }],
        steps: [S.f('b = Σ(x−x̄)(y−ȳ) / Σ(x−x̄)² = ' + n(sxy) + ' / ' + n(sxx) + ' = ' + n(b)), S.f('a = ȳ − b·x̄ = ' + n(my) + ' − ' + n(b) + '×' + n(mx) + ' = ' + n(a))]
      };
    }
  });

  UC.add({
    id: 'chi-square', cat: 'stats', name: 'Chi-Square Test', glyph: 'χ²',
    desc: 'Goodness of fit or independence (contingency table)',
    keywords: 'chi square test independence goodness of fit contingency table',
    inputs: [
      { id: 'type', label: 'Test', type: 'select', seg: true, options: [['ind', 'Independence (table)'], ['gof', 'Goodness of fit']], value: 'ind' },
      { id: 'table', label: 'Observed table (rows on lines)', type: 'textarea', rows: 4, value: '30 10 15\n20 25 20', show: (v) => v.type === 'ind' },
      { id: 'obs', label: 'Observed counts', type: 'text', value: '48, 35, 15, 2', show: (v) => v.type === 'gof' },
      { id: 'exp', label: 'Expected proportions or counts', type: 'text', value: '0.5, 0.3, 0.15, 0.05', show: (v) => v.type === 'gof' }
    ],
    compute(v) {
      let chi = 0, df;
      if (v.type === 'ind') {
        const T = UC.matrix.parseMatrix(v.table), R = T.map((r) => M.sum(r)), C = T[0].map((_, j) => M.sum(T.map((r) => r[j]))), N = M.sum(R);
        T.forEach((r, i) => r.forEach((o, j) => { const e = R[i] * C[j] / N; chi += (o - e) ** 2 / e; }));
        df = (T.length - 1) * (T[0].length - 1);
      } else {
        const O = M.nums(v.obs), E0 = M.nums(v.exp); if (O.length !== E0.length) UC.fail('Observed and expected must have the same count.');
        const N = M.sum(O), se = M.sum(E0), E = E0.map((e) => e / se * N);
        O.forEach((o, i) => (chi += (o - E[i]) ** 2 / E[i])); df = O.length - 1;
      }
      const p = 1 - chiCdf(chi, df);
      return { results: [{ label: 'p-value', value: p, fmt: 'num:6', primary: true, tone: p < 0.05 ? 'good' : 'warn', note: p < 0.05 ? 'Significant at 5%' : 'Not significant at 5%' }, { label: 'χ² statistic', value: chi, fmt: 'num:4' }, { label: 'Degrees of freedom', value: df, fmt: 'int' }] };
    }
  });

  UC.add({
    id: 'probability', cat: 'stats', name: 'Probability Calculator', glyph: 'P(A)', charts: true,
    desc: 'Union, intersection, complements & independent events',
    keywords: 'probability events union intersection independent and or not',
    inputs: [{ id: 'a', label: 'P(A)', type: 'number', value: 0.4, half: true }, { id: 'b', label: 'P(B)', type: 'number', value: 0.5, half: true }, { id: 'rep', label: 'Repeat A over n trials', type: 'number', value: 5 }],
    compute(v) {
      const { a, b } = v; if (a < 0 || a > 1 || b < 0 || b > 1) UC.fail('Probabilities must be between 0 and 1.');
      return { results: [{ label: 'P(A and B)', value: a * b, fmt: 'num:6', primary: true, note: 'assuming independence' }, { label: 'P(A or B)', value: a + b - a * b, fmt: 'num:6' }, { label: 'P(not A)', value: 1 - a, fmt: 'num:6' }, { label: 'P(A xor B)', value: a + b - 2 * a * b, fmt: 'num:6' }, { label: 'P(neither)', value: (1 - a) * (1 - b), fmt: 'num:6' }, { label: 'P(A at least once in ' + v.rep + ')', value: 1 - Math.pow(1 - a, v.rep), fmt: 'num:6' }] };
    }
  });

  UC.add({
    id: 'dice', cat: 'stats', name: 'Dice Probability', glyph: '⚄', charts: true,
    desc: 'Distribution of sums for any dice',
    keywords: 'dice probability sum d6 d20 roll',
    inputs: [{ id: 'n', label: 'Number of dice', type: 'number', value: 2, half: true }, { id: 's', label: 'Sides', type: 'number', value: 6, half: true }, { id: 't', label: 'Target sum', type: 'number', value: 7 }],
    compute(v) {
      const N = Math.round(v.n), Sd = Math.round(v.s); if (N < 1 || N > 50 || Sd < 2 || Sd > 1000) UC.fail('1–50 dice, 2–1000 sides.');
      let d = [1]; for (let i = 0; i < N; i++) { const nd = new Array(d.length + Sd - 1).fill(0); d.forEach((c, j) => { for (let f = 0; f < Sd; f++) nd[j + f] += c; }); d = nd; }
      const tot = Math.pow(Sd, N), probs = d.map((c) => c / tot), idx = Math.round(v.t) - N;
      const p = probs[idx] || 0, ge = M.sum(probs.slice(Math.max(0, idx)));
      return { results: [{ label: 'P(sum = ' + v.t + ')', value: p * 100, fmt: 'pct:4', primary: true }, { label: 'P(sum ≥ ' + v.t + ')', value: ge * 100, fmt: 'pct:4' }, { label: 'P(sum ≤ ' + v.t + ')', value: (1 - ge + p) * 100, fmt: 'pct:4' }, { label: 'Expected sum', value: N * (Sd + 1) / 2, fmt: 'num:2' }], charts: [{ type: 'bar', title: 'Sum distribution', wide: true, labels: probs.map((_, i) => i + N), series: [{ label: 'Probability', data: probs.map((x) => x * 100), colors: probs.map((_, i) => (i === idx ? UC.color(3) : UC.color(4))) }], fmt: 'pct', legend: false }] };
    }
  });
})(window.UC);
