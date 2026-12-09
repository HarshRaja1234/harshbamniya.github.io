// Tikku Run - HD graphics parat (gfx.js, plus.js ke baad load hoti hai).
// Kirdaar, dushman aur boss ko asli jaisa dikhata hai: upar se roshni, kinaaron par chamak (rim light),
// neeche ki taraf gehri parchhai, bal/khaal ki halki banawat, aur mulayam zameen ki parchhai.
// Peeche ka aasmaan: suraj ki chamak, roshni ki kirnein, door ki dhundh, aur halka rang-sudhaar (color grade).
// Game ka khel (physics, level) bilkul nahi badalta - sirf dikhawa.
// index.html?gfx=0 = purani graphics (tulna ke liye). Dheema phone ho to apne aap halki ho jaati hai.
const GFX = { anime: !/[?&]anime=0/.test(location.search), on: !/[?&]gfx=0/.test(location.search), lite: false, cost: 0, n: 0, tot: 0, fr: 0 };
const _gfxCanvas = () => { const c = document.createElement('canvas'); c.width = c.height = 2; return [c, c.getContext('2d')]; };
const [gOlC, gOlX] = _gfxCanvas(), [gBgC, gBgX] = _gfxCanvas(), [gSpC, gSpX] = _gfxCanvas(), [gMkC, gMkX] = _gfxCanvas(), [gEdC, gEdX] = _gfxCanvas();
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
  if (GFX.anime) { // 3D anime: gol aakaar ki mulayam parchhai + saaf cel lakeer + chamakdaar highlight
    edge(-d * 3.6, -d * 4.4, d * 2.4, L.dark, L.darkA * 0.95, 'source-atop'); // badi gol parchhai (andar tak mulayam)
    edge(-d * 2.2, -d * 2.8, 0, L.dark, L.darkA * 0.32, 'source-atop');       // anime ki saaf parchhai-lakeer
    edge(d * 2.6, d * 3.2, d * 2, 'rgba(255,255,245,1)', 0.3, 'source-atop'); // upar-baayen gol chamak (sheen)
    edge(d * 0.8, d, 0, L.rim, L.rimA, 'source-atop');                        // patli tez chamak (specular rim)
    gSpX.save(); gSpX.globalCompositeOperation = 'source-atop';               // neeche ki taraf andhera (ambient occlusion)
    const ga = gSpX.createLinearGradient(0, ay - h * 0.05, 0, ay + h * 0.6);
    ga.addColorStop(0, 'rgba(255,245,225,0.10)'); ga.addColorStop(0.5, 'rgba(0,0,0,0)'); ga.addColorStop(1, 'rgba(20,10,40,0.28)');
    gSpX.fillStyle = ga; gSpX.fillRect(0, 0, w, h); gSpX.restore();
    return;
  }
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
    ctx.drawImage(gBgC, cx0, cy0);
    if (GFX.anime) { // anime ki saaf gehri outline: silhouette 8 disha mein thoda khiska kar peeche
      _gfxSize(gOlC, sw, sh); gOlX.globalCompositeOperation = 'copy'; gOlX.drawImage(gMkC, 0, 0);
      gOlX.globalCompositeOperation = 'source-in'; gOlX.fillStyle = 'rgba(38,22,44,0.92)'; gOlX.fillRect(0, 0, sw, sh); gOlX.globalCompositeOperation = 'source-over';
      const o = Math.max(1, Math.abs(m.a) * 0.85);
      for (const [dx, dy] of [[o, 0], [-o, 0], [0, o], [0, -o], [o * 0.7, o * 0.7], [-o * 0.7, o * 0.7], [o * 0.7, -o * 0.7], [-o * 0.7, -o * 0.7]]) ctx.drawImage(gOlC, cx0 + dx, cy0 + dy);
    }
    ctx.drawImage(gSpC, cx0, cy0); ctx.restore();
    GFX.cost += performance.now() - t0; GFX.tot += performance.now() - t0;
  }
}

// ---- kirdaar (Tikku, Bunty, Bholu, Chiku, Mithu, Kachhua, Robot, Gubbu...) ----
{ const base = drawHero; drawHero = function (cx, by, facing, anim, opts = {}) {
  const k = Math.max(1, Math.abs(opts.sx || 1), Math.abs(opts.sy || 1));
  const pose = GFX.on ? gfxPose(opts, anim) : null;
  gfxLit(() => pose ? gfxPosedHero(base, cx, by, facing, anim, opts, pose) : base(cx, by, facing, anim, opts), cx - 34 * k, by - 50 * k, 68 * k, 56 * k, 1.4);
  if (GFX.on && GFX.anime) gfxAnimeEye(cx, by, facing, anim, opts, pose);
}; }

