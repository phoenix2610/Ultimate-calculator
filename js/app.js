(function (UC) {
  'use strict';
  const h = UC.h, icon = UC.icon, esc = UC.esc;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const state = {
    favs: UC.store.get('favs', []),
    recents: UC.store.get('recents', []),
    cur: null,
    silentHash: false
  };

  function applyTheme() {
    const s = UC.settings;
    let theme = s.theme;
    if (theme === 'system') theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.accent = s.accent;
    UC.applyChartTheme();
    const tb = $('#themeBtn');
    if (tb) tb.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
  }

  function parseHash() {
    const raw = UC.here().replace(/^#/, '') || '/';
    const [path, qs] = raw.split('?');
    const params = {};
    if (qs) for (const part of qs.split('&')) {
      const [k, v] = part.split('=');
      if (k) params[decodeURIComponent(k)] = decodeURIComponent((v || '').replace(/\+/g, ' '));
    }
    return { parts: path.split('/').filter(Boolean), params };
  }

  function go(url) {
    if (UC.here() === url) route();
    else if (UC.paths) { history.pushState(null, '', url); route(); }
    else location.hash = url;
  }

  function upgradeHash() {
    if (!UC.paths || !/^#\//.test(location.hash)) return false;
    history.replaceState(null, '', location.hash.slice(1));
    return true;
  }

  function followLink(e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin) return;
    if (!/^\/($|c\/|cat\/|all$|favorites$)/.test(a.pathname)) return;
    e.preventDefault();
    go(a.pathname + a.search);
  }
  UC.go = go;

  function route() {
    if (state.silentHash) { state.silentHash = false; return; }
    const { parts, params } = parseHash();
    destroyCurrent();
    closeSidebar();
    const view = $('#view');
    view.innerHTML = '';
    view.classList.remove('enter');
    void view.offsetWidth;
    view.classList.add('enter');
    let active = 'home';
    if (parts[0] === 'c' && UC.byId[parts[1]]) { renderCalc(UC.byId[parts[1]], params); active = 'cat:' + UC.byId[parts[1]].cat; }
    else if (parts[0] === 'cat' && UC.catById[parts[1]]) { renderCategory(parts[1]); active = 'cat:' + parts[1]; }
    else if (parts[0] === 'all') { renderAll(); active = 'all'; }
    else if (parts[0] === 'favorites') { renderFavs(); active = 'favorites'; }
    else renderHome();
    $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.key === active));
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    $('#main').scrollTop = 0;
  }

  function destroyCurrent() {
    const c = state.cur;
    if (!c) return;
    (c.charts || []).forEach((ch) => ch && ch.destroy());
    if (c.def && c.def.destroy) try { c.def.destroy(); } catch (e) {  }
    clearTimeout(c.timer);
    state.cur = null;
  }

  function renderSidebar() {
    const nav = $('#nav');
    nav.innerHTML = '';
    const link = (key, href, ic, label, count) => h('a', { href, 'data-key': key, html: icon(ic) + '<span>' + esc(label) + '</span>' + (count != null ? '<em>' + count + '</em>' : '') });
    nav.append(
      link('home', UC.url('/'), 'home', 'Home'),
      link('all', UC.url('/all'), 'grid', 'All calculators', UC.calcs.length),
      link('favorites', UC.url('/favorites'), 'star', 'Favorites', state.favs.length || null),
      h('div', { class: 'nav-label', text: 'Categories' })
    );
    for (const c of UC.cats) {
      const n = UC.inCat(c.id).length;
      if (!n) continue;
      nav.append(link('cat:' + c.id, UC.url('/cat/') + c.id, c.icon, c.name, n));
    }
  }
  const NAV_GROUPS = [
    ['Money', ['finance', 'loans', 'investing', 'business', 'tax']],
    ['Health', ['health', 'fitness']],
    ['Math', ['math', 'algebra', 'stats', 'geometry']],
    ['Science', ['physics', 'chemistry', 'electronics', 'weather']],
    ['Convert', ['convert', 'datetime']],
    ['Tech & Home', ['tech', 'construction']],
    ['Everyday', ['everyday']]
  ];
  function renderTopNav() {
    const nav = $('#topnav');
    if (!nav) return;
    nav.innerHTML = '';
    for (const [label, ids] of NAV_GROUPS) {
      const cols = ids.map((id) => {
        const c = UC.catById[id];
        const list = UC.inCat(id).slice().sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0));
        const shown = list.slice(0, 8);
        return h('div', { class: 'tn-col', style: '--h:' + c.hue },
          h('a', { class: 'tn-head', href: UC.url('/cat/') + id, html: '<span class="mono sm" style="--h:' + c.hue + '">' + icon(c.icon) + '</span>' + esc(c.name) }),
          shown.map((d) => h('a', { class: 'tn-link', href: UC.url('/c/') + d.id, text: d.name })),
          list.length > shown.length ? h('a', { class: 'tn-more', href: UC.url('/cat/') + id, text: 'All ' + list.length + ' →' }) : null
        );
      });
      const item = h('div', { class: 'tn-item' },
        h('button', { type: 'button', class: 'tn-btn', html: esc(label) + icon('chev') }),
        h('div', { class: 'tn-menu' }, cols)
      );
      nav.append(item);
    }
    nav.append(h('a', { class: 'tn-btn tn-plain', href: UC.url('/all'), text: 'All' }));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) { nav.classList.add('tn-closed'); document.activeElement && document.activeElement.blur(); } });
    nav.addEventListener('mouseleave', () => nav.classList.remove('tn-closed'));
  }
  function openSidebar() { document.body.classList.add('nav-open'); }
  function closeSidebar() { document.body.classList.remove('nav-open'); }

  function monogram(def, big) {
    const cat = UC.catById[def.cat];
    return '<span class="mono' + (big ? ' big' : '') + '" style="--h:' + cat.hue + '">' + icon(UC.iconFor(def)) + '</span>';
  }
  function calcTile(def) {
    const fav = state.favs.includes(def.id);
    return h('a', { class: 'tile', href: UC.url('/c/') + def.id, html: monogram(def) + '<div class="tile-t"><b>' + esc(def.name) + (fav ? ' <i class="fav-dot">★</i>' : '') + '</b><span>' + esc(def.desc || '') + '</span></div>' });
  }

  function renderHome() {
    document.title = 'Ultimate Calculator — ' + UC.calcs.length + ' free online calculators & converters';
    const view = $('#view');
    view.append(h('section', { class: 'hero' },
      h('h1', { text: 'What do you want to calculate?' }),
      h('button', { class: 'hero-search', onclick: () => openPalette(), html: icon('search') + '<span>Search ' + UC.calcs.length + ' calculators, or type a sum</span><kbd>' + (isMac() ? '⌘' : 'Ctrl') + ' K</kbd>' })
    ));

    const featured = ['scientific', 'loan', 'mortgage', 'compound-interest', 'graphing', 'sip', 'bmi', 'currency', 'retirement', 'income-tax', 'unit-length', 'age'].map((id) => UC.byId[id]).filter(Boolean);
    view.append(section('Popular', '', h('div', { class: 'tile-grid' }, featured.map(calcTile))));

    const favs = state.favs.map((id) => UC.byId[id]).filter(Boolean);
    if (favs.length) view.append(section('Your favorites', '', h('div', { class: 'tile-grid' }, favs.map(calcTile))));
    const rec = state.recents.map((id) => UC.byId[id]).filter(Boolean).slice(0, 8);
    if (rec.length) view.append(section('Recently used', '', h('div', { class: 'chip-row' }, rec.map((d) => h('a', { class: 'chip', href: UC.url('/c/') + d.id, html: monogram(d) + esc(d.name) })))));

    const grid = h('div', { class: 'cat-grid' });
    for (const c of UC.cats) {
      const list = UC.inCat(c.id);
      if (!list.length) continue;
      const card = h('div', { class: 'cat-card', style: '--h:' + c.hue },
        h('a', { class: 'cat-head', href: UC.url('/cat/') + c.id, html: '<span class="cat-ico">' + icon(c.icon) + '</span><div><b>' + esc(c.name) + '</b><span>' + list.length + ' calculators</span></div>' + icon('arrow', 'go') }),
        h('p', { text: c.blurb }),
        h('div', { class: 'cat-links' }, list.slice(0, 6).map((d) => h('a', { href: UC.url('/c/') + d.id, text: d.name })))
      );
      grid.append(card);
    }
    view.append(section('Categories', '', grid));
    view.append(h('footer', { class: 'foot', html: 'Everything runs in your browser · <a href="' + UC.url('/all') + '\">Browse all ' + UC.calcs.length + ' calculators</a>' }));
  }
  function heroShowcase() {
    const inp = h('input', { class: 'hs-input', type: 'text', value: '1500 × 1.08^10', spellcheck: 'false', 'aria-label': 'Quick calculation' });
    const out = h('div', { class: 'hs-out' });
    const yrs = h('input', { type: 'range', class: 'range', min: 5, max: 40, step: 1, value: 25, 'aria-label': 'Years' });
    const rate = h('input', { type: 'range', class: 'range', min: 1, max: 15, step: 0.5, value: 9, 'aria-label': 'Annual return' });
    const svg = h('div', { class: 'hs-chart' }), meta = h('div', { class: 'hs-meta' });
    const calc = () => {
      try { const v = UC.expr.eval(inp.value); out.textContent = '= ' + UC.expr.show(v); out.classList.remove('err'); }
      catch (e) { out.textContent = inp.value.trim() ? '…' : ''; out.classList.add('err'); }
    };
    const grow = () => {
      const n = Number(yrs.value), r = Number(rate.value) / 100, P = 500;
      [yrs, rate].forEach((x) => x.style.setProperty('--p', ((x.value - x.min) / (x.max - x.min) * 100) + '%'));
      const val = [], inv = [];
      for (let m = 0; m <= n * 12; m++) { val.push(P * (Math.pow(1 + r / 12, m) - 1) / (r / 12)); inv.push(P * m); }
      const W = 420, H = 150, max = val[val.length - 1];
      const path = (a) => a.map((y, i) => (i ? 'L' : 'M') + (i / (a.length - 1) * W).toFixed(1) + ' ' + (H - y / max * (H - 8)).toFixed(1)).join(' ');
      svg.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="hsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--gold)" stop-opacity=".45"/><stop offset="1" stop-color="var(--gold)" stop-opacity="0"/></linearGradient></defs>' +
        '<path d="' + path(val) + ' L' + W + ' ' + H + ' L0 ' + H + 'Z" fill="url(#hsg)"/><path d="' + path(val) + '" fill="none" stroke="var(--gold)" stroke-width="2.4" vector-effect="non-scaling-stroke"/>' +
        '<path d="' + path(inv) + '" fill="none" stroke="var(--muted)" stroke-width="1.4" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/></svg>';
      meta.innerHTML = '<div><span>Invest ' + UC.fmt.money0(P) + '/mo for ' + n + ' yrs at ' + rate.value + '%</span><b>' + UC.fmt.money0(max) + '</b></div><div><span>You put in</span><em>' + UC.fmt.money0(P * n * 12) + '</em></div><div><span>Growth</span><em class="tone-good">+' + UC.fmt.money0(max - P * n * 12) + '</em></div>';
    };
    inp.addEventListener('input', calc);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(UC.url('/c/scientific?e=') + encodeURIComponent(inp.value)); });
    [yrs, rate].forEach((x) => x.addEventListener('input', grow));
    calc(); grow();
    return h('aside', { class: 'hero-show' },
      h('div', { class: 'hs-card hs-calc' }, h('div', { class: 'hs-lbl', html: icon('calc') + 'Quick calc <em>try anything — sin 30, 5!, 2^64</em>' }), inp, out),
      h('div', { class: 'hs-card' }, h('div', { class: 'hs-lbl', html: icon('investing') + 'The magic of compounding <a href="' + UC.url('/c/sip') + '\">Open SIP calculator →</a>' }), meta, svg,
        h('div', { class: 'hs-sliders' }, h('label', {}, h('span', { text: 'Years' }), yrs), h('label', {}, h('span', { text: 'Return' }), rate))));
  }
  function stat(n, l) { return h('div', { class: 'stat', html: '<b>' + n + '</b><span>' + l + '</span>' }); }
  function section(title, sub, body) {
    return h('section', { class: 'sec' }, h('div', { class: 'sec-head', html: '<h2>' + esc(title) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') }), body);
  }
  function featureCard(d) {
    return h('a', { class: 'feature', href: UC.url('/c/') + d.id, style: '--h:' + UC.catById[d.cat].hue, html: monogram(d, true) + '<b>' + esc(d.name) + '</b><span>' + esc(d.desc || '') + '</span><em>' + esc(UC.catById[d.cat].name) + icon('arrow') + '</em>' });
  }

  function renderCategory(id) {
    const c = UC.catById[id];
    document.title = c.name + ' — Ultimate Calculator';
    const list = UC.inCat(id);
    $('#view').append(
      h('section', { class: 'page-head', style: '--h:' + c.hue, html: '<span class="cat-ico lg">' + icon(c.icon) + '</span><div><div class="crumb"><a href="' + UC.url('/') + '\">Home</a> / Categories</div><h1>' + esc(c.name) + '</h1><p>' + esc(c.blurb) + ' · ' + list.length + ' calculators</p></div>' }),
      h('div', { class: 'tile-grid' }, list.map(calcTile))
    );
  }

  function renderAll() {
    document.title = 'All calculators — Ultimate Calculator';
    const view = $('#view');
    const filter = h('input', { class: 'filter', placeholder: 'Filter ' + UC.calcs.length + ' calculators…', type: 'search' });
    const wrap = h('div');
    view.append(h('section', { class: 'page-head', html: '<span class="cat-ico lg">' + icon('grid') + '</span><div><div class="crumb"><a href="' + UC.url('/') + '\">Home</a></div><h1>All calculators</h1><p>' + UC.calcs.length + ' calculators across ' + UC.cats.length + ' categories, A–Z</p></div>' }), filter, wrap);
    function draw() {
      const q = filter.value.trim();
      const list = q ? UC.search(q, 500) : UC.calcs.slice().sort((a, b) => a.name.localeCompare(b.name));
      wrap.innerHTML = '';
      if (q) { wrap.append(h('div', { class: 'tile-grid' }, list.map(calcTile))); return; }
      const groups = {};
      for (const d of list) { const L = d.name[0].toUpperCase(); (groups[L] = groups[L] || []).push(d); }
      for (const L of Object.keys(groups)) wrap.append(h('h3', { class: 'letter', text: L }), h('div', { class: 'tile-grid' }, groups[L].map(calcTile)));
    }
    filter.addEventListener('input', draw);
    draw();
  }

  function renderFavs() {
    document.title = 'Favorites — Ultimate Calculator';
    const list = state.favs.map((id) => UC.byId[id]).filter(Boolean);
    $('#view').append(h('section', { class: 'page-head', html: '<span class="cat-ico lg">' + icon('star') + '</span><div><div class="crumb"><a href="' + UC.url('/') + '\">Home</a></div><h1>Favorites</h1><p>' + (list.length ? list.length + ' saved calculators' : 'Tap the ★ on any calculator to pin it here.') + '</p></div>' }),
      list.length ? h('div', { class: 'tile-grid' }, list.map(calcTile)) : h('div', { class: 'empty', html: icon('star') + '<p>No favorites yet. Explore and star the calculators you love.</p><a class="btn" href="' + UC.url('/all') + '\">Browse calculators</a>' }));
  }

  function defaultValue(inp) {
    let v = typeof inp.value === 'function' ? inp.value() : inp.value;
    if (inp.type === 'date') {
      if (v == null || String(v).startsWith('today')) {
        const off = v ? Number(String(v).slice(5)) || 0 : 0;
        const d = UC.m.today(); d.setDate(d.getDate() + off);
        return UC.m.isoDate(d);
      }
    }
    if (inp.type === 'time' && v == null) { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    if (inp.type === 'select' && v == null) return optVal(inp.options[0]);
    if (inp.type === 'toggle') return !!v;
    return v == null ? '' : v;
  }
  function optVal(o) { return Array.isArray(o) ? o[0] : o; }
  function optLab(o) { return Array.isArray(o) ? o[1] : o; }

  function renderCalc(def, params) {
    document.title = def.name + ' — Ultimate Calculator';
    state.recents = [def.id].concat(state.recents.filter((x) => x !== def.id)).slice(0, 16);
    UC.store.set('recents', state.recents);
    const cat = UC.catById[def.cat];
    const view = $('#view');
    const fav = state.favs.includes(def.id);
    const head = h('section', { class: 'calc-head', style: '--h:' + cat.hue },
      h('div', { class: 'crumb', html: '<a href="' + UC.url('/') + '\">Home</a> / <a href="' + UC.url('/cat/') + cat.id + '">' + esc(cat.name) + '</a>' }),
      h('div', { class: 'calc-title' },
        h('span', { html: monogram(def, true) }),
        h('div', { class: 'ct-text' }, h('h1', { text: def.name }), h('p', { text: def.desc || '' })),
        h('div', { class: 'actions' },
          h('button', { class: 'icon-btn' + (fav ? ' on' : ''), title: 'Favorite', 'aria-label': 'Toggle favorite', onclick: (e) => toggleFav(def.id, e.currentTarget), html: icon('star') }),
          def.render ? null : h('button', { class: 'icon-btn', title: 'Copy shareable link', 'aria-label': 'Share', onclick: () => share(), html: icon('share') }),
          def.render ? null : h('button', { class: 'icon-btn', title: 'Reset to defaults', 'aria-label': 'Reset', onclick: () => { state.cur && (state.cur.prev = {}); go(UC.url('/c/') + def.id); }, html: icon('reset') }),
          h('button', { class: 'icon-btn', title: 'Print / save as PDF', 'aria-label': 'Print', onclick: () => window.print(), html: icon('print') })
        )
      )
    );
    view.append(head);
    const cur = state.cur = { def, charts: [], values: {}, prev: {} };

    if (def.render) {
      const box = h('div', { class: 'custom' });
      view.append(box);
      try { def.render(box, { params }); } catch (e) { box.append(errorBox(e)); console.error(e); }
      appendAbout(def, view);
      appendRelated(def, view);
      return;
    }

    const form = h('form', { class: 'card form', autocomplete: 'off', onsubmit: (e) => e.preventDefault() });
    cur.fields = {};
    for (const inp of def.inputs) {
      const field = buildField(inp, params);
      if (field) form.append(field);
    }
    const resultsCard = h('div', { class: 'card results' });
    const layout = h('div', { class: 'calc-grid' }, h('div', { class: 'col-in' }, form), h('div', { class: 'col-out' }, resultsCard, h('div', { class: 'extra-html' })));
    view.append(layout, h('div', { class: 'chart-grid' }), h('div', { class: 'tables' }), h('div', { class: 'steps-wrap' }));
    cur.resultsCard = resultsCard;
    appendAbout(def, view);
    appendRelated(def, view);
    form.addEventListener('input', () => schedule());
    form.addEventListener('change', () => schedule(0));
    readValues();
    updateVisibility();
    compute();
  }

  function buildField(inp, params) {
    const cur = state.cur;
    if (inp.type === 'section') return h('div', { class: 'f-section', 'data-sec': inp.label, html: '<span>' + esc(inp.label) + '</span>' });
    if (inp.type === 'info') return h('div', { class: 'f-info', html: inp.html });
    let val = params && params[inp.id] != null ? params[inp.id] : defaultValue(inp);
    const wrap = h('div', { class: 'field' + (inp.half ? ' half' : '') + (inp.third ? ' third' : ''), 'data-id': inp.id });
    const unit = inp.unit === '$' ? UC.fmt.cur() : inp.unit;
    const lab = h('label', { for: 'f_' + inp.id, html: esc(inp.label) + (inp.hint ? '<span class="hint" title="' + esc(inp.hint) + '">' + icon('info') + '</span>' : '') });
    if (inp.type !== 'toggle') wrap.append(lab);
    let control;
    switch (inp.type) {
      case 'select': {
        if (inp.seg) {
          control = h('div', { class: 'seg', role: 'radiogroup' });
          inp.options.forEach((o) => {
            const b = h('button', { type: 'button', class: String(optVal(o)) === String(val) ? 'on' : '', 'data-v': optVal(o), text: optLab(o) });
            b.addEventListener('click', () => {
              $$('button', control).forEach((x) => x.classList.toggle('on', x === b));
              control.dataset.value = optVal(o);
              readValues(); updateVisibility(); schedule(0);
            });
            control.append(b);
          });
          control.dataset.value = val;
        } else {
          control = h('select', { id: 'f_' + inp.id, class: 'inp' }, inp.options.map((o) => {
            if (o && o.group) return h('optgroup', { label: o.group }, o.options.map((oo) => h('option', { value: optVal(oo), text: optLab(oo) })));
            return h('option', { value: optVal(o), text: optLab(o) });
          }));
          control.value = val;
          if (control.selectedIndex < 0) control.selectedIndex = 0;
          control.addEventListener('change', () => { readValues(); updateVisibility(); });
          control = h('div', { class: 'ctl select' }, control);
        }
        wrap.append(control);
        break;
      }
      case 'toggle': {
        const cb = h('input', { type: 'checkbox', id: 'f_' + inp.id });
        cb.checked = val === true || val === 'true' || val === '1';
        cb.addEventListener('change', () => { readValues(); updateVisibility(); });
        wrap.classList.add('toggle-field');
        wrap.append(h('label', { class: 'switch', for: 'f_' + inp.id }, cb, h('span', { class: 'track' }), h('span', { class: 'sw-label', text: inp.label })));
        break;
      }
      case 'textarea': {
        const ta = h('textarea', { id: 'f_' + inp.id, class: 'inp', rows: inp.rows || 4, placeholder: inp.placeholder || '', spellcheck: 'false' });
        ta.value = val;
        wrap.append(ta);
        break;
      }
      case 'number': {
        const input = h('input', { id: 'f_' + inp.id, class: 'inp', type: 'text', inputmode: 'decimal', value: val, placeholder: inp.placeholder || '', 'aria-label': inp.label });
        const ctl = h('div', { class: 'ctl' });
        const pre = inp.pre || (inp.unit === '$' ? unit : null);
        if (pre) ctl.append(h('span', { class: 'pre', text: pre }));
        ctl.append(input);
        const suf = inp.suf || (inp.unit && inp.unit !== '$' ? unit : null);
        if (suf) ctl.append(h('span', { class: 'suf', text: suf }));
        if (inp.step) {
          const stepBtn = (d) => h('button', { type: 'button', class: 'step-btn', tabindex: '-1', 'aria-label': d > 0 ? 'Increase' : 'Decrease', html: icon(d > 0 ? 'plus' : 'minus'), onclick: () => {
            const x = parseNum(input.value); const n = (isNaN(x) ? 0 : x) + d * inp.step;
            input.value = UC.fmt.plain(inp.min != null ? Math.max(inp.min, n) : n, 10); input.dispatchEvent(new Event('input', { bubbles: true }));
          } });
          ctl.append(stepBtn(-1), stepBtn(1));
        }
        wrap.append(ctl);
        if (inp.slider) {
          const [mn, mx, st] = inp.slider;
          const r = h('input', { type: 'range', class: 'range', min: mn, max: mx, step: st || 'any', value: clampNum(parseNum(val), mn, mx), tabindex: '-1', 'aria-hidden': 'true' });
          const paint = () => r.style.setProperty('--p', ((r.value - mn) / (mx - mn) * 100) + '%');
          paint();
          r.addEventListener('input', () => { input.value = r.value; paint(); });
          input.addEventListener('input', () => { const x = parseNum(input.value); if (!isNaN(x)) { r.value = clampNum(x, mn, mx); paint(); } });
          wrap.append(r);
        }
        break;
      }
      default: {
        const input = h('input', { id: 'f_' + inp.id, class: 'inp', type: inp.type || 'text', value: val, placeholder: inp.placeholder || '', spellcheck: 'false' });
        if (inp.type === 'color') {
          const txt = h('input', { class: 'inp', type: 'text', value: val, spellcheck: 'false', 'data-mirror': '1' });
          input.addEventListener('input', () => { txt.value = input.value; });
          txt.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(txt.value)) input.value = txt.value; });
          wrap.append(h('div', { class: 'ctl color' }, input, txt));
        } else wrap.append(h('div', { class: 'ctl' }, input));
      }
    }
    if (inp.note) wrap.append(h('div', { class: 'f-note', html: inp.note }));
    cur.fields[inp.id] = wrap;
    return wrap;
  }

  function parseNum(s) {
    if (typeof s === 'number') return s;
    s = String(s == null ? '' : s).trim().replace(/[\s,_']/g, '').replace(/^\+/, '');
    if (s === '' || s === '-' || s === '.') return NaN;
    if (!/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) {
      try { const v = UC.expr.eval(s); return typeof v === 'number' ? v : NaN; } catch (e) { return NaN; }
    }
    return Number(s);
  }
  UC.parseNum = parseNum;
  function clampNum(x, a, b) { return isNaN(x) ? a : Math.min(b, Math.max(a, x)); }

  function readValues() {
    const cur = state.cur;
    if (!cur) return;
    const v = {};
    for (const inp of cur.def.inputs) {
      const f = cur.fields[inp.id];
      if (!f) continue;
      if (inp.type === 'select') {
        const raw = inp.seg ? $('.seg', f).dataset.value : $('select', f).value;
        const all = inp.options.flatMap((o) => (o && o.group ? o.options : [o]));
        const match = all.find((o) => String(optVal(o)) === String(raw));
        v[inp.id] = match ? optVal(match) : raw;
      } else if (inp.type === 'toggle') v[inp.id] = $('input', f).checked;
      else if (inp.type === 'number') v[inp.id] = parseNum($('input', f).value);
      else if (inp.type === 'textarea') v[inp.id] = $('textarea', f).value;
      else v[inp.id] = $('input', f).value;
    }
    cur.values = v;
    return v;
  }

  function updateVisibility() {
    const cur = state.cur;
    let lastSec = null, secHasVisible = false;
    const secs = [];
    for (const inp of cur.def.inputs) {
      if (inp.type === 'section') {
        if (lastSec) secs.push([lastSec, secHasVisible]);
        const el = $$('.f-section', $('.form')).find((x) => x.dataset.sec === inp.label);
        lastSec = { el, show: inp.show }; secHasVisible = false;
        continue;
      }
      const f = cur.fields[inp.id];
      if (!f) continue;
      const vis = inp.show ? !!safe(() => inp.show(cur.values)) : true;
      f.hidden = !vis;
      if (vis) secHasVisible = true;
    }
    if (lastSec) secs.push([lastSec, secHasVisible]);
    for (const [s, any] of secs) if (s.el) s.el.hidden = !any || (s.show && !safe(() => s.show(cur.values)));
  }
  function safe(f) { try { return f(); } catch (e) { return false; } }

  function schedule(delay) {
    const cur = state.cur;
    if (!cur) return;
    clearTimeout(cur.timer);
    cur.timer = setTimeout(() => { readValues(); updateVisibility(); compute(); syncHash(); }, delay == null ? 90 : delay);
  }

  function syncHash() {
    const cur = state.cur;
    if (!cur || cur.def.render) return;
    const parts = [];
    for (const inp of cur.def.inputs) {
      if (!inp.id || !cur.fields[inp.id]) continue;
      const f = cur.fields[inp.id];
      let raw;
      if (inp.type === 'select') raw = inp.seg ? $('.seg', f).dataset.value : $('select', f).value;
      else if (inp.type === 'toggle') raw = $('input', f).checked ? '1' : '0';
      else if (inp.type === 'textarea') raw = $('textarea', f).value;
      else raw = $('input', f).value;
      const def = inp.type === 'toggle' ? (defaultValue(inp) ? '1' : '0') : String(defaultValue(inp));
      if (String(raw) !== def) parts.push(encodeURIComponent(inp.id) + '=' + encodeURIComponent(raw));
    }
    const hash = UC.url('/c/') + cur.def.id + (parts.length ? '?' + parts.join('&') : '');
    if (UC.here() !== hash) {
      try { history.replaceState(null, '', hash); } catch (e) {  }
    }
  }

  function share() {
    syncHash();
    UC.copy(location.href);
  }

  function toggleFav(id, btn) {
    const i = state.favs.indexOf(id);
    if (i >= 0) state.favs.splice(i, 1); else state.favs.unshift(id);
    UC.store.set('favs', state.favs);
    if (btn) btn.classList.toggle('on', i < 0);
    UC.toast(i >= 0 ? 'Removed from favorites' : 'Added to favorites ★');
    renderSidebar();
    $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.key === 'cat:' + UC.byId[id].cat));
  }

  let runId = 0;
  async function compute() {
    const cur = state.cur;
    if (!cur) return;
    const def = cur.def, v = cur.values;
    const my = ++runId;
    const missing = def.inputs.filter((inp) => inp.type === 'number' && !inp.optional && cur.fields[inp.id] && !cur.fields[inp.id].hidden && isNaN(v[inp.id]));
    if (missing.length) { showMessage('Enter a valid value for “' + missing[0].label + '”.'); return; }
    let out;
    try {
      out = def.compute(v);
      if (out && typeof out.then === 'function') out = await out;
    } catch (e) {
      if (my === runId) showMessage(e.message || String(e));
      if (!(e instanceof UC.InputError)) console.warn(def.id, e);
      return;
    }
    if (my !== runId || state.cur !== cur) return;
    renderOutput(out || {});
  }
  UC.InputError = class extends Error {};
  UC.fail = (msg) => { throw new UC.InputError(msg); };

  function showMessage(msg) {
    const cur = state.cur;
    cur.resultsCard.innerHTML = '';
    cur.resultsCard.append(h('div', { class: 'msg', html: icon('info') + '<span>' + esc(msg) + '</span>' }));
    cur.resultsCard.classList.add('has-msg');
  }

  function errorBox(e) { return h('div', { class: 'card msg', html: icon('info') + '<span>' + esc(e.message || String(e)) + '</span>' }); }

  function renderOutput(out) {
    const cur = state.cur;
    const card = cur.resultsCard;
    card.classList.remove('has-msg');
    const results = out.results || [];
    const prim = results.find((r) => r.primary) || results[0];
    const rest = results.filter((r) => r !== prim);
    card.innerHTML = '';
    if (prim) {
      const val = h('div', { class: 'val' + (prim.tone ? ' tone-' + prim.tone : '') });
      card.append(h('div', { class: 'res-primary' }, h('div', { class: 'lbl', text: prim.label }), val, prim.note ? h('div', { class: 'sub', html: prim.note }) : null));
      setValue(val, prim, 'p:' + prim.label);
      val.title = 'Click to copy';
      val.addEventListener('click', () => UC.copy(val.textContent));
    }
    if (rest.length) {
      const grid = h('div', { class: 'res-grid' });
      for (const r of rest) {
        if (r.divider) { grid.append(h('div', { class: 'res-div', text: r.divider })); continue; }
        const val = h('div', { class: 'val' + (r.tone ? ' tone-' + r.tone : '') });
        const tile = h('div', { class: 'res' + (r.wide ? ' wide' : '') }, h('div', { class: 'lbl', text: r.label }), val, r.note ? h('div', { class: 'sub', html: r.note }) : null);
        setValue(val, r, r.label);
        tile.addEventListener('click', () => UC.copy(val.textContent));
        grid.append(tile);
      }
      card.append(grid);
    }
    if (out.note) card.append(h('div', { class: 'res-note', html: out.note }));

    const extra = $('.extra-html');
    extra.innerHTML = out.html ? '<div class="card html-out">' + out.html + '</div>' : '';

    renderCharts(out.charts || []);
    renderTables(out.tables || []);
    renderSteps(out.steps || []);
  }

  function setValue(el, r, key) {
    const cur = state.cur;
    const f = r.fmt || (typeof r.value === 'number' ? 'num' : 'text');
    if (f === 'html') { el.innerHTML = r.value; return; }
    const target = r.value;
    const text = UC.fmtv(target, f);
    const prev = cur.prev[key];
    cur.prev[key] = target;
    if (UC.settings.anim && typeof target === 'number' && isFinite(target) && typeof prev === 'number' && isFinite(prev) && prev !== target && !/^(text|date|duration|hms|months)/.test(f)) {
      const t0 = performance.now(), dur = 420;
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.innerHTML = UC.fmtv(prev + (target - prev) * e, f);
        if (k < 1 && el.isConnected) requestAnimationFrame(tick); else el.innerHTML = text;
      };
      requestAnimationFrame(tick);
    } else el.innerHTML = text;
  }

  function renderCharts(specs) {
    const cur = state.cur;
    const grid = $('.chart-grid');
    specs = specs.filter(Boolean);
    const sig = specs.map((s) => s.type + (s.wide ? 'w' : '') + s.title).join('|');
    if (cur.chartSig !== sig) {
      cur.charts.forEach((c) => c && c.destroy());
      cur.charts = [];
      grid.innerHTML = '';
      specs.forEach((s) => {
        const canvas = h('canvas', { role: 'img', 'aria-label': s.title || 'chart' });
        grid.append(h('div', { class: 'card chart-card' + (s.wide ? ' wide' : '') },
          h('div', { class: 'chart-title', html: '<b>' + esc(s.title || '') + '</b>' + (s.sub ? '<span>' + esc(s.sub) + '</span>' : '') }),
          h('div', { class: 'chart-box', style: 'height:' + (s.height || 290) + 'px' }, canvas)));
      });
      cur.chartSig = sig;
    }
    const canvases = $$('canvas', grid);
    specs.forEach((s, i) => { try { cur.charts[i] = UC.drawChart(canvases[i], s, cur.charts[i]); } catch (e) { console.warn('chart', e); } });
  }

  function renderTables(tables) {
    const cur = state.cur;
    const wrap = $('.tables');
    wrap.innerHTML = '';
    tables = tables.filter(Boolean);
    if (!tables.length) return;
    cur.tableTab = Math.min(cur.tableTab || 0, tables.length - 1);
    const card = h('div', { class: 'card table-card' });
    const head = h('div', { class: 'tc-head' });
    const tabs = h('div', { class: 'tabs' });
    tables.forEach((t, i) => tabs.append(h('button', { type: 'button', class: i === cur.tableTab ? 'on' : '', text: t.title, onclick: () => { cur.tableTab = i; renderTables(tables); } })));
    const t = tables[cur.tableTab];
    head.append(tabs, h('button', { type: 'button', class: 'btn ghost sm', html: icon('download') + 'CSV', onclick: () => downloadCSV(t) }));
    card.append(head);
    const limit = cur.showAll ? Infinity : 120;
    const fm = t.fmts || [];
    const tbl = h('table', { class: 'tbl' });
    tbl.append(h('thead', {}, h('tr', {}, t.cols.map((c) => h('th', { text: c })))));
    const tb = h('tbody');
    t.rows.slice(0, limit).forEach((row) => tb.append(h('tr', { class: row._hl ? 'hl' : '' }, row.map((cell, j) => h('td', { html: UC.fmtv(cell, fm[j] || (typeof cell === 'number' ? 'num' : 'text')) })))));
    tbl.append(tb);
    if (t.foot) tbl.append(h('tfoot', {}, h('tr', {}, t.foot.map((cell, j) => h('td', { html: cell === '' ? '' : UC.fmtv(cell, fm[j] || (typeof cell === 'number' ? 'num' : 'text')) })))));
    card.append(h('div', { class: 'tbl-wrap' }, tbl));
    if (t.rows.length > limit) card.append(h('button', { type: 'button', class: 'btn ghost more', text: 'Show all ' + t.rows.length + ' rows', onclick: () => { cur.showAll = true; renderTables(tables); } }));
    wrap.append(card);
  }

  function downloadCSV(t) {
    const fm = t.fmts || [];
    const cell = (c, j) => {
      let s = typeof c === 'number' ? (/^money/.test(fm[j] || '') ? c.toFixed(2) : String(Number(c.toPrecision(12)))) : String(c == null ? '' : c).replace(/<[^>]+>/g, '');
      if (c instanceof Date) s = UC.m.isoDate(c);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [t.cols.map(cell).join(',')].concat(t.rows.map((r) => r.map(cell).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = h('a', { href: URL.createObjectURL(blob), download: (state.cur.def.id + '-' + t.title).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.csv' });
    document.body.append(a); a.click(); a.remove();
  }

  function renderSteps(steps) {
    const wrap = $('.steps-wrap');
    wrap.innerHTML = '';
    steps = steps.filter((s) => s != null && s !== '');
    if (!steps.length) return;
    const ol = h('div', { class: 'steps' });
    let n = 0;
    for (const s of steps) {
      if (typeof s === 'string') ol.append(h('div', { class: 'step', html: '<span class="n">' + (++n) + '</span><div>' + s + '</div>' }));
      else if (s.h) ol.append(h('div', { class: 'step-h', html: s.h }));
      else if (s.f) ol.append(h('div', { class: 'step-f', html: s.f }));
      else if (s.note) ol.append(h('div', { class: 'step-note', html: s.note }));
    }
    wrap.append(h('div', { class: 'card steps-card' }, h('div', { class: 'card-title', html: icon('calc') + '<b>Step-by-step working</b><span>How the numbers above were derived</span>' }), ol));
  }

  function appendAbout(def, view) {
    if (!def.about) return;
    view.append(h('details', { class: 'card about', open: true }, h('summary', { html: icon('info') + '<b>About this calculator</b>' }), h('div', { class: 'about-body', html: def.about })));
  }

  function appendRelated(def, view) {
    const rel = (def.related || []).map((id) => UC.byId[id]).filter(Boolean);
    const same = UC.inCat(def.cat).filter((d) => d !== def && !rel.includes(d));
    const list = rel.concat(same).slice(0, 8);
    if (!list.length) return;
    view.append(section('Related calculators', '', h('div', { class: 'tile-grid compact' }, list.map(calcTile))));
  }

  let palSel = 0, palList = [];
  function openPalette(initial) {
    const pal = $('#palette');
    pal.hidden = false;
    document.body.classList.add('modal-open');
    const inp = $('#palInput');
    inp.value = initial || '';
    palSel = 0;
    drawPalette();
    setTimeout(() => inp.focus(), 10);
  }
  function closePalette() { $('#palette').hidden = true; document.body.classList.remove('modal-open'); }
  function drawPalette() {
    const q = $('#palInput').value;
    const box = $('#palList');
    palList = q.trim() ? UC.search(q, 40) : state.recents.map((id) => UC.byId[id]).filter(Boolean).slice(0, 6).concat(UC.calcs.filter((c) => c.popular && !state.recents.includes(c.id)).slice(0, 10));
    box.innerHTML = '';
    if (/\d/.test(q) && /[-+*/^×÷()!%]|sqrt|sin|cos|tan|log|ln/.test(q)) {
      let v = null;
      try { v = UC.expr.eval(q); } catch (e) {  }
      if (typeof v === 'number' && !isNaN(v)) {
        const a = h('a', { class: 'pal-item pal-math', href: UC.url('/c/scientific?e=') + encodeURIComponent(q), html: '<span class="mono" style="--h:42">=</span><div><b>' + esc(UC.expr.show(v)) + '</b><span>' + esc(q) + ' · open in Scientific Calculator</span></div>' + icon('arrow') });
        a.addEventListener('click', () => closePalette());
        box.append(h('div', { class: 'pal-label', text: 'Quick answer' }), a);
        if (palList.length) box.append(h('div', { class: 'pal-label', text: 'Calculators' }));
        palList = palList.slice(0, 8);
        state.palMath = q;
      } else state.palMath = null;
    } else state.palMath = null;
    if (!palList.length && state.palMath) return;
    if (!palList.length) {
      let v = null;
      try { v = UC.expr.eval(q); } catch (e) {  }
      box.append(h('div', { class: 'pal-empty', html: typeof v === 'number' && q.trim() ? '<span class="pal-eq">' + esc(q) + ' = <b>' + esc(UC.expr.show(v)) + '</b></span><small>Quick answer · press Enter to open the scientific calculator</small>' : 'No calculators match “' + esc(q) + '”' }));
      return;
    }
    palSel = Math.min(palSel, palList.length - 1);
    if (!q.trim()) box.append(h('div', { class: 'pal-label', text: state.recents.length ? 'Recent & popular' : 'Popular' }));
    palList.forEach((d, i) => {
      const a = h('a', { class: 'pal-item' + (i === palSel ? ' sel' : ''), href: UC.url('/c/') + d.id, html: monogram(d) + '<div><b>' + esc(d.name) + '</b><span>' + esc(UC.catById[d.cat].name) + ' · ' + esc(d.desc || '') + '</span></div>' + icon('arrow') });
      a.addEventListener('click', () => closePalette());
      a.addEventListener('mousemove', () => { if (palSel !== i) { palSel = i; $$('.pal-item', box).forEach((x, j) => x.classList.toggle('sel', j === i)); } });
      box.append(a);
    });
  }
  function palKey(e) {
    if (e.key === 'ArrowDown') { palSel = Math.min(palList.length - 1, palSel + 1); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { palSel = Math.max(0, palSel - 1); e.preventDefault(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (state.palMath) { const q = state.palMath; closePalette(); go(UC.url('/c/scientific?e=') + encodeURIComponent(q)); }
      else if (palList[palSel]) { closePalette(); go(UC.url('/c/') + palList[palSel].id); }
      else { const q = $('#palInput').value; closePalette(); go(UC.url('/c/scientific?e=') + encodeURIComponent(q)); }
      return;
    } else if (e.key === 'Escape') { closePalette(); return; } else return;
    $$('.pal-item').forEach((x, j) => x.classList.toggle('sel', j === palSel));
    const sel = $('.pal-item.sel');
    if (sel) sel.scrollIntoView({ block: 'nearest' });
  }

  const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CNY', 'AUD', 'CAD', 'CHF', 'SGD', 'HKD', 'AED', 'SAR', 'NZD', 'SEK', 'NOK', 'DKK', 'ZAR', 'BRL', 'MXN', 'KRW', 'RUB', 'TRY', 'IDR', 'MYR', 'THB', 'PHP', 'PKR', 'BDT', 'NGN', 'EGP', 'KES', 'ILS', 'PLN', 'CZK', 'HUF', 'VND', 'QAR', 'KWD', 'LKR', 'NPR'];
  const LOCALES = [['en-US', 'English (US) 1,234.56'], ['en-IN', 'English (India) 1,23,456.78'], ['en-GB', 'English (UK)'], ['de-DE', 'Deutsch 1.234,56'], ['fr-FR', 'Français 1 234,56'], ['es-ES', 'Español'], ['it-IT', 'Italiano'], ['pt-BR', 'Português (BR)'], ['ja-JP', '日本語'], ['zh-CN', '中文'], ['ar-EG', 'العربية'], ['hi-IN', 'हिन्दी']];
  function openSettings() {
    const s = UC.settings;
    const sel = (key, opts) => {
      const e = h('select', { class: 'inp' }, opts.map((o) => h('option', { value: optVal(o), text: optLab(o) })));
      e.value = String(s[key]);
      e.addEventListener('change', () => { s[key] = key === 'decimals' ? Number(e.value) : e.value; commit(); });
      return h('div', { class: 'ctl select' }, e);
    };
    const accents = h('div', { class: 'accents' }, ['gold', 'rose', 'platinum', 'emerald', 'sapphire', 'amethyst'].map((a) => h('button', { type: 'button', class: 'acc acc-' + a + (s.accent === a ? ' on' : ''), title: a, 'aria-label': a + ' accent', onclick: (e) => { s.accent = a; $$('.acc').forEach((x) => x.classList.toggle('on', x === e.currentTarget)); commit(); } })));
    const anim = h('input', { type: 'checkbox' }); anim.checked = s.anim;
    anim.addEventListener('change', () => { s.anim = anim.checked; commit(); });
    const body = h('div', { class: 'settings' },
      row('Currency', sel('currency', CURRENCIES.map((c) => [c, c + ' — ' + curName(c)]))),
      row('Number format', sel('locale', LOCALES)),
      row('Decimal places', sel('decimals', [0, 1, 2, 3, 4, 5, 6].map((d) => [String(d), String(d)]))),
      row('Theme', sel('theme', [['dark', 'Dark'], ['light', 'Light'], ['system', 'Match system']])),
      row('Accent', accents),
      row('Animations', h('label', { class: 'switch' }, anim, h('span', { class: 'track' }), h('span', { class: 'sw-label', text: 'Smooth transitions & count-ups' }))),
      h('div', { class: 'set-foot' },
        h('button', { class: 'btn ghost sm', text: 'Clear favorites & history', onclick: () => { state.favs = []; state.recents = []; UC.store.set('favs', []); UC.store.set('recents', []); renderSidebar(); UC.toast('Cleared'); } }))
    );
    modal('Preferences', body);
    function commit() { UC.saveSettings(); applyTheme(); route(); }
    function row(l, c) { return h('div', { class: 'set-row' }, h('span', { text: l }), c); }
  }
  function curName(c) { try { return new Intl.DisplayNames(['en'], { type: 'currency' }).of(c); } catch (e) { return c; } }

  function modal(title, body) {
    const m = $('#modal');
    m.innerHTML = '';
    const box = h('div', { class: 'modal-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'modal-head' }, h('h3', { text: title }), h('button', { class: 'icon-btn', 'aria-label': 'Close', html: icon('close'), onclick: closeModal })), body);
    m.append(box);
    m.hidden = false;
    document.body.classList.add('modal-open');
  }
  function closeModal() { $('#modal').hidden = true; document.body.classList.remove('modal-open'); }
  UC.modal = modal;

  function isMac() { return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent); }

  function init() {
    applyTheme();
    renderSidebar(); renderTopNav();
    $('#kbd').textContent = (isMac() ? '⌘' : 'Ctrl') + ' K';
    $('#searchBtn').addEventListener('click', () => openPalette());
    $('#sideSearch').addEventListener('click', () => openPalette());
    $('#themeBtn').addEventListener('click', () => {
      const curT = document.documentElement.dataset.theme;
      UC.settings.theme = curT === 'dark' ? 'light' : 'dark';
      UC.saveSettings(); applyTheme();
      if (state.cur && !state.cur.def.render) { state.cur.chartSig = null; compute(); } else route();
    });
    $('#settingsBtn').addEventListener('click', openSettings);
    $('#sideSettings').addEventListener('click', openSettings);
    $('#menuBtn').addEventListener('click', openSidebar);
    $('#scrim').addEventListener('click', closeSidebar);
    $('#palInput').addEventListener('input', () => { palSel = 0; drawPalette(); });
    $('#palInput').addEventListener('keydown', palKey);
    $('#palette').addEventListener('mousedown', (e) => { if (e.target.id === 'palette') closePalette(); });
    $('#modal').addEventListener('mousedown', (e) => { if (e.target.id === 'modal') closeModal(); });
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
      if (e.key === 'Escape') { closePalette(); closeModal(); closeSidebar(); return; }
      const tag = (e.target.tagName || '').toLowerCase();
      if (e.key === '/' && !/input|textarea|select/.test(tag) && !e.target.isContentEditable && !(state.cur && state.cur.def.keyboard)) { e.preventDefault(); openPalette(); }
    });
    if (UC.paths) {
      upgradeHash();
      document.addEventListener('click', followLink);
      window.addEventListener('popstate', () => { upgradeHash(); route(); });
    } else window.addEventListener('hashchange', route);
    if (window.matchMedia) window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (UC.settings.theme === 'system') { applyTheme(); route(); } });
    route();
    document.body.classList.add('ready');
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !/claude|artifact/.test(location.hostname)) {
      navigator.serviceWorker.register(UC.paths ? '/sw.js' : 'sw.js').catch(() => {  });
    }
  }

  UC.app = { route, compute, renderOutput, state };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window.UC);
