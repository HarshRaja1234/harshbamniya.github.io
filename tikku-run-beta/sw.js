// Tikku Run - service worker: game ko phone pe app jaisa aur bina internet ke chalata hai.
// Pehle internet se nayi file laata hai (taaki update turant mile), net na ho to saved copy chalata hai.
// Asli game aur BETA copy ka cache alag naam se: ek doosre ka cache kabhi nahi mitate.
const PREFIX = self.location.pathname.includes('-beta/') ? 'tikku-run-beta-v' : 'tikku-run-v';
const CACHE = PREFIX + '80';
const FILES = ['./', './index.html', './game.js', './plus.js', './gfx.js', './dushman.js', './naya.js', './duniya.js', './chars/matki.webp', './miniboss/mini1.png', './miniboss/mini13.webp', './miniboss/mini2.png', './miniboss/mini23.webp', './miniboss/mini3.png', './miniboss/mini33.webp', './miniboss/mini4.png', './miniboss/mini43.webp', './miniboss/mini5.png', './miniboss/mini53.webp', './miniboss/mini6.png', './miniboss/mini63.webp', './miniboss/mini7.png', './miniboss/mini73.webp', './miniboss/mini8.png', './miniboss/mini83.webp', './miniboss/mini9.png', './miniboss/mini93.webp', './bosses/magmo3.webp', './bosses/frosto3.webp', './bosses/bijli3.webp', './bosses/baadal3.webp', './bosses/octo3.webp', './bosses/robo3.webp', './bosses/dragon3.webp', './bosses/ufo3.webp', './bosses/ghadi3.webp', './bosses/saya3.webp', './enemies/meadow3.webp', './enemies/autumn3.webp', './enemies/night3.webp', './enemies/space3.webp', './enemies/candy3.webp', './enemies/sky3.webp', './enemies/city3.webp', './enemies/ocean3.webp', './enemies/lava3.webp', './enemies/cave3.webp', './enemies/snow3.webp', './enemies/desert3.webp', './enemies/jungle3.webp', './chars/fox3.webp', './chars/bunny3.webp', './chars/panda3.webp', './chars/owl3.webp', './chars/tota3.webp', './chars/turtle3.webp', './chars/robot3.webp', './chars/gubbu3.webp', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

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
  if (/\.(webp|png|glb)$/.test(new URL(req.url).pathname)) {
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