// ===== ASLI CHAAL: jode wale pair (kulha -> ghutna -> panja), aage jhukna, hawa mein pair modna =====
// (uchhalne/girne par chapta-lamba hona game pehle se karta hai: p.sx / p.sy)
function gfxPose(o, anim) {
  if (!CHAR_LOOK[o.kind || 'fox'] || o.dead || o.ghost) return null;
  if (o.air) { const up = (o.vy || 0) < 0;
    return up ? { l1: [-0.25, 0.25], l2: [0.55, 1.2], lean: -0.04 } : { l1: [0.85, 1.55], l2: [-0.35, 0.8], lean: 0.08 }; }
  if (o.running) { const p = anim;
    return { l1: [Math.sin(p) * 0.85, 0.15 + Math.max(0, Math.sin(p + 1.4)) * 1.25], l2: [Math.sin(p + Math.PI) * 0.85, 0.15 + Math.max(0, Math.sin(p + Math.PI + 1.4)) * 1.25], lean: 0.11 }; }
  const b = Math.sin(frame * 0.06) * 0.03; // khade: halka vazan badalna
  return { l1: [0.1 + b, 0.12], l2: [-0.1 + b, 0.12], lean: 0 };
}
function _gfxShadeCol(c, amt) { if (c[0] !== '#') return c; const n = parseInt(c.slice(1), 16), f = s => Math.max(0, Math.min(255, (n >> s & 255) + amt)); return `rgb(${f(16)},${f(8)},${f(0)})`; }
function gfxLeg(hx, hy, a1, a2, col) {
  const L = 4.7, kx = hx + Math.sin(a1) * L, ky = hy + Math.cos(a1) * L, fx = kx + Math.sin(a1 - a2) * L, fy = ky + Math.cos(a1 - a2) * L;
  ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 4.2;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(fx + 1.5, fy - 0.3, 3.1, 1.9, 0, 0, Math.PI * 2); ctx.fill(); // panja
}
function gfxPosedHero(base, cx, by, facing, anim, opts, ps) {
  const LK = CHAR_LOOK[opts.kind || 'fox'], legCol = LK.leg, rot = ps.lean * facing;
  const legs = (back) => {
    ctx.save(); ctx.translate(cx, by); ctx.rotate(rot); ctx.scale(facing * (opts.sx || 1), opts.sy || 1);
    if (opts.rot) ctx.rotate(opts.rot);
    if (back) gfxLeg(-3, -9.5, ps.l2[0], ps.l2[1], _gfxShadeCol(legCol, -30)); else gfxLeg(3, -9.5, ps.l1[0], ps.l1[1], legCol);
    ctx.restore();
  };
  legs(true);
  ctx.save(); ctx.translate(cx, by); ctx.rotate(rot); ctx.translate(-cx, -by);
  LK.leg = 'rgba(0,0,0,0)'; // purane dabbe wale pair chhupao
  try { base(cx, by, facing, anim, opts); } finally { LK.leg = legCol; }
  ctx.restore();
  legs(false);
}
// anime aankh: badi chamakdaar putli, upar palkon ki lakeer, do safed chamak
const G_EYE = { fox: [6.5, -27, '#9a5a12'], bunny: [7, -25.5, '#c2305e'], panda: [7.8, -26.4, '#3a2a20'], owl: [8.3, -26.5, '#e09a00', 1.35], tota: [7, -27, '#5a3a12'], turtle: [9, -25, '#2f6d1f'] };
function gfxAnimeEye(cx, by, facing, anim, opts, ps) {
  const E = G_EYE[opts.kind || 'fox'];
  if (!E || opts.dead || opts.ghost || (frame % 200) < 6) return;
  if (opts.kind === save.char && typeof P === 'function' && P().skin === 'ninja') return;
  const s = E[3] || 1, [ex, ey] = E;
  ctx.save(); ctx.translate(cx, by); if (ps) ctx.rotate(ps.lean * facing); ctx.scale(facing * (opts.sx || 1), opts.sy || 1);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.translate(0, opts.running ? -Math.abs(Math.sin(anim)) * 2 : Math.sin(frame * 0.06) * 0.6);
  ctx.translate(ex, ey); ctx.scale(s, s);
  const g = ctx.createLinearGradient(0, -2.8, 0, 2.8); g.addColorStop(0, '#120806'); g.addColorStop(0.55, E[2]); g.addColorStop(1, '#ffd9a0');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0.1, 2.1, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a0404'; ctx.beginPath(); ctx.ellipse(0.25, 0.15, 1.05, 1.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1a0c10'; ctx.lineWidth = 0.95; ctx.beginPath(); ctx.ellipse(0, 0.1, 2.35, 3.0, 0, Math.PI * 1.08, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0.75, -1.25, 0.85, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-0.75, 1.35, 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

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
      if (GFX.anime) { // lens flare: suraj se screen ke beech ki taraf chamakte gole
        const vx = W / 2 - sx, vy = H / 2 - sy;
        for (const [t, r, col] of [[0.45, 16, 'rgba(255,220,150,0.16)'], [0.75, 7, 'rgba(180,255,210,0.22)'], [1.15, 30, 'rgba(150,200,255,0.10)'], [1.45, 11, 'rgba(255,170,220,0.18)'], [1.8, 20, 'rgba(255,240,180,0.08)']]) {
          ctx.fillStyle = col; ctx.beginPath();
          for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; ctx.lineTo(sx + vx * t + Math.cos(a) * r, sy + vy * t + Math.sin(a) * r); }
          ctx.fill();
        }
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
    g.addColorStop(0, _gfxRgb(th.bot, 0)); g.addColorStop(0.6, _gfxRgb(th.bot, 0.09)); g.addColorStop(1, _gfxRgb(th.bot, 0.11));
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.3, W, H * 0.7);
  }
  ctx.restore();
}; }

