const CACHE = 'uc-v5';
const CORE = [
  './', 'index.html', 'css/app.css', 'css/simple.css', 'js/core/icons.js', 'manifest.webmanifest', 'assets/icon.svg', 'vendor/chart.umd.min.js',
  'js/core/util.js', 'js/core/expr.js', 'js/core/registry.js', 'js/core/charts.js', 'js/app.js',
  'js/special/scientific.js', 'js/special/graphing.js', 'js/special/currency.js',
  'js/calcs/loans.js', 'js/calcs/investing.js', 'js/calcs/finance.js', 'js/calcs/business.js', 'js/calcs/tax.js',
  'js/calcs/health.js', 'js/calcs/fitness.js', 'js/calcs/math.js', 'js/calcs/algebra.js', 'js/calcs/stats.js',
  'js/calcs/geometry.js', 'js/calcs/units.js', 'js/calcs/datetime.js', 'js/calcs/physics.js', 'js/calcs/chemistry.js',
  'js/calcs/electronics.js', 'js/calcs/tech.js', 'js/calcs/construction.js', 'js/calcs/weather.js', 'js/calcs/everyday.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !fonts) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req, { ignoreSearch: sameOrigin });
    const fresh = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; }).catch(() => hit || (req.mode === 'navigate' ? cache.match('./') : Response.error()));
    return hit || fresh;
  }));
});
