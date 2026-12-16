(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const n = (x, d) => F.sig(x, d || 6);
  const g0 = 9.80665, G = 6.6743e-11, c = 299792458, h = 6.62607015e-34, kE = 8.9875517923e9;

  UC.add({
    id: 'projectile', cat: 'physics', name: 'Projectile Motion', glyph: '⤴', popular: true, charts: true,
    desc: 'Range, max height, flight time & trajectory plot',
    keywords: 'projectile motion trajectory launch angle range height physics kinematics',
    inputs: [
      { id: 'v', label: 'Launch speed', type: 'number', suf: 'm/s', value: 25, slider: [1, 200, 0.5] },
      { id: 'a', label: 'Launch angle', type: 'number', suf: '°', value: 45, slider: [0, 90, 0.5] },
      { id: 'y0', label: 'Launch height', type: 'number', suf: 'm', value: 0, half: true },
      { id: 'g', label: 'Gravity', type: 'select', options: [[9.80665, 'Earth 9.81'], [1.62, 'Moon 1.62'], [3.72, 'Mars 3.72'], [24.79, 'Jupiter 24.79'], [8.87, 'Venus 8.87']], value: 9.80665, half: true }
    ],
    compute(v) {
      const th = v.a * Math.PI / 180, vx = v.v * Math.cos(th), vy = v.v * Math.sin(th), g = v.g;
      const T = (vy + Math.sqrt(vy * vy + 2 * g * v.y0)) / g, R = vx * T, H = v.y0 + vy * vy / (2 * g), tH = vy / g;
      const pts = M.range(101, (i) => { const t = T * i / 100; return { x: vx * t, y: Math.max(0, v.y0 + vy * t - g * t * t / 2) }; });
      const comp = [15, 30, 45, 60, 75].map((deg) => { const t2 = deg * Math.PI / 180, ux = v.v * Math.cos(t2), uy = v.v * Math.sin(t2), TT = (uy + Math.sqrt(uy * uy + 2 * g * v.y0)) / g; return { deg, data: M.range(61, (i) => { const t = TT * i / 60; return { x: ux * t, y: Math.max(0, v.y0 + uy * t - g * t * t / 2) }; }) }; });
      const impact = Math.hypot(vx, vy - g * T);
      return {
        results: [{ label: 'Range', value: R, fmt: 'num:3', primary: true, note: 'metres' }, { label: 'Max height', value: H, fmt: 'num:3', note: 'm at t = ' + n(tH, 4) + ' s' }, { label: 'Time of flight', value: T, fmt: 'num:3', note: 's' }, { label: 'Impact speed', value: impact, fmt: 'num:3', note: 'm/s' }, { label: 'Horizontal velocity', value: vx, fmt: 'num:3' }, { label: 'Initial vertical velocity', value: vy, fmt: 'num:3' }],
        charts: [{ type: 'line', title: 'Trajectory', wide: true, xLinear: true, xTitle: 'Distance (m)', yTitle: 'Height (m)', labels: null, series: [{ label: v.a + '° (yours)', data: pts, fill: true, width: 3 }].concat(comp.filter((x) => x.deg !== v.a).map((x, i) => ({ label: x.deg + '°', data: x.data, color: UC.color(i + 2), dashed: true, width: 1.2 }))), height: 340 }],
        steps: [S.f('vₓ = v·cos θ = ' + n(vx) + ' m/s,  v_y = v·sin θ = ' + n(vy) + ' m/s'), S.f('T = (v_y + √(v_y² + 2g·y₀)) / g = ' + n(T) + ' s'), S.f('R = vₓ·T = ' + n(R) + ' m'), S.f('H = y₀ + v_y² / 2g = ' + n(H) + ' m')]
      };
    }
  });

  UC.add({
    id: 'kinematics', cat: 'physics', name: 'Kinematics (SUVAT) Solver', glyph: 'suvat',
    desc: 'Solve uniformly accelerated motion from any 3 values',
    keywords: 'suvat kinematics equations of motion velocity acceleration displacement time',
    inputs: ['s', 'u', 'v', 'a', 't'].map((k) => ({ id: k, label: { s: 's — displacement (m)', u: 'u — initial velocity (m/s)', v: 'v — final velocity (m/s)', a: 'a — acceleration (m/s²)', t: 't — time (s)' }[k], type: 'number', value: { s: '', u: 0, v: 30, a: 3, t: '' }[k], optional: true, half: k !== 't' })).concat([{ type: 'info', html: 'Fill in any <b>three</b> values and leave the others empty.' }]),
    compute(v) {
      const k = ['s', 'u', 'v', 'a', 't'], known = k.filter((x) => !isNaN(v[x]));
      if (known.length < 3) UC.fail('Enter at least three of s, u, v, a, t.');
      let { s, u, v: w, a, t } = v; const has = (x) => !isNaN(v[x]);
      for (let it = 0; it < 4; it++) {
        if (isNaN(w) && !isNaN(u) && !isNaN(a) && !isNaN(t)) w = u + a * t;
        if (isNaN(u) && !isNaN(w) && !isNaN(a) && !isNaN(t)) u = w - a * t;
        if (isNaN(a) && !isNaN(u) && !isNaN(w) && !isNaN(t)) a = (w - u) / t;
        if (isNaN(t) && !isNaN(u) && !isNaN(w) && !isNaN(a) && a) t = (w - u) / a;
        if (isNaN(s) && !isNaN(u) && !isNaN(w) && !isNaN(t)) s = (u + w) / 2 * t;
        if (isNaN(t) && !isNaN(s) && !isNaN(u) && !isNaN(w) && u + w) t = 2 * s / (u + w);
        if (isNaN(w) && !isNaN(u) && !isNaN(a) && !isNaN(s)) w = Math.sqrt(Math.max(0, u * u + 2 * a * s));
        if (isNaN(u) && !isNaN(w) && !isNaN(a) && !isNaN(s)) u = Math.sqrt(Math.max(0, w * w - 2 * a * s));
        if (isNaN(a) && !isNaN(u) && !isNaN(w) && !isNaN(s) && s) a = (w * w - u * u) / (2 * s);
        if (isNaN(a) && !isNaN(s) && !isNaN(u) && !isNaN(t) && t) a = 2 * (s - u * t) / (t * t);
        if (isNaN(u) && !isNaN(s) && !isNaN(a) && !isNaN(t) && t) u = (s - a * t * t / 2) / t;
        if (isNaN(t) && !isNaN(s) && !isNaN(u) && !isNaN(a)) { t = a ? (-u + Math.sqrt(u * u + 2 * a * s)) / a : s / u; }
      }
      const lbl = { s: 'Displacement s', u: 'Initial velocity u', v: 'Final velocity v', a: 'Acceleration a', t: 'Time t' };
      const vals = { s, u, v: w, a, t }, unit = { s: 'm', u: 'm/s', v: 'm/s', a: 'm/s²', t: 's' };
      const solved = k.filter((x) => !has(x));
      return { results: solved.map((x, i) => ({ label: lbl[x], value: vals[x], fmt: 'num:6', note: unit[x], primary: i === 0 })).concat(known.map((x) => ({ label: lbl[x] + ' (given)', value: vals[x], fmt: 'num:6', note: unit[x] }))), steps: [S.f('v = u + at'), S.f('s = ut + ½at²'), S.f('v² = u² + 2as'), S.f('s = (u + v)t / 2')] };
    }
  });

  UC.add({
    id: 'free-fall', cat: 'physics', name: 'Free Fall', glyph: '↓g', charts: true,
    desc: 'Fall time, impact speed — with or without air drag',
    keywords: 'free fall drop height gravity terminal velocity drag',
    inputs: [{ id: 'h', label: 'Height', type: 'number', suf: 'm', value: 100 }, { id: 'drag', label: 'Include air resistance', type: 'toggle', value: true }, { id: 'm', label: 'Mass', type: 'number', suf: 'kg', value: 80, half: true, show: (v) => v.drag }, { id: 'cda', label: 'Drag area Cd·A', type: 'number', suf: 'm²', value: 0.7, half: true, show: (v) => v.drag }],
    compute(v) {
      const t0 = Math.sqrt(2 * v.h / g0), v0 = g0 * t0;
      const rho = 1.225, k = v.drag ? 0.5 * rho * v.cda / v.m : 0, vt = k ? Math.sqrt(g0 / k) : Infinity;
      let y = 0, vel = 0, t = 0; const dt = 0.005, ptsV = [], ptsF = [];
      while (y < v.h && t < 1e4) { const acc = g0 - k * vel * vel; vel += acc * dt; y += vel * dt; t += dt; if (Math.round(t / dt) % 20 === 0) { ptsV.push({ x: t, y: vel }); ptsF.push({ x: t, y: Math.min(g0 * t, v0) }); } }
      return {
        results: [{ label: 'Fall time', value: k ? t : t0, fmt: 'num:3', primary: true, note: 'seconds' }, { label: 'Impact speed', value: k ? vel : v0, fmt: 'num:3', note: 'm/s · ' + F.num((k ? vel : v0) * 3.6, 1) + ' km/h' }, { label: 'Vacuum fall time', value: t0, fmt: 'num:3' }, { label: 'Vacuum impact speed', value: v0, fmt: 'num:3' }, k ? { label: 'Terminal velocity', value: vt, fmt: 'num:2', note: 'm/s' } : null].filter(Boolean),
        charts: [{ type: 'line', title: 'Speed during the fall', wide: true, xLinear: true, xTitle: 'time (s)', labels: null, series: [{ label: k ? 'With drag' : 'Speed', data: ptsV }].concat(k ? [{ label: 'Vacuum', data: ptsF, dashed: true, color: UC.color(2) }] : []) }],
        steps: [S.f('t = √(2h/g) = ' + n(t0)), k ? S.f('With drag: m·dv/dt = mg − ½ρCdA·v² (integrated numerically)') : null]
      };
    }
  });

  UC.add({
    id: 'energy', cat: 'physics', name: 'Kinetic & Potential Energy', glyph: 'E',
    desc: 'KE, gravitational PE, spring PE and work',
    keywords: 'kinetic energy potential energy mechanical work joules spring',
    inputs: [{ id: 'm', label: 'Mass', type: 'number', suf: 'kg', value: 1200, half: true }, { id: 'v', label: 'Velocity', type: 'number', suf: 'm/s', value: 27.8, half: true }, { id: 'h', label: 'Height', type: 'number', suf: 'm', value: 10, half: true }, { id: 'k', label: 'Spring constant (optional)', type: 'number', suf: 'N/m', value: '', half: true, optional: true }, { id: 'x', label: 'Spring stretch', type: 'number', suf: 'm', value: 0.1, show: (v) => !isNaN(v.k) }],
    compute(v) {
      const ke = 0.5 * v.m * v.v * v.v, pe = v.m * g0 * v.h, se = isNaN(v.k) ? 0 : 0.5 * v.k * v.x * v.x;
      return { results: [{ label: 'Kinetic energy', value: ke, fmt: 'sig:6', primary: true, note: 'J · ' + n(ke / 3.6e6, 4) + ' kWh' }, { label: 'Potential energy', value: pe, fmt: 'sig:6', note: 'J' }, se ? { label: 'Spring energy', value: se, fmt: 'sig:6', note: 'J' } : null, { label: 'Total mechanical', value: ke + pe + se, fmt: 'sig:6', note: 'J' }, { label: 'Equivalent drop height', value: v.v * v.v / (2 * g0), fmt: 'num:2', note: 'm for the same KE' }].filter(Boolean), steps: [S.f('KE = ½mv² = ½ × ' + v.m + ' × ' + v.v + '²'), S.f('PE = mgh = ' + v.m + ' × 9.81 × ' + v.h)] };
    }
  });

  UC.add({
    id: 'newton', cat: 'physics', name: 'Force, Mass & Acceleration', glyph: 'F=ma',
    desc: 'Newton’s second law, weight and momentum',
    keywords: 'force mass acceleration newton second law weight momentum impulse',
    inputs: [{ id: 'solve', label: 'Solve for', type: 'select', seg: true, options: [['F', 'Force'], ['m', 'Mass'], ['a', 'Acceleration']], value: 'F' }, { id: 'F', label: 'Force', type: 'number', suf: 'N', value: 500, show: (v) => v.solve !== 'F' }, { id: 'm', label: 'Mass', type: 'number', suf: 'kg', value: 70, show: (v) => v.solve !== 'm' }, { id: 'a', label: 'Acceleration', type: 'number', suf: 'm/s²', value: 3, show: (v) => v.solve !== 'a' }],
    compute(v) {
      const r = v.solve === 'F' ? v.m * v.a : v.solve === 'm' ? v.F / v.a : v.F / v.m;
      const u = { F: 'N', m: 'kg', a: 'm/s²' }[v.solve];
      const mass = v.solve === 'm' ? r : v.m;
      return { results: [{ label: { F: 'Force', m: 'Mass', a: 'Acceleration' }[v.solve], value: r, fmt: 'sig:8', primary: true, note: u }, { label: 'Weight on Earth', value: mass * g0, fmt: 'num:2', note: 'N' }, { label: 'In g-forces', value: (v.solve === 'a' ? r : v.a) / g0, fmt: 'num:3' }, { label: 'Force in lbf', value: (v.solve === 'F' ? r : v.F) / 4.4482216, fmt: 'num:3' }] };
    }
  });

  UC.add({
    id: 'gravity', cat: 'physics', name: 'Gravitational Force & Orbits', glyph: 'Gm₁m₂', charts: true,
    desc: 'Newtonian gravity, escape velocity & orbital period',
    keywords: 'gravitational force newton universal gravitation escape velocity orbital period satellite kepler',
    inputs: [
      { id: 'body', label: 'Central body', type: 'select', options: [['earth', 'Earth'], ['moon', 'Moon'], ['mars', 'Mars'], ['jupiter', 'Jupiter'], ['sun', 'Sun'], ['custom', 'Custom']], value: 'earth' },
      { id: 'M', label: 'Mass of body', type: 'number', suf: 'kg', value: 5.972e24, show: (v) => v.body === 'custom' },
      { id: 'R', label: 'Radius of body', type: 'number', suf: 'm', value: 6.371e6, show: (v) => v.body === 'custom' },
      { id: 'alt', label: 'Orbit altitude', type: 'number', suf: 'km', value: 400 },
      { id: 'm', label: 'Satellite mass', type: 'number', suf: 'kg', value: 420000 }
    ],
    compute(v) {
      const B = { earth: [5.9722e24, 6.371e6], moon: [7.342e22, 1.7374e6], mars: [6.4171e23, 3.3895e6], jupiter: [1.89813e27, 6.9911e7], sun: [1.98847e30, 6.957e8], custom: [v.M, v.R] }[v.body];
      const [Mb, Rb] = B, r = Rb + v.alt * 1000, mu = G * Mb;
      const Fg = mu * v.m / (r * r), vo = Math.sqrt(mu / r), T = 2 * Math.PI * Math.sqrt(r ** 3 / mu), ve = Math.sqrt(2 * mu / Rb), gs = mu / (Rb * Rb);
      const alts = M.range(50, (i) => (i + 1) * Math.max(v.alt, 1000) * 2 / 50);
      return {
        results: [{ label: 'Orbital period', value: F.duration(T), primary: true, note: n(T / 60, 5) + ' minutes' }, { label: 'Orbital speed', value: vo, fmt: 'num:1', note: 'm/s · ' + F.num(vo * 3.6, 0) + ' km/h' }, { label: 'Gravitational force', value: Fg, fmt: 'sig:5', note: 'N' }, { label: 'g at altitude', value: mu / (r * r), fmt: 'num:3', note: 'm/s²' }, { label: 'Surface gravity', value: gs, fmt: 'num:3', note: 'm/s²' }, { label: 'Escape velocity (surface)', value: ve / 1000, fmt: 'num:3', note: 'km/s' }, { label: 'Geostationary-type altitude', value: (Math.cbrt(mu * (86164.1 / (2 * Math.PI)) ** 2) - Rb) / 1000, fmt: 'num:0', note: 'km (for 1 sidereal-day period)' }],
        charts: [{ type: 'line', title: 'Orbital period vs altitude', wide: true, xLinear: true, xTitle: 'Altitude (km)', yTitle: 'Period (hours)', labels: null, series: [{ label: 'Period (h)', data: alts.map((a) => ({ x: a, y: 2 * Math.PI * Math.sqrt((Rb + a * 1000) ** 3 / mu) / 3600 })) }, { label: 'You', type: 'scatter', data: [{ x: v.alt, y: T / 3600 }], color: UC.color(3), radius: 6 }] }],
        steps: [S.f('F = G·M·m / r²'), S.f('v = √(GM/r)'), S.f('T = 2π√(r³/GM)'), S.f('v_esc = √(2GM/R)')]
      };
    }
  });

  UC.add({
    id: 'pendulum', cat: 'physics', name: 'Pendulum Period', glyph: 'T=2π', charts: true,
    desc: 'Simple pendulum period with large-angle correction',
    keywords: 'pendulum period frequency length simple harmonic',
    inputs: [{ id: 'L', label: 'Length', type: 'number', suf: 'm', value: 1, slider: [0.05, 20, 0.05] }, { id: 'amp', label: 'Amplitude', type: 'number', suf: '°', value: 20, half: true }, { id: 'g', label: 'g', type: 'number', suf: 'm/s²', value: 9.80665, half: true }],
    compute(v) {
      const T0 = 2 * Math.PI * Math.sqrt(v.L / v.g), th = v.amp * Math.PI / 180;
      let a = 1, b = Math.cos(th / 2); for (let i = 0; i < 20; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
      const T = T0 / a;
      const ls = M.range(40, (i) => (i + 1) * 0.1 * Math.max(1, v.L / 2));
      return { results: [{ label: 'Period (exact)', value: T, fmt: 'num:5', primary: true, note: 'seconds' }, { label: 'Small-angle period', value: T0, fmt: 'num:5' }, { label: 'Frequency', value: 1 / T, fmt: 'num:5', note: 'Hz' }, { label: 'Max speed', value: Math.sqrt(2 * v.g * v.L * (1 - Math.cos(th))), fmt: 'num:4', note: 'm/s' }], charts: [{ type: 'line', title: 'Period vs length', xLinear: true, xTitle: 'Length (m)', labels: null, series: [{ label: 'T (s)', data: ls.map((L) => ({ x: L, y: 2 * Math.PI * Math.sqrt(L / v.g) })) }] }], steps: [S.f('T₀ = 2π√(L/g)'), S.f('T = T₀ / AGM(1, cos(θ₀/2))  (exact for any amplitude)')] };
    }
  });

  UC.add({
    id: 'wave', cat: 'physics', name: 'Wave & Photon Calculator', glyph: 'λ',
    desc: 'v = fλ, photon energy and EM spectrum band',
    keywords: 'wave frequency wavelength speed photon energy electromagnetic spectrum light',
    inputs: [{ id: 'mode', label: 'Given', type: 'select', seg: true, options: [['f', 'Frequency'], ['l', 'Wavelength']], value: 'l' }, { id: 'f', label: 'Frequency', type: 'number', suf: 'Hz', value: 5e14, show: (v) => v.mode === 'f' }, { id: 'l', label: 'Wavelength', type: 'number', suf: 'nm', value: 550, show: (v) => v.mode === 'l' }, { id: 'vel', label: 'Wave speed', type: 'number', suf: 'm/s', value: c }],
    compute(v) {
      const lam = v.mode === 'l' ? v.l * 1e-9 : v.vel / v.f, f = v.vel / lam, E = h * f;
      const band = lam > 1e-1 ? 'Radio' : lam > 1e-3 ? 'Microwave' : lam > 7e-7 ? 'Infrared' : lam > 3.8e-7 ? 'Visible light' : lam > 1e-8 ? 'Ultraviolet' : lam > 1e-11 ? 'X-ray' : 'Gamma ray';
      return { results: [{ label: v.mode === 'l' ? 'Frequency' : 'Wavelength', value: v.mode === 'l' ? n(f) + ' Hz' : n(lam * 1e9) + ' nm', primary: true, note: band }, { label: 'Period', value: 1 / f, fmt: 'sci' }, { label: 'Photon energy', value: E, fmt: 'sci', note: 'J · ' + n(E / 1.602176634e-19) + ' eV' }, { label: 'Wavenumber', value: 1 / (lam * 100), fmt: 'sig:6', note: 'cm⁻¹' }] };
    }
  });

  UC.add({
    id: 'doppler', cat: 'physics', name: 'Doppler Effect', glyph: 'Δf',
    desc: 'Observed frequency for moving source/observer',
    keywords: 'doppler effect frequency shift sound siren',
    inputs: [{ id: 'f', label: 'Source frequency', type: 'number', suf: 'Hz', value: 700 }, { id: 'vs', label: 'Source speed toward observer', type: 'number', suf: 'm/s', value: 30, half: true }, { id: 'vo', label: 'Observer speed toward source', type: 'number', suf: 'm/s', value: 0, half: true }, { id: 'c', label: 'Wave speed', type: 'number', suf: 'm/s', value: 343 }],
    compute(v) {
      const app = v.f * (v.c + v.vo) / (v.c - v.vs), rec = v.f * (v.c - v.vo) / (v.c + v.vs);
      return { results: [{ label: 'Approaching', value: app, fmt: 'num:2', primary: true, note: 'Hz' }, { label: 'Receding', value: rec, fmt: 'num:2', note: 'Hz' }, { label: 'Shift', value: app - v.f, fmt: 'num:2', note: 'Hz' }], steps: [S.f('f′ = f (c + v_o) / (c − v_s)')] };
    }
  });

  UC.add({
    id: 'relativity', cat: 'physics', name: 'Special Relativity', glyph: 'γ', charts: true,
    desc: 'Lorentz factor, time dilation, length contraction, E = mc²',
    keywords: 'relativity einstein lorentz factor time dilation length contraction e=mc2 speed of light',
    inputs: [{ id: 'b', label: 'Speed', type: 'number', suf: '% of c', value: 90, slider: [0, 99.999, 0.01] }, { id: 't', label: 'Proper time elapsed', type: 'number', suf: 'years', value: 1, half: true }, { id: 'm', label: 'Rest mass', type: 'number', suf: 'kg', value: 1, half: true }],
    compute(v) {
      const beta = v.b / 100; if (beta >= 1) UC.fail('Speed must be below c.');
      const gam = 1 / Math.sqrt(1 - beta * beta);
      const bs = M.range(100, (i) => i * 0.99 / 99 + 0.0);
      return { results: [{ label: 'Lorentz factor γ', value: gam, fmt: 'num:6', primary: true }, { label: 'Observer time', value: v.t * gam, fmt: 'num:5', note: 'years pass for a stationary observer' }, { label: 'Length contraction', value: 1 / gam * 100, fmt: 'pct:3', note: 'of rest length' }, { label: 'Rest energy mc²', value: v.m * c * c, fmt: 'sci', note: 'J' }, { label: 'Kinetic energy', value: (gam - 1) * v.m * c * c, fmt: 'sci', note: 'J' }, { label: 'Momentum', value: gam * v.m * beta * c, fmt: 'sci', note: 'kg·m/s' }], charts: [{ type: 'line', title: 'γ vs speed', xLinear: true, xTitle: 'v / c', labels: null, series: [{ label: 'γ', data: bs.map((x) => ({ x, y: 1 / Math.sqrt(1 - x * x) })) }, { label: 'You', type: 'scatter', data: [{ x: beta, y: Math.min(gam, 7.1) }], color: UC.color(3), radius: 6 }], options: { scales: { y: { max: 7.5 } } } }], steps: [S.f('γ = 1 / √(1 − v²/c²)')] };
    }
  });

  UC.add({
    id: 'optics', cat: 'physics', name: 'Lens & Mirror Equation', glyph: '1/f',
    desc: 'Thin-lens image distance and magnification',
    keywords: 'lens equation mirror focal length image distance magnification optics',
    inputs: [{ id: 'f', label: 'Focal length (− for diverging)', type: 'number', suf: 'cm', value: 10, half: true }, { id: 'do', label: 'Object distance', type: 'number', suf: 'cm', value: 25, half: true }, { id: 'ho', label: 'Object height', type: 'number', suf: 'cm', value: 4 }],
    compute(v) {
      const di = 1 / (1 / v.f - 1 / v.do), m = -di / v.do;
      return { results: [{ label: 'Image distance', value: di, fmt: 'num:4', primary: true, note: di > 0 ? 'real image (opposite side)' : 'virtual image (same side)' }, { label: 'Magnification', value: m, fmt: 'num:4', note: (Math.abs(m) > 1 ? 'enlarged' : 'reduced') + ', ' + (m < 0 ? 'inverted' : 'upright') }, { label: 'Image height', value: m * v.ho, fmt: 'num:4', note: 'cm' }, { label: 'Lens power', value: 100 / v.f, fmt: 'num:3', note: 'diopters' }], steps: [S.f('1/f = 1/dₒ + 1/dᵢ'), S.f('m = −dᵢ / dₒ')] };
    }
  });

  UC.add({
    id: 'snell', cat: 'physics', name: 'Snell’s Law (Refraction)', glyph: 'n₁n₂',
    desc: 'Refraction angle and critical angle',
    keywords: 'snell law refraction index critical angle total internal reflection',
    inputs: [{ id: 'n1', label: 'n₁ (incident medium)', type: 'number', value: 1.0003, half: true }, { id: 'n2', label: 'n₂ (refracting medium)', type: 'number', value: 1.333, half: true }, { id: 't1', label: 'Angle of incidence', type: 'number', suf: '°', value: 35 }],
    compute(v) {
      const s = v.n1 / v.n2 * Math.sin(v.t1 * Math.PI / 180), crit = v.n1 > v.n2 ? Math.asin(v.n2 / v.n1) * 180 / Math.PI : NaN;
      return { results: [{ label: 'Refraction angle', value: Math.abs(s) > 1 ? 'Total internal reflection' : n(Math.asin(s) * 180 / Math.PI) + '°', primary: true }, { label: 'Critical angle', value: isNaN(crit) ? 'n/a (n₁ < n₂)' : n(crit) + '°' }, { label: 'Light speed in medium 2', value: c / v.n2, fmt: 'sig:6', note: 'm/s' }], steps: [S.f('n₁ sin θ₁ = n₂ sin θ₂')] };
    }
  });

  UC.add({
    id: 'heat', cat: 'physics', name: 'Heat Energy (q = mcΔT)', glyph: 'q',
    desc: 'Energy to heat a substance, incl. phase change',
    keywords: 'heat energy specific heat capacity temperature change q mc delta t latent',
    inputs: [{ id: 'sub', label: 'Substance', type: 'select', options: [[4186, 'Water (4186 J/kg·K)'], [2090, 'Ice (2090)'], [897, 'Aluminium (897)'], [385, 'Copper (385)'], [449, 'Iron (449)'], [129, 'Gold (129)'], [840, 'Glass (840)'], [1005, 'Air (1005)'], [2400, 'Ethanol (2400)'], [0, 'Custom']], value: 4186 }, { id: 'cc', label: 'Specific heat', type: 'number', suf: 'J/kg·K', value: 1000, show: (v) => v.sub === 0 }, { id: 'm', label: 'Mass', type: 'number', suf: 'kg', value: 2, half: true }, { id: 'dt', label: 'Temperature change', type: 'number', suf: '°C', value: 80, half: true }, { id: 'kw', label: 'Heater power (optional)', type: 'number', suf: 'W', value: 2000, optional: true }],
    compute(v) {
      const cc = v.sub || v.cc, q = v.m * cc * v.dt;
      return { results: [{ label: 'Heat energy', value: q / 1000, fmt: 'num:3', primary: true, note: 'kJ · ' + n(q / 4184) + ' kcal · ' + n(q / 3.6e6, 4) + ' kWh' }, isNaN(v.kw) ? null : { label: 'Time with heater', value: F.duration(q / v.kw), note: 'at 100% efficiency' }].filter(Boolean), steps: [S.f('q = m·c·ΔT = ' + v.m + ' × ' + cc + ' × ' + v.dt + ' = ' + n(q) + ' J')] };
    }
  });

  UC.add({
    id: 'coulomb', cat: 'physics', name: 'Coulomb’s Law', glyph: 'kq₁q₂',
    desc: 'Electrostatic force and field between charges',
    keywords: 'coulomb law electric force charge field electrostatics',
    inputs: [{ id: 'q1', label: 'Charge q₁', type: 'number', suf: 'µC', value: 3, half: true }, { id: 'q2', label: 'Charge q₂', type: 'number', suf: 'µC', value: -5, half: true }, { id: 'r', label: 'Distance', type: 'number', suf: 'm', value: 0.2 }],
    compute(v) {
      const Fz = kE * v.q1 * 1e-6 * v.q2 * 1e-6 / (v.r * v.r);
      return { results: [{ label: 'Force', value: Math.abs(Fz), fmt: 'sig:6', primary: true, note: 'N · ' + (Fz < 0 ? 'attractive' : 'repulsive') }, { label: 'Field from q₁ at r', value: kE * Math.abs(v.q1) * 1e-6 / (v.r * v.r), fmt: 'sig:6', note: 'N/C' }, { label: 'Potential energy', value: kE * v.q1 * v.q2 * 1e-12 / v.r, fmt: 'sig:6', note: 'J' }], steps: [S.f('F = k·q₁·q₂ / r²,  k = 8.988×10⁹ N·m²/C²')] };
    }
  });

  UC.add({
    id: 'buoyancy', cat: 'physics', name: 'Buoyancy & Density', glyph: 'ρgV',
    desc: 'Archimedes’ principle: float or sink?',
    keywords: 'buoyancy archimedes float sink density displaced fluid',
    inputs: [{ id: 'm', label: 'Object mass', type: 'number', suf: 'kg', value: 5, half: true }, { id: 'V', label: 'Object volume', type: 'number', suf: 'L', value: 6, half: true }, { id: 'rho', label: 'Fluid', type: 'select', options: [[1000, 'Fresh water'], [1025, 'Sea water'], [1.225, 'Air'], [13534, 'Mercury'], [789, 'Ethanol'], [920, 'Oil']], value: 1000 }],
    compute(v) {
      const d = v.m / (v.V / 1000), Fb = v.rho * g0 * v.V / 1000, W = v.m * g0, floats = d < v.rho;
      return { results: [{ label: floats ? 'Floats' : 'Sinks', value: floats ? F.pct(d / v.rho * 100, 1) + ' submerged' : 'apparent weight ' + n((W - Fb) / g0, 4) + ' kg', primary: true, tone: floats ? 'good' : 'warn' }, { label: 'Object density', value: d, fmt: 'num:2', note: 'kg/m³' }, { label: 'Max buoyant force', value: Fb, fmt: 'num:2', note: 'N' }, { label: 'Weight', value: W, fmt: 'num:2', note: 'N' }] };
    }
  });

  UC.add({
    id: 'power-work', cat: 'physics', name: 'Work, Power & Efficiency', glyph: 'P=W/t',
    desc: 'Mechanical work, power output and efficiency',
    keywords: 'work power efficiency watts joules horsepower lifting',
    inputs: [{ id: 'F', label: 'Force', type: 'number', suf: 'N', value: 800, half: true }, { id: 'd', label: 'Distance', type: 'number', suf: 'm', value: 12, half: true }, { id: 'ang', label: 'Angle between force & motion', type: 'number', suf: '°', value: 0, half: true }, { id: 't', label: 'Time', type: 'number', suf: 's', value: 6, half: true }, { id: 'inp', label: 'Input energy (optional)', type: 'number', suf: 'J', value: '', optional: true }],
    compute(v) {
      const W = v.F * v.d * Math.cos(v.ang * Math.PI / 180), P = W / v.t;
      return { results: [{ label: 'Power', value: P, fmt: 'num:2', primary: true, note: 'W · ' + n(P / 745.7, 4) + ' hp' }, { label: 'Work done', value: W, fmt: 'num:2', note: 'J' }, isNaN(v.inp) ? null : { label: 'Efficiency', value: W / v.inp * 100, fmt: 'pct:1' }].filter(Boolean), steps: [S.f('W = F·d·cos θ'), S.f('P = W / t')] };
    }
  });

  UC.add({
    id: 'centripetal', cat: 'physics', name: 'Circular Motion', glyph: 'v²/r',
    desc: 'Centripetal force, acceleration and angular speed',
    keywords: 'centripetal force acceleration circular motion angular velocity rpm',
    inputs: [{ id: 'm', label: 'Mass', type: 'number', suf: 'kg', value: 1200, half: true }, { id: 'r', label: 'Radius', type: 'number', suf: 'm', value: 50, half: true }, { id: 'v', label: 'Speed', type: 'number', suf: 'm/s', value: 20 }],
    compute(v) {
      const a = v.v * v.v / v.r;
      return { results: [{ label: 'Centripetal force', value: v.m * a, fmt: 'num:2', primary: true, note: 'N' }, { label: 'Acceleration', value: a, fmt: 'num:3', note: 'm/s² · ' + n(a / g0, 3) + ' g' }, { label: 'Angular velocity', value: v.v / v.r, fmt: 'num:4', note: 'rad/s' }, { label: 'Period', value: 2 * Math.PI * v.r / v.v, fmt: 'num:3', note: 's' }, { label: 'RPM', value: v.v / v.r * 60 / (2 * Math.PI), fmt: 'num:2' }, { label: 'Ideal banking angle', value: Math.atan(a / g0) * 180 / Math.PI, fmt: 'num:2', note: '°' }] };
    }
  });
})(window.UC);