// ---- poori screen ka rang-sudhaar: upar garam roshni, neeche thanda (soft-light) ----
{ const base = drawLighting; drawLighting = function (th) {
  if (GFX.on && !th.water) { // paani ka neela saaf rahe
    ctx.save(); ctx.globalCompositeOperation = 'soft-light';
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const night = th.stars || th.cave || th.moon;
    g.addColorStop(0, night ? 'rgba(140,170,255,0.3)' : 'rgba(255,235,200,0.12)');
    g.addColorStop(1, night ? 'rgba(10,10,40,0.35)' : 'rgba(30,20,60,0.1)');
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
  if (q.get('perf') === '2') setTimeout(() => { // poore frame ka samay: nayi vs purani graphics
    const tm = () => { const t = performance.now(); for (let k = 0; k < 60; k++) render(); return (performance.now() - t) / 60; };
    const a = tm(); GFX.on = false; const b = tm(); GFX.on = true;
    const d = document.createElement('pre'); d.id = 'dump'; d.textContent = `FRAME new=${a.toFixed(2)} old=${b.toFixed(2)}`; document.body.appendChild(d);
  }, 1500);
  else if (q.get('perf')) setTimeout(() => { const d = document.createElement('pre'); d.id = 'dump'; d.textContent = `GFXMS ${(GFX.tot / Math.max(1, GFX.fr)).toFixed(2)} lite=${GFX.lite} frames=${GFX.fr}`; document.body.appendChild(d); }, 2500); // drishya ruka rahe, PAUSED parda na aaye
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

// ================= ZAMEEN, PATTHAR, CRATE, PLATFORM, PED, PAHAAD =================
// Sab sasta rakha hai: pehle se bani chhoti tasveerein (sprite) aur world se chipki banawat (pattern), har frame koi blur nahi.
function _gfxTex(draw) { const c = document.createElement('canvas'); c.width = c.height = 64; const f = c.getContext('2d'); f.fillStyle = '#808080'; f.fillRect(0, 0, 64, 64); let s = 7; draw(f, () => (s = (s * 16807) % 2147483647) / 2147483647); return gSpX.createPattern(c, 'repeat'); }
const gTex = {
  soil: _gfxTex((f, r) => { // mitti: daane, kankad, chhote gaddhe
    for (let i = 0; i < 900; i++) { f.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.3)'; f.fillRect(r() * 64, r() * 64, 1, 1); }
    for (let i = 0; i < 14; i++) { const x = r() * 64, y = r() * 64, w = 1.5 + r() * 2.5;
      f.fillStyle = 'rgba(0,0,0,0.35)'; f.beginPath(); f.ellipse(x + 0.6, y + 0.8, w, w * 0.7, 0, 0, 7); f.fill();
      f.fillStyle = 'rgba(255,255,255,0.35)'; f.beginPath(); f.ellipse(x, y, w, w * 0.7, 0, 0, 7); f.fill(); }
  }),
  grass: _gfxTex((f, r) => { // ghaas ki pattiyan
    for (let i = 0; i < 260; i++) { const x = r() * 64, y = r() * 64, l = 3 + r() * 4;
      f.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.45)'; f.lineWidth = 1;
      f.beginPath(); f.moveTo(x, y); f.lineTo(x + (r() - 0.5) * 2, y - l); f.stroke(); }
  }),
  stone: _gfxTex((f, r) => { // patthar: dhabbe + baarik darar
    for (let i = 0; i < 40; i++) { f.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)'; f.beginPath(); f.arc(r() * 64, r() * 64, 2 + r() * 6, 0, 7); f.fill(); }
    for (let i = 0; i < 600; i++) { f.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.25)'; f.fillRect(r() * 64, r() * 64, 1, 1); }
    f.strokeStyle = 'rgba(0,0,0,0.3)'; f.lineWidth = 0.8;
    for (let i = 0; i < 5; i++) { let x = r() * 64, y = r() * 64; f.beginPath(); f.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 9; y += r() * 6; f.lineTo(x, y); } f.stroke(); }
  }),
  wood: _gfxTex((f, r) => { // lakdi ke resha
    for (let i = 0; i < 46; i++) { const y = r() * 64; f.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.22)'; f.lineWidth = 0.5 + r();
      f.beginPath(); f.moveTo(0, y); for (let x = 0; x <= 64; x += 8) f.lineTo(x, y + Math.sin(x * 0.1 + i) * 1.2); f.stroke(); }
    for (let i = 0; i < 3; i++) { const x = r() * 64, y = r() * 64; f.strokeStyle = 'rgba(0,0,0,0.35)'; f.beginPath(); f.ellipse(x, y, 3.5, 1.6, 0, 0, 7); f.stroke(); }
  }),
};
function _gfxSpr(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
const _lg = (f, x0, y0, x1, y1, stops) => { const g = f.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; };
const gSpr = {
  // gehrai: jitna neeche utna andhera (4 star, har star upar se neeche tak mulayam)
  deep: [0, 1, 2, 3].map(d => _gfxSpr(32, 32, (f) => { f.fillStyle = _lg(f, 0, 0, 0, 32, [[0, `rgba(8,4,16,${Math.min(0.4, d * 0.08)})`], [1, `rgba(8,4,16,${Math.min(0.4, (d + 1) * 0.08)})`]]); f.fillRect(0, 0, 32, 32); })),
  lip: _gfxSpr(32, 32, (f) => { // ghaas ke neeche ki parchhai + upar dhoop ki chamak
    f.fillStyle = _lg(f, 0, 0, 0, 12, [[0, 'rgba(255,250,210,0.35)'], [0.3, 'rgba(255,250,210,0)'], [1, 'rgba(0,0,0,0)']]); f.fillRect(0, 0, 32, 12);
    f.fillStyle = _lg(f, 0, 9, 0, 24, [[0, 'rgba(20,10,0,0.35)'], [1, 'rgba(20,10,0,0)']]); f.fillRect(0, 9, 32, 15); }),
  edgeL: _gfxSpr(12, 32, (f) => { f.fillStyle = _lg(f, 0, 0, 12, 0, [[0, 'rgba(10,5,15,0.4)'], [1, 'rgba(10,5,15,0)']]); f.fillRect(0, 0, 12, 32); }),
  edgeR: _gfxSpr(12, 32, (f) => { f.fillStyle = _lg(f, 12, 0, 0, 0, [[0, 'rgba(10,5,15,0.45)'], [1, 'rgba(10,5,15,0)']]); f.fillRect(0, 0, 12, 32); }),
  bevel: _gfxSpr(32, 32, (f) => { // patthar / crate: 3D dhalaan wale kinaare (upar ujla, baayen beech, neeche-daayen gehra)
    const b = 4, face = (pts, c) => { f.fillStyle = c; f.beginPath(); pts.forEach(([x, y], i) => i ? f.lineTo(x, y) : f.moveTo(x, y)); f.closePath(); f.fill(); };
    face([[0, 0], [32, 0], [32 - b, b], [b, b]], 'rgba(255,255,240,0.38)');
    face([[0, 0], [b, b], [b, 32 - b], [0, 32]], 'rgba(255,255,240,0.16)');
    face([[32, 0], [32, 32], [32 - b, 32 - b], [32 - b, b]], 'rgba(10,5,20,0.32)');
    face([[0, 32], [b, 32 - b], [32 - b, 32 - b], [32, 32]], 'rgba(10,5,20,0.45)');
    f.fillStyle = _lg(f, b, b, 32 - b, 32 - b, [[0, 'rgba(255,255,255,0.12)'], [1, 'rgba(0,0,0,0.16)']]); f.fillRect(b, b, 32 - 2 * b, 32 - 2 * b);
  }),
  bevelOld: _gfxSpr(32, 32, (f) => {
    f.fillStyle = _lg(f, 0, 0, 32, 32, [[0, 'rgba(255,255,255,0.22)'], [0.45, 'rgba(255,255,255,0)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.35)']]); f.fillRect(0, 0, 32, 32);
    f.fillStyle = 'rgba(255,255,255,0.35)'; f.fillRect(1, 1, 30, 1); f.fillRect(1, 1, 1, 30);
    f.fillStyle = 'rgba(0,0,0,0.35)'; f.fillRect(1, 30, 30, 1); f.fillRect(30, 1, 1, 30); }),
  plank: _gfxSpr(32, 26, (f) => { // lakdi ka patla: upar chamak, neeche gol, aur neeche girti parchhai
    f.fillStyle = _lg(f, 0, 0, 0, 12, [[0, 'rgba(255,240,200,0.3)'], [0.4, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.3)']]); f.fillRect(0, 0, 32, 12);
    f.fillStyle = _lg(f, 0, 12, 0, 26, [[0, 'rgba(10,5,20,0.32)'], [1, 'rgba(10,5,20,0)']]); f.fillRect(0, 12, 32, 14); }),
  ice: _gfxSpr(32, 32, (f) => { // barf ki chamakdaar tirchhi lakeer
    f.fillStyle = _lg(f, 0, 0, 32, 32, [[0, 'rgba(255,255,255,0.35)'], [0.35, 'rgba(255,255,255,0)'], [0.48, 'rgba(255,255,255,0.4)'], [0.55, 'rgba(255,255,255,0)'], [1, 'rgba(0,60,120,0.2)']]); f.fillRect(0, 0, 32, 32); }),
};
const _isG = (tx, ty) => GROUNDISH.has(tileAt(tx, ty));

{ const base = drawTiles; drawTiles = function (th) {
  base(th);
  if (!GFX.on || !level) return;
  const x0 = Math.floor(cam.x / TILE), x1 = x0 + Math.ceil(W / viewScale / TILE) + 1;
  const soil = new Path2D(), grass = new Path2D(), stone = new Path2D(), wood = new Path2D();
  const deep = [], lip = [], edL = [], edR = [], bev = [], plank = [], ice = [];
  for (let ty = 0; ty < ROWS; ty++) for (let tx = Math.max(0, x0); tx <= Math.min(level.w - 1, x1); tx++) {
    const t = level.grid[ty][tx];
    if (t === '.') continue;
    const x = tx * TILE, y = ty * TILE + bumpOffset(tx, ty);
    if (t === '#') {
      const top = !_isG(tx, ty - 1);
      let d = 0; while (d < 3 && tileAt(tx, ty - 1 - d) === '#') d++;
      if (top) { grass.rect(x, y, TILE, 10); soil.rect(x, y + 10, TILE, TILE - 10); lip.push(x, y); }
      else { soil.rect(x, y, TILE, TILE); deep.push(d, x, y); }
      if (!_isG(tx - 1, ty)) edL.push(x, y);
      if (!_isG(tx + 1, ty)) edR.push(x, y);
    } else if (t === 'B') { stone.rect(x, y, TILE, TILE); bev.push(x, y); }
    else if (CRATES[t] || t === 'X') { wood.rect(x, y, TILE, TILE); bev.push(x, y); }
    else if (t === '=') { wood.rect(x, y, TILE, 12); plank.push(x, y); }
    else if (t === 'I') ice.push(x, y);
  }
  ctx.save();
  // 1. banawat (overlay: rang wahi rehta hai, bas daane/resha aa jaate hain)
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = th.snow ? 0.2 : th.water || th.desert || th.dunes ? 0.22 : 0.38; ctx.fillStyle = gTex.soil; ctx.fill(soil);
  ctx.globalAlpha = th.snow ? 0.15 : 0.4; ctx.fillStyle = gTex.grass; ctx.fill(grass);
  ctx.globalAlpha = 0.42; ctx.fillStyle = gTex.stone; ctx.fill(stone);
  ctx.globalAlpha = 0.5; ctx.fillStyle = gTex.wood; ctx.fill(wood);
  // 2. roshni aur parchhai
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const lightSoil = th.water || th.desert || th.dunes || th.snow; // ret/barf: gehrai halki, warna bhoora ho jaata
  ctx.globalAlpha = lightSoil ? 0.35 : 1;
  for (let i = 0; i < deep.length; i += 3) ctx.drawImage(gSpr.deep[deep[i]], deep[i + 1], deep[i + 2]);
  ctx.globalAlpha = 1;
  for (let i = 0; i < lip.length; i += 2) ctx.drawImage(gSpr.lip, lip[i], lip[i + 1]);
  for (let i = 0; i < edL.length; i += 2) ctx.drawImage(gSpr.edgeL, edL[i], edL[i + 1]);
  for (let i = 0; i < edR.length; i += 2) ctx.drawImage(gSpr.edgeR, edR[i] + TILE - 12, edR[i + 1]);
  for (let i = 0; i < bev.length; i += 2) ctx.drawImage(gSpr.bevel, bev[i], bev[i + 1]);
  for (let i = 0; i < plank.length; i += 2) ctx.drawImage(gSpr.plank, plank[i], plank[i + 1]);
  for (let i = 0; i < ice.length; i += 2) ctx.drawImage(gSpr.ice, ice[i], ice[i + 1]);
  ctx.restore();
}; }

// chalte / girte platform: lakdi ya dhaatu ki banawat + gol roshni
{ const base = drawPlats; drawPlats = function () {
  base();
  if (!GFX.on || !plats) return;
  ctx.save();
  for (const pl of plats) {
    if (pl.gone || pl.x > cam.x + W + 10 || pl.x + pl.w < cam.x - 10) continue;
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.45; ctx.fillStyle = pl.type === 'd' ? gTex.wood : gTex.stone; ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = _lg(ctx, 0, pl.y, 0, pl.y + pl.h, [[0, 'rgba(255,255,255,0.18)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.3)']]); ctx.fillRect(pl.x + 1, pl.y, pl.w - 2, pl.h);
  }
  ctx.restore();
}; }

// peeche ke pahaad: chotiyon par dhoop, neeche gehre
{ const base = hills; hills = function (color, par, b, amp, f1, f2) {
  base(color, par, b, amp, f1, f2);
  if (!GFX.on) return;
  const off = cam.x * par, p = new Path2D(); p.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) { const wx = x + off; p.lineTo(x, b - Math.sin(wx * f1) * amp - Math.sin(wx * f2 + 1.3) * amp * 0.5); }
  p.lineTo(W, H); p.closePath();
  ctx.save(); ctx.fillStyle = _lg(ctx, 0, b - amp * 1.5, 0, b + 140, [[0, 'rgba(255,245,215,0.16)'], [0.35, 'rgba(0,0,0,0)'], [1, 'rgba(10,10,30,0.12)']]); ctx.fill(p);
  ctx.restore();
}; }

// ped aur jhaadi: patton ke gole par upar-baayen dhoop, neeche-daayen chhaya; tane par gol roshni
{ const base = roundTree; roundTree = function (x, b, hgt, trunk, leaf) {
  base(x, b, hgt, trunk, leaf);
  if (!GFX.on) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 1, b - hgt * 0.45, 3, hgt * 0.45);
  const p = new Path2D();
  p.arc(x, b - hgt * 0.62, hgt * 0.3, 0, Math.PI * 2); p.arc(x - hgt * 0.2, b - hgt * 0.45, hgt * 0.22, 0, Math.PI * 2); p.arc(x + hgt * 0.2, b - hgt * 0.47, hgt * 0.22, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x - hgt * 0.15, b - hgt * 0.8, hgt * 0.05, x + hgt * 0.05, b - hgt * 0.5, hgt * 0.55);
  g.addColorStop(0, 'rgba(255,250,200,0.32)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,25,10,0.38)');
  ctx.fillStyle = g; ctx.fill(p);
  // patton ke chhote guchchhe
  ctx.fillStyle = 'rgba(255,255,220,0.13)';
  for (let i = 0; i < 6; i++) { const a = i * 1.1, r = hgt * 0.18; ctx.beginPath(); ctx.arc(x - hgt * 0.08 + Math.cos(a) * r, b - hgt * 0.66 + Math.sin(a) * r * 0.7, hgt * 0.06, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}; }
{ const base = pine; pine = function (x, b, hgt, col, snowy) {
  base(x, b, hgt, col, snowy);
  if (!GFX.on) return;
  ctx.save(); ctx.fillStyle = 'rgba(0,15,10,0.25)';
  for (let i = 0; i < 3; i++) { const w = hgt * (0.45 - i * 0.1), yb = b - 8 - i * hgt * 0.25;
    ctx.beginPath(); ctx.moveTo(x, yb - hgt * 0.4); ctx.lineTo(x + w, yb); ctx.lineTo(x, yb); ctx.fill(); // daayan aadha chhaya mein
    ctx.fillStyle = 'rgba(0,15,10,0.18)'; ctx.fillRect(x - w * 0.9, yb - 2, w * 1.9, 2); ctx.fillStyle = 'rgba(0,15,10,0.25)'; }
  ctx.restore();
}; }
{ const base = bush; bush = function (x, b, s, col) {
  base(x, b, s, col);
  if (!GFX.on) return;
  const p = new Path2D(); p.arc(x, b - s * 0.2, s * 0.6, Math.PI, 0); p.arc(x + s * 0.7, b - s * 0.1, s * 0.5, Math.PI, 0); p.arc(x - s * 0.7, b - s * 0.05, s * 0.45, Math.PI, 0);
  ctx.save(); ctx.fillStyle = _lg(ctx, 0, b - s * 0.8, 0, b, [[0, 'rgba(255,250,200,0.25)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,20,0,0.35)']]); ctx.fill(p); ctx.restore();
}; }
{ const base = spire; spire = function (x, b, hgt, col, tip) {
  base(x, b, hgt, col, tip);
  if (!GFX.on) return;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.moveTo(x + 4, b - hgt * 0.85); ctx.lineTo(x + 16, b); ctx.lineTo(x - 1, b); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(x - 16, b); ctx.lineTo(x - 5, b - hgt); ctx.lineTo(x - 8, b); ctx.fill(); ctx.restore();
}; }

// ================= AUR ZINDA DUNIYA: baadal, chamak (glow), dhool, jugnu, paani =================
// 1. naram 3D baadal: purane sapaat baadal (jinke neeche dabba dikhta tha) ke upar ek baar bani tasveer
function _gfxCloud(top, mid, bot) {
  return _gfxSpr(150, 100, (f) => {
    const ox = 40, oy = 52;
    const puffs = [[-18, 10, 15], [74, 8, 16], [14, 9, 24], [42, 9, 24], [-4, 1, 28], [54, 0, 28], [24, -12, 34]];
    for (const [px, py, r] of puffs) {
      const g = f.createRadialGradient(ox + px - r * 0.35, oy + py - r * 0.45, r * 0.1, ox + px, oy + py, r);
      g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(0.93, bot); g.addColorStop(1, bot.replace(/[\d.]+\)$/, '0)'));
      f.fillStyle = g; f.beginPath(); f.arc(ox + px, oy + py, r, 0, Math.PI * 2); f.fill();
    }
    // neeche ka chapta, thoda gehra hissa
    const g = f.createLinearGradient(0, oy + 8, 0, oy + 26); g.addColorStop(0, bot.replace(/[\d.]+\)$/, '0)')); g.addColorStop(1, bot);
    f.fillStyle = g; f.beginPath(); f.ellipse(ox + 28, oy + 18, 50, 8, 0, 0, Math.PI * 2); f.fill();
  });
}
// anime baadal: safed upar, neeche saaf kinaare wali neeli chhaya (2-3 rang, kurkure kinaare)
function _gfxCloudAnime() {
  return _gfxSpr(150, 100, (f) => {
    const ox = 40, oy = 52;
    const puffs = [[-18, 10, 15], [74, 8, 16], [14, 9, 24], [42, 9, 24], [-4, 1, 28], [54, 0, 28], [24, -12, 34]];
    const blob = (dx, dy, k = 1) => { f.beginPath(); for (const [px, py, r] of puffs) { f.moveTo(ox + px + dx + r * k, oy + py + dy); f.arc(ox + px + dx, oy + py + dy, r * k, 0, Math.PI * 2); } f.ellipse(ox + 28 + dx, oy + 18 + dy, 50 * k, 8, 0, 0, Math.PI * 2); };
    f.fillStyle = '#a9c3ea'; blob(0, 0); f.fill();                   // chhaya ka rang (poora)
    f.globalCompositeOperation = 'source-atop';
    f.fillStyle = '#d9e7fb'; blob(-3, -6, 0.97); f.fill();            // beech ka rang
    f.fillStyle = '#ffffff'; blob(-6, -12, 0.93); f.fill();           // dhoop wala safed
    f.fillStyle = 'rgba(255,248,225,0.9)'; blob(-9, -17, 0.8); f.fill(); // sabse upar garam chamak
  });
}
const gCloud = {
  anime: _gfxCloudAnime(),
  day: _gfxCloud('rgba(255,255,255,1)', 'rgba(247,250,255,1)', 'rgba(218,228,243,1)'),
  storm: _gfxCloud('rgba(120,130,150,1)', 'rgba(84,94,114,1)', 'rgba(46,52,66,1)'),
};

// 2. chamak (glow): rang ke hisaab se ek baar bani gol roshni, 'lighter' se jodi jaati hai
const _gGlow = {};
function gfxGlow(x, y, r, col, a = 1) {
  let s = _gGlow[col];
  if (!s) s = _gGlow[col] = _gfxSpr(64, 64, (f) => { const g = f.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(0.35, col.replace(/[\d.]+\)$/, '0.35)')); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); f.fillStyle = g; f.fillRect(0, 0, 64, 64); });
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(s, x - r, y - r, r * 2, r * 2); ctx.restore();
}

