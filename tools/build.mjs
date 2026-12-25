import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const SITE = 'https://www.324calculators.online';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const shell = read('index.html');

function loadRegistry() {
  const stub = () => new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => '' : stub()),
    set: () => true, apply: () => stub(), construct: () => stub()
  });
  const w = {
    console, Intl, setTimeout, clearTimeout, document: stub(),
    localStorage: { getItem: () => null, setItem() {} },
    location: { hash: '', protocol: 'https:' }, navigator: { language: 'en-US' },
    matchMedia: () => ({ matches: false }), addEventListener() {}
  };
  w.window = w;
  vm.createContext(w);
  for (const [, src] of shell.matchAll(/<script src="([^"]+)"/g)) {
    if (src.startsWith('vendor/') || src === 'js/app.js') continue;
    vm.runInContext(read(src), w, { filename: src });
  }
  return w.UC;
}

const UC = loadRegistry();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const link = (href, text) => `<a href="${href}">${esc(text)}</a>`;
const calcList = (list) => '<ul>' + list.map((d) => `<li>${link('/c/' + d.id, d.name)} – ${esc(d.desc)}</li>`).join('') + '</ul>';

function replaceOnce(s, find, to) {
  if (s.split(find).length !== 2) throw new Error('index.html: expected exactly one ' + find);
  return s.replace(find, () => to);
}

const base = replaceOnce(shell, '<html ', '<html data-paths ')
  .replace(/href="#\//g, 'href="/')
  .replace(/(src|href)="(?!https?:|[#/])/g, '$1="/');
const homeDesc = shell.match(/<meta name="description" content="([^"]*)">/)[1];

function page({ url, title, desc, body, crumbs, noindex }) {
  const full = SITE + url;
  const d = desc ? esc(desc) : homeDesc;
  const ld = crumbs
    ? { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) }
    : { '@context': 'https://schema.org', '@type': 'WebSite', name: '324 Calculators', alternateName: ['324calculators.online'], url: SITE + '/' };
  const head = [
    noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${full}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${d}">`,
    `<meta property="og:url" content="${full}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="324 Calculators">',
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
  ].join('\n  ');
  let s = replaceOnce(base, '<title>324 Calculators</title>', `<title>${esc(title)}</title>`);
  s = replaceOnce(s, `<meta name="description" content="${homeDesc}">`, `<meta name="description" content="${d}">`);
  s = replaceOnce(s, '</head>', `  ${head}\n</head>`);
  s = replaceOnce(s, '<main id="view" class="view"></main>', `<main id="view" class="view">${body}</main>`);
  const file = path.join(OUT, url, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, s);
  if (!noindex) urls.push(full);
}

const urls = [];
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of ['assets', 'css', 'js', 'vendor', 'manifest.webmanifest', 'sw.js']) {
  fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
}

const cats = UC.cats.filter((c) => UC.inCat(c.id).length);
const suffix = ' — 324 Calculators';

page({
  url: '/',
  title: '324 Calculators — Free online calculators & converters',
  body: '<h1>What do you want to calculate?</h1>' + cats.map((c) => `<h2>${link('/cat/' + c.id, c.name)}</h2><p>${esc(c.blurb)}</p>`).join('') + `<p>${link('/all', `Browse all ${UC.calcs.length} calculators`)}</p>`
});
page({
  url: '/all', title: 'All calculators' + suffix,
  desc: `All ${UC.calcs.length} free calculators and converters across ${cats.length} categories, listed A–Z.`,
  crumbs: [['Home', '/'], ['All calculators', '/all']],
  body: '<h1>All calculators</h1>' + calcList([...UC.calcs].sort((a, b) => a.name.localeCompare(b.name)))
});
page({ url: '/favorites', title: 'Favorites' + suffix, noindex: true, body: '<h1>Favorites</h1>' });

for (const c of cats) {
  const list = UC.inCat(c.id);
  page({
    url: '/cat/' + c.id, title: c.name + suffix,
    desc: `${list.length} free ${c.name} calculators: ${list.slice(0, 5).map((d) => d.name).join(', ')} and more.`,
    crumbs: [['Home', '/'], [c.name, '/cat/' + c.id]],
    body: `<p>${link('/', 'Home')}</p><h1>${esc(c.name)}</h1><p>${esc(c.blurb)}</p>` + calcList(list)
  });
}

for (const d of UC.calcs) {
  const c = UC.catById[d.cat];
  const related = (d.related || []).map((id) => UC.byId[id]).filter(Boolean);
  const more = related.length ? related : UC.inCat(d.cat).filter((x) => x !== d).slice(0, 6);
  page({
    url: '/c/' + d.id, title: d.name + suffix,
    desc: `${d.name}: ${d.desc.replace(/[.…]+$/, '')}. Free, with results as you type.`,
    crumbs: [['Home', '/'], [c.name, '/cat/' + c.id], [d.name, '/c/' + d.id]],
    body: `<p>${link('/', 'Home')} / ${link('/cat/' + c.id, c.name)}</p><h1>${esc(d.name)}</h1><p>${esc(d.desc)}</p>${typeof d.about === 'string' ? d.about : ''}<h2>Related</h2>` + calcList(more)
  });
}

fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Built ${urls.length} indexable pages`);
