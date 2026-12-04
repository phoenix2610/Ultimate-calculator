(function (UC) {
  'use strict';
  const h = UC.h, show = (x) => UC.expr.show(x);

  const KEYS = [
    ['2nd', '@2nd', 'fn'], ['DEG', '@mode', 'fn'], ['sin', 'sin(', 'fn', 'sin⁻¹', 'asin('], ['cos', 'cos(', 'fn', 'cos⁻¹', 'acos('], ['tan', 'tan(', 'fn', 'tan⁻¹', 'atan('], ['AC', '@clear', 'danger'],
    ['x²', '^2', 'fn', 'x³', '^3'], ['xʸ', '^', 'fn', 'ʸ√x', '@yroot'], ['√', 'sqrt(', 'fn', '∛', 'cbrt('], ['ln', 'ln(', 'fn', 'eˣ', 'e^('], ['log', 'log(', 'fn', '10ˣ', '10^('], ['⌫', '@back', 'fn'],
    ['(', '(', 'fn'], [')', ')', 'fn'], ['n!', '!', 'fn', 'Γ', 'gamma('], ['1/x', '@inv', 'fn', '|x|', 'abs('], ['%', '%', 'fn', 'mod', ' mod '], ['÷', '÷', 'op'],
    ['sinh', 'sinh(', 'fn', 'sinh⁻¹', 'asinh('], ['7', '7'], ['8', '8'], ['9', '9'], ['π', 'π', 'fn', 'τ', 'tau'], ['×', '×', 'op'],
    ['cosh', 'cosh(', 'fn', 'cosh⁻¹', 'acosh('], ['4', '4'], ['5', '5'], ['6', '6'], ['e', 'e', 'fn', 'φ', 'φ'], ['−', '−', 'op'],
    ['tanh', 'tanh(', 'fn', 'tanh⁻¹', 'atanh('], ['1', '1'], ['2', '2'], ['3', '3'], ['EE', '×10^', 'fn', 'Rand', 'rand()'], ['+', '+', 'op'],
    ['nCr', 'nCr(', 'fn', 'nPr', 'nPr('], ['±', '@neg'], ['0', '0'], ['.', '.'], ['Ans', 'Ans', 'fn'], ['=', '@eq', 'eq']
  ];
  const CONSTS = [['c', 'Speed of light', 'm/s'], ['G', 'Gravitational constant', 'm³/kg·s²'], ['h', 'Planck constant', 'J·s'], ['NA', 'Avogadro', '1/mol'], ['kB', 'Boltzmann', 'J/K'], ['R', 'Gas constant', 'J/mol·K'], ['qe', 'Elementary charge', 'C'], ['me', 'Electron mass', 'kg'], ['mp', 'Proton mass', 'kg'], ['g0', 'Standard gravity', 'm/s²']];

  UC.add({
    id: 'scientific', cat: 'math', name: 'Scientific Calculator', glyph: 'sin', popular: true, keyboard: true,
    desc: 'Full scientific calculator with history, memory & live preview',
    keywords: 'scientific calculator trig sin cos tan log ln exponent factorial basic arithmetic',
    about: '<p>Type expressions naturally — <code>2(3+4)^2</code>, <code>sin 30</code>, <code>5!</code>, <code>sqrt(2)</code>, <code>log(8, 2)</code>, <code>12% * 250</code>, <code>17 mod 5</code>, <code>|−3|</code>. Implicit multiplication, correct operator precedence and a live preview as you type. Physical constants (<code>c</code>, <code>G</code>, <code>h</code>, <code>NA</code>…) are built in.</p><p>Keyboard: digits & operators type directly, <kbd>Enter</kbd> evaluates, <kbd>Esc</kbd> clears, <kbd>Backspace</kbd> deletes, <kbd>↑</kbd> recalls history.</p>',
    related: ['graphing', 'percentage', 'fraction', 'quadratic', 'base-converter'],
    render(box, ctx) {
      const st = {
        deg: UC.store.get('sciDeg', true), second: false, ans: UC.store.get('sciAns', 0), mem: UC.store.get('sciMem', 0),
        hist: UC.store.get('sciHist', []), justEvaluated: false, hIdx: -1
      };
      const input = h('input', { class: 'sci-input', type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Expression', inputmode: 'none' });
      const preview = h('div', { class: 'sci-preview' }), modeTag = h('span', { class: 'sci-tag' }), memTag = h('span', { class: 'sci-tag' });
      const display = h('div', { class: 'sci-display' }, h('div', { class: 'sci-tags' }, modeTag, memTag), input, preview);
      const pad = h('div', { class: 'sci-pad' });
      const memRow = h('div', { class: 'sci-mem' }, ['MC', 'MR', 'M+', 'M−', 'MS'].map((m) => h('button', { type: 'button', text: m, onclick: () => memory(m) })));
      const histList = h('div', { class: 'sci-hist' });
      const constList = h('div', { class: 'sci-consts' }, CONSTS.map(([k, n, u]) => h('button', { type: 'button', title: show(UC.expr.constants[k]) + ' ' + u, html: '<b>' + k + '</b><span>' + n + '</span><em>' + UC.fmt.sci(UC.expr.constants[k], 5) + '</em>', onclick: () => insert(k) })));
      box.append(h('div', { class: 'tool-grid' },
        h('div', { class: 'card sci-card' }, display, memRow, pad),
        h('div', { class: 'sci-side' },
          h('div', { class: 'card' }, h('div', { class: 'card-title', html: UC.icon('clock') + '<b>History</b>' }, h('button', { type: 'button', class: 'btn ghost sm', text: 'Clear', style: 'margin-left:auto', onclick: () => { st.hist = []; save(); drawHist(); } })), histList),
          h('div', { class: 'card' }, h('div', { class: 'card-title', html: UC.icon('sparkle') + '<b>Constants</b><span>tap to insert</span>' }), constList))));

      const btns = KEYS.map((k) => {
        const b = h('button', { type: 'button', class: 'key ' + (k[2] || 'num'), 'data-k': k[0] });
        b.addEventListener('click', () => press(k));
        pad.append(b);
        return [k, b];
      });
      function paint() {
        btns.forEach(([k, b]) => {
          const lab = st.second && k[3] ? k[3] : k[0] === 'DEG' ? (st.deg ? 'DEG' : 'RAD') : k[0];
          b.textContent = lab;
          b.classList.toggle('alt', st.second && !!k[3]);
          if (k[0] === '2nd') b.classList.toggle('on', st.second);
        });
        modeTag.textContent = st.deg ? 'DEG' : 'RAD';
        memTag.textContent = st.mem ? 'M = ' + show(st.mem) : '';
        memTag.hidden = !st.mem;
      }
      function save() {
        UC.store.set('sciHist', st.hist.slice(0, 60)); UC.store.set('sciAns', st.ans); UC.store.set('sciMem', st.mem); UC.store.set('sciDeg', st.deg);
      }
      function evaluate(src) {
        const s = String(src).replace(/\bAns\b/g, '(' + st.ans + ')');
        return UC.expr.eval(autoClose(s), { deg: st.deg });
      }
      function autoClose(s) {
        let open = 0;
        for (const c of s) { if (c === '(') open++; else if (c === ')') open--; }
        return open > 0 ? s + ')'.repeat(open) : s;
      }
      function live() {
        const s = input.value.trim();
        preview.classList.remove('err');
        if (!s) { preview.textContent = st.justEvaluated ? '' : '0'; return; }
        try {
          const v = evaluate(s);
          preview.textContent = typeof v === 'number' ? '= ' + show(v) : '';
        } catch (e) { preview.textContent = ''; }
      }
      function insert(text) {
        if (st.justEvaluated) {
          if (/^[+\-−×÷*/^!%]|^\s?mod/.test(text)) input.value = 'Ans';
          else input.value = '';
          st.justEvaluated = false;
        }
        const focused = document.activeElement === input;
        const a = !focused || input.selectionStart == null ? input.value.length : input.selectionStart;
        const b = !focused || input.selectionEnd == null ? a : input.selectionEnd;
        input.value = input.value.slice(0, a) + text + input.value.slice(b);
        const pos = a + text.length;
        input.setSelectionRange(pos, pos);
        live();
      }
      function equals() {
        const s = input.value.trim();
        if (!s) return;
        try {
          const v = evaluate(s);
          if (typeof v !== 'number') throw new Error('Not a number');
          st.ans = v;
          st.hist.unshift({ e: s, v });
          st.hIdx = -1;
          input.value = show(v);
          preview.textContent = s + ' =';
          preview.classList.add('done');
          st.justEvaluated = true;
          save(); drawHist();
          input.parentNode.classList.remove('pulse'); void input.offsetWidth; input.parentNode.classList.add('pulse');
        } catch (e) {
          preview.textContent = e.message || 'Error';
          preview.classList.add('err');
        }
      }
      function press(k) {
        const second = st.second && k[4];
        const act = second ? k[4] : k[1];
        preview.classList.remove('done');
        if (k[0] !== '2nd' && st.second) { st.second = false; paint(); }
        switch (act) {
          case '@2nd': st.second = !st.second; paint(); return;
          case '@mode': st.deg = !st.deg; save(); paint(); live(); return;
          case '@clear': input.value = ''; st.justEvaluated = false; live(); return;
          case '@back': {
            if (st.justEvaluated) { input.value = ''; st.justEvaluated = false; live(); return; }
            const focused = document.activeElement === input;
            const a = focused ? input.selectionStart : input.value.length, b = focused ? input.selectionEnd : a;
            if (a !== b) input.value = input.value.slice(0, a) + input.value.slice(b);
            else if (a > 0) {
              const before = input.value.slice(0, a);
              const m = /([a-zA-Z]+\(|Ans| mod |×10\^)$/.exec(before);
              const cut = m ? m[0].length : 1;
              input.value = before.slice(0, -cut) + input.value.slice(a);
              input.setSelectionRange(a - cut, a - cut);
            }
            live(); return;
          }
          case '@eq': equals(); return;
          case '@neg': {
            if (st.justEvaluated) { input.value = show(-st.ans); st.justEvaluated = false; live(); return; }
            const s = input.value.trim();
            input.value = /^−\(.*\)$/.test(s) ? s.slice(2, -1) : '−(' + (s || '0') + ')';
            live(); return;
          }
          case '@inv': {
            const s = st.justEvaluated ? 'Ans' : input.value.trim();
            st.justEvaluated = false;
            input.value = '1/(' + (s || '1') + ')'; live(); return;
          }
          case '@yroot': {
            const s = st.justEvaluated ? 'Ans' : input.value.trim();
            st.justEvaluated = false;
            input.value = 'root(' + (s || '') + ', '; input.setSelectionRange(input.value.length, input.value.length); live(); return;
          }
        }
        insert(act);
      }
      function memory(m) {
        let cur = NaN;
        try { cur = evaluate(input.value.trim() || '0'); } catch (e) {  }
        if (m === 'MC') st.mem = 0;
        else if (m === 'MR') { insert(show(st.mem)); }
        else if (m === 'M+' && isFinite(cur)) st.mem += cur;
        else if (m === 'M−' && isFinite(cur)) st.mem -= cur;
        else if (m === 'MS' && isFinite(cur)) st.mem = cur;
        if (m !== 'MR') UC.toast(m === 'MC' ? 'Memory cleared' : 'Memory = ' + show(st.mem));
        save(); paint();
      }
      function drawHist() {
        histList.innerHTML = '';
        if (!st.hist.length) { histList.append(h('div', { class: 'sci-empty', text: 'Your calculations will appear here.' })); return; }
        st.hist.slice(0, 40).forEach((x) => {
          const row = h('button', { type: 'button', class: 'sci-hrow', html: '<span>' + UC.esc(x.e) + '</span><b>= ' + UC.esc(show(x.v)) + '</b>' });
          row.addEventListener('click', () => { input.value = x.e; st.justEvaluated = false; live(); input.focus(); });
          histList.append(row);
        });
      }

      const onKey = (e) => {
        if (!box.isConnected) { document.removeEventListener('keydown', onKey); return; }
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const tag = (e.target.tagName || '').toLowerCase();
        if (e.target !== input && /input|textarea|select/.test(tag)) return;
        if (document.body.classList.contains('modal-open')) return;
        const k = e.key;
        let handled = true;
        if (k === 'Enter' || k === '=') equals();
        else if (k === 'Escape') { input.value = ''; st.justEvaluated = false; live(); }
        else if (k === 'ArrowUp' && e.target === input && st.hist.length) { st.hIdx = Math.min(st.hist.length - 1, st.hIdx + 1); input.value = st.hist[st.hIdx].e; st.justEvaluated = false; live(); }
        else if (k === 'ArrowDown' && e.target === input && st.hIdx >= 0) { st.hIdx--; input.value = st.hIdx >= 0 ? st.hist[st.hIdx].e : ''; live(); }
        else if (e.target !== input) {
          if (k === 'Backspace') press(['⌫', '@back']);
          else if (/^[0-9.+\-*/^()!%,]$/.test(k)) { input.focus(); insert({ '*': '×', '/': '÷', '-': '−' }[k] || k); }
          else if (/^[a-z]$/i.test(k)) { input.focus(); insert(k); }
          else handled = false;
        } else {
          handled = false;
          if (st.justEvaluated && /^[+\-*/^!%]$/.test(k)) { e.preventDefault(); insert({ '*': '×', '/': '÷', '-': '−' }[k] || k); return; }
          if (st.justEvaluated && k.length === 1) { input.value = ''; st.justEvaluated = false; }
        }
        if (handled) { e.preventDefault(); flash(k); }
      };
      function flash(k) {
        const map = { Enter: '=', '=': '=', '*': '×', '/': '÷', '-': '−', Backspace: '⌫', Escape: 'AC' };
        const lab = map[k] || k;
        const hit = btns.find(([kk]) => kk[0] === lab);
        if (hit) { hit[1].classList.add('hit'); setTimeout(() => hit[1].classList.remove('hit'), 140); }
      }
      document.addEventListener('keydown', onKey);
      pad.addEventListener('mousedown', (e) => { if (document.activeElement === input) e.preventDefault(); });
      input.addEventListener('input', () => { st.justEvaluated = false; preview.classList.remove('done'); live(); });
      UC.byId.scientific.destroy = () => document.removeEventListener('keydown', onKey);

      if (ctx.params.e) { input.value = ctx.params.e; equals(); }
      paint(); drawHist(); live();
      if (window.matchMedia && window.matchMedia('(pointer:fine)').matches) setTimeout(() => input.focus(), 60);
    }
  });
})(window.UC);