// baadal pahaad se theek pehle bante hain (pahaad aur ped unke aage rahein)
let gCloudTodo = null;
{ const base = drawBackground; drawBackground = function (th, cx) { gCloudTodo = { th, cx }; try { base(th, cx); } finally { gCloudTodo = null; } }; }
{ const base = hills; hills = function (...a) {
  const c = gCloudTodo; gCloudTodo = null;
  if (c && GFX.on && !c.th.stars && !c.th.embers) {
    const th = c.th, n = th.cave || th.water || th.temple || th.moon ? 0 : th.sky ? 12 : th.storm ? 11 : 7;
    const day = !th.storm && !th.cave && !th.water && !th.moon && !th.rain;
    if (GFX.anime && day) { // anime aasmaan: upar gehra neela, kshitij par garam ujala; phir bada chamakta suraj
      const mix = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); return `rgb(${[16, 8, 0].map(sh => Math.round((A >> sh & 255) * (1 - t) + (B >> sh & 255) * t)).join(',')})`; };
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.75);
      g.addColorStop(0, mix(th.top, '#1d4fc4', 0.45)); g.addColorStop(0.5, th.top); g.addColorStop(1, mix(th.bot, '#fff1d6', 0.35));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (th.sun) { const sx = W - 160 - c.cx * 0.02, sy = 100;
        const sg = ctx.createRadialGradient(sx, sy, 20, sx, sy, 140); sg.addColorStop(0, 'rgba(255,255,240,0.9)'); sg.addColorStop(0.3, _gfxRgb(th.sun, 0.35)); sg.addColorStop(1, _gfxRgb(th.sun, 0));
        ctx.fillStyle = sg; ctx.fillRect(sx - 140, sy - 140, 280, 280);
        ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill(); }
    }
    const spr = th.storm ? gCloud.storm : GFX.anime && day ? gCloud.anime : gCloud.day;
    ctx.save(); ctx.globalAlpha = GFX.anime && day ? 1 : 0.96;
    for (let i = 0; i < n; i++) {
      const x = ((i * 310 - c.cx * 0.2 + frame * 0.15) % 1500 + 1500) % 1500 - 200, y = 50 + (i * 53) % 140;
      ctx.drawImage(spr, x - 40, y - 52);
    }
    ctx.restore();
  }
  base(...a);
}; }

