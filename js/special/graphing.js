(function (UC) {
  'use strict';
  const h = UC.h, F = UC.fmt;
  const PRESETS = [
    ['sin(x)', 'Sine wave'], ['x^2 - 4', 'Parabola'], ['x^3 - 3x', 'Cubic'], ['e^(-x^2)', 'Gaussian'], ['1/x', 'Hyperbola'], ['ln(x)', 'Logarithm'],
    ['sqrt(9 - x^2)', 'Semicircle'], ['tan(x)', 'Tangent'], ['abs(x) - 2', 'V shape'], ['sin(x)/x', 'Sinc'], ['2^x', 'Exponential'], ['floor(x)', 'Step']
  ];

  UC.add({
    id: 'graphing', cat: 'math', name: 'Graphing Calculator', glyph: 'f(x)', popular: true, keyboard: true,
    desc: 'Plot up to 6 functions — zoom, pan, trace, roots & intersections',
    keywords: 'graphing calculator plot function graph curve desmos roots intersection',
    about: '<p>Enter functions of <code>x</code> using natural notation — <code>x^2</code>, <code>2sin(3x)</code>, <code>e^(-x)</code>, <code>|x|</code>. Drag to pan, scroll or pinch to zoom, hover to trace. Roots (x-intercepts), local extrema and intersections between curves are detected numerically and listed with full precision. Trigonometric functions use radians.</p>',
    related: ['scientific', 'derivative', 'integral', 'quadratic', 'equation-solver'],
    render(box, ctx) {
      const saved = UC.store.get('graphFns', null);
      const fromUrl = ctx.params.f ? ctx.params.f.split(';').filter(Boolean) : null;
      const st = {
        fns: (fromUrl || saved || ['sin(x)', 'x^2/4 - 1']).slice(0, 6).map((src, i) => ({ src, color: UC.color(i), on: true, f: null, err: '' })),
        cx: 0, cy: 0, scale: 50, hover: null, drag: null, pinch: null, raf: 0, points: []
      };
      const canvas = h('canvas', { class: 'gr-canvas', 'aria-label': 'Function graph' });
      const wrap = h('div', { class: 'gr-wrap' }, canvas);
      const coord = h('div', { class: 'gr-coord' });
      const tools = h('div', { class: 'gr-tools' },
        btn('plus', 'Zoom in', () => zoomAt(1.5)), btn('minus', 'Zoom out', () => zoomAt(1 / 1.5)), btn('home', 'Reset view', () => { st.cx = 0; st.cy = 0; st.scale = 50; draw(); }),
        btn('download', 'Save PNG', () => { const a = h('a', { href: canvas.toDataURL('image/png'), download: 'graph.png' }); document.body.append(a); a.click(); a.remove(); }));
      wrap.append(coord, tools);
      const list = h('div', { class: 'gr-list' });
      const addBtn = h('button', { type: 'button', class: 'btn ghost sm', html: UC.icon('plus') + 'Add function', onclick: () => { if (st.fns.length < 6) { st.fns.push({ src: '', color: UC.color(st.fns.length), on: true }); drawList(); compileAll(); const ins = list.querySelectorAll('input.inp'); ins[ins.length - 1].focus(); } } });
      const presets = h('div', { class: 'gr-presets' }, PRESETS.map(([f, n]) => h('button', { type: 'button', class: 'chip', title: n, text: f, onclick: () => { const empty = st.fns.find((x) => !x.src.trim()); if (empty) empty.src = f; else if (st.fns.length < 6) st.fns.push({ src: f, color: UC.color(st.fns.length), on: true }); else st.fns[st.fns.length - 1].src = f; drawList(); compileAll(); } })));
      const analysis = h('div', { class: 'gr-analysis' });
      const tableBox = h('div');
      box.append(
        h('div', { class: 'tool-grid gr-grid' },
          h('div', { class: 'card gr-card' }, wrap),
          h('div', { class: 'gr-side' },
            h('div', { class: 'card' }, h('div', { class: 'card-title', html: UC.icon('algebra') + '<b>Functions</b><span>y = f(x)</span>' }), list, addBtn),
            h('div', { class: 'card' }, h('div', { class: 'card-title', html: UC.icon('sparkle') + '<b>Try a preset</b>' }), presets))),
        h('div', { class: 'card', style: 'margin-top:20px' }, h('div', { class: 'card-title', html: UC.icon('search') + '<b>Key points in view</b><span>roots · extrema · intersections — click to copy</span>' }), analysis),
        h('div', { class: 'card', style: 'margin-top:20px' }, h('div', { class: 'card-title', html: UC.icon('grid') + '<b>Table of values</b>' }), tableBox));

      function btn(ic, title, fn) { return h('button', { type: 'button', class: 'icon-btn', title, 'aria-label': title, html: UC.icon(ic), onclick: fn }); }

      function drawList() {
        list.innerHTML = '';
        st.fns.forEach((fn, i) => {
          const inp = h('input', { class: 'inp', type: 'text', value: fn.src, placeholder: 'e.g. x^2 - 2x + 1', spellcheck: 'false', 'aria-label': 'Function ' + (i + 1) });
          const dot = h('button', { type: 'button', class: 'gr-dot' + (fn.on ? '' : ' off'), style: '--c:' + fn.color, title: 'Show / hide', onclick: () => { fn.on = !fn.on; dot.classList.toggle('off', !fn.on); persist(); draw(); analyse(); } });
          const del = h('button', { type: 'button', class: 'gr-del', title: 'Remove', 'aria-label': 'Remove function', html: UC.icon('close'), onclick: () => { st.fns.splice(i, 1); st.fns.forEach((x, j) => { x.color = UC.color(j); }); drawList(); compileAll(); } });
          const err = h('div', { class: 'gr-err', text: fn.err || '' });
          inp.addEventListener('input', () => { fn.src = inp.value; compileOne(fn); err.textContent = fn.err; persist(); schedule(); });
          list.append(h('div', { class: 'gr-row' }, dot, h('span', { class: 'gr-y', html: 'y<sub>' + (i + 1) + '</sub> =' }), h('div', { class: 'ctl' }, inp), del), err);
        });
        addBtn.hidden = st.fns.length >= 6;
      }
      function compileOne(fn) {
        fn.err = ''; fn.f = null;
        const s = fn.src.trim();
        if (!s) return;
        try {
          const c = UC.expr.compile(s.replace(/^y\s*=/, ''));
          const bad = c.vars.filter((v) => v !== 'x');
          if (bad.length) throw new Error('Unknown variable “' + bad[0] + '” — use x');
          fn.f = (x) => { try { return c({ vars: { x } }); } catch (e) { return NaN; } };
        } catch (e) { fn.err = e.message; }
      }
      function compileAll() { st.fns.forEach(compileOne); persist(); drawList(); draw(); analyse(); }
      function persist() {
        UC.store.set('graphFns', st.fns.map((f) => f.src));
        try { history.replaceState(null, '', UC.url('/c/graphing?f=') + encodeURIComponent(st.fns.map((f) => f.src).filter(Boolean).join(';'))); } catch (e) {  }
      }
      let tm;
      function schedule() { draw(); clearTimeout(tm); tm = setTimeout(analyse, 220); }

      let W = 0, H = 0, dpr = 1;
      const sx = (x) => W / 2 + (x - st.cx) * st.scale;
      const sy = (y) => H / 2 - (y - st.cy) * st.scale;
      const wx = (px) => st.cx + (px - W / 2) / st.scale;
      const wy = (py) => st.cy - (py - H / 2) / st.scale;
      function niceStep(px) {
        const raw = px / st.scale, p = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / p;
        return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
      }
      function resize() {
        const r = wrap.getBoundingClientRect();
        dpr = window.devicePixelRatio || 1;
        W = Math.max(200, r.width); H = Math.max(260, Math.min(620, W * 0.68));
        canvas.style.height = H + 'px';
        canvas.width = W * dpr; canvas.height = H * dpr;
        draw();
      }
      function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }

      function draw() {
        cancelAnimationFrame(st.raf);
        st.raf = requestAnimationFrame(paint);
      }
      function paint() {
        const c = canvas.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, W, H);
        const grid = css('--grid'), muted = css('--muted'), text = css('--text'), faint = css('--faint');
        const step = niceStep(80), minor = step / 5;
        const x0 = wx(0), x1 = wx(W), y0 = wy(H), y1 = wy(0);
        c.lineWidth = 1;
        c.strokeStyle = grid; c.globalAlpha = 0.45; c.beginPath();
        for (let x = Math.ceil(x0 / minor) * minor; x <= x1; x += minor) { const p = Math.round(sx(x)) + 0.5; c.moveTo(p, 0); c.lineTo(p, H); }
        for (let y = Math.ceil(y0 / minor) * minor; y <= y1; y += minor) { const p = Math.round(sy(y)) + 0.5; c.moveTo(0, p); c.lineTo(W, p); }
        c.stroke(); c.globalAlpha = 1;
        c.strokeStyle = grid; c.beginPath();
        for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const p = Math.round(sx(x)) + 0.5; c.moveTo(p, 0); c.lineTo(p, H); }
        for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const p = Math.round(sy(y)) + 0.5; c.moveTo(0, p); c.lineTo(W, p); }
        c.stroke();
        c.strokeStyle = faint; c.lineWidth = 1.4; c.beginPath();
        const ax = sx(0), ay = sy(0);
        if (ax >= 0 && ax <= W) { c.moveTo(ax, 0); c.lineTo(ax, H); }
        if (ay >= 0 && ay <= H) { c.moveTo(0, ay); c.lineTo(W, ay); }
        c.stroke();
        c.fillStyle = muted; c.font = '11px "JetBrains Mono", monospace';
        const lab = (v) => { const s = Math.abs(v) < step / 1e6 ? '0' : Math.abs(v) >= 1e5 || Math.abs(v) < 1e-3 ? v.toExponential(1) : String(Number(v.toPrecision(6))); return s; };
        const ly = Math.min(H - 6, Math.max(14, ay + 15));
        c.textAlign = 'center';
        for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { if (Math.abs(x) < step / 2) continue; c.fillText(lab(x), sx(x), ly); }
        c.textAlign = 'right';
        const lx = Math.min(W - 6, Math.max(36, ax - 6));
        for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { if (Math.abs(y) < step / 2) continue; c.fillText(lab(y), lx, sy(y) + 4); }
        st.fns.forEach((fn) => {
          if (!fn.on || !fn.f) return;
          c.strokeStyle = fn.color; c.lineWidth = 2.4; c.lineJoin = 'round'; c.lineCap = 'round';
          c.shadowColor = fn.color; c.shadowBlur = 8;
          c.beginPath();
          let pen = false, prevY = NaN;
          const N = Math.ceil(W * 1.5);
          for (let i = 0; i <= N; i++) {
            const px = (i / N) * W, x = wx(px), y = fn.f(x);
            if (!isFinite(y)) { pen = false; prevY = NaN; continue; }
            const py = sy(y);
            if (pen && Math.abs(py - prevY) > H * 1.2) pen = false;
            const cpy = Math.max(-H, Math.min(2 * H, py));
            if (pen) c.lineTo(px, cpy); else c.moveTo(px, cpy);
            pen = true; prevY = py;
          }
          c.stroke(); c.shadowBlur = 0;
        });
        st.points.forEach((p) => {
          const px = sx(p.x), py = sy(p.y);
          if (px < -5 || px > W + 5 || py < -5 || py > H + 5) return;
          c.beginPath(); c.arc(px, py, 3.6, 0, Math.PI * 2);
          c.fillStyle = css('--panel-solid'); c.fill(); c.lineWidth = 2; c.strokeStyle = p.color; c.stroke();
        });
        if (st.hover) {
          const hx = wx(st.hover.px);
          c.strokeStyle = faint; c.setLineDash([4, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(st.hover.px, 0); c.lineTo(st.hover.px, H); c.stroke(); c.setLineDash([]);
          const rows = [];
          st.fns.forEach((fn, i) => {
            if (!fn.on || !fn.f) return;
            const y = fn.f(hx); if (!isFinite(y)) return;
            const py = sy(y);
            if (py >= 0 && py <= H) { c.beginPath(); c.arc(st.hover.px, py, 5, 0, Math.PI * 2); c.fillStyle = fn.color; c.fill(); c.lineWidth = 2; c.strokeStyle = css('--panel-solid'); c.stroke(); }
            rows.push('<span style="color:' + fn.color + '">y' + (i + 1) + ' = ' + F.sig(y, 6) + '</span>');
          });
          coord.innerHTML = '<b>x = ' + F.sig(hx, 6) + '</b>' + rows.join('');
          coord.hidden = false;
        } else coord.hidden = true;
        c.fillStyle = text;
      }

      function zoomAt(k, px, py) {
        px = px == null ? W / 2 : px; py = py == null ? H / 2 : py;
        const bx = wx(px), by = wy(py);
        st.scale = Math.max(1e-4, Math.min(1e7, st.scale * k));
        st.cx = bx - (px - W / 2) / st.scale; st.cy = by + (py - H / 2) / st.scale;
        draw(); clearTimeout(tm); tm = setTimeout(analyse, 250);
      }

      const pos = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      canvas.addEventListener('wheel', (e) => { e.preventDefault(); const [px, py] = pos(e); zoomAt(Math.exp(-e.deltaY * 0.0015), px, py); }, { passive: false });
      canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); const [px, py] = pos(e); st.drag = { px, py, cx: st.cx, cy: st.cy, id: e.pointerId }; wrap.classList.add('grabbing'); });
      canvas.addEventListener('pointermove', (e) => {
        const [px, py] = pos(e);
        if (st.drag && st.drag.id === e.pointerId && !st.pinch) {
          st.cx = st.drag.cx - (px - st.drag.px) / st.scale; st.cy = st.drag.cy + (py - st.drag.py) / st.scale;
          st.hover = e.pointerType === 'mouse' ? null : { px };
        } else st.hover = { px };
        draw();
      });
      const end = () => { if (st.drag) { st.drag = null; wrap.classList.remove('grabbing'); clearTimeout(tm); tm = setTimeout(analyse, 150); } };
      canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('pointerleave', () => { st.hover = null; draw(); });
      canvas.addEventListener('dblclick', (e) => { const [px, py] = pos(e); zoomAt(2, px, py); });
      canvas.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { st.drag = null; st.pinch = { d: dist(e.touches), s: st.scale }; } }, { passive: true });
      canvas.addEventListener('touchmove', (e) => { if (st.pinch && e.touches.length === 2) { e.preventDefault(); const k = dist(e.touches) / st.pinch.d * st.pinch.s / st.scale; const r = canvas.getBoundingClientRect(); zoomAt(k, (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left, (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top); } }, { passive: false });
      canvas.addEventListener('touchend', () => { st.pinch = null; });
      function dist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }

      function refine(g, a, b) {
        let fa = g(a);
        for (let i = 0; i < 80; i++) { const m = (a + b) / 2, fm = g(m); if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m; }
        return (a + b) / 2;
      }
      function scan(g, x0, x1, N) {
        const out = []; let px = x0, py = g(x0);
        for (let i = 1; i <= N; i++) {
          const x = x0 + (x1 - x0) * i / N, y = g(x);
          if (isFinite(y) && isFinite(py)) {
            if (y === 0) out.push(x);
            else if (Math.sign(y) !== Math.sign(py) && py !== 0) {
              const r = refine(g, px, x), val = Math.abs(g(r));
              if (val < 1e-6 * (1 + Math.abs(g(px)) + Math.abs(y))) out.push(r);
            }
          }
          px = x; py = y;
        }
        return out;
      }
      function analyse() {
        const x0 = wx(0), x1 = wx(W), N = 1600, pts = [];
        const live = st.fns.map((fn, i) => ({ fn, i })).filter((o) => o.fn.on && o.fn.f);
        live.forEach(({ fn, i }) => {
          scan(fn.f, x0, x1, N).forEach((x) => pts.push({ kind: 'Root', x, y: 0, fi: i, color: fn.color, label: 'y' + (i + 1) }));
          const d = 1e-5 * Math.max(1, (x1 - x0));
          const dfn = (x) => (fn.f(x + d) - fn.f(x - d)) / (2 * d);
          scan(dfn, x0, x1, N).forEach((x) => {
            const y = fn.f(x), yl = fn.f(x - d * 50), yr = fn.f(x + d * 50);
            if (!isFinite(y) || !isFinite(yl) || !isFinite(yr)) return;
            const kind = y > yl && y > yr ? 'Local max' : y < yl && y < yr ? 'Local min' : null;
            if (kind) pts.push({ kind, x, y, fi: i, color: fn.color, label: 'y' + (i + 1) });
          });
        });
        for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
          const A = live[a], B = live[b];
          scan((x) => A.fn.f(x) - B.fn.f(x), x0, x1, N).forEach((x) => pts.push({ kind: 'Intersection', x, y: A.fn.f(x), color: css('--text'), label: 'y' + (A.i + 1) + ' ∩ y' + (B.i + 1) }));
        }
        const clean = (v) => (Math.abs(v) < 1e-10 ? 0 : v);
        st.points = pts.slice(0, 200).map((p) => Object.assign(p, { x: clean(p.x), y: clean(p.y) }));
        analysis.innerHTML = '';
        if (!pts.length) { analysis.append(h('div', { class: 'sci-empty', text: 'No roots, extrema or intersections in the current view. Pan or zoom out to explore.' })); }
        else {
          const tb = h('table', { class: 'mini-table' }, h('thead', {}, h('tr', { html: '<th>Type</th><th>Curve</th><th class="r">x</th><th class="r">y</th>' })));
          const body = h('tbody');
          st.points.slice(0, 60).forEach((p) => {
            const tr = h('tr', { style: 'cursor:copy', html: '<td>' + p.kind + '</td><td><i class="gr-swatch" style="background:' + p.color + '"></i>' + p.label + '</td><td class="r">' + F.sig(p.x, 10) + '</td><td class="r">' + F.sig(p.y, 10) + '</td>' });
            tr.addEventListener('click', () => UC.copy('(' + F.plain(p.x, 10) + ', ' + F.plain(p.y, 10) + ')'));
            body.append(tr);
          });
          tb.append(body); analysis.append(h('div', { class: 'tbl-wrap' }, tb));
        }
        drawTable(x0, x1, live);
        draw();
      }
      function drawTable(x0, x1, live) {
        tableBox.innerHTML = '';
        if (!live.length) return;
        const step = niceStep((W || 600) / 10) || 1;
        const xs = []; for (let x = Math.ceil(x0 / step) * step; x <= x1 + 1e-12 && xs.length < 41; x += step) xs.push(Math.abs(x) < step / 1e6 ? 0 : x);
        const tb = h('table', { class: 'mini-table' }, h('thead', {}, h('tr', { html: '<th class="r">x</th>' + live.map(({ fn, i }) => '<th class="r"><i class="gr-swatch" style="background:' + fn.color + '"></i>y' + (i + 1) + '</th>').join('') })));
        const body = h('tbody');
        xs.forEach((x) => body.append(h('tr', { html: '<td class="r">' + F.sig(x, 6) + '</td>' + live.map(({ fn }) => '<td class="r">' + F.sig(fn.f(x), 8) + '</td>').join('') })));
        tb.append(body);
        tableBox.append(h('div', { class: 'tbl-wrap' }, tb));
      }

      const onKey = (e) => {
        if (!box.isConnected) { document.removeEventListener('keydown', onKey); return; }
        if (/input|textarea|select/i.test(e.target.tagName || '') || e.metaKey || e.ctrlKey) return;
        const pan = 60 / st.scale;
        const k = e.key;
        if (k === '+' || k === '=') zoomAt(1.4); else if (k === '-') zoomAt(1 / 1.4);
        else if (k === 'ArrowLeft') { st.cx -= pan; schedule(); } else if (k === 'ArrowRight') { st.cx += pan; schedule(); }
        else if (k === 'ArrowUp') { st.cy += pan; schedule(); } else if (k === 'ArrowDown') { st.cy -= pan; schedule(); }
        else return;
        e.preventDefault();
      };
      document.addEventListener('keydown', onKey);
      const ro = window.ResizeObserver ? new ResizeObserver(() => resize()) : null;
      if (ro) ro.observe(wrap); else window.addEventListener('resize', resize);
      const themeObs = new MutationObserver(draw);
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
      UC.byId.graphing.destroy = () => { document.removeEventListener('keydown', onKey); if (ro) ro.disconnect(); themeObs.disconnect(); cancelAnimationFrame(st.raf); };

      st.fns.forEach(compileOne);
      drawList();
      requestAnimationFrame(() => { resize(); analyse(); });
    }
  });
})(window.UC);
