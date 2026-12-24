window.UC = window.UC || {};
(function (UC) {
  'use strict';

  UC.paths = document.documentElement.hasAttribute('data-paths');
  UC.url = (path) => (UC.paths ? '' : '#') + path;
  UC.here = () => (UC.paths ? location.pathname + location.search : location.hash);

  UC.store = {
    get(k, d) {
      try { const v = localStorage.getItem('uc:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) { try { localStorage.setItem('uc:' + k, JSON.stringify(v)); } catch (e) {  } }
  };

  UC.settings = Object.assign(
    { currency: 'USD', locale: 'en-US', decimals: 2, theme: 'dark', accent: 'gold', anim: true },
    UC.store.get('settings', {})
  );
  UC.saveSettings = () => UC.store.set('settings', UC.settings);

  const cache = {};
  function nf(opts) {
    const key = UC.settings.locale + '|' + JSON.stringify(opts);
    if (!cache[key]) {
      try { cache[key] = new Intl.NumberFormat(UC.settings.locale, opts); }
      catch (e) { cache[key] = new Intl.NumberFormat('en-US', opts); }
    }
    return cache[key];
  }
  const bad = (x) => typeof x !== 'number' || !isFinite(x);

  const fmt = {
    money(x, d) {
      if (bad(x)) return '—';
      d = d == null ? UC.settings.decimals : d;
      if (Math.abs(x) >= 1e15) return fmt.cur() + fmt.sig(x, 6);
      return nf({ style: 'currency', currency: UC.settings.currency, minimumFractionDigits: d, maximumFractionDigits: d }).format(x);
    },
    money0(x) { return fmt.money(x, 0); },
    moneyShort(x) {
      if (bad(x)) return '—';
      const a = Math.abs(x);
      const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
      for (const [v, s] of units) if (a >= v) return fmt.cur() + (x / v).toFixed(a / v >= 100 ? 0 : 1).replace(/\.0$/, '') + s;
      return fmt.money(x, 0);
    },
    cur() {
      try {
        const p = nf({ style: 'currency', currency: UC.settings.currency }).formatToParts(0).find((q) => q.type === 'currency');
        return p ? p.value : '$';
      } catch (e) { return '$'; }
    },
    num(x, d) {
      if (x === Infinity) return '∞';
      if (x === -Infinity) return '−∞';
      if (bad(x)) return '—';
      d = d == null ? UC.settings.decimals : d;
      const a = Math.abs(x);
      if (a !== 0 && (a >= 1e15 || a < Math.pow(10, -d) / 2)) return fmt.sci(x, 6);
      return nf({ maximumFractionDigits: d, minimumFractionDigits: 0 }).format(x);
    },
    fixed(x, d) {
      if (bad(x)) return '—';
      d = d == null ? 2 : d;
      return nf({ maximumFractionDigits: d, minimumFractionDigits: d }).format(x);
    },
    int(x) { return bad(x) ? '—' : nf({ maximumFractionDigits: 0 }).format(Math.round(x)); },
    pct(x, d) {
      if (bad(x)) return '—';
      d = d == null ? 2 : d;
      return nf({ maximumFractionDigits: d, minimumFractionDigits: 0 }).format(x) + '%';
    },
    sig(x, s) {
      if (typeof x !== 'number' || isNaN(x)) return '—';
      if (!isFinite(x)) return x > 0 ? '∞' : '−∞';
      s = s || 10;
      if (x === 0) return '0';
      const a = Math.abs(x);
      if (a >= 1e15 || a < 1e-6) return fmt.sci(x, Math.min(s, 8));
      const p = Number(x.toPrecision(s));
      const decimals = Math.max(0, s - 1 - Math.floor(Math.log10(a)));
      return nf({ maximumFractionDigits: Math.min(decimals, 20) }).format(p);
    },
    sci(x, s) {
      if (bad(x)) return '—';
      const [m, e] = x.toExponential((s || 6) - 1).split('e');
      const mm = m.replace(/\.?0+$/, '');
      return mm + ' × 10' + sup(Number(e));
    },
    plain(x, s) {
      if (bad(x)) return '';
      return String(Number(x.toPrecision(s || 12)));
    },
    months(m) {
      if (bad(m)) return '—';
      m = Math.round(m);
      const y = Math.floor(m / 12), r = m % 12;
      const parts = [];
      if (y) parts.push(y + (y === 1 ? ' yr' : ' yrs'));
      if (r || !y) parts.push(r + (r === 1 ? ' mo' : ' mos'));
      return parts.join(' ');
    },
    years(y, d) { return bad(y) ? '—' : fmt.num(y, d == null ? 1 : d) + (Math.abs(y - 1) < 1e-9 ? ' year' : ' years'); },
    date(d, opts) {
      if (!(d instanceof Date) || isNaN(d)) return '—';
      try { return d.toLocaleDateString(UC.settings.locale, opts || { year: 'numeric', month: 'short', day: 'numeric' }); }
      catch (e) { return d.toDateString(); }
    },
    longDate(d) { return fmt.date(d, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }); },
    duration(sec) {
      if (bad(sec)) return '—';
      const neg = sec < 0; sec = Math.abs(sec);
      const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
      const parts = [];
      if (d) parts.push(d + 'd');
      if (h || d) parts.push(h + 'h');
      if (m || h || d) parts.push(m + 'm');
      parts.push((s % 1 ? s.toFixed(1) : s) + 's');
      return (neg ? '−' : '') + parts.join(' ');
    },
    hms(sec) {
      if (bad(sec)) return '—';
      const neg = sec < 0; sec = Math.abs(Math.round(sec));
      const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
      return (neg ? '−' : '') + h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }
  };
  function sup(n) {
    const map = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
    return String(n).split('').map((c) => map[c] || c).join('');
  }
  fmt.sup = sup;
  UC.fmt = fmt;

  UC.fmtv = function (v, spec) {
    if (v == null) return '—';
    if (v instanceof Date) return fmt.date(v);
    if (typeof v === 'string') return spec === 'html' ? v : esc(v);
    if (!spec) spec = 'num';
    const [k, a] = spec.split(':');
    const arg = a == null ? undefined : Number(a);
    switch (k) {
      case 'money': return fmt.money(v, arg);
      case 'money0': return fmt.money0(v);
      case 'moneyShort': return fmt.moneyShort(v);
      case 'num': return fmt.num(v, arg);
      case 'fixed': return fmt.fixed(v, arg);
      case 'int': return fmt.int(v);
      case 'pct': return fmt.pct(v, arg);
      case 'sig': return fmt.sig(v, arg);
      case 'sci': return fmt.sci(v, arg);
      case 'months': return fmt.months(v);
      case 'years': return fmt.years(v, arg);
      case 'duration': return fmt.duration(v);
      case 'hms': return fmt.hms(v);
      default: return fmt.num(v, arg);
    }
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  UC.esc = esc;

  UC.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  };

  const m = {
    round(x, d) { const p = Math.pow(10, d || 0); return Math.round(x * p) / p; },
    clamp(x, a, b) { return Math.min(b, Math.max(a, x)); },
    sum(a) { return a.reduce((s, x) => s + x, 0); },
    mean(a) { return a.length ? m.sum(a) / a.length : NaN; },
    range(n, f) { return Array.from({ length: n }, (_, i) => (f ? f(i) : i)); },
    gcd(a, b) { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) [a, b] = [b, a % b]; return a; },
    lcm(a, b) { return a && b ? Math.abs(Math.round(a) * Math.round(b)) / m.gcd(a, b) : 0; },
    pmt(r, n, pv, fv, type) {
      fv = fv || 0; type = type || 0;
      if (r === 0) return -(pv + fv) / n;
      const q = Math.pow(1 + r, n);
      return -(r * (pv * q + fv)) / ((1 + r * type) * (q - 1));
    },
    fv(r, n, pmt, pv, type) {
      pv = pv || 0; type = type || 0;
      if (r === 0) return -(pv + pmt * n);
      const q = Math.pow(1 + r, n);
      return -(pv * q + pmt * (1 + r * type) * (q - 1) / r);
    },
    pv(r, n, pmt, fv, type) {
      fv = fv || 0; type = type || 0;
      if (r === 0) return -(fv + pmt * n);
      const q = Math.pow(1 + r, n);
      return -(fv + pmt * (1 + r * type) * (q - 1) / r) / q;
    },
    nper(r, pmt, pv, fv, type) {
      fv = fv || 0; type = type || 0;
      if (r === 0) return -(pv + fv) / pmt;
      const z = pmt * (1 + r * type) / r;
      return Math.log((z - fv) / (z + pv)) / Math.log(1 + r);
    },
    rate(n, pmt, pv, fv, type) {
      fv = fv || 0; type = type || 0;
      const f = (r) => {
        if (Math.abs(r) < 1e-12) return pv + pmt * n + fv;
        const q = Math.pow(1 + r, n);
        return pv * q + pmt * (1 + r * type) * (q - 1) / r + fv;
      };
      return m.solve(f, -0.9999, 10);
    },
    solve(f, a, b, steps) {
      steps = steps || 2000;
      let prevX = a, prevY = f(a);
      if (prevY === 0) return a;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const x = a + (b - a) * t * t;
        const y = f(x);
        if (!isFinite(y)) { prevX = x; prevY = y; continue; }
        if (y === 0) return x;
        if (isFinite(prevY) && Math.sign(y) !== Math.sign(prevY)) return m.bisect(f, prevX, x);
        prevX = x; prevY = y;
      }
      return NaN;
    },
    bisect(f, a, b, tol) {
      tol = tol || 1e-12;
      let fa = f(a);
      for (let i = 0; i < 300; i++) {
        const c = (a + b) / 2, fc = f(c);
        if (fc === 0 || (b - a) / 2 < tol) return c;
        if (Math.sign(fc) === Math.sign(fa)) { a = c; fa = fc; } else b = c;
      }
      return (a + b) / 2;
    },
    npv(rate, flows) { return flows.reduce((s, cf, t) => s + cf / Math.pow(1 + rate, t), 0); },
    irr(flows) { return m.solve((r) => m.npv(r, flows), -0.9999, 10, 4000); },
    gamma(z) {
      if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * m.gamma(1 - z));
      z -= 1;
      const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
        12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
      let x = c[0];
      for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
      const t = z + g + 0.5;
      return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
    },
    fact(n) {
      if (n < 0 && Number.isInteger(n)) return NaN;
      if (Number.isInteger(n) && n <= 170) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
      return m.gamma(n + 1);
    },
    nCr(n, r) {
      if (r < 0 || r > n) return 0;
      r = Math.min(r, n - r);
      let res = 1;
      for (let i = 1; i <= r; i++) res = res * (n - r + i) / i;
      return Math.round(res) === res || res > 1e15 ? res : Math.round(res);
    },
    nPr(n, r) { if (r < 0 || r > n) return 0; let res = 1; for (let i = 0; i < r; i++) res *= n - i; return res; },
    erf(x) {
      const s = Math.sign(x); x = Math.abs(x);
      if (x < 2) {
        let sum = x, term = x, n = 0;
        while (Math.abs(term) > 1e-16 * Math.abs(sum) && n < 200) { n++; term *= -x * x / n; sum += term / (2 * n + 1); }
        return s * 2 / Math.sqrt(Math.PI) * sum;
      }
      let f = 0;
      for (let n = 60; n >= 1; n--) f = n / 2 / (x + f);
      const erfc = Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f);
      return s * (1 - erfc);
    },
    normCdf(z) { return 0.5 * (1 + m.erf(z / Math.SQRT2)); },
    normPdf(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); },
    normInv(p) {
      if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
      const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
      const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
      const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
      const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
      const pl = 0.02425; let q, r;
      if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
      if (p <= 1 - pl) { q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
      q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    },
    nums(s) {
      return String(s || '').split(/[\s,;]+/).map((t) => t.trim()).filter((t) => t !== '').map(Number).filter((x) => isFinite(x));
    },
    addMonths(date, n) {
      const d = new Date(date.getTime());
      const day = d.getDate();
      d.setDate(1); d.setMonth(d.getMonth() + n);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(day, last));
      return d;
    },
    parseDate(s) {
      if (s instanceof Date) return s;
      if (!s) return new Date(NaN);
      const p = String(s).split('-').map(Number);
      if (p.length === 3) return new Date(p[0], p[1] - 1, p[2]);
      return new Date(s);
    },
    isoDate(d) {
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    },
    today() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  };
  UC.m = m;

  UC.step = {
    h: (t) => ({ h: t }),
    f: (t) => ({ f: t }),
    note: (t) => ({ note: t })
  };

  UC.toast = function (msg) {
    let t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(UC._toastT);
    UC._toastT = setTimeout(() => t.classList.remove('show'), 1800);
  };

  UC.copy = function (text) {
    const done = () => UC.toast('Copied to clipboard');
    try {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(done, fallback);
    } catch (e) {  }
    fallback();
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { UC.toast('Copy failed'); }
      ta.remove();
    }
  };
})(window.UC);
