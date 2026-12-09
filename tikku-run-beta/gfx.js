// Tikku Run - HD graphics parat (gfx.js, plus.js ke baad load hoti hai).
// Kirdaar, dushman aur boss ko asli jaisa dikhata hai: upar se roshni, kinaaron par chamak (rim light),
// neeche ki taraf gehri parchhai, bal/khaal ki halki banawat, aur mulayam zameen ki parchhai.
// Peeche ka aasmaan: suraj ki chamak, roshni ki kirnein, door ki dhundh, aur halka rang-sudhaar (color grade).
// Game ka khel (physics, level) bilkul nahi badalta - sirf dikhawa.
// index.html?gfx=0 = purani graphics (tulna ke liye). Dheema phone ho to apne aap halki ho jaati hai.
const GFX = { on: !/[?&]gfx=0/.test(location.search), lite: false, cost: 0, n: 0, tot: 0, fr: 0 };
const _gfxCanvas = () => { const c = document.createElement('canvas'); c.width = c.height = 2; return [c, c.getContext('2d')]; };
const [gBgC, gBgX] = _gfxCanvas(), [gSpC, gSpX] = _gfxCanvas(), [gMkC, gMkX] = _gfxCanvas(), [gEdC, gEdX] = _gfxCanvas();
const GFX_BLUR = 'filter' in gSpX;

// bal / khaal ki banawat: chhote tirchhe resho wala 64x64 tukda (ek baar banta hai)
const gFurC = document.createElement('canvas'); gFurC.width = gFurC.height = 64;
{ const f = gFurC.getContext('2d'); f.fillStyle = '#808080'; f.fillRect(0, 0, 64, 64);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    const x = r() * 64, y = r() * 64, a = 1.2 + r() * 0.5, l = 2 + r() * 3.5;
    f.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.5)'; f.lineWidth = 0.7;
    f.beginPath(); f.moveTo(x, y); f.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); f.stroke();
  }
}
const gFurPat = gSpX.createPattern(gFurC, 'repeat');

function _gfxSize(c, w, h) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
function _gfxRgb(hex, a) {
  const h = hex.replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}
// duniya ke hisaab se roshni ka rang: lava = narangi, antariksh/raat = neela, gufa = baingani
function gfxLight() {
  const th = level && level.theme || {};
  if (th.embers) return { rim: 'rgba(255,170,90,1)', dark: 'rgba(60,8,10,1)', rimA: 0.6, darkA: 0.5 };
  if (th.cave) return { rim: 'rgba(190,160,255,1)', dark: 'rgba(15,5,35,1)', rimA: 0.45, darkA: 0.55 };
  if (th.stars || th.moon) return { rim: 'rgba(170,200,255,1)', dark: 'rgba(5,8,30,1)', rimA: 0.5, darkA: 0.5 };
  return { rim: 'rgba(255,250,225,1)', dark: 'rgba(30,20,55,1)', rimA: 0.55, darkA: 0.42 };
}

