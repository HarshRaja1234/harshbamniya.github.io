// teend.js - game ka 3D roop: jagah, zameen, crystal, heera, gaon wale, space suit (sab tikku anitgravity ki GLB se bani tasveerein). duniya.js ke baad.
// ?teend=0 = purana roop
const T3 = { on: GFX.spr && !/[?&]teend=0/.test(location.search), bg: {}, z: {}, i: {}, c: new Map() };
const t3 = (box, nm, src) => { if (!T3.on) return null; const d = box[nm] || (box[nm] = {}); if (!d.ok && !d.bad) loadPic(d, src); return d.ok ? d : null; };
const t3i = nm => t3(T3.i, nm, 'teend/' + nm + '.webp');
const T3_BG = { dunes: 'desert' }, _t3n = new Map();
function t3Theme(th) { if (_t3n.has(th)) return _t3n.get(th); let n = Object.keys(THEMES).find(k => THEMES[k] === th) || (level && level.themeName) || 'day'; n = T3_BG[n] || n; _t3n.set(th, n); return n; }
const t3Bg = th => { const n = t3Theme(th); return t3(T3.bg, n, 'bg3/' + n + '.webp'); }, t3Z = th => { const n = t3Theme(th); return t3(T3.z, n, 'teend/z_' + n + '.webp'); };

// ---- jagah: ek badi 3D tasveer, dheere khisakti hai; agla tukda ulta (jod nahi dikhta). Neon board ulte na ho isliye city/neon seedhe
{ const base = drawBackground; drawBackground = function (th, cx) {
  if (T3.world && window.A3D && A3D.world(th)) { T3.gl = 1; return; } T3.gl = 0;
  const d = t3Bg(th); if (!d) return base(th, cx);
  const w = d.img.width * H / d.img.height, off = (cx || 0) * 0.16 + 40, n = t3Theme(th), flat = n === 'city' || n === 'neon'; ctx.imageSmoothingEnabled = true;
  for (let k = Math.floor(off / w); k * w - off < W; k++) { const x = Math.round(k * w - off);
    if (k % 2 && !flat) { ctx.save(); ctx.translate(x + w, 0); ctx.scale(-1, 1); ctx.drawImage(d.img, -0.5, 0, w + 1, H); ctx.restore(); } else ctx.drawImage(d.img, x - 0.5, 0, w + 1, H); }
}; }
{ const base = drawScenery; drawScenery = function (th, cx) { if (!t3Bg(th)) return base(th, cx); }; }

// ---- zameen: 8 tile chaudi 3D patti. '#' aur '=' ko thodi der ke liye doosre nishaan deta hoon taaki purani drawing unhe na banaye
const T3G = '\u00a7', T3P = '\u00a6'; GROUNDISH.add(T3G); SOLID.add(T3G);
{ const base = drawTiles; drawTiles = function (th) {
  const d = level && t3Z(th); if (!d) return base(th);
  const G = level.grid, x0 = Math.max(0, Math.floor(cam.x / TILE)), x1 = Math.min(level.w - 1, x0 + Math.ceil(W / viewScale / TILE) + 1), g = [], pl = t3i('takhta'), p = [];
  for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) { const t = G[ty][tx]; if (t === '#') { g.push(tx, ty); G[ty][tx] = T3G; } else if (pl && t === '=') { p.push(tx, ty); G[ty][tx] = T3P; } }
  try { base(th); } finally { for (let i = 0; i < g.length; i += 2) G[g[i + 1]][g[i]] = '#'; for (let i = 0; i < p.length; i += 2) G[p[i + 1]][p[i]] = '='; }
  if (T3.gl) { if (pl) for (let i = 0; i < p.length; i += 2) ctx.drawImage(pl.img, (p[i] % 8) * 72, 0, 72, 36, p[i] * TILE, p[i + 1] * TILE - 2, TILE + 0.4, 16); return; }
  const isG = (a, b) => b >= ROWS || a < 0 || a >= level.w || GROUNDISH.has(G[b] && G[b][a]), im = d.img, green = /^(day|sunset|jungle|temple|autumn|sky)$/.test(t3Theme(th));
  for (let i = 0; i < p.length; i += 2) ctx.drawImage(pl.img, (p[i] % 8) * 72, 0, 72, 36, p[i] * TILE, p[i + 1] * TILE - 2, TILE + 0.4, 16);
  const tops = [];
  for (let i = 0; i < g.length; i += 2) {
    const tx = g[i], ty = g[i + 1], x = tx * TILE, y = ty * TILE; let e = 0; while (e < 6 && ty - e > 0 && G[ty - e - 1][tx] === '#') e++;
    if (!e && !isG(tx, ty - 1)) { tops.push(tx, ty); continue; }
    ctx.drawImage(im, (tx % 8) * 72, 29 + 72 * (1 + ((Math.max(1, e) - 1) % 3)), 72, 71, x, y, TILE + 0.4, TILE + 0.4);
    if (e > 1) { ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.26, (e - 1) * 0.07) + ')'; ctx.fillRect(x, y, TILE + 0.4, TILE + 0.4); }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  for (let i = 0; i < g.length; i += 2) { const tx = g[i], ty = g[i + 1], x = tx * TILE, y = ty * TILE; if (!isG(tx - 1, ty)) { ctx.fillRect(x, y, 2, TILE); ctx.fillRect(x, y, 5, TILE); } if (!isG(tx + 1, ty)) { ctx.fillRect(x + 27, y, 5, TILE); ctx.fillRect(x + 30, y, 2, TILE); } }
  for (let i = 0; i < tops.length; i += 2) { const tx = tops[i], ty = tops[i + 1], x = tx * TILE, y = ty * TILE, h = hash2(tx, ty) >>> 0;
    ctx.drawImage(im, (tx % 8) * 72, 0, 72, 101, x, y - 12.9, TILE + 0.4, 44.9);
    if (!isG(tx - 1, ty)) { ctx.fillRect(x, y + 5, 5, TILE - 5); ctx.drawImage(im, 0, 0, 10, 40, x - 4.4, y - 12.9, 4.6, 17.8); }
    if (!isG(tx + 1, ty)) { ctx.fillRect(x + 27, y + 5, 5, TILE - 5); ctx.drawImage(im, 0, 0, 10, 40, x + 31.8, y - 12.9, 4.6, 17.8); }
    if (green && G[ty - 1] && G[ty - 1][tx] === '.' && h % 5 < 2) { const s = t3i(['phool', 'jhaadi', 'jhaadi', 'mushroom'][(h >>> 4) % 4]); if (s) { const hh = [20, 17, 14, 13][(h >>> 4) % 4] + (h >>> 8) % 4, ww = hh * s.img.width / s.img.height; ctx.drawImage(s.img, x + 4 + (h >>> 6) % 14, y - hh + 2, ww, hh); } }
  }
}; }

// ---- crystal ka block (powers aur heere isi se nikalte hain) aur upar ki deewar bhi crystal
const CRY3 = { lava: 2, volcano: 2, desert: 2, dunes: 2, sunset: 2, autumn: 2, candy: 1, city: 1, neon: 1, crystal: 1, night: 3, moon: 3, space: 3, ulta: 3, temple: 3 };
const cry3 = () => CRY3[level && level.themeName] || 0;
{ const base = drawCrystalRock; drawCrystalRock = function (x, y, h, used, cracked, plain) {
  const d = t3i('crystal'); if (!d) return base(x, y, h, used, cracked);
  if (used) { ctx.drawImage(d.img, 448, 0, 112, 112, x - 1, y - 1, 34, 34); return; }
  const k = cry3(), [c, hi] = cryCol(), pulse = 0.6 + 0.4 * Math.sin(frame * 0.08 + h);
  if (!plain) { ctx.globalAlpha = 0.5 * pulse; ctx.drawImage(matkiGlow(c), x - 9, y - 9, 50, 50); ctx.globalAlpha = 1; }
  if (plain) ctx.drawImage(d.img, k * 112, 0, 112, 112, x + 1, y + 3, 30, 29); else ctx.drawImage(d.img, k * 112, 0, 112, 112, x - 2, y - 4, 36, 37);
  if (!plain) { const a = (frame + (h & 63)) % 110; if (a < 14) { ctx.globalAlpha = Math.sin(a / 14 * Math.PI); ctx.fillStyle = '#fff'; ctx.fillRect(x + 11, y + 8.4, 9, 1.2); ctx.fillRect(x + 14.9, y + 4.5, 1.2, 9); ctx.globalAlpha = 1; } }
  if (cracked) { ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x + 5, y + 15); ctx.lineTo(x + 11, y + 18); ctx.lineTo(x + 9, y + 24); ctx.lineTo(x + 15, y + 30); ctx.moveTo(x + 11, y + 18); ctx.lineTo(x + 18, y + 14); ctx.lineTo(x + 24, y + 21); ctx.lineTo(x + 29, y + 18);
    ctx.strokeStyle = 'rgba(20,20,50,0.85)'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = hi; ctx.lineWidth = 0.9; ctx.stroke(); }
}; }
// hawa mein tangi patli deewar (neeche aur upar khaali) = crystal; zameen se judi ya moti deewar = khandhar
const floatB = (tx, ty) => { if (!T3.on || !level || ty < 3) return false; const G = level.grid; let a = tx, b = tx; while (a > 0 && tx - a < 9 && (G[ty][a - 1] === 'B' || CRATES[G[ty][a - 1]] || G[ty][a - 1] === 'X')) a--; while (b < level.w - 1 && b - tx < 9 && (G[ty][b + 1] === 'B' || CRATES[G[ty][b + 1]] || G[ty][b + 1] === 'X')) b++;
  for (let i = a; i <= b; i++) if (GROUNDISH.has(tileAt(i, ty + 1)) || tileAt(i, ty + 1) === 'B' || tileAt(i, ty - 1) === 'B' || GROUNDISH.has(tileAt(i, ty - 1))) return false; return b - a < 9 && !GROUNDISH.has(tileAt(a - 1, ty)) && !GROUNDISH.has(tileAt(b + 1, ty)); };

// ---- ghoomta 3D heera
{ const base = drawGemShape; drawGemShape = function (cx, cy, r, alpha = 1) { const d = t3i('heera'); if (!d) return base(cx, cy, r, alpha);
  ctx.save(); ctx.globalAlpha *= Math.min(1, alpha + 0.2); const f = Math.floor(frame / 5 + cx * 0.13) & 7; ctx.drawImage(d.img, f * 72, 0, 72, 72, cx - r * 1.35, cy - r * 1.35, r * 2.7, r * 2.7); ctx.restore(); }; }
{ const base = drawGems; drawGems = function () { if (!t3i('heera')) return base(); const gl = matkiGlow('#7fe3ff');
  for (const g of gems) { const y = g.y + 10 + Math.sin(frame * 0.08 + g.phase) * 2; ctx.globalAlpha = 0.45; ctx.drawImage(gl, g.x - 7, y - 15, 30, 30); ctx.globalAlpha = 1; drawGemShape(g.x + 8, y, 10.5); }
  for (const pu of popups) drawGemShape(pu.x, pu.y, 9); }; }

