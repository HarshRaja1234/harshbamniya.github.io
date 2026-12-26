// dushman.js - har duniya ke apne dushman (tasveer wale). gfx.js ke baad load hota hai.
// Har duniya ki ek atlas: 5 line - walk (slime), spiky (hedge), fly (bat), shoot (cactus + goli), swarm (chhota jhund).
// d = har line ka asli munh: L baayi, R daayi, N seedha (kabhi ulta nahi). Frame: [x, y, w, h, ax, ay] 3x texture px.
const ENM = {
  meadow: { d: 'LLLLRL', m: {"walk":[[0,0,112,90,60.1,90.0],[115,0,113,91,61.2,91.2],[231,0,123,92,73.4,92.9],[357,0,126,68,71.2,68.7]],"spiky":[[0,95,114,90,59.3,90.0],[117,95,110,89,62.9,89.3],[230,95,91,90,44.8,90.7],[324,95,100,76,47.7,76.3]],"fly":[[0,188,84,84,42.1,42.0],[87,188,85,70,42.6,35.5],[175,188,84,72,42.3,36.2],[262,188,75,82,37.5,41.4]],"shoot":[[0,275,69,114,34.7,114.0],[72,275,69,113,34.8,113.7],[144,275,92,114,60.0,114.0],[239,275,76,82,30.4,82.9],[318,275,13,14,6.8,7.1]],"swarm":[[0,392,44,45,15.6,45.0],[47,392,44,45,16.5,45.0],[94,392,44,45,16.1,45.9],[141,392,49,26,22.9,26.8]]} },
  autumn: { d: 'NNLLLN', m: {"walk":[[0,0,93,90,41.8,90.0],[96,0,91,90,41.8,90.5],[190,0,98,91,42.0,91.3],[291,0,117,53,65.5,53.8]],"spiky":[[0,94,92,90,42.7,90.0],[95,94,93,92,44.3,92.9],[191,94,114,104,57.2,104.1],[308,94,127,76,57.5,76.5]],"fly":[[0,201,103,84,51.7,42.0],[106,201,111,71,55.5,35.8],[220,201,96,88,48.4,44.5],[319,201,101,69,50.7,34.8]],"shoot":[[0,292,97,114,43.6,114.0],[100,292,102,116,44.8,116.7],[205,292,125,112,73.4,112.8],[333,292,107,72,50.3,72.0],[443,292,38,38,19.0,19.0]],"swarm":[[0,411,75,45,38.7,45.0],[78,411,76,48,48.5,48.9],[157,411,81,46,43.4,46.6],[241,411,82,34,46.4,34.6]]} },
  night: { d: 'NLRRRR', m: {"walk":[[0,0,70,90,41.4,90.0],[73,0,73,90,30.6,90.3],[149,0,76,90,32.4,90.3],[228,0,85,59,42.6,59.0]],"spiky":[[0,93,93,90,45.4,90.0],[96,93,92,90,45.9,90.0],[191,93,78,81,39.8,81.3],[272,93,97,63,46.5,64.0]],"fly":[[0,186,83,84,41.6,42.0],[86,186,61,100,30.5,50.1],[150,186,98,66,49.4,33.1],[251,186,67,87,33.8,43.6]],"shoot":[[0,289,120,114,58.1,114.0],[123,289,121,113,62.0,113.5],[247,289,175,114,62.7,114.5],[425,289,111,106,54.9,106.7],[539,289,54,44,27.4,22.1]],"swarm":[[0,406,41,45,12.6,45.0],[44,406,41,45,12.9,45.5],[88,406,43,40,12.7,40.3],[134,406,56,24,12.6,24.2]]} },
  space: { d: 'NNNRNR', m: {"walk":[[0,0,92,90,47.3,90.0],[95,0,95,89,46.8,89.6],[193,0,98,92,48.7,92.2],[294,0,101,63,50.4,63.7]],"spiky":[[0,95,88,90,37.8,90.0],[91,95,87,86,45.3,86.7],[181,95,92,97,47.7,97.6],[276,95,100,77,49.7,77.7]],"fly":[[0,195,110,84,55.0,42.0],[113,195,109,84,54.8,42.0],[225,195,107,102,53.7,51.3],[335,195,109,118,54.6,59.1]],"shoot":[[0,316,135,114,48.8,114.0],[138,316,147,116,49.0,116.9],[288,316,201,121,49.6,121.4],[492,316,144,140,67.9,140.9],[639,316,76,49,38.4,24.6]],"swarm":[[0,459,65,45,31.3,45.0],[68,459,49,47,23.4,47.4],[120,459,49,46,25.7,46.5],[172,459,41,44,21.8,44.1]]} },
  candy: { d: 'NNNRNN', m: {"walk":[[0,0,97,90,61.1,90.0],[100,0,109,67,48.4,67.9],[212,0,93,79,45.9,79.5],[308,0,126,52,68.4,53.0]],"spiky":[[0,93,47,90,24.7,90.0],[50,93,49,90,25.5,90.3],[102,93,84,97,41.7,97.7],[189,93,73,66,27.3,66.5]],"fly":[[0,193,84,84,42.2,42.0],[87,193,84,85,42.0,42.6],[174,193,91,85,45.6,42.6],[268,193,96,79,48.0,39.6]],"shoot":[[0,281,81,114,39.1,114.0],[84,281,80,105,47.9,105.4],[167,281,140,101,46.2,101.3],[310,281,109,90,54.6,90.6],[422,281,21,35,10.8,17.6]],"swarm":[[0,398,66,45,33.0,45.0],[69,398,66,44,34.3,44.8],[138,398,67,50,41.1,50.1],[208,398,75,33,27.5,33.4]]} },
  sky: { d: 'NNLNNN', m: {"walk":[[0,0,106,90,59.1,90.0],[109,0,106,90,58.1,90.0],[218,0,108,103,54.3,103.3],[329,0,127,63,63.6,63.8]],"spiky":[[0,106,104,90,49.4,90.0],[107,106,106,90,57.8,90.0],[216,106,119,104,54.5,104.2],[338,106,104,73,55.5,73.1]],"fly":[[0,213,95,84,47.8,42.0],[98,213,95,84,47.9,42.0],[196,213,85,61,42.8,30.7],[284,213,77,53,38.5,26.6]],"shoot":[[0,300,141,114,74.8,114.0],[144,300,136,114,74.4,114.5],[283,300,136,139,97.1,139.8],[422,300,140,95,70.6,95.7],[565,300,48,37,24.2,18.5]],"swarm":[[0,442,52,45,25.4,45.0],[55,442,60,50,30.5,50.7],[118,442,55,48,27.2,48.5],[176,442,53,46,22.1,46.6]]} },
  city: { d: 'NNRRRR', m: {"walk":[[0,0,65,90,33.2,90.0],[68,0,78,92,40.1,92.7],[149,0,84,105,30.7,105.3],[236,0,91,57,49.8,58.0]],"spiky":[[0,108,91,90,55.6,90.0],[94,108,83,93,51.9,93.5],[180,108,116,108,54.7,108.6],[299,108,90,89,53.9,89.7]],"fly":[[0,219,79,84,40.0,42.0],[82,219,80,68,40.3,34.0],[165,219,65,70,32.6,35.2],[233,219,73,63,36.8,31.7]],"shoot":[[0,306,64,114,32.3,114.0],[67,306,78,114,39.5,114.0],[148,306,113,114,32.1,114.0],[264,306,73,108,41.6,108.5],[340,306,59,31,29.7,15.9]],"swarm":[[0,423,56,45,29.5,45.0],[59,423,55,45,30.4,45.9],[117,423,64,44,37.8,44.1],[184,423,81,26,45.3,26.7]]} },
  ocean: { d: 'NNNRRR', m: {"walk":[[0,0,140,90,50.9,90.0],[143,0,141,90,54.1,90.9],[287,0,141,128,45.1,128.5],[431,0,143,67,71.1,67.2]],"spiky":[[0,131,98,90,49.3,90.0],[101,131,107,94,54.4,94.2],[211,131,114,103,56.5,103.8],[328,131,103,91,43.8,91.6]],"fly":[[0,237,84,84,42.0,42.0],[87,237,64,85,32.1,42.8],[154,237,104,86,52.1,43.0],[261,237,73,78,36.6,39.3]],"shoot":[[0,326,81,114,40.5,114.0],[84,326,83,114,40.5,114.0],[170,326,136,114,40.6,114.0],[309,326,85,107,40.5,107.7],[397,326,45,26,22.7,13.0]],"swarm":[[0,443,65,45,33.0,45.0],[68,443,66,52,31.7,52.3],[137,443,74,44,37.0,44.0],[214,443,80,48,41.0,48.3]]} },
  lava: { d: 'LLLNNR', m: {"walk":[[0,0,105,90,53.2,90.0],[108,0,107,69,53.0,69.7],[218,0,107,100,54.0,100.7],[328,0,108,41,63.3,41.0]],"spiky":[[0,103,130,90,78.1,90.0],[133,103,133,104,77.8,104.8],[269,103,142,120,77.9,120.9],[414,103,132,107,79.1,107.4]],"fly":[[0,226,81,84,40.9,42.0],[84,226,86,71,43.1,35.5],[173,226,74,84,37.2,42.1],[250,226,59,67,29.9,33.6]],"shoot":[[0,313,115,114,57.4,114.0],[118,313,115,129,57.6,129.7],[236,313,116,144,57.6,144.5],[355,313,115,86,58.1,86.9],[473,313,72,57,43.0,57.2]],"swarm":[[0,460,32,45,17.3,45.0],[35,460,32,46,16.7,46.1],[70,460,32,41,18.9,41.4],[105,460,50,27,25.2,27.7]]} },
  cave: { d: 'NLLRLN', m: {"walk":[[0,0,91,90,51.8,90.0],[94,0,98,69,51.3,69.5],[195,0,79,78,40.3,78.6],[277,0,107,58,53.9,58.8]],"spiky":[[0,93,107,90,67.8,90.0],[110,93,106,89,66.7,89.3],[219,93,101,108,56.5,108.5],[323,93,110,79,77.9,79.2]],"fly":[[0,204,98,84,49.2,42.0],[101,204,113,78,56.8,39.3],[217,204,87,74,44.0,37.1],[307,204,87,84,44.0,42.1]],"shoot":[[0,291,101,114,52.6,114.0],[104,291,123,139,63.9,139.1],[230,291,109,127,57.2,127.8],[342,291,101,95,52.0,95.6],[446,291,40,40,20.3,20.1]],"swarm":[[0,433,60,45,35.0,45.0],[63,433,84,53,56.3,53.6],[150,433,65,40,34.2,40.9],[218,433,69,32,43.6,32.0]]} },
  snow: { d: 'LNRRNN', m: {"walk":[[0,0,77,90,36.5,90.0],[80,0,77,90,37.5,90.3],[160,0,92,60,39.3,60.5],[255,0,97,53,46.5,53.8]],"spiky":[[0,93,87,90,43.6,90.0],[90,93,102,100,50.1,100.8],[195,93,118,120,57.9,120.4],[316,93,99,97,58.2,98.0]],"fly":[[0,216,81,84,40.7,42.0],[84,216,78,77,39.0,38.7],[165,216,72,73,36.0,36.6],[240,216,82,77,41.3,38.7]],"shoot":[[0,303,113,113,57.0,114.0],[116,303,79,137,40.9,137.3],[198,303,124,113,36.2,113.3],[325,303,130,68,69.6,68.8],[458,303,35,35,17.6,17.7]],"swarm":[[0,443,41,45,21.2,45.0],[44,443,41,46,20.2,47.0],[88,443,41,45,20.7,45.5],[132,443,54,35,26.8,35.7]]} },
  desert: { d: 'NLLRRR', m: {"walk":[[0,0,148,90,103.9,90.0],[151,0,91,90,45.8,91.0],[245,0,121,90,67.8,90.0],[369,0,146,122,83.3,122.1],[518,0,156,64,118.2,64.7]],"spiky":[[0,125,112,90,60.1,90.0],[115,125,112,88,63.5,88.7],[230,125,113,94,65.2,94.3],[346,125,106,88,73.2,88.7]],"fly":[[0,222,78,84,39.1,42.0],[81,222,73,66,36.9,33.3],[157,222,77,67,38.9,33.9],[237,222,66,73,33.0,36.6]],"shoot":[[0,309,96,114,47.4,114.0],[99,309,105,117,53.1,117.8],[207,309,120,110,23.2,110.9],[330,309,91,86,44.3,86.5],[424,309,47,19,23.9,9.8]],"swarm":[[0,429,46,45,16.8,45.0],[49,429,47,47,21.5,47.2],[99,429,47,46,23.1,46.4],[149,429,58,39,29.6,39.6]]} },
  jungle: { d: 'LLLRLN', m: {"walk":[[0,0,100,90,50.8,90.0],[103,0,118,108,89.8,108.1],[224,0,114,103,64.1,103.9],[341,0,134,52,72.0,53.0]],"spiky":[[0,111,66,90,31.0,90.0],[69,111,67,89,30.0,89.3],[139,111,77,93,38.4,93.2],[219,111,80,71,49.2,71.6]],"fly":[[0,207,81,84,40.7,42.0],[84,207,86,55,43.3,27.9],[173,207,72,88,36.0,44.3],[248,207,73,70,36.6,35.3]],"shoot":[[0,298,88,114,36.9,114.0],[91,298,89,141,36.1,141.4],[183,298,87,115,41.6,115.3],[273,298,111,62,45.0,62.9],[387,298,45,30,22.7,15.2]],"swarm":[[0,442,47,45,30.1,45.0],[50,442,47,47,29.2,47.7],[100,442,47,45,31.6,45.9],[150,442,54,23,28.6,23.5]]} },
};
const ENM_W = { day: 'meadow', sunset: 'meadow', ulta: 'meadow', night: 'night', snow: 'snow', icecave: 'snow',
  cave: 'cave', crystal: 'cave', sky: 'sky', clouds: 'sky', lava: 'lava', volcano: 'lava', water: 'ocean', deepsea: 'ocean',
  desert: 'desert', dunes: 'desert', temple: 'jungle', jungle: 'jungle', city: 'city', neon: 'city', storm: 'city',
  autumn: 'autumn', candy: 'candy', moon: 'space', space: 'space' };
