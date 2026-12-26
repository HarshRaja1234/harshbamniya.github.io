// Tikku Run - service worker: game ko phone pe app jaisa aur bina internet ke chalata hai.
// Pehle internet se nayi file laata hai (taaki update turant mile), net na ho to saved copy chalata hai.
// Asli game aur BETA copy ka cache alag naam se: ek doosre ka cache kabhi nahi mitate.
const PREFIX = self.location.pathname.includes('-beta/') ? 'tikku-run-beta-v' : 'tikku-run-v';
const CACHE = PREFIX + '61';
const FILES = ['./', './index.html', './game.js', './plus.js', './gfx.js', './dushman.js', './naya.js', './duniya.js', './miniboss/mini1.png', './miniboss/mini2.png', './miniboss/mini3.png', './miniboss/mini4.png', './miniboss/mini5.png', './miniboss/mini6.png', './miniboss/mini7.png', './miniboss/mini8.png', './miniboss/mini9.png', './bosses/magmo.webp', './bosses/frosto.webp', './bosses/bijli.webp', './bosses/baadal.webp', './bosses/octo.webp', './bosses/robo.webp', './bosses/dragon.webp', './bosses/ufo.webp', './bosses/ghadi.webp', './bosses/saya.webp', './enemies/meadow.webp', './enemies/autumn.webp', './enemies/night.webp', './enemies/space.webp', './enemies/candy.webp', './enemies/sky.webp', './enemies/city.webp', './enemies/ocean.webp', './enemies/lava.webp', './enemies/cave.webp', './enemies/snow.webp', './enemies/desert.webp', './enemies/jungle.webp', './chars/fox.webp', './chars/bunny.webp', './chars/panda.webp', './chars/owl.webp', './chars/tota.webp', './chars/turtle.webp', './chars/robot.webp', './chars/gubbu.webp', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))))); // ek file atke to baaki phir bhi save hon
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // counter wagairah ko mat chhuo
  // tasveerein: pehle saved copy (turant, net atke to bhi). Nayi tasveer = CACHE ka number badhao
  if (/\.(webp|png)$/.test(new URL(req.url).pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(res => { if (res && res.ok) c.put(req.url.split('?')[0], res.clone()); return res; }))));
    return;
  }
  e.respondWith(
    fetch(req.mode === 'navigate' ? req.url : req, { cache: 'no-cache' }).then(res => { // browser ki 10-min purani copy nahi, server se poochh ke (update turant)
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
