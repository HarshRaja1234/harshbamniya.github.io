// Tikku Run - HD graphics parat (gfx.js, plus.js ke baad load hoti hai).
// Kirdaar, dushman aur boss ko asli jaisa dikhata hai: upar se roshni, kinaaron par chamak (rim light),
// neeche ki taraf gehri parchhai, bal/khaal ki halki banawat, aur mulayam zameen ki parchhai.
// Peeche ka aasmaan: suraj ki chamak, roshni ki kirnein, door ki dhundh, aur halka rang-sudhaar (color grade).
// Game ka khel (physics, level) bilkul nahi badalta - sirf dikhawa.
// index.html?gfx=0 = purani graphics (tulna ke liye). Dheema phone ho to apne aap halki ho jaati hai.
// tasveer lao; net atka to khud dobara maango (1.5s, 3s, 6s ... 30s), aur net wapas aate hi turant
const PIC_WAIT = new Set();
function loadPic(d, src) {
  if (d.img) return d.img;
  const im = d.img = new Image(); let n = 0, tm = 0;
  const go = () => { clearTimeout(tm); im.src = n ? src + '?r=' + n : src; };
  im.onload = () => { d.ok = true; d.bad = false; PIC_WAIT.delete(go); };
  im.onerror = () => { d.bad = true; n++; PIC_WAIT.add(go); tm = setTimeout(go, Math.min(30000, 750 * 2 ** n)); };
  go(); return im;
}
window.addEventListener('online', () => { for (const go of [...PIC_WAIT]) go(); });
const GFX = { anime: !/[?&]anime=0/.test(location.search), on: !/[?&]gfx=0/.test(location.search), lite: false, cost: 0, n: 0, tot: 0, fr: 0 };
// ek baar bana kar rakhi tasveerein (pahaad, ped, patthar, naam...): phone ka graphics engine dobara chalu ho (app peeche gayi, memory kam)
// to ye kharab ho jaati hain, aur inhe screen par lagate hi baaki sab mit jaata hai. Ilaaj: sab dobara banao.
// (inhe willReadFrequently se aam memory mein mat rakhna: naap kar dekha, FPS 60 se 28 ho jaata hai)
const GFX_REDO = new Set(); // har badi tasveer ko dobara banane wala kaam
function gfxRedo() { for (const f of GFX_REDO) try { f(); } catch (e) { /* agli baar */ } }
{ // Android engine ko tab band karta hai jab app peeche ho: wapas aate hi dobara banao (engine ko uthne mein samay lagta hai, isliye 3 baar).
  let away = 0, tms = [];
  const redo = () => { tms.forEach(clearTimeout); tms = [0, 700, 2500].map(ms => setTimeout(gfxRedo, ms)); };
  // game khula ho tab engine gire: 2D canvas khabar nahi deta, 1px ka WebGL canvas deta hai
  try {
    const w = document.createElement('canvas'); w.width = w.height = 1;
    w.addEventListener('webglcontextlost', e => { e.preventDefault(); redo(); }); w.addEventListener('webglcontextrestored', redo);
    window._gfxGuard = w.getContext('webgl', { antialias: false, depth: false });
  } catch (e) { /* WebGL nahi: wapas aane wala tareeka hi */ }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { away = performance.now(); return; }
    if (performance.now() - away < 2000) return;
    redo();
  });
}
const _gfxCanvas = () => { const c = document.createElement('canvas'); c.width = c.height = 2; return [c, c.getContext('2d')]; };
const [gOlC, gOlX] = _gfxCanvas(), [gBgC, gBgX] = _gfxCanvas(), [gSpC, gSpX] = _gfxCanvas(), [gMkC, gMkX] = _gfxCanvas(), [gEdC, gEdX] = _gfxCanvas();
const GFX_BLUR = 'filter' in gSpX;

// bal / khaal ki banawat: chhote tirchhe resho wala 64x64 tukda (ek baar banta hai)
let gFurPat = null;
const gFurMake = () => {
const gFurC = document.createElement('canvas'); gFurC.width = gFurC.height = 64;
{ const f = gFurC.getContext('2d'); f.fillStyle = '#808080'; f.fillRect(0, 0, 64, 64);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    const x = r() * 64, y = r() * 64, a = 1.2 + r() * 0.5, l = 2 + r() * 3.5;
    f.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.5)'; f.lineWidth = 0.7;
    f.beginPath(); f.moveTo(x, y); f.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); f.stroke();
  }
}
gFurPat = gSpX.createPattern(gFurC, 'repeat'); };
gFurMake(); GFX_REDO.add(gFurMake);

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
  const sp = GFX.spr && SPR[opts.kind || 'fox']; // GFX.on dheeme phone par band hota hai: tasveer phir bhi nayi hi rahe
  if (sp && sp.ok) return heroSpr(cx, by, facing, anim, opts, sp); // asli tasveer wala kirdaar
  const hd = GFX.on && GFX.hd && HD[opts.kind || 'fox'];
  const pose = GFX.on && !hd ? gfxPose(opts, anim) : null;
  gfxLit(() => hd ? heroHD(cx, by, facing, anim, opts) : pose ? gfxPosedHero(base, cx, by, facing, anim, opts, pose) : base(cx, by, facing, anim, opts), cx - 34 * k, by - 50 * k, 68 * k, 56 * k, 1.4);
  if (GFX.on && GFX.anime && !hd) gfxAnimeEye(cx, by, facing, anim, opts, pose);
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
  if (!b || b.gone || (GFX.lite && typeof bossSprReady === 'function' && bossSprReady(b))) return base(); // dheema phone: tasveer par alag roshni nahi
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
    ctx.setTransform(window.T3R || 1, 0, 0, window.T3R || 1, 0, 0);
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
    ctx.setTransform(window.T3R || 1, 0, 0, window.T3R || 1, 0, 0);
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
const _texMake = () => ({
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
});
const gTex = _texMake(); GFX_REDO.add(() => Object.assign(gTex, _texMake()));
function _gfxSpr(w, h, draw) { const c = document.createElement('canvas'), f = () => { c.width = w; c.height = h; draw(c.getContext('2d'), w, h); }; f(); GFX_REDO.add(f); return c; }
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
    } else if (t === 'B') continue; // khandhar ka patthar duniya.js khud banata hai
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
{ const base = drawPortal; drawPortal = function () { base(); if (GFX.on && portal) gfxGlow(portal.x + 16, portal.y + 24, 52, 'rgba(255,190,90,0.55)', 0.6 + 0.2 * Math.sin(frame * 0.08)); }; }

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
const _causMake = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const f = c.getContext('2d'); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  f.strokeStyle = 'rgba(255,255,255,0.9)'; f.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) { const x = r() * 128, y = r() * 128, rr2 = 8 + r() * 14; f.beginPath();
    for (let a = 0; a <= 6.3; a += 0.5) { const q = rr2 * (0.8 + 0.3 * Math.sin(a * 3 + i)); f.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } f.stroke(); }
  return gSpX.createPattern(c, 'repeat'); };
