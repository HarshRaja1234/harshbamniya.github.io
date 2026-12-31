// =====================================================
//  naya.js - Tikku Run ki apni pehchaan:
//  do raaste wale tukde, slow-motion + hit-stop (juice), 🗺️ Yatra ka naksha, 🏡 Tikku ka Gaon
//  (game.js, plus.js, gfx.js, dushman.js ke baad chalti hai)
// =====================================================

// ---------- naye tukde: DO RAASTE (upar khazana, neeche dushman) ----------
CHUNKS.push(
  // spring se upar patli patti: gems aur khazana; neeche dushman aur cactus
  { min: 0.25, f(L, x, r, d) {
    L.ground(x, x + 25); L.set(x + 2, 15, 'J'); L.row(x + 4, 9, '='.repeat(18)); L.row(x + 6, 8, 'GGGGG'); L.row(x + 14, 8, 'GGGG'); L.row(x + 12, 5, 'BCB');
    L.set(x + 8, 14, 'S'); L.set(x + 14, 14, d > 0.5 ? 'H' : 'S'); L.set(x + 20, 14, 'Y'); return 26; } },
  // seedhi jaisi patliyon se upar chadho (gems), ya neeche kaante aur dushman ke beech se
  { min: 0.45, f(L, x, r, d) {
    L.ground(x, x + 24); L.row(x + 6, 14, '^^^'); L.set(x + 11, 14, 'H'); L.row(x + 15, 14, '^^^'); L.set(x + 20, 14, 'S');
    L.row(x + 3, 12, '==='); L.row(x + 7, 10, '===='); L.row(x + 13, 10, '===='); L.row(x + 19, 12, '===');
    L.row(x + 8, 9, 'GGG'); L.row(x + 14, 9, 'GGG'); return 25; } },
);

// ---------- juice: slow-motion, hit-stop, fade ----------
let hitStop = 0, slowT = 0, lastBossHp = null, fadeT = 0, lastState = state;
{ const base = update; update = function () {
  if (hitStop > 0) { hitStop--; pressed.clear(); return; }
  if (slowT > 0) { slowT--; if (slowT % 2) { pressed.clear(); return; } }
  base();
  const hp = boss && !boss.dead ? boss.hp : null;
  if (hp !== null && lastBossHp !== null && hp < lastBossHp) slowT = 26; // boss ko chot: ek pal dheema
  if (boss && boss.dead && lastBossHp !== null && lastBossHp > 0) slowT = 50;
  lastBossHp = boss ? (boss.dead ? 0 : boss.hp) : null;
  lastState = state;
}; }
// dushman marne par ek pal ka "thhakk" (hit-stop) - maar mein wazan lagta hai
{ const base = killEnemy; killEnemy = function (e, flip) { base(e, flip); if (!isAutotest && state === 'playing') hitStop = Math.max(hitStop, 3); }; }
{ const base = render; render = function () {
  base();
  if (slowT > 0 && state === 'playing') { ctx.fillStyle = `rgba(255,240,200,${Math.min(0.12, slowT / 200)})`; ctx.fillRect(0, 0, W, H); }
}; }

