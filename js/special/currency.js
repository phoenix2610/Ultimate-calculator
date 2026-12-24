(function (UC) {
  'use strict';
  const h = UC.h, F = UC.fmt;

  const FALLBACK = { USD: 1, EUR: 0.86, GBP: 0.75, INR: 88.2, JPY: 150, CNY: 7.12, AUD: 1.53, CAD: 1.39, CHF: 0.8, SGD: 1.3, HKD: 7.78, AED: 3.6725, SAR: 3.75, NZD: 1.72, SEK: 9.5, NOK: 10.1, DKK: 6.42, ZAR: 17.5, BRL: 5.4, MXN: 18.5, KRW: 1400, RUB: 80, TRY: 41.5, IDR: 16500, MYR: 4.22, THB: 32.5, PHP: 58, PKR: 282, BDT: 122, NGN: 1500, EGP: 48, KES: 129, ILS: 3.3, PLN: 3.65, CZK: 21, HUF: 335, VND: 26300, QAR: 3.64, KWD: 0.306, LKR: 300, NPR: 141, BHD: 0.376, OMR: 0.385, ISK: 123, RON: 4.37, BGN: 1.68, CLP: 950, COP: 3900, ARS: 1400, PEN: 3.45, TWD: 30.5, UAH: 41.5, MAD: 9.1, GHS: 12 };
  const MAJOR = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CNY', 'AUD', 'CAD', 'CHF', 'SGD', 'AED', 'HKD'];
  const name = (c) => { try { return new Intl.DisplayNames(['en'], { type: 'currency' }).of(c); } catch (e) { return c; } };
  const flag = (c) => { const cc = c.slice(0, 2); if (c === 'EUR') return '🇪🇺'; if (!/^[A-Z]{2}$/.test(cc)) return ''; return String.fromCodePoint(...cc.split('').map((x) => 127397 + x.charCodeAt(0))); };

  async function getRates() {
    const cached = UC.store.get('fx', null);
    if (cached && Date.now() - cached.t < 6 * 3600e3) return cached;
    const tryFetch = async (url, map) => { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return map(await r.json()); };
    try {
      const d = await tryFetch('https://open.er-api.com/v6/latest/USD', (j) => { if (j.result !== 'success') throw new Error('bad'); return { rates: j.rates, date: j.time_last_update_utc, src: 'ExchangeRate-API' }; });
      d.t = Date.now(); d.live = true; UC.store.set('fx', d); return d;
    } catch (e) {  }
    try {
      const d = await tryFetch('https://api.frankfurter.app/latest?from=USD', (j) => ({ rates: Object.assign({ USD: 1 }, j.rates), date: j.date, src: 'European Central Bank (Frankfurter)' }));
      d.t = Date.now(); d.live = true; UC.store.set('fx', d); return d;
    } catch (e) {  }
    if (cached) return Object.assign({}, cached, { stale: true });
    return { rates: FALLBACK, date: 'approximate', src: 'built-in offline table', live: false };
  }

  UC.add({
    id: 'currency', cat: 'convert', name: 'Currency Converter', glyph: '¤', popular: true,
    desc: 'Live exchange rates for 160+ currencies, with history chart',
    keywords: 'currency exchange rate forex fx convert dollar euro rupee pound yen money',
    render(box, ctx) {
      const p = ctx.params;
      const st = { amt: p.v || '1000', from: p.from || UC.settings.currency || 'USD', to: p.to || (UC.settings.currency === 'USD' ? 'EUR' : 'USD'), range: '1Y', data: null, chart: null };
      const amt = h('input', { class: 'inp conv-in', type: 'text', inputmode: 'decimal', value: st.amt, 'aria-label': 'Amount' });
      const fromSel = h('select', { class: 'inp', 'aria-label': 'From currency' }), toSel = h('select', { class: 'inp', 'aria-label': 'To currency' });
      const out = h('div', { class: 'conv-out' }), formula = h('div', { class: 'conv-formula' }), status = h('div', { class: 'fx-status' });
      const table = h('div', { class: 'conv-grid' });
      const canvas = h('canvas'), chartBox = h('div', { class: 'chart-box', style: 'height:300px' }, canvas), chartNote = h('span');
      const seg = h('div', { class: 'seg fx-range' }, ['1M', '6M', '1Y', '5Y'].map((r) => h('button', { type: 'button', class: r === st.range ? 'on' : '', text: r, onclick: (e) => { st.range = r; Array.from(seg.children).forEach((b) => b.classList.toggle('on', b === e.currentTarget)); history(); } })));
      const swap = h('button', { class: 'icon-btn conv-swap', type: 'button', 'aria-label': 'Swap', html: UC.icon('swap'), onclick: () => { const t = fromSel.value; fromSel.value = toSel.value; toSel.value = t; update(); history(); } });
      box.append(
        h('div', { class: 'card conv-card' },
          h('div', { class: 'conv-row' },
            h('div', { class: 'conv-side' }, h('label', { text: 'Amount' }), h('div', { class: 'ctl' }, amt), h('div', { class: 'ctl select' }, fromSel)),
            swap,
            h('div', { class: 'conv-side' }, h('label', { text: 'Converted' }), out, h('div', { class: 'ctl select' }, toSel))),
          formula, status),
        h('div', { class: 'card', style: 'margin-top:20px' }, h('div', { class: 'chart-title' }, h('b', { text: 'Exchange-rate history' }), chartNote, seg), chartBox),
        h('div', { class: 'card', style: 'margin-top:20px' }, h('div', { class: 'card-title', html: UC.icon('grid') + '<b>In major currencies</b><span>click to copy</span>' }), table)
      );

      function fill(rates) {
        const codes = Object.keys(rates).sort((a, b) => (MAJOR.indexOf(a) + 1 || 99) - (MAJOR.indexOf(b) + 1 || 99) || a.localeCompare(b));
        [fromSel, toSel].forEach((s, i) => { s.innerHTML = ''; codes.forEach((c) => s.append(h('option', { value: c, text: flag(c) + ' ' + c + ' — ' + name(c) }))); s.value = i ? st.to : st.from; if (s.selectedIndex < 0) s.value = i ? 'EUR' : 'USD'; });
      }
      function update() {
        if (!st.data) return;
        const R = st.data.rates, a = UC.parseNum(amt.value), f = fromSel.value, t = toSel.value;
        const rate = R[t] / R[f], v = a * rate;
        const fmtC = (x, c) => { try { return new Intl.NumberFormat(UC.settings.locale, { style: 'currency', currency: c, maximumFractionDigits: Math.abs(x) < 1 ? 6 : 2 }).format(x); } catch (e) { return F.num(x, 2) + ' ' + c; } };
        out.innerHTML = '<span class="conv-val">' + (isNaN(v) ? '—' : fmtC(v, t)) + '</span>';
        formula.innerHTML = '<b>1 ' + f + ' = ' + F.sig(rate, 8) + ' ' + t + '</b><span>1 ' + t + ' = ' + F.sig(1 / rate, 8) + ' ' + f + '</span>';
        table.innerHTML = '';
        MAJOR.concat(Object.keys(R).filter((c) => !MAJOR.includes(c)).slice(0, 0)).filter((c) => R[c] && c !== f).forEach((c) => {
          const val = a * R[c] / R[f];
          const cell = h('button', { type: 'button', class: 'conv-cell' + (c === t ? ' on' : ''), html: '<span>' + flag(c) + ' ' + UC.esc(name(c)) + '</span><b>' + (isNaN(val) ? '—' : fmtC(val, c)) + '</b><em>' + c + '</em>' });
          cell.addEventListener('click', () => UC.copy(val.toFixed(2)));
          cell.addEventListener('dblclick', () => { toSel.value = c; update(); history(); });
          table.append(cell);
        });
        try { window.history.replaceState(null, '', UC.url('/c/currency?v=') + encodeURIComponent(amt.value) + '&from=' + f + '&to=' + t); } catch (e) {  }
      }
      async function history() {
        const f = fromSel.value, t = toSel.value;
        const days = { '1M': 31, '6M': 183, '1Y': 365, '5Y': 1826 }[st.range];
        const end = new Date(), start = new Date(Date.now() - days * 864e5);
        chartNote.textContent = 'loading…';
        try {
          const url = 'https://api.frankfurter.app/' + UC.m.isoDate(start) + '..' + UC.m.isoDate(end) + '?from=' + f + '&to=' + t;
          const r = await fetch(url); if (!r.ok) throw new Error('unsupported');
          const j = await r.json(); const dates = Object.keys(j.rates || {}).sort();
          if (!dates.length) throw new Error('no data');
          const vals = dates.map((d) => j.rates[d][t]);
          const step = Math.max(1, Math.floor(dates.length / 260));
          const ds = dates.filter((_, i) => i % step === 0), vs = vals.filter((_, i) => i % step === 0);
          const ch = (vals[vals.length - 1] / vals[0] - 1) * 100;
          chartNote.innerHTML = f + ' → ' + t + ' · <span class="' + (ch >= 0 ? 'tone-good' : 'tone-bad') + '">' + (ch >= 0 ? '▲ ' : '▼ ') + F.pct(Math.abs(ch), 2) + '</span> · low ' + F.sig(Math.min(...vals), 6) + ' · high ' + F.sig(Math.max(...vals), 6);
          st.chart = UC.drawChart(canvas, { type: 'area', labels: ds.map((d) => UC.fmt.date(UC.m.parseDate(d), { month: 'short', day: 'numeric', year: days > 400 ? '2-digit' : undefined })), series: [{ label: '1 ' + f + ' in ' + t, data: vs, color: ch >= 0 ? UC.color(1) : UC.color(3) }], beginAtZero: false, fmt: 'sig', legend: false }, st.chart);
        } catch (e) {
          chartNote.textContent = 'History unavailable for this pair or offline (ECB reference currencies only).';
          if (st.chart) { st.chart.destroy(); st.chart = null; }
        }
      }
      UC.byId.currency.destroy = () => { if (st.chart) st.chart.destroy(); };
      status.innerHTML = '<span class="pill">Loading rates…</span>';
      getRates().then((d) => {
        st.data = d; fill(d.rates); update(); history();
        status.innerHTML = d.live ? '<span class="pill">● Live</span> Rates from ' + UC.esc(d.src) + ' · updated ' + UC.esc(String(d.date).replace(/ \+0000$/, '')) : d.stale ? '<span class="pill">Cached</span> Offline — showing last saved rates (' + UC.esc(String(d.date)) + ')' : '<span class="pill">Offline</span> Showing approximate built-in rates — connect to the internet for live data.';
      });
      [amt].forEach((e) => e.addEventListener('input', update));
      [fromSel, toSel].forEach((e) => e.addEventListener('change', () => { update(); history(); }));
    }
  });
})(window.UC);
