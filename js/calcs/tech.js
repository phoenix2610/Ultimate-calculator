(function (UC) {
  'use strict';
  const M = UC.m, F = UC.fmt, S = UC.step, esc = UC.esc;
  const enc = (s) => new TextEncoder().encode(s);
  const hexOf = (bytes) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
  const box = (title, body, sub) => '<div class="card-title"><b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</div>' + body;
  const bytesFmt = (b, bin) => {
    const k = bin ? 1024 : 1000, u = bin ? ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB'] : ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
    let i = 0; while (Math.abs(b) >= k && i < u.length - 1) { b /= k; i++; }
    return F.num(b, Math.abs(b) < 10 ? 2 : 1) + ' ' + u[i];
  };
  const human = (s) => {
    if (!isFinite(s)) return '∞ (never)';
    if (s < 1) return 'less than a second';
    const Y = 31557600;
    if (s >= Y) {
      const y = s / Y;
      if (y >= 1e15) return F.sci(y, 3) + ' years';
      for (const [k, n] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) if (y >= k) return F.num(y / k, 1) + ' ' + n + ' years';
      return F.num(y, 1) + (M.round(y, 1) === 1 ? ' year' : ' years');
    }
    for (const [k, n] of [[86400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']]) if (s >= k) { const x = M.round(s / k, 1); return F.num(x, 1) + ' ' + n + (x === 1 ? '' : 's'); }
  };
  const swatch = (hex, label) => '<div class="swatch" title="' + hex + '"><div style="background:' + hex + '"></div><span>' + esc(label || hex) + '</span></div>';
  const LOG_Y = { scales: { y: { type: 'logarithmic' } } };

  const ip4 = (s) => {
    const p = String(s).trim().split('.');
    if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return NaN;
    return p.reduce((a, x) => a * 256 + Number(x), 0);
  };
  const dot = (x) => [24, 16, 8, 0].map((s) => (x >>> s) & 255).join('.');
  const mask4 = (p) => (p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0);
  const in4 = (ip, net, p) => ((ip & mask4(p)) >>> 0) === ip4(net);

  UC.add({
    id: 'subnet', cat: 'tech', name: 'IPv4 Subnet Calculator', glyph: 'CIDR', popular: true,
    desc: 'Network, broadcast, mask, wildcard & host range from CIDR',
    keywords: 'ip subnet cidr netmask network broadcast wildcard host range ipv4 calculator prefix',
    related: ['ipv6', 'base-converter', 'bitwise'],
    inputs: [
      { id: 'ip', label: 'IP address (or a.b.c.d/nn)', type: 'text', value: '192.168.1.130' },
      { id: 'p', label: 'Prefix length (CIDR)', type: 'number', pre: '/', value: 26, slider: [0, 32, 1], step: 1, min: 0 }
    ],
    compute(v) {
      let s = String(v.ip).trim(), p = v.p;
      if (s.includes('/')) { const [a, b] = s.split('/'); s = a; p = /^\d+$/.test(b.trim()) ? Number(b) : ip4(b) >= 0 ? 32 - Math.log2(2 ** 32 - ip4(b)) : NaN; }
      const ip = ip4(s);
      if (isNaN(ip)) UC.fail('Enter a valid IPv4 address such as 192.168.1.10.');
      if (!(Number.isInteger(p) && p >= 0 && p <= 32)) UC.fail('Prefix length must be a whole number from 0 to 32.');
      const mask = mask4(p), wild = (~mask) >>> 0, net = (ip & mask) >>> 0, bc = (net | wild) >>> 0, total = 2 ** (32 - p);
      const hosts = p === 32 ? 1 : p === 31 ? 2 : total - 2, first = p >= 31 ? net : net + 1, last = p >= 31 ? bc : bc - 1;
      const o1 = ip >>> 24, cls = o1 < 128 ? 'A' : o1 < 192 ? 'B' : o1 < 224 ? 'C' : o1 < 240 ? 'D (multicast)' : 'E (reserved)';
      const kinds = [['10.0.0.0', 8, 'Private (RFC 1918)'], ['172.16.0.0', 12, 'Private (RFC 1918)'], ['192.168.0.0', 16, 'Private (RFC 1918)'], ['127.0.0.0', 8, 'Loopback'], ['169.254.0.0', 16, 'Link-local (APIPA)'], ['100.64.0.0', 10, 'Carrier-grade NAT (RFC 6598)'], ['0.0.0.0', 8, '“This network”'], ['192.0.2.0', 24, 'Documentation (TEST-NET-1)'], ['198.51.100.0', 24, 'Documentation (TEST-NET-2)'], ['203.0.113.0', 24, 'Documentation (TEST-NET-3)'], ['198.18.0.0', 15, 'Benchmarking'], ['224.0.0.0', 4, 'Multicast'], ['240.0.0.0', 4, 'Reserved']];
      const kind = ip === 0xFFFFFFFF ? 'Limited broadcast' : (kinds.find((k) => in4(ip, k[0], k[1])) || [0, 0, 'Public (globally routable)'])[2];
      const bin = (x) => x.toString(2).padStart(32, '0');
      const colored = (x) => { const b = bin(x); return b.split('').map((c, i) => (i && i % 8 === 0 ? '.' : '') + (i < p ? '<b style="color:var(--gold)">' + c + '</b>' : '<span style="color:var(--muted)">' + c + '</span>')).join(''); };
      const parent = Math.max(0, p - 6), pNet = (ip & mask4(parent)) >>> 0, rows = [];
      for (let i = 0; i < 2 ** (p - parent); i++) {
        const n = pNet + i * total, r = [dot(n) + '/' + p, p >= 31 ? dot(n) : dot(n + 1), p >= 31 ? dot(n + total - 1) : dot(n + total - 2), dot(n + total - 1)];
        if (n === net) r._hl = true; rows.push(r);
      }
      return {
        results: [
          { label: 'Network address', value: dot(net) + '/' + p, primary: true, note: kind },
          { label: 'Broadcast address', value: p >= 31 ? 'n/a (' + dot(bc) + ')' : dot(bc) },
          { label: 'Subnet mask', value: dot(mask) },
          { label: 'Wildcard mask', value: dot(wild) },
          { label: 'Usable host range', value: dot(first) + ' – ' + dot(last), wide: true },
          { label: 'Usable hosts', value: hosts, fmt: 'int', note: p === 31 ? 'point-to-point link (RFC 3021)' : p === 32 ? 'single host route' : 'excludes network & broadcast' },
          { label: 'Total addresses', value: total, fmt: 'int' },
          { label: 'IP class', value: cls },
          { label: 'Address type', value: kind, tone: /Public/.test(kind) ? 'warn' : 'good' },
          { label: 'IP as integer / hex', value: ip + ' · 0x' + ip.toString(16).toUpperCase().padStart(8, '0') },
          { label: 'Reverse DNS', value: dot(ip).split('.').reverse().join('.') + '.in-addr.arpa', wide: true }
        ],
        html: box('Binary view', '<dl class="kv"><dt>Address</dt><dd>' + colored(ip) + '</dd><dt>Mask</dt><dd>' + colored(mask) + '</dd><dt>Network</dt><dd>' + colored(net) + '</dd><dt>Broadcast</dt><dd>' + colored(bc) + '</dd></dl>', p + ' network bits · ' + (32 - p) + ' host bits'),
        tables: [{ title: '/' + p + ' subnets inside ' + dot(pNet) + '/' + parent, cols: ['Subnet', 'First host', 'Last host', 'Broadcast'], rows }],
        steps: [S.h('Mask'), S.f('/' + p + ' → ' + p + ' ones followed by ' + (32 - p) + ' zeros = ' + dot(mask)), S.h('Network = address AND mask'), S.f(dot(ip) + ' AND ' + dot(mask) + ' = ' + dot(net)), S.h('Broadcast = network OR wildcard'), S.f(dot(net) + ' OR ' + dot(wild) + ' = ' + dot(bc)), S.f('Hosts = 2^' + (32 - p) + (p < 31 ? ' − 2 = ' : ' = ') + F.int(hosts))]
      };
    },
    about: '<p>CIDR notation <code>/n</code> means the first <i>n</i> bits identify the network. The network address has all host bits 0, the broadcast address has all host bits 1, and everything in between is assignable. /31 links (RFC 3021) and /32 host routes have no separate network/broadcast addresses.</p>'
  });

  const parse6 = (str) => {
    let s = String(str).trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
    if (/\.\d+$/.test(s)) {
      const i = s.lastIndexOf(':'), v4 = ip4(s.slice(i + 1));
      if (isNaN(v4)) return null;
      s = s.slice(0, i + 1) + (v4 >>> 16).toString(16) + ':' + (v4 & 0xFFFF).toString(16);
    }
    const halves = s.split('::');
    if (halves.length > 2) return null;
    const part = (x) => (x ? x.split(':') : []);
    const head = part(halves[0]), tail = halves.length === 2 ? part(halves[1]) : [];
    if (head.concat(tail).some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
    let groups;
    if (halves.length === 2) { const miss = 8 - head.length - tail.length; if (miss < 1) return null; groups = head.concat(Array(miss).fill('0'), tail); } else { if (head.length !== 8) return null; groups = head; }
    return groups.map((g) => parseInt(g, 16));
  };
  const compress6 = (g) => {
    let best = -1, len = 0;
    for (let i = 0; i < 8;) { if (g[i]) { i++; continue; } let j = i; while (j < 8 && !g[j]) j++; if (j - i > len && j - i >= 2) { best = i; len = j - i; } i = j; }
    const h = g.map((x) => x.toString(16));
    if (best < 0) return h.join(':');
    return h.slice(0, best).join(':') + '::' + h.slice(best + len).join(':');
  };
  const big6 = (g) => g.reduce((a, x) => (a << 16n) | BigInt(x), 0n);
  const groups6 = (b) => M.range(8, (i) => Number((b >> BigInt(112 - 16 * i)) & 0xFFFFn));

  UC.add({
    id: 'ipv6', cat: 'tech', name: 'IPv6 Expand / Compress', glyph: 'v6',
    desc: 'Full and shortened forms, prefix range, type & reverse DNS',
    keywords: 'ipv6 expand compress shorten address prefix subnet ip6.arpa rfc 5952',
    related: ['subnet', 'base-converter'],
    inputs: [{ id: 'ip', label: 'IPv6 address (optional /prefix)', type: 'text', value: '2001:0db8:0000:0000:0000:ff00:0042:8329/64' }],
    compute(v) {
      const [a, pre] = String(v.ip).trim().split('/');
      const g = parse6(a);
      if (!g) UC.fail('That is not a valid IPv6 address.');
      const p = pre == null || pre.trim() === '' ? 128 : Number(pre);
      if (!(Number.isInteger(p) && p >= 0 && p <= 128)) UC.fail('Prefix must be 0–128.');
      const val = big6(g), full = (1n << 128n) - 1n, mask = p === 0 ? 0n : (full << BigInt(128 - p)) & full;
      const net = val & mask, last = net | (full ^ mask);
      const exp = g.map((x) => x.toString(16).padStart(4, '0')).join(':');
      const inNet = (cidr) => { const [n, l] = cidr.split('/'); const m = l === '0' ? 0n : (full << BigInt(128 - l)) & full; return (val & m) === big6(parse6(n)); };
      const types = [['::/128', 'Unspecified'], ['::1/128', 'Loopback'], ['::ffff:0:0/96', 'IPv4-mapped'], ['64:ff9b::/96', 'NAT64'], ['2001:db8::/32', 'Documentation'], ['2002::/16', '6to4'], ['2001::/32', 'Teredo'], ['fe80::/10', 'Link-local unicast'], ['fc00::/7', 'Unique local (private)'], ['ff00::/8', 'Multicast'], ['2000::/3', 'Global unicast']];
      const type = (types.find((t) => inNet(t[0])) || [0, 'Reserved / unassigned'])[1];
      const count = 1n << BigInt(128 - p);
      const res = [
        { label: 'Compressed (RFC 5952)', value: compress6(g) + (pre != null ? '/' + p : ''), primary: true, wide: true, note: type },
        { label: 'Expanded', value: exp, wide: true },
        { label: 'Address type', value: type },
        { label: 'Prefix', value: '/' + p, note: p === 64 ? 'standard LAN subnet' : p === 48 ? 'typical site allocation' : p === 56 ? 'typical home allocation' : '' }
      ];
      if (p < 128) res.push({ label: 'Network', value: compress6(groups6(net)) + '/' + p, wide: true }, { label: 'First address', value: compress6(groups6(net)), wide: true }, { label: 'Last address', value: compress6(groups6(last)), wide: true }, { label: 'Addresses in prefix', value: '2^' + (128 - p) + (p >= 64 ? ' = ' + F.int(Number(count)) : ' ≈ ' + F.sci(Number(count), 4)), wide: true });
      if (p <= 64 && p > 0) res.push({ label: '/64 subnets in prefix', value: '2^' + (64 - p) + ' = ' + (64 - p <= 50 ? F.int(2 ** (64 - p)) : F.sci(2 ** (64 - p), 4)) });
      res.push({ label: 'Reverse DNS', value: exp.replace(/:/g, '').split('').reverse().join('.') + '.ip6.arpa', wide: true });
      return {
        results: res,
        html: box('Groups', '<table class="mini-table"><tr>' + g.map((x, i) => '<th class="r">' + (i + 1) + '</th>').join('') + '</tr><tr>' + g.map((x) => '<td class="r">' + x.toString(16).padStart(4, '0') + '</td>').join('') + '</tr></table>', '8 × 16 bits'),
        steps: ['Expand: restore leading zeros in every group and replace “::” with the missing all-zero groups.', 'Compress: drop leading zeros, then replace the longest run of two or more zero groups (the first, on a tie) with “::”.']
      };
    }
  });

  const parseBig = (str, base) => {
    let s = String(str).trim().toLowerCase().replace(/[\s_,]/g, '');
    let neg = false;
    if (s[0] === '-') { neg = true; s = s.slice(1); } else if (s[0] === '+') s = s.slice(1);
    const pf = { '0x': 16, '0b': 2, '0o': 8 }[s.slice(0, 2)];
    if (pf && (base === 0 || base === pf || (base === 10 && pf))) { base = pf; s = s.slice(2); }
    if (!base) base = 10;
    if (!s) UC.fail('Enter a number.');
    let n = 0n; const B = BigInt(base);
    for (const ch of s) {
      const d = parseInt(ch, 36);
      if (isNaN(d) || d >= base) UC.fail('“' + ch + '” is not a valid base-' + base + ' digit.');
      n = n * B + BigInt(d);
    }
    return neg ? -n : n;
  };
  const grp = (s, n, sep) => s.replace(new RegExp('\\B(?=(.{' + n + '})+$)', 'g'), sep || ' ');
  const WIDTHS = [[8, '8-bit'], [16, '16-bit'], [32, '32-bit'], [64, '64-bit']];

  UC.add({
    id: 'base-converter', cat: 'tech', name: 'Programmer Base Converter', glyph: '0x', popular: true,
    desc: 'Binary, octal, decimal, hex & two’s complement (arbitrary size)',
    keywords: 'number base converter binary octal decimal hexadecimal hex radix twos complement programmer bigint signed unsigned',
    related: ['bitwise', 'subnet', 'chmod'],
    inputs: [
      { id: 'x', label: 'Number', type: 'text', value: '-42' },
      { id: 'from', label: 'Input base', type: 'select', seg: true, options: [[10, 'Dec'], [16, 'Hex'], [2, 'Bin'], [8, 'Oct'], [0, 'Other']], value: 10 },
      { id: 'b', label: 'Custom base (2–36)', type: 'number', value: 36, show: (v) => v.from === 0 },
      { id: 'w', label: 'Word size for two’s complement', type: 'select', seg: true, options: WIDTHS, value: 32 }
    ],
    compute(v) {
      const base = v.from === 0 ? v.b : v.from;
      if (!(Number.isInteger(base) && base >= 2 && base <= 36)) UC.fail('Base must be a whole number from 2 to 36.');
      const n = parseBig(v.x, base), W = BigInt(v.w), lim = 1n << W;
      const fits = n >= -(lim >> 1n) && n < lim;
      const u = n < 0n ? lim + n : n, signed = u >= (lim >> 1n) ? u - lim : u;
      const abs = n < 0n ? -n : n, sg = n < 0n ? '−' : '';
      const pop = abs.toString(2).split('').filter((c) => c === '1').length;
      const res = [
        { label: 'Decimal', value: sg + grp(abs.toString(10), 3, ','), primary: true, wide: true },
        { label: 'Hexadecimal', value: sg + '0x' + grp(abs.toString(16).toUpperCase(), 4), wide: true },
        { label: 'Binary', value: sg + grp(abs.toString(2), 4), wide: true },
        { label: 'Octal', value: sg + '0o' + abs.toString(8) }
      ];
      if (v.from === 0) res.push({ label: 'Base ' + base, value: sg + abs.toString(base).toUpperCase() });
      res.push({ label: 'Bit length', value: abs.toString(2).length, fmt: 'int', note: pop + ' bits set (magnitude)' });
      if (fits) {
        const hx = u.toString(16).toUpperCase().padStart(v.w / 4, '0'), bn = u.toString(2).padStart(v.w, '0');
        res.push({ divider: v.w + '-bit two’s complement' }, { label: 'Hex (' + v.w + '-bit)', value: '0x' + grp(hx, 4) }, { label: 'As signed', value: signed.toString(), fmt: 'text' }, { label: 'As unsigned', value: grp(u.toString(), 3, ','), fmt: 'text' }, { label: 'Range (signed)', value: (-(lim >> 1n)).toString() + ' … ' + ((lim >> 1n) - 1n).toString(), wide: true });
        const bytes = M.range(v.w / 8, (i) => Number((u >> BigInt(v.w - 8 - 8 * i)) & 255n));
        return {
          results: res,
          html: box('Bit view', '<div class="big-out">' + grp(bn, 4).split(' ').map((nib, i) => '<span style="' + (i % 2 ? '' : 'color:var(--gold)') + '">' + nib + '</span>').join(' ') + '</div><table class="mini-table" style="margin-top:10px"><tr><th>Byte</th><th class="r">Hex</th><th class="r">Binary</th><th class="r">Dec</th><th class="r">ASCII</th></tr>' + bytes.map((b, i) => '<tr><td>' + (v.w / 8 - 1 - i) + (i === 0 ? ' (MSB)' : i === bytes.length - 1 ? ' (LSB)' : '') + '</td><td class="r">' + b.toString(16).toUpperCase().padStart(2, '0') + '</td><td class="r">' + b.toString(2).padStart(8, '0') + '</td><td class="r">' + b + '</td><td class="r">' + (b >= 32 && b < 127 ? esc(String.fromCharCode(b)) : '·') + '</td></tr>').join('') + '</table>', 'big-endian, bit ' + (v.w - 1) + ' → 0'),
          steps: n < 0n ? [S.h('Two’s complement of a negative number'), S.f('2^' + v.w + ' − |n| = ' + lim + ' − ' + abs + ' = ' + u), S.note('Equivalently: invert all bits of |n| and add 1.')] : [S.f('Value = Σ digitᵢ × ' + base + '^i'), S.note(signed !== u ? 'The top bit is set, so as a signed ' + v.w + '-bit integer this pattern means ' + signed + '.' : 'Positive and below 2^' + (v.w - 1) + ', so signed and unsigned readings agree.')]
        };
      }
      res.push({ label: 'Two’s complement', value: 'Does not fit in ' + v.w + ' bits', tone: 'warn', wide: true });
      return { results: res };
    },
    about: '<p>Uses JavaScript BigInt, so numbers of any size convert exactly. Prefixes <code>0x</code>, <code>0b</code> and <code>0o</code> are recognized. Two’s complement represents −n as 2<sup>w</sup> − n in a w-bit word.</p>'
  });

  UC.add({
    id: 'bitwise', cat: 'tech', name: 'Bitwise Operations', glyph: '&|^',
    desc: 'AND, OR, XOR, NOT and shifts with a bit-by-bit view',
    keywords: 'bitwise and or xor not nand nor shift left right logical arithmetic bits mask programmer',
    related: ['base-converter', 'subnet'],
    inputs: [
      { id: 'a', label: 'A (dec, 0x hex, 0b binary)', type: 'text', value: '0b1100_1010' },
      { id: 'op', label: 'Operation', type: 'select', options: [['and', 'A AND B'], ['or', 'A OR B'], ['xor', 'A XOR B'], ['nand', 'A NAND B'], ['nor', 'A NOR B'], ['xnor', 'A XNOR B'], ['not', 'NOT A'], ['shl', 'A << B (shift left)'], ['sar', 'A >> B (arithmetic right)'], ['shr', 'A >>> B (logical right)']], value: 'and' },
      { id: 'b', label: 'B / shift amount', type: 'text', value: '0x5C', show: (v) => v.op !== 'not' },
      { id: 'w', label: 'Word size', type: 'select', seg: true, options: WIDTHS, value: 8 }
    ],
    compute(v) {
      const W = BigInt(v.w), lim = 1n << W, mk = lim - 1n;
      const uns = (x) => ((x % lim) + lim) % lim, sgn = (x) => (x >= (lim >> 1n) ? x - lim : x);
      const a = uns(parseBig(v.a, 0)), b = v.op === 'not' ? 0n : uns(parseBig(v.b, 0));
      const sh = Number(b);
      if (/^(shl|sar|shr)$/.test(v.op) && sh > v.w) UC.fail('Shift amount must be 0–' + v.w + '.');
      const r = uns({ and: a & b, or: a | b, xor: a ^ b, nand: mk ^ (a & b), nor: mk ^ (a | b), xnor: mk ^ (a ^ b), not: mk ^ a, shl: (a << b) & mk, sar: sgn(a) >> b, shr: a >> b }[v.op]);
      const bn = (x) => grp(x.toString(2).padStart(v.w, '0'), 4);
      const hx = (x) => '0x' + x.toString(16).toUpperCase().padStart(v.w / 4, '0');
      const sym = { and: 'AND', or: 'OR', xor: 'XOR', nand: 'NAND', nor: 'NOR', xnor: 'XNOR', not: 'NOT', shl: '<<', sar: '>>', shr: '>>>' }[v.op];
      const row = (l, x, hl) => '<tr' + (hl ? ' style="color:var(--gold)"' : '') + '><td>' + l + '</td><td class="r">' + bn(x) + '</td><td class="r">' + hx(x) + '</td><td class="r">' + x + '</td></tr>';
      return {
        results: [
          { label: 'Result (unsigned)', value: r.toString(), primary: true, note: hx(r) },
          { label: 'Result (signed ' + v.w + '-bit)', value: sgn(r).toString() },
          { label: 'Binary', value: bn(r), wide: true },
          { label: 'Bits set', value: r.toString(2).split('').filter((c) => c === '1').length, fmt: 'int' }
        ],
        html: box('A ' + sym + (v.op === 'not' ? '' : ' B'), '<table class="mini-table"><tr><th></th><th class="r">Binary</th><th class="r">Hex</th><th class="r">Dec</th></tr>' + row('A', a) + (v.op === 'not' ? '' : row(/^s/.test(v.op) ? 'shift' : 'B', b)) + row('=', r, true) + '</table>'),
        steps: [{ and: '1 only where both bits are 1', or: '1 where either bit is 1', xor: '1 where the bits differ', nand: 'NOT (A AND B)', nor: 'NOT (A OR B)', xnor: '1 where the bits are equal', not: 'every bit flipped', shl: 'bits move left; zeros enter on the right; overflow is discarded (× 2^B)', sar: 'bits move right; the sign bit is copied in (÷ 2^B, rounding toward −∞)', shr: 'bits move right; zeros enter on the left' }[v.op]]
      };
    }
  });

  const hexRgb = (h) => {
    h = String(h).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const rgbHex = (c) => '#' + c.map((x) => Math.round(M.clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
  const rgbHsl = ([r, g, b]) => {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    return [h, s * 100, l * 100];
  };
  const hslRgb = (h, s, l) => {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map((n) => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const mix = (c, t, w) => c.map((x, i) => x + (t[i] - x) * w);

  UC.add({
    id: 'color-converter', cat: 'tech', name: 'Color Converter & Palette', glyph: '#HEX', popular: true,
    desc: 'HEX ↔ RGB ↔ HSL ↔ HSV ↔ CMYK with tints, shades & harmonies',
    keywords: 'color converter hex rgb hsl hsv hsb cmyk palette tints shades complementary triadic analogous colour picker',
    related: ['color-contrast'],
    inputs: [{ id: 'c', label: 'Color', type: 'color', value: '#d9b26a' }],
    compute(v) {
      const c = hexRgb(v.c);
      if (!c) UC.fail('Enter a hex color like #1e90ff.');
      const [h, s, l] = rgbHsl(c), mx = Math.max(...c) / 255, mn = Math.min(...c) / 255;
      const hsv = [h, mx ? (mx - mn) / mx * 100 : 0, mx * 100];
      const k = 1 - mx, cmyk = k >= 1 ? [0, 0, 0, 100] : c.map((x) => (1 - x / 255 - k) / (1 - k) * 100).concat(k * 100);
      const r0 = (x) => Math.round(x), hex = rgbHex(c);
      const L = lum(c), cw = ratio(c, [255, 255, 255]), cb = ratio(c, [0, 0, 0]);
      const steps9 = M.range(9, (i) => (i + 1) / 10);
      const tints = steps9.map((w) => rgbHex(mix(c, [255, 255, 255], w))), shades = steps9.map((w) => rgbHex(mix(c, [0, 0, 0], w)));
      const harm = [['Complement', 180], ['Triadic +120°', 120], ['Triadic −120°', 240], ['Analogous +30°', 30], ['Analogous −30°', 330], ['Split +150°', 150], ['Split −150°', 210]].map(([n, d]) => [n, rgbHex(hslRgb((h + d) % 360, s, l))]);
      const row = (t, list) => box(t, '<div class="swatches">' + list.join('') + '</div>');
      return {
        results: [
          { label: 'HEX', value: hex.toUpperCase(), primary: true, note: 'R ' + c[0] + ' · G ' + c[1] + ' · B ' + c[2] },
          { label: 'RGB', value: 'rgb(' + c.join(', ') + ')' },
          { label: 'HSL', value: 'hsl(' + r0(h) + ', ' + r0(s) + '%, ' + r0(l) + '%)' },
          { label: 'HSV / HSB', value: r0(hsv[0]) + '°, ' + r0(hsv[1]) + '%, ' + r0(hsv[2]) + '%' },
          { label: 'CMYK', value: cmyk.map(r0).join('%, ') + '%' },
          { label: 'Decimal', value: parseInt(hex.slice(1), 16), fmt: 'int' },
          { label: 'Relative luminance', value: L, fmt: 'fixed:4' },
          { label: 'Best text color', value: cw >= cb ? 'White' : 'Black', note: 'contrast ' + F.num(Math.max(cw, cb), 2) + ':1' }
        ],
        html: '<div class="swatches" style="margin-bottom:14px">' + swatch(hex, 'base ' + hex) + '</div>' + row('Tints (mixed with white)', tints.map((x, i) => swatch(x, (i + 1) * 10 + '% · ' + x))) + row('Shades (mixed with black)', shades.map((x, i) => swatch(x, (i + 1) * 10 + '% · ' + x))) + row('Harmonies', harm.map(([n, x]) => swatch(x, n + ' ' + x))),
        steps: [S.f('L = (max + min) / 2 = ' + F.num(l, 1) + '%'), S.f('S = (max − min) / (1 − |2L − 1|) = ' + F.num(s, 1) + '%'), S.f('K = 1 − max(R′,G′,B′) = ' + F.num(k * 100, 1) + '%;  C = (1 − R′ − K)/(1 − K)')]
      };
    }
  });

  UC.add({
    id: 'color-contrast', cat: 'tech', name: 'Color Contrast Checker (WCAG)', glyph: 'AA',
    desc: 'Contrast ratio with AA / AAA pass-fail and a fix suggestion',
    keywords: 'color contrast checker wcag accessibility a11y aa aaa ratio text background luminance',
    related: ['color-converter'],
    inputs: [
      { id: 'fg', label: 'Text color', type: 'color', value: '#777777', half: true },
      { id: 'bg', label: 'Background', type: 'color', value: '#ffffff', half: true }
    ],
    compute(v) {
      const f = hexRgb(v.fg), b = hexRgb(v.bg);
      if (!f || !b) UC.fail('Enter both colors as hex, e.g. #333333.');
      const r = ratio(f, b), pass = (t) => r >= t - 1e-9;
      const chk = (lbl, t, note) => ({ label: lbl, value: pass(t) ? 'Pass' : 'Fail', tone: pass(t) ? 'good' : 'bad', note: '≥ ' + t + ':1 · ' + note });
      let fix = null;
      if (!pass(4.5)) {
        const [h, s, l] = rgbHsl(f);
        for (let d = 0.5; d <= 100 && !fix; d += 0.5) for (const L of [l - d, l + d]) if (L >= 0 && L <= 100 && !fix) { const c = hslRgb(h, s, L).map(Math.round); if (ratio(c, b) >= 4.5) fix = rgbHex(c); }
      }
      const prev = '<div style="background:' + rgbHex(b) + ';color:' + rgbHex(f) + ';border-radius:12px;padding:18px 20px;border:1px solid var(--border)"><div style="font-size:24px;font-weight:700;margin-bottom:6px">Large text (24px / 18.66px bold)</div><div style="font-size:15px">Normal body text — the quick brown fox jumps over the lazy dog.</div></div>';
      return {
        results: [
          { label: 'Contrast ratio', value: F.num(r, 2) + ':1', primary: true, tone: r >= 7 ? 'good' : r >= 4.5 ? 'good' : r >= 3 ? 'warn' : 'bad', note: r >= 7 ? 'Excellent (AAA)' : r >= 4.5 ? 'Good (AA)' : r >= 3 ? 'Large text only' : 'Insufficient' },
          chk('AA · normal text', 4.5, 'SC 1.4.3'), chk('AA · large text', 3, 'SC 1.4.3'), chk('AAA · normal text', 7, 'SC 1.4.6'), chk('AAA · large text', 4.5, 'SC 1.4.6'), chk('UI components & graphics', 3, 'SC 1.4.11'),
          fix ? { label: 'Nearest AA text color', value: fix.toUpperCase(), note: F.num(ratio(hexRgb(fix), b), 2) + ':1, same hue' } : null,
          { label: 'Luminance (text / bg)', value: F.fixed(lum(f), 3) + ' / ' + F.fixed(lum(b), 3) }
        ].filter(Boolean),
        html: box('Preview', prev) + (fix ? '<div class="swatches" style="margin-top:12px">' + swatch(rgbHex(f), 'current') + swatch(fix, 'suggested') + '</div>' : ''),
        steps: [S.f('Lᵢ = 0.2126 R + 0.7152 G + 0.0722 B  (linearized sRGB)'), S.f('ratio = (L_light + 0.05) / (L_dark + 0.05) = (' + F.fixed(Math.max(lum(f), lum(b)), 4) + ' + 0.05) / (' + F.fixed(Math.min(lum(f), lum(b)), 4) + ' + 0.05) = ' + F.num(r, 3))]
      };
    },
    about: '<p>WCAG 2.x requires 4.5:1 for normal text and 3:1 for large text (≥ 24 px, or ≥ 18.66 px bold) at level AA; AAA raises these to 7:1 and 4.5:1. Ratios range from 1:1 (identical) to 21:1 (black on white).</p>'
  });

  const md5 = (bytes) => {
    const K = M.range(64, (i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
    const R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    const n = bytes.length, blocks = ((n + 8) >>> 6) + 1, w = new Uint32Array(blocks * 16);
    for (let i = 0; i < n; i++) w[i >> 2] |= bytes[i] << ((i % 4) * 8);
    w[n >> 2] |= 0x80 << ((n % 4) * 8);
    w[blocks * 16 - 2] = (n * 8) >>> 0; w[blocks * 16 - 1] = Math.floor(n / 536870912);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let o = 0; o < w.length; o += 16) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let f, g;
        if (i < 16) { f = (B & C) | (~B & D); g = i; } else if (i < 32) { f = (D & B) | (~D & C); g = (5 * i + 1) % 16; } else if (i < 48) { f = B ^ C ^ D; g = (3 * i + 5) % 16; } else { f = C ^ (B | ~D); g = (7 * i) % 16; }
        const s = R[(i >> 4) * 4 + (i % 4)];
        f = (f + A + K[i] + w[o + g]) >>> 0;
        A = D; D = C; C = B; B = (B + ((f << s) | (f >>> (32 - s)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    return [a0, b0, c0, d0].map((x) => [0, 8, 16, 24].map((s) => ((x >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
  };
  let crcT;
  const crc32 = (bytes) => {
    if (!crcT) crcT = M.range(256, (n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    let c = 0xFFFFFFFF;
    for (const b of bytes) c = crcT[(c ^ b) & 255] ^ (c >>> 8);
    return ((c ^ 0xFFFFFFFF) >>> 0).toString(16).padStart(8, '0');
  };
  UC.md5 = (s) => md5(enc(s)); UC.crc32 = (s) => crc32(enc(s));

  UC.add({
    id: 'hash-generator', cat: 'tech', name: 'Hash Generator', glyph: '#',
    desc: 'MD5, SHA-1, SHA-256/384/512 and CRC32 of any text',
    keywords: 'hash generator md5 sha1 sha256 sha384 sha512 crc32 checksum digest crypto',
    related: ['encode-decode', 'uuid-password'],
    inputs: [
      { id: 't', label: 'Text (UTF-8)', type: 'textarea', value: 'abc', rows: 5 },
      { id: 'up', label: 'Uppercase hex', type: 'toggle', value: false }
    ],
    async compute(v) {
      const bytes = enc(v.t), sub = (typeof crypto !== 'undefined' && crypto.subtle) || null, out = [['MD5', md5(bytes)]];
      for (const alg of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) {
        let hv = 'unavailable (needs HTTPS)';
        if (sub) { try { hv = hexOf(await sub.digest(alg, bytes)); } catch (e) {  } }
        out.push([alg, hv]);
      }
      out.push(['CRC32', crc32(bytes)]);
      const fx = (h) => (v.up && /^[0-9a-f]+$/.test(h) ? h.toUpperCase() : h);
      const sha = out.find((x) => x[0] === 'SHA-256');
      return {
        results: [{ label: 'SHA-256', value: fx(sha[1]), primary: true, wide: true, note: bytes.length + ' bytes in · 256-bit digest' }].concat(out.filter((x) => x !== sha).map(([n, h]) => ({ label: n, value: fx(h), wide: true, note: /^[0-9a-f]+$/.test(h) ? h.length * 4 + ' bits' : '' }))),
        html: box('All digests', '<table class="mini-table">' + out.map(([n, h]) => '<tr><td>' + n + '</td><td class="r" style="word-break:break-all">' + esc(fx(h)) + '</td></tr>').join('') + '</table>'),
        note: 'Computed locally in your browser. MD5 and SHA-1 are broken for security purposes — use them only as checksums.'
      };
    }
  });

  const b2s = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return s; };
  const s2b = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', reg: '®', trade: '™', hellip: '…', mdash: '—', ndash: '–', euro: '€', pound: '£', yen: '¥', cent: '¢', deg: '°' };
  UC.add({
    id: 'encode-decode', cat: 'tech', name: 'Base64 / URL Encode & Decode', glyph: 'B64',
    desc: 'Base64, Base64URL, percent-encoding, hex and HTML entities',
    keywords: 'base64 encode decode url percent encoding urlencode hex html entities escape unescape utf-8',
    related: ['hash-generator', 'text-stats'],
    inputs: [
      { id: 'mode', label: 'Operation', type: 'select', options: [['b64e', 'Base64 encode'], ['b64d', 'Base64 decode'], ['b64ue', 'Base64URL encode (no padding)'], ['urle', 'URL encode (component)'], ['urld', 'URL decode'], ['hexe', 'Hex encode'], ['hexd', 'Hex decode'], ['htmle', 'HTML entity encode'], ['htmld', 'HTML entity decode']], value: 'b64e' },
      { id: 't', label: 'Input', type: 'textarea', value: 'Hello, wörld! ✓ a+b=c&d', rows: 5 }
    ],
    compute(v) {
      const t = v.t, dec = (b) => new TextDecoder('utf-8').decode(b);
      let out;
      try {
        switch (v.mode) {
          case 'b64e': out = btoa(b2s(enc(t))); break;
          case 'b64ue': out = btoa(b2s(enc(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); break;
          case 'b64d': { let s = t.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; out = dec(s2b(atob(s))); break; }
          case 'urle': out = encodeURIComponent(t); break;
          case 'urld': out = decodeURIComponent(t.replace(/\+/g, ' ')); break;
          case 'hexe': out = hexOf(enc(t)); break;
          case 'hexd': { const s = t.replace(/0x|[\s:,-]/gi, ''); if (s.length % 2 || /[^0-9a-f]/i.test(s)) throw 0; out = dec(Uint8Array.from(s.match(/../g) || [], (x) => parseInt(x, 16))); break; }
          case 'htmle': out = t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])).replace(/[ -￿]/g, (c) => '&#' + c.charCodeAt(0) + ';'); break;
          default: out = t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e.toLowerCase()] != null ? ENT[e.toLowerCase()] : m));
        }
      } catch (e) { UC.fail('The input is not valid for this decoder.'); }
      const short = out.length <= 140;
      return {
        results: [
          short ? { label: 'Output', value: out || '(empty)', primary: true, wide: true } : { label: 'Output length', value: out.length, fmt: 'int', primary: true, note: 'characters — full output below' },
          { label: 'Input', value: t.length, fmt: 'int', note: 'chars · ' + enc(t).length + ' UTF-8 bytes' },
          { label: 'Output', value: out.length, fmt: 'int', note: 'chars · ' + enc(out).length + ' UTF-8 bytes' },
          { label: 'Size change', value: t.length ? (out.length / t.length - 1) * 100 : 0, fmt: 'pct:1' }
        ],
        html: box('Output', '<div class="big-out">' + (esc(out) || '<span style="color:var(--muted)">(empty)</span>') + '</div>'),
        steps: /^b64/.test(v.mode) ? ['Text → UTF-8 bytes → groups of 3 bytes (24 bits) → four 6-bit indices into A–Z a–z 0–9 + / (or - _ for Base64URL). Output is ≈ 4/3 the byte size.'] : []
      };
    }
  });

  const STOP = new Set('the a an and or but if of to in on at for with by from as is are was were be been being it its this that these those i you he she we they me him her us them my your his our their not no so do does did have has had will would can could should may might must shall there here what which who whom when where why how all any each few more most other some such than too very just also into over under about after before up down out off again then once'.split(' '));
  const syl = (w) => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; };
  UC.add({
    id: 'text-stats', cat: 'tech', name: 'Text Statistics & Word Counter', glyph: 'Abc', charts: true,
    desc: 'Words, characters, sentences, reading time, readability & top words',
    keywords: 'word counter character count text statistics reading time speaking time readability flesch sentences paragraphs frequency',
    related: ['encode-decode', 'hash-generator'],
    inputs: [
      { id: 't', label: 'Text', type: 'textarea', rows: 8, value: 'The quick brown fox jumps over the lazy dog. Calculators turn questions into numbers, and numbers into decisions. A good calculator explains its answer, shows its work, and helps you see the bigger picture!\n\nThis paragraph exists so the counter has something to count. Paste your own text here to see words, sentences, reading time and the words you use most often.' },
      { id: 'wpm', label: 'Reading speed', type: 'number', suf: 'wpm', value: 238, half: true },
      { id: 'stop', label: 'Ignore common words', type: 'toggle', value: true, half: true }
    ],
    compute(v) {
      const t = v.t || '', words = t.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
      const sentences = t.split(/[.!?…]+(?=\s|$)/).filter((s) => /[\p{L}\p{N}]/u.test(s)).length;
      const paras = t.split(/\n\s*\n/).filter((s) => s.trim()).length, lines = t ? t.split('\n').length : 0;
      const nw = words.length, sy = M.sum(words.map(syl)), letters = M.sum(words.map((w) => w.length));
      const freq = {};
      for (const w of words) { const k = w.toLowerCase(); if (v.stop && (STOP.has(k) || k.length < 2)) continue; freq[k] = (freq[k] || 0) + 1; }
      const top = Object.entries(freq).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
      const wps = sentences ? nw / sentences : nw, spw = nw ? sy / nw : 0;
      const fre = 206.835 - 1.015 * wps - 84.6 * spw, fk = 0.39 * wps + 11.8 * spw - 15.59;
      const lvl = fre >= 90 ? 'Very easy' : fre >= 70 ? 'Easy' : fre >= 60 ? 'Plain English' : fre >= 50 ? 'Fairly difficult' : fre >= 30 ? 'Difficult' : 'Very difficult';
      return {
        results: [
          { label: 'Words', value: nw, fmt: 'int', primary: true, note: F.int(new Set(words.map((w) => w.toLowerCase())).size) + ' unique' },
          { label: 'Characters', value: [...t].length, fmt: 'int', note: F.int([...t.replace(/\s/g, '')].length) + ' without spaces' },
          { label: 'Sentences', value: sentences, fmt: 'int' },
          { label: 'Paragraphs', value: paras, fmt: 'int', note: lines + ' lines' },
          { label: 'Reading time', value: F.duration(Math.round(nw / v.wpm * 60)), note: 'at ' + v.wpm + ' wpm' },
          { label: 'Speaking time', value: F.duration(Math.round(nw / 130 * 60)), note: 'at 130 wpm' },
          { label: 'Avg word length', value: nw ? letters / nw : 0, fmt: 'num:1', note: 'characters' },
          { label: 'Avg sentence length', value: wps, fmt: 'num:1', note: 'words' },
          nw ? { label: 'Flesch reading ease', value: fre, fmt: 'num:0', note: lvl, tone: fre >= 60 ? 'good' : fre >= 30 ? 'warn' : 'bad' } : null,
          nw ? { label: 'Flesch–Kincaid grade', value: Math.max(0, fk), fmt: 'num:1' } : null,
          { label: 'UTF-8 size', value: bytesFmt(enc(t).length) }
        ].filter(Boolean),
        charts: top.length ? [{ type: 'bar', title: 'Most frequent words', sub: v.stop ? 'common words excluded' : '', horizontal: true, labels: top.map((x) => x[0]), series: [{ label: 'Count', data: top.map((x) => x[1]) }], legend: false, fmt: 'int', height: 40 + top.length * 24 }] : [],
        steps: nw ? [S.f('Flesch = 206.835 − 1.015 × (words/sentences) − 84.6 × (syllables/words)'), S.f('= 206.835 − 1.015 × ' + F.num(wps, 2) + ' − 84.6 × ' + F.num(spw, 2) + ' = ' + F.num(fre, 1)), S.note('Syllables are estimated heuristically (' + sy + ' total).')] : []
      };
    }
  });

  const SIZEU = [[1e3, 'KB'], [1e6, 'MB'], [1e9, 'GB'], [1e12, 'TB'], [1024, 'KiB'], [1048576, 'MiB'], [1073741824, 'GiB'], [1099511627776, 'TiB']];
  UC.add({
    id: 'download-time', cat: 'tech', name: 'Download Time Calculator', glyph: '⇣', charts: true, popular: true,
    desc: 'How long a file takes at your connection speed — and at others',
    keywords: 'download time upload transfer file size bandwidth internet speed mbps gbps how long',
    related: ['website-bandwidth', 'video-size'],
    inputs: [
      { id: 'size', label: 'File size', type: 'number', value: 50, half: true },
      { id: 'su', label: 'Unit', type: 'select', options: SIZEU, value: 1e9, half: true },
      { id: 'spd', label: 'Connection speed', type: 'number', value: 100, half: true },
      { id: 'sp', label: 'Unit', type: 'select', options: [[1e3, 'Kbps'], [1e6, 'Mbps'], [1e9, 'Gbps'], [8e6, 'MB/s']], value: 1e6, half: true },
      { id: 'oh', label: 'Protocol overhead / inefficiency', type: 'number', suf: '%', value: 10, slider: [0, 50, 1] }
    ],
    compute(v) {
      if (!(v.size > 0 && v.spd > 0)) UC.fail('Size and speed must be positive.');
      if (v.oh < 0 || v.oh >= 100) UC.fail('Overhead must be 0–99%.');
      const bits = v.size * v.su * 8, eff = v.spd * v.sp * (1 - v.oh / 100), t = bits / eff;
      const ref = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 10000].map((m) => [m >= 1000 ? m / 1000 + ' Gbps' : m + ' Mbps', m * 1e6]);
      const mine = v.spd * v.sp;
      if (!ref.some((r) => Math.abs(r[1] - mine) < 1)) ref.push([F.sig(mine / 1e6, 4) + ' Mbps (yours)', mine]);
      ref.sort((a, b) => a[1] - b[1]);
      const tt = ref.map(([l, b]) => [l, bits / (b * (1 - v.oh / 100))]);
      return {
        results: [
          { label: 'Download time', value: F.duration(t < 10 ? M.round(t, 1) : Math.round(t)), primary: true, note: human(t) },
          { label: 'Data', value: bytesFmt(v.size * v.su), note: bytesFmt(v.size * v.su, true) + ' · ' + F.sig(bits, 4) + ' bits' },
          { label: 'Effective throughput', value: F.sig(eff / 1e6, 4) + ' Mbps', note: F.sig(eff / 8e6, 4) + ' MB/s' },
          { label: 'Per GB at this speed', value: F.duration(Math.round(8e9 / eff)) }
        ],
        charts: [{ type: 'bar', title: 'Time at common speeds', sub: 'log scale', labels: tt.map((x) => x[0]), series: [{ label: 'Time', data: tt.map((x) => x[1]), colors: tt.map((x) => (/yours/.test(x[0]) || Math.abs(ref[tt.indexOf(x)][1] - mine) < 1 ? UC.color(1) : UC.color(0))) }], fmt: 'duration', yTitle: 'seconds', legend: false, beginAtZero: false, options: LOG_Y, wide: true }],
        tables: [{ title: 'Speed comparison', cols: ['Speed', 'Time'], rows: tt.map(([l, s]) => [l, F.duration(s < 10 ? M.round(s, 1) : Math.round(s))]) }],
        steps: [S.f('time = size × 8 ÷ (speed × (1 − overhead))'), S.f('= ' + F.sig(bits, 5) + ' bits ÷ ' + F.sig(eff, 5) + ' bit/s = ' + F.sig(t, 5) + ' s')],
        note: 'Speeds are sold in bits per second (Mbps); file sizes are in bytes. 1 byte = 8 bits.'
      };
    }
  });

  UC.add({
    id: 'website-bandwidth', cat: 'tech', name: 'Website Bandwidth Calculator', glyph: 'GB/mo', charts: true,
    desc: 'Monthly data transfer, throughput and hosting cost from traffic',
    keywords: 'website bandwidth data transfer hosting traffic pageviews page size cdn egress cost mbps',
    related: ['download-time', 'raid'],
    inputs: [
      { id: 'pv', label: 'Page views per month', type: 'number', value: 250000 },
      { id: 'ps', label: 'Average page weight', type: 'number', suf: 'MB', value: 2.3, half: true },
      { id: 'red', label: 'Safety margin', type: 'number', suf: '%', value: 30, half: true, hint: 'Extra for bots, retries, downloads and spikes' },
      { id: 'cache', label: 'CDN / browser cache hit rate', type: 'number', suf: '%', value: 60, slider: [0, 99, 1] },
      { id: 'peak', label: 'Peak-to-average ratio', type: 'number', suf: '×', value: 3, half: true },
      { id: 'cost', label: 'Egress price per GB', type: 'number', unit: '$', value: 0.08, half: true },
      { id: 'g', label: 'Monthly traffic growth', type: 'number', suf: '%', value: 5 }
    ],
    compute(v) {
      if (v.cache < 0 || v.cache >= 100) UC.fail('Cache hit rate must be 0–99%.');
      const tot = v.pv * v.ps * (1 + v.red / 100) / 1000, origin = tot * (1 - v.cache / 100), sec = 30.4375 * 86400;
      const avg = tot * 8e9 / sec / 1e6;
      const months = M.range(12, (i) => tot * Math.pow(1 + v.g / 100, i));
      return {
        results: [
          { label: 'Monthly transfer', value: tot, fmt: 'num:1', primary: true, note: 'GB per month (' + F.num(tot / 1000, 2) + ' TB)' },
          { label: 'Daily transfer', value: tot / 30.4375, fmt: 'num:2', note: 'GB' },
          { label: 'Average throughput', value: avg, fmt: 'num:2', note: 'Mbps sustained' },
          { label: 'Peak throughput', value: avg * v.peak, fmt: 'num:1', note: 'Mbps to provision' },
          { label: 'Origin transfer', value: origin, fmt: 'num:1', note: 'GB/mo after ' + v.cache + '% cache hits' },
          { label: 'Monthly egress cost', value: origin * v.cost, fmt: 'money', note: 'origin only' },
          { label: 'Transfer in 12 months', value: months[11], fmt: 'num:0', note: 'GB/mo at ' + v.g + '% growth' }
        ],
        charts: [{ type: 'bar', title: 'Projected monthly transfer', labels: months.map((_, i) => 'M' + (i + 1)), series: [{ label: 'Total GB', data: months }, { label: 'Origin cost', data: months.map((x) => x * (1 - v.cache / 100) * v.cost), type: 'line', axis: 'y2', color: UC.color(3) }], fmt: 'num', y2Fmt: 'money', wide: true }],
        steps: [S.f('GB/mo = views × MB/page × (1 + margin) ÷ 1000 = ' + F.int(v.pv) + ' × ' + v.ps + ' × ' + (1 + v.red / 100) + ' ÷ 1000'), S.f('Mbps = GB × 8000 ÷ seconds per month (2,629,800)')]
      };
    }
  });

  UC.add({
    id: 'raid', cat: 'tech', name: 'RAID Capacity Calculator', glyph: 'RAID', charts: true,
    desc: 'Usable space, redundancy and fault tolerance for RAID 0/1/5/6/10',
    keywords: 'raid capacity storage usable space parity mirror raid0 raid1 raid5 raid6 raid10 nas disk array',
    related: ['website-bandwidth', 'download-time'],
    inputs: [
      { id: 'lvl', label: 'RAID level', type: 'select', seg: true, options: [['0', 'RAID 0'], ['1', 'RAID 1'], ['5', 'RAID 5'], ['6', 'RAID 6'], ['10', 'RAID 10']], value: '5' },
      { id: 'n', label: 'Number of drives', type: 'number', value: 4, step: 1, min: 1, half: true },
      { id: 'tb', label: 'Drive size', type: 'number', suf: 'TB', value: 8, half: true }
    ],
    compute(v) {
      const n = v.n, sz = v.tb;
      if (!(Number.isInteger(n) && n >= 1 && n <= 256)) UC.fail('Drives must be a whole number 1–256.');
      if (!(sz > 0)) UC.fail('Drive size must be positive.');
      const L = {
        0: { min: 2, use: n, ft: '0 drives', fail: 'any one drive failure loses the whole array', wp: 1, rd: n },
        1: { min: 2, use: 1, ft: (n - 1) + ' drive' + (n > 2 ? 's' : ''), fail: 'survives until the last mirror', wp: 2, rd: n },
        5: { min: 3, use: n - 1, ft: '1 drive', fail: 'one parity block per stripe', wp: 4, rd: n - 1 },
        6: { min: 4, use: n - 2, ft: '2 drives', fail: 'two independent parity blocks', wp: 6, rd: n - 2 },
        10: { min: 4, use: n / 2, ft: '1 guaranteed, up to ' + n / 2, fail: 'one drive per mirror pair', wp: 2, rd: n }
      };
      const l = L[v.lvl];
      if (n < l.min) UC.fail('RAID ' + v.lvl + ' needs at least ' + l.min + ' drives.');
      if (v.lvl === '10' && n % 2) UC.fail('RAID 10 needs an even number of drives.');
      const raw = n * sz, use = l.use * sz, tib = use * 1e12 / 2 ** 40;
      const lv = Object.keys(L).filter((k) => n >= L[k].min && !(k === '10' && n % 2));
      return {
        results: [
          { label: 'Usable capacity', value: use, fmt: 'num:2', primary: true, note: 'TB · ≈ ' + F.num(tib, 2) + ' TiB as shown by the OS' },
          { label: 'Raw capacity', value: raw, fmt: 'num:2', note: 'TB' },
          { label: 'Redundancy overhead', value: raw - use, fmt: 'num:2', note: 'TB' },
          { label: 'Storage efficiency', value: use / raw * 100, fmt: 'pct:1' },
          { label: 'Fault tolerance', value: l.ft, tone: v.lvl === '0' ? 'bad' : 'good', note: l.fail },
          { label: 'Read speed (ideal)', value: l.rd, fmt: 'num:1', note: '× single drive' },
          { label: 'Write penalty', value: l.wp, fmt: 'int', note: 'back-end I/Os per random write' }
        ],
        html: box('Capacity split', UC.breakdown([{ label: 'Usable', value: use, color: UC.color(1) }, { label: v.lvl === '0' ? 'Redundancy (none)' : 'Parity / mirror', value: raw - use, color: UC.color(8) }], 'num:2')),
        charts: [{ type: 'bar', title: 'Usable TB by RAID level', sub: n + ' × ' + sz + ' TB', labels: lv.map((k) => 'RAID ' + k), series: [{ label: 'Usable TB', data: lv.map((k) => L[k].use * sz), colors: lv.map((k) => (k === v.lvl ? UC.color(1) : UC.color(0))) }], legend: false }],
        note: 'RAID is not a backup. Large-drive RAID 5 arrays risk a second failure or read error during rebuild — RAID 6 or 10 is safer for drives above ~8 TB.'
      };
    }
  });

  const VPRE = [['custom', 'Custom bitrate'], ['1', '480p SD (≈1 Mbps)'], ['5', '720p30 (≈5 Mbps)'], ['8', '1080p30 (≈8 Mbps)'], ['12', '1080p60 (≈12 Mbps)'], ['16', '1440p30 (≈16 Mbps)'], ['24', '1440p60 (≈24 Mbps)'], ['45', '4K30 (≈45 Mbps)'], ['68', '4K60 (≈68 Mbps)'], ['150', '4K ProRes Proxy-like (≈150 Mbps)']];
  UC.add({
    id: 'video-size', cat: 'tech', name: 'Video File Size & Bitrate', glyph: '▶MB', charts: true,
    desc: 'File size from bitrate and duration — or bitrate for a target size',
    keywords: 'video file size bitrate calculator mbps duration 1080p 4k recording storage encode target size',
    related: ['download-time', 'raid'],
    inputs: [
      { id: 'mode', label: 'Solve for', type: 'select', seg: true, options: [['size', 'File size'], ['rate', 'Bitrate for target size']], value: 'size' },
      { id: 'pre', label: 'Quality preset', type: 'select', options: VPRE, value: '8', show: (v) => v.mode === 'size' },
      { id: 'vb', label: 'Video bitrate', type: 'number', suf: 'Mbps', value: 8, show: (v) => v.mode === 'size' && v.pre === 'custom' },
      { id: 'target', label: 'Target file size', type: 'number', suf: 'MB', value: 700, show: (v) => v.mode === 'rate' },
      { id: 'h', label: 'Hours', type: 'number', value: 0, third: true },
      { id: 'm', label: 'Minutes', type: 'number', value: 45, third: true },
      { id: 's', label: 'Seconds', type: 'number', value: 0, third: true },
      { id: 'ab', label: 'Audio bitrate', type: 'number', suf: 'kbps', value: 192, half: true },
      { id: 'oh', label: 'Container overhead', type: 'number', suf: '%', value: 2, half: true }
    ],
    compute(v) {
      const t = v.h * 3600 + v.m * 60 + v.s;
      if (!(t > 0)) UC.fail('Enter a duration.');
      const k = 1 + v.oh / 100;
      if (v.mode === 'rate') {
        const totalBps = v.target * 8e6 / k / t, vb = totalBps - v.ab * 1e3;
        if (vb <= 0) UC.fail('Target size is too small for this duration and audio bitrate.');
        return {
          results: [{ label: 'Video bitrate', value: vb / 1e6, fmt: 'num:3', primary: true, note: 'Mbps (' + F.int(vb / 1e3) + ' kbps)' }, { label: 'Total bitrate', value: totalBps / 1e6, fmt: 'num:3', note: 'Mbps incl. audio' }, { label: 'Duration', value: F.hms(t) }, { label: 'Suitable for', value: (VPRE.slice(1).filter((p) => Number(p[0]) <= vb / 1e6).pop() || ['', 'below SD quality'])[1] }],
          steps: [S.f('bitrate = size × 8 ÷ (1 + overhead) ÷ seconds − audio'), S.f('= ' + v.target + ' MB × 8 ÷ ' + k + ' ÷ ' + t + ' s − ' + v.ab + ' kbps')]
        };
      }
      const vb = (v.pre === 'custom' ? v.vb : Number(v.pre)) * 1e6, bytes = (vb + v.ab * 1e3) * t / 8 * k;
      const ps = VPRE.slice(1).map((p) => [p[1].replace(/ \(.+/, ''), (Number(p[0]) * 1e6 + v.ab * 1e3) * t / 8 * k]);
      return {
        results: [{ label: 'File size', value: bytesFmt(bytes), primary: true, note: bytesFmt(bytes, true) }, { label: 'Per minute', value: bytesFmt(bytes / t * 60) }, { label: 'Per hour', value: bytesFmt(bytes / t * 3600) }, { label: 'Total bitrate', value: (vb + v.ab * 1e3) / 1e6, fmt: 'num:3', note: 'Mbps' }, { label: 'Fits on 64 GB card', value: F.num(64e9 / (bytes / t) / 3600, 1) + ' hours' }],
        charts: [{ type: 'bar', title: 'Size for this duration by quality', labels: ps.map((x) => x[0]), series: [{ label: 'GB', data: ps.map((x) => x[1] / 1e9) }], fmt: 'num', yTitle: 'GB', legend: false, wide: true }],
        tables: [{ title: 'Preset sizes', cols: ['Preset', 'This video', 'Per hour'], rows: ps.map(([n, b]) => [n, bytesFmt(b), bytesFmt(b / t * 3600)]) }],
        steps: [S.f('size = (video + audio bitrate) × seconds ÷ 8 × (1 + overhead)'), S.f('= (' + F.sig(vb, 4) + ' + ' + v.ab * 1e3 + ') bit/s × ' + t + ' s ÷ 8 × ' + k + ' = ' + bytesFmt(bytes))]
      };
    }
  });

  UC.add({
    id: 'screen-ppi', cat: 'tech', name: 'Screen PPI & Aspect Ratio', glyph: 'PPI',
    desc: 'Pixel density, aspect ratio, physical size & retina distance',
    keywords: 'ppi dpi pixel density screen monitor display resolution diagonal aspect ratio dot pitch retina',
    inputs: [
      { id: 'w', label: 'Horizontal pixels', type: 'number', value: 2560, half: true },
      { id: 'h', label: 'Vertical pixels', type: 'number', value: 1440, half: true },
      { id: 'd', label: 'Diagonal', type: 'number', suf: 'in', value: 27, slider: [3, 100, 0.1] }
    ],
    compute(v) {
      const { w, h, d } = v;
      if (!(w > 0 && h > 0 && d > 0)) UC.fail('All values must be positive.');
      const dp = Math.hypot(w, h), ppi = dp / d, g = M.gcd(w, h), ar = w / h;
      const named = [[16 / 9, '16:9'], [16 / 10, '16:10'], [4 / 3, '4:3'], [3 / 2, '3:2'], [5 / 4, '5:4'], [21 / 9, '21:9 (marketing)'], [64 / 27, '64:27 ultrawide'], [43 / 18, '43:18 ultrawide'], [32 / 9, '32:9 super-ultrawide'], [1, '1:1'], [19.5 / 9, '19.5:9 phone'], [20 / 9, '20:9 phone'], [2, '2:1 (18:9)'], [17 / 9, '≈17:9 (DCI)']];
      const nm = named.find((x) => Math.abs(x[0] / ar - 1) < 0.012 || Math.abs(x[0] * ar - 1) < 0.012);
      const wi = d * w / dp, hi = d * h / dp, pitch = 25.4 / ppi, ret = 1 / (ppi * Math.tan(Math.PI / 10800));
      const sw = 220, sh = sw * Math.min(1.4, h / w);
      const svg = '<svg viewBox="0 0 260 ' + (sh + 40) + '" style="width:100%;max-width:340px;display:block;margin:auto" fill="none"><rect x="20" y="10" width="' + sw + '" height="' + sh + '" rx="6" stroke="var(--gold)" stroke-width="2"/><line x1="20" y1="' + (10 + sh) + '" x2="' + (20 + sw) + '" y2="10" stroke="var(--muted)" stroke-dasharray="4 4"/><text x="130" y="' + (sh + 32) + '" text-anchor="middle" fill="var(--muted)" font-size="12">' + F.num(wi, 2) + '″ × ' + F.num(hi, 2) + '″ · ' + d + '″ diagonal</text></svg>';
      return {
        results: [
          { label: 'Pixel density', value: ppi, fmt: 'num:1', primary: true, note: 'PPI · ' + F.num(ppi / 2.54, 1) + ' px/cm' },
          { label: 'Aspect ratio', value: (w / g) + ':' + (h / g), note: nm ? nm[1] : F.num(ar, 3) + ':1' },
          { label: 'Physical size', value: F.num(wi, 2) + ' × ' + F.num(hi, 2) + ' in', note: F.num(wi * 2.54, 1) + ' × ' + F.num(hi * 2.54, 1) + ' cm' },
          { label: 'Screen area', value: wi * hi, fmt: 'num:1', note: 'in² · ' + F.num(wi * hi * 6.4516, 0) + ' cm²' },
          { label: 'Dot pitch', value: pitch, fmt: 'fixed:4', note: 'mm' },
          { label: 'Total pixels', value: w * h, fmt: 'int', note: F.num(w * h / 1e6, 2) + ' megapixels' },
          { label: '“Retina” distance', value: ret, fmt: 'num:1', note: 'in (' + F.num(ret * 2.54, 0) + ' cm) — pixels blur together beyond this' }
        ],
        html: box('Physical dimensions', svg),
        steps: [S.f('diagonal px = √(' + w + '² + ' + h + '²) = ' + F.num(dp, 2)), S.f('PPI = ' + F.num(dp, 2) + ' ÷ ' + d + ' = ' + F.num(ppi, 2)), S.f('Retina distance = 1 ÷ (PPI × tan(1′)) ≈ 3438 ÷ PPI')]
      };
    }
  });

  const COMMON = /^(password|passw0rd|123456|12345678|123456789|qwerty|abc123|letmein|monkey|dragon|111111|iloveyou|admin|welcome|football|baseball|sunshine|princess|trustno1|000000|qwertyuiop|1q2w3e4r|master|login)\d*!?$/i;
  UC.add({
    id: 'password-strength', cat: 'tech', name: 'Password Entropy & Crack Time', glyph: '***', charts: true,
    desc: 'Entropy bits and brute-force time by attack scenario',
    keywords: 'password strength entropy crack time brute force bits security hash gpu guess',
    related: ['uuid-password', 'hash-generator'],
    inputs: [
      { id: 'pw', label: 'Password (never leaves your browser)', type: 'text', value: 'Tr0ub4dor&3' },
      { id: 'rate', label: 'Attack scenario', type: 'select', options: [[10, 'Online, throttled (10 guesses/s)'], [1e4, 'Offline, slow hash e.g. bcrypt (10 k/s)'], [1e10, 'Offline, fast hash on a GPU rig (10 billion/s)'], [1e12, 'Offline, large cluster (1 trillion/s)']], value: 1e10 }
    ],
    compute(v) {
      const pw = String(v.pw), len = [...pw].length;
      if (!len) UC.fail('Type a password to analyze.');
      const sets = [[/[a-z]/, 26, 'lowercase'], [/[A-Z]/, 26, 'uppercase'], [/[0-9]/, 10, 'digits'], [/[ !"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/, 33, 'symbols'], [/[^\x00-\x7f]/, 100, 'non-ASCII']];
      const used = sets.filter((s) => s[0].test(pw)), pool = M.sum(used.map((s) => s[1])) || 1;
      const H = len * Math.log2(pool), secs = Math.pow(2, H - 1) / v.rate;
      const weak = COMMON.test(pw) || /^(.)\1+$/.test(pw) || /^(0123|1234|2345|abcd|qwer)/i.test(pw);
      const grade = weak ? ['Very weak', 'bad'] : H < 28 ? ['Very weak', 'bad'] : H < 36 ? ['Weak', 'bad'] : H < 60 ? ['Reasonable', 'warn'] : H < 128 ? ['Strong', 'good'] : ['Very strong', 'good'];
      const lens = M.range(29, (i) => i + 4), pools = [[10, 'Digits only'], [26, 'Lowercase'], [36, 'Lower + digits'], [62, 'Mixed case + digits'], [95, 'All printable ASCII']];
      return {
        results: [
          { label: 'Entropy', value: H, fmt: 'num:1', primary: true, note: 'bits · ' + grade[0], tone: grade[1] },
          { label: 'Average time to crack', value: weak ? 'Instantly (dictionary)' : human(secs), tone: weak || secs < 86400 * 365 ? 'bad' : secs < 31557600 * 100 ? 'warn' : 'good', note: 'brute force, half the keyspace' },
          { label: 'Length', value: len, fmt: 'int' },
          { label: 'Character pool', value: pool, fmt: 'int', note: used.map((s) => s[2]).join(', ') },
          { label: 'Possible combinations', value: Math.pow(pool, len), fmt: 'sci:4' }
        ],
        html: UC.gauge({ min: 0, max: 128, value: weak ? 5 : H, text: F.num(H, 0) + ' bits', bands: [{ to: 28, color: '#E5737F', label: 'Very weak' }, { to: 36, color: '#E08A5E', label: 'Weak' }, { to: 60, color: '#E3B25C', label: 'Reasonable' }, { to: 128, color: '#4FC39A', label: 'Strong' }] }),
        charts: [{ type: 'line', title: 'Average crack time vs length', sub: 'at ' + F.sci(v.rate, 2) + ' guesses/s · log scale', xLinear: true, xTitle: 'Length (characters)', yTitle: 'seconds', labels: null, wide: true, fmt: 'sci:3', beginAtZero: false, options: LOG_Y,
          series: pools.map(([p, n], i) => ({ label: n, data: lens.map((l) => ({ x: l, y: Math.pow(p, l) / 2 / v.rate })), color: UC.color(i + 2), width: 1.6 })).concat([{ label: 'You', type: 'scatter', data: [{ x: len, y: Math.max(secs, 1e-6) }], color: UC.color(0), radius: 7 }]) }],
        steps: [S.f('H = L × log₂(pool) = ' + len + ' × log₂(' + pool + ') = ' + F.num(H, 2) + ' bits'), S.f('time = 2^(H−1) ÷ rate = ' + F.sci(Math.pow(2, H - 1), 3) + ' ÷ ' + F.sci(v.rate, 2) + ' s'), weak ? S.note('This matches a common password or simple pattern — attackers try those first, so the real strength is far below the brute-force estimate.') : S.note('Assumes random characters. Words, names and keyboard patterns are much weaker than this estimate.')]
      };
    }
  });

  const WHO = [['u', 'Owner'], ['g', 'Group'], ['o', 'Others']];
  UC.add({
    id: 'chmod', cat: 'tech', name: 'Unix Permissions (chmod)', glyph: '755',
    desc: 'rwx checkboxes ↔ octal ↔ symbolic file modes',
    keywords: 'chmod unix linux file permissions octal symbolic rwx 755 644 setuid setgid sticky bit',
    related: ['base-converter'],
    inputs: [
      { id: 'from', label: 'Input', type: 'select', seg: true, options: [['bits', 'Checkboxes'], ['text', 'Octal / symbolic']], value: 'bits' },
      { id: 'txt', label: 'Mode (e.g. 644, 2755, rwxr-x---)', type: 'text', value: '644', show: (v) => v.from === 'text' }
    ].concat(...WHO.map(([k, n]) => [{ type: 'section', label: n, show: (v) => v.from === 'bits' }].concat(['r', 'w', 'x'].map((p) => ({ id: k + p, label: { r: 'Read', w: 'Write', x: 'Execute' }[p], type: 'toggle', third: true, value: k === 'u' ? true : p !== 'w', show: (v) => v.from === 'bits' })))),
    [{ type: 'section', label: 'Special', show: (v) => v.from === 'bits' }, { id: 'suid', label: 'setuid', type: 'toggle', third: true, value: false, show: (v) => v.from === 'bits' }, { id: 'sgid', label: 'setgid', type: 'toggle', third: true, value: false, show: (v) => v.from === 'bits' }, { id: 'stk', label: 'Sticky', type: 'toggle', third: true, value: false, show: (v) => v.from === 'bits' }]),
    compute(v) {
      let bits = [];
      let sp = 0;
      if (v.from === 'text') {
        const t = String(v.txt).trim();
        if (/^[0-7]{3,4}$/.test(t)) { const d = t.padStart(4, '0').split('').map(Number); sp = d[0]; bits = d.slice(1).map((x) => [x & 4, x & 2, x & 1].map(Boolean)); } else if (/^[-dlcbps]?[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(t)) {
          const s = t.length === 10 ? t.slice(1) : t;
          bits = [0, 1, 2].map((i) => [s[i * 3] === 'r', s[i * 3 + 1] === 'w', /[xst]/.test(s[i * 3 + 2])]);
          sp = (/[sS]/.test(s[2]) ? 4 : 0) + (/[sS]/.test(s[5]) ? 2 : 0) + (/[tT]/.test(s[8]) ? 1 : 0);
        } else UC.fail('Use 3–4 octal digits (755) or 9 symbolic characters (rwxr-xr-x).');
      } else { bits = WHO.map(([k]) => ['r', 'w', 'x'].map((p) => !!v[k + p])); sp = (v.suid ? 4 : 0) + (v.sgid ? 2 : 0) + (v.stk ? 1 : 0); }
      const dig = bits.map((b) => (b[0] ? 4 : 0) + (b[1] ? 2 : 0) + (b[2] ? 1 : 0)), oct = (sp ? String(sp) : '') + dig.join('');
      const sym = bits.map((b, i) => (b[0] ? 'r' : '-') + (b[1] ? 'w' : '-') + (i < 2 ? (sp & (4 >> i) ? (b[2] ? 's' : 'S') : b[2] ? 'x' : '-') : sp & 1 ? (b[2] ? 't' : 'T') : b[2] ? 'x' : '-')).join('');
      const ugo = WHO.map(([k], i) => k + '=' + ['r', 'w', 'x'].filter((_, j) => bits[i][j]).join('')).join(',');
      const tick = (b) => (b ? '<b style="color:var(--good)">✓</b>' : '<span style="color:var(--muted)">—</span>');
      const warn = dig[2] & 2 ? 'World-writable — anyone can modify this file.' : null;
      return {
        results: [
          { label: 'Octal', value: oct, primary: true, note: 'chmod ' + oct + ' file' },
          { label: 'Symbolic', value: '-' + sym, note: 'as shown by ls -l' },
          { label: 'Symbolic chmod', value: 'chmod ' + ugo + ' file', wide: true },
          warn ? { label: 'Warning', value: warn, tone: 'bad', wide: true } : { label: 'Typical use', value: { 644: 'Regular files', 755: 'Programs & directories', 600: 'Private files (keys)', 700: 'Private directories', 777: 'Everyone everything (avoid)', 400: 'Read-only secret', 664: 'Group-shared files', 775: 'Group-shared directories', 1777: 'Shared temp dir (/tmp)' }[oct] || '—' }
        ],
        html: box('Permission matrix', '<table class="mini-table"><tr><th>Who</th><th class="r">Read (4)</th><th class="r">Write (2)</th><th class="r">Execute (1)</th><th class="r">Digit</th></tr>' + WHO.map(([, n], i) => '<tr><td>' + n + '</td>' + bits[i].map((b) => '<td class="r">' + tick(b) + '</td>').join('') + '<td class="r">' + dig[i] + '</td></tr>').join('') + '</table>'),
        steps: WHO.map(([, n], i) => S.f(n + ': ' + bits[i].map((b, j) => (b ? [4, 2, 1][j] : 0)).join(' + ') + ' = ' + dig[i])).concat(sp ? [S.f('Special: setuid 4 + setgid 2 + sticky 1 = ' + sp)] : [])
      };
    }
  });

  const rnd = (n) => { const lim = Math.floor(4294967296 / n) * n, b = new Uint32Array(1); for (;;) { crypto.getRandomValues(b); if (b[0] < lim) return b[0] % n; } };
  const uuid4 = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = hexOf(b); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20); };
  UC.add({
    id: 'uuid-password', cat: 'tech', name: 'UUID & Password Generator', glyph: 'UUID',
    desc: 'Cryptographically secure UUIDs, passwords and tokens',
    keywords: 'uuid guid v4 generator random password generator secure token hex api key crypto getrandomvalues',
    related: ['password-strength', 'hash-generator'],
    inputs: [
      { id: 'mode', label: 'Generate', type: 'select', seg: true, options: [['uuid', 'UUID v4'], ['pass', 'Password'], ['token', 'Hex token']], value: 'pass' },
      { id: 'n', label: 'How many', type: 'number', value: 5, step: 1, min: 1, half: true },
      { id: 'len', label: 'Length', type: 'number', value: 20, step: 1, min: 4, half: true, show: (v) => v.mode === 'pass' },
      { id: 'bytes', label: 'Bytes', type: 'number', value: 32, step: 1, min: 1, half: true, show: (v) => v.mode === 'token' },
      { id: 'up', label: 'Uppercase', type: 'toggle', value: true, half: true, show: (v) => v.mode !== 'token' },
      { id: 'lo', label: 'Lowercase', type: 'toggle', value: true, half: true, show: (v) => v.mode === 'pass' },
      { id: 'dg', label: 'Digits', type: 'toggle', value: true, half: true, show: (v) => v.mode === 'pass' },
      { id: 'sy', label: 'Symbols', type: 'toggle', value: true, half: true, show: (v) => v.mode === 'pass' },
      { id: 'amb', label: 'Avoid look-alikes (O0 l1 I)', type: 'toggle', value: false, show: (v) => v.mode === 'pass' }
    ],
    compute(v) {
      if (typeof crypto === 'undefined' || !crypto.getRandomValues) UC.fail('Secure random numbers are not available in this browser.');
      const n = Math.round(v.n);
      if (!(n >= 1 && n <= 200)) UC.fail('Generate between 1 and 200 at a time.');
      let list, H, label;
      if (v.mode === 'uuid') { list = M.range(n, () => (v.up ? uuid4().toUpperCase() : uuid4())); H = 122; label = 'UUID v4'; } else if (v.mode === 'token') {
        if (!(v.bytes >= 1 && v.bytes <= 1024)) UC.fail('Use 1–1024 bytes.');
        list = M.range(n, () => hexOf(crypto.getRandomValues(new Uint8Array(Math.round(v.bytes))))); H = Math.round(v.bytes) * 8; label = 'Token';
      } else {
        const L = Math.round(v.len);
        if (!(L >= 4 && L <= 512)) UC.fail('Length must be 4–512.');
        const amb = (s) => (v.amb ? s.replace(/[O0oIl1|]/g, '') : s);
        const sets = [v.up && 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', v.lo && 'abcdefghijklmnopqrstuvwxyz', v.dg && '0123456789', v.sy && '!@#$%^&*()-_=+[]{};:,.?/~'].filter(Boolean).map(amb);
        if (!sets.length) UC.fail('Pick at least one character set.');
        if (sets.length > L) UC.fail('Length is shorter than the number of required character sets.');
        const all = sets.join('');
        const one = () => { for (;;) { let s = ''; for (let i = 0; i < L; i++) s += all[rnd(all.length)]; if (sets.every((set) => [...s].some((c) => set.includes(c)))) return s; } };
        list = M.range(n, one); H = L * Math.log2(all.length); label = 'Password';
      }
      return {
        results: [{ label, value: list[0], primary: true, wide: true, note: 'click to copy' }, { label: 'Entropy', value: H, fmt: 'num:1', note: 'bits each', tone: H >= 80 ? 'good' : H >= 60 ? 'warn' : 'bad' }, { label: 'Generated', value: n, fmt: 'int' }],
        html: box('All ' + n, '<div class="big-out">' + list.map(esc).join('<br>') + '</div>', 'change any input to regenerate'),
        note: 'Generated locally with crypto.getRandomValues (unbiased rejection sampling) — nothing is sent anywhere.'
      };
    }
  });

  const BIGO = [['O(1)', () => 1], ['O(log n)', (n) => Math.max(1, Math.log2(n))], ['O(√n)', (n) => Math.sqrt(n)], ['O(n)', (n) => n], ['O(n log n)', (n) => n * Math.max(1, Math.log2(n))], ['O(n²)', (n) => n * n], ['O(n³)', (n) => n * n * n], ['O(2ⁿ)', (n) => Math.pow(2, n)], ['O(n!)', (n) => M.fact(Math.round(n))]];
  UC.add({
    id: 'big-o', cat: 'tech', name: 'Big-O Growth Comparison', glyph: 'O(n)', charts: true,
    desc: 'How runtime scales: log n, n, n log n, n², 2ⁿ, n! side by side',
    keywords: 'big o notation complexity algorithm growth time complexity n log n quadratic exponential factorial runtime',
    inputs: [
      { id: 'n', label: 'Input size n', type: 'number', value: 30, slider: [2, 1000, 1] },
      { id: 'ops', label: 'Operations per second', type: 'select', options: [[1e6, '1 million (slow interpreter)'], [1e8, '100 million (typical)'], [1e9, '1 billion (tight native loop)']], value: 1e8 },
      { id: 'log', label: 'Logarithmic y-axis', type: 'toggle', value: true }
    ],
    compute(v) {
      const n = Math.round(v.n);
      if (!(n >= 2 && n <= 1e7)) UC.fail('Use n from 2 to 10,000,000.');
      const xs = [...new Set(M.range(80, (i) => Math.max(2, Math.round(2 + (n - 2) * i / 79))))];
      const val = (f, x) => { const y = f(x); return isFinite(y) && y < 1e300 ? y : null; };
      const maxN = (f) => { let lo = 1, hi = 2; if (f(1e12) <= v.ops) return Infinity; while (f(hi) <= v.ops) { lo = hi; hi *= 2; } for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) <= v.ops) lo = m; else hi = m; } return Math.floor(lo); };
      const rows = BIGO.map(([k, f]) => { const y = f(n); return [k, isFinite(y) ? y : Infinity, isFinite(y) ? human(y / v.ops) : '∞', (() => { const m = maxN(f); return m === Infinity ? '> 10¹²' : F.int(m); })()]; });
      return {
        results: [{ label: 'O(n log n) at n = ' + F.int(n), value: rows[4][1], fmt: 'sig:4', primary: true, note: rows[4][2] }].concat(rows.filter((_, i) => i !== 4 && i !== 0).map((r) => ({ label: r[0], value: r[1], fmt: !isFinite(r[1]) ? 'sig' : r[1] >= 1e9 ? 'sci:3' : 'sig:4', note: r[2], tone: r[1] / v.ops > 3600 ? 'bad' : r[1] / v.ops > 1 ? 'warn' : undefined }))),
        charts: [{ type: 'line', title: 'Operations vs input size', sub: v.log ? 'log scale' : 'linear scale', xLinear: true, xTitle: 'n', labels: null, wide: true, height: 360, fmt: 'sig', beginAtZero: !v.log, options: v.log ? LOG_Y : { scales: { y: { max: Math.max(10, n * n * 1.05) } } },
          series: BIGO.map(([k, f], i) => ({ label: k, data: xs.map((x) => ({ x, y: val(f, x) })), color: UC.color(i), width: 1.8, tension: 0 })) }],
        tables: [{ title: 'At n = ' + F.int(n), cols: ['Complexity', 'Operations', 'Time @ ' + F.sci(v.ops, 2) + '/s', 'Max n in 1 s'], fmts: ['text', 'sig:4'], rows }],
        steps: [S.note('Big-O ignores constant factors: a real O(n log n) sort may do 2–3× more work per element, but its growth curve is what dominates at large n.')]
      };
    }
  });
})(window.UC);