// ---------- 🗺️ Yatra ka naksha (purane kaagaz par) ----------
function drawYatraBg(pg) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 620);
  g.addColorStop(0, '#f6e7c1'); g.addColorStop(0.7, '#e8cf98'); g.addColorStop(1, '#b98a4e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { // kaagaz ke daag
    const x = (i * 137.5) % W, y = (i * 89.3 + (i % 7) * 31) % H;
    ctx.fillStyle = `rgba(120,80,30,${0.03 + (i % 5) * 0.008})`; ctx.beginPath(); ctx.arc(x, y, 6 + (i % 9) * 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,55,20,0.55)'; ctx.fillStyle = 'rgba(90,55,20,0.12)'; ctx.lineWidth = 2;
  const ink = (fn) => { ctx.beginPath(); fn(); ctx.stroke(); };
  if (pg === 0) {
    for (let k = 0; k < 6; k++) { const x = 40 + k * 46, y = 175; ink(() => { ctx.moveTo(x, y); ctx.lineTo(x + 24, y - 40 - (k % 2) * 12); ctx.lineTo(x + 48, y); }); ink(() => { ctx.moveTo(x + 18, y - 30 - (k % 2) * 9); ctx.lineTo(x + 24, y - 40 - (k % 2) * 12); ctx.lineTo(x + 30, y - 30 - (k % 2) * 9); }); }
    for (let k = 0; k < 8; k++) { const x = 560 + k * 48, y = 178 + (k % 2) * 8; ink(() => { ctx.moveTo(x, y); ctx.lineTo(x, y - 14); }); ctx.beginPath(); ctx.arc(x, y - 20, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    for (let k = 0; k < 7; k++) { const x = 300 + k * 70, y = 300 + (k % 2) * 10; ink(() => { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 30, y - 22, x + 60, y); }); }
    for (let k = 0; k < 5; k++) { const x = 60 + k * 60, y = 420; ink(() => { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 15, y - 8, x + 30, y); ctx.quadraticCurveTo(x + 45, y + 8, x + 60, y); }); }
  } else if (pg === 1) {
    for (let row = 0; row < 4; row++) for (let k = 0; k < 9; k++) { const x = 30 + k * 105 + (row % 2) * 50, y = 90 + row * 110; ink(() => { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 15, y - 10, x + 30, y); ctx.quadraticCurveTo(x + 45, y + 10, x + 60, y); }); }
    ink(() => { ctx.moveTo(820, 200); ctx.lineTo(880, 200); ctx.lineTo(870, 214); ctx.lineTo(830, 214); ctx.closePath(); ctx.moveTo(850, 200); ctx.lineTo(850, 168); ctx.lineTo(872, 194); ctx.lineTo(850, 194); });
  } else {
    for (let k = 0; k < 40; k++) { const x = (k * 211) % W, y = 70 + (k * 97) % 380, s = 3 + (k % 3); ink(() => { ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }); }
    ctx.beginPath(); ctx.arc(820, 130, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ink(() => { ctx.ellipse(820, 130, 56, 12, -0.3, 0, Math.PI * 2); });
    ctx.beginPath(); ctx.arc(120, 410, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // disha-soochak (compass)
  const cx = W - 70, cy = H - 120;
  ctx.strokeStyle = 'rgba(90,55,20,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(198,40,40,0.8)'; ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx + 6, cy); ctx.lineTo(cx - 6, cy); ctx.fill();
  ctx.fillStyle = 'rgba(90,55,20,0.8)'; ctx.beginPath(); ctx.moveTo(cx, cy + 30); ctx.lineTo(cx + 6, cy); ctx.lineTo(cx - 6, cy); ctx.fill();
  text(lang === 'hi' ? 'U' : 'N', cx, cy - 40, 13, '#5d3a14');
  // kinare ki dohri lakeer
  ctx.strokeStyle = 'rgba(110,60,20,0.75)'; ctx.lineWidth = 4; ctx.strokeRect(8, 8, W - 16, H - 16);
  ctx.lineWidth = 1.5; ctx.strokeRect(16, 16, W - 32, H - 32);
}

// ---------- 🏡 Tikku ka Gaon: sikke laga ke gaon dobara basao ----------
const GAON = [
  { id: 'ghar', cost: 5, hi: 'Tikku ka Ghar', en: "Tikku's Home" },
  { id: 'kuan', cost: 8, hi: 'Kuan', en: 'Well' },
  { id: 'ped', cost: 10, hi: 'Bargad aur Jhoola', en: 'Banyan & Swing' },
  { id: 'chaupal', cost: 15, hi: 'Chaupal', en: 'Village Square' },
  { id: 'diye', cost: 20, hi: 'Diyon ki Gali', en: 'Lamp Street' },
  { id: 'mela', cost: 25, hi: 'Mela', en: 'Fair' },
];
const gaonHas = id => (P().gaon || []).includes(id);
const GAON_H = { ghar: 120, kuan: 90, ped: 170, chaupal: 110, diye: 95, mela: 150 }; // tasveer ki oonchai (px)
const GAON_IMG = {};
// gaon/ ki tasveerein bani nahi hain: imaratein code se banti hain (bekaar 404 na maango). Bane to yahan loadPic lagao
function gaonBuild(b) {
  if (gaonHas(b.id)) { SFX.tick(); return; }
  if (P().sikke < b.cost) { toast(L2(`🪙 ${b.cost - P().sikke} sikke kam hain`, `Need 🪙 ${b.cost - P().sikke} more`), '#ff8a80'); SFX.bump(); return; }
  P().sikke -= b.cost; (P().gaon = P().gaon || []).push(b.id); persist(); SFX.life();
  toast(L2(`🏡 ${b.hi} ban gaya!`, `🏡 ${b.en} built!`), '#c5e1a5');
  if (GAON.every(g => gaonHas(g.id)) && !P().gaonDone) { P().gaonDone = 1; addSikke(10, L2('poora gaon bas gaya!', 'the whole village is rebuilt!')); }
}
MENU_STATES.add('gaon');
{ const base = menuItems; menuItems = function () {
  if (state === 'gaon') {
    const it = GAON.map(b => ({ label: () => `${gaonHas(b.id) ? '✔' : '🪙 ' + b.cost}   ${L2(b.hi, b.en)}`, act: () => gaonBuild(b) }));
    it.push({ label: t('back'), act: () => { SFX.tick(); menuSel = 0; goState('title'); } });
    it.cols = 2; return it;
  }
  const it = base();
  if (state === 'title' && !it.some(x => x.gaon)) it.splice(1, 0, { gaon: 1, label: () => L2('🏡 TIKKU KA GAON', "🏡 TIKKU'S VILLAGE"), act: () => { SFX.tick(); menuSel = 0; goState('gaon'); } });
  return it;
}; }
function gHouse(x, gy, s, wall, roof) {
  ctx.fillStyle = wall; ctx.fillRect(x - 34 * s, gy - 44 * s, 68 * s, 44 * s);
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 44 * s, gy - 42 * s); ctx.lineTo(x, gy - 78 * s); ctx.lineTo(x + 44 * s, gy - 42 * s); ctx.fill();
  ctx.fillStyle = '#5d4037'; ctx.fillRect(x - 9 * s, gy - 26 * s, 18 * s, 26 * s);
  ctx.fillStyle = '#ffe082'; ctx.fillRect(x + 16 * s, gy - 34 * s, 10 * s, 10 * s); ctx.fillRect(x - 26 * s, gy - 34 * s, 10 * s, 10 * s);
}
function gRuin(x, gy, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, gy, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d6e63'; for (let k = 0; k < 6; k++) ctx.fillRect(x - 30 + k * 10 + (k % 2) * 3, gy - 10 - (k % 3) * 8, 14, 9);
  ctx.fillStyle = '#6d4c41'; ctx.fillRect(x + 24, gy - 40, 4, 40);
  ctx.fillStyle = '#d7ccc8'; rr(x - 2, gy - 52, 56, 18, 4); ctx.fill(); text('🪙 ' + b.cost, x + 26, gy - 43, 12, '#4e342e');
}
function drawGaon() {
  const gy = 300;
  const sky = ctx.createLinearGradient(0, 0, 0, gy); const lit = gaonHas('diye');
  sky.addColorStop(0, lit ? '#3949ab' : '#90caf9'); sky.addColorStop(1, lit ? '#ffb74d' : '#fff3e0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, gy);
  ctx.fillStyle = '#a5d6a7'; ctx.beginPath(); ctx.moveTo(0, gy - 40); for (let x = 0; x <= W; x += 60) ctx.quadraticCurveTo(x + 30, gy - 80 + (x % 120 ? 0 : 20), x + 60, gy - 40); ctx.lineTo(W, gy); ctx.lineTo(0, gy); ctx.fill();
  ctx.fillStyle = '#c8a26a'; ctx.fillRect(0, gy, W, H - gy); ctx.fillStyle = '#7cb342'; ctx.fillRect(0, gy, W, 8);
  if (typeof gaonBg3 === 'function') gaonBg3(gy);
  const xs = { ghar: 110, kuan: 250, ped: 390, chaupal: 560, diye: 700, mela: 850 };
  for (const b of GAON) {
    const x = xs[b.id];
    if (!gaonHas(b.id)) { gRuin(x, gy, b); continue; }
    const gi = GAON_IMG[b.id]; // tasveer mili (gaon/<id>.png) to wahi, warna bana-banaya
    if (gi && gi.complete && gi.naturalWidth) { const s = Math.min(GAON_H[b.id] / gi.height, 150 / gi.width), w = gi.width * s, h = gi.height * s;
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, gy + 2, w * 0.45, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(gi, x - w / 2, gy + 6 - h, w, h); continue; }
    if (b.id === 'ghar') gHouse(x, gy, 1.1, '#ffcc80', '#bf360c');
    if (b.id === 'kuan') { ctx.fillStyle = '#9e9e9e'; ctx.fillRect(x - 26, gy - 24, 52, 24); ctx.fillStyle = '#424242'; ctx.fillRect(x - 20, gy - 26, 40, 5); ctx.fillStyle = '#6d4c41'; ctx.fillRect(x - 24, gy - 64, 5, 40); ctx.fillRect(x + 19, gy - 64, 5, 40); ctx.fillRect(x - 28, gy - 68, 56, 6); ctx.strokeStyle = '#5d4037'; ctx.beginPath(); ctx.moveTo(x, gy - 62); ctx.lineTo(x, gy - 40 + Math.sin(frame * 0.05) * 4); ctx.stroke(); ctx.fillStyle = '#8d6e63'; ctx.fillRect(x - 5, gy - 42 + Math.sin(frame * 0.05) * 4, 10, 8); }
    if (b.id === 'ped') { ctx.fillStyle = '#5d4037'; ctx.fillRect(x - 10, gy - 90, 20, 90); ctx.fillStyle = '#388e3c'; for (const [dx, dy, r] of [[-40, -100, 40], [30, -110, 44], [0, -135, 42], [-10, -95, 36]]) { ctx.beginPath(); ctx.arc(x + dx, gy + dy, r, 0, Math.PI * 2); ctx.fill(); }
      const a = Math.sin(frame * 0.05) * 0.4; ctx.save(); ctx.translate(x + 34, gy - 80); ctx.rotate(a); ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-10, 56); ctx.moveTo(10, 0); ctx.lineTo(10, 56); ctx.stroke(); ctx.fillStyle = '#8d6e63'; ctx.fillRect(-14, 56, 28, 5); ctx.restore(); }
    if (b.id === 'chaupal') { ctx.fillStyle = '#d7ccc8'; ctx.fillRect(x - 50, gy - 14, 100, 14); ctx.fillStyle = '#8d6e63'; for (const dx of [-42, 36]) ctx.fillRect(x + dx, gy - 70, 6, 56); ctx.fillStyle = '#c62828'; ctx.beginPath(); ctx.moveTo(x - 56, gy - 68); ctx.lineTo(x, gy - 92); ctx.lineTo(x + 56, gy - 68); ctx.fill(); ctx.fillStyle = '#ffb300'; for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.arc(x - 42 + k * 14, gy - 64 + Math.sin(k) * 3, 3.5, 0, Math.PI * 2); ctx.fill(); } }
    if (b.id === 'diye') for (let k = 0; k < 4; k++) { const lx = x - 48 + k * 32; ctx.fillStyle = '#6d4c41'; ctx.fillRect(lx - 2, gy - 50, 4, 50); ctx.fillStyle = '#ff8f00'; ctx.beginPath(); ctx.ellipse(lx, gy - 52, 7, 3, 0, 0, Math.PI * 2); ctx.fill(); const fl = Math.sin(frame * 0.3 + k) * 1.5; ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.ellipse(lx, gy - 59 + fl * 0.3, 2.5, 5 + fl * 0.4, 0, 0, Math.PI * 2); ctx.fill(); const g = ctx.createRadialGradient(lx, gy - 58, 1, lx, gy - 58, 24); g.addColorStop(0, 'rgba(255,200,90,0.5)'); g.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, gy - 58, 24, 0, Math.PI * 2); ctx.fill(); }
    if (b.id === 'mela') { const r = 46, wy = gy - 70, a0 = frame * 0.01; ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 30, gy); ctx.lineTo(x, wy); ctx.lineTo(x + 30, gy); ctx.stroke(); ctx.strokeStyle = '#e53935'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, wy, r, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 8; k++) { const a = a0 + k * Math.PI / 4; ctx.strokeStyle = 'rgba(229,57,53,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, wy); ctx.lineTo(x + Math.cos(a) * r, wy + Math.sin(a) * r); ctx.stroke(); ctx.fillStyle = ['#ffb300', '#43a047', '#1e88e5', '#8e24aa'][k % 4]; ctx.fillRect(x + Math.cos(a) * r - 6, wy + Math.sin(a) * r, 12, 9); } }
  }
  // gaon wale (jitna bada gaon, utne log) aur beech mein Tikku
  const n = (P().gaon || []).length;
  for (let k = 0; k < n; k++) { const px = ((frame * (0.4 + k * 0.07) + k * 160) % (W + 40)) - 20, py = gy + 34 + (k % 3) * 12;
    if (typeof gaonWala3 === 'function' && gaonWala3(k, px, py)) continue;
    ctx.fillStyle = ['#e57373', '#64b5f6', '#ffd54f', '#81c784', '#ba68c8', '#ff8a65'][k]; ctx.fillRect(px - 5, py - 18, 10, 14); ctx.fillStyle = '#ffccbc'; ctx.beginPath(); ctx.arc(px, py - 23, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#5d4037'; ctx.fillRect(px - 4, py - 4, 3, 5 + Math.sin(frame * 0.3 + k) * 1.5); ctx.fillRect(px + 1, py - 4, 3, 5 - Math.sin(frame * 0.3 + k) * 1.5); }
  ctx.save(); ctx.translate(W / 2, gy + 62); ctx.scale(1.5, 1.5); drawHero(0, 0, 1, frame * 0.05, { kind: save.char, scarf: scarfCol() }); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(W / 2 - 200, 10, 400, 46, 14); ctx.fill();
  text(L2('🏡 TIKKU KA GAON', "🏡 TIKKU'S VILLAGE"), W / 2, 33, 28, '#ffcc4d');
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(W - 150, 14, 130, 36, 12); ctx.fill(); text('🪙 ' + P().sikke, W - 85, 32, 20, '#ffe082');
  text(L2(`Andhere ne gaon ujaad diya. Sikke laga ke dobara basao! (${n}/${GAON.length})`, `The Darkness ruined the village. Rebuild it with coins! (${n}/${GAON.length})`), W / 2, 72, 15, '#3e2723');
  const mi = menuItems(), c3 = (mi.cols || 2) === 3;
  if (c3) drawMenuGrid(mi, W / 2 - 465, 392, 300, 32, 15, 8, 3, 15);
  else drawMenuGrid(mi, W / 2 - 330, 384, 320, 32, 20, 8, 2, 15);
}
SUB_SCREENS.gaon = drawGaon;