const ENM_ROLE = ['walk', 'spiky', 'fly', 'shoot', 'swarm'];
function enmWorld() {
  if (typeof GFX === 'undefined' || !GFX.spr || !level) return null;
  const w = ENM_W[level.themeName], d = w && ENM[w];
  if (!d) return null;
  loadPic(d, 'enemies/' + w + '.webp');
  return d.ok ? d : null;
}
function _enmNear(e, dx, dy) {
  for (const p of alivePlayers()) if (Math.abs(p.x + p.w / 2 - e.x - e.w / 2) < dx && Math.abs(p.y - e.y) < dy) return true;
  return false;
}
function enemySpr(e, d) {
  if (e.type === 'fish' && d !== ENM.ocean) { loadPic(ENM.ocean, 'enemies/ocean.webp'); return ENM.ocean.ok && enemySpr(e, ENM.ocean); } // samundar ke bahar bhi machhli nayi hi (Level 58)
  const role = { slime: 'walk', hedge: 'spiky', bat: 'fly', cactus: 'shoot', swarm: 'swarm',
                 fish: d === ENM.ocean ? 'fly' : null }[e.type];
  const fr = role && d.m[role]; if (!fr) return false;
  const ri = ENM_ROLE.indexOf(role), nat = { L: -1, R: 1, N: 0 }[d.d[ri]];
  const n = fr.length, dead = e.dead && !e.flip;
  let fi;
  if (role === 'shoot') fi = dead ? n - 2 : e.shootT > 0 ? n - 3 : e.cd < 22 ? 1 : 0;
  else if (role === 'swarm') fi = dead ? n - 1 : Math.floor(e.anim * 0.9) % (n - 1);
  else if (dead) fi = n - 1;
  else if (!e.dead && _enmNear(e, role === 'fly' ? 80 : 64, 60)) fi = n - 2;
  else fi = Math.floor(e.anim * (role === 'fly' ? 0.9 : 0.6)) % (n - 2);
  const [fx, fy, fw, fh, ax, ay] = fr[fi];
  const face = role === 'shoot' ? (e.face || -1) : e.vx > 0 ? 1 : -1;
  const cx = e.x + e.w / 2, by = e.y + e.h;
  if (!e.dead && role !== 'fly') drawShadow(cx, by, role === 'swarm' ? 6 : 13);
  ctx.save(); ctx.translate(cx, by);
  if (e.flip) ctx.scale(1, -1), ctx.translate(0, e.h);
  if (role === 'fly') ctx.translate(0, -e.h / 2);
  if (nat && nat !== face) ctx.scale(-1, 1);
  if (role === 'walk' && !e.dead) { const s = Math.sin(e.anim * 1.2) * 0.04; ctx.scale(1 + s, 1 - s); }
  ctx.drawImage(d.img, fx, fy, fw, fh, -ax / 3, -ay / 3, fw / 3, fh / 3);
  ctx.restore();
  return true;
}
// kaante/goliyan: us duniya ki apni goli (beej, nariyal, barf ka gola ...)
function gfxThorn(tn) {
  const d = enmWorld(); const fr = d && d.m.shoot; if (!fr || fr.length < 5) return false;
  const [fx, fy, fw, fh, ax, ay] = fr[fr.length - 1], nat = { L: -1, R: 1, N: 0 }[d.d[5]], dir = Math.sign(tn.vx) || 1;
  ctx.save(); ctx.translate(tn.x + tn.w / 2, tn.y + 3);
  if (nat && nat !== dir) ctx.scale(-1, 1);
  if (!nat) ctx.rotate(frame * 0.2 * dir);
  const k = Math.min(1, 14 / (fw / 3));
  ctx.drawImage(d.img, fx, fy, fw, fh, -ax / 3 * k, -ay / 3 * k, fw / 3 * k, fh / 3 * k);
  ctx.restore();
  return true;
}
{ const base = drawEnemies; drawEnemies = function () {
  const d = enmWorld(); if (!d) return base();
  const rest = [];
  for (const e of enemies) if (e.active && !enemySpr(e, d)) rest.push(e);
  if (rest.length) { const all = enemies; enemies = rest; try { base(); } finally { enemies = all; } }
}; }

