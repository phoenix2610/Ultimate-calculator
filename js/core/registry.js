(function (UC) {
  'use strict';

  const I = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    finance: '<circle cx="9" cy="9" r="6"/><path d="M15.5 9.5a6 6 0 1 1-6 6"/><path d="M9 6.5v5M7.5 8h2.5a1 1 0 0 1 0 2H8"/>',
    loans: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 21h18"/>',
    investing: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    business: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
    tax: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    health: '<path d="M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.4 8.8 11.4 8.8 11.4s8.8-6 8.8-11.4z"/><path d="M3.5 12h4l2-3 3 6 2-3h6"/>',
    fitness: '<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>',
    math: '<path d="M18 4H6l7 8-7 8h12"/>',
    algebra: '<path d="M4 20c4 0 4-16 8-16s4 16 8 16"/><path d="M3 12h18" opacity=".5"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    geometry: '<path d="M12 3l9 16H3z"/><circle cx="12" cy="13" r="3"/>',
    convert: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    datetime: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    physics: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    chemistry: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7 15h10"/>',
    electronics: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    tech: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
    construction: '<path d="M2 20h20M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
    everyday: '<path d="M12 3l2.5 5.5L20 9.5l-4 4 1 5.5-5-2.7-5 2.7 1-5.5-4-4 5.5-1z"/>',
    weather: '<path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 1 0 6 16.5"/><path d="M6 19h11.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    print: '<path d="M6 9V2h12v7"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v8H6z"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4"/>',
    sparkle: '<path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'
  };
  UC.iconPaths = I;
  UC.icon = (name, cls) => '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[name] || I.calc) + '</svg>';

  UC.cats = [
    { id: 'finance', name: 'Personal Finance', icon: 'finance', blurb: 'Savings, budgeting, inflation & money math', hue: 42 },
    { id: 'loans', name: 'Loans & Mortgage', icon: 'loans', blurb: 'EMI, mortgage, refinance & debt payoff', hue: 30 },
    { id: 'investing', name: 'Investing', icon: 'investing', blurb: 'Compound growth, SIP, retirement & returns', hue: 140 },
    { id: 'business', name: 'Business', icon: 'business', blurb: 'Margins, break-even, pricing & growth', hue: 210 },
    { id: 'tax', name: 'Tax & Salary', icon: 'tax', blurb: 'Income tax, GST/VAT, paychecks', hue: 0 },
    { id: 'health', name: 'Health', icon: 'health', blurb: 'BMI, calories, body composition & pregnancy', hue: 350 },
    { id: 'fitness', name: 'Fitness & Sport', icon: 'fitness', blurb: 'Pace, heart-rate zones, strength', hue: 15 },
    { id: 'math', name: 'Math', icon: 'math', blurb: 'Scientific, graphing, percentages & more', hue: 260 },
    { id: 'algebra', name: 'Algebra & Calculus', icon: 'algebra', blurb: 'Equations, matrices, derivatives, integrals', hue: 280 },
    { id: 'stats', name: 'Statistics & Probability', icon: 'stats', blurb: 'Distributions, tests, descriptive stats', hue: 190 },
    { id: 'geometry', name: 'Geometry', icon: 'geometry', blurb: 'Areas, volumes, triangles & coordinates', hue: 170 },
    { id: 'convert', name: 'Unit Converters', icon: 'convert', blurb: 'Every unit you can think of — and currency', hue: 45 },
    { id: 'datetime', name: 'Date & Time', icon: 'datetime', blurb: 'Age, durations, time zones, countdowns', hue: 220 },
    { id: 'physics', name: 'Physics', icon: 'physics', blurb: 'Motion, energy, waves, gravity & relativity', hue: 230 },
    { id: 'chemistry', name: 'Chemistry', icon: 'chemistry', blurb: 'Molar mass, solutions, gases & pH', hue: 160 },
    { id: 'electronics', name: 'Electronics', icon: 'electronics', blurb: 'Ohm’s law, resistors, circuits & power', hue: 50 },
    { id: 'tech', name: 'Computing & Tech', icon: 'tech', blurb: 'Subnets, bases, colors, hashes & bandwidth', hue: 200 },
    { id: 'construction', name: 'Home & Construction', icon: 'construction', blurb: 'Concrete, paint, tiles, stairs & HVAC', hue: 25 },
    { id: 'weather', name: 'Weather & Environment', icon: 'weather', blurb: 'Heat index, wind chill, dew point, carbon', hue: 195 },
    { id: 'everyday', name: 'Everyday Life', icon: 'everyday', blurb: 'Tips, grades, cooking, travel & fun', hue: 320 }
  ];
  UC.catById = Object.fromEntries(UC.cats.map((c) => [c.id, c]));

  UC.calcs = [];
  UC.byId = {};
  UC.add = function (def) {
    if (UC.byId[def.id]) { console.warn('Duplicate calculator id', def.id); return; }
    def.inputs = def.inputs || [];
    def.glyph = def.glyph || def.name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    UC.calcs.push(def);
    UC.byId[def.id] = def;
    return def;
  };
  UC.inCat = (cat) => UC.calcs.filter((c) => c.cat === cat);

  UC.search = function (q, limit) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    const words = q.split(/\s+/);
    const scored = [];
    for (const c of UC.calcs) {
      const name = c.name.toLowerCase();
      const hay = (name + ' ' + (c.keywords || '') + ' ' + (c.desc || '') + ' ' + UC.catById[c.cat].name).toLowerCase();
      let score = 0;
      if (name === q) score += 1000;
      if (name.startsWith(q)) score += 400;
      if (name.includes(q)) score += 200;
      let all = true;
      for (const w of words) {
        if (name.split(/[\s/&()-]+/).some((t) => t.startsWith(w))) score += 60;
        else if (hay.includes(w)) score += 25;
        else all = false;
      }
      if (!all) {
        let i = 0;
        for (const ch of name) if (ch === q[i]) i++;
        if (i === q.length) score += 10; else if (score < 100) continue;
      }
      if (c.popular) score += 5;
      scored.push([score, c]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    return scored.slice(0, limit || 50).map((x) => x[1]);
  };
})(window.UC);