// sprite par roshni-parchhai lagana. sp = sirf kirdaar wali parat (baaki khaali), d = kinaare ki motai
function _gfxShade(w, h, d, k, ay) {
  const L = gfxLight();
  // 1. safed silhouette
  _gfxSize(gMkC, w, h); gMkX.globalCompositeOperation = 'copy'; gMkX.drawImage(gSpC, 0, 0);
  gMkX.globalCompositeOperation = 'source-in'; gMkX.fillStyle = '#fff'; gMkX.fillRect(0, 0, w, h);
  gMkX.globalCompositeOperation = 'source-over';
  _gfxSize(gEdC, w, h);
  const edge = (dx, dy, blur, col, alpha, op) => {
    gEdX.globalCompositeOperation = 'copy'; gEdX.filter = 'none'; gEdX.drawImage(gMkC, 0, 0);
    gEdX.globalCompositeOperation = 'destination-out'; gEdX.drawImage(gMkC, dx, dy);
    gEdX.globalCompositeOperation = 'source-in'; gEdX.fillStyle = col; gEdX.fillRect(0, 0, w, h);
    gEdX.globalCompositeOperation = 'source-over';
    gSpX.save(); gSpX.globalCompositeOperation = op; gSpX.globalAlpha = alpha;
    if (blur && GFX_BLUR && !GFX.lite) gSpX.filter = `blur(${blur}px)`;
    gSpX.drawImage(gEdC, 0, 0); gSpX.restore();
  };
  // 2. upar-baayen kinaare par chamak (rim light), neeche-daayen gehri parchhai (gol/bhara hua lagta hai)
  edge(d, d * 1.3, d * 0.5, L.rim, L.rimA, 'source-atop');
  edge(-d * 2, -d * 2.6, d * 1.4, L.dark, L.darkA, 'source-atop');
  // 3. upar se roshni: oopar halka garam, neeche thanda-gehra
  gSpX.save(); gSpX.globalCompositeOperation = 'source-atop';
  const g = gSpX.createLinearGradient(0, ay - h * 0.1, 0, ay + h * 0.55);
  g.addColorStop(0, 'rgba(255,240,210,0.16)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, _gfxRgb('#140a28', 0.3));
  gSpX.fillStyle = g; gSpX.fillRect(0, 0, w, h); gSpX.restore();
  // 4. bal / khaal ki banawat (kirdaar ke saath chalti hai, screen se chipki nahi)
  if (!GFX.lite) {
    gEdX.globalCompositeOperation = 'copy'; gEdX.filter = 'none';
    if (gFurPat.setTransform) gFurPat.setTransform(new DOMMatrix().scale(k * 0.8)); gEdX.fillStyle = gFurPat; gEdX.fillRect(0, 0, w, h); // dabba kirdaar ke saath chalta hai, to banawat bhi
    gEdX.globalCompositeOperation = 'destination-in'; gEdX.drawImage(gMkC, 0, 0);
    gEdX.globalCompositeOperation = 'source-over';
    gSpX.save(); gSpX.globalCompositeOperation = 'overlay'; gSpX.globalAlpha = 0.2; gSpX.drawImage(gEdC, 0, 0); gSpX.restore();
  }
}

// fn() jo bhi (x0,y0,w,h) dabbe mein banaye, uspar roshni lagao. dabba abhi ke ctx transform mein hai.
function gfxLit(fn, x0, y0, w, h, d = 1.6) {
  if (!GFX.on) return fn();
  const t0 = performance.now();
  const m = ctx.getTransform();
  const xs = [m.a * x0 + m.c * y0 + m.e, m.a * (x0 + w) + m.c * (y0 + h) + m.e];
  const ys = [m.b * x0 + m.d * y0 + m.f, m.b * (x0 + w) + m.d * (y0 + h) + m.f];
  const cx0 = Math.max(0, Math.floor(Math.min(...xs))), cy0 = Math.max(0, Math.floor(Math.min(...ys)));
  const cx1 = Math.min(canvas.width, Math.ceil(Math.max(...xs))), cy1 = Math.min(canvas.height, Math.ceil(Math.max(...ys)));
  const sw = cx1 - cx0, sh = cy1 - cy0;
  if (sw < 4 || sh < 4 || sw * sh > 700000) return fn();
  _gfxSize(gBgC, sw, sh); _gfxSize(gSpC, sw, sh);
  gBgX.globalCompositeOperation = 'copy'; gBgX.drawImage(canvas, cx0, cy0, sw, sh, 0, 0, sw, sh);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(cx0, cy0, sw, sh); ctx.restore();
  try { fn(); } finally {
    gSpX.globalCompositeOperation = 'copy'; gSpX.filter = 'none'; gSpX.drawImage(canvas, cx0, cy0, sw, sh, 0, 0, sw, sh);
    gSpX.globalCompositeOperation = 'source-over';
    _gfxShade(sw, sh, d * Math.max(1, Math.abs(m.a)), Math.max(1, Math.abs(m.a)), (m.b * x0 + m.d * (y0 + h * 0.35) + m.f) - cy0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(cx0, cy0, sw, sh);
    ctx.drawImage(gBgC, cx0, cy0); ctx.drawImage(gSpC, cx0, cy0); ctx.restore();
    GFX.cost += performance.now() - t0; GFX.tot += performance.now() - t0;
  }
}

// ---- kirdaar (Tikku, Bunty, Bholu, Chiku, Mithu, Kachhua, Robot, Gubbu...) ----
{ const base = drawHero; drawHero = function (cx, by, facing, anim, opts = {}) {
  const k = Math.max(1, Math.abs(opts.sx || 1), Math.abs(opts.sy || 1));
  gfxLit(() => base(cx, by, facing, anim, opts), cx - 34 * k, by - 50 * k, 68 * k, 56 * k, 1.4);
}; }

// ---- dushman: har ek alag se (taaki har ek ki apni roshni ho) ----
{ const base = drawEnemies; drawEnemies = function () {
  if (!GFX.on || !enemies) return base();
  const all = enemies;
  try {
    for (const e of all) {
      if (!e.active) continue;
      enemies = [e];
      gfxLit(base, e.x - 26, e.y - 34, e.w + 52, e.h + 46, 1.4);
    }
  } finally { enemies = all; }
}; }

// ---- boss ----
{ const base = drawBoss; drawBoss = function () {
  const b = boss;
  if (!b || b.gone) return base();
  gfxLit(base, b.x - 90, b.y - 110, b.w + 180, b.h + 170, 2.4);
}; }

// ---- mulayam parchhai (beech mein gehri, kinaaron par dheere-dheere khatam) ----
{ const base = drawShadow; drawShadow = function (cx, y, w) {
  if (!GFX.on) return base(cx, y, w);
  ctx.save(); ctx.translate(cx, y); ctx.scale(1, 0.28);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 1.25);
  g.addColorStop(0, 'rgba(10,5,20,0.42)'); g.addColorStop(0.55, 'rgba(10,5,20,0.22)'); g.addColorStop(1, 'rgba(10,5,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w * 1.25, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}; }

// ---- aasmaan: suraj ki chamak + kirnein, door ki dhundh ----
{ const base = drawBackground; drawBackground = function (th, cx) {
  base(th, cx);
  if (!GFX.on) return;
  ctx.save();
  if (th.sun && !th.stars) {
    const sx = W - 160 - cx * 0.02, sy = 100;
    let g = ctx.createRadialGradient(sx, sy, 30, sx, sy, 260);
    g.addColorStop(0, _gfxRgb(th.sun, 0.45)); g.addColorStop(0.35, _gfxRgb(th.sun, 0.14)); g.addColorStop(1, _gfxRgb(th.sun, 0));
    ctx.fillStyle = g; ctx.fillRect(sx - 260, 0, 520, 380);
    if (!GFX.lite && !th.storm && !th.rain) { // roshni ki kirnein (dheere hilti hain)
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const a = 1.9 + i * 0.26 + Math.sin(frame * 0.004 + i * 1.7) * 0.04, len = 620;
        g = ctx.createLinearGradient(sx, sy, sx + Math.cos(a) * len, sy + Math.sin(a) * len);
        g.addColorStop(0, 'rgba(255,245,210,0.045)'); g.addColorStop(1, 'rgba(255,245,210,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a - 0.05) * len, sy + Math.sin(a - 0.05) * len);
        ctx.lineTo(sx + Math.cos(a + 0.05) * len, sy + Math.sin(a + 0.05) * len); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  } else if (th.stars && th.sun) { // chaand ki halki chamak
    const sx = W - 160 - cx * 0.02, sy = 100;
    const g = ctx.createRadialGradient(sx, sy, 30, sx, sy, 150);
    g.addColorStop(0, 'rgba(220,230,255,0.22)'); g.addColorStop(1, 'rgba(220,230,255,0)');
    ctx.fillStyle = g; ctx.fillRect(sx - 150, sy - 150, 300, 300);
  }
  // door ki dhundh: neeche ke pahaad aasmaan ke rang mein ghulte hain (gehrai lagti hai)
  if (!th.cave && !th.water) {
    const g = ctx.createLinearGradient(0, H * 0.3, 0, H);
    g.addColorStop(0, _gfxRgb(th.bot, 0)); g.addColorStop(0.6, _gfxRgb(th.bot, 0.16)); g.addColorStop(1, _gfxRgb(th.bot, 0.2));
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.3, W, H * 0.7);
  }
  ctx.restore();
}; }

// ---- poori screen ka rang-sudhaar: upar garam roshni, neeche thanda (soft-light) ----
{ const base = drawLighting; drawLighting = function (th) {
  if (GFX.on) {
    ctx.save(); ctx.globalCompositeOperation = 'soft-light';
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const night = th.stars || th.cave || th.moon;
    g.addColorStop(0, night ? 'rgba(140,170,255,0.3)' : 'rgba(255,215,150,0.28)');
    g.addColorStop(1, night ? 'rgba(10,10,40,0.35)' : 'rgba(30,20,60,0.22)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  base(th);
  // dheema phone: 90 frame ki ausat dekh kar pehle halki graphics (blur + banawat band), phir bhi dheema to purani
  GFX.fr++;
  if (GFX.on && ++GFX.n >= 90) { if (GFX.cost / GFX.n > 5) { if (GFX.lite) GFX.on = false; else GFX.lite = true; } GFX.cost = 0; GFX.n = 0; }
}; }

// ---- (dev) sab kirdaar ek saath: index.html?gfxshow=1 (gfx=0 ke saath purana) ----
if (/[?&]gfxshow=1/.test(location.search)) setTimeout(() => {
  persist = function () {};
  resetRun(99); levelIndex = 0; gameMode = 'adv'; loadLevel(0); state = 'playing'; paused = true;
  const th = level.theme;
  render = function () {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBackground(th, 0);
    ctx.fillStyle = th.grass; ctx.fillRect(0, 470, W, 74); ctx.fillStyle = '#6d4c41'; ctx.fillRect(0, 486, W, 58);
    const kinds = ['fox', 'bunny', 'panda', 'owl', 'tota', 'turtle'];
    kinds.forEach((kd, i) => { const x = 110 + i * 150; drawShadow(x, 470, 26); ctx.save(); ctx.translate(x, 470); ctx.scale(2.6, 2.6); drawHero(0, 0, 1, frame * 0.2, { kind: kd, running: true, scarf: '#2e9d5b' }); ctx.restore(); });
    const types = ['slime', 'bat', 'fish', 'cactus', 'hedgehog'], all = enemies;
    enemies = types.map((t, i) => ({ type: t, active: true, x: 120 + i * 170, y: 230, w: 24, h: 24, vx: -1, anim: frame * 0.1 }));
    ctx.save(); ctx.translate(0, 0); ctx.scale(1, 1);
    const big = enemies; enemies = [];
    big.forEach(e => { ctx.save(); ctx.translate(e.x + 12, e.y + 24); ctx.scale(2.2, 2.2); ctx.translate(-e.x - 12, -e.y - 24); enemies = [e]; drawEnemies(); ctx.restore(); });
    ctx.restore(); enemies = all;
    drawLighting(th);
  };
}, 80);
// ---- (dev) khel ka ek drishya: index.html?gfxlv=lava&sx=20 (us theme ka pehla level, khaana sx) ----
if (/[?&]gfxlv=\w+/.test(location.search)) setTimeout(() => {
  const q = new URLSearchParams(location.search), nm = q.get('gfxlv');
  let i = LEVELS.findIndex(L => L.theme === nm); if (i < 0) i = +nm || 0;
  persist = function () {};
  resetRun(99); levelIndex = i; gameMode = 'adv'; loadLevel(i); state = 'playing'; paused = false;
  const p = player; p.x = (+q.get('sx') || 12) * TILE; p.y = 10 * TILE;
  for (let f = 0; f < 90; f++) { p.invuln = 999; update(); }
  p.invuln = 0; update = function () {};
  if (q.get('perf')) setTimeout(() => { const d = document.createElement('pre'); d.id = 'dump'; d.textContent = `GFXMS ${(GFX.tot / Math.max(1, GFX.fr)).toFixed(2)} lite=${GFX.lite} frames=${GFX.fr}`; document.body.appendChild(d); }, 2500); // drishya ruka rahe, PAUSED parda na aaye
}, 80);

// ---- hathiyar aur savaari par bhi wahi roshni: gaadiyan, drone, guns, bomb, space suit ----
{ const base = drawVeh; drawVeh = function (v, cx, by, f, s = 1, p = null) {
  gfxLit(() => base(v, cx, by, f, s, p), cx - 34 * s, by - 56 * s, 68 * s, 68 * s, 1.4);
}; }
{ const base = drawDroneShape; drawDroneShape = function () { gfxLit(base, -15, -9, 30, 18, 0.9); }; }
{ const base = drawGunIcon; drawGunIcon = function (g, x, y, s = 1) { gfxLit(() => base(g, x, y, s), x - 13 * s, y - 15 * s, 36 * s, 28 * s, 1); }; }
{ const base = drawBombIcon; drawBombIcon = function (k, x, y, s = 1, rot = 0) { gfxLit(() => base(k, x, y, s, rot), x - 16 * s, y - 20 * s, 32 * s, 36 * s, 1); }; }
{ const base = drawSuitIcon; drawSuitIcon = function (cx, cy, s = 1) { gfxLit(() => base(cx, cy, s), cx - 20 * s, cy - 30 * s, 40 * s, 58 * s, 1); }; }

// ---- (dev) saare kirdaar + armoury: index.html?gfxarmory=1 (gfx=0 ke saath purana) ----
if (/[?&]gfxarmory=1/.test(location.search)) setTimeout(() => {
  persist = function () {};
  resetRun(99); levelIndex = 0; gameMode = 'adv'; loadLevel(0); state = 'playing'; update = function () {};
  const th = level.theme, lbl = (s, x, y) => text(s, x, y, 13, '#fff');
  render = function () {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBackground(th, 0);
    ctx.fillStyle = 'rgba(10,15,30,0.35)'; ctx.fillRect(0, 0, W, H);
    const hero = (kind, x, y, sc, o = {}) => { ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); drawHero(0, 0, 1, frame * 0.2, Object.assign({ kind, scarf: '#2e9d5b' }, o)); ctx.restore(); };
    // 1. saare kirdaar
    [['fox', 'Tikku'], ['bunny', 'Bunty'], ['panda', 'Bholu'], ['owl', 'Chiku'], ['tota', 'Mithu'], ['turtle', 'Kachhua'], ['robot', 'Bolt-u'], ['gubbu', 'Gubbu']]
      .forEach(([k, n], i) => { const x = 60 + i * 120; drawShadow(x, 120, 20); hero(k, x, 120, 2); lbl(n, x, 140); });
    // 2. skins + drone + suit
    const was = P().skin;
    [['ninja', 'Ninja'], ['astro', 'Astronaut'], ['raja', 'Raja']].forEach(([s, n], i) => {
      P().skin = s; const x = 70 + i * 120; drawShadow(x, 262, 20); hero('fox', x, 262, 2); lbl(n, x, 282); });
    P().skin = was;
    ctx.save(); ctx.translate(470, 225); ctx.scale(4, 4); drawDroneShape(); ctx.restore(); lbl('Drone', 470, 282);
    drawSuitIcon(600, 228, 1.6); lbl('Space Suit', 600, 282);
    ['grenade', 'freeze', 'chipku', 'blackhole'].forEach((k, i) => { drawBombIcon(k, 700 + (i % 2) * 70, 200 + (i > 1 ? 50 : 0), 1.5); });
    lbl('Bomb', 735, 282);
    // 3. guns
    ['laser', 'paani', 'bijli', 'barf'].forEach((g, i) => { drawGunIcon(g, 70 + i * 120, 345, 2.4); lbl(GUNS[g].name.hi, 80 + i * 120, 380); });
    // 4. savaari (skate, bike, glider, rocket + skins)
    [['skate', null, 'Skateboard'], ['skate', 'neon', 'Neon Board'], ['bike', null, 'Bike'], ['bike', 'race', 'Racing Bike'], ['glider', null, 'Glider'], ['rocket', null, 'Rocket']]
      .forEach(([v, sk, n], i) => { vskinForce = sk; const x = 80 + i * 150; try { drawVeh(v, x, 500, 1, 1.9); } finally { vskinForce = null; } lbl(n, x, 530); });
    drawLighting(th);
  };
}, 80);
