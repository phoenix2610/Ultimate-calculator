(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step;
  const UNIT = (d) => ({ id: 'u', label: 'Units', type: 'select', seg: true, options: [['c', '°C (metric)'], ['f', '°F (US)']], value: d || 'c' });
  const tIn = (id, label, c, f, x) => [Object.assign({ id: id + 'C', label, type: 'number', suf: '°C', value: c, show: (v) => v.u !== 'f' }, x), Object.assign({ id: id + 'F', label, type: 'number', suf: '°F', value: f, show: (v) => v.u === 'f' }, x)];
  const tc = (v, id) => (v.u === 'f' ? (v[id + 'F'] - 32) / 1.8 : v[id + 'C']);
  const tShow = (v, c, d) => (v.u === 'f' ? F.num(c * 1.8 + 32, d == null ? 1 : d) + ' °F' : F.num(c, d == null ? 1 : d) + ' °C');
  const tVal = (v, c) => (v.u === 'f' ? c * 1.8 + 32 : c);
  const dShow = (v, d) => (v.u === 'f' ? F.num(d * 1.8, 1) + ' °F' : F.num(d, 1) + ' °C');
  const tU = (v) => (v.u === 'f' ? '°F' : '°C');
  const RH = (x) => Object.assign({ id: 'rh', label: 'Relative humidity', type: 'number', suf: '%', value: 60, slider: [1, 100, 1] }, x);
  const MA = 17.625, MB = 243.04;
  const dewPoint = (t, rh) => { const g = Math.log(rh / 100) + MA * t / (MB + t); return MB * g / (MA - g); };
  const rhFrom = (t, td) => 100 * Math.exp(MA * td / (MB + td) - MA * t / (MB + t));
  const satVP = (t) => 6.1121 * Math.exp((18.678 - t / 234.5) * (t / (257.14 + t)));
  const chkRH = (rh) => { if (!(rh > 0 && rh <= 100)) UC.fail('Relative humidity must be between 0 and 100%.'); };
  const rhRange = M.range(19, (i) => 10 + i * 5);

  function heatIndexF(T, R) {
    let hi = 0.5 * (T + 61 + (T - 68) * 1.2 + R * 0.094);
    if ((hi + T) / 2 < 80) return { hi, how: 'simple' };
    hi = -42.379 + 2.04901523 * T + 10.14333127 * R - 0.22475541 * T * R - 0.00683783 * T * T - 0.05481717 * R * R + 0.00122874 * T * T * R + 0.00085282 * T * R * R - 0.00000199 * T * T * R * R;
    let adj = 0;
    if (R < 13 && T >= 80 && T <= 112) adj = -((13 - R) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
    else if (R > 85 && T >= 80 && T <= 87) adj = ((R - 85) / 10) * ((87 - T) / 5);
    return { hi: hi + adj, how: 'rothfusz', adj };
  }
  UC.add({
    id: 'heat-index', cat: 'weather', name: 'Heat Index', glyph: 'HI', popular: true, charts: true,
    desc: 'How hot it really feels — NWS Rothfusz regression',
    keywords: 'heat index feels like humidity temperature apparent heat stress nws',
    related: ['humidex', 'wet-bulb', 'dew-point', 'apparent-temp'],
    inputs: [UNIT('f')].concat(tIn('t', 'Air temperature', 32, 90), [RH({ value: 70 })]),
    compute(v) {
      chkRH(v.rh);
      const T = tc(v, 't') * 1.8 + 32, r = heatIndexF(T, v.rh), hi = r.hi, hiC = (hi - 32) / 1.8;
      const cat = hi < 80 ? ['No extra heat risk', 'good'] : hi < 90 ? ['Caution — fatigue possible with prolonged exposure', 'warn'] : hi < 103 ? ['Extreme caution — heat cramps & exhaustion possible', 'warn'] : hi < 125 ? ['Danger — heat exhaustion likely, heat stroke possible', 'bad'] : ['Extreme danger — heat stroke highly likely', 'bad'];
      const Tc = (T - 32) / 1.8;
      return {
        results: [
          { label: 'Heat index (feels like)', value: tShow(v, hiC), primary: true, note: cat[0], tone: cat[1] },
          { label: v.u === 'f' ? 'In °C' : 'In °F', value: v.u === 'f' ? F.num(hiC, 1) + ' °C' : F.num(hi, 1) + ' °F' },
          { label: 'Feels hotter by', value: dShow(v, hiC - Tc), note: 'vs. air temperature' },
          { label: 'Dew point', value: tShow(v, dewPoint(Tc, v.rh)) }
        ],
        charts: [{ type: 'line', title: 'Heat index vs humidity', sub: 'at ' + tShow(v, Tc, 0), xLinear: true, xTitle: 'Relative humidity (%)', yTitle: 'Heat index (' + tU(v) + ')', beginAtZero: false,
          series: [{ label: 'Heat index', data: rhRange.map((h) => ({ x: h, y: tVal(v, (heatIndexF(T, h).hi - 32) / 1.8) })), fill: true }, { label: 'You', type: 'scatter', data: [{ x: v.rh, y: tVal(v, hiC) }], color: UC.color(3), radius: 7 }] }],
        steps: r.how === 'simple'
          ? [S.f('HI = 0.5 × [T + 61 + (T − 68) × 1.2 + RH × 0.094]'), 'T = ' + F.num(T, 1) + ' °F, RH = ' + v.rh + '% → HI = ' + F.num(hi, 1) + ' °F', S.note('The simple formula is used because the average of HI and T is below 80 °F.')]
          : [S.f('HI = −42.379 + 2.04901523T + 10.14333127RH − 0.22475541T·RH − 0.00683783T² − 0.05481717RH² + 0.00122874T²RH + 0.00085282T·RH² − 0.00000199T²RH²'), 'T = ' + F.num(T, 1) + ' °F, RH = ' + v.rh + '%', r.adj ? 'Low/high-humidity adjustment: ' + F.num(r.adj, 2) + ' °F' : 'No humidity adjustment needed', 'Heat index = <b>' + F.num(hi, 1) + ' °F</b> (' + F.num(hiC, 1) + ' °C)'],
        note: T < 80 ? 'The heat index is designed for temperatures of about 80 °F (27 °C) and above.' : 'Heat index assumes shade and light wind — full sun can add up to 15 °F (8 °C).'
      };
    },
    about: '<p>The US National Weather Service heat index combines air temperature and relative humidity. It uses the Rothfusz regression with Steadman’s adjustments for very dry (RH &lt; 13%) and very humid (RH &gt; 85%) air. Risk bands: 80–90 °F caution, 90–103 °F extreme caution, 103–124 °F danger, 125 °F+ extreme danger.</p>'
  });

  const wcF = (T, V) => 35.74 + 0.6215 * T - 35.75 * Math.pow(V, 0.16) + 0.4275 * T * Math.pow(V, 0.16);
  UC.add({
    id: 'wind-chill', cat: 'weather', name: 'Wind Chill', glyph: 'WC', popular: true, charts: true,
    desc: 'NWS/Environment Canada wind chill and frostbite time',
    keywords: 'wind chill feels like cold frostbite temperature wind speed winter',
    related: ['apparent-temp', 'beaufort', 'heat-index'],
    inputs: [{ id: 'u', label: 'Units', type: 'select', seg: true, options: [['f', '°F & mph'], ['c', '°C & km/h']], value: 'f' }].concat(tIn('t', 'Air temperature', -18, 0, { half: true }), [
      { id: 'mph', label: 'Wind speed', type: 'number', suf: 'mph', value: 15, half: true, show: (v) => v.u === 'f' },
      { id: 'kmh', label: 'Wind speed', type: 'number', suf: 'km/h', value: 25, half: true, show: (v) => v.u !== 'f' }]),
    compute(v) {
      const T = tc(v, 't') * 1.8 + 32, V = v.u === 'f' ? v.mph : v.kmh / 1.609344;
      if (V < 0) UC.fail('Wind speed cannot be negative.');
      const valid = T <= 50 && V >= 3, wc = valid ? wcF(T, V) : T, wcC = (wc - 32) / 1.8;
      const fb = wc > -18 ? ['Low risk (> 30 min)', 'good'] : wc > -33 ? ['≈ 30 minutes', 'warn'] : wc > -48 ? ['≈ 10 minutes', 'bad'] : ['5 minutes or less', 'bad'];
      const speeds = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
      const sp = (s) => (v.u === 'f' ? s : Math.round(s * 1.609344));
      return {
        results: [
          { label: 'Wind chill', value: tShow(v, wcC), primary: true, tone: fb[1], note: valid ? 'feels-like temperature on exposed skin' : 'Wind chill only defined for T ≤ 50 °F (10 °C) and wind ≥ 3 mph (4.8 km/h)' },
          { label: v.u === 'f' ? 'In °C' : 'In °F', value: v.u === 'f' ? F.num(wcC, 1) + ' °C' : F.num(wc, 1) + ' °F' },
          { label: 'Frostbite on exposed skin', value: fb[0], tone: fb[1] },
          { label: 'Chill effect', value: dShow(v, wcC - (T - 32) / 1.8) }
        ],
        charts: [{ type: 'line', title: 'Wind chill vs wind speed', sub: 'at ' + tShow(v, (T - 32) / 1.8, 0), labels: speeds.map((s) => sp(s) + (v.u === 'f' ? ' mph' : ' km/h')), series: [{ label: 'Wind chill', data: speeds.map((s) => tVal(v, (wcF(T, s) - 32) / 1.8)), fill: true, color: UC.color(2) }], beginAtZero: false, yTitle: tU(v) }],
        tables: [{ title: 'Wind chill table', cols: ['Wind', 'Wind chill', 'Frostbite'], rows: speeds.map((s) => { const w = wcF(T, s); return [sp(s) + (v.u === 'f' ? ' mph' : ' km/h'), tShow(v, (w - 32) / 1.8), w > -18 ? '> 30 min' : w > -33 ? '≈ 30 min' : w > -48 ? '≈ 10 min' : '≤ 5 min']; }) }],
        steps: [S.f('WC = 35.74 + 0.6215T − 35.75V^0.16 + 0.4275T·V^0.16  (T in °F, V in mph)'), 'T = ' + F.num(T, 1) + ' °F, V = ' + F.num(V, 1) + ' mph, V^0.16 = ' + F.num(Math.pow(Math.max(V, 0), 0.16), 4), 'WC = <b>' + F.num(wc, 1) + ' °F</b> (' + F.num(wcC, 1) + ' °C)', S.note('Metric form: 13.12 + 0.6215T − 11.37V^0.16 + 0.3965T·V^0.16 (°C, km/h) — identical result.')]
      };
    },
    about: '<p>The 2001 JAG/TI wind chill index used by the US NWS and Environment Canada models heat loss from a face at walking speed with wind measured at 10 m. Frostbite times assume exposed, dry skin of an adult.</p>'
  });

  UC.add({
    id: 'dew-point', cat: 'weather', name: 'Dew Point & Relative Humidity', glyph: 'Td', popular: true, charts: true,
    desc: 'Dew point from humidity — or humidity from dew point (Magnus)',
    keywords: 'dew point relative humidity rh magnus absolute humidity condensation comfort',
    related: ['heat-index', 'humidex', 'cloud-base', 'wet-bulb'],
    inputs: [UNIT(), { id: 'm', label: 'Find', type: 'select', seg: true, options: [['td', 'Dew point'], ['rh', 'Relative humidity']], value: 'td' }].concat(tIn('t', 'Air temperature', 25, 77),
      [RH({ show: (v) => v.m !== 'rh' }),
        { id: 'dC', label: 'Dew point', type: 'number', suf: '°C', value: 16.7, show: (v) => v.m === 'rh' && v.u !== 'f' },
        { id: 'dF', label: 'Dew point', type: 'number', suf: '°F', value: 62, show: (v) => v.m === 'rh' && v.u === 'f' }]),
    compute(v) {
      const t = tc(v, 't');
      let td, rh;
      if (v.m === 'rh') { td = tc(v, 'd'); if (td > t) UC.fail('Dew point cannot exceed air temperature.'); rh = rhFrom(t, td); } else { chkRH(v.rh); rh = v.rh; td = dewPoint(t, rh); }
      const e = satVP(t) * rh / 100, ah = 216.7 * e / (273.15 + t);
      const comfort = td < 10 ? ['Dry', 'good'] : td < 13 ? ['Comfortable', 'good'] : td < 16 ? ['Pleasant', 'good'] : td < 18 ? ['Slightly humid', 'warn'] : td < 21 ? ['Humid — uncomfortable for many', 'warn'] : td < 24 ? ['Very humid', 'bad'] : ['Oppressive', 'bad'];
      const g = Math.log(rh / 100) + MA * t / (MB + t);
      return {
        results: [
          v.m === 'rh' ? { label: 'Relative humidity', value: rh, fmt: 'pct:1', primary: true, note: comfort[0], tone: comfort[1] } : { label: 'Dew point', value: tShow(v, td), primary: true, note: comfort[0], tone: comfort[1] },
          v.m === 'rh' ? { label: 'Dew point', value: tShow(v, td) } : { label: 'Relative humidity', value: rh, fmt: 'pct:1' },
          { label: 'Dew-point depression', value: dShow(v, t - td), note: 'T − Td' },
          { label: 'Vapour pressure', value: e, fmt: 'num:2', note: 'hPa (saturation ' + F.num(satVP(t), 2) + ')' },
          { label: 'Absolute humidity', value: ah, fmt: 'num:2', note: 'g/m³' }
        ],
        charts: [{ type: 'line', title: 'Dew point vs relative humidity', sub: 'at ' + tShow(v, t, 0), xLinear: true, xTitle: 'Relative humidity (%)', yTitle: tU(v), beginAtZero: false,
          series: [{ label: 'Dew point', data: rhRange.map((h) => ({ x: h, y: tVal(v, dewPoint(t, h)) })), fill: true }, { label: 'You', type: 'scatter', data: [{ x: rh, y: tVal(v, td) }], color: UC.color(3), radius: 7 }] }],
        steps: v.m === 'rh'
          ? [S.f('RH = 100 × exp[a·Td/(b+Td) − a·T/(b+T)],  a = 17.625, b = 243.04 °C'), 'T = ' + F.num(t, 2) + ' °C, Td = ' + F.num(td, 2) + ' °C → RH = <b>' + F.num(rh, 2) + '%</b>']
          : [S.f('γ = ln(RH/100) + a·T/(b+T),  Td = b·γ / (a − γ)'), 'a = 17.625, b = 243.04 °C', 'γ = ln(' + F.num(rh / 100, 3) + ') + 17.625 × ' + F.num(t, 2) + ' / (243.04 + ' + F.num(t, 2) + ') = ' + F.num(g, 4), 'Td = 243.04 × ' + F.num(g, 4) + ' / (17.625 − ' + F.num(g, 4) + ') = <b>' + F.num(td, 2) + ' °C</b>']
      };
    },
    about: '<p>The dew point is the temperature to which air must cool to become saturated. It uses the Magnus–Tetens approximation with Alduchov &amp; Eskridge coefficients, accurate to about ±0.35 °C between −45 and 60 °C. Dew point is a better comfort guide than relative humidity: above ~18 °C (65 °F) most people feel sticky.</p>'
  });

  const humidex = (t, td) => t + 0.5555 * (6.11 * Math.exp(5417.753 * (1 / 273.16 - 1 / (273.15 + td))) - 10);
  UC.add({
    id: 'humidex', cat: 'weather', name: 'Humidex (Canada)', glyph: 'HDX', charts: true,
    desc: 'Environment Canada humidity index from temperature and humidity',
    keywords: 'humidex canada humidity index feels like heat discomfort',
    related: ['heat-index', 'dew-point', 'wet-bulb'],
    inputs: [{ id: 't', label: 'Air temperature', type: 'number', suf: '°C', value: 30 }, { id: 'm', label: 'Moisture input', type: 'select', seg: true, options: [['rh', 'Relative humidity'], ['td', 'Dew point']], value: 'rh' }, RH({ value: 60, show: (v) => v.m !== 'td' }), { id: 'td', label: 'Dew point', type: 'number', suf: '°C', value: 21, show: (v) => v.m === 'td' }],
    compute(v) {
      let td = v.td;
      if (v.m !== 'td') { chkRH(v.rh); td = dewPoint(v.t, v.rh); } else if (td > v.t) UC.fail('Dew point cannot exceed air temperature.');
      const H = humidex(v.t, td), e = 6.11 * Math.exp(5417.753 * (1 / 273.16 - 1 / (273.15 + td)));
      const cat = H < 30 ? ['Little or no discomfort', 'good'] : H < 40 ? ['Some discomfort', 'warn'] : H < 46 ? ['Great discomfort — avoid exertion', 'bad'] : H < 54 ? ['Dangerous', 'bad'] : ['Heat stroke imminent', 'bad'];
      const rh = v.m === 'td' ? rhFrom(v.t, td) : v.rh;
      return {
        results: [{ label: 'Humidex', value: H, fmt: 'num:1', primary: true, note: cat[0], tone: cat[1] }, { label: 'Dew point', value: td, fmt: 'num:1', note: '°C' }, { label: 'Relative humidity', value: rh, fmt: 'pct:1' }, { label: 'Vapour pressure', value: e, fmt: 'num:2', note: 'hPa' }],
        charts: [{ type: 'line', title: 'Humidex vs relative humidity', sub: 'at ' + v.t + ' °C', xLinear: true, xTitle: 'Relative humidity (%)', beginAtZero: false, series: [{ label: 'Humidex', data: rhRange.map((h) => ({ x: h, y: humidex(v.t, dewPoint(v.t, h)) })), fill: true, color: UC.color(5) }, { label: 'You', type: 'scatter', data: [{ x: rh, y: H }], color: UC.color(3), radius: 7 }] }],
        steps: [S.f('e = 6.11 × exp[5417.7530 × (1/273.16 − 1/(273.15 + Td))]'), S.f('Humidex = T + 0.5555 × (e − 10)'), 'Td = ' + F.num(td, 2) + ' °C → e = ' + F.num(e, 3) + ' hPa', 'Humidex = ' + v.t + ' + 0.5555 × (' + F.num(e, 3) + ' − 10) = <b>' + F.num(H, 1) + '</b>']
      };
    },
    about: '<p>Humidex is a unitless “feels like” number used in Canada. 20–29: comfortable; 30–39: some discomfort; 40–45: great discomfort; 46+: dangerous; 54+: heat stroke imminent.</p>'
  });

  const appT = (t, rh, ws) => t + 0.33 * (rh / 100 * 6.105 * Math.exp(17.27 * t / (237.7 + t))) - 0.70 * ws - 4.00;
  UC.add({
    id: 'apparent-temp', cat: 'weather', name: 'Apparent Temperature (Feels Like)', glyph: 'AT', charts: true,
    desc: 'Australian BoM feels-like combining heat, humidity and wind',
    keywords: 'apparent temperature feels like steadman bom australia wind humidity',
    related: ['heat-index', 'wind-chill', 'humidex'],
    inputs: [UNIT()].concat(tIn('t', 'Air temperature', 28, 82), [RH({ value: 55 }), { id: 'ws', label: 'Wind speed (at 10 m)', type: 'number', suf: 'km/h', value: 15, slider: [0, 100, 1] }]),
    compute(v) {
      chkRH(v.rh);
      const t = tc(v, 't'), ws = v.ws / 3.6, e = v.rh / 100 * 6.105 * Math.exp(17.27 * t / (237.7 + t)), at = appT(t, v.rh, ws);
      const winds = [0, 5, 10, 15, 20, 30, 40, 50, 60];
      return {
        results: [{ label: 'Apparent temperature', value: tShow(v, at), primary: true, tone: at >= 40 ? 'bad' : at >= 32 ? 'warn' : at <= 0 ? 'warn' : 'good' }, { label: 'Humidity effect', value: dShow(v, 0.33 * e), note: '+0.33 × e' }, { label: 'Wind effect', value: dShow(v, -0.7 * ws), note: '−0.70 × wind (m/s)' }, { label: 'Water vapour pressure', value: e, fmt: 'num:2', note: 'hPa' }],
        charts: [{ type: 'bar', title: 'Feels-like by wind speed', labels: winds.map((w) => w + ' km/h'), series: [{ label: 'Apparent temp.', data: winds.map((w) => tVal(v, appT(t, v.rh, w / 3.6))) }], beginAtZero: false, yTitle: tU(v) }],
        steps: [S.f('AT = Ta + 0.33e − 0.70ws − 4.00'), S.f('e = RH/100 × 6.105 × exp(17.27Ta / (237.7 + Ta))'), 'e = ' + F.num(e, 3) + ' hPa, ws = ' + F.num(ws, 2) + ' m/s', 'AT = ' + F.num(t, 1) + ' + ' + F.num(0.33 * e, 2) + ' − ' + F.num(0.7 * ws, 2) + ' − 4 = <b>' + F.num(at, 1) + ' °C</b>']
      };
    },
    about: '<p>Steadman’s apparent temperature (shade version, as used by the Australian Bureau of Meteorology). Unlike the heat index or wind chill it applies across all temperatures, accounting for both humidity and wind.</p>'
  });

  const stull = (T, R) => T * Math.atan(0.151977 * Math.sqrt(R + 8.313659)) + Math.atan(T + R) - Math.atan(R - 1.676331) + 0.00391838 * Math.pow(R, 1.5) * Math.atan(0.023101 * R) - 4.686035;
  UC.add({
    id: 'wet-bulb', cat: 'weather', name: 'Wet-Bulb Temperature', glyph: 'Tw', charts: true,
    desc: 'Stull’s formula — the key limit for human heat tolerance',
    keywords: 'wet bulb temperature stull heat stress survivability evaporative cooling',
    related: ['heat-index', 'dew-point', 'humidex'],
    inputs: [UNIT()].concat(tIn('t', 'Air temperature', 30, 86), [RH({ value: 50 })]),
    compute(v) {
      chkRH(v.rh);
      const t = tc(v, 't'), tw = stull(t, v.rh);
      const risk = tw >= 35 ? ['Beyond human survivability limit', 'bad'] : tw >= 31 ? ['Extreme — dangerous even at rest', 'bad'] : tw >= 28 ? ['High heat stress — limit exertion', 'warn'] : tw >= 24 ? ['Moderate heat stress', 'warn'] : ['Low heat stress', 'good'];
      const ok = v.rh >= 5 && v.rh <= 99 && t >= -20 && t <= 50;
      return {
        results: [{ label: 'Wet-bulb temperature', value: tShow(v, tw), primary: true, note: risk[0], tone: risk[1] }, { label: 'Dew point', value: tShow(v, dewPoint(t, v.rh)) }, { label: 'Evaporative cooling potential', value: dShow(v, t - tw), note: 'T − Tw (swamp cooler limit)' }],
        charts: [{ type: 'line', title: 'Wet-bulb vs humidity', sub: 'at ' + tShow(v, t, 0), xLinear: true, xTitle: 'Relative humidity (%)', yTitle: tU(v), beginAtZero: false, series: [{ label: 'Wet-bulb', data: rhRange.map((h) => ({ x: h, y: tVal(v, stull(t, h)) })), fill: true, color: UC.color(6) }, { label: 'You', type: 'scatter', data: [{ x: v.rh, y: tVal(v, tw) }], color: UC.color(3), radius: 7 }] }],
        steps: [S.f('Tw = T·atan[0.151977(RH + 8.313659)^½] + atan(T + RH) − atan(RH − 1.676331) + 0.00391838·RH^1.5·atan(0.023101·RH) − 4.686035'), 'T = ' + F.num(t, 2) + ' °C, RH = ' + v.rh + '% → Tw = <b>' + F.num(tw, 2) + ' °C</b>'],
        note: ok ? 'Stull (2011) is accurate to about ±0.3 °C at sea-level pressure.' : 'Outside the formula’s valid range (RH 5–99%, −20 to 50 °C) — treat as approximate.'
      };
    },
    about: '<p>The wet-bulb temperature is the lowest temperature reachable by evaporative cooling. Sustained wet-bulb temperatures near 35 °C are considered the theoretical limit of human survival; recent research suggests the practical limit is closer to 31 °C.</p>'
  });

  UC.add({
    id: 'cloud-base', cat: 'weather', name: 'Cloud Base Altitude', glyph: 'CB',
    desc: 'Estimate the height of cumulus cloud bases from the dew-point spread',
    keywords: 'cloud base altitude ceiling dew point spread lcl lifting condensation level pilot',
    related: ['dew-point', 'altitude-pressure'],
    inputs: [UNIT()].concat(tIn('t', 'Surface temperature', 24, 75), tIn('d', 'Dew point', 12, 54), [{ id: 'elev', label: 'Station elevation (optional)', type: 'number', suf: 'm', value: 0, optional: true }]),
    compute(v) {
      const t = tc(v, 't'), td = tc(v, 'd');
      if (td > t) UC.fail('Dew point cannot exceed temperature.');
      const h = (t - td) * 125, elev = isNaN(v.elev) ? 0 : v.elev;
      return {
        results: [{ label: 'Cloud base (above ground)', value: h, fmt: 'int', primary: true, note: 'm · ' + F.int(h * 3.28084) + ' ft' }, { label: 'Cloud base (above sea level)', value: h + elev, fmt: 'int', note: 'm · ' + F.int((h + elev) * 3.28084) + ' ft' }, { label: 'Temperature spread', value: dShow(v, t - td) }, { label: 'Temperature at cloud base', value: tShow(v, t - 9.8 * h / 1000), note: 'dry adiabatic cooling 9.8 °C/km' }],
        steps: [S.f('Height ≈ (T − Td) × 125 m/°C   (≈ 400 ft per °C, 228 ft per °F)'), '(' + F.num(t, 1) + ' − ' + F.num(td, 1) + ') × 125 = <b>' + F.int(h) + ' m</b>', S.note('Rising air cools ~9.8 °C/km while its dew point falls ~1.8 °C/km; they meet ~8 °C/km — 125 m per °C of spread.')],
        note: 'Works for convective (cumulus) clouds in well-mixed air; not for frontal or layered cloud.'
      };
    }
  });

  const BF = [['Calm', 'Smoke rises vertically', 'Sea like a mirror', 0], ['Light air', 'Smoke drift shows direction', 'Ripples', 0.1], ['Light breeze', 'Wind felt on face; leaves rustle', 'Small wavelets', 0.2], ['Gentle breeze', 'Leaves and twigs in motion; light flags extend', 'Large wavelets, crests begin to break', 0.6], ['Moderate breeze', 'Dust and loose paper raised; small branches move', 'Small waves, frequent white horses', 1], ['Fresh breeze', 'Small trees in leaf begin to sway', 'Moderate waves, many white horses', 2], ['Strong breeze', 'Large branches move; umbrellas hard to use', 'Large waves, white foam crests', 3], ['Near gale', 'Whole trees in motion; hard to walk against wind', 'Sea heaps up, foam streaks', 4], ['Gale', 'Twigs break off trees; progress impeded', 'Moderately high waves', 5.5], ['Strong gale', 'Slight structural damage; roof slates removed', 'High waves, dense foam', 7], ['Storm', 'Trees uprooted; considerable structural damage', 'Very high waves, white sea', 9], ['Violent storm', 'Widespread damage', 'Exceptionally high waves', 11.5], ['Hurricane force', 'Devastation', 'Air filled with foam and spray', 14]];
  const BFUP = [0.5, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7];
  const WU = { kmh: [3.6, 'km/h'], mph: [2.2369363, 'mph'], kn: [1.9438445, 'kn'], ms: [1, 'm/s'] };
  UC.add({
    id: 'beaufort', cat: 'weather', name: 'Beaufort Wind Scale', glyph: 'Bft',
    desc: 'Wind speed → Beaufort force, description and effects',
    keywords: 'beaufort scale wind force gale storm knots sailing wind speed',
    related: ['wind-chill', 'apparent-temp'],
    inputs: [{ id: 'spd', label: 'Wind speed', type: 'number', value: 35, half: true }, { id: 'unit', label: 'Unit', type: 'select', options: [['kmh', 'km/h'], ['mph', 'mph'], ['kn', 'knots'], ['ms', 'm/s']], value: 'kmh', half: true }],
    compute(v) {
      if (v.spd < 0) UC.fail('Wind speed cannot be negative.');
      const k = WU[v.unit][0], u = WU[v.unit][1], ms = v.spd / k;
      let b = BFUP.findIndex((x) => ms < x); if (b < 0) b = 12;
      const cont = Math.pow(ms / 0.836, 2 / 3);
      const f = (x) => F.num(x * k, 1), rng = (i) => (i === 0 ? '< ' + f(BFUP[0]) : i === 12 ? '≥ ' + f(BFUP[11]) : f(BFUP[i - 1]) + ' – ' + f(BFUP[i]));
      return {
        results: [{ label: 'Beaufort force', value: b, fmt: 'int', primary: true, note: BF[b][0], tone: b >= 8 ? 'bad' : b >= 6 ? 'warn' : 'good' }, { label: 'On land', value: BF[b][1], wide: true }, { label: 'At sea', value: BF[b][2] + ' (≈ ' + BF[b][3] + ' m waves)', wide: true }, { label: 'Exact Beaufort number', value: cont, fmt: 'num:2', note: 'B = (v / 0.836)^(2/3)' }, { label: 'Speed in m/s', value: ms, fmt: 'num:2' }, { label: 'In knots', value: ms * 1.9438445, fmt: 'num:1' }],
        tables: [{ title: 'Beaufort scale', cols: ['Force', 'Name', 'Speed (' + u + ')', 'Land effects', 'Wave height (m)'], rows: BF.map((x, i) => { const r = [i, x[0], rng(i), x[1], x[3]]; if (i === b) r._hl = true; return r; }), fmts: ['int', 'text', 'text', 'text', 'num:1'] }],
        steps: ['Speed = ' + v.spd + ' ' + u + ' = ' + F.num(ms, 2) + ' m/s', S.f('v = 0.836 × B^(3/2) m/s  ⇒  B = (v / 0.836)^(2/3) = ' + F.num(cont, 2)), 'Rounded to the WMO band → <b>Force ' + b + '</b>']
      };
    }
  });

  const SKIN = [['1', 'I — very fair, always burns, never tans', 200], ['2', 'II — fair, usually burns, tans minimally', 250], ['3', 'III — medium, sometimes burns, tans uniformly', 350], ['4', 'IV — olive, rarely burns, tans easily', 450], ['5', 'V — brown, very rarely burns', 600], ['6', 'VI — dark brown/black, never burns', 1000]];
  UC.add({
    id: 'uv-burn', cat: 'weather', name: 'UV Index & Time to Sunburn', glyph: 'UV', charts: true,
    desc: 'Minutes until sunburn by skin type, UV index and SPF',
    keywords: 'uv index sunburn time skin type fitzpatrick spf sunscreen sun exposure',
    related: ['heat-index'],
    inputs: [
      { id: 'uvi', label: 'UV index', type: 'number', value: 8, slider: [1, 14, 0.5] },
      { id: 'skin', label: 'Skin type (Fitzpatrick)', type: 'select', options: SKIN.map((s) => [s[0], s[1]]), value: '2' },
      { id: 'spf', label: 'Sunscreen', type: 'select', options: [[1, 'None'], [15, 'SPF 15'], [30, 'SPF 30'], [50, 'SPF 50']], value: 1, half: true },
      { id: 'surf', label: 'Surroundings', type: 'select', options: [[0, 'Grass / soil'], [0.1, 'Water (+10%)'], [0.15, 'Sand (+15%)'], [0.25, 'Sea foam (+25%)'], [0.8, 'Fresh snow (+80%)']], value: 0, half: true },
      { id: 'alt', label: 'Altitude', type: 'number', suf: 'm', value: 0, optional: true }
    ],
    compute(v) {
      if (!(v.uvi > 0)) UC.fail('UV index must be above 0.');
      const s = SKIN.find((x) => x[0] === String(v.skin)) || SKIN[1], med = s[2];
      const eff = v.uvi * (1 + v.surf) * (1 + 0.1 * Math.max(0, isNaN(v.alt) ? 0 : v.alt) / 1000);
      const min = med / (eff * 0.025 * 60), prot = min * v.spf;
      const cat = eff < 3 ? ['Low', 'good'] : eff < 6 ? ['Moderate', 'warn'] : eff < 8 ? ['High', 'warn'] : eff < 11 ? ['Very high', 'bad'] : ['Extreme', 'bad'];
      const xs = M.range(14, (i) => i + 1);
      return {
        results: [{ label: 'Time to sunburn (unprotected)', value: min, fmt: 'num:0', primary: true, note: 'minutes · type ' + s[0] + ' skin', tone: min < 20 ? 'bad' : min < 45 ? 'warn' : 'good' }, { label: 'Effective UV index', value: eff, fmt: 'num:1', note: cat[0], tone: cat[1] }, v.spf > 1 ? { label: 'With SPF ' + v.spf + ' (ideal)', value: Math.min(prot, 600), fmt: 'num:0', note: 'minutes — reapply every 2 h regardless' } : null, { label: 'Erythemal irradiance', value: eff * 25, fmt: 'num:0', note: 'mW/m²' }, { label: 'Minimal erythema dose', value: med, fmt: 'int', note: 'J/m² (' + med / 100 + ' SED)' }].filter(Boolean),
        charts: [{ type: 'line', title: 'Minutes to burn by skin type', xLinear: true, xTitle: 'UV index', yTitle: 'minutes', yMax: 180, series: SKIN.map((k, i) => ({ label: 'Type ' + k[0], data: xs.map((x) => ({ x, y: k[2] / (x * 1.5) })), color: UC.color(i), width: k[0] === s[0] ? 3.5 : 1.6 })), wide: true }],
        steps: [S.f('Time (min) = MED ÷ (UVI × 0.025 W/m² × 60 s)'), 'Effective UVI = ' + v.uvi + ' × reflection × altitude = ' + F.num(eff, 2), 'Time = ' + med + ' ÷ (' + F.num(eff, 2) + ' × 1.5) = <b>' + F.num(min, 0) + ' min</b>', S.note('Real-world SPF is usually far lower than the label because people apply ¼–½ the tested amount.')]
      };
    },
    about: '<p>One UV index unit equals 25 mW/m² of erythemally weighted irradiance. A minimal erythema dose (MED) is the UV dose that causes just-visible reddening; it rises with skin type. Snow, sand and altitude (~10% per 1000 m) increase exposure.</p>'
  });

  UC.add({
    id: 'moist-air-density', cat: 'weather', name: 'Air Density & Density Altitude', glyph: 'ρ',
    desc: 'Density of humid air from temperature, pressure and humidity',
    keywords: 'air density humid moist density altitude pressure temperature aviation',
    related: ['altitude-pressure', 'dew-point'],
    inputs: [UNIT()].concat(tIn('t', 'Air temperature', 20, 68), [{ id: 'p', label: 'Station pressure', type: 'number', suf: 'hPa', value: 1013.25 }, RH({ value: 50 })]),
    compute(v) {
      if (!(v.p > 0)) UC.fail('Pressure must be positive.');
      if (!(v.rh >= 0 && v.rh <= 100)) UC.fail('Relative humidity must be 0–100%.');
      const t = tc(v, 't'), T = t + 273.15, pv = satVP(t) * v.rh / 100 * 100, pd = v.p * 100 - pv;
      const rho = pd / (287.058 * T) + pv / (461.495 * T), dry = v.p * 100 / (287.058 * T);
      const da = 145442.16 * (1 - Math.pow(rho / 1.225, 0.234969));
      return {
        results: [{ label: 'Air density', value: rho, fmt: 'num:4', primary: true, note: 'kg/m³ · ' + F.num(rho * 0.062428, 5) + ' lb/ft³' }, { label: 'vs ISA sea level (1.225)', value: (rho / 1.225 - 1) * 100, fmt: 'pct:2' }, { label: 'Dry air would be', value: dry, fmt: 'num:4', note: 'kg/m³ — humid air is lighter' }, { label: 'Density altitude', value: da, fmt: 'int', note: 'ft · ' + F.int(da * 0.3048) + ' m', tone: da > 5000 ? 'warn' : undefined }, { label: 'Vapour pressure', value: pv / 100, fmt: 'num:2', note: 'hPa' }],
        steps: [S.f('ρ = p_d / (R_d·T) + p_v / (R_v·T),  R_d = 287.058, R_v = 461.495 J/(kg·K)'), 'p_v = RH × p_sat = ' + v.rh / 100 + ' × ' + F.num(satVP(t), 2) + ' hPa = ' + F.num(pv / 100, 3) + ' hPa', 'p_d = ' + v.p + ' − ' + F.num(pv / 100, 3) + ' = ' + F.num(pd / 100, 3) + ' hPa', 'ρ = ' + F.num(pd, 1) + '/(287.058 × ' + F.num(T, 2) + ') + ' + F.num(pv, 1) + '/(461.495 × ' + F.num(T, 2) + ') = <b>' + F.num(rho, 4) + ' kg/m³</b>', S.f('Density altitude = 145442 × [1 − (ρ/1.225)^0.235] ft')]
      };
    }
  });

  const P11 = 1013.25 * Math.pow(1 - 2.25577e-5 * 11000, 5.25588);
  const pAt = (h, p0) => (h <= 11000 ? p0 * Math.pow(1 - 2.25577e-5 * h, 5.25588) : p0 / 1013.25 * P11 * Math.exp(-(h - 11000) / 6341.62));
  const hAt = (p, p0) => { const p11 = p0 / 1013.25 * P11; return p >= p11 ? (1 - Math.pow(p / p0, 1 / 5.25588)) / 2.25577e-5 : 11000 - 6341.62 * Math.log(p / p11); };
  UC.add({
    id: 'altitude-pressure', cat: 'weather', name: 'Altitude ↔ Air Pressure', glyph: 'hPa', charts: true,
    desc: 'Barometric formula (ISA) — pressure at altitude or altitude from pressure',
    keywords: 'altitude pressure barometric formula elevation altimeter hpa inhg boiling point oxygen standard atmosphere',
    related: ['moist-air-density', 'cloud-base'],
    inputs: [
      { id: 'm', label: 'Find', type: 'select', seg: true, options: [['p', 'Pressure at altitude'], ['h', 'Altitude from pressure']], value: 'p' },
      { id: 'h', label: 'Altitude', type: 'number', value: 2500, half: true, show: (v) => v.m !== 'h' },
      { id: 'hu', label: 'Altitude unit', type: 'select', options: [['m', 'metres'], ['ft', 'feet']], value: 'm', half: true },
      { id: 'p', label: 'Measured pressure', type: 'number', suf: 'hPa', value: 750, show: (v) => v.m === 'h' },
      { id: 'p0', label: 'Sea-level pressure', type: 'number', suf: 'hPa', value: 1013.25 }
    ],
    compute(v) {
      if (!(v.p0 > 0)) UC.fail('Sea-level pressure must be positive.');
      const k = v.hu === 'ft' ? 0.3048 : 1;
      let h, p;
      if (v.m === 'h') { if (!(v.p > 0 && v.p <= v.p0 * 1.1)) UC.fail('Enter a pressure between 0 and about sea-level pressure.'); p = v.p; h = hAt(p, v.p0); } else { h = v.h * k; if (h > 20000 || h < -500) UC.fail('This model covers −500 m to 20,000 m.'); p = pAt(h, v.p0); }
      const tIsa = h <= 11000 ? 15 - 6.5 * h / 1000 : -56.5;
      const bp = 1 / (1 / 373.15 - 8.314 * Math.log(p / 1013.25) / 40660) - 273.15;
      const top = Math.max(9000, Math.min(20000, Math.ceil(h * 1.4 / 1000) * 1000));
      const xs = M.range(41, (i) => i * top / 40);
      return {
        results: [
          v.m === 'h' ? { label: 'Altitude', value: h / k, fmt: 'int', primary: true, note: v.hu === 'ft' ? 'ft · ' + F.int(h) + ' m' : 'm · ' + F.int(h / 0.3048) + ' ft' } : { label: 'Air pressure', value: p, fmt: 'num:1', primary: true, note: 'hPa · ' + F.num(p / 33.8639, 2) + ' inHg' },
          { label: 'Pressure', value: F.num(p / 1013.25, 3) + ' atm · ' + F.num(p / 68.9476, 2) + ' psi · ' + F.num(p * 0.750062, 0) + ' mmHg', wide: true },
          { label: '% of sea-level pressure', value: p / v.p0 * 100, fmt: 'pct:1' },
          { label: 'Oxygen equivalent', value: 20.95 * p / v.p0, fmt: 'pct:1', note: 'sea-level O₂ % with same partial pressure' },
          { label: 'Water boils at', value: bp, fmt: 'num:1', note: '°C · ' + F.num(bp * 1.8 + 32, 1) + ' °F' },
          { label: 'ISA temperature', value: tIsa, fmt: 'num:1', note: '°C' }
        ],
        charts: [{ type: 'line', title: 'Pressure vs altitude (ISA)', wide: true, xLinear: true, xTitle: 'Altitude (' + (v.hu === 'ft' ? 'ft' : 'm') + ')', yTitle: 'hPa', series: [{ label: 'Pressure', data: xs.map((x) => ({ x: x / k, y: pAt(x, v.p0) })), fill: true }, { label: 'You', type: 'scatter', data: [{ x: h / k, y: p }], color: UC.color(3), radius: 7 }] }],
        steps: v.m === 'h'
          ? [S.f('h = [1 − (P/P₀)^(1/5.25588)] ÷ 2.25577×10⁻⁵ m'), 'P/P₀ = ' + p + ' / ' + v.p0 + ' = ' + F.num(p / v.p0, 5), 'h = <b>' + F.int(h) + ' m</b>' + (h > 11000 ? ' (stratosphere: isothermal formula used above 11 km)' : '')]
          : [S.f('P = P₀ × (1 − 2.25577×10⁻⁵ × h)^5.25588'), 'P = ' + v.p0 + ' × (1 − 2.25577×10⁻⁵ × ' + F.int(h) + ')^5.25588 = <b>' + F.num(p, 2) + ' hPa</b>' + (h > 11000 ? ' (isothermal layer above 11 km: P = P₁₁·e^(−(h−11000)/6341.6))' : ''), S.note('Boiling point from Clausius–Clapeyron with ΔHvap = 40.66 kJ/mol.')]
      };
    },
    about: '<p>Uses the International Standard Atmosphere: temperature falls 6.5 °C/km up to 11 km, then stays at −56.5 °C. Real pressure varies with weather, so altimeters are set to the local sea-level pressure (QNH).</p>'
  });

  UC.add({
    id: 'carbon-footprint', cat: 'weather', name: 'Personal Carbon Footprint', glyph: 'CO₂', popular: true, charts: true,
    desc: 'Yearly CO₂e from travel, home energy, diet and consumption',
    keywords: 'carbon footprint co2 emissions greenhouse climate personal household travel diet flights',
    related: ['car-co2', 'tree-offset', 'solar-payback'],
    inputs: [
      { type: 'section', label: 'Travel' },
      { id: 'km', label: 'Car distance per year', type: 'number', suf: 'km', value: 12000, half: true },
      { id: 'car', label: 'Car type', type: 'select', options: [[0.17, 'Petrol'], [0.171, 'Diesel'], [0.12, 'Hybrid'], [0.07, 'Plug-in hybrid'], [0.047, 'Electric'], [0, 'No car']], value: 0.17, half: true },
      { id: 'transit', label: 'Bus / train per week', type: 'number', suf: 'km', value: 30, half: true },
      { id: 'sh', label: 'Short-haul return flights / yr', type: 'number', value: 2, half: true },
      { id: 'lh', label: 'Long-haul return flights / yr', type: 'number', value: 1, half: true },
      { type: 'section', label: 'Home' },
      { id: 'hh', label: 'People in household', type: 'number', value: 2, half: true },
      { id: 'kwh', label: 'Electricity per month', type: 'number', suf: 'kWh', value: 350, half: true },
      { id: 'grid', label: 'Grid intensity', type: 'number', suf: 'kg/kWh', value: 0.4, half: true, hint: 'US ≈ 0.37, EU ≈ 0.25, UK ≈ 0.2, India ≈ 0.7, 100% renewable ≈ 0.02' },
      { id: 'gas', label: 'Gas / heating per month', type: 'number', suf: 'kWh', value: 600, half: true },
      { type: 'section', label: 'Lifestyle' },
      { id: 'diet', label: 'Diet', type: 'select', options: [[2.63, 'Heavy meat (100 g+/day)'], [2.05, 'Medium meat'], [1.71, 'Low meat (< 50 g/day)'], [1.42, 'Pescatarian'], [1.39, 'Vegetarian'], [1.05, 'Vegan']], value: 2.05 },
      { id: 'goods', label: 'Shopping & services', type: 'select', options: [[1.2, 'Low — buy little, second-hand'], [2.2, 'Average'], [3.5, 'High — frequent new purchases']], value: 2.2 }
    ],
    compute(v) {
      const hh = Math.max(1, v.hh);
      const parts = [['Car', v.km * v.car], ['Public transport', v.transit * 52 * 0.07], ['Flights', v.sh * 330 + v.lh * 1750], ['Electricity', v.kwh * 12 * v.grid / hh], ['Heating', v.gas * 12 * 0.183 / hh], ['Diet', v.diet * 1000], ['Goods & services', v.goods * 1000]].map((x) => [x[0], x[1] / 1000]);
      const tot = M.sum(parts.map((x) => x[1]));
      const cmp = [['You', tot], ['World avg', 4.7], ['USA', 14.9], ['China', 8], ['EU', 6.2], ['India', 2], ['1.5 °C target (2030)', 2.3]];
      const big = parts.slice().sort((a, b) => b[1] - a[1])[0];
      return {
        results: [{ label: 'Your footprint', value: tot, fmt: 'num:2', primary: true, note: 'tonnes CO₂e per year', tone: tot <= 2.5 ? 'good' : tot <= 6 ? 'warn' : 'bad' }, { label: 'vs world average', value: tot / 4.7, fmt: 'num:2', note: '× the global per-person average' }, { label: 'Per month', value: tot * 1000 / 12, fmt: 'int', note: 'kg CO₂e' }, { label: 'Biggest source', value: big[0], note: F.pct(big[1] / tot * 100, 0) + ' of total' }, { label: 'Trees to absorb it', value: tot * 1000 / 21, fmt: 'int', note: 'mature trees at ~21 kg/yr' }],
        charts: [
          { type: 'doughnut', title: 'Where your emissions come from', labels: parts.map((x) => x[0]), series: [{ data: parts.map((x) => +x[1].toFixed(3)) }], fmt: 'num:2' },
          { type: 'bar', title: 'Compared with per-capita averages', sub: 't CO₂ per person per year', labels: cmp.map((x) => x[0]), series: [{ label: 't/yr', data: cmp.map((x) => x[1]), colors: cmp.map((x, i) => (i === 0 ? UC.color(0) : i === 6 ? UC.color(1) : UC.alpha(UC.color(8), 0.8))) }], fmt: 'num:1', legend: false }
        ],
        tables: [{ title: 'Breakdown', cols: ['Source', 't CO₂e / yr', 'Share'], fmts: ['text', 'num:2', 'pct:1'], rows: parts.map((x) => [x[0], x[1], x[1] / tot * 100]), foot: ['Total', tot, 100] }],
        steps: ['Car: ' + F.int(v.km) + ' km × ' + v.car + ' kg/km = ' + F.int(v.km * v.car) + ' kg', 'Flights: ' + v.sh + ' × 330 kg + ' + v.lh + ' × 1,750 kg (economy, incl. contrail effects)', 'Electricity: ' + v.kwh + ' kWh × 12 × ' + v.grid + ' kg/kWh ÷ ' + hh + ' people', 'Heating: ' + v.gas + ' kWh × 12 × 0.183 kg/kWh (natural gas) ÷ ' + hh, 'Diet and goods use typical per-person averages', 'Total = <b>' + F.num(tot, 2) + ' t CO₂e/yr</b>'],
        note: 'Indicative estimate using DEFRA-style emission factors. Country figures are fossil CO₂ per capita (≈2022); your total also includes methane and nitrous oxide from food.'
      };
    },
    about: '<p>Factors: petrol car ≈ 0.17 kg CO₂e/km, bus/rail ≈ 0.07 kg/passenger-km, natural gas ≈ 0.183 kg/kWh, diet values from Scarborough et al. (2014). To stay within 1.5 °C of warming, average emissions need to fall to roughly 2–2.5 t per person by 2030.</p>'
  });

  UC.add({
    id: 'car-co2', cat: 'weather', name: 'Trip CO₂ — Car vs Other Modes', glyph: 'TRIP', charts: true,
    desc: 'Fuel and CO₂ for a car journey, compared with bus, train and plane',
    keywords: 'car co2 emissions trip fuel carbon journey travel train bus plane comparison',
    related: ['carbon-footprint', 'trip-fuel-cost', 'ev-vs-gas'],
    inputs: [
      { id: 'km', label: 'Trip distance (one way)', type: 'number', suf: 'km', value: 350, half: true },
      { id: 'rt', label: 'Round trip', type: 'toggle', value: true, half: true },
      { id: 'fuel', label: 'Fuel', type: 'select', options: [['petrol', 'Petrol / gasoline'], ['diesel', 'Diesel'], ['lpg', 'LPG'], ['ev', 'Electric']], value: 'petrol' },
      { id: 'eff', label: 'Consumption', type: 'number', suf: 'L/100 km', value: 7.5, half: true, show: (v) => v.fuel !== 'ev' },
      { id: 'kwh', label: 'Consumption', type: 'number', suf: 'kWh/100 km', value: 17, half: true, show: (v) => v.fuel === 'ev' },
      { id: 'grid', label: 'Grid intensity', type: 'number', suf: 'kg/kWh', value: 0.4, half: true, show: (v) => v.fuel === 'ev' },
      { id: 'pax', label: 'People in the car', type: 'number', value: 1, half: true, slider: [1, 7, 1] }
    ],
    compute(v) {
      const pax = Math.max(1, Math.round(v.pax)), d = v.km * (v.rt ? 2 : 1);
      const EF = { petrol: 2.31, diesel: 2.68, lpg: 1.51 };
      const fuel = v.fuel === 'ev' ? d * v.kwh / 100 : d * v.eff / 100;
      const kg = v.fuel === 'ev' ? fuel * v.grid : fuel * EF[v.fuel];
      const modes = [['Your car (per person)', kg / pax], ['Coach', d * 0.027], ['Train', d * 0.035], ['Bus', d * 0.097], ['Domestic flight', d * 0.246], ['Solo petrol car (avg)', d * 0.17]];
      return {
        results: [{ label: 'CO₂ for the trip', value: kg, fmt: 'num:1', primary: true, note: 'kg CO₂ · ' + F.num(kg / pax, 1) + ' kg per person' }, { label: v.fuel === 'ev' ? 'Electricity used' : 'Fuel used', value: fuel, fmt: 'num:1', note: v.fuel === 'ev' ? 'kWh' : 'litres · ' + F.num(fuel / 3.785411784, 1) + ' US gal' }, { label: 'Per km', value: kg / d * 1000, fmt: 'int', note: 'g CO₂/km' }, { label: 'Trees to absorb', value: kg / 21, fmt: 'num:1', note: 'tree-years at 21 kg/yr' }, { label: 'Total distance', value: d, fmt: 'int', note: 'km' }],
        charts: [{ type: 'bar', title: 'CO₂ per person for this trip', horizontal: true, labels: modes.map((x) => x[0]), series: [{ label: 'kg CO₂', data: modes.map((x) => x[1]), colors: modes.map((x, i) => (i === 0 ? UC.color(0) : UC.alpha(UC.color(i + 1), 0.85))) }], fmt: 'num:1', legend: false, wide: true }],
        steps: [v.fuel === 'ev' ? 'Energy = ' + F.int(d) + ' km × ' + v.kwh + ' kWh/100 km = ' + F.num(fuel, 1) + ' kWh' : 'Fuel = ' + F.int(d) + ' km × ' + v.eff + ' L/100 km = ' + F.num(fuel, 2) + ' L', v.fuel === 'ev' ? 'CO₂ = ' + F.num(fuel, 1) + ' kWh × ' + v.grid + ' kg/kWh' : 'CO₂ = ' + F.num(fuel, 2) + ' L × ' + EF[v.fuel] + ' kg/L', '= <b>' + F.num(kg, 1) + ' kg</b>, ÷ ' + pax + ' people = ' + F.num(kg / pax, 1) + ' kg each'],
        note: 'Tailpipe factors: petrol 2.31, diesel 2.68, LPG 1.51 kg CO₂/L. Other modes use typical UK DEFRA per-passenger-km averages.'
      };
    }
  });

  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DIM = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  UC.add({
    id: 'rainwater', cat: 'weather', name: 'Rainwater Harvesting', glyph: 'RAIN', charts: true,
    desc: 'Water collected from a roof, monthly supply vs demand and tank sizing',
    keywords: 'rainwater harvesting roof catchment tank rain barrel gallons litres collection',
    related: ['carbon-footprint'],
    inputs: [
      { id: 'u', label: 'Units', type: 'select', seg: true, options: [['m', 'Metric (m², mm, L)'], ['i', 'US (ft², in, gal)']], value: 'm' },
      { id: 'area', label: 'Roof catchment area', type: 'number', suf: 'm² / ft²', value: 120, half: true },
      { id: 'roof', label: 'Roof surface', type: 'select', options: [[0.95, 'Metal'], [0.85, 'Tile / slate'], [0.8, 'Concrete / asphalt shingle'], [0.6, 'Gravel / flat'], [0.3, 'Green roof']], value: 0.85, half: true },
      { id: 'rain', label: 'Monthly rainfall Jan → Dec (mm or inches)', type: 'textarea', rows: 2, value: '80 60 65 55 60 55 50 60 65 85 90 90' },
      { id: 'eff', label: 'Filter / first-flush efficiency', type: 'number', suf: '%', value: 90, half: true },
      { id: 'use', label: 'Water demand per day', type: 'number', suf: 'L / gal', value: 150, half: true },
      { id: 'tank', label: 'Tank capacity', type: 'number', suf: 'L / gal', value: 5000 }
    ],
    compute(v) {
      let r = M.nums(v.rain);
      if (r.length === 1) r = MON.map(() => r[0] / 12);
      if (r.length !== 12) UC.fail('Enter 12 monthly rainfall values (or a single annual total).');
      const k = v.u === 'i' ? 0.623 : 1, unit = v.u === 'i' ? 'gal' : 'L';
      const harvest = r.map((x) => v.area * x * k * v.roof * v.eff / 100), dem = DIM.map((d) => d * v.use);
      let store = 0, met = 0, spill = 0;
      for (let y = 0; y < 2; y++) for (let i = 0; i < 12; i++) { store += harvest[i]; if (store > v.tank) { if (y) spill += store - v.tank; store = v.tank; } const take = Math.min(store, dem[i]); store -= take; if (y) met += take; }
      const H = M.sum(harvest), D = M.sum(dem);
      return {
        results: [{ label: 'Water harvested per year', value: H, fmt: 'int', primary: true, note: unit + ' · ' + (v.u === 'i' ? F.num(H * 3.785411784 / 1000, 1) + ' m³' : F.num(H / 1000, 1) + ' m³') }, { label: 'Demand met (with tank)', value: D ? met / D * 100 : 0, fmt: 'pct:0', tone: met / D > 0.8 ? 'good' : met / D > 0.4 ? 'warn' : 'bad' }, { label: 'Annual demand', value: D, fmt: 'int', note: unit }, { label: 'Overflow lost', value: spill, fmt: 'int', note: unit + ' — a larger tank would capture this' }, { label: 'Average per day', value: H / 365.25, fmt: 'num:0', note: unit }],
        charts: [{ type: 'bar', title: 'Monthly harvest vs demand', wide: true, labels: MON, series: [{ label: 'Harvested', data: harvest, color: UC.color(2) }, { label: 'Demand', data: dem, type: 'line', color: UC.color(3), dashed: true }], fmt: 'num', yTitle: unit }],
        steps: [S.f('Volume = area × rainfall × runoff coefficient × efficiency' + (v.u === 'i' ? ' × 0.623 gal/(ft²·in)' : ' (1 mm on 1 m² = 1 L)')), F.int(v.area) + ' × ' + F.num(M.sum(r), 1) + ' × ' + v.roof + ' × ' + v.eff / 100 + (v.u === 'i' ? ' × 0.623' : '') + ' = <b>' + F.int(H) + ' ' + unit + '/yr</b>', S.note('Tank simulated month by month over two years; second-year figures are reported.')]
      };
    }
  });

  UC.add({
    id: 'solar-payback', cat: 'weather', name: 'Solar Panel Size & Payback', glyph: 'PV', popular: true, charts: true,
    desc: 'System size, number of panels, cost, savings and payback period',
    keywords: 'solar panel system size payback roi photovoltaic pv kw sun hours savings',
    related: ['carbon-footprint', 'appliance-energy'],
    inputs: [
      { id: 'use', label: 'Electricity use per month', type: 'number', suf: 'kWh', value: 900, half: true },
      { id: 'sun', label: 'Peak sun hours per day', type: 'number', suf: 'h', value: 4.5, half: true, hint: 'Germany ≈ 3, UK ≈ 2.7, US avg ≈ 4.5, Arizona/India ≈ 5.5–6' },
      { id: 'off', label: 'Offset target', type: 'number', suf: '%', value: 100, half: true },
      { id: 'loss', label: 'System losses', type: 'number', suf: '%', value: 14, half: true },
      { id: 'pw', label: 'Panel rating', type: 'number', suf: 'W', value: 400, half: true },
      { id: 'cpw', label: 'Installed cost per watt', type: 'number', unit: '$', value: 2.75, half: true },
      { id: 'inc', label: 'Incentives / tax credit', type: 'number', suf: '%', value: 30, half: true },
      { id: 'price', label: 'Electricity price', type: 'number', unit: '$', suf: '/kWh', value: 0.16, half: true },
      { id: 'esc', label: 'Price increase per year', type: 'number', suf: '%', value: 2.5, half: true },
      { id: 'deg', label: 'Panel degradation per year', type: 'number', suf: '%', value: 0.5, half: true }
    ],
    compute(v) {
      if (!(v.sun > 0 && v.pw > 0 && v.loss < 100)) UC.fail('Check sun hours, panel rating and losses.');
      const daily = v.use * 12 / 365, need = daily * v.off / 100 / (v.sun * (1 - v.loss / 100));
      const panels = Math.ceil(need * 1000 / v.pw), kw = panels * v.pw / 1000;
      const prod = kw * v.sun * 365 * (1 - v.loss / 100), gross = kw * 1000 * v.cpw, net = gross * (1 - v.inc / 100);
      let cum = -net, pay = NaN, tot = 0, totP = 0;
      const cumArr = [-net];
      for (let y = 1; y <= 25; y++) {
        const p = prod * Math.pow(1 - v.deg / 100, y - 1), s = p * v.price * Math.pow(1 + v.esc / 100, y - 1);
        totP += p; tot += s;
        if (isNaN(pay) && cum + s >= 0) pay = y - 1 + (-cum) / s;
        cum += s; cumArr.push(cum);
      }
      return {
        results: [{ label: 'System size', value: kw, fmt: 'num:2', primary: true, note: 'kW · ' + panels + ' × ' + v.pw + ' W panels' }, { label: 'Payback period', value: isNaN(pay) ? '> 25 years' : F.num(pay, 1) + ' years', tone: pay < 8 ? 'good' : pay < 15 ? 'warn' : 'bad' }, { label: 'Net cost after incentives', value: net, fmt: 'money0', note: 'gross ' + F.money0(gross) }, { label: 'Year-1 production', value: prod, fmt: 'int', note: 'kWh · ' + F.pct(prod / (v.use * 12) * 100, 0) + ' of use' }, { label: 'Year-1 savings', value: prod * v.price, fmt: 'money0' }, { label: '25-year net profit', value: tot - net, fmt: 'money0', tone: tot > net ? 'good' : 'bad' }, { label: 'Cost per kWh (LCOE)', value: net / totP, fmt: 'money:3' }, { label: 'Roof area needed', value: panels * 1.95, fmt: 'num:0', note: 'm² · ' + F.int(panels * 1.95 * 10.764) + ' ft²' }, { label: 'CO₂ avoided per year', value: prod * 0.4 / 1000, fmt: 'num:1', note: 't at 0.4 kg/kWh' }],
        charts: [{ type: 'area', title: 'Cumulative net savings', wide: true, labels: cumArr.map((_, i) => 'Y' + i), series: [{ label: 'Net position', data: cumArr, color: UC.color(1) }], fmt: 'money', beginAtZero: false }],
        steps: [S.f('Size (kW) = daily kWh × offset ÷ (sun hours × (1 − losses))'), F.num(daily, 2) + ' × ' + v.off / 100 + ' ÷ (' + v.sun + ' × ' + (1 - v.loss / 100) + ') = ' + F.num(need, 2) + ' kW → ' + panels + ' panels = <b>' + F.num(kw, 2) + ' kW</b>', 'Production = ' + F.num(kw, 2) + ' × ' + v.sun + ' × 365 × ' + (1 - v.loss / 100) + ' = ' + F.int(prod) + ' kWh/yr', 'Cost = ' + F.int(kw * 1000) + ' W × ' + F.money(v.cpw) + ' × (1 − ' + v.inc / 100 + ') = ' + F.money0(net), 'Payback when cumulative savings (rising ' + v.esc + '%/yr, panels losing ' + v.deg + '%/yr) exceed cost'],
        note: 'Assumes full net-metering credit for all generation. Batteries, financing and maintenance are not included.'
      };
    }
  });

  UC.add({
    id: 'tree-offset', cat: 'weather', name: 'Tree CO₂ Offset', glyph: 'TREE', charts: true,
    desc: 'How many trees to offset your emissions — and how long it takes',
    keywords: 'tree co2 offset carbon sequestration plant trees absorb forest',
    related: ['carbon-footprint', 'car-co2'],
    inputs: [
      { id: 'm', label: 'Mode', type: 'select', seg: true, options: [['need', 'Trees needed'], ['grow', 'CO₂ from trees I plant']], value: 'need' },
      { id: 't', label: 'CO₂ to offset per year', type: 'number', suf: 't', value: 8, show: (v) => v.m === 'need' },
      { id: 'n', label: 'Trees planted', type: 'number', value: 100, show: (v) => v.m === 'grow' },
      { id: 'rate', label: 'Tree type', type: 'select', options: [[10, 'Slow-growing / dry climate (10 kg/yr mature)'], [21, 'Average temperate tree (21 kg/yr)'], [35, 'Fast-growing / tropical (35 kg/yr)']], value: 21 },
      { id: 'ramp', label: 'Years to maturity', type: 'number', value: 10, half: true },
      { id: 'surv', label: 'Survival rate', type: 'number', suf: '%', value: 80, half: true },
      { id: 'yrs', label: 'Time horizon', type: 'number', suf: 'yrs', value: 40, slider: [5, 100, 1] }
    ],
    compute(v) {
      if (!(v.surv > 0) || !(v.ramp >= 0) || !(v.yrs >= 1)) UC.fail('Check survival rate, maturity and horizon.');
      const s = v.surv / 100, per = (y) => v.rate * (v.ramp ? Math.min(1, y / v.ramp) : 1);
      const n = v.m === 'need' ? Math.ceil(v.t * 1000 / (v.rate * s)) : v.n;
      const yrs = Math.round(v.yrs);
      let cum = 0; const pts = [0];
      for (let y = 1; y <= yrs; y++) { cum += n * s * per(y) / 1000; pts.push(cum); }
      const yearly = n * s * v.rate / 1000;
      return {
        results: [v.m === 'need' ? { label: 'Trees to plant', value: n, fmt: 'int', primary: true, note: 'to absorb ' + v.t + ' t CO₂ every year once mature' } : { label: 'CO₂ absorbed over ' + yrs + ' yrs', value: cum, fmt: 'num:1', primary: true, note: 'tonnes' }, { label: 'At maturity', value: yearly, fmt: 'num:2', note: 't CO₂ per year' }, v.m === 'need' ? { label: 'Absorbed over ' + yrs + ' yrs', value: cum, fmt: 'num:0', note: 't — first years absorb little' } : { label: 'Offsets a footprint of', value: yearly / 4.7, fmt: 'num:1', note: 'average people (4.7 t/yr)' }, { label: 'Land needed', value: n / 1000, fmt: 'num:2', note: 'hectares at 1,000 trees/ha · ' + F.num(n / 1000 * 2.471, 2) + ' acres' }],
        charts: [{ type: 'area', title: 'Cumulative CO₂ absorbed', wide: true, labels: pts.map((_, i) => 'Y' + i), series: [{ label: 't CO₂', data: pts, color: UC.color(1) }], fmt: 'num:1' }],
        steps: v.m === 'need' ? [S.f('Trees = annual CO₂ ÷ (absorption per tree × survival)'), F.num(v.t * 1000, 0) + ' kg ÷ (' + v.rate + ' kg × ' + s + ') = <b>' + F.int(n) + ' trees</b>'] : [n + ' trees × ' + s + ' survival × ' + v.rate + ' kg/yr = ' + F.num(yearly, 2) + ' t/yr when mature'],
        note: 'Young trees absorb far less than mature ones — modelled as a linear ramp to full rate. Planting offsets future emissions, not today’s.'
      };
    }
  });

  const AQI_BP = {
    pm25: [[0, 9.0, 0, 50], [9.1, 35.4, 51, 100], [35.5, 55.4, 101, 150], [55.5, 125.4, 151, 200], [125.5, 225.4, 201, 300], [225.5, 325.4, 301, 500]],
    pm10: [[0, 54, 0, 50], [55, 154, 51, 100], [155, 254, 101, 150], [255, 354, 151, 200], [355, 424, 201, 300], [425, 604, 301, 500]]
  };
  const AQC = [['Good', '#4FC39A', 'good', 'Air quality is satisfactory.'], ['Moderate', '#E3B25C', 'warn', 'Unusually sensitive people should reduce prolonged exertion.'], ['Unhealthy for sensitive groups', '#E08A5E', 'warn', 'Children, older adults and people with heart or lung disease should limit outdoor exertion.'], ['Unhealthy', '#E5737F', 'bad', 'Everyone may begin to feel effects; sensitive groups should avoid outdoor exertion.'], ['Very unhealthy', '#A88AE8', 'bad', 'Health alert — everyone should reduce outdoor activity.'], ['Hazardous', '#9C4A5E', 'bad', 'Emergency conditions — stay indoors, use air filtration.']];
  UC.add({
    id: 'aqi', cat: 'weather', name: 'Air Quality Index (AQI)', glyph: 'AQI', charts: true,
    desc: 'US EPA AQI from PM2.5 or PM10 concentration',
    keywords: 'aqi air quality index pm2.5 pm10 particulate pollution epa smoke',
    related: ['carbon-footprint'],
    inputs: [{ id: 'pol', label: 'Pollutant', type: 'select', seg: true, options: [['pm25', 'PM2.5 (24-h)'], ['pm10', 'PM10 (24-h)']], value: 'pm25' }, { id: 'c', label: 'Concentration', type: 'number', suf: 'µg/m³', value: 42, slider: [0, 300, 0.1] }],
    compute(v) {
      if (v.c < 0) UC.fail('Concentration cannot be negative.');
      const bp = AQI_BP[v.pol], c = v.pol === 'pm25' ? Math.floor(v.c * 10 + 1e-9) / 10 : Math.floor(v.c + 1e-9);
      let i = bp.findIndex((b) => c <= b[1]), aqi;
      if (i < 0) { i = 5; aqi = 500; } else { const b = bp[i]; aqi = Math.round((b[3] - b[2]) / (b[1] - b[0]) * (c - b[0]) + b[2]); }
      const cat = AQC[i], who = v.pol === 'pm25' ? 15 : 45;
      return {
        results: [{ label: 'AQI', value: c > bp[5][1] ? '500+' : aqi, fmt: c > bp[5][1] ? 'text' : 'int', primary: true, note: cat[0] + (c > bp[5][1] ? ' — beyond the top of the index' : ''), tone: cat[2] }, { label: 'Health advice', value: cat[3], wide: true }, { label: '× WHO 24-h guideline', value: v.c / who, fmt: 'num:1', note: who + ' µg/m³', tone: v.c > who ? 'warn' : 'good' }, v.pol === 'pm25' ? { label: 'Cigarette equivalent', value: v.c / 22, fmt: 'num:1', note: 'per day (Berkeley Earth: 22 µg/m³ ≈ 1)' } : null].filter(Boolean),
        html: UC.gauge({ value: Math.min(aqi, 500), min: 0, max: 500, text: String(aqi), bands: [50, 100, 150, 200, 300, 500].map((to, j) => ({ to, color: AQC[j][1], label: AQC[j][0].replace('Unhealthy for sensitive groups', 'Sensitive') })) }),
        tables: [{ title: 'EPA breakpoints', cols: ['Category', 'Concentration (µg/m³)', 'AQI'], rows: bp.map((b, j) => { const r = [AQC[j][0], b[0] + ' – ' + b[1], b[2] + ' – ' + b[3]]; if (j === i) r._hl = true; return r; }) }],
        steps: [S.f('AQI = (I_hi − I_lo)/(C_hi − C_lo) × (C − C_lo) + I_lo'), 'Truncated concentration C = ' + c + ' µg/m³ → band ' + bp[i][0] + '–' + bp[i][1], 'AQI = (' + bp[i][3] + ' − ' + bp[i][2] + ')/(' + bp[i][1] + ' − ' + bp[i][0] + ') × (' + c + ' − ' + bp[i][0] + ') + ' + bp[i][2] + ' = <b>' + aqi + '</b>'],
        note: v.pol === 'pm25' ? 'Uses the PM2.5 breakpoints revised by the US EPA in 2024 (Good ≤ 9.0 µg/m³).' : null
      };
    }
  });
})(window.UC);
