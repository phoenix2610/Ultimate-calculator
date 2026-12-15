(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step, h = UC.h;
  const D = (s) => M.parseDate(s);
  const DAY = 864e5;
  const dayDiff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY);
  function ymd(a, b) {
    let sign = 1; if (b < a) { [a, b] = [b, a]; sign = -1; }
    let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return { y, m, d, sign };
  }
  const plural = (n2, w) => n2 + ' ' + w + (n2 === 1 ? '' : 's');

  UC.add({
    id: 'age', cat: 'datetime', name: 'Age Calculator', glyph: 'AGE', popular: true,
    desc: 'Exact age in years, months, days — and fun stats',
    keywords: 'age calculator birthday how old date of birth',
    inputs: [{ id: 'dob', label: 'Date of birth', type: 'date', value: '1995-06-15' }, { id: 'at', label: 'Age on', type: 'date' }],
    compute(v) {
      const a = D(v.dob), b = D(v.at); if (b < a) UC.fail('The “age on” date is before the birth date.');
      const r = ymd(a, b), days = dayDiff(a, b);
      let next = new Date(b.getFullYear(), a.getMonth(), a.getDate()); if (next < b) next = new Date(b.getFullYear() + 1, a.getMonth(), a.getDate());
      const toNext = dayDiff(b, next);
      const zodiac = ['Capricorn', 'Aquarius', 'Pisces', 'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn'][a.getMonth() + (a.getDate() >= [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22][a.getMonth()] ? 1 : 0)];
      const animals = ['Monkey', 'Rooster', 'Dog', 'Pig', 'Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat'];
      return {
        results: [
          { label: 'Age', value: plural(r.y, 'year') + ', ' + plural(r.m, 'month') + ', ' + plural(r.d, 'day'), primary: true, note: 'born on a ' + a.toLocaleDateString(UC.settings.locale, { weekday: 'long' }) },
          { label: 'Total months', value: r.y * 12 + r.m, fmt: 'int' }, { label: 'Total weeks', value: Math.floor(days / 7), fmt: 'int' }, { label: 'Total days', value: days, fmt: 'int' },
          { label: 'Total hours', value: days * 24, fmt: 'int' }, { label: 'Heartbeats (≈)', value: days * 24 * 60 * 72, fmt: 'int' },
          { label: 'Next birthday', value: toNext === 0 ? 'Today' : 'in ' + plural(toNext, 'day'), note: F.longDate(next) + ' · turning ' + (next.getFullYear() - a.getFullYear()) },
          { label: 'Zodiac sign', value: zodiac }, { label: 'Chinese zodiac', value: animals[a.getFullYear() % 12] }, { label: 'Generation', value: gen(a.getFullYear()) }
        ]
      };
      function gen(y) { return y >= 2013 ? 'Gen Alpha' : y >= 1997 ? 'Gen Z' : y >= 1981 ? 'Millennial' : y >= 1965 ? 'Gen X' : y >= 1946 ? 'Baby Boomer' : 'Silent Generation'; }
    }
  });

  UC.add({
    id: 'date-diff', cat: 'datetime', name: 'Days Between Dates', glyph: 'Δd',
    desc: 'Exact duration between two dates',
    keywords: 'days between dates date difference duration how many days',
    inputs: [{ id: 'a', label: 'Start date', type: 'date' }, { id: 'b', label: 'End date', type: 'date', value: (new Date().getFullYear() + 1) + '-01-01' }, { id: 'incl', label: 'Include end date (+1 day)', type: 'toggle', value: false }],
    compute(v) {
      const a = D(v.a), b = D(v.b); let d = dayDiff(a, b) + (v.incl ? 1 : 0);
      const r = ymd(a, b); let wd = 0; const s = Math.sign(d) || 1;
      for (let i = 0; i < Math.abs(d); i++) { const x = new Date(Math.min(a, b) + i * DAY); if (x.getDay() % 6) wd++; }
      return { results: [{ label: 'Days', value: d, fmt: 'int', primary: true, note: (r.sign < 0 ? '−' : '') + plural(r.y, 'year') + ', ' + plural(r.m, 'month') + ', ' + plural(r.d, 'day') }, { label: 'Weeks', value: d / 7, fmt: 'num:2' }, { label: 'Months (approx.)', value: d / 30.436875, fmt: 'num:2' }, { label: 'Years', value: d / 365.2425, fmt: 'num:3' }, { label: 'Weekdays', value: wd * s, fmt: 'int' }, { label: 'Weekend days', value: (Math.abs(d) - wd) * s, fmt: 'int' }, { label: 'Hours', value: d * 24, fmt: 'int' }, { label: 'Seconds', value: d * 86400, fmt: 'int' }] };
    }
  });

  UC.add({
    id: 'date-add', cat: 'datetime', name: 'Add / Subtract Dates', glyph: '±d',
    desc: 'Add years, months, weeks or days to a date',
    keywords: 'add days to date subtract date calculator future past',
    inputs: [{ id: 'd', label: 'Start date', type: 'date' }, { id: 'op', label: 'Operation', type: 'select', seg: true, options: [['+', 'Add'], ['-', 'Subtract']], value: '+' }, { id: 'y', label: 'Years', type: 'number', value: 0, half: true, optional: true }, { id: 'm', label: 'Months', type: 'number', value: 0, half: true, optional: true }, { id: 'w', label: 'Weeks', type: 'number', value: 0, half: true, optional: true }, { id: 'dd', label: 'Days', type: 'number', value: 90, half: true, optional: true }],
    compute(v) {
      const s = v.op === '+' ? 1 : -1, g = (x) => (isNaN(x) ? 0 : x);
      let d = M.addMonths(D(v.d), s * (g(v.y) * 12 + g(v.m)));
      d = new Date(d.getTime() + s * (g(v.w) * 7 + g(v.dd)) * DAY + 3600e3 * 2); d.setHours(0, 0, 0, 0);
      return { results: [{ label: 'Result', value: F.longDate(d), primary: true }, { label: 'ISO date', value: M.isoDate(d) }, { label: 'Day of year', value: dayDiff(new Date(d.getFullYear(), 0, 1), d) + 1, fmt: 'int' }, { label: 'From today', value: plural(dayDiff(M.today(), d), 'day') }] };
    }
  });

  UC.add({
    id: 'business-days', cat: 'datetime', name: 'Business Days Calculator', glyph: 'BD',
    desc: 'Working days between dates or N working days ahead',
    keywords: 'business days working days weekdays holidays deadline',
    inputs: [
      { id: 'mode', label: 'Mode', type: 'select', seg: true, options: [['count', 'Count between'], ['add', 'Add working days']], value: 'count' },
      { id: 'a', label: 'Start date', type: 'date' }, { id: 'b', label: 'End date', type: 'date', value: 'today+30', show: (v) => v.mode === 'count' },
      { id: 'n', label: 'Working days to add', type: 'number', value: 10, show: (v) => v.mode === 'add' },
      { id: 'sat', label: 'Saturday is a working day', type: 'toggle', value: false },
      { id: 'hol', label: 'Holidays (YYYY-MM-DD, one per line)', type: 'textarea', rows: 3, value: '', optional: true }
    ],
    compute(v) {
      const hol = new Set(v.hol.split(/\s+/).filter(Boolean));
      const isWork = (x) => { const w = x.getDay(); return w !== 0 && (v.sat || w !== 6) && !hol.has(M.isoDate(x)); };
      const a = D(v.a);
      if (v.mode === 'count') {
        const b = D(v.b); let c = 0, cal = 0; const s = b >= a ? 1 : -1;
        for (let x = new Date(a); s > 0 ? x <= b : x >= b; x.setDate(x.getDate() + s)) { cal++; if (isWork(x)) c++; }
        return { results: [{ label: 'Working days', value: c, fmt: 'int', primary: true, note: 'inclusive of both dates' }, { label: 'Calendar days', value: cal, fmt: 'int' }, { label: 'Non-working days', value: cal - c, fmt: 'int' }] };
      }
      let left = Math.round(v.n); const x = new Date(a);
      while (left > 0) { x.setDate(x.getDate() + 1); if (isWork(x)) left--; }
      return { results: [{ label: 'Date', value: F.longDate(x), primary: true }, { label: 'Calendar days', value: dayDiff(a, x), fmt: 'int' }] };
    }
  });

  const parseHM = (s) => { const [hh, mm, ss] = String(s).split(':').map(Number); return (hh || 0) * 3600 + (mm || 0) * 60 + (ss || 0); };
  UC.add({
    id: 'time-duration', cat: 'datetime', name: 'Time Duration', glyph: 'h:m',
    desc: 'Hours and minutes between two times',
    keywords: 'time duration hours between two times elapsed',
    inputs: [{ id: 'a', label: 'Start time', type: 'time', value: '09:15', half: true }, { id: 'b', label: 'End time', type: 'time', value: '17:40', half: true }, { id: 'brk', label: 'Break', type: 'number', suf: 'min', value: 30, optional: true }],
    compute(v) {
      let d = parseHM(v.b) - parseHM(v.a); if (d < 0) d += 86400;
      d -= (v.brk || 0) * 60;
      return { results: [{ label: 'Duration', value: Math.floor(d / 3600) + ' h ' + Math.round(d % 3600 / 60) + ' min', primary: true, note: v.b < v.a ? 'crosses midnight' : '' }, { label: 'Decimal hours', value: d / 3600, fmt: 'num:2' }, { label: 'Minutes', value: d / 60, fmt: 'int' }] };
    }
  });

  UC.add({
    id: 'time-card', cat: 'datetime', name: 'Weekly Time Card', glyph: 'TC', charts: true,
    desc: 'Total hours worked and pay for the week',
    keywords: 'time card timesheet hours worked weekly pay clock in out',
    inputs: [{ id: 'rows', label: 'Day, in, out, break minutes (one per line)', type: 'textarea', rows: 7, value: 'Mon, 09:00, 17:30, 30\nTue, 08:45, 17:15, 45\nWed, 09:00, 18:00, 30\nThu, 09:10, 17:00, 30\nFri, 09:00, 16:00, 30' }, { id: 'rate', label: 'Hourly rate', type: 'number', unit: '$', value: 32, half: true }, { id: 'ot', label: 'Overtime after (h/week)', type: 'number', value: 40, half: true }],
    compute(v) {
      const rows = v.rows.split('\n').map((l) => l.split(',').map((s) => s.trim())).filter((r) => r.length >= 3).map((r) => { let d = parseHM(r[2]) - parseHM(r[1]); if (d < 0) d += 86400; d -= (parseFloat(r[3]) || 0) * 60; return [r[0], r[1], r[2], d / 3600]; });
      const tot = M.sum(rows.map((r) => r[3])), reg = Math.min(tot, v.ot), ot = Math.max(0, tot - v.ot);
      return { results: [{ label: 'Total hours', value: tot, fmt: 'num:2', primary: true, note: Math.floor(tot) + ' h ' + Math.round(tot % 1 * 60) + ' min' }, { label: 'Regular', value: reg, fmt: 'num:2' }, { label: 'Overtime', value: ot, fmt: 'num:2' }, { label: 'Gross pay', value: reg * v.rate + ot * v.rate * 1.5, fmt: 'money' }], charts: [{ type: 'bar', title: 'Hours per day', labels: rows.map((r) => r[0]), series: [{ label: 'Hours', data: rows.map((r) => r[3]) }], legend: false }], tables: [{ title: 'Days', cols: ['Day', 'In', 'Out', 'Hours'], fmts: ['text', 'text', 'text', 'num:2'], rows }] };
    }
  });

  UC.add({
    id: 'time-calc', cat: 'datetime', name: 'Time Calculator (h:m:s)', glyph: 'hms',
    desc: 'Add and subtract hours, minutes and seconds',
    keywords: 'time calculator add hours minutes seconds sum durations',
    inputs: [{ id: 'list', label: 'Durations (h:mm:ss), prefix − to subtract', type: 'textarea', rows: 5, value: '1:45:30\n2:20:15\n-0:35:00\n0:58:42' }],
    compute(v) {
      const parts = v.list.split(/\n|,/).map((s) => s.trim()).filter(Boolean);
      const total = M.sum(parts.map((p) => { const neg = /^[-−]/.test(p); const t = p.replace(/^[-−+]/, '').split(':').map(Number); const sec = t.length === 3 ? t[0] * 3600 + t[1] * 60 + t[2] : t.length === 2 ? t[0] * 60 + t[1] : t[0]; return (neg ? -1 : 1) * sec; }));
      return { results: [{ label: 'Total', value: F.hms(total), primary: true }, { label: 'Decimal hours', value: total / 3600, fmt: 'num:4' }, { label: 'Minutes', value: total / 60, fmt: 'num:2' }, { label: 'Seconds', value: total, fmt: 'int' }, { label: 'Days', value: F.duration(total) }] };
    }
  });

  UC.add({
    id: 'timezone', cat: 'datetime', name: 'Time Zone Converter', glyph: 'TZ',
    desc: 'Convert a time across world time zones (DST-aware)',
    keywords: 'time zone converter world clock utc gmt ist est pst meeting planner',
    render(box) {
      let zones = []; try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) { zones = ['UTC', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo']; }
      const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const saved = UC.store.get('tzlist', ['America/Los_Angeles', 'America/New_York', 'Europe/London', 'Europe/Paris', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney']);
      const now = new Date();
      const dt = h('input', { class: 'inp', type: 'datetime-local', value: M.isoDate(now) + 'T' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') });
      const src = h('select', { class: 'inp' }, zones.map((z) => h('option', { value: z, text: z.replace(/_/g, ' '), selected: z === local })));
      const add = h('select', { class: 'inp' }, [h('option', { value: '', text: '+ Add a time zone…' })].concat(zones.map((z) => h('option', { value: z, text: z.replace(/_/g, ' ') }))));
      const list = h('div', { class: 'tz-list' });
      box.append(h('div', { class: 'card' }, h('div', { class: 'form' },
        h('div', { class: 'field half' }, h('label', { text: 'Date & time' }), h('div', { class: 'ctl' }, dt)),
        h('div', { class: 'field half' }, h('label', { text: 'In time zone' }), h('div', { class: 'ctl select' }, src)),
        h('div', { class: 'field' }, h('div', { class: 'ctl select' }, add)))), h('div', { class: 'card', style: 'margin-top:20px' }, list));
      const offset = (z, d) => { const p = new Intl.DateTimeFormat('en-US', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts(d).find((x) => x.type === 'timeZoneName'); return p ? p.value.replace('GMT', 'UTC') : ''; };
      function zonedToUtc(str, z) {
        const [d, t] = str.split('T'); const [Y, Mo, Da] = d.split('-').map(Number); const [hh, mm] = t.split(':').map(Number);
        let guess = Date.UTC(Y, Mo - 1, Da, hh, mm);
        for (let i = 0; i < 3; i++) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess)).map((x) => [x.type, x.value])); const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute); guess += Date.UTC(Y, Mo - 1, Da, hh, mm) - asUtc; }
        return new Date(guess);
      }
      function draw() {
        list.innerHTML = '';
        if (!dt.value) return;
        const inst = zonedToUtc(dt.value, src.value);
        [src.value].concat(saved.filter((z) => z !== src.value)).forEach((z, i) => {
          const time = inst.toLocaleTimeString(UC.settings.locale, { timeZone: z, hour: 'numeric', minute: '2-digit' });
          const date = inst.toLocaleDateString(UC.settings.locale, { timeZone: z, weekday: 'short', month: 'short', day: 'numeric' });
          const hr = +new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', hourCycle: 'h23' }).format(inst);
          const icon = hr >= 7 && hr < 19 ? '☀︎' : '☾';
          const work = hr >= 9 && hr < 18;
          const row = h('div', { class: 'tz-row' + (i === 0 ? ' src' : '') },
            h('div', { class: 'tz-name', html: '<b>' + UC.esc(z.split('/').pop().replace(/_/g, ' ')) + '</b><span>' + UC.esc(z) + ' · ' + offset(z, inst) + '</span>' }),
            h('div', { class: 'tz-time', html: '<b>' + time + '</b><span>' + icon + ' ' + date + (work ? ' · <em class="tone-good">working hours</em>' : '') + '</span>' }),
            i === 0 ? h('span', { class: 'pill', text: 'source' }) : h('button', { class: 'icon-btn', 'aria-label': 'Remove', html: UC.icon('close'), onclick: () => { saved.splice(saved.indexOf(z), 1); UC.store.set('tzlist', saved); draw(); } }));
          list.append(row);
        });
      }
      add.addEventListener('change', () => { if (add.value && !saved.includes(add.value)) { saved.push(add.value); UC.store.set('tzlist', saved); } add.value = ''; draw(); });
      [dt, src].forEach((e) => e.addEventListener('input', draw));
      src.addEventListener('change', draw);
      draw();
    }
  });

  UC.add({
    id: 'countdown', cat: 'datetime', name: 'Countdown Timer to a Date', glyph: 'T−',
    desc: 'Live countdown to any event',
    keywords: 'countdown timer days until event new year christmas',
    render(box) {
      const ny = (new Date().getFullYear() + 1) + '-01-01T00:00';
      const name = h('input', { class: 'inp', type: 'text', value: UC.store.get('cdName', 'New Year') });
      const when = h('input', { class: 'inp', type: 'datetime-local', value: UC.store.get('cdWhen', ny) });
      const out = h('div', { class: 'countdown' });
      box.append(h('div', { class: 'card' }, h('div', { class: 'form' }, h('div', { class: 'field half' }, h('label', { text: 'Event' }), h('div', { class: 'ctl' }, name)), h('div', { class: 'field half' }, h('label', { text: 'Date & time' }), h('div', { class: 'ctl' }, when)))), h('div', { class: 'card results', style: 'margin-top:20px' }, out));
      const tick = () => {
        if (!out.isConnected) { clearInterval(t); return; }
        const diff = new Date(when.value) - new Date();
        const a = Math.abs(diff) / 1000, parts = [[Math.floor(a / 86400), 'days'], [Math.floor(a % 86400 / 3600), 'hours'], [Math.floor(a % 3600 / 60), 'minutes'], [Math.floor(a % 60), 'seconds']];
        out.innerHTML = '<div class="res-primary"><div class="lbl">' + UC.esc(name.value || 'Event') + (diff < 0 ? ' — time since' : ' — time remaining') + '</div></div><div class="cd-grid">' + parts.map(([v, l]) => '<div><b>' + String(v).padStart(2, '0') + '</b><span>' + l + '</span></div>').join('') + '</div><div class="res-note">' + F.longDate(new Date(when.value)) + ' · ' + F.int(a / 3600) + ' hours · ' + F.int(a) + ' seconds</div>';
      };
      const t = setInterval(tick, 1000);
      [name, when].forEach((e) => e.addEventListener('input', () => { UC.store.set('cdName', name.value); UC.store.set('cdWhen', when.value); tick(); }));
      tick();
    }
  });

  UC.add({
    id: 'unix-time', cat: 'datetime', name: 'Unix Timestamp Converter', glyph: 'EPOCH',
    desc: 'Epoch seconds/ms ↔ human-readable dates',
    keywords: 'unix timestamp epoch time converter posix milliseconds iso 8601',
    inputs: [{ id: 'ts', label: 'Timestamp (seconds or milliseconds)', type: 'text', value: String(Math.floor(Date.now() / 1000)) }],
    compute(v) {
      let x = Number(v.ts.trim()); if (!isFinite(x)) { const d0 = new Date(v.ts); if (isNaN(d0)) UC.fail('Enter a timestamp or a date string.'); x = d0.getTime() / 1000; }
      const ms = Math.abs(x) > 1e11 ? x : x * 1000, d = new Date(ms);
      return { results: [{ label: 'Local time', value: d.toLocaleString(UC.settings.locale, { dateStyle: 'full', timeStyle: 'long' }), primary: true }, { label: 'UTC', value: d.toUTCString() }, { label: 'ISO 8601', value: d.toISOString() }, { label: 'Seconds', value: String(Math.floor(ms / 1000)) }, { label: 'Milliseconds', value: String(ms) }, { label: 'Relative', value: rel(ms - Date.now()) }] };
      function rel(dms) { const s = Math.abs(dms) / 1000, u = s < 3600 ? [s / 60, 'minute'] : s < 86400 ? [s / 3600, 'hour'] : s < 86400 * 365 ? [s / 86400, 'day'] : [s / 86400 / 365.25, 'year']; const n2 = Math.round(u[0]); return dms < 0 ? n2 + ' ' + u[1] + (n2 === 1 ? '' : 's') + ' ago' : 'in ' + n2 + ' ' + u[1] + (n2 === 1 ? '' : 's'); }
    }
  });

  UC.add({
    id: 'day-of-week', cat: 'datetime', name: 'Day of the Week & Week Number', glyph: 'DOW',
    desc: 'Weekday, ISO week, day of year, quarter & leap year',
    keywords: 'day of week what day was week number iso calendar leap year quarter',
    inputs: [{ id: 'd', label: 'Date', type: 'date' }],
    compute(v) {
      const d = D(v.d), y = d.getFullYear();
      const t = new Date(Date.UTC(y, d.getMonth(), d.getDate())); const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn);
      const wk = Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / DAY + 1) / 7);
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      const doy = dayDiff(new Date(y, 0, 1), d) + 1;
      return { results: [{ label: 'Day of the week', value: d.toLocaleDateString(UC.settings.locale, { weekday: 'long' }), primary: true, note: F.longDate(d) }, { label: 'ISO week', value: t.getUTCFullYear() + '-W' + String(wk).padStart(2, '0') }, { label: 'Day of year', value: doy + ' / ' + (leap ? 366 : 365) }, { label: 'Quarter', value: 'Q' + (Math.floor(d.getMonth() / 3) + 1) }, { label: 'Leap year', value: leap ? 'Yes' : 'No' }, { label: 'Days left in year', value: (leap ? 366 : 365) - doy, fmt: 'int' }] };
    }
  });

  UC.add({
    id: 'workday-hours', cat: 'datetime', name: 'Hours ↔ Workdays', glyph: 'h/d',
    desc: 'Convert project hours into days, weeks and deadlines',
    keywords: 'hours to days workdays project estimate',
    inputs: [{ id: 'hrs', label: 'Total hours', type: 'number', value: 260 }, { id: 'hpd', label: 'Hours per day', type: 'number', value: 7.5, half: true }, { id: 'dpw', label: 'Days per week', type: 'number', value: 5, half: true }, { id: 'start', label: 'Start date', type: 'date' }],
    compute(v) {
      const days = v.hrs / v.hpd; let left = Math.ceil(days); const x = D(v.start);
      while (left > 1) { x.setDate(x.getDate() + 1); const w = x.getDay(); if (v.dpw >= 7 || (w !== 0 && (v.dpw >= 6 || w !== 6))) left--; }
      return { results: [{ label: 'Workdays', value: days, fmt: 'num:1', primary: true }, { label: 'Work weeks', value: days / v.dpw, fmt: 'num:1' }, { label: 'Finishes on', value: F.longDate(x) }] };
    }
  });
})(window.UC);