// ---- BOSS tasveer wale: 7 frame = khada, chalna, hamla, chot, gussa (aakhri jaan), haar, goli ----
const BSPR = {
  magmo: { f: [[0,0,263,300,127.1,300.0],[266,0,307,296,140.5,296.3],[576,0,346,295,213.3,295.2],[925,0,273,285,129.9,285.2],[1201,0,301,307,159.7,307.4],[1505,0,300,214,147.9,214.1],[1808,0,120,66,60.2,33.1]] },
  frosto: { f: [[0,0,288,300,138.6,300.0],[291,0,335,305,136.1,305.8],[629,0,404,247,197.2,247.3],[1036,0,298,293,143.3,293.6],[1337,0,344,329,173.5,329.5],[1684,0,358,234,173.7,234.6],[2045,0,149,67,74.7,33.6]] },
  bijli: { f: [[0,0,244,252,119.5,252.0],[247,0,274,216,156.3,216.5],[524,0,323,248,122.7,248.9],[850,0,241,205,113.8,205.4],[1094,0,300,268,158.2,268.9],[1397,0,243,134,121.3,134.9],[1643,0,112,63,56.1,31.9]] },
  baadal: { f: [[0,0,273,300,148.5,300.0],[276,0,329,295,221.3,295.6],[608,0,350,327,203.6,327.3],[961,0,281,289,130.1,289.6],[1245,0,323,313,161.7,313.6],[1571,0,306,193,126.5,193.6],[1880,0,130,69,65.5,34.6]] },
  octo: { f: [[0,0,308,300,150.8,300.0],[311,0,317,279,147.1,279.3],[631,0,351,309,216.8,309.8],[985,0,291,293,159.0,293.1],[1279,0,340,328,169.0,328.7],[1622,0,343,181,169.0,181.0],[1968,0,116,67,58.3,33.9]] },
  robo: { f: [[0,0,299,330,138.7,330.0],[302,0,350,333,141.9,333.6],[655,0,423,322,267.4,322.7],[1081,0,311,318,148.1,318.5],[1395,0,362,336,181.3,336.7],[1760,0,343,182,191.0,182.9],[2106,0,155,84,77.5,42.4]] },
  dragon: { f: [[0,0,323,330,177.6,330.0],[326,0,419,313,241.6,313.9],[748,0,432,305,265.9,305.5],[1183,0,314,304,185.8,304.3],[1500,0,389,347,191.8,347.3],[1892,0,361,171,163.9,171.9],[2256,0,147,75,73.7,37.9]] },
  ufo: { f: [[0,0,280,252,140.9,252.0],[283,0,278,238,149.5,238.3],[564,0,376,308,249.4,308.5],[943,0,279,256,122.0,256.8],[1225,0,332,275,165.6,275.2],[1560,0,271,237,101.7,237.2],[1834,0,120,61,60.2,30.9]] },
  ghadi: { f: [[0,0,280,360,182.0,360.0],[283,0,350,350,220.8,350.1],[636,0,409,350,313.6,350.7],[1048,0,308,347,156.5,347.0],[1359,0,309,380,150.6,380.4],[1671,0,334,235,169.7,235.1],[2008,0,140,72,70.2,36.2]] },
  saya: { f: [[0,0,254,360,134.8,360.0],[257,0,342,331,214.7,331.5],[602,0,412,344,309.4,344.2],[1017,0,290,335,175.9,335.3],[1310,0,363,365,206.6,365.1],[1676,0,346,192,158.9,193.0],[2025,0,153,73,76.6,36.7]] },
};
const BOSS_ATTACK = new Set(['slide', 'dive', 'aim', 'rain', 'wind']);
const BOSS_DEAD = { magmo: [0.4, 0.85], frosto: [0.4, 0.85], bijli: [0.4, 0.85], baadal: [0.6, 0.5] }; // haar ka pichkana (wapas seedha karne ke liye)
function bossSprReady(b) {
  if (typeof GFX === 'undefined' || !GFX.spr || !b) return null;
  const d = BSPR[b.kind]; if (!d) return null;
  loadPic(d, 'bosses/' + b.kind + '.webp');
  return d.ok ? d : null;
}
function bossSpr(b, d) {
  const rage = b.hp <= Math.max(1, Math.ceil(b.maxHp / 3));
  let fi;
  if (b.dead) fi = 5;
  else if (b.invuln > 0 || b.flash > 0 || b.mode === 'stun') fi = 3;
  else if (BOSS_ATTACK.has(b.mode)) fi = 2;
  else if (rage) fi = 4;
  else fi = (Math.abs(b.vx) > 0.3 || b.mode === 'hover' || b.mode === 'rise' || b.mode === 'sink') ? (Math.floor(frame / 14) % 2) : (Math.floor(frame / 40) % 2);
  const [fx, fy, fw, fh, ax, ay] = d.f[fi];
  ctx.save();
  if (b.dead) { // haar wala pose khud hi gira hua hai: pichkana wapas
    const [a, c] = BOSS_DEAD[b.kind] || [0.5, 0.5], k = Math.min(1, b.dead / 100);
    ctx.scale(1 / (1 + k * a), 1 / Math.max(0.15, 1 - k * c));
  }
  if (b.face > 0) ctx.scale(-1, 1);
  if (fi === 3 && frame % 8 < 3) ctx.globalAlpha *= 0.55; // chot lagne par timtimana
  ctx.drawImage(d.img, fx, fy, fw, fh, -ax / 3, -ay / 3, fw / 3, fh / 3);
  ctx.restore();
}
// boss ki goli: sheet ka aakhri (7th) tukda. (x,y) beech, w = chaudai, rot = disha. false = purani drawing chalao
function gfxBossShot(x, y, w, rot) {
  const d = typeof boss !== 'undefined' && boss && bossSprReady(boss); if (!d) return false;
  const [fx, fy, fw, fh] = d.f[6], h = w * fh / fw;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); if (Math.cos(rot || 0) < -0.01) ctx.scale(1, -1); // ulta na dikhe
  const p = 1 + Math.sin(frame * 0.4 + x * 0.05) * 0.06; ctx.scale(p, p);
  ctx.drawImage(d.img, fx, fy, fw, fh, -w + h / 2, -h / 2, w, h); // gola (daayi taraf) theek (x,y) par, poonch peeche
  ctx.restore(); return true;
}
for (const name of ['drawMagmoBody', 'drawFrostoBody', 'drawBijliBody', 'drawBaadalBody', 'drawGBBody']) {
  const base = window[name]; if (typeof base !== 'function') continue;
  window[name] = function (b, hurt) { const d = bossSprReady(b); if (d) return bossSpr(b, d); return base(b, hurt); };
}