// ---- udte dushman ke khaas roop
{ const M = { jelly: ['s_jelly', 40], drone: ['s_drone', 25], spirit: ['s_spirit', 36], ufo: ['s_ufo', 22], clock: ['s_clock', 28] }, base = drawSkin; drawSkin = function (e) {
  const [n, h] = M[e.skin] || ['s_shadow', 40], d = t3i(n); if (!d) return base(e);
  const a = e.anim, w = h * d.img.width / d.img.height; ctx.save(); ctx.translate(e.x + e.w / 2, e.y + e.h / 2); if (e.dead) { if (e.flip) ctx.scale(1, -1); else ctx.scale(1.3, 0.4); }
  if (e.vx > 0 && (n === 's_jelly' || n === 's_shadow')) ctx.scale(-1, 1); ctx.rotate(Math.sin(a * 1.4) * (n === 's_clock' ? 0.25 : 0.1)); const s = n === 's_jelly' || n === 's_spirit' ? Math.sin(a * 2) * 0.09 : 0; ctx.scale(1 + s, 1 - s); ctx.drawImage(d.img, -w / 2, -h / 2, w, h); ctx.restore(); }; }

// ---- antariksh mein space suit
const SPS = {"fox":{"src":"chars/foxS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16},"notint":1,"f":[[0,0,133,162,92.4,157.1],[136,0,149,162,107.4,157.1],[288,0,164,162,122.4,157.1],[455,0,164,162,123.4,157.1],[622,0,156,162,115.4,157.1],[781,0,138,162,97.4,157.1],[922,0,137,161,89.4,156.1],[1062,0,141,158,93.4,155.1],[1206,0,158,153,110.4,152.1],[1367,0,170,155,122.4,153.1],[1540,0,172,157,124.4,156.1],[1715,0,173,155,121.4,154.1],[0,165,168,156,111.4,151.1],[171,165,148,159,94.4,154.1],[322,165,180,159,128.4,157.1],[505,165,169,160,116.4,157.1],[677,165,140,160,87.4,155.1]]},"bunny":{"src":"chars/bunnyS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17},"notint":1,"f":[[0,0,96,181,56.3,175.6],[99,0,96,181,56.3,175.6],[198,0,96,181,56.3,175.6],[297,0,96,181,56.3,175.6],[396,0,96,181,57.3,175.6],[495,0,96,181,57.3,175.6],[594,0,96,180,50.3,174.6],[693,0,97,178,50.3,173.6],[793,0,96,172,49.3,169.6],[892,0,96,174,49.3,171.6],[991,0,97,176,50.3,174.6],[1091,0,104,175,51.3,172.6],[1198,0,109,175,51.3,169.6],[1310,0,106,177,51.3,172.6],[1419,0,109,179,57.3,176.6],[1531,0,109,181,57.3,176.6],[1643,0,119,180,59.3,174.6],[1765,0,120,182,55.3,176.6]]},"panda":{"src":"chars/pandaS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16},"notint":1,"f":[[0,0,89,156,52.2,151.3],[92,0,90,156,51.2,151.3],[185,0,90,156,51.2,151.3],[278,0,89,156,52.2,151.3],[370,0,88,156,53.2,151.3],[461,0,88,156,53.2,151.3],[552,0,86,155,44.2,150.3],[641,0,84,153,44.2,149.3],[728,0,83,148,43.2,146.3],[814,0,83,149,43.2,147.3],[900,0,84,151,44.2,150.3],[987,0,98,151,45.2,148.3],[1088,0,103,151,45.2,146.3],[1194,0,100,152,45.2,148.3],[1297,0,107,153,53.2,150.3],[1407,0,106,155,53.2,151.3],[1516,0,109,155,57.2,150.3]]},"owl":{"src":"chars/owlS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17,"fly":[18,19,20,21]},"notint":1,"f":[[0,0,106,137,56.1,132.3],[109,0,104,137,54.1,133.3],[216,0,104,137,54.1,133.3],[323,0,105,137,55.1,132.3],[431,0,106,137,57.1,132.3],[540,0,106,137,57.1,132.3],[649,0,109,137,55.1,134.3],[761,0,102,137,53.1,134.3],[866,0,97,137,51.1,133.3],[966,0,94,137,48.1,133.3],[1063,0,106,137,54.1,134.3],[1172,0,119,135,60.1,133.3],[1294,0,125,135,62.1,132.3],[1422,0,120,135,60.1,133.3],[1545,0,93,139,48.1,134.3],[1641,0,94,139,48.1,134.3],[1738,0,90,138,50.1,133.3],[1831,0,99,143,56.1,138.3],[1933,0,96,137,52.1,132.3],[0,146,93,139,48.1,134.3],[96,146,101,137,55.1,132.3],[200,146,92,137,48.1,132.3]]},"tota":{"src":"chars/totaS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17,"fly":[18,19,20,21]},"notint":1,"f":[[0,0,164,150,101.6,148.1],[167,0,168,149,104.6,148.1],[338,0,169,149,105.6,148.1],[510,0,165,150,104.6,148.1],[678,0,163,149,103.6,147.1],[844,0,160,149,100.6,147.1],[1007,0,161,149,96.6,149.1],[1171,0,166,149,101.6,149.1],[1340,0,172,149,106.6,148.1],[1515,0,170,149,104.6,148.1],[1688,0,167,149,102.6,149.1],[1858,0,166,148,102.6,149.1],[0,153,163,147,99.6,147.1],[166,153,158,147,94.6,148.1],[327,153,166,149,103.6,147.1],[496,153,169,151,104.6,149.1],[668,153,164,150,105.6,148.1],[835,153,163,153,103.6,151.1],[1001,153,160,150,98.6,148.1],[1164,153,166,149,103.6,147.1],[1333,153,158,150,97.6,148.1],[1494,153,166,150,103.6,148.1]]},"turtle":{"src":"chars/turtleS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17},"notint":1,"f":[[0,0,95,150,48.3,142.0],[98,0,96,150,49.3,142.0],[197,0,97,150,50.3,142.0],[297,0,97,150,50.3,142.0],[397,0,94,150,48.3,141.0],[494,0,93,150,47.3,141.0],[590,0,101,148,48.3,140.0],[694,0,101,148,48.3,140.0],[798,0,102,144,49.3,138.0],[903,0,102,142,49.3,137.0],[1008,0,103,144,50.3,140.0],[1114,0,103,146,50.3,139.0],[1220,0,103,144,49.3,136.0],[1326,0,100,145,48.3,138.0],[1429,0,103,152,49.3,144.0],[1535,0,101,151,48.3,143.0],[1639,0,102,149,48.3,139.0],[1744,0,96,150,50.3,142.0]]}};
function spaceSuit(kind) { const k = kind || save.char, d = SPS[k]; if (!T3.on || !d || typeof curDef === 'undefined' || !curDef || !curDef.o2) return null; if (!d.tint) d.tint = new Map(); if (!d.ok && !d.bad) loadPic(d, d.src); return d.ok ? d : null; }
{ const base = drawPlayer; drawPlayer = function () { T3.pl = 1; try { return base.apply(this, arguments); } finally { T3.pl = 0; } }; }
{ const base = heroSpr; heroSpr = function (cx, by, facing, anim, o, d) { const s = state !== 'chars' && state !== 'gaon' && spaceSuit(o.kind || 'fox'); if (!T3.on || !T3.pl) return base(cx, by, facing, anim, o, s || d);
  const k3 = o.kind || 'fox', n3 = HG[k3];
  if (n3 && T3.gl && !o.ghost) { // asli 3D kirdaar
    const suit3 = spaceSuit(k3) || (k3 === 'turtle' && curDef && curDef.o2), n = suit3 && SG[k3] ? SG[k3] : n3, pv = !o.dead && players.find(p => p.veh && !p.dying && Math.abs(p.x + p.w / 2 - cx) < 3 && Math.abs(p.y + p.h - by) < 8), sv = pv && A3D.model('sv_' + pv.veh) ? { t: pv.veh, vx: pv.vx, on: pv.thrust, hawa: !pv.onGround, haath: o.shoot, neon: P().vskin && P().vskin.skate === 'neon' } : null, sk3 = sv && sv.t === 'skate', ud = sv && sv.on, fly = k3 === 'owl' || k3 === 'tota', key = 'h' + (T3.hi = (T3.hi || 0) + 1), vy = o.vy || 0;
    const clip = sk3 ? (o.shoot ? 'wave' : 'idle') : ud ? (fly ? 'fly' : 'jump') : o.dead ? (fly ? 'flap' : 'scared') : fly && (o.flap || o.glide || o.air) ? 'flap' : o.air ? 'jump' : o.shoot ? (fly ? 'wave' : k3 === 'bunny' || k3 === 'robot' ? 'point' : 'wave') : o.running ? (fly ? 'walk' : 'run') : 'idle';
    if (A3D.put({ key, n, x: cx, y: by, h: HH[k3] * 1.2, dir: facing, clip, yaw: sk3 ? facing * 26 : null, sv, phase: ud && !fly ? 0.3 : clip === 'jump' ? (vy < 0 ? 0.42 : Math.min(0.78, 0.55 + vy * 0.02)) : null, speed: clip === 'run' || clip === 'walk' ? 1.5 : clip === 'flap' ? (o.glide ? 1 : 2) : 1, sx: o.sx, sy: o.sy, rot: (ud ? -0.3 : -(o.rot || 0)) * facing, fade: 0.09 })) {
      if (!o.air && !o.dead) { ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.beginPath(); ctx.ellipse(cx + 2, by + 1, 18, 5, 0, 0, Math.PI * 2); ctx.fill(); }
      if (o.star) { ctx.fillStyle = `hsla(${(frame * 8) % 360},100%,60%,0.45)`; ctx.beginPath(); ctx.arc(cx, by - 26, 32, 0, Math.PI * 2); ctx.fill(); }
      T3.after.push(() => { ctx.save(); ctx.translate(cx, by); ctx.scale(facing, 1);
        if (o.leaf) drawLeafShape(2, -64, 6, -0.3 + Math.sin(frame * 0.1) * 0.2);
        if (k3 === save.char) { const sk = P().skin; if (sk) { ctx.save(); ctx.translate(2, -13); ctx.scale(1.5, 1.5); drawSkinOverlay(sk); ctx.restore(); } }
        if (o.shield) { const pr = 34 + Math.sin(frame * 0.15) * 1.2; ctx.fillStyle = 'rgba(128,216,255,0.16)'; ctx.beginPath(); ctx.arc(2, -27, pr, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = `rgba(128,216,255,${0.55 + 0.3 * Math.sin(frame * 0.2)})`; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.restore(); });
      return; } }
  const o2 = Object.assign({}, o, { sx: (o.sx || 1) * 1.18, sy: (o.sy || 1) * 1.18 }); // khel mein 18% bade, taaki 3D kirdaar saaf dikhe (takkar ka naap wahi)
  if (!o.air && !o.dead && !o.ghost) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(cx + 2, by, 17, 4, 0, 0, Math.PI * 2); ctx.fill(); }
  return base(cx, by, facing, anim, o2, s || d); }; }

// ---- gaon: 3D imaratein, 3D gaon wale
const GW3 = [{"n":"dadi_maa","w":[4,5,6,7,8,9],"f":[[0,0,82,170,39.8,165.1],[85,0,84,170,39.8,165.1],[172,0,82,170,39.8,165.1],[257,0,80,170,39.8,165.1],[340,0,85,169,39.8,164.1],[428,0,79,169,39.8,164.1],[510,0,79,169,39.8,164.1],[592,0,84,169,39.8,164.1],[679,0,96,169,40.8,164.1],[778,0,96,169,40.8,164.1]]},{"n":"bail_chacha","w":[4,5,6,7,8,9],"f":[[0,0,74,169,34.7,164.0],[77,0,76,169,33.7,164.0],[156,0,74,169,34.7,164.0],[233,0,73,169,35.7,164.0],[309,0,77,169,33.7,164.0],[389,0,70,165,33.7,163.0],[462,0,78,162,40.7,163.0],[543,0,74,165,32.7,164.0],[620,0,96,167,39.7,163.0],[719,0,97,167,39.7,163.0]]},{"n":"murgi_chachi","w":[4,5,6,7,8,9],"f":[[0,0,89,169,43.4,163.6],[92,0,91,169,43.4,163.6],[186,0,89,169,43.4,163.6],[278,0,87,170,43.4,164.6],[368,0,91,169,43.4,163.6],[462,0,83,169,43.4,163.6],[548,0,81,169,43.4,163.6],[632,0,90,169,43.4,163.6],[725,0,101,169,47.4,163.6],[829,0,104,169,49.4,163.6]]},{"n":"mor_chachi","w":[4,5,6,7,8,9],"f":[[0,0,85,169,44.3,165.1],[88,0,85,169,44.3,165.1],[176,0,85,169,44.3,165.1],[264,0,85,169,44.3,165.1],[352,0,86,168,44.3,164.1],[441,0,85,168,44.3,164.1],[529,0,85,168,44.3,164.1],[617,0,85,168,44.3,164.1],[705,0,95,168,43.3,164.1],[803,0,96,168,43.3,164.1]]},{"n":"gadha_bhaiya","w":[4,5,6,7,8,9],"f":[[0,0,66,170,30.8,165.1],[69,0,69,170,30.8,165.1],[141,0,67,170,30.8,165.1],[211,0,64,170,30.8,165.1],[278,0,70,169,30.8,164.1],[351,0,61,166,29.8,164.1],[415,0,63,164,31.8,163.1],[481,0,68,166,30.8,164.1],[552,0,81,167,30.8,163.1],[636,0,82,166,30.8,163.1]]},{"n":"nevla_kaka","w":[4,5,6,7,8,9],"f":[[0,0,92,169,38.0,163.0],[95,0,96,169,39.0,163.0],[194,0,92,169,38.0,163.0],[289,0,90,169,38.0,163.0],[382,0,96,169,38.0,166.0],[481,0,88,171,38.0,165.0],[572,0,95,173,38.0,167.0],[670,0,94,174,38.0,168.0],[767,0,106,166,38.0,165.0],[876,0,107,169,38.0,168.0]]},{"n":"auto_wala","w":[4,5,6,7,8,9],"f":[[0,0,97,169,54.7,164.6],[100,0,99,169,54.7,164.6],[202,0,97,169,54.7,164.6],[302,0,95,169,54.7,164.6],[400,0,102,169,54.7,164.6],[505,0,94,167,53.7,163.6],[602,0,94,163,53.7,162.6],[699,0,100,166,54.7,164.6],[802,0,115,167,55.7,163.6],[920,0,116,167,55.7,163.6]]},{"n":"jyotish","w":[4,5,6,7,8,9],"f":[[0,0,119,170,64.3,162.6],[122,0,116,170,58.3,162.6],[241,0,113,170,57.3,162.6],[357,0,117,170,64.3,162.6],[477,0,124,169,64.3,164.6],[604,0,110,170,62.3,163.6],[717,0,114,171,58.3,164.6],[834,0,115,172,57.3,165.6],[952,0,133,168,61.3,163.6],[1088,0,137,165,64.3,164.6]]},{"n":"bachcha_bakri","w":[4,5,6,7,8,9],"f":[[0,0,51,122,25.2,118.1],[54,0,51,122,25.2,118.1],[108,0,51,122,25.2,118.1],[162,0,51,122,25.2,118.1],[216,0,51,122,23.2,118.1],[270,0,51,121,23.2,118.1],[324,0,53,118,25.2,117.1],[380,0,51,119,23.2,118.1],[434,0,57,122,24.2,118.1],[494,0,58,120,25.2,117.1]]},{"n":"bachcha_khargosh","w":[4,5,6,7,8,9],"f":[[0,0,65,122,41.5,117.5],[68,0,66,122,41.5,117.5],[137,0,65,122,41.5,117.5],[205,0,65,122,42.5,117.5],[273,0,65,122,40.5,117.5],[341,0,64,122,39.5,117.5],[408,0,69,121,39.5,118.5],[480,0,65,122,40.5,117.5],[548,0,66,122,40.5,117.5],[617,0,66,122,40.5,118.5]]},{"n":"bachcha_kutta","w":[4,5,6,7,8,9],"f":[[0,0,61,122,31.4,117.9],[64,0,60,122,30.4,117.9],[127,0,61,122,31.4,117.9],[191,0,60,122,31.4,117.9],[254,0,61,122,29.4,117.9],[318,0,60,121,28.4,116.9],[381,0,60,120,28.4,117.9],[444,0,61,121,29.4,117.9],[508,0,66,121,30.4,116.9],[577,0,67,121,30.4,117.9]]},{"n":"bachcha_suar","w":[4,5,6,7,8,9],"f":[[0,0,61,122,29.6,118.3],[64,0,61,122,28.6,118.3],[128,0,61,122,29.6,118.3],[192,0,61,122,29.6,118.3],[256,0,61,122,27.6,118.3],[320,0,62,121,27.6,118.3],[385,0,62,119,27.6,117.3],[450,0,61,120,27.6,118.3],[514,0,66,121,28.6,117.3],[583,0,66,121,28.6,117.3]]}]; for (const id of ['ghar', 'kuan', 'ped', 'chaupal', 'diye', 'mela']) Object.defineProperty(GAON_IMG, id, { get: () => { const d = t3i(id); return d ? d.img : null; } });
Object.assign(GAON_H, { ghar: 130, kuan: 88, ped: 185, chaupal: 96, diye: 92, mela: 170 });
function gaonWala3(k, px, py) { const v = GW3[(k * 5 + 1) % GW3.length], d = v && t3(T3.i, 'gw' + v.n, 'chars/v_' + v.n + '3.webp'); if (!d) return false; const q = v.f[v.w[Math.floor(frame / 6 + k) % v.w.length]];
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(px, py + 1, 15, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.drawImage(d.img, q[0], q[1], q[2], q[3], px - q[4] / 2.6, py - q[5] / 2.6, q[2] / 2.6, q[3] / 2.6); return true; }
function gaonBg3(gy) { const b = t3(T3.bg, 'jungle', 'bg3/jungle.webp'), z = t3(T3.z, 'day', 'teend/z_day.webp'); if (!b || !z) return false; ctx.drawImage(b.img, 150, 40, 960, 390, 0, -30, W, 390); for (let x = 0, w = 384; x < W; x += w) for (let y = gy - 20, i = 0; y < H; i++) { if (!i) { ctx.drawImage(z.img, 0, 0, 576, 317, x, y, w + 0.5, 211); y += 211; } else { ctx.drawImage(z.img, 0, 101, 576, 216, x, y - 1, w + 0.5, 144); y += 143; } } return true; }

// level ki tasveerein pehle se
{ const base = loadLevel; loadLevel = function (...a) { const r = base.apply(this, a); try { const th = THEMES[level.themeName]; if (th) { t3Bg(th); t3Z(th); } ['crystal', 'heera', 'takhta', 'phool', 'jhaadi', 'mushroom'].forEach(t3i); spaceSuit(save.char); } catch (e) { /* koi baat nahi */ } return r; }; }
if (T3.on) for (const n of ['day', 'gaon']) t3(T3.bg, n, 'bg3/' + n + '.webp');
{ const base = levelPics; levelPics = function () { const L = base(), th = T3.on && level && THEMES[level.themeName]; if (th) { t3Bg(th); t3Z(th); const n = t3Theme(th); for (const q of ['crystal', 'heera', 'takhta']) { t3i(q); L.push(T3.i[q]); } L.push(T3.bg[n], T3.z[n]); const s = curDef && curDef.o2 && SPS[save.char]; if (s) { spaceSuit(save.char); L.push(s); } } return L; }; }
// baaki duniyaon ki tasveerein aaram se peeche laate raho (baad mein bina net ke bhi chalein)
if (T3.on) setTimeout(() => { const q = Object.keys(THEMES).slice(); const next = () => { const k = q.shift(); if (!k) return; t3Bg(THEMES[k]); t3Z(THEMES[k]); setTimeout(next, 1200); }; next(); }, 12000);

// ================= ASLI 3D ka jod (asli3d.js) =================
T3.after = []; T3.Z = 1; T3.fx = T3.fy = 0;
const HG = { fox: 'tikku', bunny: 'bunty', panda: 'bholu', owl: 'chiku', tota: 'mithu', turtle: 'kachhu', robot: 'bolt_u', gubbu: 'gubbu' }, SG = { fox: 'tikku_space', bunny: 'bunty_space', panda: 'bholu_space', owl: 'chiku_space', tota: 'mithu_space', turtle: 'kachhu_space' }, HH = { fox: 53, bunny: 59, panda: 51, owl: 44, tota: 48, turtle: 48, robot: 55, gubbu: 49 };
const BG3D = { magmo: 'magmo', frosto: 'frosto', bijli: 'bijli_baaz', baadal: 'baadal_raja', octo: 'kaalu', robo: 'robo_raja', dragon: 'agni_dragon', ufo: 'ufo_raja', ghadi: 'jaadugar_ghadi', saya: 'andhera_saya' };
const BCL = { bijli: ['fly', 'flap', 'fly', 'talk', 'flap'], baadal: ['idle', 'walk', 'attack', 'hit', 'attack'], octo: ['idle', 'walk', 'attack', 'hit', 'attack'], dragon: ['idle', 'fly', 'attack', 'hit', 'roar'], ufo: ['idle', 'fly', 'attack', 'hit', 'attack'], ghadi: ['idle', 'walk', 'roar', 'hit', 'roar'], saya: ['idle', 'walk', 'roar', 'hit', 'roar'] };
const BOSS_BADA = 1.28, BADA = k => ({ magmo: 1.62, frosto: 1.62 }[k] || BOSS_BADA), MG3 = ['motu', 'toofani', 'ret', 'samundari', 'neon', 'lava', 'grah', 'ulta', 'saaya'].map(n => n + '_daanav');
const EM3 = {"meadow":{"walk":["hara_slime",0,1,1,38,"bounce","hit","attack"],"spiky":["du_meadow-spiky",0,1,1,38,"legs","dead","atk"],"fly":["du_meadow-fly",0,1,1,36,"flap","dead","atk"],"shoot":["du_meadow-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_meadow-swarm",0,1,1,21,"legs","dead","atk"]},"autumn":{"walk":["du_autumn-walk",0,1,1,40,"legs","dead","atk"],"spiky":["du_autumn-spiky",0,1,1,38,"legs","dead","atk"],"fly":["du_autumn-fly",0,1,1,36,"flap","dead","atk"],"shoot":["du_autumn-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_autumn-swarm",0,1,1,21,"legs","dead","atk"]},"night":{"walk":["saya_chhota",0,1,1,38,"walk","scared","happy"],"spiky":["du_night-spiky",0,1,1,38,"legs","dead","atk"],"fly":["du_night-fly",0,1,1,36,"flap","dead","atk"],"shoot":["du_night-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_night-swarm",0,1,1,21,"flap","dead","atk"]},"space":{"walk":["chhota_alien",0,1,1,38,"walk","scared","happy"],"spiky":["du_space-spiky",0,1,1,38,"hop","dead","atk"],"fly":["du_space-fly",0,1,1,36,"float","dead","atk"],"shoot":["du_space-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_space-swarm",0,1,1,21,"hop","dead","atk"]},"candy":{"walk":["du_candy-walk",0,1,1,40,"hop","dead","atk"],"spiky":["du_candy-spiky",0,1,1,38,"legs","dead","atk"],"fly":["du_candy-fly",0,1,1,36,"flap","dead","atk"],"shoot":["du_candy-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_candy-swarm",0,1,1,21,"legs","dead","atk"]},"sky":{"walk":["du_sky-walk",0,1,1,40,"legs","dead","atk"],"spiky":["du_sky-spiky",0,1,1,38,"legs","dead","atk"],"fly":["du_sky-fly",0,1,1,36,"float","dead","atk"],"shoot":["du_sky-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_sky-swarm",0,1,1,21,"legs","dead","atk"]},"city":{"walk":["factory_robot",0,1,1,38,"walk","scared","happy"],"spiky":["du_city-spiky",0,1,1,38,"hop","dead","atk"],"fly":["du_city-fly",0,1,1,36,"flap","dead","atk"],"shoot":["du_city-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_city-swarm",0,1,1,21,"legs","dead","atk"]},"ocean":{"walk":["du_ocean-walk",0,1,1,40,"legs","dead","atk"],"spiky":["du_ocean-spiky",0,1,1,38,"legs","dead","atk"],"fly":["machhli",0,1,1,33,"swim","hit","swim"],"shoot":["du_ocean-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_ocean-swarm",0,1,1,21,"float","dead","atk"]},"lava":{"walk":["magmo_chhota",0,1,1,38,"walk","scared","happy"],"spiky":["du_lava-spiky",0,1,1,38,"legs","dead","atk"],"fly":["du_lava-fly",0,1,1,36,"flap","dead","atk"],"shoot":["du_lava-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_lava-swarm",0,1,1,21,"hop","dead","atk"]},"cave":{"walk":["crystal_slime",0,1,1,38,"bounce","hit","attack"],"spiky":["du_cave-spiky",0,1,1,38,"legs","dead","atk"],"fly":["chamgadad",0,1,1,33,"flap","talk","flap"],"shoot":["du_cave-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_cave-swarm",0,1,1,21,"legs","dead","atk"]},"snow":{"walk":["frosto_chhota",0,1,1,38,"walk","scared","happy"],"spiky":["du_snow-spiky",0,1,1,38,"hop","dead","atk"],"fly":["du_snow-fly",0,1,1,36,"flap","dead","atk"],"shoot":["du_snow-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_snow-swarm",0,1,1,21,"hop","dead","atk"]},"desert":{"walk":["du_desert-walk",0,1,1,40,"legs","dead","atk"],"spiky":["du_desert-spiky",0,1,1,38,"legs","dead","atk"],"fly":["du_desert-fly",0,1,1,36,"flap","dead","atk"],"shoot":["du_desert-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_desert-swarm",0,1,1,21,"legs","dead","atk"]},"jungle":{"walk":["du_jungle-walk",0,1,1,40,"hop","dead","atk"],"spiky":["kaanta",0,1,1,34,"walk","hit","attack"],"fly":["du_jungle-fly",0,1,1,36,"flap","dead","atk"],"shoot":["du_jungle-shoot",0,1,1,46,"sway","dead","atk"],"swarm":["du_jungle-swarm",0,1,1,21,"legs","dead","atk"]}};
const SAAMNE = new Set(["du_meadow-shoot", "du_autumn-walk", "du_autumn-spiky", "du_autumn-shoot", "du_night-shoot", "du_space-spiky", "du_space-fly", "du_space-swarm", "du_candy-walk", "du_candy-spiky", "du_candy-fly", "du_candy-shoot", "du_candy-swarm", "du_sky-walk", "du_sky-spiky", "du_sky-fly", "du_sky-shoot", "du_sky-swarm", "du_city-spiky", "du_ocean-walk", "du_ocean-spiky", "du_ocean-shoot", "du_lava-shoot", "du_lava-swarm", "du_cave-spiky", "du_cave-shoot", "du_snow-spiky", "du_snow-shoot", "du_snow-swarm", "du_desert-walk", "du_desert-shoot", "du_jungle-shoot"]); // chapte ya gol dushman: chehra dikhe isliye kam mudte hain
{ const base = renderWorld; renderWorld = function () { T3.gl3 = T3.gl; T3.world = !SUB_SCREENS[state] || state === 'title'; T3.fl = 0; T3.gl = 0; T3.hi = 0; T3.after.length = 0;
  // zoom: khel paas se dikhe. Camera khiladi ke saath upar-neeche bhi chalta hai. Boss/duo mein kam zoom
  const z = T3.on && viewScale === 1 && T3.world && state !== 'title' && player && level ? (gameMode === 'duo' ? 1 : boss && !boss.gone && !boss.dead ? 1.06 : mini && mini.active && !mini.dead ? 1.12 : 1.28) : 1; T3.Z += (z - T3.Z) * 0.06; if (Math.abs(z - T3.Z) < 0.003) T3.Z = z;
  if (T3.zl !== level) { T3.zl = level; T3.Z = z; T3.fx = null; }
  const Z = T3.Z; if (Z > 1.001 && player) { const vw = W / Z, vh = H / Z, px = player.x - cam.x + player.w / 2, tx = Math.max(0, Math.min(W - vw, px - vw * (player.facing > 0 ? 0.36 : 0.56))), ty = Math.max(0, Math.min(H - vh, player.y - vh * 0.52));
    if (T3.fx == null) { T3.fx = tx; T3.fy = ty; } T3.fx += (tx - T3.fx) * 0.07; T3.fy += (ty - T3.fy) * 0.09; } else { T3.fx = T3.fy = 0; }
  ctx.save(); if (Z > 1.001) { ctx.scale(Z, Z); ctx.translate(-T3.fx, -T3.fy); }
  try { return base.apply(this, arguments); } finally { ctx.restore(); T3.world = 0; } }; }
{ const base = drawSecrets; drawSecrets = function () { if (T3.gl) { A3D.flush(); for (const f of T3.after) f(); T3.after.length = 0; } T3.fl = 1; return base(); }; }
{ const base = enemySpr; enemySpr = function (e, d) {
  if (T3.gl) { const role = { slime: 'walk', hedge: 'spiky', bat: 'fly', cactus: 'shoot', swarm: 'swarm', fish: 'fly' }[e.type], w = e.type === 'fish' ? 'ocean' : ENM_W[level.themeName], q = role && EM3[w] && EM3[w][role];
    if (q) { const fly = role === 'fly', dir = role === 'shoot' ? (e.face || -1) : e.vx > 0 ? 1 : -1, cx = e.x + e.w / 2, by = e.y + e.h, sq = e.dead && !e.flip; if (!e.id3) e.id3 = 'e' + (T3.n = (T3.n || 0) + 1);
      if (A3D.put({ key: e.id3, n: q[0], x: cx, y: fly ? by - e.h / 2 : by, h: q[4], dir, yaw: SAAMNE.has(q[0]) ? dir * 28 : null, clip: e.dead ? q[6] : role === 'shoot' && e.shootT > 0 ? q[7] : q[5], speed: role === 'swarm' ? 2 : 1.25, tint: q[1] || q[2] !== 1 || q[3] !== 1 ? [q[1], q[2], q[3]] : null, mid: fly, sx: sq ? 1.3 : 1, sy: sq ? 0.35 : 1, rot: e.flip ? Math.PI : 0 })) { if (!e.dead && !fly) drawShadow(cx, by, role === 'swarm' ? 7 : 15); return true; } } }
  return base(e, d); }; }
{ const base = bossSpr; bossSpr = function (b, d) {
  const n = BG3D[b.kind], real = typeof boss !== 'undefined' && b === boss;
  if (T3.gl && real && n && A3D.model(n)) { if (T3.fl) return; // roshni wali doosri parat 3D mein nahi chahiye
    const c = BCL[b.kind] || ['idle', 'walk', 'slam', 'hit', 'roar'], rage = b.hp <= Math.max(1, Math.ceil(b.maxHp / 3)), mv = Math.abs(b.vx) > 0.3 || b.mode === 'hover' || b.mode === 'rise' || b.mode === 'sink', hurt = b.invuln > 0 || b.flash > 0 || b.mode === 'stun', k = b.dead ? Math.min(1, b.dead / 40) : 0;
    A3D.put({ key: 'boss', n, x: b.x + b.w / 2, y: b.y + b.h - k * 10, h: d.f[0][3] / 3 * BADA(b.kind), dir: b.face > 0 ? 1 : -1, yaw: (b.face > 0 ? 1 : -1) * 48, clip: b.dead ? c[3] : b.hA || (b.kind === 'robo' && b.mode === 'aim') ? 'idle' : b.saans > 0 || b.gola > 0 ? c[2] : b.kind === 'robo' && b.mode === 'stun' && !(b.invuln > 0) ? 'sad' : hurt ? c[3] : BOSS_ATTACK.has(b.mode) ? c[2] : mv ? c[1] : rage ? c[4] : c[0], speed: rage ? 1.4 : 1, tilt: -k * 1.45, op: (b.invuln > 0 || b.flash > 0) && frame % 8 < 3 && !b.dead ? 0 : 1, poonch: b.kind === 'dragon' && !b.dead, haath: b.kind === 'robo' && b.mode === 'aim' ? { ...roboHaath(b), a: b.ang } : b.hA && !b.dead ? { a: b.hA.a, dono: b.hA.k !== 'phenk' } : null, sar: b.kind === 'dragon' && (b.saans > 0 || b.gola > 0) && b.ang != null ? b.ang : null,
      jabda: b.kind !== 'dragon' ? null : b.dead ? 0.5 : b.saans > 68 ? 0.25 + (92 - b.saans) / 24 * 0.75 : b.saans > 0 ? 1 + Math.sin(frame * 0.9) * 0.05 : b.gola > 6 ? 0.9 : b.mode === 'stun' ? 0.42 + Math.sin(frame * 0.16) * 0.2 : b.invuln > 0 || bossIntro > 0 ? 0.8 : 0.04 }); return; }
  ctx.save(); ctx.scale(BADA(b.kind), BADA(b.kind)); base(b, d); ctx.restore(); }; }
{ const base = drawMiniImg; drawMiniImg = function (m, im) {
  const n = MG3[(m.w8 - 1) % 9]; if (T3.gl && !T3.fl && A3D.model(n)) { const cx = m.x + m.w / 2 + (m.mode === 'wind' ? Math.sin(frame * 1.7) * 2.5 : 0), by = m.y + m.h, k = m.dead ? Math.min(1, m.dead / 25) : 0; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(cx, m.gy + 1, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
    A3D.put({ key: 'mini', n, x: cx, y: by, h: 98, dir: m.face, yaw: m.face * 50, clip: m.dead || m.inv > 0 ? 'hit' : m.mode === 'wind' ? 'roar' : m.vy !== 0 ? 'jump' : m.mode === 'charge' ? 'run' : Math.abs(m.vx) > 0.2 ? 'walk' : 'idle', speed: m.mode === 'charge' ? 1.6 : 1, tilt: -k * 1.45, op: m.inv > 0 && Math.floor(m.inv / 4) % 2 === 0 && !m.dead ? 0 : 1 });
    if (m.mode === 'wind' && !m.dead && Math.floor(frame / 5) % 2 === 0) T3.after.push(() => text('!', cx, m.y - 52, 28, '#ff5252')); return; }
  return base(m, im); }; }

// ---- HD: canvas ko screen ke asli pixel jitna banao (pehle 960x544 kheench kar bada hota tha, isliye dhundhla lagta tha)
T3.R = 1; T3.max = 2.5;
function t3Size() { if (!T3.on) return; const r = canvas.getBoundingClientRect(), k = Math.max(1, Math.min(T3.max, Math.round((r.width || W) * (window.devicePixelRatio || 1) / W * 4) / 4)); if (k === T3.R && canvas.width === W * k) return; T3.R = window.T3R = k; canvas.width = W * k; canvas.height = H * k; canvas.style.imageRendering = 'auto'; ctx.setTransform(k, 0, 0, k, 0, 0); if (window.A3D && A3D.ok) A3D.size(); }
window.addEventListener('resize', () => setTimeout(t3Size, 60)); window.addEventListener('orientationchange', () => setTimeout(t3Size, 320)); setTimeout(t3Size, 0); setTimeout(t3Size, 1500);
// phone dheema pade to: pehle HD kam, phir 3D band (tasveer wala roop)
{ let t0 = 0, n = 0, bad = 0; const base = render; render = function () { base.apply(this, arguments); const t = performance.now(), d = t - t0; t0 = t; if (state !== 'playing' || d > 400 || document.hidden) return; n++; if (d > 38) bad++;
  if (n >= 240) { if (bad > 170) { if (T3.max > 1) { T3.max = T3.max > 2 ? 2 : T3.max > 1.5 ? 1.5 : 1; t3Size(); } else if (window.A3D && A3D.ok) { A3D.off('dheema'); T3.gl = 0; } } n = bad = 0; } }; }

// ---- chhupa kamra: aas-paas jaisi hi deewar, bas ek halki si darar
{ const base = drawSecrets; drawSecrets = function () { const d = level && t3Z(level.theme); if (!d) return base();
  if (T3.gl) { A3D.flush(); for (const f of T3.after) f(); T3.after.length = 0; } T3.fl = 1; const k = khandhar();
  for (const s of level.secrets) { if (s.a <= 0) continue; let b = 0, g = 0; for (let tx = s.x1 - 1; tx <= s.x2 + 1; tx++) for (let ty = s.y1 - 1; ty <= s.y2 + 1; ty++) { const t = tileAt(tx, ty); if (t === 'B') b++; else if (t === '#') g++; }
    ctx.save(); ctx.globalAlpha = s.a; const wall = b >= 3;
    for (let ty = s.y1; ty <= s.y2; ty++) for (let tx = s.x1; tx <= s.x2; tx++) { const x = tx * TILE, y = ty * TILE; if (x > cam.x + W || x + TILE < cam.x) continue; const up = ty === s.y1 && tileAt(tx, ty - 1) === '.';
      if (wall) ctx.drawImage(khTile(k, up ? 1 : 0, (hash2(tx, ty) >>> 3) % 6), x - 0.3, y - 0.3, TILE + 0.7, TILE + 0.7);
      else if (up) ctx.drawImage(d.img, (tx % 8) * 72, 0, 72, 101, x, y - 12.9, TILE + 0.4, 44.9); else ctx.drawImage(d.img, (tx % 8) * 72, 29 + 72 * (1 + (ty - s.y1) % 3), 72, 71, x, y, TILE + 0.4, TILE + 0.4); }
    const x = s.x1 * TILE + 5, y = s.y2 * TILE; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y + 28); ctx.lineTo(x + 6, y + 14); ctx.lineTo(x + 3, y + 5); ctx.lineTo(x + 9, y - 6); ctx.stroke(); // dhyan se dekho to pata chale
    ctx.restore(); } }; }

// ---- BETA: jaanch ke liye saare level, kirdaar aur suit khule (live par nahi)
if (BETA) { save.unlocked = LEVELS.length - 1; for (const k in CHARS) if (!save.chars.includes(k)) save.chars.push(k); try { P().suit = 1; } catch (e) { /* baad mein */ } setTimeout(() => { save.unlocked = LEVELS.length - 1; for (const k in CHARS) if (!save.chars.includes(k)) save.chars.push(k); P().suit = 1; persist(); }, 1200); }

// ================= AGNI DRAGON: munh se aag  ·  ROBO-RAJA: zameen par, haath se missile aur laser =================
const isRobo = b => b && b.kind === 'robo', isDrag = b => b && b.kind === 'dragon';
const b3pt = (bone, dx, dy) => { const q = T3.gl3 && window.A3D && A3D.ok && A3D.point('boss', bone); return q ? { x: q.x + dx, y: q.y + dy } : null; };
const dragMunh = b => (T3.gl3 && window.A3D && A3D.ok && A3D.munh('boss')) || { x: b.x + b.w / 2 + b.face * 52, y: b.y + b.h - 112 };
const roboHaath = b => ({ x: b.x + b.w / 2 + b.face * 76, y: b.y + b.h - 92 });
const roboNishana = (b, p) => { const h = roboHaath(b), a = Math.atan2(p.y + p.h * 0.5 - h.y, p.x + p.w / 2 - h.x); return b.face > 0 ? Math.max(-0.9, Math.min(0.75, a)) : (a > 0 ? Math.max(Math.PI - 0.75, a) : Math.min(-Math.PI + 0.9, a)); };
{ const base = gbMove; gbMove = function (b, p) {
  if (isDrag(b)) { const r = base(b, p); if (b.mode === 'hover') b.y += (5.1 * TILE + Math.sin(frame * 0.045) * 14 - b.y) * 0.3; return r; } // thoda neeche udta hai, taaki poora dikhe
  if (!isRobo(b)) return base(b, p);
  const anger = b.maxHp - b.hp, floorY = 15 * TILE - b.h + 6, minX = (ARENA_LEFT + 1) * TILE, maxX = level.w * TILE - TILE - b.w, cx = b.x + b.w / 2, px = p.x + p.w / 2;
  if (b.mode === 'hover' || b.mode === 'wind' || b.mode === 'sink' || b.mode === 'rise') { if (b.y < floorY) { b.vy = (b.vy || 0) + 0.5; b.y = Math.min(floorY, b.y + b.vy); b.vx = 0; if (b.y >= floorY) { shake = 12; buzz(80); b.squash = 14; beep(70, 35, 0.35, 'sawtooth', 0.1); } return; } b.mode = 'chalo'; b.timer = 0; b.vy = 0; b.shots = 0; } // aate hi dhadaam se utarta hai
  b.y = floorY; b.timer++;
  if (b.mode === 'chalo') {
    b.face = px < cx ? -1 : 1; const d = Math.abs(px - cx), want = d > 300 ? b.face : d < 170 ? -b.face : 0, spd = 0.85 + anger * 0.12; b.vx += (want * spd - b.vx) * 0.08; b.x = Math.max(minX, Math.min(maxX, b.x + b.vx));
    if (Math.abs(b.vx) > 0.35 && b.timer % 26 === 0) { shake = Math.max(shake, 2); beep(85, 50, 0.07, 'square', 0.03); }
    if (bossIntro === 0 && b.timer > Math.max(50, 95 - anger * 8)) { b.mode = 'aim'; b.timer = 0; b.vx = 0; b.hath = b.shots % 2 ? 'laser' : 'missile'; b.ang = roboNishana(b, p); beep(500, 900, 0.18, 'square', 0.03); }
  } else if (b.mode === 'aim') {
    b.vx = 0; if (b.hath === 'missile' || b.timer < 16) { b.face = px < cx ? -1 : 1; b.ang = roboNishana(b, p); }
    if (b.hath === 'missile') {
      const n = 1 + (anger >= 2 ? 1 : 0) + (anger >= 4 ? 1 : 0);
      if (b.timer >= 30 && (b.timer - 30) % 16 === 0 && (b.timer - 30) / 16 < n) { const h = roboHaath(b), v = 3.1 + anger * 0.12; gshots.push({ missile: true, x: h.x, y: h.y, vx: Math.cos(b.ang) * v, vy: Math.sin(b.ang) * v, v, g: 0, r: 9, life: 210, t: 0, col: '#ff7043' }); puff(h.x, h.y, 5, 'rgba(210,210,215,0.9)'); beep(260, 90, 0.25, 'sawtooth', 0.07); b.jhatka = 10; }
      if (b.timer > 44 + n * 16) { b.shots++; b.mode = b.shots >= 3 ? 'stun' : 'chalo'; b.timer = 0; }
    } else {
      if (b.timer === 16) gshots.push({ laser: true, b, a: b.ang, warn: 34, on: 30, x: 0, y: 0, r: 0 });
      if (b.timer === 50) { beep(1400, 300, 0.45, 'sawtooth', 0.06); shake = 5; }
      if (b.timer > 92) { b.shots++; b.mode = b.shots >= 3 ? 'stun' : 'chalo'; b.timer = 0; }
    }
    if (b.mode === 'stun') { b.shots = 0; beep(600, 80, 0.7, 'sawtooth', 0.07); }
  } else if (b.mode === 'stun') { // garam hokar ruk gaya: ab sar par koodo
    b.vx = 0; if (frame % 5 === 0) particles.push({ x: b.x + 20 + Math.random() * (b.w - 40), y: b.y - 8, vx: (Math.random() - 0.5), vy: -1.6, g: -0.01, r: 5, life: 34, color: '#cfd8dc' });
    if (b.timer > Math.max(110, 170 - anger * 8) || b.invuln > 60) { b.mode = 'chalo'; b.timer = 0; }
  }
}; }
let _sarPar = 0;
{ const base = bossContact; bossContact = function (b) { _sarPar = 1; try { return base(b); } finally { _sarPar = 0; } }; }
{ const base = damageBoss; damageBoss = function () { // thande Robo-Raja ka sar lohe ka hai
  if (_sarPar && isRobo(boss) && boss.mode !== 'stun' && !alivePlayers().some(p => p.star > 0)) { beep(1800, 1200, 0.12, 'square', 0.05); if (!boss.tip || frame - boss.tip > 200) { boss.tip = frame; floatText(boss.x + boss.w / 2, boss.y - 40, L2('Lohe ka sar! Garam hone do', 'Steel head! Let it overheat'), '#ffcc80'); } return; }
  return base.apply(this, arguments); }; }
{ const base = gbShoot; gbShoot = function (b, p, anger) {
  if (isRobo(b)) return; // uske hamle gbMove mein
  if (!isDrag(b)) return base(b, p, anger);
  b.atk++;
  if (b.atk % 2) { b.saans = 92; b.ang = null; beep(90, 260, 0.35, 'sawtooth', 0.05); return; } // lambi aag ki saans
  b.gola = 30; b.golaN = 2 + Math.min(2, Math.floor(anger / 2)); beep(90, 200, 0.25, 'sawtooth', 0.04); // pehle munh khulta hai, gole dragSaans mein nikalte hain
}; }
function dragSaans(b) { // munh se aag ki dhaar: 24 frame bharta hai (chamak), phir phoonkta hai
  if (b.gola > 0 && !b.dead) { b.gola--; const p = nearestPlayer(b.x + b.w / 2), m = dragMunh(b), tx = p.x + p.w / 2; b.ang = Math.atan2(p.y - m.y, tx - m.x);
    if (b.gola === 14) { for (let i = 0; i < b.golaN; i++) gshots.push({ x: m.x, y: m.y, vx: (tx - m.x) / 62 + (i - (b.golaN - 1) / 2) * 1.9, vy: -2.2 - i % 2, g: 0.2, r: 9, col: '#ff6d00', life: 260 }); puff(m.x, m.y, 6, 'rgba(255,150,40,0.9)'); beep(120, 300, 0.3, 'sawtooth', 0.06); } }
  if (!(b.saans > 0) || b.dead || b.mode === 'stun' || b.mode === 'sink') { b.saans = 0; return; }
  const p = nearestPlayer(b.x + b.w / 2), m = dragMunh(b); b.saans--; const want = Math.atan2(p.y + p.h / 2 - m.y, p.x + p.w / 2 - m.x);
  if (b.ang == null) b.ang = want; let d = want - b.ang; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; b.ang += Math.max(-0.011, Math.min(0.011, d)); // dheere ghoomti hai: hat jao
  if (b.saans > 68) { if (frame % 2 === 0) { const a = Math.random() * 6.28; particles.push({ x: m.x + Math.cos(a) * 30, y: m.y + Math.sin(a) * 30, vx: -Math.cos(a) * 1.9, vy: -Math.sin(a) * 1.9, g: 0, r: 3, life: 15, color: '#ffb74d' }); } return; }
  for (let i = 0; i < 2; i++) { const a = b.ang + (Math.random() - 0.5) * 0.20, v = 6.6 + Math.random() * 1.2; gshots.push({ flame: true, x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -0.012, r: 6, life: 62, t: 0, rot: Math.random() * 6 }); }
  if (frame % 6 === 0) beep(70 + Math.random() * 50, 40, 0.12, 'sawtooth', 0.045);
}
const _dist = (px, py, x0, y0, a) => { const dx = px - x0, dy = py - y0, k = dx * Math.cos(a) + dy * Math.sin(a); return k < 0 ? 1e9 : Math.abs(dx * Math.sin(a) - dy * Math.cos(a)); };
{ const base = gshotsTick; gshotsTick = function () {
  if (isDrag(boss) && !boss.gone) dragSaans(boss);
  const mine = gshots.filter(s => s.flame || s.missile || s.laser); if (!mine.length) return base();
  const live = players.filter(p => !p.dying), fl = 15 * TILE; gshots = gshots.filter(s => !(s.flame || s.missile || s.laser)); base();
  for (const s of mine) {
    if (s.laser) { const h = roboHaath(s.b); s.x = h.x; s.y = h.y; if (s.b.dead || s.b.mode !== 'aim') { s.gone = true; continue; } if (s.warn > 0) { s.warn--; continue; } if (--s.on <= 0) { s.gone = true; continue; } for (const p of live) if (_dist(p.x + p.w / 2, p.y + p.h / 2, s.x, s.y, s.a) < 9 + p.w * 0.4) hurtPlayer(p); continue; }
    s.t++; s.life--;
    if (s.flame) { s.vx *= 0.992; s.vy += s.g; s.x += s.vx; s.y += s.vy; s.r = 6 + Math.min(20, s.t * 0.62); if (s.y > fl - 6) { s.y = fl - 6; s.vy = 0; s.vx *= 0.86; s.life -= 1; } if (s.life <= 0) { s.gone = true; continue; } if (s.life > 10) for (const p of live) if (overlap(p, { x: s.x - s.r * 0.55, y: s.y - s.r * 0.55, w: s.r * 1.1, h: s.r * 1.1 })) hurtPlayer(p); continue; }
    const p = nearestPlayer(s.x); if (s.t < 75 && p) { let a = Math.atan2(s.vy, s.vx), d = Math.atan2(p.y + p.h / 2 - s.y, p.x + p.w / 2 - s.x) - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; a += Math.max(-0.024, Math.min(0.024, d)); s.vx = Math.cos(a) * s.v; s.vy = Math.sin(a) * s.v; } // thoda peechha karti hai
    s.x += s.vx; s.y += s.vy; if (s.t % 2 === 0) particles.push({ x: s.x - s.vx * 4, y: s.y - s.vy * 4, vx: (Math.random() - 0.5) * 0.6, vy: -0.3, g: -0.01, r: 3.5, life: 22, color: s.t % 4 ? '#b0bec5' : '#ffab40' });
    let hit = s.life <= 0 || s.y > fl - 6 || isSolid(Math.floor(s.x / TILE), Math.floor(s.y / TILE)); for (const q of live) if (overlap(q, { x: s.x - 9, y: s.y - 9, w: 18, h: 18 })) { hurtPlayer(q); hit = true; }
    for (const f of fireballs) if (!f.dead && Math.hypot(f.x - s.x, f.y - s.y) < 22) { f.dead = true; hit = true; score += 50; }
    if (hit) { s.gone = true; shake = Math.max(shake, 5); beep(120, 40, 0.25, 'sawtooth', 0.08); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 3.5; particles.push({ x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, g: 0.06, r: 3 + Math.random() * 4, life: 26, color: ['#ff7043', '#ffca28', '#90a4ae'][i % 3] }); } }
  }
  gshots = gshots.concat(mine.filter(s => !s.gone));
}; }
const AAG3 = (() => { let c = null; const f = () => { c = document.createElement('canvas'); c.width = 192; c.height = 64; const x = c.getContext('2d'); [['rgba(255,255,225,1)', 'rgba(255,214,79,0.9)', 'rgba(255,140,0,0)'], ['rgba(255,214,79,0.95)', 'rgba(255,111,0,0.75)', 'rgba(230,50,0,0)'], ['rgba(255,110,20,0.75)', 'rgba(150,40,10,0.5)', 'rgba(60,40,40,0)']].forEach((g, i) => { const q = x.createRadialGradient(i * 64 + 32, 32, 2, i * 64 + 32, 32, 31); q.addColorStop(0, g[0]); q.addColorStop(0.45, g[1]); q.addColorStop(1, g[2]); x.fillStyle = q; x.fillRect(i * 64, 0, 64, 64); }); }; GFX_REDO.add(() => { c = null; }); return () => { if (!c) f(); return c; }; })();
function bossHamle3() {
  const L = gshots.filter(s => s.flame || s.missile || s.laser); if (isDrag(boss) && boss.saans > 68 && !boss.dead) { const m = dragMunh(boss), k = (92 - boss.saans) / 24; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(AAG3(), 64, 0, 64, 64, m.x - 26 * k, m.y - 26 * k, 52 * k, 52 * k); ctx.restore(); }
  if (!L.length) return; const c = AAG3(); ctx.save();
  for (const s of L) if (s.flame) { const i = s.t < 12 ? 0 : s.t < 34 ? 1 : 2, r = s.r * 1.9; ctx.globalCompositeOperation = i < 2 ? 'lighter' : 'source-over'; ctx.globalAlpha = Math.min(1, s.life / 16) * (i ? 0.8 : 0.9); ctx.drawImage(c, i * 64, 0, 64, 64, s.x - r, s.y - r * (1 + Math.sin(s.t * 0.5 + s.rot) * 0.15), r * 2, r * 2); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const s of L) {
    if (s.laser) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); const len = 900; if (s.warn > 0) { ctx.strokeStyle = `rgba(255,23,68,${frame % 6 < 4 ? 0.75 : 0.25})`; ctx.lineWidth = 2; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(len, 0); ctx.stroke(); ctx.setLineDash([]); const k = 1 - s.warn / 34; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,60,90,0.6)'; ctx.beginPath(); ctx.arc(4, 0, 4 + 10 * k, 0, 7); ctx.fill(); }
      else { const w = 9 + Math.sin(frame * 1.3) * 2; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,30,70,0.35)'; ctx.fillRect(0, -w * 1.5, len, w * 3); ctx.fillStyle = 'rgba(255,60,90,0.8)'; ctx.fillRect(0, -w * 0.7, len, w * 1.4); ctx.fillStyle = '#fff'; ctx.fillRect(0, -w * 0.25, len, w * 0.5); ctx.beginPath(); ctx.arc(2, 0, w * 1.5, 0, 7); ctx.fill(); } ctx.restore(); }
    else if (s.missile) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx)); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(c, 0, 0, 64, 64, -34 - Math.random() * 5, -9, 26, 18); ctx.globalCompositeOperation = 'source-over'; const d = t3i('missile'); if (d) { const h = 17, w = h * d.img.width / d.img.height; ctx.drawImage(d.img, -w / 2, -h / 2, w, h); } else { ctx.fillStyle = '#eceff1'; rr(-15, -5, 24, 10, 4); ctx.fill(); ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(8, -5); ctx.lineTo(18, 0); ctx.lineTo(8, 5); ctx.fill(); } ctx.restore(); }
  }
  ctx.restore();
}
{ const base = drawBoss; drawBoss = function () { const all = gshots; gshots = all.filter(s => !(s.flame || s.missile || s.laser || s.hathGola)); try { base.apply(this, arguments); } finally { gshots = all; } if (T3.gl) T3.after.push(bossHamle3); else bossHamle3(); }; }

