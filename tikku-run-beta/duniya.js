// =====================================================
//  duniya.js - Tikku Run ki duniya ko zinda banana:
//  🪔 har level mein 3 chhupe diye, har world ka khaas mizaaj (🌪️ aandhi, 🧊 phislan + hime-khand,
//  🌿 bel pe chadhna, 🛺 auto ki chhat), ⚔️ mini-boss, 🚪 chhupa dwar + khazana kamra,
//  📜 gaon ke kaam, 💬 doston ki kahani, 🎬 world ka parichay (boss dikhao), 😵 haarne par taare
//  (game.js, plus.js, gfx.js, dushman.js, naya.js ke baad chalti hai)
// =====================================================

let diye = [], vines = [], door = null, room = null, inRoom = false, mini = null, windOn = false, windT = 0, flashT = 0;
const DK = () => 'L' + levelIndex;
const storyLevel = () => (gameMode === 'adv' || gameMode === 'duo') && curDef && !curDef.boss && !curDef.endless && level;
let dSeed = 1, dWetOk = false; // samundar wale level mein paani ke andar bhi diye/mini-boss
const drnd = () => (dSeed = (dSeed * 9301 + 49297) % 233280) / 233280;
const dSolid = (tx, ty) => SOLID.has(tileAt(tx, ty));
const dEmpty = (tx, ty) => tileAt(tx, ty) === '.';
function surfY(tx) { // pehli zameen (upar se); upar khaali ho tabhi
  for (let ty = 2; ty < ROWS; ty++) if (dSolid(tx, ty)) return dEmpty(tx, ty - 1) ? ty : null;
  return null;
}
function objNear(px, py, r) {
  return gems.some(g => Math.abs(g.x + 8 - px) < r && Math.abs(g.y + 10 - py) < r)
    || enemies.some(e => Math.abs(e.x + e.w / 2 - px) < r && Math.abs(e.y + e.h / 2 - py) < r)
    || plats.some(pl => px > pl.x - r && px < pl.x + pl.w + r && Math.abs(pl.y - py) < r + 20)
    || hazards.some(h => Math.abs((h.x || h.cx || 0) - px) < r + 40)
    || flags.some(f => Math.abs(f.x + 16 - px) < 64)
    || (portal && Math.abs(portal.x + 16 - px) < 110);
}
function standable(tx, ty) {
  const below = tileAt(tx, ty + 1);
  return ty >= 3 && dEmpty(tx, ty) && dEmpty(tx, ty - 1) && (SOLID.has(below) || below === '=') && below !== 'J'
    && (dWetOk || !inWater(tx * TILE + 16, ty * TILE + 16));
}
function spotsIn(x0, x1, maxTy) {
  const out = [];
  for (let tx = Math.max(6, x0); tx < x1; tx++) for (let ty = 3; ty <= maxTy; ty++)
    if (standable(tx, ty) && !objNear(tx * TILE + 16, ty * TILE + 16, 28)) out.push({ tx, ty });
  return out;
}
const farFrom = (tx, list) => list.every(u => Math.abs(u - tx) > 5);
// zameen ka seedha hissa: n column barabar oonchai, upar h khaane khaali
function flatRun(x0, x1, n, h) {
  for (let tx = x0; tx < x1 - n; tx++) {
    const sy = surfY(tx); if (sy === null || sy < 12) continue;
    let ok = true;
    for (let k = 0; k < n && ok; k++) {
      if (surfY(tx + k) !== sy) ok = false;
      for (let r = 1; r <= h && ok; r++) if (!dEmpty(tx + k, sy - r)) ok = false;
      if (ok && (objNear((tx + k) * TILE + 16, (sy - 1) * TILE, 20) || (!dWetOk && inWater((tx + k) * TILE + 16, (sy - 1) * TILE + 16)))) ok = false;
    }
    if (ok) return { tx, sy };
  }
  return null;
}

// ---------- level banne ke baad: mizaaj → mini-boss → chhupa dwar → diye ----------
{ const base = loadLevel; loadLevel = function () {
  const r = base.apply(this, arguments);
  diye = []; vines = []; door = null; room = null; inRoom = false; mini = null; windOn = false; windT = 0; flashT = 0; mshots = []; miniIntro = 0; crk.clear();
  lastFK = save.stats.fireKills || 0;
  if (!storyLevel() || state === 'title') return r; // title ke peeche wala level saada rahe
  try { setupDuniya(); } catch (e) { console.warn('duniya setup', e); }
  return r;
}; }

function setupDuniya() {
  dSeed = 1000 + levelIndex * 77;
  const w0 = level.w, th = level.themeName, used = [];
  dWetOk = th === 'water' || th === 'deepsea';
  // 🌪️ registaan: aandhi
  if (th === 'desert' || th === 'dunes') windOn = true;
  // 🧊 barf: phislan wali zameen + upar se girte hime-khand
  if (th === 'snow' || th === 'icecave') {
    for (let tx = 12; tx < w0 - 12; tx += 22) for (let k = 0; k < 8; k++) {
      const sy = surfY(tx + k); if (sy !== null && sy >= 12 && tileAt(tx + k, sy) === '#') level.grid[sy][tx + k] = 'I';
    }
    let n = 0;
    for (let tx = Math.floor(w0 * 0.2); tx < w0 * 0.9 && n < 3; tx++) {
      const sy = surfY(tx); if (sy === null || sy < 13) continue;
      let open = true; for (let ty = 1; ty < sy && open; ty++) if (!dEmpty(tx, ty)) open = false;
      if (!open || objNear(tx * TILE + 16, (sy - 1) * TILE, 40)) continue;
      hazards.push({ type: 'rock', ice: true, x: tx * TILE + 5, y: TILE, w: 22, h: 30, st: 'hang', t: 0, vy: 0 });
      n++; tx += 30;
    }
  }
  // 🌿 jungle: latakti bel (upar khazana wali patti tak)
  if (th === 'jungle' || th === 'temple' || th === 'autumn') {
    for (let tx = Math.floor(w0 * 0.2); tx < w0 * 0.85 && vines.length < 2; tx++) {
      const sy = surfY(tx); if (sy === null || sy < 13) continue;
      let ok = true;
      for (let dx = -2; dx <= 2 && ok; dx++) for (let ty = 3; ty < sy && ok; ty++) if (!dEmpty(tx + dx, ty)) ok = false;
      if (!ok || gems.some(g => g.x > (tx - 3) * TILE && g.x < (tx + 3) * TILE && g.y < (sy - 2) * TILE)
          || plats.some(pl => pl.x < (tx + 4) * TILE && pl.x + pl.w > (tx - 3) * TILE)) continue;
      for (let dx = -2; dx <= 2; dx++) level.grid[5][tx + dx] = '=';
      for (let dx = -1; dx <= 1; dx++) gems.push({ x: (tx + dx) * TILE + 8, y: 4 * TILE + 6, w: 16, h: 20, phase: (tx + dx) * 0.7 });
      vines.push({ x: tx * TILE + 16, top: 6 * TILE, bot: (sy - 2) * TILE + 8 });
      used.push(tx); tx += 40;
    }
  }
  // 🛺 shehar: kaanton wali sadak, upar se auto-rickshaw ki chhat pe savaari
  if (th === 'city' || th === 'neon') {
    let n = 0, from = Math.floor(w0 * 0.25);
    while (n < 2) {
      const f = flatRun(from, Math.floor(w0 * 0.85), 14, 5); if (!f) break;
      for (let k = 2; k <= 11; k++) level.grid[f.sy - 1][f.tx + k] = '^';
      enemies = enemies.filter(e => e.x + e.w < f.tx * TILE || e.x > (f.tx + 14) * TILE);
      const cx = (f.tx + 7) * TILE;
      plats.push({ type: 'h', car: true, x: cx - 48, y: f.sy * TILE - 46, ox: cx - 48, oy: f.sy * TILE - 46, w: 96, h: 14,
                   t: drnd() * 6, speed: 0.016, range: 200, dx: 0, dy: 0, col: n % 2 ? '#43a047' : '#2e7d32' });
      used.push(f.tx + 7); n++; from = f.tx + 40;
    }
  }
  // ⚔️ mini-boss: har world ke beech wale level mein
  if (MINI_LV().includes(levelIndex)) {
    const f = flatRun(Math.floor(w0 * 0.5), Math.floor(w0 * 0.88), 12, 4);
    if (f) {
      const x0 = f.tx * TILE, x1 = (f.tx + 12) * TILE, w = worldOf(levelIndex);
      enemies = enemies.filter(e => e.x + e.w < x0 - 32 || e.x > x1 + 32);
      mini = { x: (x0 + x1) / 2 - 29, y: f.sy * TILE - 62, w: 58, h: 62, gy: f.sy * TILE, x0, x1, hp: 3, inv: 0, t: 0, vx: 0, vy: 0,
               mode: 'walk', mt: 0, cdir: 1, face: -1, active: false, dead: 0, w8: w, col: MINI_COL[(w - 1) % MINI_COL.length] };
      used.push(f.tx + 6);
    }
  }
  // 🚪 chhupa dwar → khazana kamra
  if (levelIndex % 3 === 1) {
    let s = null;
    const sec = level.secrets[0];
    if (sec) for (let tx = sec.x1; tx <= sec.x2 && !s; tx++) for (let ty = sec.y2; ty >= sec.y1 && !s; ty--) if (standable(tx, ty)) s = { tx, ty };
    if (!s) {
      const c = spotsIn(Math.floor(w0 * 0.3), Math.floor(w0 * 0.65), 11).filter(p => farFrom(p.tx, used));
      c.sort((a, b) => a.ty - b.ty); s = c[0] || null;
    }
    if (s) { door = { tx: s.tx, ty: s.ty, x: s.tx * TILE, y: (s.ty + 1) * TILE - 48, w: 32, h: 48, used: false }; used.push(s.tx); buildRoom(w0); }
  }
  // 🪔 3 chhupe diye
  const lit = (P().diye || {})[DK()] || 0;
  const regions = [[0.15, 0.4], [0.4, 0.7], [0.7, 0.92]];
  regions.forEach(([a, b], k) => {
    let s = null;
    const sec = level.secrets[0];
    if (k === 1 && sec && !door) for (let tx = sec.x1; tx <= sec.x2 && !s; tx++) if (standable(tx, sec.y2)) s = { tx, ty: sec.y2 };
    if (!s) {
      const c = spotsIn(Math.floor(w0 * a), Math.floor(w0 * b), 12).filter(p => farFrom(p.tx, used));
      if (c.length) { const top = Math.min(...c.map(p => p.ty)); const best = c.filter(p => p.ty <= top + 1); s = best[Math.floor(drnd() * best.length)]; }
    }
    if (!s) { const c = spotsIn(Math.floor(w0 * a), Math.floor(w0 * b), 14).filter(p => farFrom(p.tx, used)); if (c.length) s = c[Math.floor(drnd() * c.length)]; }
    if (s) { diye.push({ k, x: s.tx * TILE + 16, y: (s.ty + 1) * TILE, lit: !!(lit & (1 << k)) }); used.push(s.tx); }
  });
}