// gems, power-up, aag, portal par chamak
{ const base = drawGems; drawGems = function () {
  base();
  if (!GFX.on) return;
  for (const g of gems) gfxGlow(g.x + 8, g.y + 10 + Math.sin(frame * 0.08 + g.phase) * 2, 20, 'rgba(120,230,255,0.55)', 0.7 + 0.3 * Math.sin(frame * 0.1 + g.phase));
}; }
{ const base = drawItems; drawItems = function () {
  base();
  if (!GFX.on) return;
  for (const it of items) { const K = it.kind || 'leaf'; const c = K === 'fire' ? 'rgba(255,140,40,0.6)' : K === 'star' ? 'rgba(255,235,80,0.6)' : K === 'shield' ? 'rgba(120,210,255,0.6)' : 'rgba(170,255,150,0.45)';
    gfxGlow(it.x + 12, it.y + 12, 26, c, 0.8); }
}; }
{ const base = drawFlame; drawFlame = function (cx, cy, r) { if (GFX.on) gfxGlow(cx, cy - r * 0.5, r * 2.6, 'rgba(255,120,30,0.7)', 0.75 + 0.25 * Math.sin(frame * 0.3 + cx)); base(cx, cy, r); }; }
{ const base = drawFireballs; drawFireballs = function () { base(); if (GFX.on) for (const f of fireballs) gfxGlow(f.x + 6, f.y + 6, 26, 'rgba(255,110,20,0.75)'); }; }
{ const base = drawPortal; drawPortal = function () { base(); if (GFX.on && portal) gfxGlow(portal.x + 16, portal.y + 34, 48, 'rgba(230,120,255,0.6)', 0.6 + 0.2 * Math.sin(frame * 0.08)); }; }

