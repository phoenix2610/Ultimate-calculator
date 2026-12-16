(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const n = (x, d) => F.sig(x, d || 6);
  const R = 8.314462618, NA = 6.02214076e23, KW = 1e-14, RL = 0.0820573661;

  const PT = ('H 1.008 Hydrogen|He 4.002602 Helium|Li 6.94 Lithium|Be 9.0121831 Beryllium|B 10.81 Boron|C 12.011 Carbon|N 14.007 Nitrogen|O 15.999 Oxygen|F 18.998403163 Fluorine|Ne 20.1797 Neon|' +
    'Na 22.98976928 Sodium|Mg 24.305 Magnesium|Al 26.9815385 Aluminium|Si 28.085 Silicon|P 30.973761998 Phosphorus|S 32.06 Sulfur|Cl 35.45 Chlorine|Ar 39.948 Argon|K 39.0983 Potassium|Ca 40.078 Calcium|' +
    'Sc 44.955908 Scandium|Ti 47.867 Titanium|V 50.9415 Vanadium|Cr 51.9961 Chromium|Mn 54.938044 Manganese|Fe 55.845 Iron|Co 58.933194 Cobalt|Ni 58.6934 Nickel|Cu 63.546 Copper|Zn 65.38 Zinc|' +
    'Ga 69.723 Gallium|Ge 72.630 Germanium|As 74.921595 Arsenic|Se 78.971 Selenium|Br 79.904 Bromine|Kr 83.798 Krypton|Rb 85.4678 Rubidium|Sr 87.62 Strontium|Y 88.90584 Yttrium|Zr 91.224 Zirconium|' +
    'Nb 92.90637 Niobium|Mo 95.95 Molybdenum|Tc 98 Technetium|Ru 101.07 Ruthenium|Rh 102.9055 Rhodium|Pd 106.42 Palladium|Ag 107.8682 Silver|Cd 112.414 Cadmium|In 114.818 Indium|Sn 118.71 Tin|' +
    'Sb 121.76 Antimony|Te 127.6 Tellurium|I 126.90447 Iodine|Xe 131.293 Xenon|Cs 132.90545196 Caesium|Ba 137.327 Barium|La 138.90547 Lanthanum|Ce 140.116 Cerium|Pr 140.90766 Praseodymium|Nd 144.242 Neodymium|' +
    'Pm 145 Promethium|Sm 150.36 Samarium|Eu 151.964 Europium|Gd 157.25 Gadolinium|Tb 158.92535 Terbium|Dy 162.5 Dysprosium|Ho 164.93033 Holmium|Er 167.259 Erbium|Tm 168.93422 Thulium|Yb 173.045 Ytterbium|' +
    'Lu 174.9668 Lutetium|Hf 178.49 Hafnium|Ta 180.94788 Tantalum|W 183.84 Tungsten|Re 186.207 Rhenium|Os 190.23 Osmium|Ir 192.217 Iridium|Pt 195.084 Platinum|Au 196.966569 Gold|Hg 200.592 Mercury|' +
    'Tl 204.38 Thallium|Pb 207.2 Lead|Bi 208.9804 Bismuth|Po 209 Polonium|At 210 Astatine|Rn 222 Radon|Fr 223 Francium|Ra 226 Radium|Ac 227 Actinium|Th 232.0377 Thorium|' +
    'Pa 231.03588 Protactinium|U 238.02891 Uranium|Np 237 Neptunium|Pu 244 Plutonium|Am 243 Americium|Cm 247 Curium|Bk 247 Berkelium|Cf 251 Californium|Es 252 Einsteinium|Fm 257 Fermium|' +
    'Md 258 Mendelevium|No 259 Nobelium|Lr 266 Lawrencium|Rf 267 Rutherfordium|Db 268 Dubnium|Sg 269 Seaborgium|Bh 270 Bohrium|Hs 269 Hassium|Mt 278 Meitnerium|Ds 281 Darmstadtium|' +
    'Rg 282 Roentgenium|Cn 285 Copernicium|Nh 286 Nihonium|Fl 289 Flerovium|Mc 290 Moscovium|Lv 293 Livermorium|Ts 294 Tennessine|Og 294 Oganesson').split('|');
  const EL = {};
  PT.forEach((s, i) => { const [sym, m, name] = s.split(' '); EL[sym] = { z: i + 1, m: Number(m), name }; });

  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const subs = (f) => String(f).replace(/\./g, '·').replace(/([A-Za-z)\]}])(\d+)/g, (_, a, d) => a + d.replace(/\d/g, (x) => SUB[x]));

  function parseFormula(str) {
    let s = String(str == null ? '' : str).trim().replace(/[₀-₉]/g, (c) => SUB.indexOf(c)).replace(/\s+/g, '').replace(/[·•∙⋅*]/g, '.');
    s = s.replace(/\^?\d*[+\-]$/, (m) => (/^\d+[+-]$/.test(m) && !m.startsWith('^') ? m.replace(/[+-]$/, '') : ''));
    if (!s) UC.fail('Enter a chemical formula, e.g. H2SO4, Ca(OH)2 or CuSO4·5H2O.');
    const total = {};
    const add = (into, from, k) => { for (const e in from) into[e] = (into[e] || 0) + from[e] * k; };
    s.split('.').forEach((part) => {
      if (!part) UC.fail('Empty part in the formula — check the hydrate dot.');
      const mm = /^(\d*)(.*)$/.exec(part), coef = mm[1] ? Number(mm[1]) : 1, body = mm[2];
      if (!body) UC.fail('Missing formula after the coefficient “' + mm[1] + '”.');
      let i = 0;
      const num = () => { let d = ''; while (i < body.length && /\d/.test(body[i])) d += body[i++]; return d ? Number(d) : 1; };
      const group = (close) => {
        const c = {};
        while (i < body.length) {
          const ch = body[i];
          if ('([{'.includes(ch)) { i++; const inner = group(')]}'['([{'.indexOf(ch)]); add(c, inner, num()); }
          else if (')]}'.includes(ch)) { if (ch !== close) UC.fail('Mismatched bracket “' + ch + '”.'); i++; return c; }
          else if (/[A-Z]/.test(ch)) {
            const sym = /[a-z]/.test(body[i + 1] || '') ? ch + body[i + 1] : ch;
            if (!EL[sym]) UC.fail('Unknown element “' + sym + '”. Element symbols are case-sensitive (Co = cobalt, CO = carbon monoxide).');
            i += sym.length; c[sym] = (c[sym] || 0) + num();
          } else UC.fail('Unexpected character “' + ch + '” in formula.');
        }
        if (close) UC.fail('Missing closing bracket “' + close + '”.');
        return c;
      };
      add(total, group(null), coef);
    });
    return total;
  }
  const massOf = (c) => Object.keys(c).reduce((s, e) => s + c[e] * EL[e].m, 0);
  const molar = (f) => massOf(parseFormula(f));
  UC.chem = { parseFormula, molarMass: molar, elements: EL };

  UC.add({
    id: 'molar-mass', cat: 'chemistry', name: 'Molar Mass Calculator', glyph: 'g/mol', popular: true, charts: true,
    desc: 'Molecular weight & percent composition from any chemical formula',
    keywords: 'molar mass molecular weight formula mass gram per mole composition percent hydrate periodic table',
    inputs: [
      { id: 'f', label: 'Chemical formula', type: 'text', value: 'CuSO4·5H2O', placeholder: 'e.g. Ca(OH)2, K4[Fe(CN)6], CuSO4·5H2O' },
      { type: 'info', html: 'Case-sensitive symbols. Brackets ( ) [ ] { } nest; write hydrates with <b>·</b>, <b>*</b> or <b>.</b> (e.g. <code>CuSO4*5H2O</code>).' },
      { id: 'g', label: 'Sample mass (optional)', type: 'number', suf: 'g', value: '', optional: true }
    ],
    compute(v) {
      const c = parseFormula(v.f), mm = massOf(c), els = Object.keys(c);
      const atoms = M.sum(els.map((e) => c[e]));
      const rows = els.map((e) => [EL[e].name, e, c[e], EL[e].m, c[e] * EL[e].m, c[e] * EL[e].m / mm * 100]);
      const top = rows.slice().sort((a, b) => b[4] - a[4])[0];
      const res = [{ label: 'Molar mass of ' + subs(v.f.trim()), value: mm, fmt: 'num:4', primary: true, note: 'g/mol' },
        { label: 'Mass of one formula unit', value: mm / NA, fmt: 'sci:5', note: 'g · ' + n(mm, 6) + ' Da (u)' },
        { label: 'Atoms per formula unit', value: atoms, fmt: 'num:3', note: els.length + ' element' + (els.length > 1 ? 's' : '') },
        { label: 'Largest mass share', value: top[0], note: F.pct(top[5], 2) + ' by mass' }];
      if (!isNaN(v.g)) res.push({ label: 'Moles in ' + n(v.g) + ' g', value: v.g / mm, fmt: 'sig:6', note: 'mol · ' + n(v.g / mm * NA, 5) + ' formula units' });
      return {
        results: res,
        charts: [{ type: 'doughnut', title: 'Mass composition', sub: 'share of molar mass by element', labels: rows.map((r) => r[1]), series: [{ label: 'g/mol', data: rows.map((r) => r[4]) }], fmt: 'num:3' }],
        tables: [{ title: 'Composition', cols: ['Element', 'Symbol', 'Atoms', 'Atomic mass', 'Mass (g/mol)', 'Mass %'], rows, fmts: ['text', 'text', 'num:3', 'num:5', 'num:4', 'pct:3'], foot: ['Total', '', atoms, '', mm, 100] }],
        steps: [S.h('Sum atomic masses × atom counts')].concat(rows.map((r) => r[1] + ': ' + n(r[2]) + ' × ' + n(r[3], 7) + ' = <b>' + n(r[4], 7) + '</b> g/mol')).concat([S.f('M = ' + rows.map((r) => n(r[4], 6)).join(' + ') + ' = ' + n(mm, 7) + ' g/mol'), S.note('Atomic weights are IUPAC standard values; for radioactive elements the mass number of the longest-lived isotope is used.')])
      };
    },
    related: ['mole-converter', 'percent-yield', 'empirical-formula', 'equation-balancer'],
    about: '<p>Molar mass is the sum of the atomic weights of every atom in the formula: <code>M = Σ nᵢ·Aᵢ</code>. Brackets multiply everything inside, and each hydrate part (·5H₂O) is added with its own coefficient.</p>'
  });

  UC.add({
    id: 'mole-converter', cat: 'chemistry', name: 'Moles ↔ Grams ↔ Particles', glyph: 'mol',
    desc: 'Convert between mass, amount of substance and number of particles',
    keywords: 'mole conversion grams to moles moles to grams avogadro particles molecules atoms stoichiometry',
    inputs: [
      { id: 'f', label: 'Formula', type: 'text', value: 'H2O', half: true },
      { id: 'mmo', label: 'Molar mass override', type: 'number', suf: 'g/mol', value: '', optional: true, half: true, hint: 'Leave empty to compute from the formula' },
      { id: 'given', label: 'I know the…', type: 'select', seg: true, options: [['g', 'Mass'], ['mol', 'Moles'], ['N', 'Particles']], value: 'g' },
      { id: 'x', label: 'Mass', type: 'number', suf: 'g', value: 36, show: (v) => v.given === 'g' },
      { id: 'mol', label: 'Amount', type: 'number', suf: 'mol', value: 2, show: (v) => v.given === 'mol' },
      { id: 'N', label: 'Number of particles', type: 'number', value: 6.022e23, show: (v) => v.given === 'N' }
    ],
    compute(v) {
      const c = v.f && v.f.trim() ? parseFormula(v.f) : null;
      const mm = !isNaN(v.mmo) ? v.mmo : c ? massOf(c) : UC.fail('Enter a formula or a molar mass.');
      if (!(mm > 0)) UC.fail('Molar mass must be positive.');
      const mol = v.given === 'g' ? v.x / mm : v.given === 'mol' ? v.mol : v.N / NA;
      if (!(mol >= 0)) UC.fail('Enter a non-negative amount.');
      const g = mol * mm, N = mol * NA, apf = c ? M.sum(Object.values(c)) : NaN;
      const st = { g: [S.f('n = m / M = ' + n(v.x) + ' g ÷ ' + n(mm) + ' g/mol = ' + n(mol) + ' mol')], mol: [S.f('m = n × M = ' + n(mol) + ' × ' + n(mm) + ' = ' + n(g) + ' g')], N: [S.f('n = N / Nₐ = ' + n(v.N) + ' ÷ 6.02214076×10²³ = ' + n(mol) + ' mol')] }[v.given];
      return {
        results: [{ label: 'Amount of substance', value: mol, fmt: 'sig:6', primary: v.given !== 'mol', note: 'mol' }, { label: 'Mass', value: g, fmt: 'sig:6', primary: v.given === 'mol', note: 'g' }, { label: 'Particles (formula units)', value: N, fmt: 'sci:5' }, c ? { label: 'Total atoms', value: N * apf, fmt: 'sci:5', note: apf + ' atoms per unit' } : null, { label: 'Molar mass', value: mm, fmt: 'num:4', note: 'g/mol' }, { label: 'Gas volume at STP', value: mol * 22.71095, fmt: 'sig:5', note: 'L at 0 °C, 100 kPa · ' + n(mol * 22.41397, 5) + ' L at 1 atm' }].filter(Boolean),
        steps: st.concat([S.f('N = n × Nₐ = ' + n(N, 5)), S.note('Nₐ = 6.02214076 × 10²³ mol⁻¹ (exact, SI 2019).')])
      };
    },
    related: ['molar-mass', 'molarity', 'ideal-gas']
  });

  UC.add({
    id: 'molarity', cat: 'chemistry', name: 'Molarity Calculator', glyph: 'M',
    desc: 'Concentration, solute mass or volume for a solution',
    keywords: 'molarity concentration mol/L solution solute mass volume prepare stock',
    inputs: [
      { id: 'solve', label: 'Solve for', type: 'select', seg: true, options: [['M', 'Molarity'], ['g', 'Solute mass'], ['V', 'Volume']], value: 'g' },
      { id: 'f', label: 'Solute formula', type: 'text', value: 'NaCl', half: true },
      { id: 'mmo', label: 'Molar mass override', type: 'number', suf: 'g/mol', value: '', optional: true, half: true },
      { id: 'c', label: 'Molarity', type: 'number', suf: 'mol/L', value: 0.5, show: (v) => v.solve !== 'M' },
      { id: 'g', label: 'Solute mass', type: 'number', suf: 'g', value: 10, show: (v) => v.solve !== 'g' },
      { id: 'V', label: 'Solution volume', type: 'number', suf: 'mL', value: 250, show: (v) => v.solve !== 'V' }
    ],
    compute(v) {
      const mm = !isNaN(v.mmo) ? v.mmo : molar(v.f);
      let c = v.c, g = v.g, V = v.V / 1000;
      if (v.solve === 'M') { if (!(V > 0)) UC.fail('Volume must be positive.'); c = g / mm / V; }
      else if (v.solve === 'g') g = c * V * mm;
      else { if (!(c > 0)) UC.fail('Molarity must be positive.'); V = g / mm / c; }
      const mol = g / mm;
      return {
        results: [{ label: { M: 'Molarity', g: 'Solute mass needed', V: 'Solution volume' }[v.solve], value: { M: c, g, V: V * 1000 }[v.solve], fmt: 'sig:6', primary: true, note: { M: 'mol/L (M)', g: 'g', V: 'mL' }[v.solve] }, { label: 'Moles of solute', value: mol, fmt: 'sig:6', note: 'mol · ' + n(mol * 1000) + ' mmol' }, { label: 'Mass concentration', value: g / V, fmt: 'sig:6', note: 'g/L' }, { label: 'Molar mass', value: mm, fmt: 'num:4', note: 'g/mol' }],
        steps: [S.f('n = m / M = ' + n(g) + ' / ' + n(mm) + ' = ' + n(mol) + ' mol'), S.f('c = n / V = ' + n(mol) + ' mol / ' + n(V) + ' L = ' + n(c) + ' M'), v.solve === 'g' ? 'Dissolve ' + n(g, 4) + ' g of solute and make up to ' + n(V * 1000, 4) + ' mL with solvent in a volumetric flask.' : null]
      };
    },
    related: ['dilution', 'solution-concentration', 'molar-mass']
  });

  UC.add({
    id: 'dilution', cat: 'chemistry', name: 'Dilution Calculator (C₁V₁ = C₂V₂)', glyph: 'C₁V₁',
    desc: 'Solve any one of C₁, V₁, C₂, V₂ for a dilution',
    keywords: 'dilution c1v1 c2v2 stock solution concentration volume dilute',
    inputs: [
      { id: 'solve', label: 'Solve for', type: 'select', seg: true, options: [['V1', 'V₁'], ['C1', 'C₁'], ['V2', 'V₂'], ['C2', 'C₂']], value: 'V1' },
      { id: 'C1', label: 'Stock concentration C₁', type: 'number', value: 12, half: true, show: (v) => v.solve !== 'C1' },
      { id: 'V1', label: 'Stock volume V₁', type: 'number', value: 50, half: true, show: (v) => v.solve !== 'V1' },
      { id: 'C2', label: 'Final concentration C₂', type: 'number', value: 1, half: true, show: (v) => v.solve !== 'C2' },
      { id: 'V2', label: 'Final volume V₂', type: 'number', value: 500, half: true, show: (v) => v.solve !== 'V2' },
      { type: 'info', html: 'Use any units (M, %, mg/L; mL, L) — just keep the same unit on both sides.' }
    ],
    compute(v) {
      const x = { C1: v.C1, V1: v.V1, C2: v.C2, V2: v.V2 }, k = v.solve;
      const other = { C1: ['C2', 'V2', 'V1'], V1: ['C2', 'V2', 'C1'], C2: ['C1', 'V1', 'V2'], V2: ['C1', 'V1', 'C2'] }[k];
      if (!x[other[2]]) UC.fail('Division by zero — check your inputs.');
      x[k] = x[other[0]] * x[other[1]] / x[other[2]];
      if (x.C2 > x.C1) UC.fail('C₂ can’t exceed C₁ — a dilution only lowers concentration.');
      return {
        results: [{ label: { C1: 'Stock concentration C₁', V1: 'Stock volume V₁', C2: 'Final concentration C₂', V2: 'Final volume V₂' }[k], value: x[k], fmt: 'sig:6', primary: true }, { label: 'Solvent to add', value: x.V2 - x.V1, fmt: 'sig:6', note: 'V₂ − V₁' }, { label: 'Dilution factor', value: x.C1 / x.C2, fmt: 'sig:5', note: '1 : ' + n(x.C1 / x.C2, 4) }],
        steps: [S.f('C₁V₁ = C₂V₂'), S.f(k + ' = ' + other[0] + ' × ' + other[1] + ' ÷ ' + other[2] + ' = ' + n(x[other[0]]) + ' × ' + n(x[other[1]]) + ' ÷ ' + n(x[other[2]]) + ' = ' + n(x[k])), 'Take ' + n(x.V1, 4) + ' of stock and add ' + n(x.V2 - x.V1, 4) + ' of solvent to reach ' + n(x.V2, 4) + '.']
      };
    },
    related: ['molarity', 'solution-concentration']
  });

  UC.add({
    id: 'solution-concentration', cat: 'chemistry', name: 'Solution Concentration (%, ppm, molality)', glyph: 'ppm',
    desc: 'Mass percent, ppm/ppb, molality, mole fraction & molarity',
    keywords: 'mass percent w/w ppm ppb molality mole fraction concentration solution solute solvent',
    inputs: [
      { id: 'gs', label: 'Solute mass', type: 'number', suf: 'g', value: 5, half: true },
      { id: 'gv', label: 'Solvent mass', type: 'number', suf: 'g', value: 95, half: true },
      { id: 'fs', label: 'Solute formula (optional)', type: 'text', value: 'NaCl', half: true },
      { id: 'fv', label: 'Solvent formula (optional)', type: 'text', value: 'H2O', half: true },
      { id: 'rho', label: 'Solution density (optional)', type: 'number', suf: 'g/mL', value: 1.034, optional: true }
    ],
    compute(v) {
      if (!(v.gs >= 0 && v.gv > 0)) UC.fail('Enter positive masses.');
      const tot = v.gs + v.gv, w = v.gs / tot;
      const ms = v.fs && v.fs.trim() ? molar(v.fs) : NaN, mv = v.fv && v.fv.trim() ? molar(v.fv) : NaN;
      const ns = v.gs / ms, nv = v.gv / mv, Vs = tot / v.rho / 1000;
      const res = [{ label: 'Mass percent (w/w)', value: w * 100, fmt: 'num:4', primary: true, note: '%' }, { label: 'Parts per million', value: w * 1e6, fmt: 'sig:6', note: 'ppm (mg/kg)' }, { label: 'Parts per billion', value: w * 1e9, fmt: 'sig:6', note: 'ppb (µg/kg)' }];
      if (!isNaN(ns)) res.push({ label: 'Molality', value: ns / (v.gv / 1000), fmt: 'sig:5', note: 'mol/kg solvent' });
      if (!isNaN(ns) && !isNaN(nv)) res.push({ label: 'Mole fraction of solute', value: ns / (ns + nv), fmt: 'sig:5', note: 'χ' });
      if (!isNaN(ns) && v.rho > 0) res.push({ label: 'Molarity', value: ns / Vs, fmt: 'sig:5', note: 'mol/L' });
      if (v.rho > 0) res.push({ label: 'Mass/volume', value: v.gs / Vs, fmt: 'sig:5', note: 'g/L · solution ' + n(Vs * 1000, 5) + ' mL' });
      return {
        results: res,
        steps: [S.f('w = m_solute / (m_solute + m_solvent) = ' + n(v.gs) + ' / ' + n(tot) + ' = ' + n(w)), S.f('ppm = w × 10⁶ = ' + n(w * 1e6)), !isNaN(ns) ? S.f('molality b = n_solute / kg solvent = ' + n(ns) + ' / ' + n(v.gv / 1000) + ' = ' + n(ns / (v.gv / 1000))) : null, !isNaN(ns) && v.rho > 0 ? S.f('V = (m total) / ρ = ' + n(tot) + ' g / ' + n(v.rho) + ' g/mL = ' + n(Vs * 1000) + ' mL → c = ' + n(ns / Vs) + ' M') : null]
      };
    },
    related: ['molarity', 'dilution', 'colligative']
  });

  const PU = { atm: 101325, kPa: 1000, Pa: 1, bar: 1e5, mmHg: 133.322387415, torr: 101325 / 760, psi: 6894.757293168 };
  const VU = { L: 1e-3, mL: 1e-6, m3: 1, ft3: 0.028316846592 };
  const toK = (t, u) => (u === 'K' ? t : u === 'C' ? t + 273.15 : (t - 32) * 5 / 9 + 273.15);
  const fromK = (k, u) => (u === 'K' ? k : u === 'C' ? k - 273.15 : (k - 273.15) * 9 / 5 + 32);
  const PO = Object.keys(PU).map((k) => [k, k]), VO = [['L', 'L'], ['mL', 'mL'], ['m3', 'm³'], ['ft3', 'ft³']], TO = [['C', '°C'], ['K', 'K'], ['F', '°F']];
  const TS = { K: 'K', C: '°C', F: '°F' };

  UC.add({
    id: 'ideal-gas', cat: 'chemistry', name: 'Ideal Gas Law (PV = nRT)', glyph: 'PV=nRT', popular: true, charts: true,
    desc: 'Solve pressure, volume, moles or temperature with any units',
    keywords: 'ideal gas law pv nrt pressure volume temperature moles gas constant density',
    inputs: [
      { id: 'solve', label: 'Solve for', type: 'select', seg: true, options: [['P', 'Pressure'], ['V', 'Volume'], ['n', 'Moles'], ['T', 'Temperature']], value: 'V' },
      { id: 'P', label: 'Pressure', type: 'number', value: 1, half: true, show: (v) => v.solve !== 'P' },
      { id: 'pu', label: 'Pressure unit', type: 'select', options: PO, value: 'atm', half: true },
      { id: 'V', label: 'Volume', type: 'number', value: 22.4, half: true, show: (v) => v.solve !== 'V' },
      { id: 'vu', label: 'Volume unit', type: 'select', options: VO, value: 'L', half: true },
      { id: 'T', label: 'Temperature', type: 'number', value: 25, half: true, show: (v) => v.solve !== 'T' },
      { id: 'tu', label: 'Temperature unit', type: 'select', options: TO, value: 'C', half: true },
      { id: 'n', label: 'Amount of gas', type: 'number', suf: 'mol', value: 1, show: (v) => v.solve !== 'n' },
      { id: 'f', label: 'Gas formula (optional, for density)', type: 'text', value: 'N2' }
    ],
    compute(v) {
      let P = v.P * PU[v.pu], V = v.V * VU[v.vu], T = toK(v.T, v.tu), N = v.n;
      if (v.solve !== 'T' && !(T > 0)) UC.fail('Temperature must be above absolute zero.');
      if (v.solve === 'P') P = N * R * T / V; else if (v.solve === 'V') V = N * R * T / P; else if (v.solve === 'n') N = P * V / (R * T); else T = P * V / (N * R);
      if (!(P > 0 && V > 0 && N > 0 && T > 0)) UC.fail('All quantities must be positive.');
      const mm = v.f && v.f.trim() ? molar(v.f) : NaN;
      const out = { P: [P / PU[v.pu], v.pu], V: [V / VU[v.vu], VO.find((o) => o[0] === v.vu)[1]], n: [N, 'mol'], T: [fromK(T, v.tu), TS[v.tu]] }[v.solve];
      const alt = { P: 'kPa ' + n(P / 1000) + ' · psi ' + n(P / PU.psi, 5) + ' · mmHg ' + n(P / PU.mmHg, 5), V: 'L ' + n(V * 1000) + ' · m³ ' + n(V) + ' · ft³ ' + n(V / VU.ft3, 5), n: 'mmol ' + n(N * 1000) + ' · molecules ' + F.sci(N * NA, 4), T: 'K ' + n(T) + ' · °C ' + n(T - 273.15) + ' · °F ' + n((T - 273.15) * 1.8 + 32) }[v.solve];
      const pts = M.range(80, (i) => { const vv = V * (0.25 + i * 2.75 / 79); return { x: vv / VU[v.vu], y: N * R * T / vv / PU[v.pu] }; });
      return {
        results: [{ label: { P: 'Pressure', V: 'Volume', n: 'Amount of gas', T: 'Temperature' }[v.solve], value: out[0], fmt: 'sig:6', primary: true, note: out[1] + ' · ' + alt }, { label: 'Molar volume', value: V / N * 1000, fmt: 'sig:5', note: 'L/mol' }, !isNaN(mm) ? { label: 'Gas density', value: P * mm / (R * T) / 1000, fmt: 'sig:5', note: 'g/L (kg/m³) · M = ' + n(mm, 5) + ' g/mol' } : null, !isNaN(mm) ? { label: 'Mass of gas', value: N * mm, fmt: 'sig:5', note: 'g' } : null, { label: 'Number density', value: N * NA / V, fmt: 'sci:4', note: 'molecules/m³' }].filter(Boolean),
        charts: [{ type: 'line', title: 'Isotherm at ' + n(fromK(T, v.tu), 4) + ' ' + TS[v.tu], sub: 'Boyle’s law: P ∝ 1/V at constant n and T', xLinear: true, xTitle: 'Volume (' + VO.find((o) => o[0] === v.vu)[1] + ')', yTitle: 'Pressure (' + v.pu + ')', labels: null, series: [{ label: 'P', data: pts, fill: true }, { label: 'Your state', type: 'scatter', data: [{ x: V / VU[v.vu], y: P / PU[v.pu] }], color: UC.color(3), radius: 6 }], beginAtZero: true, wide: true }],
        steps: [S.f('Convert to SI: P = ' + n(P) + ' Pa, V = ' + n(V) + ' m³, T = ' + n(T) + ' K, n = ' + n(N) + ' mol'), S.f({ P: 'P = nRT / V', V: 'V = nRT / P', n: 'n = PV / RT', T: 'T = PV / nR' }[v.solve] + ' with R = 8.314462618 J/(mol·K)'), S.f('Result = ' + n(out[0]) + ' ' + out[1])]
      };
    },
    related: ['combined-gas', 'mole-converter'],
    about: '<p>The ideal gas law <code>PV = nRT</code> links pressure, volume, amount and absolute temperature. R = 8.314 J/(mol·K) = 0.08206 L·atm/(mol·K). It is accurate for most gases at low pressure and well above their boiling point.</p>'
  });

  UC.add({
    id: 'combined-gas', cat: 'chemistry', name: 'Combined Gas Law', glyph: 'P₁V₁/T₁',
    desc: 'P₁V₁/T₁ = P₂V₂/T₂ — includes Boyle’s, Charles’s & Gay-Lussac’s laws',
    keywords: 'combined gas law boyle charles gay-lussac pressure volume temperature change',
    inputs: [
      { id: 'solve', label: 'Solve for', type: 'select', seg: true, options: [['P2', 'P₂'], ['V2', 'V₂'], ['T2', 'T₂'], ['P1', 'P₁'], ['V1', 'V₁'], ['T1', 'T₁']], value: 'V2' },
      { id: 'tu', label: 'Temperature unit', type: 'select', seg: true, options: TO, value: 'C' },
      { id: 'P1', label: 'P₁', type: 'number', value: 1, third: true, show: (v) => v.solve !== 'P1' },
      { id: 'V1', label: 'V₁', type: 'number', value: 10, third: true, show: (v) => v.solve !== 'V1' },
      { id: 'T1', label: 'T₁', type: 'number', value: 25, third: true, show: (v) => v.solve !== 'T1' },
      { id: 'P2', label: 'P₂', type: 'number', value: 2, third: true, show: (v) => v.solve !== 'P2' },
      { id: 'V2', label: 'V₂', type: 'number', value: 6, third: true, show: (v) => v.solve !== 'V2' },
      { id: 'T2', label: 'T₂', type: 'number', value: 100, third: true, show: (v) => v.solve !== 'T2' },
      { type: 'info', html: 'Pressure and volume may be in any units (same on both sides). Temperatures are converted to kelvin.' }
    ],
    compute(v) {
      const x = { P1: v.P1, V1: v.V1, T1: toK(v.T1, v.tu), P2: v.P2, V2: v.V2, T2: toK(v.T2, v.tu) }, k = v.solve;
      for (const key of ['T1', 'T2']) if (key !== k && !(x[key] > 0)) UC.fail('Temperatures must be above absolute zero.');
      const L = x.P1 * x.V1 / x.T1, Rr = x.P2 * x.V2 / x.T2;
      if (k === 'P1') x.P1 = Rr * x.T1 / x.V1; else if (k === 'V1') x.V1 = Rr * x.T1 / x.P1; else if (k === 'T1') x.T1 = x.P1 * x.V1 / Rr;
      else if (k === 'P2') x.P2 = L * x.T2 / x.V2; else if (k === 'V2') x.V2 = L * x.T2 / x.P2; else x.T2 = x.P2 * x.V2 / L;
      if (!isFinite(x[k]) || x[k] <= 0) UC.fail('No physical solution — check the inputs.');
      const isT = k[0] === 'T', val = isT ? fromK(x[k], v.tu) : x[k];
      return {
        results: [{ label: { P: 'Pressure ', V: 'Volume ', T: 'Temperature ' }[k[0]] + k.replace('1', '₁').replace('2', '₂'), value: val, fmt: 'sig:6', primary: true, note: isT ? TS[v.tu] + ' · ' + n(x[k]) + ' K' : 'same units as the other side' }, { label: 'P·V/T (state 1)', value: x.P1 * x.V1 / x.T1, fmt: 'sig:6' }, { label: 'P·V/T (state 2)', value: x.P2 * x.V2 / x.T2, fmt: 'sig:6' }],
        steps: [S.f('P₁V₁ / T₁ = P₂V₂ / T₂'), 'T₁ = ' + n(x.T1) + ' K, T₂ = ' + n(x.T2) + ' K', S.f(k + ' = ' + n(x[k]) + (isT ? ' K = ' + n(val) + ' ' + TS[v.tu] : ''))]
      };
    },
    related: ['ideal-gas']
  });

  const phBands = [{ to: 3, color: '#E5737F', label: 'Strong acid' }, { to: 6.5, color: '#D9905E', label: 'Weak acid' }, { to: 7.5, color: '#4FC39A', label: 'Neutral' }, { to: 11, color: '#6F9BF2', label: 'Weak base' }, { to: 14, color: '#A88AE8', label: 'Strong base' }];
  UC.add({
    id: 'ph-calculator', cat: 'chemistry', name: 'pH Calculator', glyph: 'pH', popular: true,
    desc: 'pH, pOH, [H⁺] and [OH⁻] from any one value or a strong acid/base',
    keywords: 'ph poh hydrogen ion hydroxide concentration acid base neutral strong acid strong base',
    inputs: [
      { id: 'given', label: 'I know the…', type: 'select', options: [['pH', 'pH'], ['pOH', 'pOH'], ['h', '[H⁺] concentration'], ['oh', '[OH⁻] concentration'], ['sa', 'Strong acid concentration'], ['sb', 'Strong base concentration']], value: 'pH' },
      { id: 'pH', label: 'pH', type: 'number', value: 3.5, slider: [0, 14, 0.01], show: (v) => v.given === 'pH' },
      { id: 'pOH', label: 'pOH', type: 'number', value: 4, slider: [0, 14, 0.01], show: (v) => v.given === 'pOH' },
      { id: 'c', label: 'Concentration', type: 'number', suf: 'mol/L', value: 0.001, show: (v) => !/^p/.test(v.given) },
      { id: 'np', label: 'H⁺ or OH⁻ released per formula unit', type: 'number', value: 1, show: (v) => v.given === 'sa' || v.given === 'sb', hint: 'e.g. 2 for Ba(OH)₂; H₂SO₄ ≈ 2 at low concentration' }
    ],
    compute(v) {
      let h;
      if (v.given === 'pH') h = Math.pow(10, -v.pH);
      else if (v.given === 'pOH') h = KW / Math.pow(10, -v.pOH);
      else {
        if (!(v.c > 0)) UC.fail('Concentration must be positive.');
        if (v.given === 'h') h = v.c; else if (v.given === 'oh') h = KW / v.c;
        else { const C = v.c * (v.np || 1), x = (C + Math.sqrt(C * C + 4 * KW)) / 2; h = v.given === 'sa' ? x : KW / x; }
      }
      const pH = -Math.log10(h), oh = KW / h, pOH = 14 - pH;
      const cls = pH < 3 ? 'Strongly acidic' : pH < 6.5 ? 'Acidic' : pH <= 7.5 ? 'Neutral' : pH <= 11 ? 'Basic (alkaline)' : 'Strongly basic';
      const ex = [[0, 'battery acid'], [2, 'lemon juice'], [3, 'vinegar'], [4.5, 'tomato juice'], [5.6, 'clean rain'], [7, 'pure water'], [7.4, 'blood'], [8.3, 'baking soda'], [10.5, 'milk of magnesia'], [11.6, 'household ammonia'], [13, 'bleach'], [14, 'drain cleaner']];
      const near = ex.reduce((a, b) => (Math.abs(b[0] - pH) < Math.abs(a[0] - pH) ? b : a));
      return {
        results: [{ label: 'pH', value: pH, fmt: 'num:3', primary: true, note: cls + ' · similar to ' + near[1], tone: pH < 6.5 ? 'bad' : pH > 7.5 ? 'warn' : 'good' }, { label: 'pOH', value: pOH, fmt: 'num:3' }, { label: '[H⁺]', value: h, fmt: 'sci:4', note: 'mol/L' }, { label: '[OH⁻]', value: oh, fmt: 'sci:4', note: 'mol/L' }],
        html: '<div class="card-title"><b>pH scale</b></div>' + UC.gauge({ min: 0, max: 14, value: pH, text: 'pH ' + F.num(pH, 2), bands: phBands }),
        steps: [v.given === 'sa' || v.given === 'sb' ? S.f('Including water: x = (C + √(C² + 4K_w)) / 2 with C = ' + n(v.c * (v.np || 1))) : null, S.f('pH = −log₁₀[H⁺] = −log₁₀(' + F.sci(h, 4) + ') = ' + n(pH, 5)), S.f('pOH = 14 − pH = ' + n(pOH, 5)), S.f('[OH⁻] = K_w / [H⁺] = 10⁻¹⁴ / ' + F.sci(h, 4) + ' = ' + F.sci(oh, 4)), S.note('Assumes 25 °C, where K_w = 1.0 × 10⁻¹⁴ and neutral pH = 7.')]
      };
    },
    related: ['buffer-ph', 'titration-curve']
  });

  UC.add({
    id: 'buffer-ph', cat: 'chemistry', name: 'Buffer pH (Henderson–Hasselbalch)', glyph: 'pKa', charts: true,
    desc: 'pH of a weak acid / conjugate base buffer and its effective range',
    keywords: 'buffer ph henderson hasselbalch pka conjugate base weak acid acetate phosphate ammonia',
    inputs: [
      { id: 'acid', label: 'Buffer system', type: 'select', options: [['4.76', 'Acetic acid / acetate (pKa 4.76)'], ['3.75', 'Formic acid / formate (3.75)'], ['6.35', 'Carbonic acid / bicarbonate (6.35)'], ['7.20', 'H₂PO₄⁻ / HPO₄²⁻ (7.20)'], ['8.07', 'Tris (8.07)'], ['9.25', 'NH₄⁺ / NH₃ (9.25)'], ['10.33', 'HCO₃⁻ / CO₃²⁻ (10.33)'], ['custom', 'Custom pKa']], value: '4.76' },
      { id: 'pka', label: 'pKa', type: 'number', value: 5, show: (v) => v.acid === 'custom' },
      { id: 'ha', label: '[HA] weak acid', type: 'number', suf: 'mol/L', value: 0.1, half: true },
      { id: 'a', label: '[A⁻] conjugate base', type: 'number', suf: 'mol/L', value: 0.15, half: true }
    ],
    compute(v) {
      const pKa = v.acid === 'custom' ? v.pka : Number(v.acid);
      if (!(v.ha > 0 && v.a > 0)) UC.fail('Both concentrations must be positive.');
      const r = v.a / v.ha, pH = pKa + Math.log10(r), Ka = Math.pow(10, -pKa), h = Math.pow(10, -pH), C = v.a + v.ha;
      const beta = 2.303 * (C * Ka * h / Math.pow(Ka + h, 2) + h + KW / h);
      const ok = r >= 0.1 && r <= 10;
      const pts = M.range(99, (i) => ({ x: i + 1, y: pKa + Math.log10((i + 1) / (99 - i)) }));
      return {
        results: [{ label: 'Buffer pH', value: pH, fmt: 'num:3', primary: true, tone: ok ? 'good' : 'warn', note: ok ? 'within the effective range pKa ± 1' : 'outside pKa ± 1 — weak buffering' }, { label: 'Base : acid ratio', value: r, fmt: 'num:4' }, { label: 'Fraction as base A⁻', value: r / (1 + r) * 100, fmt: 'pct:2' }, { label: 'Buffer capacity β', value: beta, fmt: 'sig:4', note: 'mol/(L·pH)' }, { label: 'Effective range', value: F.num(pKa - 1, 2) + ' – ' + F.num(pKa + 1, 2), note: 'pH' }],
        charts: [{ type: 'line', title: 'Buffer curve', sub: 'pH vs fraction of the conjugate base', xLinear: true, xTitle: '% as A⁻', yTitle: 'pH', labels: null, beginAtZero: false, series: [{ label: 'pH', data: pts }, { label: 'Your buffer', type: 'scatter', data: [{ x: r / (1 + r) * 100, y: pH }], color: UC.color(3), radius: 6 }], wide: true }],
        steps: [S.f('pH = pKa + log₁₀([A⁻] / [HA])'), S.f('pH = ' + n(pKa, 4) + ' + log₁₀(' + n(v.a) + ' / ' + n(v.ha) + ') = ' + n(pKa, 4) + ' + ' + n(Math.log10(r), 4) + ' = ' + n(pH, 4)), S.note('Valid when both concentrations are much larger than [H⁺] and Ka.')]
      };
    },
    related: ['ph-calculator', 'titration-curve']
  });

  function solveH(f) {
    let lo = -16, hi = 2;
    for (let i = 0; i < 90; i++) { const mid = (lo + hi) / 2; if (f(Math.pow(10, mid)) > 0) hi = mid; else lo = mid; }
    return Math.pow(10, (lo + hi) / 2);
  }
  UC.add({
    id: 'titration-curve', cat: 'chemistry', name: 'Acid–Base Titration Curve', glyph: '⟋pH', charts: true,
    desc: 'Equivalence point & full pH curve for strong/weak acid–base titrations',
    keywords: 'titration curve equivalence point acid base strong weak naoh hcl burette indicator half equivalence',
    inputs: [
      { id: 'kind', label: 'Titration', type: 'select', options: [['sa', 'Strong acid titrated with strong base'], ['wa', 'Weak acid titrated with strong base'], ['sb', 'Strong base titrated with strong acid'], ['wb', 'Weak base titrated with strong acid']], value: 'sa' },
      { id: 'pka', label: 'pKa of the weak acid', type: 'number', value: 4.76, show: (v) => v.kind === 'wa' },
      { id: 'pkb', label: 'pKb of the weak base', type: 'number', value: 4.75, show: (v) => v.kind === 'wb' },
      { id: 'ca', label: 'Analyte concentration', type: 'number', suf: 'mol/L', value: 0.1, half: true },
      { id: 'va', label: 'Analyte volume', type: 'number', suf: 'mL', value: 25, half: true },
      { id: 'ct', label: 'Titrant concentration', type: 'number', suf: 'mol/L', value: 0.1, half: true },
      { id: 'vmax', label: 'Max titrant volume (optional)', type: 'number', suf: 'mL', value: '', optional: true, half: true }
    ],
    compute(v) {
      if (!(v.ca > 0 && v.va > 0 && v.ct > 0)) UC.fail('Concentrations and volume must be positive.');
      const Ka = Math.pow(10, -v.pka), Kbh = KW / Math.pow(10, -v.pkb), veq = v.ca * v.va / v.ct, vmax = v.vmax > 0 ? v.vmax : 2 * veq;
      const pHat = (vt) => {
        const T = v.va + vt, an = v.ca * v.va / T, ti = v.ct * vt / T;
        const f = { sa: (h) => h + ti - KW / h - an, wa: (h) => h + ti - KW / h - an * Ka / (Ka + h), sb: (h) => h + an - KW / h - ti, wb: (h) => h + an * h / (h + Kbh) - KW / h - ti }[v.kind];
        return -Math.log10(solveH(f));
      };
      const xs = M.range(241, (i) => vmax * i / 240); if (veq <= vmax) xs.push(veq); xs.sort((a, b) => a - b);
      const pts = xs.map((x) => ({ x, y: pHat(x) }));
      const pH0 = pHat(0), pHh = pHat(veq / 2), pHe = pHat(veq), pHend = pHat(vmax);
      const ind = pHe < 6 ? 'Methyl orange / methyl red (pH ≈ 3–6)' : pHe > 8 ? 'Phenolphthalein (pH 8.2–10)' : 'Bromothymol blue (pH 6–7.6) — or phenolphthalein';
      const rows = M.range(21, (i) => { const x = vmax * i / 20; const r = [x, pHat(x)]; if (Math.abs(x - veq) < vmax / 40) r._hl = true; return r; });
      const weak = v.kind === 'wa' || v.kind === 'wb';
      return {
        results: [{ label: 'Equivalence volume', value: veq, fmt: 'num:3', primary: true, note: 'mL of titrant' }, { label: 'pH at equivalence', value: pHe, fmt: 'num:2' }, { label: 'Initial pH', value: pH0, fmt: 'num:2' }, { label: 'pH at half-equivalence', value: pHh, fmt: 'num:2', note: weak ? (v.kind === 'wa' ? '≈ pKa' : '≈ pKa of BH⁺ = ' + F.num(14 - v.pkb, 2)) : '' }, { label: 'pH at ' + n(vmax, 4) + ' mL', value: pHend, fmt: 'num:2' }, { label: 'Suggested indicator', value: ind }],
        charts: [{ type: 'line', title: 'Titration curve', sub: 'pH vs volume of titrant added', wide: true, height: 340, xLinear: true, xTitle: 'Titrant added (mL)', yTitle: 'pH', labels: null, yMin: 0, yMax: 14, series: [{ label: 'pH', data: pts, width: 3, tension: 0 }, { label: 'Equivalence point', type: 'scatter', data: [{ x: veq, y: pHe }], color: UC.color(3), radius: 6 }] }],
        tables: [{ title: 'pH vs volume', cols: ['Titrant (mL)', 'pH'], rows, fmts: ['num:2', 'num:3'] }],
        steps: [S.f('V_eq = C_analyte × V_analyte / C_titrant = ' + n(v.ca) + ' × ' + n(v.va) + ' / ' + n(v.ct) + ' = ' + n(veq) + ' mL'), 'Each point solves the full charge balance [H⁺] + [cations] = [OH⁻] + [anions] (with K_w = 10⁻¹⁴), so the curve is exact across the equivalence point.', weak ? S.note('At half-equivalence [HA] = [A⁻], so pH = pKa (Henderson–Hasselbalch).') : S.note('For strong acid + strong base the equivalence pH is 7.')]
      };
    },
    related: ['ph-calculator', 'buffer-ph', 'molarity']
  });

  UC.add({
    id: 'percent-yield', cat: 'chemistry', name: 'Percent & Theoretical Yield', glyph: '%Y',
    desc: 'Theoretical yield from the limiting reactant, and percent yield',
    keywords: 'percent yield theoretical yield actual yield limiting reactant stoichiometry reaction',
    inputs: [
      { id: 'fr', label: 'Limiting reactant formula', type: 'text', value: 'CaCO3', half: true },
      { id: 'fp', label: 'Product formula', type: 'text', value: 'CaO', half: true },
      { id: 'a', label: 'Reactant coefficient', type: 'number', value: 1, half: true },
      { id: 'b', label: 'Product coefficient', type: 'number', value: 1, half: true },
      { id: 'mr', label: 'Mass of limiting reactant', type: 'number', suf: 'g', value: 10, half: true },
      { id: 'act', label: 'Actual yield (optional)', type: 'number', suf: 'g', value: 5.0, optional: true, half: true }
    ],
    compute(v) {
      const Mr = molar(v.fr), Mp = molar(v.fp);
      if (!(v.a > 0 && v.b > 0 && v.mr > 0)) UC.fail('Coefficients and mass must be positive.');
      const nr = v.mr / Mr, np = nr * v.b / v.a, th = np * Mp, py = v.act / th * 100;
      const res = [{ label: 'Theoretical yield', value: th, fmt: 'sig:6', primary: isNaN(v.act), note: 'g of ' + subs(v.fp) }, { label: 'Moles of reactant', value: nr, fmt: 'sig:6', note: 'mol' }, { label: 'Moles of product (max)', value: np, fmt: 'sig:6', note: 'mol' }];
      if (!isNaN(v.act)) res.unshift({ label: 'Percent yield', value: py, fmt: 'pct:2', primary: true, tone: py > 100 ? 'warn' : py >= 70 ? 'good' : 'bad', note: py > 100 ? 'over 100% — product likely impure or wet' : 'actual ÷ theoretical' });
      return {
        results: res,
        steps: [S.f('M(' + subs(v.fr) + ') = ' + n(Mr) + ' g/mol, M(' + subs(v.fp) + ') = ' + n(Mp) + ' g/mol'), S.f('n(reactant) = ' + n(v.mr) + ' / ' + n(Mr) + ' = ' + n(nr) + ' mol'), S.f('n(product) = n(reactant) × ' + v.b + '/' + v.a + ' = ' + n(np) + ' mol'), S.f('Theoretical yield = ' + n(np) + ' × ' + n(Mp) + ' = ' + n(th) + ' g'), !isNaN(v.act) ? S.f('% yield = ' + n(v.act) + ' / ' + n(th) + ' × 100 = ' + n(py, 4) + '%') : null]
      };
    },
    related: ['equation-balancer', 'molar-mass']
  });

  const hill = (els) => (els.includes('C') ? ['C'].concat(els.includes('H') ? ['H'] : [], els.filter((e) => e !== 'C' && e !== 'H').sort()) : els.slice().sort());
  const fmtFormula = (c) => hill(Object.keys(c)).map((e) => e + (c[e] === 1 ? '' : c[e])).join('');
  UC.add({
    id: 'empirical-formula', cat: 'chemistry', name: 'Empirical & Molecular Formula', glyph: 'CₓHᵧ',
    desc: 'Simplest whole-number formula from percent composition or masses',
    keywords: 'empirical formula molecular formula percent composition elemental analysis combustion',
    inputs: [
      { id: 'list', label: 'Element and % (or grams), one per line', type: 'textarea', value: 'C 40.00\nH 6.71\nO 53.29', rows: 5 },
      { id: 'mm', label: 'Molar mass of compound (optional)', type: 'number', suf: 'g/mol', value: 180.16, optional: true }
    ],
    compute(v) {
      const items = String(v.list).split(/[\n;,]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
        const m = /^([A-Z][a-z]?)\s*[:=]?\s*(\d*\.?\d+)\s*(%|g)?$/.exec(s);
        if (!m) UC.fail('Can’t read “' + s + '” — use e.g. “C 40.0”.');
        if (!EL[m[1]]) UC.fail('Unknown element “' + m[1] + '”.');
        return { e: m[1], x: Number(m[2]) };
      });
      if (items.length < 1) UC.fail('Enter at least one element.');
      items.forEach((it) => { it.mol = it.x / EL[it.e].m; });
      const mn = Math.min(...items.map((it) => it.mol)); if (!(mn > 0)) UC.fail('Amounts must be positive.');
      items.forEach((it) => { it.r = it.mol / mn; });
      let best = 1, bestErr = Infinity;
      for (let k = 1; k <= 12; k++) { const err = Math.max(...items.map((it) => Math.abs(it.r * k - Math.round(it.r * k)))); if (err < 0.1) { best = k; bestErr = err; break; } if (err < bestErr - 1e-9) { best = k; bestErr = err; } }
      const c = {}; items.forEach((it) => { c[it.e] = (c[it.e] || 0) + Math.round(it.r * best); });
      const emp = fmtFormula(c), em = massOf(c);
      const res = [{ label: 'Empirical formula', value: subs(emp), primary: true, note: 'empirical mass ' + n(em, 6) + ' g/mol', tone: bestErr < 0.1 ? undefined : 'warn' }];
      const steps = [S.h('Convert to moles and divide by the smallest')].concat(items.map((it) => it.e + ': ' + n(it.x) + ' ÷ ' + n(EL[it.e].m) + ' = ' + n(it.mol, 5) + ' mol → ÷ ' + n(mn, 5) + ' = ' + n(it.r, 4)));
      if (best > 1) steps.push('Ratios are not whole numbers — multiply all by <b>' + best + '</b>.');
      if (!isNaN(v.mm) && v.mm > 0) {
        const k = Math.max(1, Math.round(v.mm / em)), mc = {}; Object.keys(c).forEach((e) => { mc[e] = c[e] * k; });
        res.push({ label: 'Molecular formula', value: subs(fmtFormula(mc)), note: 'n = ' + n(v.mm) + ' / ' + n(em, 5) + ' ≈ ' + k });
        steps.push(S.f('n = M / M_empirical = ' + n(v.mm) + ' / ' + n(em, 6) + ' = ' + n(v.mm / em, 4) + ' ≈ ' + k));
      }
      const sumPct = M.sum(items.map((it) => it.x));
      if (Math.abs(sumPct - 100) > 1.5 && sumPct > 50 && sumPct < 150) steps.push(S.note('Percentages add up to ' + n(sumPct, 4) + '% — check for a missing element (often oxygen).'));
      return {
        results: res,
        tables: [{ title: 'Mole ratios', cols: ['Element', 'Given', 'Moles', 'Ratio', '× ' + best, 'Subscript'], rows: items.map((it) => [it.e, it.x, it.mol, it.r, it.r * best, Math.round(it.r * best)]), fmts: ['text', 'num:4', 'num:5', 'num:4', 'num:3', 'int'] }],
        steps
      };
    },
    related: ['molar-mass']
  });

  const TU = { s: 1, min: 60, h: 3600, d: 86400, y: 31557600 };
  const TUO = [['s', 'seconds'], ['min', 'minutes'], ['h', 'hours'], ['d', 'days'], ['y', 'years']];
  const ISO = { c14: [5730, 'y', 'Carbon-14'], u238: [4.468e9, 'y', 'Uranium-238'], u235: [7.04e8, 'y', 'Uranium-235'], k40: [1.248e9, 'y', 'Potassium-40'], pu239: [24110, 'y', 'Plutonium-239'], ra226: [1600, 'y', 'Radium-226'], cs137: [30.08, 'y', 'Caesium-137'], sr90: [28.79, 'y', 'Strontium-90'], h3: [12.32, 'y', 'Tritium (H-3)'], co60: [5.2714, 'y', 'Cobalt-60'], i131: [8.0252, 'd', 'Iodine-131'], rn222: [3.8235, 'd', 'Radon-222'], tc99m: [6.0067, 'h', 'Technetium-99m'], f18: [109.77, 'min', 'Fluorine-18'] };
  UC.add({
    id: 'half-life', cat: 'chemistry', name: 'Half-Life & Radioactive Decay', glyph: 't½', charts: true,
    desc: 'Remaining amount, decay constant and decay curve',
    keywords: 'half life radioactive decay exponential carbon dating isotope decay constant mean lifetime activity',
    inputs: [
      { id: 'iso', label: 'Isotope', type: 'select', options: Object.keys(ISO).map((k) => [k, ISO[k][2] + ' — ' + F.sig(ISO[k][0], 5) + ' ' + ISO[k][1]]).concat([['custom', 'Custom half-life']]), value: 'c14' },
      { id: 'hl', label: 'Half-life', type: 'number', value: 10, half: true, show: (v) => v.iso === 'custom' },
      { id: 'hlu', label: 'Half-life unit', type: 'select', options: TUO, value: 'd', half: true, show: (v) => v.iso === 'custom' },
      { id: 'n0', label: 'Initial amount', type: 'number', value: 100, hint: 'Any unit: g, atoms, Bq, %' },
      { id: 't', label: 'Elapsed time', type: 'number', value: 10000, half: true },
      { id: 'tu', label: 'Time unit', type: 'select', options: TUO, value: 'y', half: true }
    ],
    compute(v) {
      const [hlv, hlu] = v.iso === 'custom' ? [v.hl, v.hlu] : ISO[v.iso];
      if (!(hlv > 0)) UC.fail('Half-life must be positive.');
      const T = hlv * TU[hlu] / TU[v.tu], lam = Math.LN2 / T, N = v.n0 * Math.exp(-lam * v.t), hls = v.t / T, un = TUO.find((o) => o[0] === v.tu)[1];
      const tmax = Math.max(5 * T, v.t * 1.15), pts = M.range(121, (i) => { const x = tmax * i / 120; return { x, y: v.n0 * Math.exp(-lam * x) }; });
      return {
        results: [{ label: 'Remaining amount', value: N, fmt: 'sig:6', primary: true, note: F.pct(N / v.n0 * 100, 4) + ' of the original' }, { label: 'Decayed', value: v.n0 - N, fmt: 'sig:6' }, { label: 'Half-lives elapsed', value: hls, fmt: 'num:4' }, { label: 'Decay constant λ', value: lam, fmt: 'sig:5', note: 'per ' + un.replace(/s$/, '') }, { label: 'Mean lifetime τ', value: 1 / lam, fmt: 'sig:5', note: un }, { label: 'Time to 1% remaining', value: Math.log(100) / lam, fmt: 'sig:5', note: un }],
        charts: [{ type: 'line', title: 'Decay curve', sub: 'N(t) = N₀ · (½)^(t / t½)', wide: true, xLinear: true, xTitle: 'Time (' + un + ')', yTitle: 'Amount', labels: null, series: [{ label: 'Remaining', data: pts, fill: true }, { label: 'Now', type: 'scatter', data: [{ x: v.t, y: N }], color: UC.color(3), radius: 6 }] }],
        steps: [S.f('t½ = ' + n(T) + ' ' + un + ',  λ = ln 2 / t½ = ' + n(lam)), S.f('N = N₀ · e^(−λt) = ' + n(v.n0) + ' · e^(−' + n(lam * v.t) + ') = ' + n(N)), S.f('Equivalently N = N₀ · (½)^(' + n(hls, 5) + ')')]
      };
    },
    related: ['arrhenius']
  });

  UC.add({
    id: 'arrhenius', cat: 'chemistry', name: 'Arrhenius Equation', glyph: 'e^−Ea/RT', charts: true,
    desc: 'Rate constant vs temperature, or activation energy from two rates',
    keywords: 'arrhenius equation activation energy rate constant temperature kinetics pre-exponential factor',
    inputs: [
      { id: 'mode', label: 'Mode', type: 'select', seg: true, options: [['k', 'k from Ea & A'], ['ea', 'Ea from two rates']], value: 'k' },
      { id: 'ea', label: 'Activation energy Ea', type: 'number', suf: 'kJ/mol', value: 50, half: true, show: (v) => v.mode === 'k' },
      { id: 'A', label: 'Pre-exponential factor A', type: 'number', suf: 's⁻¹', value: 1e10, half: true, show: (v) => v.mode === 'k' },
      { id: 'k1', label: 'Rate constant k₁', type: 'number', value: 0.0012, half: true, show: (v) => v.mode === 'ea' },
      { id: 'k2', label: 'Rate constant k₂', type: 'number', value: 0.0039, half: true, show: (v) => v.mode === 'ea' },
      { id: 'T1', label: 'Temperature T₁', type: 'number', suf: '°C', value: 25, half: true },
      { id: 'T2', label: 'Temperature T₂', type: 'number', suf: '°C', value: 45, half: true }
    ],
    compute(v) {
      const T1 = v.T1 + 273.15, T2 = v.T2 + 273.15;
      if (!(T1 > 0 && T2 > 0)) UC.fail('Temperatures must be above absolute zero.');
      let Ea, A;
      if (v.mode === 'k') { Ea = v.ea * 1000; A = v.A; }
      else { if (!(v.k1 > 0 && v.k2 > 0)) UC.fail('Rate constants must be positive.'); if (T1 === T2) UC.fail('Use two different temperatures.'); Ea = R * Math.log(v.k2 / v.k1) / (1 / T1 - 1 / T2); A = v.k1 * Math.exp(Ea / (R * T1)); }
      const k = (T) => A * Math.exp(-Ea / (R * T)), k1 = k(T1), k2 = k(T2);
      const d2 = Ea > 0 ? 1 / (1 / T1 - R * Math.LN2 / Ea) - T1 : NaN;
      const lo = Math.min(v.T1, v.T2) - 25, hi = Math.max(v.T1, v.T2) + 25;
      const ts = M.range(61, (i) => lo + (hi - lo) * i / 60).filter((t) => t > -273);
      return {
        results: [v.mode === 'k' ? { label: 'k at T₂ (' + n(v.T2, 4) + ' °C)', value: k2, fmt: 'sig:5', primary: true, note: 'k at T₁ = ' + n(k1, 5) } : { label: 'Activation energy Ea', value: Ea / 1000, fmt: 'sig:5', primary: true, note: 'kJ/mol' }, { label: 'Rate ratio k₂ / k₁', value: k2 / k1, fmt: 'sig:5' }, { label: 'k at T₁', value: k1, fmt: 'sig:5' }, { label: 'Pre-exponential A', value: A, fmt: 'sig:5' }, { label: 'Rate doubles every', value: d2, fmt: 'num:2', note: '°C near T₁' }, v.mode === 'k' ? { label: 'Ea', value: Ea / 1000, fmt: 'sig:5', note: 'kJ/mol' } : null].filter(Boolean),
        charts: [{ type: 'line', title: 'Rate constant vs temperature', xLinear: true, xTitle: 'T (°C)', yTitle: 'k', labels: null, series: [{ label: 'k', data: ts.map((t) => ({ x: t, y: k(t + 273.15) })), fill: true }, { label: 'T₁, T₂', type: 'scatter', data: [{ x: v.T1, y: k1 }, { x: v.T2, y: k2 }], color: UC.color(3), radius: 5 }] },
          { type: 'line', title: 'Arrhenius plot', sub: 'ln k vs 1000/T — slope = −Ea/R', xLinear: true, xTitle: '1000 / T (K⁻¹)', yTitle: 'ln k', beginAtZero: false, labels: null, series: [{ label: 'ln k', data: ts.map((t) => ({ x: 1000 / (t + 273.15), y: Math.log(k(t + 273.15)) })), color: UC.color(1), tension: 0 }] }],
        steps: [v.mode === 'ea' ? S.f('Ea = R · ln(k₂/k₁) / (1/T₁ − 1/T₂) = 8.314 × ' + n(Math.log(v.k2 / v.k1), 5) + ' / ' + n(1 / T1 - 1 / T2, 5) + ' = ' + n(Ea) + ' J/mol') : null, S.f('k = A · e^(−Ea / RT)'), S.f('k₁ = ' + n(A, 5) + ' · e^(−' + n(Ea) + ' / (8.314 × ' + n(T1) + ')) = ' + n(k1, 5)), S.f('k₂ = ' + n(A, 5) + ' · e^(−' + n(Ea) + ' / (8.314 × ' + n(T2) + ')) = ' + n(k2, 5))]
      };
    },
    related: ['half-life', 'gibbs-free-energy']
  });

  const CP = { water: [4.184, 'Water (liquid)'], ice: [2.09, 'Ice'], steam: [2.01, 'Steam'], al: [0.897, 'Aluminium'], cu: [0.385, 'Copper'], fe: [0.449, 'Iron'], steel: [0.49, 'Steel'], au: [0.129, 'Gold'], ag: [0.235, 'Silver'], pb: [0.129, 'Lead'], glass: [0.84, 'Glass'], etoh: [2.44, 'Ethanol'], air: [1.005, 'Air (cp)'], wood: [1.7, 'Wood'], concrete: [0.88, 'Concrete'] };
  UC.add({
    id: 'specific-heat', cat: 'chemistry', name: 'Heat Energy (q = mcΔT)', glyph: 'mcΔT',
    desc: 'Heat absorbed/released, mass, specific heat or temperature change',
    keywords: 'specific heat capacity q mc delta t calorimetry heat energy joules calories temperature change',
    inputs: [
      { id: 'solve', label: 'Solve for', type: 'select', seg: true, options: [['q', 'Heat q'], ['m', 'Mass'], ['c', 'Specific heat'], ['dT', 'Final temp']], value: 'q' },
      { id: 'mat', label: 'Substance', type: 'select', options: Object.keys(CP).map((k) => [k, CP[k][1] + ' — ' + CP[k][0] + ' J/g·°C']).concat([['custom', 'Custom']]), value: 'water', show: (v) => v.solve !== 'c' },
      { id: 'c', label: 'Specific heat c', type: 'number', suf: 'J/(g·°C)', value: 4.184, show: (v) => v.solve !== 'c' && v.mat === 'custom' },
      { id: 'q', label: 'Heat q', type: 'number', suf: 'J', value: 50000, show: (v) => v.solve !== 'q' },
      { id: 'm', label: 'Mass', type: 'number', suf: 'g', value: 500, show: (v) => v.solve !== 'm' },
      { id: 'Ti', label: 'Initial temperature', type: 'number', suf: '°C', value: 20, half: true },
      { id: 'Tf', label: 'Final temperature', type: 'number', suf: '°C', value: 80, half: true, show: (v) => v.solve !== 'dT' }
    ],
    compute(v) {
      let c = v.solve === 'c' ? NaN : v.mat === 'custom' ? v.c : CP[v.mat][0], q = v.q, m = v.m, dT = v.Tf - v.Ti, Tf = v.Tf;
      if (v.solve === 'q') q = m * c * dT;
      else if (v.solve === 'm') { if (!(c * dT)) UC.fail('ΔT and c must be non-zero.'); m = q / (c * dT); }
      else if (v.solve === 'c') { if (!(m * dT)) UC.fail('Mass and ΔT must be non-zero.'); c = q / (m * dT); }
      else { if (!(m * c)) UC.fail('Mass and c must be non-zero.'); dT = q / (m * c); Tf = v.Ti + dT; }
      const main = { q: [q, 'J', 'Heat energy q'], m: [m, 'g', 'Mass'], c: [c, 'J/(g·°C)', 'Specific heat c'], dT: [Tf, '°C', 'Final temperature'] }[v.solve];
      return {
        results: [{ label: main[2], value: main[0], fmt: 'sig:6', primary: true, note: main[1] + (v.solve === 'q' ? (q >= 0 ? ' absorbed' : ' released') : '') }, { label: 'Heat', value: q / 1000, fmt: 'sig:5', note: 'kJ · ' + n(q / 4184, 5) + ' kcal · ' + n(q / 1055.056, 5) + ' BTU' }, { label: 'Temperature change ΔT', value: dT, fmt: 'sig:5', note: '°C (= K)' }, { label: 'Heat capacity m·c', value: m * c, fmt: 'sig:5', note: 'J/°C' }, { label: 'Electric energy', value: q / 3.6e6, fmt: 'sig:4', note: 'kWh' }],
        steps: [S.f('q = m · c · ΔT'), S.f({ q: 'q = ' + n(m) + ' × ' + n(c) + ' × ' + n(dT) + ' = ' + n(q) + ' J', m: 'm = q / (c·ΔT) = ' + n(q) + ' / (' + n(c) + ' × ' + n(dT) + ') = ' + n(m) + ' g', c: 'c = q / (m·ΔT) = ' + n(q) + ' / (' + n(m) + ' × ' + n(dT) + ') = ' + n(c), dT: 'ΔT = q / (m·c) = ' + n(dT) + ' °C → T_f = ' + n(Tf) + ' °C' }[v.solve]), S.note('Assumes no phase change within the temperature range.')]
      };
    },
    related: ['gibbs-free-energy']
  });

  UC.add({
    id: 'gibbs-free-energy', cat: 'chemistry', name: 'Gibbs Free Energy (ΔG = ΔH − TΔS)', glyph: 'ΔG', charts: true,
    desc: 'Spontaneity, equilibrium constant and crossover temperature',
    keywords: 'gibbs free energy enthalpy entropy spontaneous spontaneity equilibrium constant thermodynamics',
    inputs: [
      { id: 'dH', label: 'Enthalpy change ΔH', type: 'number', suf: 'kJ/mol', value: -92.2, half: true },
      { id: 'dS', label: 'Entropy change ΔS', type: 'number', suf: 'J/(mol·K)', value: -198.7, half: true },
      { id: 'T', label: 'Temperature', type: 'number', value: 298.15, half: true },
      { id: 'tu', label: 'Unit', type: 'select', options: TO.slice(1, 2).concat(TO.slice(0, 1)), value: 'K', half: true }
    ],
    compute(v) {
      const T = toK(v.T, v.tu); if (!(T > 0)) UC.fail('Temperature must be above absolute zero.');
      const dG = v.dH - T * v.dS / 1000, K = Math.exp(-dG * 1000 / (R * T)), Tc = v.dS ? v.dH * 1000 / v.dS : NaN;
      const kind = v.dH < 0 && v.dS > 0 ? 'Spontaneous at all temperatures' : v.dH > 0 && v.dS < 0 ? 'Non-spontaneous at all temperatures' : v.dH < 0 ? 'Spontaneous below ' + n(Tc, 5) + ' K' : 'Spontaneous above ' + n(Tc, 5) + ' K';
      const tmax = Math.max(1000, T * 2, Tc > 0 ? Tc * 1.5 : 0), pts = M.range(81, (i) => { const t = tmax * i / 80; return { x: t, y: v.dH - t * v.dS / 1000 }; });
      return {
        results: [{ label: 'ΔG', value: dG, fmt: 'num:3', primary: true, note: 'kJ/mol — ' + (dG < 0 ? 'spontaneous' : dG > 0 ? 'non-spontaneous' : 'at equilibrium') + ' at ' + n(T, 5) + ' K', tone: dG < 0 ? 'good' : 'bad' }, { label: 'Equilibrium constant K', value: K, fmt: K > 1e6 || K < 1e-4 ? 'sci:4' : 'sig:5' }, { label: 'Crossover temperature', value: Tc > 0 ? Tc : NaN, fmt: 'num:2', note: Tc > 0 ? 'K · ' + n(Tc - 273.15, 5) + ' °C (ΔG = 0)' : 'none — sign never changes' }, { label: 'Behaviour', value: kind }, { label: 'TΔS term', value: T * v.dS / 1000, fmt: 'num:3', note: 'kJ/mol' }],
        charts: [{ type: 'line', title: 'ΔG vs temperature', sub: 'below zero = spontaneous', wide: true, xLinear: true, xTitle: 'T (K)', yTitle: 'ΔG (kJ/mol)', beginAtZero: false, labels: null, series: [{ label: 'ΔG', data: pts, tension: 0 }, { label: 'ΔG = 0', data: [{ x: 0, y: 0 }, { x: tmax, y: 0 }], color: UC.color(8), dashed: true, width: 1 }, { label: 'Your T', type: 'scatter', data: [{ x: T, y: dG }], color: UC.color(3), radius: 6 }] }],
        steps: [S.f('ΔG = ΔH − TΔS = ' + n(v.dH) + ' − ' + n(T) + ' × (' + n(v.dS) + ' / 1000) = ' + n(dG) + ' kJ/mol'), S.f('K = e^(−ΔG / RT) = e^(' + n(-dG * 1000 / (R * T), 5) + ') = ' + F.sci(K, 4)), Tc > 0 ? S.f('T(ΔG = 0) = ΔH / ΔS = ' + n(v.dH * 1000) + ' / ' + n(v.dS) + ' = ' + n(Tc) + ' K') : null]
      };
    },
    related: ['arrhenius', 'specific-heat']
  });

  const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
  const fr = (p, q) => { if (q < 0n) { p = -p; q = -q; } const g = bgcd(p, q) || 1n; return [p / g, q / g]; };
  const fsub = (a, b) => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]), fmul = (a, b) => fr(a[0] * b[0], a[1] * b[1]), fdiv = (a, b) => fr(a[0] * b[1], a[1] * b[0]);
  function balance(eq) {
    const sides = String(eq).trim().split(/\s*(?:<=>|<->|⇌|⟶|→|->|=>|=)\s*/);
    if (sides.length !== 2 || !sides[0] || !sides[1]) UC.fail('Write one reaction with an arrow or “=”, e.g. Fe + O2 = Fe2O3.');
    const sp = sides.map((s) => s.split(/\s*\+\s*/).map((x) => x.trim().replace(/^\d+\s*(?=[A-Z([{])/, '')).filter(Boolean));
    const species = sp[0].concat(sp[1]), nr = sp[0].length;
    const comps = species.map(parseFormula), els = [];
    comps.forEach((c) => Object.keys(c).forEach((e) => { if (!els.includes(e)) els.push(e); }));
    for (const e of els) { const l = comps.slice(0, nr).some((c) => c[e]), r = comps.slice(nr).some((c) => c[e]); if (l !== r) UC.fail('Element ' + e + ' appears only on the ' + (l ? 'left' : 'right') + ' side — the equation can’t be balanced.'); }
    const m = species.length, A = els.map((e) => comps.map((c, j) => fr(BigInt((c[e] || 0) * (j < nr ? 1 : -1)), 1n)));
    const piv = []; let row = 0;
    for (let col = 0; col < m && row < A.length; col++) {
      let p = row; while (p < A.length && A[p][col][0] === 0n) p++;
      if (p === A.length) continue;
      [A[row], A[p]] = [A[p], A[row]];
      const pv = A[row][col]; A[row] = A[row].map((x) => fdiv(x, pv));
      for (let r = 0; r < A.length; r++) if (r !== row && A[r][col][0] !== 0n) { const f = A[r][col]; A[r] = A[r].map((x, j) => fsub(x, fmul(f, A[row][j]))); }
      piv.push(col); row++;
    }
    const free = M.range(m).filter((c) => !piv.includes(c));
    if (free.length === 0) UC.fail('Only the trivial solution exists — check the formulas.');
    if (free.length > 1) UC.fail('This equation has ' + free.length + ' independent ways to balance (it mixes several reactions). Add or remove species to make it unique.');
    const x = M.range(m, () => [0n, 1n]); x[free[0]] = [1n, 1n];
    piv.forEach((c, r) => { x[c] = fr(-A[r][free[0]][0], A[r][free[0]][1]); });
    let L = 1n; x.forEach((q) => { L = L / bgcd(L, q[1]) * q[1]; });
    let ints = x.map((q) => q[0] * (L / q[1])); let g = 0n; ints.forEach((q) => { g = bgcd(g, q); }); ints = ints.map((q) => q / g);
    if (ints.every((q) => q <= 0n)) ints = ints.map((q) => -q);
    if (ints.some((q) => q <= 0n)) UC.fail('No balance with all-positive coefficients — a species is probably on the wrong side.');
    return { species, nr, comps, els, coef: ints.map(Number) };
  }
  UC.chem.balance = balance;
  UC.add({
    id: 'equation-balancer', cat: 'chemistry', name: 'Chemical Equation Balancer', glyph: '⇌', popular: true,
    desc: 'Balance any chemical equation with smallest whole-number coefficients',
    keywords: 'balance chemical equation balancer reaction coefficients stoichiometry combustion redox',
    inputs: [
      { id: 'eq', label: 'Unbalanced equation', type: 'text', value: 'C3H8 + O2 = CO2 + H2O', placeholder: 'e.g. Fe + O2 = Fe2O3' },
      { type: 'info', html: 'Separate species with <b>+</b> and sides with <b>=</b> or <b>→</b>. Try <code>KMnO4 + HCl = KCl + MnCl2 + H2O + Cl2</code> or <code>Ca3(PO4)2 + H2SO4 = CaSO4 + H3PO4</code>.' }
    ],
    compute(v) {
      const b = balance(v.eq), side = (from, to) => b.species.slice(from, to).map((s, i) => (b.coef[from + i] === 1 ? '' : b.coef[from + i] + ' ') + subs(s)).join(' + ');
      const txt = side(0, b.nr) + ' → ' + side(b.nr, b.species.length);
      const cnt = (e, from, to) => M.sum(b.comps.slice(from, to).map((c, i) => (c[e] || 0) * b.coef[from + i]));
      const letters = 'abcdefghijklmnopqrstuvwxyz';
      const term = (e, from, to) => b.comps.slice(from, to).map((c, i) => (c[e] ? (c[e] === 1 ? '' : c[e]) + letters[from + i] : null)).filter(Boolean).join(' + ');
      const mass = (from, to) => M.sum(b.comps.slice(from, to).map((c, i) => massOf(c) * b.coef[from + i]));
      return {
        results: [{ label: 'Balanced equation', value: txt, primary: true }, { label: 'Coefficients', value: b.coef.join(' : ') }, { label: 'Mass of reactants', value: mass(0, b.nr), fmt: 'num:3', note: 'g per reaction “mole”' }, { label: 'Mass of products', value: mass(b.nr, b.species.length), fmt: 'num:3', note: 'g — mass is conserved' }],
        tables: [{ title: 'Atom check', cols: ['Element', 'Reactants', 'Products'], rows: b.els.map((e) => [e, cnt(e, 0, b.nr), cnt(e, b.nr, b.species.length)]), fmts: ['text', 'int', 'int'] }],
        steps: [S.h('Assign unknown coefficients')].concat([b.species.map((s, i) => letters[i] + ' · ' + subs(s)).join(',  ')], [S.h('One equation per element')], b.els.map((e) => S.f(e + ':  ' + term(e, 0, b.nr) + ' = ' + term(e, b.nr, b.species.length))), [S.h('Solve (exact fractions) and scale to the smallest integers')], [b.species.map((s, i) => letters[i] + ' = ' + b.coef[i]).join(',  ')])
      };
    },
    related: ['percent-yield', 'molar-mass'],
    about: '<p>Each element gives one linear equation (atoms in = atoms out). The coefficients are the null space of that element-by-species matrix, found here by exact Gauss–Jordan elimination with rational numbers and scaled to the smallest whole numbers.</p>'
  });

  const SOLV = { water: [0.512, 1.86, 100, 0, 'Water'], benzene: [2.53, 5.12, 80.1, 5.5, 'Benzene'], ethanol: [1.22, 1.99, 78.37, -114.6, 'Ethanol'], chloroform: [3.63, 4.68, 61.2, -63.5, 'Chloroform'], cyclohexane: [2.79, 20.0, 80.74, 6.55, 'Cyclohexane'], acetic: [3.07, 3.9, 118.1, 16.6, 'Acetic acid'], camphor: [5.95, 37.8, 204, 179.8, 'Camphor'] };
  UC.add({
    id: 'colligative', cat: 'chemistry', name: 'Boiling/Freezing Point & Osmotic Pressure', glyph: 'ΔTb',
    desc: 'Colligative properties: ΔTb = iKbm, ΔTf = iKfm, Π = iMRT',
    keywords: 'colligative properties boiling point elevation freezing point depression osmotic pressure van t hoff factor molality',
    inputs: [
      { id: 'solv', label: 'Solvent', type: 'select', options: Object.keys(SOLV).map((k) => [k, SOLV[k][4] + ' (Kb ' + SOLV[k][0] + ', Kf ' + SOLV[k][1] + ')']), value: 'water' },
      { id: 'i', label: 'van ’t Hoff factor i', type: 'select', options: [['1', '1 — non-electrolyte (sugar, urea)'], ['2', '2 — NaCl, KBr'], ['3', '3 — CaCl₂, Na₂SO₄'], ['4', '4 — FeCl₃, K₃PO₄'], ['custom', 'Custom']], value: '2' },
      { id: 'ic', label: 'Custom i', type: 'number', value: 1.9, show: (v) => v.i === 'custom' },
      { id: 'b', label: 'Molality', type: 'number', suf: 'mol/kg', value: 0.5, half: true },
      { id: 'c', label: 'Molarity (for Π)', type: 'number', suf: 'mol/L', value: 0.5, half: true },
      { id: 'T', label: 'Temperature (for Π)', type: 'number', suf: '°C', value: 25 }
    ],
    compute(v) {
      const s = SOLV[v.solv], i = v.i === 'custom' ? v.ic : Number(v.i), T = v.T + 273.15;
      const dTb = i * s[0] * v.b, dTf = i * s[1] * v.b, Pi = i * v.c * RL * T;
      return {
        results: [{ label: 'Boiling point', value: s[2] + dTb, fmt: 'num:3', primary: true, note: '°C (ΔTb = +' + n(dTb, 4) + ' °C)' }, { label: 'Freezing point', value: s[3] - dTf, fmt: 'num:3', note: '°C (ΔTf = −' + n(dTf, 4) + ' °C)' }, { label: 'Osmotic pressure Π', value: Pi, fmt: 'sig:5', note: 'atm · ' + n(Pi * 101.325, 5) + ' kPa' }, { label: 'Effective particle molality', value: i * v.b, fmt: 'sig:4', note: 'osmol/kg' }],
        steps: [S.f('ΔTb = i·Kb·m = ' + n(i) + ' × ' + s[0] + ' × ' + n(v.b) + ' = ' + n(dTb, 5) + ' °C'), S.f('ΔTf = i·Kf·m = ' + n(i) + ' × ' + s[1] + ' × ' + n(v.b) + ' = ' + n(dTf, 5) + ' °C'), S.f('Π = i·M·R·T = ' + n(i) + ' × ' + n(v.c) + ' × 0.08206 × ' + n(T) + ' = ' + n(Pi, 5) + ' atm'), S.note('Ideal dilute-solution approximations; real electrolytes have i slightly below the ideal value.')]
      };
    },
    related: ['solution-concentration', 'molarity']
  });
})(window.UC);