// ---------- 🚪 khazana kamra: level ke daayein, moti deewar ke peeche ----------
function buildRoom(w0) {
  const WALL = 32, RW = 40, rx = w0 + WALL;
  for (let ty = 0; ty < ROWS; ty++) for (let k = 0; k < WALL + RW + 2; k++) {
    const inside = k >= WALL && k < WALL + RW;
    level.grid[ty].push(!inside ? '#' : ty >= 15 ? '#' : '.');
  }
  level.w = w0 + WALL + RW + 2;
  level.grid[15][rx + 10] = 'J'; level.grid[15][rx + 24] = 'J';
  const rg = [], add = (tx, ty) => { const g = { x: tx * TILE + 8, y: ty * TILE + 6, w: 16, h: 20, phase: tx * 0.7, bonus: true }; gems.push(g); rg.push(g); };
  for (const c of [3, 14, 28]) [13, 12, 11, 12, 13].forEach((ty, k) => add(rx + c + k, ty));
  for (const c of [10, 24]) for (let ty = 6; ty <= 9; ty++) { add(rx + c, ty); add(rx + c + 1, ty); }
  room = { rx, gems: rg, exit: { x: (rx + 36) * TILE, y: 13 * TILE, w: 32, h: 64 } };
}
function teleport(x, bottom) {
  alivePlayers().forEach((p, i) => { p.x = x + i * 26; p.y = bottom - p.h; p.vx = 0; p.vy = 0; p.ride = null; p.cling = null; p.invuln = Math.max(p.invuln, 30); });
  cam.x = Math.max(0, Math.min(x - W * 0.42, level.w * TILE - W));
  flashT = 18;
  [784, 988, 1175, 1568].forEach((f, k) => setTimeout(() => beep(f, f, 0.18, 'triangle', 0.05), k * 70));
}

// ---------- ⚔️ mini-boss ----------
const MINI_COL = ['#8e24aa', '#5d4037', '#ef6c00', '#00838f', '#c51162', '#d84315', '#3949ab', '#6a1b9a', '#37474f'];
const MINI_NAME = [['Motu Daanav', 'Big Brute'], ['Toofani Daanav', 'Storm Brute'], ['Ret ka Daanav', 'Sand Brute'], ['Samundari Daanav', 'Sea Brute'],
  ['Neon Daanav', 'Neon Brute'], ['Lava Daanav', 'Lava Brute'], ['Grah Daanav', 'Planet Brute'], ['Ulta Daanav', 'Upside Brute'], ['Saaya Daanav', 'Shadow Brute']];
const miniName = m => { const n = MINI_NAME[(m.w8 - 1) % 9]; return L2(n[0], n[1]); };
const MINI_LV = () => { const a = [8, 14, 19]; if (typeof wsIdx === 'function') for (let w = 4; w <= 9; w++) a.push(wsIdx(w) + 2); return a; };
function hitMini(m) {
  if (m.inv > 0 || m.dead) return;
  m.hp--; m.inv = 45; shake = 7; if (typeof hitStop !== 'undefined') hitStop = 5;
  beep(220, 90, 0.2, 'square', 0.08);
  for (let i = 0; i < 12; i++) particles.push({ x: m.x + m.w / 2, y: m.y + m.h / 2, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 5, life: 28, color: m.col });
  if (m.hp > 0) { floatText(m.x + m.w / 2, m.y - 14, '💥', '#fff', 22); return; }
  m.dead = 1; score += 2000; floatText(m.x + m.w / 2, m.y - 20, '+2000', '#ffd54f', 22);
  [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => beep(f, f, 0.22, 'triangle', 0.07), k * 90));
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; particles.push({ x: m.x + m.w / 2, y: m.y + m.h / 2, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5 - 2, g: 0.15, life: 45, size: 5, color: ['#ffd54f', m.col, '#fff'][i % 3] }); }
  P().mini = P().mini || {};
  if (!P().mini[DK()]) { P().mini[DK()] = 1; addSikke(1, L2('mini-boss haraaya!', 'mini-boss beaten!')); }
  kaamEv('mini');
}
// ---------- har mini-boss ka apna khaas waar ----------
let mshots = [], miniIntro = 0;
const MINI_TAUNT = [['Mujhse bach ke dikha, chhotu lomdi!', 'Try getting past me, little fox!'], ['Bijli girega, toofan uthega!', 'Lightning falls, the storm rises!'],
  ['Ret mein dafna dunga!', "I'll bury you in sand!"], ['Bulbulon mein phans jaoge!', "You'll be trapped in bubbles!"], ['Laser se bachna mushkil hai!', 'My laser never misses!'],
  ['Zameen jala dunga!', "I'll set the ground on fire!"], ['Meri gravity se koi nahi bachta!', 'No one escapes my gravity!'], ['Main yahan... ya wahan?', 'Am I here... or there?'],
  ['Andhere mein kaun dikhega?', 'Who can see in the dark?']];
