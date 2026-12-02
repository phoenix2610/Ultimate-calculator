(function (UC) {
  'use strict';
  const M = UC.m;

  const CONST = {
    pi: Math.PI, π: Math.PI, e: Math.E, tau: 2 * Math.PI, phi: (1 + Math.sqrt(5)) / 2, φ: (1 + Math.sqrt(5)) / 2,
    inf: Infinity, infinity: Infinity, '∞': Infinity,
    c: 299792458, g0: 9.80665, G: 6.6743e-11, h: 6.62607015e-34, NA: 6.02214076e23, kB: 1.380649e-23, R: 8.314462618,
    qe: 1.602176634e-19, me: 9.1093837015e-31, mp: 1.67262192369e-27
  };

  const F = {
    sin: (a, s) => snap(Math.sin(toRad(a, s)), a), cos: (a, s) => snap(Math.cos(toRad(a, s)), a), tan: (a, s) => tanSafe(toRad(a, s)),
    sec: (a, s) => 1 / Math.cos(toRad(a, s)), csc: (a, s) => 1 / Math.sin(toRad(a, s)), cot: (a, s) => 1 / tanSafe(toRad(a, s)),
    asin: (a, s) => fromRad(Math.asin(a), s), acos: (a, s) => fromRad(Math.acos(a), s), atan: (a, s) => fromRad(Math.atan(a), s),
    atan2: (y, x, s) => fromRad(Math.atan2(y, x), s),
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh,
    sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp,
    ln: Math.log, log: (x, b) => (b === undefined || typeof b === 'object' ? Math.log10(x) : Math.log(x) / Math.log(b)),
    log10: Math.log10, log2: Math.log2, logb: (x, b) => Math.log(x) / Math.log(b),
    floor: Math.floor, ceil: Math.ceil, round: (x, d) => (typeof d === 'number' ? M.round(x, d) : Math.round(x)), trunc: Math.trunc,
    sign: Math.sign, sgn: Math.sign, frac: (x) => x - Math.trunc(x),
    min: (...a) => Math.min(...a.filter((x) => typeof x === 'number')), max: (...a) => Math.max(...a.filter((x) => typeof x === 'number')),
    hypot: (...a) => Math.hypot(...a.filter((x) => typeof x === 'number')),
    mod: (a, b) => ((a % b) + b) % b, rem: (a, b) => a % b,
    root: (x, n) => (x < 0 && n % 2 === 1 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n)),
    pow: Math.pow, fact: M.fact, gamma: M.gamma, nCr: M.nCr, nPr: M.nPr, C: M.nCr, P: M.nPr,
    gcd: M.gcd, lcm: M.lcm, erf: M.erf, rand: () => Math.random(), random: () => Math.random(),
    deg: (x) => x * 180 / Math.PI, rad: (x) => x * Math.PI / 180,
    avg: (...a) => M.mean(a.filter((x) => typeof x === 'number')), mean: (...a) => M.mean(a.filter((x) => typeof x === 'number')),
    sum: (...a) => M.sum(a.filter((x) => typeof x === 'number'))
  };
  const TRIG = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'atan2']);
  F.arcsin = F.asin; F.arccos = F.acos; F.arctan = F.atan;

  function snap(v, a) { return Math.abs(v) < 1e-15 && Math.abs(a) > 1e-6 ? 0 : v; }
  function toRad(a, s) { return s && s.deg ? a * Math.PI / 180 : a; }
  function fromRad(a, s) { return s && s.deg ? a * 180 / Math.PI : a; }
  function tanSafe(x) {
    const c = Math.cos(x);
    if (Math.abs(c) < 1e-15) return c >= 0 ? Infinity : -Infinity;
    const t = Math.tan(x);
    return Math.abs(t) < 1e-15 ? 0 : t;
  }

  function normalize(src) {
    return String(src)
      .replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-')
      .replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, ' sqrt ').replace(/∛/g, ' cbrt ')
      .replace(/\*\*/g, '^').replace(/≤/g, '<=').replace(/≥/g, '>=');
  }

  function tokenize(src) {
    const s = normalize(src);
    const out = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      const num = /^(\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i));
      if (num) { out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue; }
      const id = /^[A-Za-z_πφ∞][A-Za-z_0-9]*/.exec(s.slice(i));
      if (id) { out.push({ t: 'id', v: id[0] }); i += id[0].length; continue; }
      if ('+-*/^%!(),|'.includes(ch)) { out.push({ t: 'op', v: ch }); i++; continue; }
      if (ch === '[' || ch === '{') { out.push({ t: 'op', v: '(' }); i++; continue; }
      if (ch === ']' || ch === '}') { out.push({ t: 'op', v: ')' }); i++; continue; }
      throw new Error('Unexpected character “' + ch + '”');
    }
    return out;
  }

  function parse(src) {
    const toks = tokenize(src);
    let p = 0;
    const peek = () => toks[p];
    const next = () => toks[p++];
    const isOp = (t, v) => t && t.t === 'op' && t.v === v;

    function startsOperand(t) {
      return t && (t.t === 'num' || t.t === 'id' || isOp(t, '(') || isOp(t, '|'));
    }

    function nud(t) {
      if (!t) throw new Error('Incomplete expression');
      if (t.t === 'num') return { k: 'num', v: t.v };
      if (t.t === 'id') {
        const name = t.v;
        if (F[name] && isOp(peek(), '(')) {
          next();
          const args = [];
          if (!isOp(peek(), ')')) {
            do { args.push(expr(0)); } while (isOp(peek(), ',') && next());
          }
          if (!isOp(next(), ')')) throw new Error('Missing “)” after ' + name);
          return { k: 'call', f: name, args };
        }
        if (F[name] && startsOperand(peek())) {
          return { k: 'call', f: name, args: [expr(35)] };
        }
        if (F[name]) throw new Error(name + ' needs an argument');
        return { k: 'var', n: name };
      }
      if (isOp(t, '(')) {
        const e = expr(0);
        if (!isOp(next(), ')')) throw new Error('Missing closing “)”');
        return e;
      }
      if (isOp(t, '|')) {
        const e = expr(0);
        if (!isOp(next(), '|')) throw new Error('Missing closing “|”');
        return { k: 'call', f: 'abs', args: [e] };
      }
      if (isOp(t, '-')) return { k: 'neg', a: expr(25) };
      if (isOp(t, '+')) return expr(25);
      throw new Error('Unexpected “' + t.v + '”');
    }

    function lbp(t) {
      if (!t) return 0;
      if (t.t === 'op') {
        switch (t.v) {
          case '+': case '-': return 10;
          case '*': case '/': return 20;
          case '^': return 40;
          case '!': case '%': return 50;
          case '%%': return 20;
          case '(': return 20;
          default: return 0;
        }
      }
      if (t.t === 'num' || t.t === 'id') return 20;
      return 0;
    }

    function led(left, t) {
      if (t.t === 'op') {
        switch (t.v) {
          case '+': return { k: 'bin', o: '+', a: left, b: expr(10) };
          case '-': return { k: 'bin', o: '-', a: left, b: expr(10) };
          case '*': return { k: 'bin', o: '*', a: left, b: expr(20) };
          case '/': return { k: 'bin', o: '/', a: left, b: expr(20) };
          case '^': return { k: 'bin', o: '^', a: left, b: expr(39) };
          case '!': return { k: 'call', f: 'fact', args: [left] };
          case '%': return { k: 'bin', o: '/', a: left, b: { k: 'num', v: 100 } };
          case '%%': return { k: 'call', f: 'mod', args: [left, expr(20)] };
          case '(': { p--; return { k: 'bin', o: '*', a: left, b: expr(20) }; }
        }
      }
      p--;
      return { k: 'bin', o: '*', a: left, b: expr(20) };
    }

    function expr(rbp) {
      let left = nud(next());
      while (rbp < lbp(peek())) {
        left = led(left, next());
      }
      return left;
    }

    for (let i = 0; i < toks.length; i++) {
      if (toks[i].t === 'id' && toks[i].v === 'mod' && i > 0 && !(toks[i + 1] && isOp(toks[i + 1], '('))) {
        toks[i] = { t: 'op', v: '%%' };
      }
    }
    if (!toks.length) throw new Error('Empty expression');
    const ast = expr(0);
    if (p < toks.length) throw new Error('Unexpected “' + toks[p].v + '”');
    return ast;
  }

  function compile(ast) {
    switch (ast.k) {
      case 'num': { const v = ast.v; return () => v; }
      case 'var': {
        const n = ast.n;
        return (s) => {
          if (s && s.vars && n in s.vars) return s.vars[n];
          if (n in CONST) return CONST[n];
          throw new Error('Unknown variable “' + n + '”');
        };
      }
      case 'neg': { const a = compile(ast.a); return (s) => -a(s); }
      case 'bin': {
        const a = compile(ast.a), b = compile(ast.b);
        switch (ast.o) {
          case '+': return (s) => a(s) + b(s);
          case '-': return (s) => a(s) - b(s);
          case '*': return (s) => a(s) * b(s);
          case '/': return (s) => a(s) / b(s);
          case '^': return (s) => {
            const x = a(s), y = b(s);
            if (x < 0 && !Number.isInteger(y)) {
              const inv = 1 / y, ri = Math.round(inv);
              if (Math.abs(inv - ri) < 1e-9 && ri % 2 !== 0) return -Math.pow(-x, y);
            }
            return Math.pow(x, y);
          };
        }
        break;
      }
      case 'call': {
        const fn = F[ast.f], args = ast.args.map(compile), trig = TRIG.has(ast.f);
        if (!fn) throw new Error('Unknown function ' + ast.f);
        if (trig) return (s) => fn(...args.map((g) => g(s)), s);
        if (args.length === 1) { const g = args[0]; return (s) => fn(g(s)); }
        return (s) => fn(...args.map((g) => g(s)));
      }
    }
    throw new Error('Bad expression');
  }

  function vars(ast, acc) {
    acc = acc || new Set();
    if (ast.k === 'var') { if (!(ast.n in CONST)) acc.add(ast.n); }
    else if (ast.a) { vars(ast.a, acc); if (ast.b) vars(ast.b, acc); }
    if (ast.args) ast.args.forEach((x) => vars(x, acc));
    return acc;
  }

  UC.expr = {
    parse,
    compile(src) { const ast = parse(src); const f = compile(ast); f.vars = [...vars(ast)]; return f; },
    eval(src, scope) { return compile(parse(src))(scope || {}); },
    functions: Object.keys(F),
    constants: CONST,
    show(x) {
      if (typeof x !== 'number') return String(x);
      if (isNaN(x)) return 'Not a number';
      if (!isFinite(x)) return x > 0 ? '∞' : '−∞';
      if (x === 0) return '0';
      const a = Math.abs(x);
      if (a >= 1e15 || a < 1e-9) {
        const [mm, e] = x.toExponential(10).split('e');
        return mm.replace(/\.?0+$/, '') + 'E' + e.replace('+', '');
      }
      return String(Number(x.toPrecision(14)));
    }
  };
})(window.UC);