// 3. dhool: zameen par girne aur daudne par pairon se mitti/barf udti hai
const gDust = [];
{ const base = drawPlayer; drawPlayer = function () {
  base();
  if (!GFX.on) return;
  const th = level && level.theme || {};
  const col = th.snow || th.moon ? '235,242,255' : th.embers ? '70,50,50' : th.cave ? '150,130,190' : th.desert || th.dunes ? '230,200,140' : '205,185,150';
  for (const p of players) {
    if (p.dying || p.wet) { p._g = p.onGround; continue; }
    const fx = p.x + p.w / 2, fy = p.y + p.h;
    if (p.onGround && p._g === false && (p._vy || 0) > 4) for (let i = 0; i < 9; i++) gDust.push({ x: fx + (i - 4) * 3, y: fy - 2, vx: (i - 4) * 0.35, vy: -0.4 - Math.random() * 0.6, l: 26 + Math.random() * 10, r: 3 + Math.random() * 2, col });
    else if (p.onGround && Math.abs(p.vx) > 2.2 && frame % 5 === 0) gDust.push({ x: fx - Math.sign(p.vx) * 6, y: fy - 2, vx: -Math.sign(p.vx) * 0.5, vy: -0.3 - Math.random() * 0.3, l: 18, r: 2 + Math.random() * 1.5, col });
    p._g = p.onGround; p._vy = p.vy;
  }
  for (let i = gDust.length - 1; i >= 0; i--) {
    const d = gDust[i]; d.x += d.vx; d.y += d.vy; d.vx *= 0.94; d.vy *= 0.94; d.r += 0.18; d.l--;
    if (d.l <= 0) { gDust.splice(i, 1); continue; }
    ctx.fillStyle = `rgba(${d.col},${Math.min(0.45, d.l / 40)})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  if (gDust.length > 120) gDust.splice(0, gDust.length - 120);
}; }

// 4. hawa mein jaan: din mein dhoop mein tairte kan, raat/gufa/jungle mein jugnu (screen par, halki parallax)
{ const base = drawLighting; drawLighting = function (th) {
  if (GFX.on && state !== 'title' && !th.snow && !th.embers && !th.rain) {
    const fire = th.stars || th.cave || th.temple || th.jungle || th.city;
    const n = fire ? 22 : 18;
    for (let i = 0; i < n; i++) {
      const sp = 0.3 + (i % 5) * 0.12;
      const x = (((i * 211 - cam.x * sp + Math.sin(frame * 0.01 + i) * 40) % (W + 80)) + W + 80) % (W + 80) - 40;
      const y = 80 + ((i * 97) % (H - 160)) + Math.sin(frame * 0.017 + i * 2.1) * 26;
      if (fire) { const a = Math.max(0, Math.sin(frame * 0.04 + i * 1.7)); if (a > 0.05) { gfxGlow(x, y, 9, 'rgba(210,255,120,0.9)', a); ctx.fillStyle = `rgba(250,255,200,${a})`; ctx.fillRect(x - 1, y - 1, 2, 2); } }
      else { ctx.fillStyle = `rgba(255,250,225,${0.25 + 0.2 * Math.sin(frame * 0.05 + i)})`; ctx.beginPath(); ctx.arc(x, y, 1.2 + (i % 3) * 0.5, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  base(th);
}; }

// 5. paani: tal par hilti roshni ki jaali (caustics) aur chamakdaar sataha
const gCaus = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const f = c.getContext('2d'); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  f.strokeStyle = 'rgba(255,255,255,0.9)'; f.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) { const x = r() * 128, y = r() * 128, rr2 = 8 + r() * 14; f.beginPath();
    for (let a = 0; a <= 6.3; a += 0.5) { const q = rr2 * (0.8 + 0.3 * Math.sin(a * 3 + i)); f.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } f.stroke(); }
  return gSpX.createPattern(c, 'repeat'); })();
{ const base = drawWater; drawWater = function () {
  base();
  if (!GFX.on || !level.water) return;
  ctx.save();
  for (const r of level.water) {
    const x = r.x1 * TILE, y = r.y1 * TILE, w = (r.x2 - r.x1 + 1) * TILE, h = (r.y2 - r.y1 + 1) * TILE;
    const x0 = Math.max(x, cam.x - 40), x1 = Math.min(x + w, cam.x + W + 40);
    if (x1 <= x0) continue;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y, x1 - x0, h); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    for (const [k, sp] of [[0.028, 0.3], [0.022, -0.22]]) { // do parat alag chaal se = asli jaisi hilti jaali
      ctx.globalAlpha = k; ctx.fillStyle = gCaus; ctx.save(); ctx.translate(frame * sp, frame * sp * 0.4 + y); ctx.fillRect(x0 - frame * sp - 128, -128, x1 - x0 + 256, h + 256); ctx.restore();
    }
    ctx.restore();
    const g = ctx.createLinearGradient(0, y - 3, 0, y + 10); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x0, y - 3, x1 - x0, 13);
  }
  ctx.restore();
}; }

// (dev) agle kaam ke concept chitra: index.html?concept=anim / ?concept=bg (alag file, game mein nahi aati)
if (/[?&]concept=/.test(location.search)) { const s = document.createElement('script'); s.src = 'concept.js'; document.body.appendChild(s); }

// ================= GEHRAI WALA BACKGROUND (6 parat) =================
// 1 aasmaan (0%) · 2 door ke pahaad/jwalamukhi/shehar (5%) · 3 purane pahaad (25%/50%) · 4 ped-pankti (40%)
// 5 paas ke ped (60%, purane) · khel (100%) · 6 sabse aage dhundhle patte (130%)
// Parat 2 aur 4 ek baar 1920px chaudi tasveer mein bante hain (har world ke liye), phir sirf khiskaye jaate hain = sasta.
const _gStrip = new Map();
const _mixHex = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.round((A >> s & 255) * (1 - t) + (B >> s & 255) * t).toString(16).padStart(2, '0')).join(''); };
const _per = (x, k, ph) => Math.sin(x * Math.PI * 2 * k / 1920 + ph);
function gfxFarKind(th) {
  if (th.cave || th.water || th.moon || th === THEMES.space) return null;
  return th.embers ? 'volcano' : th.city ? 'city' : th.desert || th.dunes ? 'mesa' : th.candy || th.clouds ? 'soft' : 'mount';
}
function gfxFarStrip(th) {
  const key = 'far' + th.top + th.bot; if (_gStrip.has(key)) return _gStrip.get(key);
  const kind = gfxFarKind(th); if (!kind) { _gStrip.set(key, null); return null; }
  const c = _gfxSpr(1920, 340, (f) => {
    const base = _mixHex(_mixHex(th.far, '#6577a8', 0.42), th.top, 0.22), dark = _mixHex(base, '#1a1a3a', 0.25);
    const hAt = x => kind === 'city' ? 0 : 0.55 * Math.abs(_per(x, 3, 0.7)) + 0.3 * Math.abs(_per(x, 7, 1.9)) + 0.15 * _per(x, 13, 0.3);
    if (kind === 'city') { // door ki imaaratein + jalti khidkiyan
      let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let x = 0; x < 1920;) { const w = 30 + r() * 50, h = 60 + r() * 150; f.fillStyle = r() < 0.5 ? base : dark; f.fillRect(x, 340 - h, w, h);
        f.fillStyle = 'rgba(255,220,140,0.55)'; for (let wy = 340 - h + 8; wy < 330; wy += 12) for (let wx = x + 5; wx < x + w - 6; wx += 9) if (r() < 0.3) f.fillRect(wx, wy, 3, 5);
        x += w + 2; }
    } else {
      const top = x => { const h = hAt(x); return kind === 'mesa' ? 300 - Math.min(h, 0.62) * 190 : 320 - h * (kind === 'soft' ? 120 : 175); };
      f.fillStyle = base; f.beginPath(); f.moveTo(0, 340); for (let x = 0; x <= 1920; x += 4) f.lineTo(x, top(x)); f.lineTo(1920, 340); f.fill();
      // dhalaan: roshni baayen se, daayen dhalaan gehri
      for (let x = 0; x < 1920; x += 2) { const y = top(x); if (top(x + 3) > y + 0.4) { f.fillStyle = dark; f.fillRect(x, y, 2, 340 - y); } }
      if (kind === 'mount') { // barf ki chotiyaan
        for (let x = 0; x < 1920; x += 2) { const y = top(x), line = 205 + 12 * _per(x, 23, 1); if (y < line) { const g = f.createLinearGradient(0, y, 0, line); g.addColorStop(0, top(x + 3) > y + 0.4 ? '#dfe6f5' : '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = g; f.fillRect(x, y, 2, line - y); } }
      }
      if (kind === 'volcano') { // jwalamukhi ke munh par laal chamak
        for (const k of [0.13, 0.46, 0.79]) { const x = k * 1920; f.save(); f.globalCompositeOperation = 'lighter';
          const g = f.createRadialGradient(x, top(x), 2, x, top(x), 70); g.addColorStop(0, 'rgba(255,120,40,0.7)'); g.addColorStop(1, 'rgba(255,60,20,0)'); f.fillStyle = g; f.fillRect(x - 70, top(x) - 70, 140, 140); f.restore(); }
      }
    }
    const g = f.createLinearGradient(0, 200, 0, 340); g.addColorStop(0, _gfxRgb(th.bot, 0)); g.addColorStop(1, _gfxRgb(th.bot, 0.45)); // neeche dhundh
    f.fillStyle = g; f.fillRect(0, 200, 1920, 140);
  });
  _gStrip.set(key, c); return c;
}
function gfxTreeStrip(th) {
  const key = 'tree' + th.top + th.near; if (_gStrip.has(key)) return _gStrip.get(key);
  const kind = gfxFarKind(th); if (!kind) { _gStrip.set(key, null); return null; }
  const c = _gfxSpr(1920, 160, (f) => {
    const col = _mixHex(_mixHex(th.near, th.far, 0.35), th.bot, 0.18), hi = _mixHex(col, '#ffffff', 0.12);
    let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    f.fillStyle = col;
    if (kind === 'city') { for (let x = 0; x < 1920;) { const w = 40 + r() * 60, h = 40 + r() * 90; f.fillRect(x, 160 - h, w, h); x += w + 6; } }
    else if (kind === 'volcano') { for (let x = 0; x < 1920; x += 26 + r() * 40) { const h = 30 + r() * 70; f.beginPath(); f.moveTo(x - 14, 160); f.lineTo(x - 3, 160 - h); f.lineTo(x + 5, 160 - h * 0.8); f.lineTo(x + 16, 160); f.fill(); } }
    else if (kind === 'mesa') { for (let x = 0; x < 1920; x += 60 + r() * 90) { f.beginPath(); f.ellipse(x, 160, 90 + r() * 60, 26 + r() * 20, 0, Math.PI, 0); f.fill(); } }
    else if (th.snow) { const pc = _mixHex(th.near, '#3d5a6c', 0.55); for (let x = 0; x < 1920; x += 14 + r() * 18) { const h = 50 + r() * 60; f.fillStyle = pc; f.beginPath(); f.moveTo(x - h * 0.28, 160); f.lineTo(x, 160 - h); f.lineTo(x + h * 0.28, 160); f.fill();
        f.fillStyle = 'rgba(255,255,255,0.7)'; f.beginPath(); f.moveTo(x - h * 0.08, 160 - h * 0.8); f.lineTo(x, 160 - h); f.lineTo(x + h * 0.1, 160 - h * 0.65); f.fill(); } }
    else { for (let x = 0; x < 1920; x += 16 + r() * 22) { const h = 45 + r() * 50, rr2 = 16 + r() * 14; f.fillStyle = col; f.fillRect(x - 2, 160 - h, 4, h); f.beginPath(); f.arc(x, 160 - h, rr2, 0, Math.PI * 2); f.arc(x - rr2 * 0.7, 160 - h + rr2 * 0.5, rr2 * 0.7, 0, Math.PI * 2); f.arc(x + rr2 * 0.7, 160 - h + rr2 * 0.5, rr2 * 0.7, 0, Math.PI * 2); f.fill();
        f.fillStyle = hi; f.beginPath(); f.arc(x - rr2 * 0.3, 160 - h - rr2 * 0.35, rr2 * 0.45, 0, Math.PI * 2); f.fill(); } }
    f.fillStyle = col; f.fillRect(0, 150, 1920, 10);
    const g = f.createLinearGradient(0, 40, 0, 160); g.addColorStop(0, _gfxRgb(th.bot, 0.25)); g.addColorStop(1, _gfxRgb(th.bot, 0.05)); // halki dhundh = door lagta hai
    f.globalCompositeOperation = 'source-atop'; f.fillStyle = g; f.fillRect(0, 0, 1920, 160);
  });
  _gStrip.set(key, c); return c;
}
const _drawStrip = (img, par, y, cx) => { const o = ((cx * par) % 1920 + 1920) % 1920; ctx.drawImage(img, -o, y); if (1920 - o < W) ctx.drawImage(img, 1920 - o, y); };
// parat 2: baadal ke baad, purane pahaadon se pehle (hills ki pehli call par)
let gFarTodo = null;
{ const base = drawBackground; drawBackground = function (th, cx) { gFarTodo = { th, cx }; try { base(th, cx); } finally { gFarTodo = null; } }; }
{ const base = hills; hills = function (...a) {
  const c = gFarTodo; gFarTodo = null;
  if (c && GFX.on) { const img = gfxFarStrip(c.th); if (img) _drawStrip(img, 0.05, 0, c.cx); }
  base(...a);
}; }
// parat 4: ped-pankti, paas ke pedon (drawScenery) se theek pehle
{ const base = drawScenery; drawScenery = function (th, cx) {
  if (GFX.on) { const img = gfxTreeStrip(th); if (img) _drawStrip(img, 0.4, 262, cx); }
  base(th, cx);
}; }
// parat 6: sabse aage dhundhle patte (sirf kono mein, neeche; khel ko dhakte nahi)
const gFront = _gfxSpr(260, 140, (f) => {
  if ('filter' in f) f.filter = 'blur(4px)';
  f.fillStyle = 'rgba(18,60,30,0.95)';
  for (let k = 0; k < 9; k++) { const a = -2.6 + k * 0.32, x0 = 130, len = 90 + (k % 3) * 25;
    f.beginPath(); f.moveTo(x0, 150); f.quadraticCurveTo(x0 + Math.cos(a) * len * 0.5 - 8, 150 - len * 0.6, x0 + Math.cos(a) * len, 150 - Math.abs(Math.sin(a)) * len);
    f.quadraticCurveTo(x0 + Math.cos(a) * len * 0.5 + 10, 150 - len * 0.5, x0 + 6, 150); f.fill(); }
});
{ const base = drawLighting; drawLighting = function (th) {
  if (GFX.on && state !== 'title' && !th.cave && !th.water && !th.moon && !th.embers && !th.city && !th.desert && !th.dunes && !th.snow && !th.candy) {
    ctx.save(); ctx.globalAlpha = 0.7;
    for (let i = 0; i < 3; i++) { const x = ((i * 1150 - cam.x * 1.3) % 3450 + 3450) % 3450 - 260; if (x > -260 && x < W) ctx.drawImage(gFront, x, H - 92 + (i % 2) * 10); }
    ctx.restore();
  }
  base(th);
}; }