// gussa dushman: peecha karte waqt sar par laal "!" (pehli baar dekhte hi uchhalta hai)
{ const base = drawEnemies; drawEnemies = function () {
  base();
  for (const e of enemies) if (e.chase && !e.dead && e.active) {
    const jump = e.alertT > 0 ? Math.sin((30 - e.alertT) / 30 * Math.PI) * 8 : 0, x = e.x + e.w / 2, y = e.y - 12 - jump;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(x + 1, y + 1, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 1.5, y - 5, 3, 6); ctx.fillRect(x - 1.5, y + 3, 3, 2.5);
  }
}; }

// ---- tasveerein pehle se lao, taaki purana chehra kabhi na dikhe ----
// title par: pehle kirdaar, phir dushman, phir boss (ek-ek karke). Level shuru hone se pehle us level ki tasveerein aa jaayen (8 second tak ruko).
function levelPics() {
  const L = [SPR[save.char] || SPR.fox], w = level && ENM_W[level.themeName];
  if (w && ENM[w]) { loadPic(ENM[w], 'enemies/' + w + '.webp'); L.push(ENM[w]); }
  if (level && enemies.some(e => e.type === 'fish')) { loadPic(ENM.ocean, 'enemies/ocean.webp'); L.push(ENM.ocean); }
  if (boss && BSPR[boss.kind]) { loadPic(BSPR[boss.kind], 'bosses/' + boss.kind + '.webp'); L.push(BSPR[boss.kind]); }
  return L;
}
let picHold = 0;
{ const base = update; update = function () {
  if (state === 'ready' && GFX.spr && !isAutotest) {
    if (picHold < 480 && levelPics().some(d => !d.ok && !d.bad)) { picHold++; stateTimer = 0; }
  } else picHold = 0;
  base();
}; }
{ const base = render; render = function () {
  base();
  if (state === 'ready' && picHold > 30 && stateTimer < 3) text(L2('Tasveerein aa rahi hain...', 'Loading pictures...'), W / 2, H - 30, 16, '#ffe082');
}; }
if (GFX.spr) setTimeout(() => {
  const q = [...Object.keys(ENM).map(w => [ENM[w], 'enemies/' + w + '.webp']), ...Object.keys(BSPR).map(k => [BSPR[k], 'bosses/' + k + '.webp'])];
  const next = () => { const x = q.shift(); if (!x) return; const im = loadPic(x[0], x[1]); if (x[0].ok || x[0].bad) return next();
    im.addEventListener('load', next, { once: true }); im.addEventListener('error', next, { once: true }); };
  next();
}, 1500);