let gCaus = _causMake(); GFX_REDO.add(() => { gCaus = _causMake(); });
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

// ================= NAYE KIRDAAR (aapki banayi tasveeron ke hisaab se) =================
// Tikku, Bholu, Chiku, Mithu, Kachhua, Bolt-u: rooyedaar kinare, badi anime aankh, jode wale pair, lehrata scarf.
// ?hd=0 = purane kirdaar. Bunty / Gubbu abhi purane (unki tasveer aane par).
GFX.hd = !/[?&]hd=0/.test(location.search);
const _E = (x, y, rx, ry, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, r || 0, 0, Math.PI * 2); ctx.fill(); };
function _fuzz(x, y, rx, ry, n, a, rot = 0) { // kinare par chhote baal
  const c = Math.cos(rot), s = Math.sin(rot); ctx.beginPath();
  for (let i = 0; i < n; i++) { const t = Math.PI * 2 * i / n, k = i % 2 ? 1 + a : 1, px = Math.cos(t) * rx * k, py = Math.sin(t) * ry * k; ctx.lineTo(x + px * c - py * s, y + px * s + py * c); }
  ctx.closePath();
}
function hdEye(x, y, s, iris, o, brow) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
  if (o.dead) { ctx.strokeStyle = '#2a1a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-1.8, -1.8); ctx.lineTo(1.8, 1.8); ctx.moveTo(1.8, -1.8); ctx.lineTo(-1.8, 1.8); ctx.stroke(); ctx.restore(); return; }
  if ((frame % 200) < 6) { ctx.strokeStyle = '#2a1414'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, -0.8, 2.4, 0.25, Math.PI - 0.25); ctx.stroke(); }
  else {
    _E(0, 0, 2.5, 3.2, 0, '#ffffff');
    const g = ctx.createLinearGradient(0, -2.6, 0, 2.6); g.addColorStop(0, '#1a0a06'); g.addColorStop(0.5, iris); g.addColorStop(1, _gfxShadeCol(iris, 80));
    _E(0.7, 0.2, 1.85, 2.6, 0, g); _E(0.9, 0.35, 0.95, 1.45, 0, '#0a0404');
    _E(1.35, -1.1, 0.75, 0.75, 0, '#fff'); _E(0.15, 1.35, 0.38, 0.38, 0, '#fff');
    ctx.strokeStyle = '#1a0c10'; ctx.lineWidth = 0.95; ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 3.3, 0, Math.PI * 1.05, Math.PI * 1.98); ctx.stroke();
  }
  if (brow) { ctx.strokeStyle = brow; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0.6, 0.8, 5.2, -2.25, -1.15); ctx.stroke(); }
  ctx.restore();
}
function hdLeg(hx, hy, a1, a2, up, low, w, ft, L = 4.7) {
  const kx = hx + Math.sin(a1) * L, ky = hy + Math.cos(a1) * L, fx = kx + Math.sin(a1 - a2) * L, fy = ky + Math.cos(a1 - a2) * L;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (ft === 'bird') {
    _E(hx, hy - 0.5, 2.6, 2.4, 0, up);
    ctx.strokeStyle = low; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(hx, hy + 1); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(fx - 1.8, fy); ctx.lineTo(fx + 3.2, fy - 0.2); ctx.moveTo(fx, fy); ctx.lineTo(fx + 2.6, fy + 0.7); ctx.stroke();
    ctx.fillStyle = '#3a2418'; for (const [x, y] of [[3.6, -0.2], [3, 0.8], [-2.2, 0]]) { ctx.beginPath(); ctx.arc(fx + x, fy + y, 0.45, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  ctx.strokeStyle = up; ctx.lineWidth = w + 1.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.stroke();
  ctx.strokeStyle = low; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
  _E(fx + 1.4, fy - 0.4, w * 0.8, w * 0.5, 0, low);
  if (ft === 'turtle') for (const x of [2.2, 3.4, 4.4]) _E(fx + x, fy + 0.1, 0.65, 0.55, 0, '#f6e7c4');
}
function hdArm(sx, sy, ang, col, paw, w = 2.4, L = 5.5) {
  const ex = sx + Math.sin(ang) * L, ey = sy + Math.cos(ang) * L;
  ctx.strokeStyle = col; ctx.lineWidth = w * 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  _E(ex, ey, w * 1.05, w * 1.05, 0, paw);
}
const _armAng = (o, an) => o.shoot ? 1.45 : o.running ? Math.sin(an + Math.PI) * 0.7 + 0.2 : o.air ? -0.6 : 0.2;
function hdEar(x, y, ew, r, col, tip, inner, h, w = 7) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(r + ew * 0.03);
  ctx.beginPath(); ctx.moveTo(-w / 2, 2); ctx.quadraticCurveTo(-w * 0.4, -h * 0.55, 0, -h); ctx.quadraticCurveTo(w * 0.4, -h * 0.55, w / 2, 2); ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = tip; ctx.fillRect(-w, -h - 1, w * 2, h * 0.4); ctx.restore();
  if (inner) { ctx.beginPath(); ctx.moveTo(-w * 0.26, 1); ctx.quadraticCurveTo(-w * 0.22, -h * 0.4, 0, -h * 0.6); ctx.quadraticCurveTo(w * 0.22, -h * 0.4, w * 0.26, 1); ctx.fillStyle = inner; ctx.fill(); }
  ctx.restore();
}
function hdScarfEnds(nx, ny, col, o, t) { // peeche lehrate do sire
  const run = o.running || o.air, fl = run ? 3.5 : 1.8, fs = run ? 0.45 : 0.22, dk = _gfxShadeCol(col, -40);
  for (const [k, c] of [[1, dk], [0, col]]) {
    const x0 = nx - 4, y0 = ny + 1.6 + k * 2, w1 = Math.sin(t * fs + k * 1.3) * fl, w2 = Math.sin(t * fs + k * 1.3 + 1.6) * fl, len = 17 - k * 2.5;
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x0, y0 - 1.8);
    ctx.quadraticCurveTo(x0 - len * 0.5, y0 - 2.8 + w1 * 0.6, x0 - len, y0 - 3.4 + w2 - k * 1.5);
    ctx.lineTo(x0 - len + 2, y0 - 0.6 + w2 - k * 1.5); ctx.lineTo(x0 - len + 0.4, y0 + 2 + w2 - k * 1.5);
    ctx.quadraticCurveTo(x0 - len * 0.5, y0 + 2.4 + w1 * 0.6, x0, y0 + 2); ctx.fill();
  }
}
function hdScarfBand(nx, ny, wid, col) { // gale mein lipta mota patta
  ny += 1.6; wid += 2; const dk = _gfxShadeCol(col, -40), g = ctx.createLinearGradient(0, ny - 2.6, 0, ny + 2.6);
  g.addColorStop(0, _gfxShadeCol(col, 35)); g.addColorStop(1, dk);
  ctx.fillStyle = g; rr(nx - wid / 2, ny - 2.8, wid, 5.6, 2.8); ctx.fill();
  ctx.strokeStyle = dk; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(nx - wid / 2 + 1.5, ny + 0.4); ctx.quadraticCurveTo(nx, ny + 1.6, nx + wid / 2 - 1.5, ny); ctx.stroke();
}
function _smile(x, y, w, tongue) { // khula muskurata munh
  ctx.fillStyle = '#7a1f1f'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - w * 0.45, y + 3.2, x - w, y + 1.2); ctx.quadraticCurveTo(x - w * 0.45, y + 0.9, x, y); ctx.fill();
  if (tongue) _E(x - w * 0.5, y + 1.9, w * 0.26, 0.75, 0, '#ff8a8a');
}
const FOX_O = '#f5841f', FOX_C = '#fff1dc', FOX_B = '#5b2c12';
const HD = {
  fox: {
    leg: (hx, a, bk) => hdLeg(hx, -9.5, a[0], a[1], bk ? '#d06a12' : FOX_O, bk ? '#40200c' : FOX_B, 3.4, 'paw'),
    back: (o, t, an, sc) => {
      hdScarfEnds(4, -17.5, sc, o, t);
      const wag = o.running ? Math.sin(t * 0.4) * 0.3 : Math.sin(t * 0.15) * 0.2;
      ctx.save(); ctx.translate(-6, -11); ctx.rotate(0.4 + wag - (o.air ? 0.3 : 0) + (o.vy || 0) * 0.02);
      _fuzz(-11, 0, 12, 6.6, 26, 0.12); ctx.fillStyle = FOX_O; ctx.fill();
      ctx.save(); ctx.clip(); _fuzz(-22, 0, 7, 8, 16, 0.16); ctx.fillStyle = FOX_C; ctx.fill(); ctx.restore();
      ctx.restore();
    },
    body: (o, t, an, sc) => {
      _fuzz(0, -12.5, 8, 8.8, 22, 0.07); ctx.fillStyle = FOX_O; ctx.fill();
      ctx.save(); ctx.clip(); _fuzz(5.5, -13, 4.6, 7.5, 18, 0.12); ctx.fillStyle = FOX_C; ctx.fill(); ctx.restore();
      hdArm(3, -14, _armAng(o, an), FOX_O, FOX_B, 2.1, 5.5);
      hdScarfBand(3, -18, 12, sc);
    },
    head: (o, t, ew) => {
      hdEar(-0.5, -30.5, ew, -0.28, '#d06a12', '#40200c', '#e8a088', 12);
      hdEar(6, -32, ew, 0.1, FOX_O, FOX_B, '#ffc8b0', 12.5);
      _fuzz(3, -25, 9, 8.6, 28, 0.06); ctx.fillStyle = FOX_O; ctx.fill();
      _fuzz(-2.5, -21.5, 4.5, 3.4, 12, 0.32, 0.3); ctx.fill(); // gaal ke baal
      ctx.beginPath(); ctx.moveTo(8, -29); ctx.quadraticCurveTo(13, -26.5, 16, -23.8); ctx.quadraticCurveTo(15, -21, 9, -19.5); ctx.closePath(); ctx.fill(); // thoothni
      ctx.fillStyle = FOX_C; ctx.beginPath(); ctx.moveTo(1, -22); ctx.quadraticCurveTo(8, -24.6, 15.6, -23.2); ctx.quadraticCurveTo(13, -18.3, 6, -17.5); ctx.quadraticCurveTo(1.5, -18, 1, -22); ctx.fill();
      _E(15.6, -23.9, 1.75, 1.4, 0, '#3a1a0c'); _E(15.9, -24.4, 0.6, 0.35, 0, 'rgba(255,255,255,0.75)');
      _smile(14.4, -21.9, 5.4, true);
      hdEye(8.3, -27.2, 1.08, '#8a4a10', o, FOX_B);
    },
  },
  panda: {
    leg: (hx, a, bk) => hdLeg(hx, -9.5, a[0], a[1], bk ? '#0a0a0a' : '#1c1c1c', bk ? '#0a0a0a' : '#1c1c1c', 4, 'paw'),
    back: (o, t, an, sc) => { hdScarfEnds(3.5, -17.5, sc, o, t); _fuzz(-9, -10, 3.4, 3.4, 12, 0.2); ctx.fillStyle = '#151515'; ctx.fill(); },
    body: (o, t, an, sc) => {
      _fuzz(0, -12.5, 9.2, 9.4, 24, 0.06); ctx.fillStyle = '#f7f5f2'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#1c1c1c'; ctx.beginPath(); ctx.ellipse(-1, -20, 11, 4.6, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-11, -7, 22, 8); ctx.restore();
      hdArm(3, -15, _armAng(o, an), '#1c1c1c', '#1c1c1c', 2.8, 6);
      hdScarfBand(3, -18.5, 13, sc);
    },
    head: (o, t, ew) => {
      _E(-2.5, -32.5, 3.9, 3.9, 0, '#151515'); _E(-2.3, -32.3, 2, 2, 0, '#e89a9a'); _E(8.8, -34, 3.6, 3.6, 0, '#1c1c1c');
      _fuzz(3.5, -25, 9.6, 9, 30, 0.05); ctx.fillStyle = '#f7f5f2'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -33); ctx.lineTo(1.8, -36.8); ctx.lineTo(3.5, -33.6); ctx.lineTo(5.6, -36.2); ctx.lineTo(6.4, -33); ctx.fill(); // sar ke baal
      _E(9.2, -25.6, 3.7, 4.8, 0.45, '#1c1c1c'); // aankh ka kaala ghera
      _E(12.8, -21.6, 4, 3, 0, '#ffffff'); _E(15.8, -22.9, 1.5, 1.15, 0, '#151515');
      _smile(14.8, -20.6, 4.6, true);
      hdEye(9.5, -25.9, 0.95, '#6a3a1a', o, '#151515');
    },
  },
  owl: {
    leg: (hx, a, bk) => hdLeg(hx * 0.8, -6, a[0] * 0.7, a[1] * 0.6, bk ? '#6d4430' : '#8a5534', bk ? '#d9822b' : '#f39a2e', 1.6, 'bird', 3.1),
    back: (o, t, an, sc) => {
      hdScarfEnds(3, -18.5, sc, o, t);
      for (const [r, c] of [[-0.5, '#5a3420'], [-0.25, '#6d4430'], [0, '#7b4c34']]) { ctx.save(); ctx.translate(-6, -7); ctx.rotate(r); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -2.5); ctx.quadraticCurveTo(-6, -2, -10, 1); ctx.quadraticCurveTo(-5, 2.5, 0, 2.5); ctx.fill(); ctx.restore(); }
    },
    body: (o, t, an, sc) => {
      _fuzz(0, -13, 9.8, 10.2, 26, 0.08); ctx.fillStyle = '#8a5534'; ctx.fill();
      ctx.save(); ctx.clip(); _fuzz(4.5, -11, 6.5, 8.5, 20, 0.1); ctx.fillStyle = '#f1dcc0'; ctx.fill();
      ctx.strokeStyle = 'rgba(150,100,60,0.55)'; ctx.lineWidth = 0.7; for (const [x, y] of [[3.5, -14], [6.5, -12], [3.5, -10], [6.5, -8], [4.5, -6]]) { ctx.beginPath(); ctx.moveTo(x - 1.2, y - 0.8); ctx.lineTo(x, y); ctx.lineTo(x + 1.2, y - 0.8); ctx.stroke(); }
      ctx.restore();
      const fl = o.glide ? Math.sin(t * 0.6) * 0.6 : Math.sin(t * 0.05) * 0.08;
      ctx.save(); ctx.translate(-2, -17); ctx.rotate(0.35 - fl - (o.glide ? 0.6 : 0));
      _fuzz(0, 7, 5.2, 9.5, 16, 0.06); ctx.fillStyle = '#7a4a2c'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#5a3420'; ctx.fillRect(-6, 10, 12, 8);
      ctx.strokeStyle = 'rgba(40,20,10,0.35)'; ctx.lineWidth = 0.6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 1 + i * 3.5, 4.5, 0.4, Math.PI - 0.4); ctx.stroke(); }
      ctx.restore(); ctx.restore();
      hdScarfBand(3, -19, 14, sc);
    },
    head: (o, t, ew) => {
      ctx.fillStyle = '#7a4a2c';
      ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(-6 + ew * 0.4, -40); ctx.lineTo(-3, -36.5); ctx.lineTo(-2.2, -40.5 + ew * 0.3); ctx.lineTo(1, -32); ctx.fill();
      ctx.beginPath(); ctx.moveTo(7, -33); ctx.lineTo(9 + ew * 0.4, -41); ctx.lineTo(10.2, -37.5); ctx.lineTo(12.6, -39.5); ctx.lineTo(12, -30); ctx.fill();
      _fuzz(3, -26, 10, 9.2, 30, 0.07); ctx.fillStyle = '#8a5534'; ctx.fill();
      _fuzz(8, -25, 6.8, 7.2, 22, 0.06); ctx.fillStyle = '#f6e3c8'; ctx.fill(); // chehre ki thali
      hdEye(8.4, -26.2, 1.3, '#f0a020', o, '#5a3420');
      ctx.fillStyle = '#f39a2e'; ctx.beginPath(); ctx.moveTo(12.6, -24.6); ctx.quadraticCurveTo(16.6, -23.6, 15, -19.6); ctx.quadraticCurveTo(13.6, -21, 12.4, -21); ctx.closePath(); ctx.fill();
    },
  },
  tota: {
    leg: (hx, a, bk) => hdLeg(hx * 0.8, -6.5, a[0] * 0.7, a[1] * 0.6, bk ? '#3f9a22' : '#5cc22a', bk ? '#d9822b' : '#f39a2e', 1.6, 'bird', 3.3),
    back: (o, t, an, sc) => {
      hdScarfEnds(3, -18.5, sc, o, t);
      const sw = Math.sin(t * 0.2) * 0.1 + (o.air ? 0.2 : 0);
      for (const [r, c, L] of [[-0.62, '#9ad83a', 14], [-0.48, '#1f6fd0', 17], [-0.34, '#e8261c', 19]]) {
        ctx.save(); ctx.translate(-5, -9); ctx.rotate(r + sw); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -1.8); ctx.quadraticCurveTo(-L * 0.6, -2.7, -L, 0); ctx.quadraticCurveTo(-L * 0.6, 2.7, 0, 1.8); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(-L + 1.5, 0); ctx.stroke(); ctx.restore();
      }
    },
    body: (o, t, an, sc) => {
      _fuzz(0, -12.5, 8.6, 9.6, 26, 0.08); ctx.fillStyle = '#5cc22a'; ctx.fill();
      ctx.save(); ctx.clip(); _fuzz(4, -10, 5, 7.5, 18, 0.1); ctx.fillStyle = '#b5e04a'; ctx.fill(); ctx.restore();
      const flap = o.flap, fl = flap ? Math.sin(t * 1.1) * 0.9 : o.glide ? Math.sin(t * 0.6) * 0.6 : Math.sin(t * 0.05) * 0.08;
      ctx.save(); ctx.translate(-2, -16.5); ctx.rotate(0.45 - fl - (o.glide || flap ? 0.6 : 0));
      _fuzz(0, 6.5, 5, 10, 16, 0.06); ctx.fillStyle = '#2f9a3a'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#1f6fd0'; ctx.fillRect(-6, 10, 12, 8);
      ctx.strokeStyle = 'rgba(10,40,10,0.35)'; ctx.lineWidth = 0.6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 1 + i * 3.5, 4.3, 0.4, Math.PI - 0.4); ctx.stroke(); }
      ctx.restore(); ctx.restore();
      hdScarfBand(3, -18.5, 13, sc);
    },
    head: (o, t, ew) => {
      ctx.fillStyle = '#5cc22a';
      for (const [bx, tx, ty] of [[-2, -7, -39], [0.5, -3, -41.5], [3, 1.5, -40]]) { ctx.beginPath(); ctx.moveTo(bx - 2.5, -31); ctx.quadraticCurveTo(tx - 1 + ew * 0.3, ty + 3, tx + ew * 0.4, ty); ctx.quadraticCurveTo(tx + 2, ty + 4, bx + 2.5, -31); ctx.fill(); }
      _fuzz(3.5, -25.5, 8.8, 8.6, 28, 0.07); ctx.fill();
      _E(6.5, -21.5, 4.2, 3.4, 0, '#f2e23a');
      ctx.fillStyle = '#e8261c'; ctx.beginPath(); ctx.moveTo(10.5, -29); ctx.quadraticCurveTo(18.5, -29, 17.5, -19.5); ctx.quadraticCurveTo(15.5, -22.5, 12.5, -22); ctx.quadraticCurveTo(10, -22.5, 10, -25); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b3160f'; ctx.beginPath(); ctx.moveTo(11, -22); ctx.quadraticCurveTo(13.5, -20.5, 14.5, -18.5); ctx.lineTo(11, -19.5); ctx.fill();
      _E(13.5, -27, 2, 0.8, -0.3, 'rgba(255,255,255,0.55)');
      hdEye(7.3, -27, 1, '#6a3a10', o, '#2a5a12');
    },
  },
  turtle: {
    leg: (hx, a, bk) => hdLeg(hx, -8.5, a[0], a[1], bk ? '#7fb52a' : '#9bd13a', bk ? '#7fb52a' : '#9bd13a', 4.4, 'turtle', 4.3),
    back: (o, t, an, sc) => { hdScarfEnds(4, -18.5, sc, o, t); ctx.fillStyle = '#9bd13a'; ctx.beginPath(); ctx.moveTo(-7, -8); ctx.quadraticCurveTo(-12, -6, -15, -3.5); ctx.quadraticCurveTo(-11, -4, -7, -4.5); ctx.fill(); },
    body: (o, t, an, sc) => {
      _E(1, -12.5, 7.5, 9, 0, '#9bd13a');
      const on = o.shell !== false, sh = on ? '#2f7a2a' : '#8d6e63', ln = on ? '#8fcf3a' : '#5d4037';
      ctx.save(); ctx.beginPath(); ctx.ellipse(-3.5, -13, 9, 11, -0.1, 0, Math.PI * 2); ctx.fillStyle = sh; ctx.fill(); ctx.clip();
      ctx.strokeStyle = ln; ctx.lineWidth = 0.9;
      for (const [x, y] of [[-4, -14], [-9, -8.5], [-9, -19.5], [1, -8.5], [1, -19.5], [-4, -3], [-4, -25], [-14, -14]]) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; ctx.lineTo(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6); } ctx.closePath(); ctx.stroke(); }
      if (on) _E(-6, -19, 3, 1.6, -0.5, 'rgba(255,255,255,0.22)');
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.ellipse(4.5, -12, 4.8, 8.5, 0.08, 0, Math.PI * 2); ctx.fillStyle = '#f6c63a'; ctx.fill(); ctx.clip();
      ctx.strokeStyle = '#d99a1e'; ctx.lineWidth = 0.8; for (const y of [-16, -12.5, -9, -5.5]) { ctx.beginPath(); ctx.moveTo(-1, y); ctx.quadraticCurveTo(4.5, y + 1, 10, y); ctx.stroke(); }
      ctx.restore();
      hdArm(5, -14, _armAng(o, an), '#9bd13a', '#9bd13a', 2.3, 5.5);
      hdScarfBand(4, -19, 12, sc);
    },
    head: (o, t, ew) => {
      _E(6, -26.5, 9.5, 9, 0, '#a4d83c');
      ctx.fillStyle = '#6aa82a'; for (const [x, y, r] of [[1, -31, 1.6], [4.5, -33.6, 1.3], [-1.5, -27, 1.2], [0, -23.5, 1], [8.5, -34, 1.1], [-2.2, -31.5, 0.9]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      _E(13.4, -23.6, 3, 2.6, 0, '#a4d83c'); _E(15.4, -24.6, 0.45, 0.45, 0, '#4a7a1a');
      _smile(14.6, -21.6, 5.8, true);
      hdEye(9.6, -27.6, 1.15, '#7a4a12', o, '#2a4a10');
    },
  },
  robot: {
    leg: (hx, a, bk) => {
      const fx = hx + Math.sin(a[0] * 0.8) * 5, fy = -2.2 - Math.max(0, a[1] - 0.3) * 1.6, hy = -6;
      ctx.strokeStyle = bk ? '#6f7a86' : '#a2adb8'; ctx.lineWidth = 1.2;
      for (let i = 0; i <= 4; i++) { const k = i / 4; ctx.beginPath(); ctx.ellipse(hx + (fx - hx) * k, hy + (fy - hy) * k, 2.1, 0.7, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = bk ? '#6a7480' : '#aab4be'; rr(fx - 3, fy - 1.2, 7.6, 3.3, 1.7); ctx.fill();
      ctx.fillStyle = '#4a5260'; rr(fx - 3, fy + 1.3, 7.6, 1.2, 0.6); ctx.fill();
    },
    back: (o) => {
      if (o.flap) { const g = ctx.createLinearGradient(0, -4, 0, 16); g.addColorStop(0, '#fff59d'); g.addColorStop(0.4, '#ff9800'); g.addColorStop(1, 'rgba(255,87,34,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-5, -5); ctx.quadraticCurveTo(0, 18 + Math.sin(frame) * 3, 5, -5); ctx.fill(); }
      _E(-3.5, -12, 2.3, 3, 0, '#3e4756');
    },
    body: (o, t, an, sc) => {
      const g = ctx.createLinearGradient(-8, 0, 8, 0); g.addColorStop(0, '#4e6078'); g.addColorStop(1, '#7088a2');
      ctx.fillStyle = g; rr(-7.5, -19.5, 15, 14, 3.5); ctx.fill();
      ctx.fillStyle = sc; rr(-7.8, -20.5, 15.6, 3.4, 1.6); ctx.fill();
      for (const [x, c] of [[-2.2, '#ffca28'], [1.6, '#55d455'], [5.2, '#ef4444']]) { _E(x, -12, 1.75, 1.75, 0, '#9aa6b2'); _E(x, -12, 1.25, 1.25, 0, c); _E(x - 0.4, -12.5, 0.4, 0.4, 0, 'rgba(255,255,255,0.8)'); }
      _E(-1, -15.5, 2.8, 2.8, 0, '#5f7590');
      hdArm(-1, -15, _armAng(o, an), '#c5ccd4', '#3e4756', 2, 5);
    },
    head: (o) => {
      ctx.fillStyle = '#3a4250'; rr(-2.5, -22.5, 5, 2.5, 0.5); ctx.fill();
      const g = ctx.createLinearGradient(0, -36, 0, -21); g.addColorStop(0, '#6a82a0'); g.addColorStop(1, '#4a5c74');
      ctx.save(); rr(-9, -36.5, 19.5, 15, 4); ctx.fillStyle = g; ctx.fill(); ctx.clip(); ctx.fillStyle = '#b8c2cc'; ctx.fillRect(-10, -37, 22, 3.6); ctx.restore();
      ctx.fillStyle = '#c5ccd4'; rr(2.6, -35, 8.2, 12.6, 3); ctx.fill();
      ctx.fillStyle = '#0d1622'; rr(3.8, -33.6, 6.4, 10, 2.4); ctx.fill();
      const col = o.shoot ? '#ff5252' : '#4fe6ff';
      if (o.dead) { ctx.fillStyle = col; ctx.fillRect(4.8, -29, 2, 1.2); ctx.fillRect(8, -29, 1.6, 1.2); }
      else if ((frame % 200) < 6 || o.shoot) { ctx.fillStyle = col; ctx.fillRect(4.6, -29, 2.4, 1.8); ctx.fillRect(7.9, -29, 1.8, 1.8); }
      else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; _E(7, -28.5, 3.6, 4, 0, o.shoot ? 'rgba(255,80,80,0.25)' : 'rgba(79,230,255,0.25)'); ctx.restore();
        _E(5.9, -28.5, 1.15, 1.9, 0, col); _E(8.8, -28.5, 0.85, 1.8, 0, col); _E(5.6, -29.4, 0.4, 0.5, 0, 'rgba(255,255,255,0.85)'); }
      _E(-3, -28.8, 3.4, 3.4, 0, '#b8c2cc'); _E(-3, -28.8, 2.3, 2.3, 0, '#4e6078');
      ctx.fillStyle = '#c5ccd4'; for (const [x, y] of [[-7.4, -33.5], [-7.4, -23.6], [1.2, -33.5], [1.2, -23.6]]) { ctx.beginPath(); ctx.arc(x, y, 0.5, 0, Math.PI * 2); ctx.fill(); }
      _E(0.5, -37, 2.2, 1.3, 0, '#4e6078');
      ctx.strokeStyle = '#9aa6b2'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0.5, -37.5); ctx.lineTo(0.5, -42); ctx.stroke();
      _E(0.5, -43.6, 2.4, 2.4, 0, frame % 40 < 20 ? '#ff4040' : '#c01818'); _E(-0.3, -44.4, 0.7, 0.6, 0, 'rgba(255,255,255,0.8)');
    },
  },
};
function heroHD(cx, by, facing, anim, o) {
  const kind = o.kind || 'fox', t = frame, D = HD[kind];
  const ps = gfxPose({ ...o, kind: 'fox' }, anim) || { l1: [0.1, 0.12], l2: [-0.1, 0.12], lean: 0 };
  const ew = Math.sin(t * 0.25) * (o.running || o.air ? 1.5 : 0.5);
  const bob = o.running ? -Math.abs(Math.sin(anim)) * 2 : Math.sin(t * 0.06) * 0.6;
  const sc = o.fire ? '#ff5722' : (o.scarf || '#2e9d5b');
  ctx.save(); ctx.translate(cx, by); ctx.rotate(ps.lean * facing); ctx.scale(facing * (o.sx || 1), o.sy || 1);
  if (o.rot) ctx.rotate(o.rot);
  if (o.ghost) ctx.globalAlpha *= 0.4;
  if (o.star) { ctx.fillStyle = `hsla(${(t * 8) % 360},100%,60%,0.45)`; ctx.beginPath(); ctx.arc(0, -18, 24, 0, Math.PI * 2); ctx.fill(); }
  D.leg(-2.6, ps.l2, true);
  ctx.save(); ctx.translate(0, bob);
  if (o.wing) { const fl = o.glide ? Math.sin(t * 0.6) * 0.5 : Math.sin(t * 0.08) * 0.15; drawWing(-4, -19, 12, -2.3 - fl); }
  D.back(o, t, anim, sc);
  ctx.restore();
  D.leg(2.6, ps.l1, false);
  ctx.save(); ctx.translate(0, bob);
  D.body(o, t, anim, sc);
  const hs = kind === 'robot' ? 1.06 : 1.17; // bada sar (chibi)
  ctx.save(); ctx.translate(3, -18); ctx.scale(hs, hs); ctx.translate(-3, 18); D.head(o, t, ew); ctx.restore();
  if (o.leaf) drawLeafShape(1, -39, 6, -0.3 + Math.sin(t * 0.1) * 0.2);
  if (kind !== 'robot' && typeof P === 'function') { const sk = P().skin; if (sk && kind === save.char) drawSkinOverlay(sk); }
  ctx.restore();
  if (o.shield) {
    const pr = 24 + Math.sin(t * 0.15) * 1.2;
    ctx.fillStyle = 'rgba(128,216,255,0.16)'; ctx.beginPath(); ctx.arc(2, -19, pr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(128,216,255,${0.55 + 0.3 * Math.sin(t * 0.2)})`; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(-8, -31, 5, 2.5, -0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ================= TASVEER WALE KIRDAAR (chars/<kirdaar>.webp, aapki pose sheet se) =================
// frame: [x, y, w, h, naak x, naak y] (3x tasveer)  ·  m = kaunsa frame kab  ·  ?spr=0 = code wale kirdaar
GFX.spr = !/[?&]spr=0/.test(location.search);
const SPR = {
  fox: { src: 'chars/fox3.webp', NX: 0, NY: 0, m: {"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16},
    f: [[0,0,127,159,89.5,153.4],[130,0,142,158,104.5,153.4],[275,0,157,159,119.5,154.4],[435,0,159,159,121.5,153.4],[597,0,151,158,113.5,152.4],[751,0,133,159,95.5,153.4],[887,0,130,158,86.5,153.4],[1020,0,135,155,91.5,152.4],[1158,0,152,151,107.5,149.4],[1313,0,163,151,119.5,151.4],[1479,0,165,155,121.5,153.4],[1647,0,165,153,119.5,151.4],[1815,0,159,153,108.5,148.4],[0,162,140,155,92.5,151.4],[143,162,174,154,125.5,152.4],[320,162,162,157,114.5,153.4],[485,162,134,151,84.5,144.4]] },
  bunny: { src: 'chars/bunny3.webp', NX: 0, NY: 0, m: {"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17},
    f: [[0,0,76,177,48.0,171.2],[79,0,77,176,47.0,171.2],[159,0,77,178,47.0,173.2],[239,0,77,178,48.0,172.2],[319,0,75,176,48.0,170.2],[397,0,75,177,48.0,171.2],[475,0,75,178,41.0,173.2],[553,0,74,173,41.0,171.2],[630,0,75,170,41.0,168.2],[708,0,79,172,41.0,170.2],[790,0,74,175,41.0,173.2],[867,0,86,170,42.0,170.2],[956,0,92,173,42.0,167.2],[1051,0,88,176,42.0,171.2],[1142,0,95,166,48.0,166.2],[1240,0,94,170,48.0,168.2],[1337,0,107,154,51.0,148.2],[1447,0,107,177,47.0,171.2]] },
  panda: { src: 'chars/panda3.webp', NX: 0, NY: 0, m: {"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17},
    f: [[0,0,89,153,46.2,147.3],[92,0,90,153,46.2,147.3],[185,0,91,153,46.2,147.3],[279,0,89,153,46.2,147.3],[371,0,89,153,47.2,146.3],[463,0,89,153,47.2,146.3],[555,0,87,151,38.2,146.3],[645,0,81,150,38.2,146.3],[729,0,82,144,43.2,143.3],[814,0,84,145,44.2,144.3],[901,0,84,147,38.2,146.3],[988,0,96,147,39.2,145.3],[1087,0,101,148,40.2,142.3],[1191,0,97,149,39.2,144.3],[1291,0,98,148,47.2,146.3],[1392,0,100,150,47.2,146.3],[1495,0,111,149,51.2,142.3],[1609,0,105,148,38.2,146.3]] },
  owl: { src: 'chars/owl3.webp', NX: 0, NY: 0, m: {"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17,"fly":[18,19,20,21]},
    f: [[0,0,110,133,58.1,128.8],[113,0,108,134,56.1,129.8],[224,0,108,134,56.1,129.8],[335,0,109,134,57.1,129.8],[447,0,110,134,59.1,128.8],[560,0,110,134,59.1,128.8],[673,0,113,133,57.1,130.8],[789,0,105,134,55.1,130.8],[897,0,99,134,53.1,129.8],[999,0,98,133,50.1,129.8],[1100,0,110,134,56.1,130.8],[1213,0,124,132,62.1,129.8],[1340,0,130,132,65.1,128.8],[1473,0,126,132,63.1,129.8],[1602,0,83,144,50.1,139.8],[1688,0,81,144,50.1,139.8],[1772,0,86,140,52.1,134.8],[1861,0,87,148,58.1,143.8],[0,151,98,133,54.1,128.8],[101,151,83,144,50.1,139.8],[187,151,105,133,57.1,128.8],[295,151,86,141,50.1,136.8]] },
  tota: { src: 'chars/tota3.webp', NX: 0, NY: 0, m: {"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17,"fly":[18,19,20,21]}, notint: 1,
    f: [[0,0,158,146,108.2,144.9],[161,0,161,146,111.2,144.9],[325,0,163,145,112.2,144.9],[491,0,161,146,111.2,144.9],[655,0,159,146,110.2,143.9],[817,0,156,146,107.2,143.9],[976,0,155,146,102.2,146.9],[1134,0,156,146,108.2,145.9],[1293,0,161,146,113.2,144.9],[1457,0,161,146,111.2,145.9],[1621,0,161,146,109.2,146.9],[1785,0,168,144,109.2,145.9],[0,149,168,144,106.2,144.9],[171,149,160,144,100.2,145.9],[334,149,156,157,110.2,155.9],[493,149,158,159,111.2,157.9],[654,149,154,147,112.2,144.9],[811,149,156,161,110.2,159.9],[970,149,152,146,105.2,144.9],[1125,149,156,157,110.2,155.9],[1284,149,151,146,104.2,144.9],[1438,149,155,151,110.2,149.9]] },
  turtle: { src: 'chars/turtle3.webp', NX: 0, NY: 0, m: {"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17}, notint: 1,
    f: [[0,0,91,146,50.2,140.7],[94,0,93,147,52.2,141.7],[190,0,94,147,53.2,141.7],[287,0,93,146,52.2,140.7],[383,0,91,147,50.2,140.7],[477,0,90,147,49.2,140.7],[570,0,97,145,50.2,139.7],[670,0,97,143,50.2,138.7],[770,0,99,139,51.2,135.7],[872,0,100,138,52.2,136.7],[975,0,99,141,52.2,139.7],[1077,0,100,144,52.2,138.7],[1180,0,104,140,51.2,134.7],[1287,0,100,142,50.2,137.7],[1390,0,105,148,52.2,142.7],[1498,0,102,147,50.2,141.7],[1603,0,104,146,51.2,138.7],[1710,0,96,147,52.2,141.7]] },
  robot: { src: 'chars/robot3.webp', NX: 0, NY: 0, m: {"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17},
    f: [[0,0,74,165,36.5,160.0],[77,0,76,165,36.5,160.0],[156,0,76,165,36.5,160.0],[235,0,74,165,36.5,160.0],[312,0,73,166,36.5,161.0],[388,0,73,166,36.5,161.0],[464,0,81,165,37.5,160.0],[548,0,72,163,36.5,159.0],[623,0,76,158,41.5,156.0],[702,0,80,159,42.5,157.0],[785,0,77,162,36.5,160.0],[865,0,93,161,39.5,159.0],[961,0,98,160,40.5,155.0],[1062,0,96,163,40.5,158.0],[1161,0,89,161,39.5,159.0],[1253,0,89,163,38.5,159.0],[1345,0,91,165,35.5,160.0],[1439,0,95,165,36.5,160.0]] },
  gubbu: { src: 'chars/gubbu3.webp', NX: 0, NY: 0, m: {"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17,"fly":[18,19,20,21]}, notint: 1,
    f: [[0,0,69,147,36.5,142.2],[72,0,70,146,36.5,142.2],[145,0,70,146,36.5,142.2],[218,0,69,147,36.5,142.2],[290,0,69,147,36.5,142.2],[362,0,69,147,36.5,142.2],[434,0,74,146,36.5,142.2],[511,0,74,145,36.5,141.2],[588,0,74,141,36.5,138.2],[665,0,74,140,36.5,139.2],[742,0,74,144,36.5,142.2],[819,0,74,145,36.5,141.2],[896,0,75,142,36.5,137.2],[974,0,74,144,36.5,140.2],[1051,0,77,145,39.5,141.2],[1131,0,76,146,38.5,142.2],[1210,0,80,147,37.5,140.2],[1293,0,70,148,38.5,143.2],[1366,0,77,146,39.5,142.2],[1446,0,77,145,39.5,141.2],[1526,0,77,145,39.5,141.2],[1606,0,76,144,38.5,141.2]] },
};
for (const k in SPR) { const d = SPR[k]; d.tint = new Map(); GFX_REDO.add(() => d.tint.clear()); loadPic(d, d.src); }
function _sprTint(d, col) { // hara scarf -> doosra rang (aag wali power, P2 ...)
  if (!col || col === '#2e9d5b' || col[0] !== '#' || d.notint) return d.img;
  if (d.tint.has(col)) return d.tint.get(col);
  let out = d.img;
  try {
    const c = document.createElement('canvas'); c.width = d.img.width; c.height = d.img.height; const x = c.getContext('2d'); x.drawImage(d.img, 0, 0);
    const id = x.getImageData(0, 0, c.width, c.height), p = id.data, n = parseInt(col.slice(1), 16), tr = n >> 16 & 255, tg = n >> 8 & 255, tb = n & 255;
    for (let i = 0; i < p.length; i += 4) { const r = p[i], g = p[i + 1], b = p[i + 2]; if (g > r + 25 && g > b + 10) { const l = g / 150; p[i] = Math.min(255, tr * l); p[i + 1] = Math.min(255, tg * l); p[i + 2] = Math.min(255, tb * l); } }
    x.putImageData(id, 0, 0); out = c;
  } catch (e) { /* file:// par rang nahi badlega */ }
  d.tint.set(col, out); return out;
}
function _sprFrame(o, anim, m) {
  if (o.dead) return m.hurt;
  if (m.fly != null && (o.flap || o.glide)) return m.fly.length ? m.fly[Math.floor(frame / (o.glide ? 9 : 4)) % m.fly.length] : m.fly;
  if (o.air) return (o.vy || 0) < 0 ? m.jump : m.fall;
  if (o.shoot && m.shoot != null) return m.shoot;
  if (o.running) { const ph = ((anim % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return m.run[Math.floor(ph / (Math.PI * 2) * m.run.length) % m.run.length]; }
  return m.idle.length ? m.idle[Math.floor(frame / 8) % m.idle.length] : m.idle;
}
function heroSpr(cx, by, facing, anim, o, d) {
  const t = frame, [fx, fy, fw, fh, nx, ny] = d.f[_sprFrame(o, anim, d.m)];
  const bob = o.running ? -Math.abs(Math.sin(anim)) * 2 : Math.sin(t * 0.06) * 0.5;
  ctx.save(); ctx.translate(cx, by); ctx.rotate((o.running ? 0.05 : 0) * facing); ctx.scale(facing * (o.sx || 1), o.sy || 1);
  if (o.rot) ctx.rotate(o.rot);
  if (o.ghost) ctx.globalAlpha *= 0.4;
  if (o.star) { ctx.fillStyle = `hsla(${(t * 8) % 360},100%,60%,0.45)`; ctx.beginPath(); ctx.arc(0, -20, 26, 0, Math.PI * 2); ctx.fill(); }
  if (o.wing) { const fl = o.glide ? Math.sin(t * 0.6) * 0.5 : Math.sin(t * 0.08) * 0.15; drawWing(-4, -22, 12, -2.3 - fl); }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (o.kind === 'robot' && o.flap) { const g = ctx.createLinearGradient(0, -4, 0, 16); g.addColorStop(0, '#fff59d'); g.addColorStop(0.4, '#ff9800'); g.addColorStop(1, 'rgba(255,87,34,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-6, -6); ctx.quadraticCurveTo(0, 18 + Math.sin(t) * 3, 6, -6); ctx.fill(); }
  ctx.drawImage(_sprTint(d, o.fire ? '#ff5722' : o.scarf), fx, fy, fw, fh, d.NX - nx / 3, d.NY - ny / 3 + bob, fw / 3, fh / 3);
  if (o.leaf) drawLeafShape(2, -52 + bob, 6, -0.3 + Math.sin(t * 0.1) * 0.2);
  if (typeof P === 'function' && (o.kind || 'fox') === save.char) { const sk = P().skin; if (sk) { ctx.save(); ctx.translate(1, bob - 9); ctx.scale(1.3, 1.3); drawSkinOverlay(sk); ctx.restore(); } }
  if (o.shield) {
    const pr = 26 + Math.sin(t * 0.15) * 1.2;
    ctx.fillStyle = 'rgba(128,216,255,0.16)'; ctx.beginPath(); ctx.arc(2, -21, pr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(128,216,255,${0.55 + 0.3 * Math.sin(t * 0.2)})`; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}