function miniSpecial(m, tg, dir) {
  const k = m.mt++, cx = m.x + m.w / 2, w = m.w8, end = n => { if (k >= n) m.mode = 'walk'; };
  if (w === 1) { m.vy = -14; m.vx = dir * 3; m.mode = 'jump'; beep(200, 600, 0.25, 'triangle', 0.06); return; }
  if (w === 2) { if (k % 25 === 0 && k <= 50) { mshots.push({ kind: 'bolt', x: tg.x + tg.w / 2, y: m.gy, warn: 45, life: 62, r: 14 }); beep(900, 1200, 0.1, 'square', 0.03); } return end(75); }
  if (w === 3 || w === 6) {
    if (k % 12 === 6 && k <= 42) { mshots.push({ kind: 'ball', x: cx, y: m.y + 20, vx: dir * (2.5 + Math.random() * 3), vy: -6 - Math.random() * 4, g: 0.3, r: 9, life: 160,
      col: w === 3 ? '#d7a35b' : '#ff5722', lava: w === 6 }); beep(300, 200, 0.08, 'square', 0.04); }
    return end(55);
  }
  if (w === 4) { if (k % 15 === 5 && k <= 35) mshots.push({ kind: 'bubble', x: cx + dir * 30, y: m.y + 20, vx: dir * 1.7, vy: 0, r: 13, life: 240 }); return end(50); }
  if (w === 5) { if (k === 0) { mshots.push({ kind: 'laser', y: m.y + 26, x0: m.x0 - 96, x1: m.x1 + 96, warn: 50, life: 75 }); beep(1500, 1500, 0.5, 'sine', 0.03); } return end(80); }
  if (w === 7) { m.pullT = 1; if (k % 20 === 0) beep(80, 60, 0.3, 'sine', 0.06);
    for (const p of alivePlayers()) if (Math.abs(p.x - cx) < 420 && !p.cling) p.vx += (Math.sign(cx - p.x - p.w / 2) || 1) * 0.3;
    if (k >= 100) { m.pullT = 0; m.mode = 'walk'; } return; }
  if (w === 8) {
    if (k < 20) m.ghost = 1 - k / 20;
    if (k === 20) { puff(cx, m.gy, 10, 'rgba(206,147,216,0.9)'); const nx = tg.x + tg.w / 2 + (tg.facing > 0 ? -110 : 110) - m.w / 2;
      m.x = Math.max(m.x0, Math.min(m.x1 - m.w, nx)); puff(m.x + m.w / 2, m.gy, 10, 'rgba(206,147,216,0.9)'); beep(1200, 400, 0.2, 'sine', 0.05); }
    if (k > 20) m.ghost = Math.min(1, (k - 20) / 15);
    if (k >= 36) { m.ghost = 1; m.mode = 'walk'; } return;
  }
  if (w === 9) {
    m.ghost = k < 15 ? 1 - k / 15 * 0.85 : k > 60 ? Math.min(1, 0.15 + (k - 60) / 12) : 0.15;
    if (k === 20 || k === 35 || k === 50) mshots.push({ kind: 'shadow', x: cx, y: m.y + 20, vx: 0, vy: 0, r: 11, life: 200 });
    if (k >= 72) { m.ghost = 1; m.mode = 'walk'; } return;
  }
  end(30);
}
function updateMshots() {
  const m = mini, tg = nearestPlayer(m ? m.x : player.x);
  for (const s of mshots) {
    s.life--;
    if (s.warn > 0) { s.warn--; continue; }
    if (s.kind === 'ball') {
      s.vy += s.g; s.x += s.vx; s.y += s.vy;
      if (isSolid(Math.floor(s.x / TILE), Math.floor((s.y + s.r) / TILE)) || (m && s.y + s.r > m.gy)) {
        s.life = 0; puff(s.x, s.y + s.r, 4, s.lava ? 'rgba(255,120,40,0.9)' : 'rgba(215,163,91,0.9)');
        if (s.lava) mshots.push({ kind: 'fire', x: s.x, y: (m ? m.gy : s.y) - 8, vx: 0, vy: 0, r: 10, life: 140 });
      }
    } else if (s.kind === 'bubble') { s.x += s.vx; s.vy += (Math.sign(tg.y + 10 - s.y) * 0.04); s.vy *= 0.97; s.y += s.vy + Math.sin(s.life * 0.1) * 0.4; }
    else if (s.kind === 'shadow') { const dx = tg.x + tg.w / 2 - s.x, dy = tg.y + 10 - s.y, d = Math.hypot(dx, dy) || 1; s.vx += (dx / d * 2.4 - s.vx) * 0.05; s.vy += (dy / d * 2.4 - s.vy) * 0.05; s.x += s.vx; s.y += s.vy; }
    else if (s.kind === 'wave') { s.x += s.vx; if (isSolid(Math.floor(s.x / TILE), Math.floor(s.y / TILE))) s.life = 0; if (frame % 3 === 0) puff(s.x, s.y + 10, 1); }
    // khiladi ko lagna
    for (const p of alivePlayers()) {
      if (p.star > 0 || p.invuln > 0) continue;
      let hitP = false;
      if (s.kind === 'bolt') hitP = s.warn <= 0 && s.life > 0 && p.x + p.w > s.x - 14 && p.x < s.x + 14;
      else if (s.kind === 'laser') hitP = s.life > 0 && p.y < s.y + 8 && p.y + p.h > s.y - 8 && p.x + p.w > s.x0 && p.x < s.x1;
      else { const nx = Math.max(p.x, Math.min(s.x, p.x + p.w)), ny = Math.max(p.y, Math.min(s.y, p.y + p.h)); hitP = (s.x - nx) ** 2 + (s.y - ny) ** 2 < s.r * s.r; }
      if (hitP) { hurtPlayer(p); if (s.kind === 'ball' || s.kind === 'bubble' || s.kind === 'shadow') s.life = 0; }
    }
    if (s.kind === 'bolt' && s.warn === 0 && s.life === 61) { shake = 5; beep(120, 40, 0.3, 'sawtooth', 0.07); }
  }
  mshots = mshots.filter(s => s.life > 0);
}
function drawMshots() {
  for (const s of mshots) {
    if (s.kind === 'bolt') {
      if (s.warn > 0) { ctx.strokeStyle = `rgba(255,82,82,${0.4 + 0.4 * Math.sin(frame * 0.5)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s.x, s.y - 2, 18, 5, 0, 0, Math.PI * 2); ctx.stroke(); text('⚡', s.x, s.y - 24, 16, '#ffeb3b'); continue; }
      ctx.strokeStyle = '#fff59d'; ctx.lineWidth = 5; ctx.beginPath(); let x = s.x; ctx.moveTo(x, 0);
      for (let y = 0; y < s.y; y += 28) { x = s.x + (Math.random() - 0.5) * 22; ctx.lineTo(x, y); } ctx.lineTo(s.x, s.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.stroke(); continue;
    }
    if (s.kind === 'laser') {
      if (s.warn > 0) { if (frame % 6 < 3) { ctx.fillStyle = 'rgba(255,23,68,0.5)'; ctx.fillRect(s.x0, s.y - 1, s.x1 - s.x0, 2); } continue; }
      ctx.fillStyle = 'rgba(255,64,129,0.45)'; ctx.fillRect(s.x0, s.y - 10, s.x1 - s.x0, 20);
      ctx.fillStyle = '#e1f5fe'; ctx.fillRect(s.x0, s.y - 3, s.x1 - s.x0, 6); continue;
    }
    if (s.kind === 'fire') { ctx.globalAlpha = Math.min(1, s.life / 30); drawFlame(s.x, s.y, 7 + Math.sin(frame * 0.3 + s.x) * 1.5); ctx.globalAlpha = 1; continue; }
    if (s.kind === 'bubble') { ctx.fillStyle = 'rgba(178,235,242,0.25)'; ctx.strokeStyle = 'rgba(224,247,250,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x - 4, s.y - 4, 3, 0, Math.PI * 2); ctx.fill(); continue; }
    if (s.kind === 'shadow') { const g = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.r + 6); g.addColorStop(0, '#7b1fa2'); g.addColorStop(0.6, 'rgba(33,33,33,0.9)'); g.addColorStop(1, 'rgba(33,33,33,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 6, 0, Math.PI * 2); ctx.fill(); continue; }
    if (s.kind === 'wave') { ctx.fillStyle = 'rgba(141,110,99,0.8)'; ctx.beginPath(); ctx.moveTo(s.x - 14, s.y + 10); ctx.quadraticCurveTo(s.x, s.y - 14, s.x + 14, s.y + 10); ctx.fill(); continue; }
    ctx.fillStyle = s.col; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(s.x - 3, s.y - 3, 3, 0, Math.PI * 2); ctx.fill();
  }
  const m = mini;
  if (m && m.pullT && !m.dead) for (let k = 0; k < 3; k++) { const r = 40 + ((frame * 2 + k * 40) % 120); ctx.strokeStyle = `rgba(128,216,255,${0.6 - r / 260})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(m.x + m.w / 2, m.y + m.h / 2, r, r * 0.4, 0, 0, Math.PI * 2); ctx.stroke(); }
}
// mini-boss ka parichay card (screen par)
function drawMiniIntro() {
  if (miniIntro <= 0 || !mini) return;
  const T = 100 - miniIntro, m = mini, a = Math.min(1, T / 12, miniIntro / 12);
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, 160, 0, 380); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, 'rgba(20,6,30,0.88)'); g.addColorStop(0.8, 'rgba(20,6,30,0.88)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 160, W, 220);
  ctx.fillStyle = m.col; ctx.fillRect(0, 196, W, 4); ctx.fillRect(0, 344, W, 4);
  const im = MINI_IMG[(m.w8 - 1) % 9], slide = Math.max(0, 1 - T / 18);
  if (im && im.complete && im.naturalWidth) { const h = 210, w = h * im.width / im.height; ctx.drawImage(im, W - 290 + slide * 400 - w / 2 + 60, 372 - h, w, h); }
  const tx = 90 - slide * 300;
  text(L2('⚔️ MINI-BOSS', '⚔️ MINI-BOSS'), tx, 232, 20, '#ff8a80', 'left');
  text(miniName(m), tx, 278, 44, '#fff', 'left');
  const tn = MINI_TAUNT[(m.w8 - 1) % 9]; text('"' + L2(tn[0], tn[1]) + '"', tx, 322, 18, '#ffe082', 'left');
  ctx.restore();
  miniIntro--;
}
function updateMini() {
  const m = mini; if (!m) return;
  if (m.dead) { m.dead++; if (m.dead > 50) mini = null; return; }
  if (!m.active) {
    if (!alivePlayers().some(p => Math.abs(p.x - m.x) < 420)) return;
    m.active = true; beep(110, 70, 0.6, 'sawtooth', 0.08); shake = 6;
    miniIntro = 100; if (typeof hitStop !== 'undefined') hitStop = 95; // parichay card ke waqt game ruka rahe
  }
  const spd = diff().spd;
  m.t++; if (m.inv > 0) m.inv--;
  const tg = nearestPlayer(m.x + m.w / 2), dx = tg.x + tg.w / 2 - (m.x + m.w / 2), dir = Math.sign(dx) || 1;
  const onG = m.y + m.h >= m.gy - 0.5 && m.vy === 0;
  if (m.mode === 'walk') {
    m.vx = dir * 1.3 * spd; m.face = dir;
    if (m.t % 130 === 0 && onG) {
      const r = Math.random();
      if (r < 0.45) { m.mode = 'spec'; m.mt = 0; m.cdir = dir; } // apna khaas waar
      else if (Math.abs(dx) > 110 && r < 0.75) { m.mode = 'wind'; m.mt = 0; m.cdir = dir; }
      else { m.vy = -11; m.vx = dir * 2.6; m.mode = 'jump'; beep(300, 500, 0.15, 'triangle', 0.05); }
    }
  } else if (m.mode === 'spec') { m.vx = 0; m.face = dir; miniSpecial(m, tg, dir); }
  else if (m.mode === 'wind') { m.vx = 0; if (++m.mt > 32) { m.mode = 'charge'; m.mt = 0; beep(160, 320, 0.3, 'sawtooth', 0.06); } }
  else if (m.mode === 'charge') { m.vx = m.cdir * 5.5 * Math.min(1.2, spd); m.face = m.cdir; if (++m.mt > 50) m.mode = 'walk'; if (frame % 3 === 0) puff(m.x + m.w / 2 - m.cdir * 20, m.gy, 2); }
  m.x += m.vx;
  if (m.x < m.x0) { m.x = m.x0; if (m.mode === 'charge') { m.mode = 'walk'; shake = 5; } }
  if (m.x + m.w > m.x1) { m.x = m.x1 - m.w; if (m.mode === 'charge') { m.mode = 'walk'; shake = 5; } }
  if (m.vy !== 0 || m.y + m.h < m.gy) {
    m.vy += 0.6; m.y += m.vy;
    if (m.y + m.h >= m.gy) {
      if (m.vy > 4) { shake = 5; puff(m.x + m.w / 2, m.gy, 8);
        if (m.w8 === 1) for (const s of [-1, 1]) mshots.push({ kind: 'wave', x: m.x + m.w / 2, y: m.gy - 10, vx: s * 4.5, vy: 0, r: 12, life: 70 }); } // Motu: zameen par dhamaka
      m.y = m.gy - m.h; m.vy = 0; if (m.mode === 'jump') m.mode = 'walk';
    }
  }
  if (m.mode === 'charge' && m.w8 === 6 && frame % 6 === 0) mshots.push({ kind: 'fire', x: m.x + m.w / 2, y: m.gy - 8, vx: 0, vy: 0, r: 10, life: 140 }); // Lava: peeche aag chhodta hai
  for (const p of alivePlayers()) {
    if (!overlap(p, m)) continue;
    if (p.star > 0) { hitMini(m); continue; }
    if (p.vy > 1 && p.y + p.h - p.vy <= m.y + 16) { hitMini(m); p.vy = -11; p.y = m.y - p.h; p.jumping = false; SFX.stomp(); }
    else { hurtPlayer(p); p.vx = (Math.sign(p.x - m.x) || 1) * 6; }
  }
  for (const f of fireballs) if (!f.dead && overlap(f, m)) { f.dead = true; fizzle(f); hitMini(m); }
  if (typeof drops !== 'undefined') for (const d of drops) if (!d.dead && d.w && overlap(d, m)) { d.dead = true; hitMini(m); }
}
// har world ke mini-boss ki tasveer (miniboss/mini1..9.png) - na mile to purana bana-banaya daanav
const MINI_IMG = [];
for (let n = 1; n <= 9; n++) MINI_IMG.push(loadPic({}, 'miniboss/mini' + n + '.png'));
const MINI3 = [], MINI3_F = [{"idle":[0],"walk":[1,2,3,4,5,6],"atk":[7],"hurt":[8],"f":[[0,0,189,262,106.4,253.8],[192,0,187,259,108.4,253.8],[382,0,210,259,121.4,252.8],[595,0,214,259,124.4,251.8],[812,0,190,262,110.4,253.8],[1005,0,163,259,90.4,251.8],[1171,0,162,257,89.4,251.8],[1336,0,219,258,127.4,245.8],[1558,0,227,253,132.4,242.8]]},{"idle":[0],"walk":[1,2,3,4,5,6],"atk":[7],"hurt":[8],"f":[[0,0,199,262,137.9,251.0],[202,0,199,269,139.9,260.0],[404,0,224,260,153.9,256.0],[631,0,228,260,155.9,259.0],[862,0,202,263,141.9,261.0],[1067,0,176,266,121.9,257.0],[1246,0,174,268,120.9,260.0],[1423,0,243,278,167.9,266.0],[1669,0,247,256,166.9,246.0]]},{"idle":[0],"walk":[1,2,3,4,5,6],"atk":[7],"hurt":[8],"f":[[0,0,187,262,103.0,253.7],[190,0,186,265,104.0,258.7],[379,0,214,261,121.0,255.7],[596,0,217,261,123.0,256.7],[816,0,189,262,106.0,258.7],[1008,0,153,262,82.0,255.7],[1164,0,152,263,81.0,257.7],[1319,0,244,272,144.0,262.7],[1566,0,245,262,147.0,253.7]]},{"idle":[0],"walk":[1,2,3,4,5,6],"atk":[7],"hurt":[8],"f":[[0,0,201,263,111.4,257.9],[204,0,201,266,113.4,259.9],[408,0,224,262,128.4,256.9],[635,0,229,262,130.4,258.9],[867,0,204,262,115.4,260.9],[1074,0,173,262,94.4,256.9],[1250,0,172,264,93.4,258.9],[1425,0,232,264,132.4,257.9],[1660,0,240,262,137.4,257.9]]},{"idle":[0],"walk":[1,2,3,4,5,6],"atk":[7],"hurt":[8],"f":[[0,0,184,262,104.0,255.3],[187,0,182,262,105.0,255.3],[372,0,210,263,121.0,254.3],[585,0,216,265,124.0,259.3],[804,0,186,261,107.0,255.3],[993,0,159,258,84.0,254.3],[1155,0,157,259,82.0,259.3],[1315,0,234,270,139.0,261.3],[1552,0,237,261,142.0,253.3]]},{"idle":[0],"walk":[1,2,3,4,5,6],"atk":[7],"hurt":[8],"f":[[0,0,183,262,97.4,253.8],[186,0,184,264,99.4,257.8],[373,0,210,261,116.4,255.8],[586,0,214,260,118.4,256.8],[803,0,187,262,101.4,258.8],[993,0,151,263,78.4,256.8],[1147,0,149,263,77.4,257.8],[1299,0,240,266,139.4,256.8],[1542,0,241,262,142.4,253.8]]},{"idle":[0],"walk":[1,2,3,4,5,6],"atk":[7],"hurt":[8],"f":[[0,0,198,262,115.5,256.5],[201,0,198,261,117.5,255.5],[402,0,223,261,131.5,254.5],[628,0,227,262,133.5,256.5],[858,0,201,261,119.5,255.5],[1062,0,167,259,98.5,254.5],[1232,0,165,259,97.5,256.5],[1400,0,236,263,139.5,256.5],[1639,0,240,256,142.5,250.5]]},{"idle":[0],"walk":[1,2,3,4,5,6],"atk":[7],"hurt":[8],"f":[[0,0,193,262,109.4,254.3],[196,0,191,267,111.4,260.3],[390,0,217,264,125.4,257.3],[610,0,222,264,127.4,259.3],[835,0,195,263,113.4,261.3],[1033,0,163,263,93.4,256.3],[1199,0,162,265,92.4,259.3],[1364,0,227,266,131.4,256.3],[1594,0,234,263,134.4,255.3]]},{"idle":[0],"walk":[1,2,3,4,5,6],"atk":[7],"hurt":[8],"f":[[0,0,194,262,101.4,253.9],[197,0,196,263,103.4,255.9],[396,0,218,262,118.4,253.9],[617,0,221,261,120.4,256.9],[841,0,199,262,105.4,256.9],[1043,0,173,259,83.4,252.9],[1219,0,172,260,82.4,256.9],[1394,0,240,268,133.4,258.9],[1637,0,240,256,137.4,247.9]]}];
for (let n = 1; n <= 9; n++) MINI3.push(loadPic({}, 'miniboss/mini' + n + '3.webp'));
function drawMiniImg(m, im) {
  const k = m.dead ? Math.max(0, 1 - m.dead / 40) : 1;
  const sh = m.mode === 'wind' ? Math.sin(frame * 1.7) * 2.5 : 0;
  const cx = m.x + m.w / 2 + sh, by = m.y + m.h;
  const walk = Math.abs(m.vx) > 0.2 && m.vy === 0 ? Math.abs(Math.sin(m.t * 0.25)) * 0.05 : 0;
  const sx = m.mode === 'wind' ? 1.08 : m.vy < 0 ? 0.9 : 1, sy = (m.mode === 'wind' ? 0.9 : m.vy < 0 ? 1.1 : 1) - walk;
  const dh = 86, dw = dh * im.width / im.height;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(cx, m.gy, 30 * k, 6 * k, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.globalAlpha = k * (m.ghost === undefined ? 1 : m.ghost); ctx.translate(cx, by);
  if (m.mode === 'charge') ctx.rotate(m.face * 0.12); // daudte waqt aage jhukta hai
  ctx.scale(-m.face * k * sx, k * sy); // tasveer ka munh baayein hai
  const flash = m.inv > 0 && Math.floor(m.inv / 4) % 2 === 0;
  if (flash) ctx.filter = 'brightness(2.2)';
  const i3 = (m.w8 - 1) % 9, a3 = MINI3[i3], F3 = MINI3_F[i3];
  if (a3 && a3.complete && a3.naturalWidth) { // 3D kirdaar: chalna, hamla, chot
    const q = F3.f[flash || m.dead ? F3.hurt[0] : m.mode === 'wind' || m.mode === 'charge' && m.w8 % 2 ? F3.atk[0] : Math.abs(m.vx) > 0.2 ? F3.walk[Math.floor(m.t / (m.mode === 'charge' ? 3 : 6)) % F3.walk.length] : F3.idle[0]];
    ctx.drawImage(a3, q[0], q[1], q[2], q[3], -q[4] / 3, -q[5] / 3 + 2, q[2] / 3, q[3] / 3);
  } else ctx.drawImage(im, -dw / 2, -dh + 4, dw, dh);
  ctx.filter = 'none'; ctx.restore();
  if (m.mode === 'wind' && !m.dead && Math.floor(frame / 5) % 2 === 0) text('!', cx, m.y - 40, 28, '#ff5252');
}
function drawMini() {
  const m = mini; if (!m || m.x > cam.x + W + 80 || m.x + m.w < cam.x - 80) return;
  const im = MINI_IMG[(m.w8 - 1) % 9];
  if (im && im.complete && im.naturalWidth) return drawMiniImg(m, im);
  const k = m.dead ? Math.max(0, 1 - m.dead / 40) : 1;
  const sh = m.mode === 'wind' ? Math.sin(frame * 1.7) * 2 : 0;
  const cx = m.x + m.w / 2 + sh, by = m.y + m.h, sq = m.mode === 'wind' ? 0.9 : 1;
  ctx.save(); ctx.globalAlpha = k; ctx.translate(cx, by); ctx.scale(m.face * k, k * sq);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 28, 6, 0, 0, Math.PI * 2); ctx.fill();
  const flash = m.inv > 0 && Math.floor(m.inv / 4) % 2 === 0;
  ctx.fillStyle = flash ? '#ffffff' : m.col;
  ctx.beginPath(); ctx.ellipse(0, -23, 27, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-8, -34, 10, 6, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#efebe9'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 14, -40); ctx.lineTo(s * 22, -58); ctx.lineTo(s * 6, -44); ctx.fill(); } // seeng
  ctx.fillStyle = '#ffc107'; ctx.beginPath(); ctx.moveTo(-10, -45); ctx.lineTo(-10, -55); ctx.lineTo(-5, -50); ctx.lineTo(0, -58); ctx.lineTo(5, -50); ctx.lineTo(10, -55); ctx.lineTo(10, -45); ctx.fill(); // mukut
  ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(0, -50, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(4, -28, 6, 7, 0, 0, Math.PI * 2); ctx.ellipse(17, -28, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#212121'; ctx.beginPath(); ctx.arc(6, -27, 3, 0, Math.PI * 2); ctx.arc(18, -27, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#212121'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-3, -38); ctx.lineTo(10, -33); ctx.moveTo(23, -36); ctx.lineTo(13, -33); ctx.stroke(); // gusse wali bhauhein
  ctx.fillStyle = '#3e2723'; ctx.beginPath(); ctx.ellipse(12, -13, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(6, -16, 3, 5); ctx.fillRect(15, -16, 3, 5); // daant
  ctx.fillStyle = flash ? '#fff' : 'rgba(0,0,0,0.3)'; const st = Math.sin(m.t * 0.3) * (Math.abs(m.vx) > 0.2 ? 4 : 0);
  ctx.fillRect(-16 + st, -6, 12, 7); ctx.fillRect(6 - st, -6, 12, 7);
  ctx.restore();
  if (m.mode === 'wind' && !m.dead && Math.floor(frame / 5) % 2 === 0) text('!', cx, m.y - 28, 26, '#ff5252');
}

// ---------- update: diye, dwar, kamra, aandhi, mini, kaam ----------
let lastFK = 0;
{ const base = updatePlaying; updatePlaying = function () {
  base();
  if (state !== 'playing' || !level) return;
  const fk = save.stats.fireKills || 0; if (fk > lastFK) kaamEv('chakri', fk - lastFK); lastFK = fk;
  if (!storyLevel()) return;
  // diye jalao
  for (const d of diye) {
    if (d.lit) continue;
    if (alivePlayers().some(p => overlap(p, { x: d.x - 12, y: d.y - 30, w: 24, h: 30 }))) {
      d.lit = true; const S = P().diye = P().diye || {}; S[DK()] = (S[DK()] || 0) | (1 << d.k); persist();
      const n = diye.filter(x => x.lit).length;
      [1319, 1760, 2093].forEach((f, k) => setTimeout(() => beep(f, f, 0.35, 'sine', 0.05), k * 80));
      floatText(d.x, d.y - 40, `🪔 ${n}/3`, '#ffe082', 20); score += 300;
      for (let i = 0; i < 18; i++) particles.push({ x: d.x, y: d.y - 14, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 4 - 1, life: 40, color: ['#ffca28', '#ff8f00', '#fff8e1'][i % 3] });
      kaamEv('diya');
      if (n === 3) {
        P().diyeFull = P().diyeFull || {};
        if (!P().diyeFull[DK()]) { P().diyeFull[DK()] = 1; addSikke(1, L2('is level ke saare diye jal gaye!', 'all lamps lit in this level!')); }
        else toast(L2('🪔 Saare diye jal gaye!', '🪔 All lamps lit!'), '#ffe082');
      }
    }
  }
  // chhupa dwar → khazana kamra, aur wapas
  if (door && !door.used && !inRoom && room && alivePlayers().some(p => overlap(p, { x: door.x + 6, y: door.y + 8, w: 20, h: 40 }))) {
    inRoom = true; teleport((room.rx + 2) * TILE, 15 * TILE);
    floatText((room.rx + 6) * TILE, 11 * TILE, L2('🚪 KHAZANA KAMRA!', '🚪 TREASURE ROOM!'), '#ffd54f', 24);
    P().doors = P().doors || {}; if (!P().doors[DK()]) { P().doors[DK()] = 1; persist(); kaamEv('door'); }
  }
  if (inRoom && room && alivePlayers().some(p => overlap(p, room.exit))) {
    inRoom = false; door.used = true; teleport(door.x + 40, door.y + door.h);
    if (room.gems.every(g => g.got)) {
      P().room = P().room || {};
      if (!P().room[DK()]) { P().room[DK()] = 1; addSikke(1, L2('khazana kamra saaf!', 'treasure room cleared!')); }
    }
  }
  // 🌪️ aandhi
  if (windOn) {
    windT++;
    const c = windT % 540, dir = [-1, -1, 1][Math.floor(windT / 540) % 3];
    if (c === 300) { beep(140, 220, 0.9, 'sawtooth', 0.025); if (!P().windTip) { P().windTip = 1; persist(); toast(L2('🌪️ Aandhi aa rahi hai! Hawa tumhe dhakelegi - sambhal ke koodo', '🌪️ A sandstorm is coming! The wind will push you'), '#ffcc80'); } }
    if (c >= 390) {
      for (const p of alivePlayers()) if (!p.wet && !p.cling) p.vx += dir * (p.onGround ? 0.16 : 0.3);
      if (c % 40 === 0) beep(90, 160, 0.5, 'sawtooth', 0.02);
    }
  }
  updateMini();
  if (mshots.length) updateMshots();
}; }

// ---------- 🌿 bel: pakdo, JUMP dabaye rakho = upar, chhodo = neeche phislo ----------
{ const base = playerCore; playerCore = function (p) {
  const v = p.cling;
  if (!v) {
    base(p);
    if (p.clingCd > 0) p.clingCd--;
    else if (vines.length && !p.onGround && !p.wet && !p.dying) for (const vn of vines) {
      if (Math.abs(p.x + p.w / 2 - vn.x) < 14 && p.y + p.h > vn.top + 8 && p.y < vn.bot) {
        p.cling = vn; p.vy = 0; p.vx = 0; p.holdLR = 0; beep(500, 700, 0.08, 'triangle', 0.04);
        if (!P().belTip) { P().belTip = 1; persist(); toast(L2('🌿 Bel pakdi! JUMP dabaye rakho = upar chadho, ←/→ = chhodo', '🌿 Vine grabbed! Hold JUMP to climb, ←/→ to let go'), '#c5e1a5'); }
        break;
      }
    }
    return;
  }
  const C = ctrlFor(p), left = down(...C.left), right = down(...C.right);
  p.holdLR = left || right ? (p.holdLR || 0) + 1 : 0;
  const letGo = (dir) => { p.cling = null; p.clingCd = 30; p.vy = -6; p.vx = dir * 3.5; p.facing = dir || p.facing; };
  if (hit(...C.left) || (left && p.holdLR > 20)) { letGo(-1); return; }
  if (hit(...C.right) || (right && p.holdLR > 20)) { letGo(1); return; }
  p.x = v.x - p.w / 2; p.vx = 0; p.onGround = false;
  p.vy = down(...C.jump) ? -2.4 : 1.0;
  p.y += p.vy; p.anim += Math.abs(p.vy) * 0.12;
  if (p.y + p.h < v.top + 10) { p.cling = null; p.clingCd = 30; p.vy = -9.5; beep(600, 1000, 0.12, 'triangle', 0.05); }
  else if (p.y + p.h > v.bot + 16) { p.cling = null; p.clingCd = 30; }
  if (p.invuln > 0) p.invuln--;
  if (p.fireCd > 0) p.fireCd--;
}; }

// ---------- dikhawat (duniya ke andar) ----------
function drawVine(v) {
  if (v.x < cam.x - 40 || v.x > cam.x + W + 40) return;
  ctx.strokeStyle = '#33691e'; ctx.lineWidth = 4; ctx.beginPath();
  for (let y = v.top - 6; y <= v.bot; y += 6) { const x = v.x + Math.sin(y * 0.06 + frame * 0.03) * 3; y === v.top - 6 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  ctx.fillStyle = '#7cb342';
  for (let y = v.top + 8, k = 0; y < v.bot; y += 18, k++) { const x = v.x + Math.sin(y * 0.06 + frame * 0.03) * 3, s = k % 2 ? 1 : -1;
    ctx.beginPath(); ctx.ellipse(x + s * 7, y, 7, 3.5, s * 0.5, 0, Math.PI * 2); ctx.fill(); }
}
function drawDiya(d) {
  if (d.x < cam.x - 120 || d.x > cam.x + W + 120) return;
  const x = d.x, y = d.y;
  if (d.lit) {
    const g = ctx.createRadialGradient(x, y - 14, 4, x, y - 14, 90 + Math.sin(frame * 0.1) * 6);
    g.addColorStop(0, 'rgba(255,200,90,0.42)'); g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 14, 96, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#8d4a24'; ctx.beginPath(); ctx.moveTo(x - 12, y - 8); ctx.quadraticCurveTo(x, y + 2, x + 12, y - 8); ctx.lineTo(x + 15, y - 10); ctx.lineTo(x - 13, y - 10); ctx.fill();
  ctx.fillStyle = '#bf6a35'; ctx.beginPath(); ctx.ellipse(x, y - 10, 13, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d2e12'; ctx.fillRect(x - 1, y - 14, 2, 4);
  if (d.lit) drawFlame(x, y - 18, 4.5);
  else if (frame % 90 < 18) { const a = (frame % 90) / 18; ctx.fillStyle = `rgba(255,236,150,${1 - a})`; const sx = x + 8, sy = y - 22 - a * 6;
    ctx.beginPath(); ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 1.5, sy - 1.5); ctx.lineTo(sx + 5, sy); ctx.lineTo(sx + 1.5, sy + 1.5); ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 1.5, sy + 1.5); ctx.lineTo(sx - 5, sy); ctx.lineTo(sx - 1.5, sy - 1.5); ctx.fill(); }
}
function drawDoor() {
  const d = door; if (!d || d.x < cam.x - 60 || d.x > cam.x + W + 60) return;
  ctx.fillStyle = '#4e342e'; rr(d.x - 3, d.y - 6, d.w + 6, d.h + 6, 12); ctx.fill();
  ctx.fillStyle = d.used ? '#5d4037' : '#8d6e63'; rr(d.x + 2, d.y, d.w - 4, d.h, 10); ctx.fill();
  ctx.strokeStyle = '#3e2723'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(d.x + 16, d.y + 4); ctx.lineTo(d.x + 16, d.y + d.h); ctx.stroke();
  ctx.fillStyle = '#ffc107'; ctx.beginPath(); ctx.arc(d.x + 11, d.y + 28, 2, 0, Math.PI * 2); ctx.arc(d.x + 21, d.y + 28, 2, 0, Math.PI * 2); ctx.fill();
  if (!d.used) { ctx.fillStyle = `rgba(255,215,64,${0.25 + 0.2 * Math.sin(frame * 0.12)})`; rr(d.x + 2, d.y, d.w - 4, d.h, 10); ctx.fill(); }
}
function drawRoomBits() {
  if (!room) return;
  const e = room.exit;
  if (e.x < cam.x + W + 40 && e.x > cam.x - 80) {
    ctx.fillStyle = '#c62828'; ctx.fillRect(e.x - 4, e.y, 6, e.h); ctx.fillRect(e.x + e.w - 2, e.y, 6, e.h);
    ctx.fillStyle = '#ffb300'; rr(e.x - 10, e.y - 10, e.w + 20, 12, 5); ctx.fill();
    ctx.fillStyle = `rgba(255,224,130,${0.3 + 0.15 * Math.sin(frame * 0.1)})`; ctx.fillRect(e.x + 2, e.y + 2, e.w - 4, e.h - 2);
    text('↩', e.x + e.w / 2, e.y + 32, 22, '#5d4037');
  }
  const sx = (room.rx + 4) * TILE;
  if (sx < cam.x + W && sx > cam.x - 300) text(L2('✨ KHAZANA KAMRA ✨', '✨ TREASURE ROOM ✨'), sx + 120, 4 * TILE, 22, '#ffd54f');
}
{ const base = drawItems; drawItems = function () {
  base();
  if (!level) return;
  vines.forEach(drawVine); drawDoor(); drawRoomBits(); diye.forEach(drawDiya); drawMini(); drawMshots();
}; }
// 🛺 auto-rickshaw (chalti platform ki jagah)
function drawAuto(pl) {
  if (pl.x > cam.x + W + 20 || pl.x + pl.w < cam.x - 20) return;
  const x = pl.x, y = pl.y, w = pl.w, dir = pl.dx >= 0 ? 1 : -1;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 46, w / 2, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd600'; rr(x, y, w, 12, 6); ctx.fill(); // chhat
  ctx.fillStyle = pl.col; ctx.beginPath();
  ctx.moveTo(x + 6, y + 10); ctx.lineTo(x + w - 6, y + 10); ctx.lineTo(x + w - 2, y + 36); ctx.lineTo(x + 2, y + 36); ctx.fill();
  ctx.fillStyle = 'rgba(200,235,255,0.7)'; const fx = dir > 0 ? x + w - 30 : x + 8; ctx.fillRect(fx, y + 13, 22, 11);
  ctx.fillStyle = '#212121'; ctx.fillRect(x + 4, y + 30, w - 8, 4);
  ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(dir > 0 ? x + w - 4 : x + 4, y + 26, 3, 0, Math.PI * 2); ctx.fill();
  for (const wx of [x + 18, x + w - 18]) { ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(wx, y + 38, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#90a4ae'; ctx.beginPath(); ctx.arc(wx, y + 38, 3, 0, Math.PI * 2); ctx.fill(); }
  text('🛺', x + w / 2, y + 22, 12, '#fff');
}
{ const base = drawPlats; drawPlats = function () {
  const all = plats;
  if (!all.some(p => p.car)) return base();
  try { plats = all.filter(p => !p.car); base(); } finally { plats = all; }
  all.filter(p => p.car).forEach(drawAuto);
}; }

// ---------- 😵 haarne par: chakkar + sir ke upar ghoomte taare ----------
{ const base = killPlayer; killPlayer = function (fell, p) {
  const q = p || player, was = q && q.dying;
  base(fell, p);
  if (q && q.dying && !was) { puff(q.x + q.w / 2, q.y + q.h / 2, 8, 'rgba(255,255,255,0.9)'); beep(1400, 260, 0.7, 'sine', 0.05); }
}; }
function starAt(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  ctx.closePath(); ctx.fill();
}
{ const base = drawPlayer; drawPlayer = function () {
  base();
  for (const p of players) {
    if (!p.dying) continue;
    const T = gameMode === 'duo' && state === 'playing' ? p.deathT : stateTimer;
    const cx = p.x + p.w / 2, cy = T < 30 ? p.y + p.h / 2 - 18 : p.y + p.h + 22;
    for (let k = 0; k < 3; k++) {
      const a = T * 0.18 + k * Math.PI * 2 / 3;
      ctx.fillStyle = k === 1 ? '#fff59d' : '#ffd54f';
      starAt(cx + Math.cos(a) * 18, cy + Math.sin(a) * 6, 6);
    }
  }
}; }

// ---------- HUD: diye, aandhi, mini-boss ----------
{ const base = drawHUD; drawHUD = function () {
  if (windOn && storyLevel() && state === 'playing') {
    const c = windT % 540, dir = [-1, -1, 1][Math.floor(windT / 540) % 3];
    if (c >= 390) {
      ctx.fillStyle = 'rgba(214,170,100,0.13)'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,236,190,0.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 28; i++) { const y = (i * 97 + 30) % H, len = 40 + (i % 4) * 20, x = ((dir * frame * (12 + i % 5) + i * 211) % (W + 200) + W + 200) % (W + 200) - 100;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dir * len, y + 2); ctx.stroke(); }
    }
  }
  base();
  if (!storyLevel() || !(state === 'playing' || state === 'ready' || state === 'clear')) return;
  if (diye.length) {
    const n = diye.filter(d => d.lit).length;
    ctx.fillStyle = 'rgba(10,14,30,0.5)'; rr(W - 112, 48, 100, 28, 10); ctx.fill();
    text(`🪔 ${n}/${diye.length}`, W - 62, 62, 17, n === diye.length ? '#ffd54f' : '#fff');
  }
  if (windOn && state === 'playing') {
    const c = windT % 540;
    if (c >= 300 && c < 390 && Math.floor(frame / 12) % 2 === 0) text(L2('🌪️ AANDHI AA RAHI HAI!', '🌪️ SANDSTORM COMING!'), W / 2, 66, 20, '#ffcc80');
    else if (c >= 390) text('🌪️', W / 2, 66, 22, '#fff');
  }
  if (mini && mini.active && !mini.dead) {
    ctx.fillStyle = 'rgba(10,14,30,0.6)'; rr(W / 2 - 130, 82, 260, 30, 10); ctx.fill();
    text('⚔️ ' + miniName(mini) + '  ' + '❤'.repeat(mini.hp) + '♡'.repeat(3 - mini.hp), W / 2, 97, 16, '#ff8a80');
  }
  drawMiniIntro();
}; }
{ const base = render; render = function () {
  base();
  if (flashT > 0) { ctx.fillStyle = `rgba(255,250,230,${flashT / 18})`; ctx.fillRect(0, 0, W, H); flashT--; }
}; }

// ---------- 📜 gaon ke kaam (quests) ----------
const KAAM = [
  { id: 'kill', need: 20, rew: 2, hi: '20 dushman haraao', en: 'Defeat 20 enemies', who: ['Ramu Kaka', 'Uncle Ramu'] },
  { id: 'gem', need: 60, rew: 2, hi: '60 gems ikatthe karo', en: 'Collect 60 gems', who: ['Sunaar Chacha', 'The Jeweller'] },
  { id: 'diya', need: 4, rew: 3, hi: '4 chhupe diye jalao', en: 'Light 4 hidden lamps', who: ['Pujari Ji', 'The Priest'] },
  { id: 'mini', need: 1, rew: 3, hi: 'Ek mini-boss haraao', en: 'Beat a mini-boss', who: ['Pehlwan Bhaiya', 'The Wrestler'] },
  { id: 'door', need: 1, rew: 3, hi: 'Ek chhupa dwar dhoondho', en: 'Find a secret door', who: ['Daadi Maa', 'Grandma'] },
  { id: 'clean', need: 2, rew: 3, hi: '2 level bina haare paar karo', en: 'Clear 2 levels without dying', who: ['Mukhiya Ji', 'The Headman'] },
  { id: 'chakri', need: 6, rew: 2, hi: 'Agni Chakri se 6 dushman jalao', en: 'Burn 6 enemies with the Fire Wheel', who: ['Pataakhe wale', 'The Firework Seller'] },
  { id: 'clear', need: 3, rew: 2, hi: '3 level paar karo', en: 'Clear 3 levels', who: ['Postman Chacha', 'The Postman'] },
];
const kDef = id => KAAM.find(k => k.id === id);
function ensureKaam() {
  const P0 = P(); if (!Array.isArray(P0.kaam)) P0.kaam = [];
  while (P0.kaam.length < 3) {
    const free = KAAM.filter(k => !P0.kaam.some(q => q.id === k.id) && k.id !== P0.lastKaam);
    const k = free[Math.floor(Math.random() * free.length)] || KAAM[0];
    P0.kaam.push({ id: k.id, n: 0 });
  }
  return P0.kaam;
}
function kaamEv(id, k = 1) {
  if (!(gameMode === 'adv' || gameMode === 'duo')) return;
  for (const q of ensureKaam()) {
    const d = kDef(q.id); if (!d || q.id !== id || q.n >= d.need) continue;
    q.n = Math.min(d.need, q.n + k);
    if (q.n >= d.need) toast(L2(`📜 Kaam poora: ${d.hi}! Gaon mein inaam lo`, `📜 Task done: ${d.en}! Claim it in the village`), '#c5e1a5');
    persist();
  }
}
const kaamReady = () => ensureKaam().filter(q => q.n >= (kDef(q.id) || { need: 1e9 }).need).length;
function kaamClaim(q) {
  const d = kDef(q.id); if (!d || q.n < d.need) { SFX.bump(); toast(L2('Abhi kaam poora nahi hua', 'Task not finished yet'), '#ffcc80'); return; }
  const K = ensureKaam(); K.splice(K.indexOf(q), 1); P().lastKaam = q.id;
  addSikke(d.rew, L2(d.who[0] + ' ne inaam diya!', d.who[1] + ' gave a reward!'));
  ensureKaam(); persist();
}
{ const base = killEnemy; killEnemy = function (e, flip) { base(e, flip); kaamEv('kill'); }; }
{ const base = addGem; addGem = function () { base.apply(this, arguments); kaamEv('gem'); }; }
{ const base = onLevelClear; onLevelClear = function () { base.apply(this, arguments); kaamEv('clear'); if (levelDeaths === 0) kaamEv('clean'); }; }

// ---------- 💬 doston ki kahani ----------
const DOST = {
  fox: ['Main TIKKU hoon! Gaon ki sabse tez lomdi.\nMagmo ne hamara Crystal chura liya - use wapas laana mera vaada hai.',
        "I'm TIKKU! The fastest fox in the village.\nMagmo stole our Crystal - I promised to bring it back."],
  bunny: ['Main BUNTY! Tikku ka bachpan ka padosi.\nGajar ke khet mein kood-kood ke itni oonchi chhalang seekhi!',
          "I'm BUNTY! Tikku's neighbour since we were small.\nI learned my high jumps hopping through the carrot fields!"],
  panda: ['Main BHOLU! Baans ke jungle se aaya hoon.\nThoda dheema hoon, par chot sehne mein sabse mazboot.',
          "I'm BHOLU! I came from the bamboo forest.\nA bit slow, but I'm the toughest of all."],
  owl: ['Main CHIKU! Raat bhar jaag ke taare ginta hoon.\nPankh khol ke dheere-dheere utarna meri kala hai.',
        "I'm CHIKU! I stay up all night counting stars.\nGliding down slowly with open wings is my art."],
  tota: ['Main MITHU! Mele mein jyotish wale ke pinjre mein tha.\nTikku ne azaad kiya - ab hawa mein 2 baar phadphada ke madad karta hoon.',
         "I'm MITHU! I was caged at a fortune-teller's stall at the fair.\nTikku set me free - now I flap twice in the air to help."],
  turtle: ['Main KACHHU! Sau saal ka hoon, sab kuch dekha hai.\nMera khol har jaan mein ek chot jhel leta hai. Jaldi kya hai?',
           "I'm KACHHU! A hundred years old - I've seen it all.\nMy shell takes one hit every life. What's the hurry?"],
  robot: ['Main BOLT-U! Neon Shehar ki factory mein bana tha.\nRobo-Raja ka hukum maanne se mana kiya aur Tikku ka dost ban gaya.',
          "I'm BOLT-U! I was built in a Neon City factory.\nI refused the Robo King's orders and became Tikku's friend."],
  gubbu: ['Main GUBBU! Chhupa hua dost - mujhe bahut kam log dhoondh paate hain.\nHawa mein tairna mujhe sabse achha lagta hai.',
          "I'm GUBBU! The hidden friend - few ever find me.\nFloating through the air is what I love most."],
};
const dostIds = () => Object.keys(CHARS);
const dostOwned = id => id === 'fox' || (save.chars || []).includes(id);

// ---------- gaon ki screens: kaam + dost ----------
MENU_STATES.add('kaam'); MENU_STATES.add('dost');
{ const base = menuItems; menuItems = function () {
  if (state === 'kaam') {
    const it = ensureKaam().map(q => ({ label: () => { const d = kDef(q.id); return q.n >= d.need ? L2(`🎁 INAAM LO  🪙${d.rew}`, `🎁 CLAIM  🪙${d.rew}`) : `${q.n} / ${d.need}`; }, act: () => kaamClaim(q) }));
    it.push({ label: t('back'), act: () => { SFX.tick(); menuSel = 0; goState('gaon'); } });
    return it;
  }
  if (state === 'dost') {
    const it = dostIds().map(id => ({ label: () => (dostOwned(id) ? '' : '🔒 ') + charName(id), act: () => { SFX.tick(); } }));
    it.push({ label: t('back'), act: () => { SFX.tick(); menuSel = 0; goState('gaon'); } });
    it.cols = 5; return it;
  }
  const it = base();
  if (state === 'gaon' && !it.some(x => x.kaam)) {
    const back = it.pop();
    it.push({ kaam: 1, label: () => { const n = kaamReady(); return L2('📜 GAON KE KAAM', '📜 VILLAGE TASKS') + (n ? ` (${n}🎁)` : ''); }, act: () => { SFX.tick(); menuSel = 0; goState('kaam'); } });
    it.push({ label: () => L2('💬 DOSTON SE BAAT', '💬 TALK TO FRIENDS'), act: () => { SFX.tick(); menuSel = 0; goState('dost'); } });
    it.push(back); it.cols = 3;
  }
  return it;
}; }
{ const base = menuBack; menuBack = function () { if (state === 'kaam' || state === 'dost') { SFX.tick(); menuSel = 0; goState('gaon'); } else base(); }; }
function drawKaam() {
  drawYatraBg(1);
  text(L2('📜 GAON KE KAAM', '📜 VILLAGE TASKS'), W / 2, 50, 30, '#5d3a14');
  text(L2('Gaon walon ki madad karo, sikke kamao. Kaam khelte-khelte poore hote hain.', 'Help the villagers and earn coins. Tasks fill up as you play.'), W / 2, 88, 15, '#5d3a14');
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(W - 150, 20, 130, 34, 12); ctx.fill(); text('🪙 ' + P().sikke, W - 85, 37, 19, '#fff3c4');
  ensureKaam().forEach((q, i) => {
    const d = kDef(q.id), y = 120 + i * 90, done = q.n >= d.need;
    ctx.fillStyle = done ? 'rgba(165,214,167,0.55)' : 'rgba(255,248,225,0.6)'; rr(70, y, W - 140, 74, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(110,60,20,0.6)'; ctx.lineWidth = 2; rr(70, y, W - 140, 74, 14); ctx.stroke();
    text(L2(d.who[0], d.who[1]) + ':', 92, y + 20, 14, '#6d4c41', 'left');
    text(L2(d.hi, d.en), 92, y + 42, 19, '#3e2723', 'left');
    ctx.fillStyle = 'rgba(93,58,20,0.25)'; rr(92, y + 56, 330, 9, 4); ctx.fill();
    ctx.fillStyle = done ? '#43a047' : '#ff8f00'; rr(92, y + 56, 330 * Math.min(1, q.n / d.need), 9, 4); ctx.fill();
    text('🪙 ' + d.rew, 470, y + 42, 18, '#5d3a14', 'left');
  });
  drawMenuGrid(menuItems(), W / 2 + 150, 137, 250, 40, 0, 50, 1, 16);
}
function drawDost() {
  const gy = 250;
  const sky = ctx.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#90caf9'); sky.addColorStop(1, '#fff3e0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, gy);
  ctx.fillStyle = '#c8a26a'; ctx.fillRect(0, gy, W, H - gy); ctx.fillStyle = '#7cb342'; ctx.fillRect(0, gy, W, 8);
  text(L2('💬 DOSTON SE BAAT', '💬 TALK TO FRIENDS'), W / 2, 36, 28, '#ffcc4d');
  const ids = dostIds(), sel = Math.min(menuSel, ids.length);
  ids.forEach((id, i) => {
    const x = 90 + i * ((W - 180) / Math.max(1, ids.length - 1)), on = i === sel;
    ctx.save(); ctx.translate(x, gy + 4 - (on ? Math.abs(Math.sin(frame * 0.1)) * 8 : 0)); ctx.scale(on ? 1.7 : 1.3, on ? 1.7 : 1.3);
    if (!dostOwned(id)) ctx.filter = 'brightness(0) opacity(0.55)';
    drawHero(0, 0, 1, on ? frame * 0.08 : 0, { kind: id, scarf: id === save.char ? scarfCol() : '#2e9d5b' });
    ctx.restore(); ctx.filter = 'none';
  });
  if (sel < ids.length) {
    const id = ids[sel], own = dostOwned(id);
    ctx.fillStyle = 'rgba(255,248,225,0.92)'; rr(80, 300, W - 160, 130, 16); ctx.fill();
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2; rr(80, 300, W - 160, 130, 16); ctx.stroke();
    // bolne wale dost ki badi tasveer
    ctx.save(); ctx.translate(150, 422 + Math.sin(frame * 0.08) * 2); ctx.scale(2.6, 2.6);
    if (!own) ctx.filter = 'brightness(0) opacity(0.55)';
    drawHero(0, 0, 1, frame * 0.04, { kind: id, scarf: id === save.char ? scarfCol() : '#2e9d5b' });
    ctx.restore(); ctx.filter = 'none';
    text(charName(id), 230, 326, 20, '#bf360c', 'left');
    const s = own ? (DOST[id] || DOST.gubbu)[lang === 'hi' ? 0 : 1] : L2('🔒 Abhi ye dost tumhare saath nahi hai.\nDukaan se kholo - tab ye apni kahani sunayega.', "🔒 This friend hasn't joined you yet.\nUnlock them in the shop to hear their story.");
    s.split('\n').forEach((ln, k) => text(ln, 230, 362 + k * 30, 16, '#3e2723', 'left'));
  }
  drawMenuGrid(menuItems(), W / 2 - 449, 452, 170, 34, 12, 8, 5, 15);
}
SUB_SCREENS.kaam = drawKaam;
SUB_SCREENS.dost = drawDost;

// ---------- 🎬 har world ke shuru mein: boss ka parichay ----------
const WINFO = {
  1: { th: 'day', boss: 'magmo', bn: ['MAGMO', 'MAGMO'], name: ['Hara Bhara Desh', 'Green Lands'],
       tip: ['Barf par phislan 🧊, registaan mein aandhi 🌪️, jungle mein bel 🌿\naur shehar mein auto ki chhat 🛺! Aakhir mein MAGMO intezaar kar raha hai.',
             'Slippery snow 🧊, desert sandstorms 🌪️, jungle vines 🌿\nand auto-rickshaw roofs 🛺! MAGMO waits at the end.'] },
  2: { th: 'autumn', boss: 'bijli', bn: ['BIJLI BAAZ', 'THUNDER HAWK'], name: ['Toofani Raasta', 'Stormy Road'],
       tip: ['Patjhad van mein bel pe chadho 🌿, chaand par lambi chhalang lagao.\nToofani Qile mein BIJLI BAAZ aasmaan se waar karega!',
             'Climb vines in the autumn woods 🌿, take long jumps on the moon.\nThe THUNDER HAWK strikes from the sky in the Storm Fort!'] },
  3: { th: 'dunes', boss: 'baadal', bn: ['BAADAL RAJA', 'CLOUD KING'], name: ['Ret aur Baadal', 'Sand & Clouds'],
       tip: ['Ret ke samundar mein aandhi 🌪️, barf ki gufa mein phislan 🧊.\nSabse upar BAADAL RAJA ka darbar hai!',
             'Sandstorms in the dunes 🌪️, slippery ice caves 🧊.\nThe CLOUD KING holds court at the very top!'] },
  4: { boss: 'octo', bn: ['KAALU', 'INKY'], tip: ['Paani mein tairo, bulbulon se saans lo.\nKAALU apni syahi se andhera kar deta hai!', 'Swim and breathe from bubbles.\nINKY darkens the water with ink!'] },
  5: { boss: 'robo', bn: ['ROBO-RAJA', 'ROBO KING'], tip: ['Neon sadkon par auto-rickshaw ki chhat pe savaari karo 🛺.\nTower ke upar ROBO-RAJA baitha hai.', 'Ride auto-rickshaw roofs over neon roads 🛺.\nThe ROBO KING sits atop his tower.'] },
  6: { boss: 'dragon', bn: ['AGNI DRAGON', 'FIRE DRAGON'], tip: ['Lava se door raho, fuvvaron se uchhlo.\nGufa mein AGNI DRAGON aag ugalta hai!', 'Stay off the lava, bounce on the geysers.\nThe FIRE DRAGON breathes fire in its cave!'] },
  7: { boss: 'ufo', bn: ['UFO-RAJA', 'UFO KING'], tip: ['Yahan gravity kam hai - lambi chhalang!\nUFO-RAJA ka jahaz sabse upar hai.', 'Low gravity here - long jumps!\nThe UFO KING\'s ship is at the top.'] },
  8: { boss: 'ghadi', bn: ['JAADUGAR GHADI', 'WIZARD CLOCK'], tip: ['Ulta Mahal mein upar-neeche palat jaata hai!\nJAADUGAR GHADI waqt se khelta hai.', 'In the Upside Palace, up becomes down!\nThe WIZARD CLOCK plays with time.'] },
  9: { boss: 'saya', bn: ['ANDHERA SAYA', 'DARK SHADOW'], tip: ['Aakhri safar! Saare dost saath hain.\nANDHERA SAYA Crystal ke dil mein chhupa hai.', 'The final journey! All friends are with you.\nThe DARK SHADOW hides in the Crystal Heart.'] },
};
for (const w in WINFO) {
  const I = WINFO[w];
  if (w >= 4 && typeof WORLDS !== 'undefined' && WORLDS[w]) { I.th = WORLDS[w].theme; I.name = [WORLDS[w].name.hi, WORLDS[w].name.en]; }
  STR.hi['stBossW' + w] = I.tip[0]; STR.en['stBossW' + w] = I.tip[1];
  const pg = { th: I.th, scene: 'bossShow', key: 'stBossW' + w, w: +w };
  const list = w == 1 ? INTRO : w == 2 ? INTRO2 : w == 3 ? INTRO3 : (typeof W_INTRO !== 'undefined' ? W_INTRO[w] : null);
  if (list && !list.some(p => p.scene === 'bossShow')) list.push(pg);
}
{ const base = drawStory; drawStory = function () {
  const pg = story.pages[story.i];
  if (!pg || pg.scene !== 'bossShow') return base();
  const I = WINFO[pg.w], T = story.t, G = 440, th = THEMES[pg.th] || THEMES.day;
  cam.x = frame * 0.5;
  drawBackground(th, cam.x);
  ctx.fillStyle = th.dirt; ctx.fillRect(0, G, W, H - G);
  ctx.fillStyle = th.grass; ctx.fillRect(0, G, W, 12); ctx.fillStyle = th.grassHi; ctx.fillRect(0, G, W, 4);
  ctx.fillStyle = 'rgba(10,8,25,0.35)'; ctx.fillRect(0, 0, W, G);
  const by = Math.min(70, -40 + T * 5);
  ctx.fillStyle = 'rgba(10,12,30,0.72)'; rr(W / 2 - 300, by - 34, 600, 70, 16); ctx.fill();
  text('WORLD ' + pg.w, W / 2, by - 12, 18, '#ffcc4d');
  text(L2(I.name[0], I.name[1]), W / 2, by + 14, 30, '#fff');
  heroAt(250, G, 2.4);
  if (T > 40 && Math.floor(T / 18) % 2 === 0) text('!', 262, 300, 44, '#ffeb3b');
  try {
    if (T < 40) ctx.filter = 'brightness(0) opacity(0.8)';
    drawBossAt(I.boss, 680, G, 1.4);
  } catch (e) {} finally { ctx.filter = 'none'; }
  if (T === 40) { beep(110, 55, 0.6, 'sawtooth', 0.08); shake = 8; }
  if (T >= 40 && T < 52) { ctx.fillStyle = `rgba(255,255,255,${(52 - T) / 12 * 0.8})`; ctx.fillRect(0, 0, W, H); }
  if (T >= 40) {
    const s = 1 + Math.max(0, (60 - T) / 40);
    ctx.fillStyle = 'rgba(183,28,28,0.85)'; rr(680 - 150 * s, 190 - 18 * s, 300 * s, 36 * s, 10); ctx.fill();
    text('⚠️ BOSS: ' + L2(I.bn[0], I.bn[1]), 680, 190, 20 * s, '#fff');
  }
  ctx.fillStyle = 'rgba(10,12,30,0.8)'; rr(50, 458, 860, 76, 14); ctx.fill();
  const lines = t(pg.key).split('\n');
  lines.forEach((ln, k) => text(ln, W / 2, 496 + (k - (lines.length - 1) / 2) * 27, 18, '#fff'));
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(W / 2 - 200, 10, 400, 28, 10); ctx.fill();
  text(t('storyNext'), W / 2, 24, 14, '#fff');
  for (let k = 0; k < story.pages.length; k++) {
    ctx.fillStyle = k === story.i ? '#ffcc4d' : 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(W - 40 - (story.pages.length - 1 - k) * 18, 24, 5, 0, Math.PI * 2); ctx.fill();
  }
}; }


// ================= CRYSTAL KA PATTHAR (? wale dabbe ki jagah) =================
// ab latakti matki (dahi-handi): pehli takkar darar, doosri: matki phoot ke cheez nikalti hai. Rang har world ka apna.
const crk = new Map();
const CRY_COL = { lava: ['#ff7043', '#ffccbc'], volcano: ['#ff7043', '#ffccbc'], snow: ['#b3e5fc', '#ffffff'], icecave: ['#b3e5fc', '#ffffff'],
  jungle: ['#66bb6a', '#dcedc8'], temple: ['#66bb6a', '#dcedc8'], day: ['#4dd0e1', '#e0f7fa'], sunset: ['#ffb74d', '#fff3e0'], autumn: ['#ffb74d', '#fff3e0'],
  desert: ['#ffd54f', '#fffde7'], dunes: ['#ffd54f', '#fffde7'], candy: ['#f48fb1', '#fce4ec'], night: ['#9575cd', '#ede7f6'], moon: ['#9575cd', '#ede7f6'],
  space: ['#7c4dff', '#ede7f6'], city: ['#e040fb', '#f3e5f5'], neon: ['#e040fb', '#f3e5f5'], storm: ['#90caf9', '#e3f2fd'], cave: ['#26c6da', '#e0f7fa'],
  crystal: ['#ea80fc', '#fce4ec'], sky: ['#81d4fa', '#ffffff'], clouds: ['#81d4fa', '#ffffff'], water: ['#4fc3f7', '#e1f5fe'], deepsea: ['#4fc3f7', '#e1f5fe'], ulta: ['#ba68c8', '#f3e5f5'] };
const cryCol = () => CRY_COL[level && level.themeName] || ['#4dd0e1', '#e0f7fa'];
const MATKI = {}; loadPic(MATKI, 'chars/matki.webp');
const _matkiC = new Map(); if (typeof GFX_REDO !== 'undefined') GFX_REDO.add(() => { _matkiC.clear(); _khC.clear(); });
function matkiPic(c) { // poori matki + is duniya ke rang ki patti
  if (_matkiC.has(c)) return _matkiC.get(c);
  const mk = () => { const k = document.createElement('canvas'); k.width = k.height = 112; return k; }, a = mk(), b = mk(), x = a.getContext('2d'), y = b.getContext('2d');
  y.drawImage(MATKI.img, 112, 0, 112, 112, 0, 0, 112, 112); y.globalCompositeOperation = 'multiply'; y.fillStyle = c; y.fillRect(0, 0, 112, 112);
  y.globalCompositeOperation = 'destination-in'; y.drawImage(MATKI.img, 112, 0, 112, 112, 0, 0, 112, 112);
  x.drawImage(MATKI.img, 0, 0, 112, 112, 0, 0, 112, 112); x.drawImage(b, 0, 0); _matkiC.set(c, a); return a;
}
function matkiGlow(c) { const k = c + 'g'; if (_matkiC.has(k)) return _matkiC.get(k); const a = document.createElement('canvas'); a.width = a.height = 50; const x = a.getContext('2d'), g = x.createRadialGradient(25, 25, 8, 25, 25, 25); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 50, 50); _matkiC.set(k, a); return a; }
function drawCrystalRock(x, y, h, used, cracked) {
  const [c, hi] = cryCol();
  if (!MATKI.ok) { ctx.fillStyle = used ? '#7a4a34' : '#c8622e'; ctx.beginPath(); ctx.arc(x + 16, y + 17, 15, 0, Math.PI * 2); ctx.fill(); return; }
  if (used) { ctx.drawImage(MATKI.img, 224, 0, 112, 112, x - 1, y - 1, 34, 34); return; }
  const pulse = 0.6 + 0.4 * Math.sin(frame * 0.08 + h);
  ctx.globalAlpha = 0.35 * pulse; ctx.drawImage(matkiGlow(c), x - 9, y - 9, 50, 50); ctx.globalAlpha = 1;
  ctx.drawImage(matkiPic(c), x - 1, y - 1, 34, 34);
  if (cracked) { // darar se andar ki roshni
    ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x + 6, y + 12); ctx.lineTo(x + 11, y + 16); ctx.lineTo(x + 9, y + 21); ctx.lineTo(x + 15, y + 27); ctx.moveTo(x + 11, y + 16); ctx.lineTo(x + 18, y + 14); ctx.lineTo(x + 24, y + 19); ctx.lineTo(x + 28, y + 16);
    ctx.strokeStyle = '#3a160a'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.strokeStyle = hi; ctx.globalAlpha = 0.6 + 0.4 * pulse; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
  }
}
// rassi: paas-paas ki matkiyan ek hi rassi par, beech mein jhandiyan
function drawRassi(list) {
  const F = ['#ff7043', '#ffd54f', '#66bb6a', '#42a5f5', '#ec407a'];
  for (const [x0, x1, y] of list) {
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 - 16, y - 13); ctx.quadraticCurveTo((x0 + x1) / 2, y - 5, x1 + 16, y - 13); ctx.stroke();
    ctx.fillStyle = '#8d6e4a'; for (const e of [x0 - 16, x1 + 16]) { ctx.beginPath(); ctx.arc(e, y - 13, 2.6, 0, Math.PI * 2); ctx.fill(); }
    const at = q => { const u = (q - x0 + 16) / (x1 - x0 + 32); return y - 13 + 2 * u * (1 - u) * 8; };
    for (let q = x0 - 9, i = 0; q < x1 + 12; q += 10, i++) { const yy = at(q), w = Math.sin(frame * 0.07 + q * 0.3) * 1.5; ctx.fillStyle = F[(i + (x0 >> 5)) % 5]; ctx.beginPath(); ctx.moveTo(q - 3.4, yy); ctx.lineTo(q + 3.4, yy); ctx.lineTo(q + w, yy + 6.5); ctx.fill(); }
  }
}
// ================= KHANDHAR KI DEEWAR (purani eent ki jagah): judi hui, gol kono wali, Tikku ke panje ke nishaan =================
const KH = { // m = patthar, l = roshni, d = andhera, a = nakkashi
  mitti: { m: '#c3b594', l: '#ece2c6', d: '#877a5c', a: '#94835f', k: '#5da83f' }, jungle: { m: '#7f9170', l: '#aebf98', d: '#4c5b42', a: '#55664a', k: '#5fae3f' },
  barf: { m: '#9cc9ea', l: '#e2f4ff', d: '#5b8fbb', a: '#6fa6d0', k: '#ffffff' }, lava: { m: '#4d3a3c', l: '#7c5d58', d: '#251a1d', a: '#ff8a3c' }, ret: { m: '#d9a75e', l: '#f4d294', d: '#9a6c30', a: '#a97836' },
  raat: { m: '#6b6794', l: '#9a95c8', d: '#3e3a62', a: '#c9b8ff' }, shahar: { m: '#53607e', l: '#8493b5', d: '#2c3550', a: '#4de3ff' }, mithai: { m: '#f3a9c4', l: '#ffdbe8', d: '#c06a8d', a: '#fff3f8' },
  samundar: { m: '#4f9aa6', l: '#8fd0d6', d: '#2a5f6d', a: '#ffd2a8' }, baadal: { m: '#c5d3ee', l: '#ffffff', d: '#8fa4cf', a: '#f3c55a' } };
const KH_W = { day: 'mitti', sunset: 'mitti', autumn: 'mitti', jungle: 'jungle', temple: 'jungle', snow: 'barf', icecave: 'barf', lava: 'lava', volcano: 'lava', desert: 'ret', dunes: 'ret', night: 'raat', moon: 'raat', space: 'raat', cave: 'raat', crystal: 'raat', ulta: 'raat',
  city: 'shahar', neon: 'shahar', storm: 'shahar', candy: 'mithai', water: 'samundar', deepsea: 'samundar', sky: 'baadal', clouds: 'baadal' };
const khandhar = () => KH[KH_W[level && level.themeName] || 'mitti'], _khC = new Map();
function khTile(k, n, v) { // n = khule kinaare (1 upar, 2 daayein, 4 neeche, 8 baayein), v = 0..5 nakkashi
  const key = k.m + n + '_' + v; if (_khC.has(key)) return _khC.get(key);
  const c = document.createElement('canvas'), S = 3; c.width = c.height = 32 * S; const x = c.getContext('2d'); x.scale(S, S);
  const U = n & 1, R = n & 2, D = n & 4, L = n & 8, r = 9, tl = U && L ? r : 0, tr = U && R ? r : 0, br = D && R ? r : 0, bl = D && L ? r : 0;
  x.beginPath(); x.moveTo(tl, 0); x.lineTo(32 - tr, 0); x.quadraticCurveTo(32, 0, 32, tr); x.lineTo(32, 32 - br); x.quadraticCurveTo(32, 32, 32 - br, 32); x.lineTo(bl, 32); x.quadraticCurveTo(0, 32, 0, 32 - bl); x.lineTo(0, tl); x.quadraticCurveTo(0, 0, tl, 0); x.closePath(); x.clip();
  x.fillStyle = k.m; x.fillRect(0, 0, 32, 32);
  const q = (a, b, w, h, g) => { x.fillStyle = g; x.fillRect(a, b, w, h); }, gr = (a, b, e, f, s, t) => { const o = x.createLinearGradient(a, b, e, f); o.addColorStop(0, s); o.addColorStop(1, t); return o; }, Z = 'rgba(0,0,0,0)';
  let sd = v * 97 + 13; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) { x.globalAlpha = 0.10 + rn() * 0.12; x.fillStyle = rn() < 0.5 ? k.l : k.d; x.beginPath(); x.ellipse(rn() * 32, rn() * 32, 1 + rn() * 3.5, 0.8 + rn() * 2, rn() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
  if (R) q(26, 0, 6, 32, gr(26, 0, 32, 0, Z, 'rgba(0,0,0,0.30)')); if (D) q(0, 23, 32, 9, gr(0, 23, 0, 32, Z, 'rgba(0,0,0,0.38)')); if (L) q(0, 0, 4, 32, gr(0, 0, 4, 0, 'rgba(255,255,255,0.28)', Z));
  if (U) { q(0, 0, 32, 5, k.l); q(0, 5, 32, 1.6, 'rgba(0,0,0,0.18)'); }
  const cut = f => { x.save(); x.translate(0, 0.9); x.fillStyle = x.strokeStyle = k.l; x.globalAlpha = 0.6; f(); x.restore(); x.fillStyle = x.strokeStyle = k.a; f(); }, el = (a, b, w, h, t = 0) => { x.beginPath(); x.ellipse(a, b, w, h, t, 0, 7); x.fill(); };
  if (v === 0) cut(() => { el(16, 20.5, 5, 4.2); el(9.6, 15.5, 2, 2.7, -0.4); el(13.8, 12.2, 2, 2.8, -0.1); el(18.2, 12.2, 2, 2.8, 0.1); el(22.4, 15.5, 2, 2.7, 0.4); }); // panja
  else if (v === 1) cut(() => { x.lineWidth = 1.7; x.lineCap = 'round'; x.beginPath(); for (let a = 0; a < 11; a += 0.25) { const e = 1 + a * 0.68; x.lineTo(16 + Math.cos(a) * e, 17 + Math.sin(a) * e); } x.stroke(); }); // chakra
  else if (v === 2) cut(() => { x.beginPath(); x.moveTo(8, 24); x.quadraticCurveTo(8, 11, 24, 10); x.quadraticCurveTo(24, 24, 8, 24); x.fill(); }); // patta
  else if (v === 3) { x.strokeStyle = k.d; x.globalAlpha = 0.7; x.lineWidth = 1.2; x.beginPath(); x.moveTo(5, 9); x.lineTo(12, 14); x.lineTo(10, 20); x.lineTo(17, 26); x.moveTo(12, 14); x.lineTo(20, 12); x.stroke(); x.globalAlpha = 1; } // darar
  if (U && k.k) { x.fillStyle = k.k; x.fillRect(0, 0, 32, 3.2); for (let i = 0; i < 6; i++) { const a = i * 6 + rn() * 2, h = 3 + rn() * 5; x.beginPath(); x.ellipse(a + 2, 3, 2.6, h, 0, 0, Math.PI); x.fill(); } }
  _khC.set(key, c); return c;
}
{ const base = drawTiles; drawTiles = function (th) {
  if (!level) return base(th);
  const x0 = Math.max(0, Math.floor(cam.x / TILE)), x1 = Math.min(level.w - 1, x0 + Math.ceil(W / viewScale / TILE) + 1), hid = [], hb = [];
  for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) { const t = level.grid[ty][tx]; if (t === 'B') { hb.push(tx, ty); level.grid[ty][tx] = '.'; } else if (CRATES[t] || t === 'X') { hid.push(tx, ty, t); level.grid[ty][tx] = '.'; } }
  try { base(th); } finally { for (let i = 0; i < hid.length; i += 3) level.grid[hid[i + 1]][hid[i]] = hid[i + 2]; for (let i = 0; i < hb.length; i += 2) level.grid[hb[i + 1]][hb[i]] = 'B'; }
  const k = khandhar(), sol = (a, b) => { const t = tileAt(a, b); return t === 'B' || t === '#'; };
  for (let i = 0; i < hb.length; i += 2) { const tx = hb[i], ty = hb[i + 1];
    const n = (sol(tx, ty - 1) ? 0 : 1) | (sol(tx + 1, ty) ? 0 : 2) | (sol(tx, ty + 1) ? 0 : 4) | (sol(tx - 1, ty) ? 0 : 8), h = hash2(tx, ty);
    ctx.drawImage(khTile(k, n, (h >>> 3) % 6), tx * TILE, ty * TILE + bumpOffset(tx, ty), TILE, TILE);
  }
  const R = []; // matkiyon ki rassi: jinke theek upar jagah khaali ho
  for (let i = 0; i < hid.length; i += 3) { const tx = hid[i], ty = hid[i + 1]; if (tileAt(tx, ty - 1) !== '.') continue; const l = R[R.length - 1], x = tx * TILE + 16;
    if (l && l[2] === ty * TILE && x - l[1] <= 96) l[1] = x; else R.push([x, x, ty * TILE]); }
  drawRassi(R);
  for (let i = 0; i < hid.length; i += 3) { const tx = hid[i], ty = hid[i + 1];
    drawCrystalRock(tx * TILE, ty * TILE + bumpOffset(tx, ty), hash2(tx, ty), hid[i + 2] === 'X', crk.has(tx + ',' + ty)); }
}; }
{ const base = bumpTile; bumpTile = function (tx, ty) {
  const t = tileAt(tx, ty), key = tx + ',' + ty;
  if (CRATES[t] && !crk.has(key)) { // pehli takkar: sirf darar
    crk.set(key, 1); bumps.push({ tx, ty, t: 10 });
    const [c] = cryCol();
    for (let i = 0; i < 5; i++) particles.push({ x: tx * TILE + 6 + Math.random() * 20, y: ty * TILE + 30, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2, life: 22, size: 3, color: c });
    beep(1300, 900, 0.08, 'triangle', 0.05); beep(220, 120, 0.08, 'square', 0.04); buzz(15); shake = Math.max(shake, 2);
    return;
  }
  if (CRATES[t]) { // doosri: toot ke chamakte tukde udte hain
    crk.delete(key); const [c, hi] = cryCol();
    for (let i = 0; i < 10; i++) particles.push({ x: tx * TILE + 16, y: ty * TILE + 14, vx: (Math.random() - 0.5) * 7, vy: -2 - Math.random() * 5, life: 30, size: 4, color: i % 3 === 0 ? hi : i % 3 === 1 ? c : '#c8622e' });
    beep(420, 160, 0.12, 'triangle', 0.09); beep(1800, 2400, 0.15, 'sine', 0.05);
  }
  const n0 = particles.length, r = base(tx, ty);
  if (t === 'B' && tileAt(tx, ty) === '.') { const k = khandhar(); for (let i = n0; i < particles.length; i++) particles[i].color = [k.a, k.l, k.m, k.a][i % 4]; } // tukde usi patthar ke rang ke
  return r;
}; }