// ---- chhote nishaan (leaderboard, topper) mein bhi asli chehra ----
{ const base = drawCharIcon; drawCharIcon = function (id, x, y) {
  const d = GFX.spr && SPR[SPR[id] ? id : 'fox']; if (!d || !d.ok) return base(id, x, y);
  const [fx, fy, fw] = d.f[0], s = Math.min(fw, 84), k = 24 / s;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill(); ctx.clip();
  ctx.drawImage(d.img, fx + fw - s, fy, s, s, x - 12, y - 12, s * k, s * k); ctx.restore();
}; }

// haara hua boss hawa mein latka na rahe, zameen mein dhanse bhi nahi: seedha zameen par gire
{ const base = updateBoss; updateBoss = function () {
  const b = boss, y0 = b && b.y, dead = b && b.dead && !b.gone; base();
  if (dead && b.dead && !b.gone && bossSprReady(b)) { const g = 15 * TILE - b.h; b.y = y0 < g ? Math.min(g, y0 + 6) : g; }
}; }

// keyboard / headset ki key se touch button chhup gaye the? screen chhoote hi wapas (pehle app dobara kholni padti thi)
window.addEventListener('touchstart', () => { if (!touchMode) setTouchMode(true); }, { passive: true, capture: true });

// Andhera Saya kaala hai aur uska level bhi: andhere ke upar halki baingani chamak aur uski tasveer, taaki dikhe kahan hai
{ const base = drawLighting; drawLighting = function (th) {
  base(th);
  const b = typeof boss !== 'undefined' && boss, d = b && b.kind === 'saya' && !b.gone && bossSprReady(b); if (!d) return;
  const cx = b.x + b.w / 2 - Math.round(cam.x), by = b.y + b.h, cy = by - 55;
  ctx.save();
  if (!b.dead) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 105);
    g.addColorStop(0, 'rgba(150,80,230,0.42)'); g.addColorStop(1, 'rgba(90,30,160,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 105, cy - 105, 210, 210); ctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = 0.75; ctx.translate(cx, by); if (b.dead) { const k = Math.min(1, b.dead / 100); ctx.globalAlpha = 0.75 * (1 - k * 0.5); ctx.scale(1 + k * 0.4, 1 - k * 0.85); }
  bossSpr(b, d); ctx.restore();
}; }
