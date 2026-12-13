(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const n = (x, d) => F.num(x, d == null ? 6 : d);
  const PI = Math.PI;
  const svgWrap = (inner, vb) => '<svg viewBox="' + (vb || '0 0 240 170') + '" style="width:100%;max-width:360px;display:block;margin:auto" fill="none" stroke="var(--gold)" stroke-width="2">' + inner + '</svg>';

  const SHAPES = {
    circle: { name: 'Circle', in: [['r', 'Radius', 5]], f: (v) => ({ Area: PI * v.r * v.r, Circumference: 2 * PI * v.r, Diameter: 2 * v.r }), svg: '<circle cx="120" cy="85" r="65"/><line x1="120" y1="85" x2="185" y2="85" stroke-dasharray="4 4"/><text x="140" y="78" fill="var(--muted)" stroke="none" font-size="14">r</text>' },
    rect: { name: 'Rectangle', in: [['a', 'Length', 8], ['b', 'Width', 5]], f: (v) => ({ Area: v.a * v.b, Perimeter: 2 * (v.a + v.b), Diagonal: Math.hypot(v.a, v.b) }), svg: '<rect x="30" y="35" width="180" height="100" rx="2"/><line x1="30" y1="135" x2="210" y2="35" stroke-dasharray="4 4"/>' },
    square: { name: 'Square', in: [['a', 'Side', 6]], f: (v) => ({ Area: v.a * v.a, Perimeter: 4 * v.a, Diagonal: v.a * Math.SQRT2 }), svg: '<rect x="55" y="20" width="130" height="130"/>' },
    triangle: { name: 'Triangle (3 sides)', in: [['a', 'Side a', 5], ['b', 'Side b', 6], ['c', 'Side c', 7]], f: (v) => { const s = (v.a + v.b + v.c) / 2, A = Math.sqrt(s * (s - v.a) * (s - v.b) * (s - v.c)); if (!isFinite(A) || isNaN(A)) throw new UC.InputError('These sides violate the triangle inequality.'); return { Area: A, Perimeter: 2 * s, Inradius: A / s, Circumradius: v.a * v.b * v.c / (4 * A) }; }, svg: '<path d="M30 145 L210 145 L140 25 Z"/>' },
    ellipse: { name: 'Ellipse', in: [['a', 'Semi-major a', 8], ['b', 'Semi-minor b', 5]], f: (v) => { const h = ((v.a - v.b) / (v.a + v.b)) ** 2; return { Area: PI * v.a * v.b, 'Perimeter (Ramanujan)': PI * (v.a + v.b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))), Eccentricity: Math.sqrt(1 - Math.min(v.a, v.b) ** 2 / Math.max(v.a, v.b) ** 2) }; }, svg: '<ellipse cx="120" cy="85" rx="100" ry="60"/>' },
    trapezoid: { name: 'Trapezoid', in: [['a', 'Base a', 10], ['b', 'Base b', 6], ['h', 'Height', 4]], f: (v) => ({ Area: (v.a + v.b) / 2 * v.h, Median: (v.a + v.b) / 2 }), svg: '<path d="M20 145 L220 145 L170 35 L70 35 Z"/>' },
    parallelogram: { name: 'Parallelogram', in: [['b', 'Base', 9], ['s', 'Side', 5], ['h', 'Height', 4]], f: (v) => ({ Area: v.b * v.h, Perimeter: 2 * (v.b + v.s) }), svg: '<path d="M20 145 L170 145 L220 35 L70 35 Z"/>' },
    rhombus: { name: 'Rhombus', in: [['p', 'Diagonal p', 10], ['q', 'Diagonal q', 6]], f: (v) => ({ Area: v.p * v.q / 2, Side: Math.hypot(v.p / 2, v.q / 2), Perimeter: 4 * Math.hypot(v.p / 2, v.q / 2) }), svg: '<path d="M120 15 L210 85 L120 155 L30 85 Z"/>' },
    polygon: { name: 'Regular polygon', in: [['k', 'Number of sides', 6], ['a', 'Side length', 4]], f: (v) => ({ Area: v.k * v.a * v.a / (4 * Math.tan(PI / v.k)), Perimeter: v.k * v.a, Apothem: v.a / (2 * Math.tan(PI / v.k)), Circumradius: v.a / (2 * Math.sin(PI / v.k)), 'Interior angle (°)': (v.k - 2) * 180 / v.k }), svg: '<path d="M120 15 L181 50 L181 120 L120 155 L59 120 L59 50 Z"/>' },
    sector: { name: 'Circle sector / arc', in: [['r', 'Radius', 6], ['t', 'Angle (degrees)', 75]], f: (v) => ({ Area: PI * v.r * v.r * v.t / 360, 'Arc length': 2 * PI * v.r * v.t / 360, Chord: 2 * v.r * Math.sin(v.t * PI / 360), 'Segment area': v.r * v.r / 2 * (v.t * PI / 180 - Math.sin(v.t * PI / 180)) }), svg: '<path d="M60 140 L200 140 A140 140 0 0 0 130 19 Z"/>' },
    annulus: { name: 'Annulus (ring)', in: [['R', 'Outer radius', 8], ['r', 'Inner radius', 5]], f: (v) => ({ Area: PI * (v.R * v.R - v.r * v.r), 'Outer circumference': 2 * PI * v.R }), svg: '<circle cx="120" cy="85" r="70"/><circle cx="120" cy="85" r="40"/>' }
  };
  UC.add({
    id: 'area', cat: 'geometry', name: 'Area & Perimeter (2D Shapes)', glyph: 'A', popular: true,
    desc: '11 shapes: circle, triangle, ellipse, polygon, sector & more',
    keywords: 'area perimeter circumference shape circle rectangle triangle ellipse trapezoid polygon sector',
    inputs: [{ id: 'shape', label: 'Shape', type: 'select', options: Object.keys(SHAPES).map((k) => [k, SHAPES[k].name]), value: 'circle' }].concat(
      ...Object.keys(SHAPES).map((k) => SHAPES[k].in.map(([id, label, val]) => ({ id: k + '_' + id, label, type: 'number', value: val, half: true, show: (v) => v.shape === k })))),
    compute(v) {
      const sh = SHAPES[v.shape], vals = {}; sh.in.forEach(([id]) => (vals[id] = v[v.shape + '_' + id]));
      const out = sh.f(vals), keys = Object.keys(out);
      return { results: keys.map((k, i) => ({ label: k, value: out[k], fmt: 'num:6', primary: i === 0 })), html: '<div class="card-title"><b>' + sh.name + '</b></div>' + svgWrap(sh.svg) };
    }
  });

  const SOLIDS = {
    sphere: { name: 'Sphere', in: [['r', 'Radius', 5]], f: (v) => ({ Volume: 4 / 3 * PI * v.r ** 3, 'Surface area': 4 * PI * v.r ** 2 }) },
    cube: { name: 'Cube', in: [['a', 'Edge', 4]], f: (v) => ({ Volume: v.a ** 3, 'Surface area': 6 * v.a ** 2, 'Space diagonal': v.a * Math.sqrt(3) }) },
    box: { name: 'Rectangular box', in: [['l', 'Length', 6], ['w', 'Width', 4], ['h', 'Height', 3]], f: (v) => ({ Volume: v.l * v.w * v.h, 'Surface area': 2 * (v.l * v.w + v.l * v.h + v.w * v.h), Diagonal: Math.hypot(v.l, v.w, v.h) }) },
    cylinder: { name: 'Cylinder', in: [['r', 'Radius', 3], ['h', 'Height', 10]], f: (v) => ({ Volume: PI * v.r ** 2 * v.h, 'Surface area': 2 * PI * v.r * (v.r + v.h), 'Lateral area': 2 * PI * v.r * v.h }) },
    cone: { name: 'Cone', in: [['r', 'Radius', 3], ['h', 'Height', 7]], f: (v) => { const s = Math.hypot(v.r, v.h); return { Volume: PI * v.r ** 2 * v.h / 3, 'Surface area': PI * v.r * (v.r + s), 'Slant height': s }; } },
    frustum: { name: 'Frustum (truncated cone)', in: [['R', 'Bottom radius', 5], ['r', 'Top radius', 3], ['h', 'Height', 6]], f: (v) => { const s = Math.hypot(v.R - v.r, v.h); return { Volume: PI * v.h / 3 * (v.R ** 2 + v.R * v.r + v.r ** 2), 'Surface area': PI * (v.R + v.r) * s + PI * (v.R ** 2 + v.r ** 2) }; } },
    pyramid: { name: 'Square pyramid', in: [['a', 'Base edge', 6], ['h', 'Height', 8]], f: (v) => { const sl = Math.hypot(v.a / 2, v.h); return { Volume: v.a ** 2 * v.h / 3, 'Surface area': v.a ** 2 + 2 * v.a * sl, 'Slant height': sl }; } },
    hemisphere: { name: 'Hemisphere', in: [['r', 'Radius', 5]], f: (v) => ({ Volume: 2 / 3 * PI * v.r ** 3, 'Surface area (incl. base)': 3 * PI * v.r ** 2 }) },
    capsule: { name: 'Capsule', in: [['r', 'Radius', 2], ['h', 'Cylinder length', 6]], f: (v) => ({ Volume: PI * v.r ** 2 * (4 / 3 * v.r + v.h), 'Surface area': 2 * PI * v.r * (2 * v.r + v.h) }) },
    torus: { name: 'Torus', in: [['R', 'Major radius', 6], ['r', 'Minor radius', 2]], f: (v) => ({ Volume: 2 * PI * PI * v.R * v.r ** 2, 'Surface area': 4 * PI * PI * v.R * v.r }) },
    ellipsoid: { name: 'Ellipsoid', in: [['a', 'Semi-axis a', 5], ['b', 'Semi-axis b', 4], ['c', 'Semi-axis c', 3]], f: (v) => { const p = 1.6075; return { Volume: 4 / 3 * PI * v.a * v.b * v.c, 'Surface area (approx.)': 4 * PI * Math.pow((Math.pow(v.a * v.b, p) + Math.pow(v.a * v.c, p) + Math.pow(v.b * v.c, p)) / 3, 1 / p) }; } },
    prism: { name: 'Triangular prism', in: [['b', 'Triangle base', 4], ['t', 'Triangle height', 3], ['l', 'Length', 10]], f: (v) => ({ Volume: v.b * v.t / 2 * v.l }) }
  };
  UC.add({
    id: 'volume', cat: 'geometry', name: 'Volume & Surface Area (3D)', glyph: 'V', popular: true,
    desc: '12 solids: sphere, cylinder, cone, frustum, torus & more',
    keywords: 'volume surface area sphere cube cylinder cone pyramid torus prism 3d solid',
    inputs: [{ id: 'shape', label: 'Solid', type: 'select', options: Object.keys(SOLIDS).map((k) => [k, SOLIDS[k].name]), value: 'cylinder' }].concat(
      ...Object.keys(SOLIDS).map((k) => SOLIDS[k].in.map(([id, label, val]) => ({ id: k + '_' + id, label, type: 'number', value: val, third: SOLIDS[k].in.length === 3, half: SOLIDS[k].in.length !== 3, show: (v) => v.shape === k })))),
    compute(v) {
      const sh = SOLIDS[v.shape], vals = {}; sh.in.forEach(([id]) => (vals[id] = v[v.shape + '_' + id]));
      const out = sh.f(vals);
      const res = Object.keys(out).map((k, i) => ({ label: k, value: out[k], fmt: 'num:6', primary: i === 0 }));
      res.push({ label: 'Volume in litres (if cm)', value: out.Volume / 1000, fmt: 'num:6' });
      return { results: res };
    }
  });

  UC.add({
    id: 'triangle', cat: 'geometry', name: 'Triangle Solver', glyph: '△', popular: true,
    desc: 'Solve any triangle from SSS, SAS, ASA, AAS or SSA',
    keywords: 'triangle solver law of sines cosines angles sides sss sas asa aas ssa',
    inputs: [
      { id: 'mode', label: 'Known values', type: 'select', seg: true, options: [['sss', 'SSS'], ['sas', 'SAS'], ['asa', 'ASA'], ['aas', 'AAS'], ['ssa', 'SSA']], value: 'sas' },
      { id: 'a', label: 'Side a', type: 'number', value: 7, third: true, show: (v) => ['sss', 'sas', 'aas', 'ssa'].includes(v.mode) },
      { id: 'b', label: 'Side b', type: 'number', value: 9, third: true, show: (v) => ['sss', 'sas', 'ssa'].includes(v.mode) },
      { id: 'c', label: 'Side c', type: 'number', value: 10, third: true, show: (v) => ['sss', 'asa'].includes(v.mode) },
      { id: 'A', label: 'Angle A°', type: 'number', value: 40, third: true, show: (v) => ['aas', 'ssa', 'asa'].includes(v.mode) },
      { id: 'B', label: 'Angle B°', type: 'number', value: 60, third: true, show: (v) => ['asa', 'aas'].includes(v.mode) },
      { id: 'C', label: 'Angle C° (between a and b)', type: 'number', value: 55, third: true, show: (v) => v.mode === 'sas' }
    ],
    compute(v) {
      const d2r = PI / 180, r2d = 180 / PI;
      let a, b, c, A, B, C, note = '';
      const steps = [];
      switch (v.mode) {
        case 'sss': [a, b, c] = [v.a, v.b, v.c]; if (a + b <= c || a + c <= b || b + c <= a) UC.fail('Sides violate the triangle inequality.');
          A = Math.acos((b * b + c * c - a * a) / (2 * b * c)) * r2d; B = Math.acos((a * a + c * c - b * b) / (2 * a * c)) * r2d; C = 180 - A - B; steps.push(S.f('cos A = (b² + c² − a²) / 2bc')); break;
        case 'sas': a = v.a; b = v.b; C = v.C; c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(C * d2r)); A = Math.acos((b * b + c * c - a * a) / (2 * b * c)) * r2d; B = 180 - A - C; steps.push(S.f('c² = a² + b² − 2ab·cos C = ' + n(c * c))); break;
        case 'asa': A = v.A; B = v.B; c = v.c; C = 180 - A - B; if (C <= 0) UC.fail('Angles must sum to less than 180°.'); a = c * Math.sin(A * d2r) / Math.sin(C * d2r); b = c * Math.sin(B * d2r) / Math.sin(C * d2r); steps.push(S.f('a / sin A = c / sin C')); break;
        case 'aas': A = v.A; B = v.B; a = v.a; C = 180 - A - B; if (C <= 0) UC.fail('Angles must sum to less than 180°.'); b = a * Math.sin(B * d2r) / Math.sin(A * d2r); c = a * Math.sin(C * d2r) / Math.sin(A * d2r); steps.push(S.f('b = a·sin B / sin A')); break;
        case 'ssa': { a = v.a; b = v.b; A = v.A; const sB = b * Math.sin(A * d2r) / a; if (sB > 1) UC.fail('No triangle exists with these values.'); B = Math.asin(sB) * r2d; if (sB < 1 && b > a && A < 90) note = 'Ambiguous case: a second triangle exists with B = ' + n(180 - B, 4) + '°'; C = 180 - A - B; c = a * Math.sin(C * d2r) / Math.sin(A * d2r); steps.push(S.f('sin B = b·sin A / a = ' + n(sB))); break; }
      }
      const area = 0.5 * a * b * Math.sin(C * d2r), s = (a + b + c) / 2;
      const kind = (Math.abs(A - 90) < 1e-6 || Math.abs(B - 90) < 1e-6 || Math.abs(C - 90) < 1e-6 ? 'Right' : Math.max(A, B, C) > 90 ? 'Obtuse' : 'Acute') + ', ' + (Math.abs(a - b) < 1e-9 && Math.abs(b - c) < 1e-9 ? 'equilateral' : Math.abs(a - b) < 1e-9 || Math.abs(b - c) < 1e-9 || Math.abs(a - c) < 1e-9 ? 'isosceles' : 'scalene');
      const Px = [0, 0], Qx = [c, 0], Rx = [b * Math.cos(A * d2r), b * Math.sin(A * d2r)];
      const xs = [0, c, Rx[0]], ys = [0, 0, Rx[1]], minx = Math.min(...xs), w = Math.max(...xs) - minx, hh = Math.max(...ys), sc = Math.min(200 / w, 130 / hh);
      const P = (p) => (20 + (p[0] - minx) * sc) + ',' + (150 - p[1] * sc);
      const svg = svgWrap('<polygon points="' + [Px, Qx, Rx].map(P).join(' ') + '" fill="var(--glow)"/>' + [['A', Px], ['B', Qx], ['C', Rx]].map(([l, p]) => '<text x="' + P(p).split(',')[0] + '" y="' + (Number(P(p).split(',')[1]) + (l === 'C' ? -8 : 16)) + '" fill="var(--text)" stroke="none" font-size="13" text-anchor="middle">' + l + '</text>').join(''));
      return {
        results: [{ label: 'Area', value: area, fmt: 'num:6', primary: true, note: kind }, { label: 'Side a', value: a, fmt: 'num:6' }, { label: 'Side b', value: b, fmt: 'num:6' }, { label: 'Side c', value: c, fmt: 'num:6' }, { label: 'Angle A', value: A, fmt: 'num:4', note: '°' }, { label: 'Angle B', value: B, fmt: 'num:4', note: '°' }, { label: 'Angle C', value: C, fmt: 'num:4', note: '°' }, { label: 'Perimeter', value: 2 * s, fmt: 'num:6' }, { label: 'Height to c', value: 2 * area / c, fmt: 'num:6' }, { label: 'Inradius', value: area / s, fmt: 'num:6' }, { label: 'Circumradius', value: a / (2 * Math.sin(A * d2r)), fmt: 'num:6' }],
        html: svg, steps, note
      };
    }
  });

  UC.add({
    id: 'pythagorean', cat: 'geometry', name: 'Pythagorean Theorem', glyph: 'a²+b²',
    desc: 'Find the missing side of a right triangle',
    keywords: 'pythagorean theorem hypotenuse right triangle',
    inputs: [{ id: 'solve', label: 'Solve for', type: 'select', seg: true, options: [['c', 'Hypotenuse c'], ['a', 'Leg a']], value: 'c' }, { id: 'a', label: 'Leg a', type: 'number', value: 3, half: true, show: (v) => v.solve === 'c' }, { id: 'b', label: 'Leg b', type: 'number', value: 4, half: true }, { id: 'c', label: 'Hypotenuse c', type: 'number', value: 13, half: true, show: (v) => v.solve === 'a' }],
    compute(v) {
      if (v.solve === 'c') { const c = Math.hypot(v.a, v.b); return { results: [{ label: 'Hypotenuse c', value: c, fmt: 'num:8', primary: true }, { label: 'Angle A', value: Math.atan2(v.a, v.b) * 180 / PI, fmt: 'num:4', note: '°' }, { label: 'Area', value: v.a * v.b / 2, fmt: 'num:6' }], steps: [S.f('c = √(a² + b²) = √(' + n(v.a * v.a) + ' + ' + n(v.b * v.b) + ') = ' + n(c))] }; }
      if (v.c <= v.b) UC.fail('Hypotenuse must be the longest side.');
      const a = Math.sqrt(v.c * v.c - v.b * v.b);
      return { results: [{ label: 'Leg a', value: a, fmt: 'num:8', primary: true }], steps: [S.f('a = √(c² − b²) = ' + n(a))] };
    }
  });

  UC.add({
    id: 'distance', cat: 'geometry', name: 'Distance, Midpoint & Slope', glyph: 'd',
    desc: 'Two points: distance, midpoint, slope & line equation',
    keywords: 'distance formula midpoint slope line equation two points gradient',
    inputs: [{ id: 'x1', label: 'x₁', type: 'number', value: 2, half: true }, { id: 'y1', label: 'y₁', type: 'number', value: 3, half: true }, { id: 'x2', label: 'x₂', type: 'number', value: 8, half: true }, { id: 'y2', label: 'y₂', type: 'number', value: 11, half: true }, { id: 'z', label: 'Include z (3D)', type: 'toggle', value: false }, { id: 'z1', label: 'z₁', type: 'number', value: 0, half: true, show: (v) => v.z }, { id: 'z2', label: 'z₂', type: 'number', value: 5, half: true, show: (v) => v.z }],
    compute(v) {
      const dz = v.z ? v.z2 - v.z1 : 0, dx = v.x2 - v.x1, dy = v.y2 - v.y1, d = Math.hypot(dx, dy, dz), m = dy / dx, b = v.y1 - m * v.x1;
      return {
        results: [{ label: 'Distance', value: d, fmt: 'num:8', primary: true }, { label: 'Midpoint', value: '(' + n((v.x1 + v.x2) / 2) + ', ' + n((v.y1 + v.y2) / 2) + (v.z ? ', ' + n((v.z1 + v.z2) / 2) : '') + ')' }, { label: 'Slope', value: isFinite(m) ? m : 'undefined (vertical)', fmt: 'num:6' }, { label: 'Line equation', value: isFinite(m) ? 'y = ' + n(m) + 'x ' + (b < 0 ? '− ' : '+ ') + n(Math.abs(b)) : 'x = ' + v.x1 }, { label: 'Angle of inclination', value: Math.atan2(dy, dx) * 180 / PI, fmt: 'num:4', note: '°' }, { label: 'Perpendicular slope', value: -1 / m, fmt: 'num:6' }],
        charts: [{ type: 'scatter', title: 'Plot', labels: null, series: [{ label: 'Segment', data: [{ x: v.x1, y: v.y1 }, { x: v.x2, y: v.y2 }], showLine: true, radius: 6 }, { label: 'Midpoint', data: [{ x: (v.x1 + v.x2) / 2, y: (v.y1 + v.y2) / 2 }], color: UC.color(3), radius: 6 }], beginAtZero: false }],
        steps: [S.f('d = √((x₂−x₁)² + (y₂−y₁)²' + (v.z ? ' + (z₂−z₁)²' : '') + ') = √(' + n(dx * dx) + ' + ' + n(dy * dy) + (v.z ? ' + ' + n(dz * dz) : '') + ')')]
      };
    }
  });

  UC.add({
    id: 'circle-eq', cat: 'geometry', name: 'Circle Equation', glyph: '(x−h)²',
    desc: 'Center/radius ↔ general form, from 3 points',
    keywords: 'circle equation center radius general form three points',
    inputs: [{ id: 'pts', label: 'Three points on the circle (x,y per line)', type: 'textarea', rows: 3, value: '1, 1\n5, 3\n2, 6' }],
    compute(v) {
      const P = v.pts.split('\n').map(M.nums).filter((p) => p.length === 2); if (P.length < 3) UC.fail('Enter three points.');
      const [[x1, y1], [x2, y2], [x3, y3]] = P;
      const D = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)); if (Math.abs(D) < 1e-12) UC.fail('Points are collinear.');
      const s1 = x1 * x1 + y1 * y1, s2 = x2 * x2 + y2 * y2, s3 = x3 * x3 + y3 * y3;
      const h = (s1 * (y2 - y3) + s2 * (y3 - y1) + s3 * (y1 - y2)) / D, k = (s1 * (x3 - x2) + s2 * (x1 - x3) + s3 * (x2 - x1)) / D, r = Math.hypot(x1 - h, y1 - k);
      const circ = M.range(73, (i) => ({ x: h + r * Math.cos(i * PI / 36), y: k + r * Math.sin(i * PI / 36) }));
      return { results: [{ label: 'Standard form', value: '(x − ' + n(h, 4) + ')² + (y − ' + n(k, 4) + ')² = ' + n(r * r, 4), primary: true }, { label: 'Center', value: '(' + n(h) + ', ' + n(k) + ')' }, { label: 'Radius', value: r, fmt: 'num:6' }, { label: 'General form', value: 'x² + y² ' + (-2 * h < 0 ? '− ' : '+ ') + n(Math.abs(2 * h), 4) + 'x ' + (-2 * k < 0 ? '− ' : '+ ') + n(Math.abs(2 * k), 4) + 'y ' + (h * h + k * k - r * r < 0 ? '− ' : '+ ') + n(Math.abs(h * h + k * k - r * r), 4) + ' = 0' }], charts: [{ type: 'scatter', title: 'Circle', labels: null, series: [{ label: 'Circle', data: circ, showLine: true, radius: 0 }, { label: 'Points', data: P.map(([x, y]) => ({ x, y })), color: UC.color(3), radius: 6 }], beginAtZero: false, options: { aspectRatio: 1 } }] };
    }
  });

  UC.add({
    id: 'polygon-area', cat: 'geometry', name: 'Polygon Area (Shoelace)', glyph: '⬠', charts: true,
    desc: 'Area & perimeter from vertex coordinates',
    keywords: 'polygon area shoelace coordinates vertices irregular land plot',
    inputs: [{ id: 'pts', label: 'Vertices in order (x,y per line)', type: 'textarea', rows: 6, value: '0, 0\n6, 0\n8, 4\n4, 7\n-1, 4' }],
    compute(v) {
      const P = v.pts.split('\n').map(M.nums).filter((p) => p.length >= 2); if (P.length < 3) UC.fail('Need at least 3 vertices.');
      let A = 0, per = 0, cx = 0, cy = 0;
      P.forEach((p, i) => { const q = P[(i + 1) % P.length], cr = p[0] * q[1] - q[0] * p[1]; A += cr; cx += (p[0] + q[0]) * cr; cy += (p[1] + q[1]) * cr; per += Math.hypot(q[0] - p[0], q[1] - p[1]); });
      A /= 2; cx /= 6 * A; cy /= 6 * A;
      return { results: [{ label: 'Area', value: Math.abs(A), fmt: 'num:6', primary: true }, { label: 'Perimeter', value: per, fmt: 'num:6' }, { label: 'Centroid', value: '(' + n(cx, 4) + ', ' + n(cy, 4) + ')' }, { label: 'Orientation', value: A > 0 ? 'Counter-clockwise' : 'Clockwise' }], charts: [{ type: 'scatter', title: 'Polygon', labels: null, series: [{ label: 'Edges', data: P.concat([P[0]]).map(([x, y]) => ({ x, y })), showLine: true, radius: 4, fill: true }, { label: 'Centroid', data: [{ x: cx, y: cy }], color: UC.color(3), radius: 6 }], beginAtZero: false }], steps: [S.f('A = ½ |Σ (xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)|')] };
    }
  });

  UC.add({
    id: 'trig', cat: 'geometry', name: 'Trigonometry Values', glyph: 'sin', charts: true,
    desc: 'All six trig functions for any angle, unit circle',
    keywords: 'trigonometry sin cos tan sec csc cot unit circle angle radians degrees',
    inputs: [{ id: 'ang', label: 'Angle', type: 'number', value: 30, slider: [-360, 360, 1] }, { id: 'unit', label: 'Unit', type: 'select', seg: true, options: [['deg', 'Degrees'], ['rad', 'Radians'], ['grad', 'Gradians']], value: 'deg' }],
    compute(v) {
      const r = v.unit === 'deg' ? v.ang * PI / 180 : v.unit === 'grad' ? v.ang * PI / 200 : v.ang;
      const s = Math.sin(r), c = Math.cos(r), z = (x) => (Math.abs(x) < 1e-15 ? 0 : x), t = Math.abs(c) < 1e-15 ? Infinity : s / c;
      const deg = r * 180 / PI, ref = ((deg % 360) + 360) % 360;
      const xs = M.range(181, (i) => i * 2);
      return {
        results: [{ label: 'sin', value: z(s), fmt: 'num:10', primary: true }, { label: 'cos', value: z(c), fmt: 'num:10' }, { label: 'tan', value: z(t), fmt: 'num:10' }, { label: 'csc', value: 1 / z(s), fmt: 'num:10' }, { label: 'sec', value: 1 / z(c), fmt: 'num:10' }, { label: 'cot', value: Math.abs(s) < 1e-15 ? Infinity : c / s, fmt: 'num:10' }, { label: 'Radians', value: r, fmt: 'num:10', note: n(r / PI, 6) + 'π' }, { label: 'Degrees', value: deg, fmt: 'num:8' }, { label: 'Quadrant', value: ref === 0 || ref === 90 || ref === 180 || ref === 270 ? 'On an axis' : ['I', 'II', 'III', 'IV'][Math.floor(ref / 90)] }],
        html: svgWrap('<circle cx="120" cy="85" r="70" stroke="var(--border-2)"/><line x1="40" y1="85" x2="200" y2="85" stroke="var(--border-2)"/><line x1="120" y1="10" x2="120" y2="160" stroke="var(--border-2)"/><line x1="120" y1="85" x2="' + (120 + 70 * c) + '" y2="' + (85 - 70 * s) + '"/><line x1="' + (120 + 70 * c) + '" y1="85" x2="' + (120 + 70 * c) + '" y2="' + (85 - 70 * s) + '" stroke="var(--good)" stroke-dasharray="3 3"/><line x1="120" y1="85" x2="' + (120 + 70 * c) + '" y2="85" stroke="#6F9BF2" stroke-dasharray="3 3"/><circle cx="' + (120 + 70 * c) + '" cy="' + (85 - 70 * s) + '" r="4" fill="var(--gold)"/>'),
        charts: [{ type: 'line', title: 'sin & cos over one turn', wide: true, xLinear: true, xTitle: 'degrees', labels: null, series: [{ label: 'sin', data: xs.map((x) => ({ x, y: Math.sin(x * PI / 180) })) }, { label: 'cos', data: xs.map((x) => ({ x, y: Math.cos(x * PI / 180) })), color: UC.color(2) }, { label: 'Your angle', type: 'scatter', data: [{ x: ref, y: Math.sin(ref * PI / 180) }, { x: ref, y: Math.cos(ref * PI / 180) }], color: UC.color(3), radius: 6 }], beginAtZero: false }]
      };
    }
  });

  UC.add({
    id: 'angle-convert', cat: 'geometry', name: 'Angle & Slope Converter', glyph: '∠',
    desc: 'Degrees, DMS, radians, grade %, ratio',
    keywords: 'angle convert degrees minutes seconds dms radians slope grade percent pitch',
    inputs: [{ id: 'deg', label: 'Angle in decimal degrees', type: 'number', value: 12.5 }],
    compute(v) {
      const d = Math.floor(Math.abs(v.deg)), mm = (Math.abs(v.deg) - d) * 60, m = Math.floor(mm), s = (mm - m) * 60, t = Math.tan(v.deg * PI / 180);
      return { results: [{ label: 'DMS', value: (v.deg < 0 ? '−' : '') + d + '° ' + m + '′ ' + n(s, 3) + '″', primary: true }, { label: 'Radians', value: v.deg * PI / 180, fmt: 'num:8' }, { label: 'Grade (slope %)', value: t * 100, fmt: 'pct:3' }, { label: 'Rise : run', value: '1 : ' + n(1 / t, 3) }, { label: 'Roof pitch', value: n(t * 12, 2) + ' / 12' }, { label: 'Gradians', value: v.deg * 10 / 9, fmt: 'num:6' }] };
    }
  });
})(window.UC);