// ================= MAGMO aur FROSTO: saare hamle haath se =================
// b.hA = { k: 'phenk' (gola/bhaala phenkna) | 'zameen' (dono haath patakna, lehar) | 'upar' (dono haath upar, chhat se barf), t, a (haath ki disha) }
const isHath = b => b && (b.kind === 'magmo' || b.kind === 'frosto');
const hathPt = (b, f = b.face) => { const q = b3pt(f > 0 ? 'handL' : 'handR', 0, 0), a = b.hA ? b.hA.a : 0, c = Math.cos(a) * (f === b.face ? 1 : -1); return q ? { x: q.x + c * 12, y: q.y + Math.sin(a) * 12 } : { x: b.x + b.w / 2 + f * 58, y: b.y + b.h - 84 }; };
const _mod = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
function hathVel(b, p, h) { const tx = p.x + p.w / 2 - h.x, ty = p.y + p.h / 2 - h.y; if (b.kind === 'magmo') { const T = 54, g = 0.2; return { vx: Math.max(-8, Math.min(8, tx / T)), vy: Math.max(-9, ty / T - g * T / 2), g }; } const d = Math.hypot(tx, ty) || 1, v = 5.4; return { vx: tx / d * v, vy: ty / d * v, g: 0 }; }
let _barfRok = 0;
{ const base = dropIcicles; dropIcicles = function (anger) { const b = boss, n = hazards.length; base(anger); if (!_barfRok || !b || b.kind !== 'frosto' || b.dead) return; b.hA = { k: 'upar', t: 0, a: -Math.PI / 2, add: hazards.splice(n) }; }; }
{ const base = updateBoss; updateBoss = function () {
  const b = boss; if (!isHath(b) || b.gone) return base.apply(this, arguments);
  const wn = waves.length, en = enemies.length, tm = b.timer, had = b.hA; _barfRok = 1; try { base.apply(this, arguments); } finally { _barfRok = 0; }
  if (b.dead) { b.hA = null; if (b.dead < 3) gshots = gshots.filter(s => !s.hathGola); return; } if (!bossStarted) return;
  const fire = b.kind === 'magmo', anger = b.maxHp - b.hp;
  if (b.mode === 'wait' && waves.length > wn) { b.hA = { k: 'zameen', t: 0, a: -1.3, add: waves.splice(wn) }; } // lehar tab, jab haath zameen se takraye
  for (let i = en; i < enemies.length; i++) { const e = enemies[i], h = hathPt(b); if (e.type === 'slime') { e.x = Math.max((ARENA_LEFT + 1) * TILE + 2, Math.min(level.w * TILE - TILE - e.w - 2, h.x - e.w / 2)); e.y = Math.min(e.y, h.y - e.h / 2); } } // chhota slime bhi haath se
  if (!b.hA && b.mode === 'wait' && bossIntro === 0 && b.timer === 12 && (b.jumps % 2 === 0 || b.hp <= 3)) b.hA = { k: 'phenk', t: 0, a: -Math.PI / 2 - b.face * 0.6, n: 1 + (anger >= 2 ? 1 : 0) + (anger >= 4 ? 1 : 0), i: 0 };
  const A = b.hA; if (!A) return; if (b.mode !== 'wait') { b.hA = null; if (A.add) (A.k === 'upar' ? hazards : waves).push(...A.add); return; }
  if (had) b.timer = tm; A.t++; const back = -Math.PI / 2 - b.face * 0.6, p = nearestPlayer(b.x + b.w / 2);
  if (A.k === 'phenk') { const c = A.i === 0 ? A.t - 16 : A.t; // pehli baar 16 frame zyada: haath mein gola banta dikhe
    const v = hathVel(b, p, hathPt(b)), want = Math.atan2(v.vy, v.vx); if (c < 10) A.a = _mod(A.a, back, 0.3); else A.a = _mod(A.a, want, 0.38);
    if (c === 15 && A.i < A.n) { const h = hathPt(b), u = hathVel(b, p, h); gshots.push({ hathGola: true, ice: !fire, x: h.x, y: h.y, ...u, r: 9, col: '#ff6d00', life: 240, t: 0 }); puff(h.x, h.y, 5, fire ? 'rgba(255,150,40,0.9)' : 'rgba(225,245,254,0.95)'); fire ? beep(160, 60, 0.22, 'sawtooth', 0.06) : beep(1300, 500, 0.18, 'triangle', 0.06); }
    if (c >= 24) { A.i++; A.t = 0; if (A.i >= A.n) b.hA = null; }
  } else if (A.k === 'zameen') { const f = b.face; A.a = _mod(A.a, A.t < 12 ? -Math.PI / 2 + f * 0.25 : Math.PI / 2 - f * 0.55, A.t < 12 ? 0.3 : 0.5);
    if (A.t === 18) { for (const w of A.add) { w.x = Math.max((ARENA_LEFT + 1) * TILE, Math.min(level.w * TILE - 30, hathPt(b, w.dir).x - 12)); waves.push(w); for (let i = 0; i < 8; i++) particles.push({ x: w.x + 12, y: 15 * TILE - 4, vx: (Math.random() - 0.5) * 6, vy: -1 - Math.random() * 4, life: 26, color: i % 2 ? '#ff7043' : '#ffca28' }); } shake = 12; beep(80, 35, 0.3, 'sawtooth', 0.1); }
    if (A.t >= 32) b.hA = null;
  } else { A.a = _mod(A.a, -Math.PI / 2 + b.face * 0.3, 0.35);
    if (A.t >= 10 && A.t < 24 && A.add) A.add.forEach((z, i) => { const h = hathPt(b, i % 2 ? -b.face : b.face), T = 14; particles.push({ x: h.x, y: h.y, vx: (z.x + 11 - h.x) / T, vy: (z.y + 10 - h.y) / T, g: 0, r: 4, life: T, color: frame % 2 ? '#e1f5fe' : '#81d4fa' }); });
    if (A.t === 24) { hazards.push(...A.add); beep(1200, 600, 0.2, 'triangle', 0.05); } if (A.t >= 34) b.hA = null; }
}; }
{ const base = gshotsTick; gshotsTick = function () { for (const s of gshots) if (s.hathGola) { s.t++; if (s.ice && s.y + s.vy > 15 * TILE - s.r) { s.gone = true; puff(s.x, 15 * TILE - 6, 6, 'rgba(225,245,254,0.95)'); } else if (s.t % 2 === 0) particles.push({ x: s.x, y: s.y, vx: -s.vx * 0.15, vy: -s.vy * 0.15, g: 0, r: 3, life: 14, color: s.ice ? '#b3e5fc' : '#ff8f00' }); } gshots = gshots.filter(s => !s.gone); return base(); }; }
{ const base = bossHamle3; bossHamle3 = function () { base(); const b = boss; if (!isHath(b)) return;
  for (const s of gshots) if (s.hathGola && !gfxBossShot(s.x, s.y, 46, Math.atan2(s.vy, s.vx))) { ctx.fillStyle = s.ice ? '#b3e5fc' : '#ff6d00'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }
  const A = b.hA; if (!A || b.dead) return; const k = A.k === 'phenk' ? (A.i === 0 ? Math.min(1, A.t / 26) * (A.t < 31 ? 1 : 0) : A.t < 15 ? A.t / 15 : 0) : A.k === 'zameen' ? (A.t < 20 ? Math.min(1, A.t / 10) : 0) : Math.min(1, A.t / 10); if (k <= 0) return; // haath mein chamak badhti hai = bachne ka ishaara
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const f of A.k === 'phenk' ? [b.face] : [b.face, -b.face]) { const h = hathPt(b, f), r = 24 * k + Math.sin(frame * 0.6) * 2; if (r <= 1) continue; const g = ctx.createRadialGradient(h.x, h.y, 1, h.x, h.y, r); if (b.kind === 'magmo') { g.addColorStop(0, 'rgba(255,250,200,1)'); g.addColorStop(0.4, 'rgba(255,150,30,0.85)'); g.addColorStop(1, 'rgba(255,60,0,0)'); } else { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(120,210,255,0.85)'); g.addColorStop(1, 'rgba(40,130,255,0)'); } ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, 7); ctx.fill(); } ctx.restore(); }; }

// ================= SAVAARI: bike aur glider hataye (sirf skateboard + rocket). Jisne kharida tha uske sikke wapas =================
delete VEHS.bike; delete VEHS.glider; delete VSKINS.race;
function savaariSaaf() {
  const q = P(); let n = 0; if (!Array.isArray(q.vehs)) return;
  for (const [k, d] of [['bike', 12], ['glider', 8]]) if (q.vehs.includes(k)) { q.vehs = q.vehs.filter(v => v !== k); n += d; }
  if (Array.isArray(q.vskins) && q.vskins.includes('race')) { q.vskins = q.vskins.filter(v => v !== 'race'); n += 8; }
  if (q.vskin) delete q.vskin.bike; if (q.veh && !VEHS[q.veh]) q.veh = '';
  if (n) { q.sikke += n; persist(); setTimeout(() => toast(L2(`Bike aur glider hat gaye: 🪙 ${n} sikke wapas!`, `Bike and glider removed: 🪙 ${n} refunded!`), '#ffe082'), 1800); }
}
savaariSaaf();
{ const base = loadLevel; loadLevel = function () { savaariSaaf(); return base.apply(this, arguments); }; }
{ const base = armoryItems; armoryItems = function () { savaariSaaf(); return base.apply(this, arguments); }; }

// 3D mein savaari asli3d.js banata hai; yahan dukaan ki tasveer
{ const base = drawVeh; drawVeh = function (v, cx, by, f, s = 1, p = null) {
  if (p && T3.gl && window.A3D && A3D.model('sv_' + v)) return;
  const d = !p && T3.on && t3i('sv_' + v); if (!d) return base.apply(this, arguments);
  const h = (v === 'skate' ? 26 : 46) * s, w = h * d.img.width / d.img.height; ctx.save(); if (v === 'skate' && (vskinForce || P().vskin.skate) === 'neon') ctx.filter = 'hue-rotate(155deg) saturate(1.8) brightness(1.15)'; ctx.drawImage(d.img, cx - w / 2, by - h * (v === 'skate' ? 0.6 : 0.75), w, h); ctx.restore(); }; }
if (T3.on) setTimeout(() => { t3i('sv_skate'); t3i('sv_rocket'); }, 3000);
if (BETA) setTimeout(() => { for (const v of ['skate', 'rocket']) if (!P().vehs.includes(v)) P().vehs.push(v); persist(); }, 1300); // beta: jaanch ke liye dono savaari khuli

// ================= PAANI: sirf Tikku aur Kachhu tairte hain. Tikku ko beech-beech mein saans chahiye, Kachhu ko nahi  ·  ANTARIKSH: robot aur Gubbu bina oxygen =================
const paaniLevel = d => !!(d && (d.water || (THEMES[d.theme] && THEMES[d.theme].water))), TAIRAK = ['fox', 'turtle'];
let _paaniToast = null;
const paaniKaun = c => TAIRAK.includes(c) ? c : 'fox';
{ const base = newPlayer; newPlayer = function (x, y, keep = {}, idx = 0, ch = save.char) {
  const paani = paaniLevel(curDef); let c = ch;
  if (paani) { const k1 = paaniKaun(save.char); c = idx ? (k1 === 'fox' ? 'turtle' : 'fox') : k1; // duo mein hamesha Tikku + Kachhu
    if (!idx && _paaniToast !== curDef) { _paaniToast = curDef; const n = CHARS[ch] ? CHARS[ch].name : '';
      toast(c !== ch ? L2(`💧 ${n} tair nahi sakta! Yahan Tikku khelega. Bulbule = saans`, `💧 ${n} can't swim! Tikku plays here. Bubbles = air`) : c === 'fox' ? L2('🫧 Saans ka dhyan rakho: bulbule pakdo!', '🫧 Watch your air: catch the bubbles!') : L2('🐢 Kachhu ko paani mein saans ki zarurat nahi!', '🐢 Kachhu needs no air in water!'), '#80d8ff'); } }
  const p = base(x, y, keep, idx, c);
  if ((paani && c === 'turtle') || (curDef && curDef.o2 && (c === 'robot' || c === 'gubbu'))) Object.defineProperty(p, 'air', { get: () => AIRMAX(), set() { /* saans ki zarurat nahi */ }, enumerable: true, configurable: true });
  return p; }; }
{ const base = loadLevel; loadLevel = function () { const r = base.apply(this, arguments); if (!paaniLevel(curDef)) _paaniToast = null;
  if (level.water) { // saans ke chhed: Coral Lagoon mein naye, baaki mein jahan faasla zyada ho wahan beech mein
    const khula = x => isSolid(x, 15) && !isSolid(x, 14) && !isSolid(x, 13) && !isSolid(x, 12) && tileAt(x, 14) === '.' && inWater(x * TILE + 16, 14 * TILE);
    if (!curDef.X || curDef.X.mera) curDef.X = { mera: 1, vents: [], tanks: [], geysers: [], zones: [], switches: [], lasers: [], orbs: [], parts: [] };
    const V = curDef.X.vents, door = curDef.X.mera ? 20 : 34; let pich = level.water[0].x1;
    for (let x = pich + 1; x < level.w - 1; x++) { if (V.includes(x)) { pich = x; continue; } if (x - pich >= door && khula(x) && khula(x - 1) && khula(x + 1) && !V.some(v => v > x && v - x < 8)) { V.push(x); pich = x; } }
    V.sort((p, q) => p - q); }
  return r; }; }
{ const base = drawHUD; drawHUD = function () { const c = save.char; if (player && player.ch && player.ch !== c) { save.char = player.ch; try { return base.apply(this, arguments); } finally { save.char = c; } } return base.apply(this, arguments); }; }
POWERS.robot = [['🚀', 'Hawa mein +1 jump, laser (F)', '+1 air jump, eye laser (F)'], ['🛸', 'Drone saathi (sirf Bolt-u)', 'Drone buddy (Bolt-u only)'], ['🫧', 'Space mein oxygen nahi chahiye', 'Needs no oxygen in Space']];
POWERS.gubbu.push(['🫧', 'Space mein oxygen nahi chahiye', 'Needs no oxygen in Space']);
POWERS.fox.push(['🌊', 'Paani mein tairta hai (saans lo)', 'Swims (needs air)']); POWERS.turtle.push(['🌊', 'Paani mein bina saans tairta', 'Swims without air']);

// ================= CHHUPE KAMRE: har world ke lagbhag aadhe level mein, bahar se bilkul pahaadi. Waisi hi NAKLI pahaadiyan bhi =================
// Andar khazane (crystal) wale level ka dwar. Koi darar nahi: bas paas khade ho to kabhi-kabhi ek halki chamak.
const CHHUPE = new Set([1, 2, 4, 6, 8, 10, 13, 15, 17, 19, 21]), CHHUPE_W = { 4: [0, 2, 3, 7], 5: [0, 2, 1, 6], 6: [0, 2, 3, 7], 7: [1, 3, 6, 7], 8: [0, 2, 3, 7], 9: [1, 2, 3, 6] };
const chhupaLv = i => i < NW ? CHHUPE.has(i) : !!(LEVELS[i] && !LEVELS[i].boss && CHHUPE_W[LEVELS[i].world].includes(LEVELS[i].wk));
let _lvI = -1;
{ const base = buildGrid; buildGrid = function (def) {
  const g = base(def), i = _lvI; if (i < 0 || !longOn() || !LEVELS[i] || def.boss) return g;
  const X = def.X, r = makeRng(7100 + i * 97), purane = g.secrets, roke = new Set(); let hid = null;
  const box = (x1, x2, y1 = 12, y2 = 14) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) g[y][x] = '#'; };
  if (X) for (const k of ['vents', 'tanks', 'geysers', 'lasers', 'orbs', 'switches', 'zones', 'flips']) for (const v of X[k] || []) { if (typeof v === 'number') roke.add(v); else if (Array.isArray(v)) { if (k === 'zones') for (let q = v[0]; q <= v[1]; q++) roke.add(q); else roke.add(v[0]); } else { roke.add(v.x); roke.add(v.door); } }
  for (const s of purane) { box(s.x1, s.x2 + 1, s.y1 - 1, s.y2); for (let x = s.x1 - 3; x <= s.x2 + 4; x++) roke.add(x); } // purana kamra = ab thos pahaadi
  const jagah = (a, b, n) => { const C = []; for (let x = Math.max(16, Math.floor(def.w * a)); x < def.w * b - n; x++) { let ok = true; for (let c = x - 3; c <= x + n + 2 && ok; c++) { if (g[15][c] !== '#' || roke.has(c)) ok = false; for (let y = 8; y <= 14 && ok; y++) if (!'.GSHV'.includes(g[y][c])) ok = false; } if (ok) C.push(x); } return C.length ? C[Math.floor(r() * C.length)] : -1; };
  const saaf = (x, n) => { for (let c = x - 1; c <= x + n; c++) for (let y = 11; y <= 14; y++) if (g[y][c] !== '#') g[y][c] = '.'; for (let c = x - 4; c <= x + n + 3; c++) roke.add(c); };
  const khaas = X && X.parts && X.parts.length, N = 9;
  if (chhupaLv(i) || khaas) { let x = -1; for (const [a, b] of [[0.3, 0.72], [0.18, 0.86]]) if (x < 0) x = jagah(a, b, N);
    if (x < 0 && purane[0]) { x = purane[0].x1 - 2; } // jagah na mile to purani hi pahaadi, 2 khaane mota
    if (x >= 0) { const ulta = r() < 0.5, a = ulta ? x + 1 : x, b = ulta ? x + N - 1 : x + N - 2; saaf(x, N); box(x, x + N - 1); for (let y = 13; y <= 14; y++) for (let c = a; c <= b; c++) g[y][c] = '.'; hid = { x1: a, y1: 13, x2: b, y2: 14, ulta }; if (khaas) for (const p of X.parts) { p.x = Math.floor((a + b) / 2) + 1; p.y = 13; } } }
  const nk = hid && !purane.length ? 2 : 1; for (let q = 0; q < nk; q++) { const n = 7 + Math.floor(r() * 4), x = jagah(0.15, 0.9, n); if (x >= 0) { saaf(x, n); box(x, x + n - 1); } } // nakli pahaadi
  g.secrets = hid ? [hid] : []; return g; }; }
{ const base = loadLevel; loadLevel = function (i, keep, def) { _lvI = def === undefined && typeof i === 'number' ? i : -1; try { const r = base.apply(this, arguments); _hidChamak(); return r; } finally { _lvI = -1; } }; }
function _hidChamak() { const s = level && level.secrets[0]; if (!s || s.ulta === undefined) return; for (let x = s.x1 + 2; x <= s.x2 - 1; x++) gems.push({ x: x * TILE + 8, y: 13 * TILE + 6, w: 16, h: 20, phase: x * 0.7, bonus: true }); }
// level.hid: duniya.js ka khazana dwar sirf chhupe kamre mein
{ const base = setupDuniya; setupDuniya = function () { level.hid = !!(level.secrets[0] && level.secrets[0].ulta !== undefined); return base.apply(this, arguments); }; }
// dikhane mein: jab tak mila nahi, kamra thos zameen hai aur andar ki cheezein dikhti nahi
{ const base = renderWorld; renderWorld = function () {
  const S = level && state !== 'title' ? level.secrets.filter(s => !s.found && s.ulta !== undefined) : []; if (!S.length) return base.apply(this, arguments);
  const G = level.grid, pur = [], andar = (x, y) => S.some(s => x >= s.x1 * TILE - 6 && x < (s.x2 + 1) * TILE + 6 && y >= (s.y1 - 1) * TILE && y <= (s.y2 + 1) * TILE + 2), g0 = gems, d0 = diye, dr = door, s0 = level.secrets;
  for (const s of S) for (let y = s.y1; y <= s.y2; y++) for (let x = s.x1; x <= s.x2; x++) { pur.push([y, x, G[y][x]]); G[y][x] = '#'; }
  gems = gems.filter(q => !andar(q.x + 8, q.y + 10)); diye = diye.filter(q => !andar(q.x, q.y - 8)); if (door && andar(door.x + 16, door.y + 30)) door = null; level.secrets = s0.filter(s => !S.includes(s));
  const g1 = gems, d1 = diye; try { return base.apply(this, arguments); } finally { for (const [y, x, c] of pur) G[y][x] = c; if (gems === g1) gems = g0; if (diye === d1) diye = d0; door = dr; level.secrets = s0; } }; }
{ const base = updatePlaying; updatePlaying = function () { const r = base.apply(this, arguments); // ishaara: muh ke paas ruko to halki chamak
  if (state === 'playing' && level) for (const s of level.secrets) if (!s.found && s.ulta !== undefined && frame % 170 === 0) { const ex = (s.ulta ? s.x2 + 1 : s.x1) * TILE, ey = 14.3 * TILE; if (alivePlayers().some(p => Math.abs(p.x + p.w / 2 - ex) < 100 && Math.abs(p.y - ey) < 90)) for (let k = 0; k < 3; k++) particles.push({ x: ex + (Math.random() - 0.5) * 8, y: ey - Math.random() * 26, vx: (s.ulta ? 1 : -1) * 0.3, vy: -0.4, g: 0, r: 1.8, life: 34, color: '#b3e5fc' }); }
  return r; }; }

// ================= PURANI PROGRESS: World 4-9 mein 6 ki jagah 8 level. Purane number naye number par =================
const nayaNo = i => { if (i < NW) return i; const j = i - NW, w = Math.floor(j / 6), k = j % 6; return NW + w * 8 + (k < 4 ? k : k + 2); };
function lv8(sv) { if (!sv || sv.lv8) return sv; const M = o => { const n = {}; for (const k in o || {}) { const m = /^(L?)(\d+)$/.exec(k); n[m ? m[1] + nayaNo(+m[2]) : k] = o[k]; } return n; };
  if (Array.isArray(sv.stars)) { const n = []; sv.stars.forEach((v, i) => { if (v != null) n[nayaNo(i)] = v; }); for (let i = 0; i < n.length; i++) if (n[i] === undefined) n[i] = 0; sv.stars = n; }
  if (sv.times) { sv.times = M(sv.times); for (const k in sv.times) if (+k >= NW) delete sv.times[k]; } /* World 4+ ke level badal gaye: purana time ab barabar nahi */ if (typeof sv.unlocked === 'number') sv.unlocked = nayaNo(sv.unlocked); const q = sv.plus; if (q) for (const k of ['diye', 'mini', 'diyeFull', 'doors', 'room']) if (q[k]) q[k] = M(q[k]); sv.lv8 = 1; return sv; }
if (!save.lv8) { try { for (let i = NW; i < NW + 36; i++) localStorage.removeItem('tikkuRunGhost' + i); } catch (e) { /* koi baat nahi */ }
  lv8(save); save.unlocked = Math.min(save.unlocked, LEVELS.length - 1); persist(); }
{ const base = mergeSave; mergeSave = function (r) { return base.call(this, r ? lv8(JSON.parse(JSON.stringify(r))) : r); }; }

// ---- modes ki chhoti gadbad: Boss Rush ke ant mein 11/10, aur patti ka button ke upar aana
{ const base = runOver; runOver = function () { const r = base.apply(this, arguments); if (rushIdx >= RUSH.length) rushIdx = RUSH.length - 1; return r; }; }
{ const base = drawToasts; drawToasts = function () { if (!toasts.length || !(state === 'result' || state === 'win' || state === 'gameover' || state === 'map')) return base.apply(this, arguments); ctx.save(); ctx.translate(812 - W / 2 * 0.6, 436 - (H - 64) * 0.6); ctx.scale(0.6, 0.6); try { return base.apply(this, arguments); } finally { ctx.restore(); } }; }
