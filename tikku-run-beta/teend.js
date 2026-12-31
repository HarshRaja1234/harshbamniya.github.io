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
const SPS = {"fox":{"src":"chars/foxS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16},"notint":1,"f":[[0,0,133,162,92.4,157.1],[136,0,149,162,107.4,157.1],[288,0,164,162,122.4,157.1],[455,0,164,162,123.4,157.1],[622,0,156,162,115.4,157.1],[781,0,138,162,97.4,157.1],[922,0,137,161,89.4,156.1],[1062,0,141,158,93.4,155.1],[1206,0,158,153,110.4,152.1],[1367,0,170,155,122.4,153.1],[1540,0,172,157,124.4,156.1],[1715,0,173,155,121.4,154.1],[0,165,168,156,111.4,151.1],[171,165,148,159,94.4,154.1],[322,165,180,159,128.4,157.1],[505,165,169,160,116.4,157.1],[677,165,140,160,87.4,155.1]]},"bunny":{"src":"chars/bunnyS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17},"notint":1,"f":[[0,0,96,181,56.3,175.6],[99,0,96,181,56.3,175.6],[198,0,96,181,56.3,175.6],[297,0,96,181,56.3,175.6],[396,0,96,181,57.3,175.6],[495,0,96,181,57.3,175.6],[594,0,96,180,50.3,174.6],[693,0,97,178,50.3,173.6],[793,0,96,172,49.3,169.6],[892,0,96,174,49.3,171.6],[991,0,97,176,50.3,174.6],[1091,0,104,175,51.3,172.6],[1198,0,109,175,51.3,169.6],[1310,0,106,177,51.3,172.6],[1419,0,109,179,57.3,176.6],[1531,0,109,181,57.3,176.6],[1643,0,119,180,59.3,174.6],[1765,0,120,182,55.3,176.6]]},"panda":{"src":"chars/pandaS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16},"notint":1,"f":[[0,0,89,156,52.2,151.3],[92,0,90,156,51.2,151.3],[185,0,90,156,51.2,151.3],[278,0,89,156,52.2,151.3],[370,0,88,156,53.2,151.3],[461,0,88,156,53.2,151.3],[552,0,86,155,44.2,150.3],[641,0,84,153,44.2,149.3],[728,0,83,148,43.2,146.3],[814,0,83,149,43.2,147.3],[900,0,84,151,44.2,150.3],[987,0,98,151,45.2,148.3],[1088,0,103,151,45.2,146.3],[1194,0,100,152,45.2,148.3],[1297,0,107,153,53.2,150.3],[1407,0,106,155,53.2,151.3],[1516,0,109,155,57.2,150.3]]},"owl":{"src":"chars/owlS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17,"fly":[18,19,20,21]},"notint":1,"f":[[0,0,106,137,56.1,132.3],[109,0,104,137,54.1,133.3],[216,0,104,137,54.1,133.3],[323,0,105,137,55.1,132.3],[431,0,106,137,57.1,132.3],[540,0,106,137,57.1,132.3],[649,0,109,137,55.1,134.3],[761,0,102,137,53.1,134.3],[866,0,97,137,51.1,133.3],[966,0,94,137,48.1,133.3],[1063,0,106,137,54.1,134.3],[1172,0,119,135,60.1,133.3],[1294,0,125,135,62.1,132.3],[1422,0,120,135,60.1,133.3],[1545,0,93,139,48.1,134.3],[1641,0,94,139,48.1,134.3],[1738,0,90,138,50.1,133.3],[1831,0,99,143,56.1,138.3],[1933,0,96,137,52.1,132.3],[0,146,93,139,48.1,134.3],[96,146,101,137,55.1,132.3],[200,146,92,137,48.1,132.3]]},"tota":{"src":"chars/totaS3.webp","NX":0,"NY":0,"m":{"idle":[0,1,2,3,4,5],"run":[6,7,8,9,10,11,12,13],"jump":14,"fall":15,"hurt":16,"shoot":17,"fly":[18,19,20,21]},"notint":1,"f":[[0,0,164,150,101.6,148.1],[167,0,168,149,104.6,148.1],[338,0,169,149,105.6,148.1],[510,0,165,150,104.6,148.1],[678,0,163,149,103.6,147.1],[844,0,160,149,100.6,147.1],[1007,0,161,149,96.6,149.1],[1171,0,166,149,101.6,149.1],[1340,0,172,149,106.6,148.1],[1515,0,170,149,104.6,148.1],[1688,0,167,149,102.6,149.1],[1858,0,166,148,102.6,149.1],[0,153,163,147,99.6,147.1],[166,153,158,147,94.6,148.1],[327,153,166,149,103.6,147.1],[496,153,169,151,104.6,149.1],[668,153,164,150,105.6,148.1],[835,153,163,153,103.6,151.1],[1001,153,160,150,98.6,148.1],[1164,153,166,149,103.6,147.1],[1333,153,158,150,97.6,148.1],[1494,153,166,150,103.6,148.1]]}};
function spaceSuit(kind) { const k = kind || save.char, d = SPS[k]; if (!T3.on || !d || typeof curDef === 'undefined' || !curDef || !curDef.o2) return null; if (!d.tint) d.tint = new Map(); if (!d.ok && !d.bad) loadPic(d, d.src); return d.ok ? d : null; }
{ const base = drawPlayer; drawPlayer = function () { T3.pl = 1; try { return base.apply(this, arguments); } finally { T3.pl = 0; } }; }
{ const base = heroSpr; heroSpr = function (cx, by, facing, anim, o, d) { const s = state !== 'chars' && state !== 'gaon' && spaceSuit(o.kind || 'fox'); if (!T3.on || !T3.pl) return base(cx, by, facing, anim, o, s || d);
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
