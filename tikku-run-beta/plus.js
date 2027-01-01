// =====================================================
//  TIKKU RUN - PLUS: naye features (game.js ke baad load hota hai)
//  🪙 Sikke, Hathiyar Dukaan, Robot Bolt-u + Drone, guns (Laser / Paani / Bijli),
//  bomb (Grenade / Freeze), skins, World 3 ke 2 naye level + BAADAL RAJA boss,
//  beta ki suraksha, maut ki jagah ki ginti, aur auto-tester (?autotest=1).
//  Plan: "PLAN - Tikku Run aage ka kaam.md"
// =====================================================
const L2 = (hi, en) => (lang === 'hi' ? hi : en);

// ---------- Beta: online cheezein band (asli account / leaderboard / kharid na chhedo) ----------
if (BETA) {
  track = function () {}; // beta ki ginti asli dashboard mein na jaaye
  cloudPush = async function () {};
  lbSubmit = async function () {};
  { const base = openGemStore; openGemStore = function () { toast(L2('BETA mein kharidna band hai', 'Buying is off in BETA'), '#ffcc80'); }; void base; }
}

// ---------- Naya save hissa (save.plus) ----------
const PLUS_DEF = { ver: 2, sikke: 0, guns: [], gun: '', bombs: { grenade: 0, freeze: 0, chipku: 0, blackhole: 0 }, bombSel: 'grenade', gunLv: {}, worldPaid: {}, vehs: [], veh: '',
  drone: false, skins: [], skin: '', bossPaid: {}, chal: {} };
(function loadPlus() {
  let stored = null;
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); stored = s && s.plus; } catch (e) {}
  save.plus = Object.assign(JSON.parse(JSON.stringify(PLUS_DEF)), stored || {});
  save.plus.bombs = Object.assign({ grenade: 0, freeze: 0, chipku: 0, blackhole: 0 }, save.plus.bombs || {});
  if (!Array.isArray(save.plus.guns)) save.plus.guns = [];
  if (!Array.isArray(save.plus.skins)) save.plus.skins = [];
  if (!Array.isArray(save.plus.vehs)) save.plus.vehs = [];
  save.plus.ver = 2;
})();
// sirf BETA: testing ke liye ek baar 💎 80,000 (beta ka save alag hai)
if (BETA && !save.plus.betaGift) { save.wallet += 80000; save.plus.betaGift = 1; persist(); setTimeout(() => toast('🧪 BETA: +💎 80000', '#b3e5fc'), 1500); }
const P = () => save.plus;
function addSikke(n, why) {
  P().sikke += n; persist();
  toast(`🪙 +${n}  ${why || ''}`, '#ffd54f'); SFX.life();
}

// ---------- Hathiyar: data ----------
const GUNS = {
  laser: { name: { hi: 'LASER GUN', en: 'LASER GUN' }, price: 30, dmg: 3, cd: 22, ammo: 20, col: '#ff5252' },
  paani: { name: { hi: 'PAANI PISTOL', en: 'WATER PISTOL' }, price: 8, dmg: 1, cd: 9, ammo: 40, col: '#4fc3f7' },
  bijli: { name: { hi: 'BIJLI GUN', en: 'THUNDER GUN' }, price: 25, dmg: 2, cd: 30, ammo: 15, col: '#ffeb3b' },
  barf: { name: { hi: 'BARF GUN', en: 'ICE GUN' }, price: 15, dmg: 0.5, cd: 20, ammo: 20, col: '#b3e5fc' },
};
const BOMBS = {
  grenade: { name: { hi: 'GRENADE', en: 'GRENADE' }, price: 5 },
  freeze: { name: { hi: 'FREEZE BOMB', en: 'FREEZE BOMB' }, price: 3 },
  chipku: { name: { hi: 'CHIPKU BOMB', en: 'STICKY BOMB' }, price: 7 },
  blackhole: { name: { hi: 'BLACK HOLE', en: 'BLACK HOLE' }, price: 20, space: true },
};
const BOMB_EMO = { grenade: '💣', freeze: '❄️', chipku: '🩷', blackhole: '🌀' };
// gun upgrade: Lv2 🪙 10, Lv3 🪙 20 (har level: damage +30%, goli +25%)
const UPG_PRICE = { 2: 10, 3: 20 };
const gunLv = g => Math.min(3, (P().gunLv || {})[g] || 1);
const gunDmg = g => GUNS[g].dmg * (1 + 0.3 * (gunLv(g) - 1));
const gunAmmo = g => Math.round(GUNS[g].ammo * (1 + 0.25 * (gunLv(g) - 1)));
const isSpace = () => !!level && ['moon', 'space'].includes(level.themeName);
const bombUsable = k => !BOMBS[k].space || isSpace(); // Black Hole sirf Antariksh / chaand par
const SKINS = {
  ninja: { name: { hi: 'NINJA', en: 'NINJA' }, price: 10 },
  astro: { name: { hi: 'ASTRONAUT', en: 'ASTRONAUT' }, price: 12 },
  raja: { name: { hi: 'RAJA', en: 'KING' }, price: 15 },
};
const DRONE_PRICE = 12, ROBOT_PRICE = 100;
// Competitive modes (time trial, boss rush, daily, endless) mein hathiyar band, taaki leaderboard barabar rahe
const weaponsOK = () => !(window.sayaRok === 3) && (gameMode === 'adv' || gameMode === 'duo' || gameMode === 'custom');
const BOSS_BOMB_MAX = 2;

// world ke hisaab se damage
function gunMult(g, target) {
  const th = level ? level.themeName : '';
  const wet = target ? inWater(target.x + target.w / 2, target.y + target.h / 2) : false;
  if (g === 'laser') return ['moon', 'sky', 'clouds', 'night'].includes(th) ? 2 : (th === 'water' || wet) ? 0.5 : 1;
  if (g === 'paani') return th === 'lava' || (boss && boss.kind === 'magmo' && target === boss) ? 3 : ['snow', 'icecave'].includes(th) ? 0.5 : 1;
  if (g === 'bijli') return (th === 'water' || wet) ? 2 : 1;
  if (g === 'barf') return th === 'lava' ? 0.5 : 1;
  return 1;
}

// ---------- Damage: dushman (2 jaan) aur boss (6 damage = 1 chot) ----------
let beams = [], drops = [], bombsLive = [], booms = [], bossBombsUsed = 0;
function dmgEnemy(e, d) {
  if (!e || e.dead) return;
  e.hp = (e.hp === undefined ? 2 : e.hp) - d; e.hitT = 8;
  floatText(e.x + e.w / 2, e.y - 4, '-' + (Math.round(d * 10) / 10), '#ff8a80', 13);
  if (e.hp <= 0) { e.frozen = 0; killEnemy(e, true); }
}
function bossLive() { return boss && bossStarted && !boss.dead && !boss.gone; }
function dmgBoss(d, queue) {
  const b = boss;
  if (!bossLive()) return;
  if (b.invuln > 0 && !queue) { b.flash = 3; return; }
  b.gunDmg = (b.gunDmg || 0) + d; b.flash = 6;
  floatText(b.x + b.w / 2, b.y - 4, '-' + (Math.round(d * 10) / 10), '#ffcc80', 14);
  if (b.invuln === 0 && b.gunDmg >= 6) { b.gunDmg -= 6; damageBoss(); }
}

// seedhi lakeer (laser) kahan tak jaati hai: deewar tak
function beamEnd(x, y, dir, max) {
  for (let d = 0; d <= max; d += 8) if (isSolid(Math.floor((x + dir * d) / TILE), Math.floor(y / TILE))) return x + dir * d;
  return x + dir * max;
}
function beamTarget(x, y, x2, dir) {
  let best = null, bd = 1e9;
  const lo = Math.min(x, x2), hi = Math.max(x, x2);
  for (const e of enemies) {
    if (!e.active || e.dead) continue;
    if (y < e.y - 6 || y > e.y + e.h + 6 || e.x + e.w < lo || e.x > hi) continue;
    const d = Math.abs(e.x + e.w / 2 - x); if (d < bd) { bd = d; best = e; }
  }
  if (bossLive() && y > boss.y - 6 && y < boss.y + boss.h + 6 && boss.x + boss.w > lo && boss.x < hi) {
    const d = Math.abs(boss.x + boss.w / 2 - x); if (d < bd) { bd = d; best = boss; }
  }
  return best;
}
function fireBeam(x, y, dir, range, dmg, col, gun) {
  let x2 = beamEnd(x, y, dir, range);
  const t = beamTarget(x, y, x2, dir);
  if (t) {
    x2 = dir > 0 ? t.x : t.x + t.w;
    const d = dmg * (gun ? gunMult(gun, t) : 1);
    if (t === boss) dmgBoss(d); else dmgEnemy(t, d);
  }
  beams.push({ x1: x, y1: y, x2, y2: y, col, life: 9 });
}

// ---------- Khiladi: gun, aankh ka laser, bomb ----------
function gunFor(p) {
  if (p.trial > 0) return 'laser';
  const g = P().gun;
  return g && P().guns.includes(g) ? g : '';
}
function canShoot(p) { return weaponsOK() && !!gunFor(p) && (p.trial > 0 || p.ammo > 0); }
function hasBomb() { const b = P().bombs; return weaponsOK() && Object.keys(BOMBS).some(k => b[k] > 0 && bombUsable(k)); }
const BOMB_KEYS = ['KeyB', 'KeyV'];

function weaponsTick(p) {
  if (p.dying || !weaponsOK()) return;
  const C = ctrlFor(p);
  if (p.gunCd > 0) p.gunCd--;
  if (p.eyeCd > 0) p.eyeCd--;
  const fireHit = hit(...C.fire);
  if (fireHit && !p.fire) {
    const g = gunFor(p);
    if (g && (p.trial > 0 || p.ammo > 0) && !(p.gunCd > 0)) shootGun(p, g);
    else if (p.ch === 'robot' && !(p.eyeCd > 0)) { // Bolt-u ki aankh ka laser
      fireBeam(p.x + p.w / 2 + p.facing * 10, p.y + 7, p.facing, 170, 2, '#ff1744', 'laser');
      p.eyeCd = 150; p.shootT = 10; beep(1400, 500, 0.12, 'square', 0.04);
    }
  }
  if (p.idx === 0 && hit(...BOMB_KEYS)) throwBomb(p);
  if (p.idx === 0 && hit('KeyG')) switchBomb();
  if (p.idx === 0 && hit('KeyH')) switchGun();
}
// H key / HUD par tap: apni guns mein agli (Robot ho to aankh ka laser bhi ek vikalp)
function gunChoices() {
  const list = Object.keys(GUNS).filter(g => P().guns.includes(g));
  if (player && player.ch === 'robot') list.push('');
  return list;
}
function switchGun() {
  if (players.some(p => p.trial > 0)) { toast(L2('Laser Trial chal raha hai', 'Laser Trial is on'), '#ffcc80'); SFX.bump(); return; }
  const list = gunChoices(), cur = gunFor(player || {});
  if (list.length < 2) { toast(L2('Badalne ke liye doosri gun nahi - Hathiyar Dukaan', 'No other gun - visit the Armory'), '#ffcc80'); SFX.bump(); return; }
  const next = list[(list.indexOf(cur) + 1) % list.length];
  for (const p of players) { // har gun ki goli alag yaad rehti hai: badalne se goli muft nahi bharti
    p.ammoBy = p.ammoBy || {};
    if (cur) p.ammoBy[cur] = p.ammo;
    p.ammo = next ? (next in p.ammoBy ? p.ammoBy[next] : gunAmmo(next)) : 0;
    p.gunCd = Math.max(p.gunCd || 0, 12);
  }
  P().gun = next; persist(); SFX.tick();
  toast(next ? `🔫 ${GUNS[next].name[lang]}` : L2('🤖 Aankh ka laser', '🤖 Eye laser'), '#fff59d');
}
// abhi kaun sa bomb jaayega (chuna hua khatam ho to doosra)
function curBomb() {
  const b = P().bombs, s = P().bombSel, ok = k => b[k] > 0 && bombUsable(k);
  return ok(s) ? s : Object.keys(BOMBS).find(ok) || s;
}
const bombList = () => Object.keys(BOMBS).filter(k => P().bombs[k] > 0 && bombUsable(k));
// G key / HUD par tap: Grenade <-> Freeze
function switchBomb() {
  const list = bombList(), cur = curBomb();
  if (list.length < 2) {
    toast(list.length ? L2(`Sirf ${BOMBS[list[0]].name.hi} hai`, `Only ${BOMBS[list[0]].name.en}`) : L2('Bomb nahi hai', 'No bombs'), '#ffcc80'); SFX.bump(); return;
  }
  const next = list[(list.indexOf(cur) + 1) % list.length];
  P().bombSel = next; persist(); SFX.tick();
  toast(`${BOMB_EMO[next]} ${BOMBS[next].name[lang]}`, '#fff59d');
}
function shootGun(p, g) {
  const G = GUNS[g];
  if (p.trial > 0) p.trial--; else p.ammo--;
  p.gunCd = G.cd; p.shootT = 10;
  const mx = p.x + p.w / 2 + p.facing * 16, my = p.y + 14;
  if (g === 'laser') { fireBeam(mx, my, p.facing, 330, gunDmg('laser'), G.col, 'laser'); beep(1600, 400, 0.12, 'square', 0.05); }
  else if (g === 'paani') { drops.push({ x: mx, y: my - 3, w: 8, h: 8, vx: 8.5 * p.facing, vy: -1.2, life: 70 }); beep(900, 600, 0.06, 'sine', 0.05); }
  else if (g === 'barf') { drops.push({ x: mx, y: my - 3, w: 9, h: 9, vx: 9 * p.facing, vy: 0, life: 55, ice: true }); beep(1500, 900, 0.08, 'triangle', 0.05); }
  else if (g === 'bijli') { // 3 dushman tak bijli koodti hai
    let from = { x: mx, y: my }, hits = [], range = 240;
    for (let k = 0; k < 3; k++) {
      let best = null, bd = range;
      const pool = enemies.filter(e => e.active && !e.dead && !hits.includes(e));
      if (bossLive() && !hits.includes(boss)) pool.push(boss);
      for (const e of pool) {
        const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
        if (k === 0 && Math.sign(ex - p.x - p.w / 2) !== p.facing) continue;
        const d = Math.hypot(ex - from.x, ey - from.y); if (d < bd) { bd = d; best = e; }
      }
      if (!best) break;
      const to = { x: best.x + best.w / 2, y: best.y + best.h / 2 };
      beams.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, col: '#fff59d', life: 10, zig: true });
      const d = gunDmg('bijli') * gunMult('bijli', best);
      if (best === boss) dmgBoss(d); else dmgEnemy(best, d);
      hits.push(best); from = to; range = 150;
    }
    if (!hits.length) beams.push({ x1: mx, y1: my, x2: mx + p.facing * 60, y2: my, col: '#fff59d', life: 6, zig: true });
    beep(300, 1800, 0.12, 'sawtooth', 0.04);
  }
  if (p.trial === 0 && gunFor(p) === '' && !P().guns.includes('laser')) toast(L2('Laser khatam! Hamesha ke liye: Hathiyar Dukaan 🪙 30', 'Laser empty! Keep it forever: Armory 🪙 30'), '#ff8a80');
}
function throwBomb(p) {
  if (p.dying) return;
  const b = P().bombs;
  const kind = curBomb();
  if (!(b[kind] > 0)) { openQuickArm(); return; } // bomb khatam: wahin chhoti dukaan khulti hai
  if (!bombUsable(kind)) { toast(L2('Black Hole sirf Antariksh / chaand par chalta hai', 'Black Hole works only in space / on the moon'), '#ffcc80'); SFX.bump(); return; }
  if ((kind === 'grenade' || kind === 'chipku') && bossLive() && bossBombsUsed >= BOSS_BOMB_MAX) { toast(L2('Is boss par max 2 bomb!', 'Max 2 bombs per boss!'), '#ff8a80'); SFX.bump(); return; }
  b[kind]--; persist();
  bombsLive.push({ kind, x: p.x + p.w / 2 - 7, y: p.y + 2, w: 14, h: 14, vx: p.facing * 5.5 + p.vx * 0.4, vy: -7.5, t: 0, prevBottom: 0 });
  beep(500, 300, 0.1, 'triangle', 0.05);
}
function explode(o) {
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2, R = { freeze: 230, grenade: 105, chipku: 85, blackhole: 80 }[o.kind] || 105;
  booms.push({ x: cx, y: cy, r: R, life: 22, kind: o.kind });
  shake = Math.max(shake, o.kind === 'freeze' ? 4 : 10); buzz(70);
  if (o.kind === 'freeze') {
    beep(1800, 300, 0.4, 'triangle', 0.06);
    for (const e of enemies) if (e.active && !e.dead && Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) < R) { e.frozen = 300; e.fx = e.x; e.fy = e.y; }
    return;
  }
  if (o.kind === 'blackhole') { // nigal liya
    beep(400, 30, 0.6, 'sine', 0.1);
    for (const e of enemies) if (e.active && !e.dead && Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) < R) dmgEnemy(e, 99);
    if (bossLive() && Math.hypot(boss.x + boss.w / 2 - cx, boss.y + boss.h / 2 - cy) < R + boss.w / 2) dmgBoss(6, true);
    return;
  }
  beep(120, 40, 0.5, 'sawtooth', 0.12);
  for (const e of enemies) if (e.active && !e.dead && Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) < R) dmgEnemy(e, 8);
  if (bossLive() && (o.stick === boss || Math.hypot(boss.x + boss.w / 2 - cx, boss.y + boss.h / 2 - cy) < R + boss.w / 2)) {
    // grenade: ek chot; chipku (boss par chipka) 12 = do chot. Dono invuln ke baad lagti hain
    bossBombsUsed++; dmgBoss(o.kind === 'chipku' && o.stick === boss ? 12 : 6, true);
  }
  for (let i = 0; i < 18; i++) particles.push({ x: cx, y: cy, vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.5) * 9, life: 28,
    color: ['#ffca28', '#ff7043', '#fff59d'][i % 3] });
}

// Barf gun: dushman barf ka dabba ban jaata hai, uske upar khade ho sakte ho (4 sec)
let iceTiles = [];
function iceEnemy(e) {
  dmgEnemy(e, gunDmg('barf') * gunMult('barf', e));
  if (e.dead) return;
  e.frozen = 240; e.fx = e.x; e.fy = e.y;
  const tx = Math.floor((e.x + e.w / 2) / TILE), ty = Math.floor((e.y + 4) / TILE);
  if (!iceTiles.some(t => t.e === e) && level.grid[ty] && level.grid[ty][tx] === '.') { level.grid[ty][tx] = '='; iceTiles.push({ tx, ty, e }); }
}
function iceTick() {
  for (const t of iceTiles) if (t.e.dead || !(t.e.frozen > 0)) { if (level.grid[t.ty][t.tx] === '=') level.grid[t.ty][t.tx] = '.'; t.done = true; }
  iceTiles = iceTiles.filter(t => !t.done);
}

// ---------- Drone (sirf Robot ke saath) ----------
let drone = null;
function droneTick() {
  const p = player;
  if (!(weaponsOK() && P().drone && p && p.ch === 'robot' && !p.dying)) { drone = null; return; }
  if (!drone) drone = { x: p.x, y: p.y - 40, cd: 60 };
  const tx = p.x + p.w / 2 - p.facing * 28, ty = p.y - 34 + Math.sin(frame * 0.08) * 4;
  drone.x += (tx - drone.x) * 0.12; drone.y += (ty - drone.y) * 0.12;
  for (const g of gems) { // aas-paas ke gems khiladi ki taraf
    if (g.got) continue;
    const dx = p.x + p.w / 2 - (g.x + 8), dy = p.y + p.h / 2 - (g.y + 10), d = Math.hypot(dx, dy);
    if (Math.hypot(g.x - drone.x, g.y - drone.y) < 130 && d > 1) { const s = Math.min(d, 6) / d; g.x += dx * s; g.y += dy * s; }
  }
  if (--drone.cd <= 0) {
    let best = null, bd = 230;
    for (const e of enemies) if (e.active && !e.dead) { const d = Math.hypot(e.x + e.w / 2 - drone.x, e.y + e.h / 2 - drone.y); if (d < bd) { bd = d; best = e; } }
    if (bossLive() && Math.hypot(boss.x + boss.w / 2 - drone.x, boss.y + boss.h / 2 - drone.y) < bd) best = boss;
    if (best) {
      beams.push({ x1: drone.x, y1: drone.y + 2, x2: best.x + best.w / 2, y2: best.y + best.h / 2, col: '#ff8a80', life: 7 });
      if (best === boss) dmgBoss(0.5); else dmgEnemy(best, 0.5);
      beep(2000, 1200, 0.05, 'square', 0.02);
      drone.cd = 110;
    } else drone.cd = 20;
  }
}

// ---------- Har frame: goliyan, bomb, jame hue dushman, boss ki baaki chot ----------
function plusTick() {
  for (const p of players) if (!p.dying) weaponsTick(p);
  for (const b of beams) b.life--;
  beams = beams.filter(b => b.life > 0);
  for (const o of drops) {
    o.life--; o.vy = o.ice ? 0 : Math.min(o.vy + 0.15, 6);
    o.x += o.vx; collideX(o);
    o.prevBottom = o.y + o.h; o.y += o.vy; collideY(o, false);
    if (o.hitWall || o.onGround || o.life <= 0) { o.dead = true; fizzle(o, o.ice ? '#e1f5fe' : '#b3e5fc'); continue; }
    const gk = o.ice ? 'barf' : 'paani';
    for (const e of enemies) if (e.active && !e.dead && overlap(o, e)) { if (o.ice) iceEnemy(e); else dmgEnemy(e, gunDmg('paani') * gunMult('paani', e)); o.dead = true; break; }
    if (!o.dead && bossLive() && overlap(o, boss)) { dmgBoss(gunDmg(gk) * gunMult(gk, boss)); o.dead = true; }
  }
  drops = drops.filter(o => !o.dead);
  for (const o of bombsLive) {
    o.t++;
    if (o.stick) { // chipku: dushman / boss se chipka hai, thodi der mein phatega
      const s2 = o.stick; o.x = s2.x + o.sx; o.y = s2.y + o.sy;
      if (--o.fuse <= 0 || s2.dead || s2.gone) { o.dead = true; explode(o); }
      continue;
    }
    if (o.hole) { // black hole: aas-paas ke dushman kheenchta hai, phir nigal jaata hai
      o.hole--;
      const cx = o.x + 7, cy = o.y + 7;
      for (const e of enemies) if (e.active && !e.dead) {
        const dx = cx - (e.x + e.w / 2), dy = cy - (e.y + e.h / 2), d = Math.hypot(dx, dy);
        if (d < 240 && d > 4) { e.x += dx / d * 3.2; e.y += dy / d * 3.2; if (e.frozen > 0) { e.fx = e.x; e.fy = e.y; } }
      }
      if (o.hole <= 0) { o.dead = true; explode(o); }
      continue;
    }
    o.vy = Math.min(o.vy + 0.45, 9);
    o.x += o.vx; collideX(o); if (o.hitWall) o.vx *= -0.4;
    o.prevBottom = o.y + o.h; o.y += o.vy; collideY(o, false);
    if (o.onGround) { o.vx *= 0.8; if (o.vy === 0 && Math.abs(o.vx) > 0.5) o.vy = -2; }
    const hitT = enemies.find(e => e.active && !e.dead && overlap(o, e)) || (bossLive() && overlap(o, boss) ? boss : null);
    if (o.kind === 'blackhole' && (hitT || o.onGround || o.t > 40) && o.y <= ROWS * TILE) { o.hole = 110; beep(200, 60, 0.6, 'sine', 0.08); continue; }
    if (o.kind === 'chipku' && hitT) { o.stick = hitT; o.sx = o.x - hitT.x; o.sy = Math.max(0, o.y - hitT.y); o.fuse = 50; beep(700, 400, 0.08, 'square', 0.04); continue; }
    if (o.t > 75 || hitT || o.y > ROWS * TILE) { o.dead = true; if (o.y <= ROWS * TILE) explode(o); }
  }
  bombsLive = bombsLive.filter(o => !o.dead);
  for (const b of booms) b.life--;
  booms = booms.filter(b => b.life > 0);
  for (const e of enemies) if (e.frozen > 0) { e.frozen--; if (e.hitT > 0) e.hitT--; }
  else if (e.hitT > 0) e.hitT--;
  if (bossLive() && boss.invuln === 0 && (boss.gunDmg || 0) >= 6) { boss.gunDmg -= 6; damageBoss(); }
  droneTick(); iceTick();
  // boss pehli baar haraya: 🪙 2
  if (boss && boss.dead === 99 && !P().bossPaid[boss.kind] && gameMode !== 'rush') {
    P().bossPaid[boss.kind] = 1; addSikke(2, L2('Boss haraya!', 'Boss beaten!'));
  }
}

// ---------- Hooks: game ke functions mein jodna ----------
{ const base = updatePlaying; updatePlaying = function () {
  base();
  quickArm = false; // khel chal raha hai to chhoti dukaan band
  if (state === 'playing') plusTick();
  const fb = document.getElementById('firebtn');
  if (fb && player) fb.classList.toggle('off', !(player.fire || canShoot(player) || (player.ch === 'robot' && weaponsOK())));
  const bb = document.getElementById('bombbtn');
  if (bb) { bb.classList.toggle('hide', !weaponsOK()); bb.classList.toggle('off', !hasBomb()); }
  // phone: 💣 / 🔥 ke upar "badlo" button, sirf jab badalne ko kuch ho
  const bsw = document.getElementById('bombswbtn'), gsw = document.getElementById('gunswbtn');
  if (bsw) bsw.classList.toggle('hide', !(weaponsOK() && bombList().length > 1));
  if (gsw) gsw.classList.toggle('hide', !(weaponsOK() && player && !(player.trial > 0) && gunChoices().length > 1));
}; }
// jame hue dushman: na chalte, na chot dete
{ const base = updateEnemies; updateEnemies = function () {
  const fz = enemies.filter(e => e.frozen > 0 && !e.dead);
  if (!fz.length) return base();
  enemies = enemies.filter(e => !(e.frozen > 0 && !e.dead));
  base();
  for (const e of fz) { e.x = e.fx; e.y = e.fy; }
  enemies = enemies.concat(fz);
}; }
// naya khiladi (level shuru / jaan wapas): poori goli
{ const base = newPlayer; newPlayer = function (...a) {
  const p = base(...a);
  const g = P().gun && P().guns.includes(P().gun) ? P().gun : '';
  p.ammo = g ? gunAmmo(g) : 0; p.ammoBy = {}; p.trial = 0; p.gunCd = 0; p.eyeCd = 0;
  return p;
}; }
{ const base = loadLevel; loadLevel = function (...a) {
  beams = []; drops = []; bombsLive = []; booms = []; drone = null; bossBombsUsed = 0; iceTiles = [];
  base(...a);
}; }
// Laser Trial dabba ('L' tile): 10 goli free
CRATES.L = 'laser'; SOLID.add('L');
POWER_TXT.laser = 'LASER x10!'; POWER_COL.laser = '#ff5252';
{ const base = playerCore; playerCore = function (p) {
  for (const it of items) if (!it.got && it.kind === 'laser' && it.y <= it.targetY + 10 && overlap(p, it)) {
    it.got = true; SFX.power(); buzz(30); score += 500;
    floatText(it.x + 12, it.y - 6, POWER_TXT.laser, POWER_COL.laser, 18);
    if (weaponsOK()) p.trial = 10;
  }
  base(p);
}; }
{ const base = drawItems; drawItems = function () {
  const las = items.filter(it => it.kind === 'laser' && !it.got);
  items = items.filter(it => !(it.kind === 'laser' && !it.got));
  base();
  items = items.concat(las);
  for (const it of las) {
    const bob = it.y <= it.targetY ? Math.sin(it.phase) * 3 : 0, cx = it.x + 12, cy = it.y + 12 + bob;
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    drawGunIcon('laser', cx - 1, cy + 1, 0.85);
  }
  drawPlusWorld();
}; }
// Niyam (user): naye hathiyar/taakat sirf sikke deke milte hain - isliye koi level muft Laser Trial dabba nahi rakhta.
// maut kahan hui (GoatCounter event) - mushkil jagah pehchaanne ke liye
{ const base = killPlayer; killPlayer = function (fell, p = player) {
  if (!p.dying && !BETA && gameMode === 'adv' && levelIndex >= 0) {
    const bucket = Math.floor(p.x / TILE / 10) * 10;
    track(`die-w${levelIndex + 1}-x${bucket}`, `Maut: World ${levelIndex + 1}, khaana ${bucket}-${bucket + 9}${fell ? ' (gira)' : ''}`);
  }
  return base(fell, p);
}; }

// ---------- Drawing: duniya mein (camera ke andar) ----------
function drawPlusWorld() {
  for (const e of enemies) if (e.frozen > 0 && !e.dead) { // barf ka dabba
    const a = e.frozen < 60 && frame % 10 < 5 ? 0.25 : 0.5;
    ctx.fillStyle = `rgba(179,229,252,${a})`; rr(e.x - 3, e.y - 3, e.w + 6, e.h + 6, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; rr(e.x - 3, e.y - 3, e.w + 6, e.h + 6, 5); ctx.stroke();
  }
  for (const b of beams) {
    ctx.save(); ctx.globalAlpha = Math.min(1, b.life / 6); ctx.strokeStyle = b.col; ctx.lineWidth = b.zig ? 3 : 4;
    ctx.shadowColor = b.col; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(b.x1, b.y1);
    if (b.zig) { const n = 6; for (let i = 1; i < n; i++) ctx.lineTo(b.x1 + (b.x2 - b.x1) * i / n + (Math.random() - 0.5) * 10, b.y1 + (b.y2 - b.y1) * i / n + (Math.random() - 0.5) * 10); }
    ctx.lineTo(b.x2, b.y2); ctx.stroke();
    if (!b.zig) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); }
    ctx.restore();
  }
  for (const o of drops) { ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.ellipse(o.x + 4, o.y + 4, 5, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e1f5fe'; ctx.fillRect(o.x + 2, o.y + 2, 2, 2); }
  for (const t of iceTiles) { // barf ka dabba (upar khade ho sakte ho)
    const x = t.tx * TILE, y = t.ty * TILE;
    ctx.fillStyle = 'rgba(179,229,252,0.62)'; rr(x - 2, y - 2, TILE + 4, TILE + 4, 6); ctx.fill();
    ctx.strokeStyle = '#e1f5fe'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x + 4, y + 3, 10, 3);
  }
  for (const o of bombsLive) {
    if (o.hole) { // ghoomta kaala gola
      const cx = o.x + 7, cy = o.y + 7, r = 26 + Math.sin(frame * 0.3) * 3;
      ctx.save(); ctx.translate(cx, cy);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.2); g.addColorStop(0, '#000'); g.addColorStop(0.45, 'rgba(49,27,146,0.85)'); g.addColorStop(1, 'rgba(124,77,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(frame * 0.2); ctx.strokeStyle = '#b388ff'; ctx.lineWidth = 2;
      for (let a = 0; a < 3; a++) { ctx.beginPath(); ctx.arc(0, 0, r * (0.5 + a * 0.3), a * 2, a * 2 + 2.2); ctx.stroke(); }
      ctx.restore(); continue;
    }
    drawBombIcon(o.kind, o.x + 7, o.y + 8, 0.7, o.stick ? 0 : o.t * 0.2);
  }
  for (const b of booms) {
    const k = 1 - b.life / 22;
    ctx.save(); ctx.globalAlpha = 1 - k;
    ctx.fillStyle = b.kind === 'freeze' ? 'rgba(179,229,252,0.45)' : b.kind === 'blackhole' ? 'rgba(124,77,255,0.5)' : b.kind === 'chipku' ? 'rgba(240,98,146,0.55)' : 'rgba(255,171,64,0.55)';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.3 + k * 0.7), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = b.kind === 'freeze' ? '#e1f5fe' : '#fff59d'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  if (drone) { ctx.save(); ctx.translate(drone.x, drone.y); ctx.scale(1.4, 1.4); drawDroneShape(); ctx.restore(); }
}

// ---------- Chhote chitra: gun, bomb, drone, robot, skins ----------
function drawGunIcon(g, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const body = { laser: '#eceff1', paani: '#42a5f5', bijli: '#7e57c2', barf: '#e1f5fe' }[g] || '#999', grip = { laser: '#37474f', paani: '#1565c0', bijli: '#311b92', barf: '#0277bd' }[g] || '#333';
  ctx.fillStyle = grip; rr(-4, 0, 7, 9, 2); ctx.fill();
  ctx.fillStyle = body; rr(-9, -6, 22, 8, 4); ctx.fill();
  if (g === 'laser') { ctx.fillStyle = '#ff5252'; rr(11, -4.5, 6, 5, 2); ctx.fill(); ctx.fillStyle = '#4fc3f7'; ctx.fillRect(-4, -4, 10, 2.2); }
  else if (g === 'paani') { ctx.fillStyle = '#ffeb3b'; rr(-4, -11, 7, 6, 3); ctx.fill(); ctx.fillStyle = '#90caf9'; ctx.beginPath(); ctx.arc(16, -2, 2, 0, Math.PI * 2); ctx.fill(); }
  else if (g === 'barf') { ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.moveTo(13, -6); ctx.lineTo(19, -2); ctx.lineTo(13, 2); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; for (let a = 0; a < 3; a++) { ctx.beginPath(); ctx.moveTo(1 + Math.cos(a * 1.05) * 3.5, -2 + Math.sin(a * 1.05) * 3.5); ctx.lineTo(1 - Math.cos(a * 1.05) * 3.5, -2 - Math.sin(a * 1.05) * 3.5); ctx.stroke(); } }
  else if (g === 'bijli') { ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.moveTo(14, -9); ctx.lineTo(11, -2); ctx.lineTo(15, -2); ctx.lineTo(12, 5); ctx.lineTo(19, -4); ctx.lineTo(15, -4); ctx.lineTo(18, -9); ctx.fill(); }
  ctx.restore();
}
function drawBombIcon(kind, x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(rot);
  ctx.fillStyle = { freeze: '#4fc3f7', chipku: '#ec407a', blackhole: '#311b92' }[kind] || '#558b2f'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  if (kind === 'chipku') { ctx.fillStyle = '#f8bbd0'; for (const [dx, dy, r] of [[-4, -3, 2.6], [3, 2, 2.2], [-1, 6, 1.8], [6, -5, 1.6]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#ec407a'; ctx.beginPath(); ctx.arc(-6, 10, 2.5, 0, Math.PI * 2); ctx.fill(); }
  else if (kind === 'blackhole') { ctx.strokeStyle = '#b388ff'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 0, 6, 0.3, 4.4); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 2.5, 2, 6); ctx.stroke(); }
  else if (kind === 'freeze') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; for (let a = 0; a < 3; a++) { ctx.beginPath(); ctx.moveTo(Math.cos(a * 1.05) * 6, Math.sin(a * 1.05) * 6); ctx.lineTo(-Math.cos(a * 1.05) * 6, -Math.sin(a * 1.05) * 6); ctx.stroke(); } }
  else { ctx.strokeStyle = '#33691e'; ctx.lineWidth = 1.3; for (const yy of [-4, 1, 6]) { ctx.beginPath(); ctx.moveTo(-8.5, yy); ctx.lineTo(8.5, yy); ctx.stroke(); } }
  ctx.fillStyle = '#78909c'; ctx.fillRect(-3, -14, 6, 5);
  ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.arc(6, -15, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawDroneShape() {
  ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(9, -2); ctx.stroke();
  const spin = Math.sin(frame * 1.3) * 3.4;
  for (const px of [-10, 10]) { ctx.fillStyle = 'rgba(207,216,220,0.6)'; ctx.beginPath(); ctx.ellipse(px, -4, Math.abs(spin) + 1, 0.9, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#b0bec5'; ctx.beginPath(); ctx.ellipse(0, 1, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0d2a3a'; ctx.beginPath(); ctx.ellipse(1.5, 1, 3.4, 2.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.arc(2.3, 0.6, 1.2, 0, Math.PI * 2); ctx.fill();
}
function drawRobotHero(opts) {
  const t = frame, running = opts.running;
  if (opts.flap) { // rocket jump ki aag
    const g = ctx.createLinearGradient(0, 0, 0, 18); g.addColorStop(0, '#fff59d'); g.addColorStop(0.4, '#ff9800'); g.addColorStop(1, 'rgba(255,87,34,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-5, -1); ctx.quadraticCurveTo(0, 20 + Math.sin(t) * 3, 5, -1); ctx.fill();
  }
  const sp = running ? Math.abs(Math.sin(opts.anim || 0)) * 2 : 0;
  ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 1.4;
  for (const lx of [-4, 4]) { ctx.beginPath(); for (let i = 0; i <= 5; i++) ctx.lineTo(lx + (i % 2 ? 2 : -2), -1 - i * (1 + sp * 0.1)); ctx.stroke(); }
  ctx.fillStyle = '#546e7a'; ctx.fillRect(-8, -2, 6, 3); ctx.fillRect(2, -2, 6, 3);
  ctx.translate(0, -sp);
  ctx.fillStyle = '#78909c'; rr(-10, -21, 20, 15, 4); ctx.fill();
  ctx.fillStyle = '#b0bec5'; rr(-10, -21, 20, 5, 4); ctx.fill();
  ctx.fillStyle = opts.scarf || '#2e9d5b'; ctx.fillRect(-10, -17, 20, 2.5);
  ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.arc(-4, -10, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#66bb6a'; ctx.beginPath(); ctx.arc(0.5, -10, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ef5350'; ctx.beginPath(); ctx.arc(5, -10, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#90a4ae'; rr(opts.shoot ? 9 : 8, -18, opts.shoot ? 9 : 6, 4, 2); ctx.fill(); rr(-14, -18, 6, 4, 2); ctx.fill();
  ctx.fillStyle = '#90a4ae'; rr(-9, -35, 18, 14, 4); ctx.fill();
  ctx.fillStyle = '#0d2a3a'; rr(-6, -32, 13, 9, 3); ctx.fill();
  const blink = (t % 200) < 6;
  ctx.fillStyle = opts.shoot ? '#ff5252' : '#4fc3f7';
  if (opts.dead) { ctx.fillRect(-4, -28, 4, 1.5); ctx.fillRect(2, -28, 4, 1.5); }
  else if (blink || opts.shoot) { ctx.fillRect(-4, -29, 4, 2.5); ctx.fillRect(2, -29, 4, 2.5); }
  else { ctx.beginPath(); ctx.arc(-1.8, -28, 1.6, 0, Math.PI * 2); ctx.arc(3.8, -28, 1.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#b0bec5'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, -35); ctx.lineTo(0, -40); ctx.stroke();
  ctx.fillStyle = frame % 40 < 20 ? '#ff5252' : '#b71c1c'; ctx.beginPath(); ctx.arc(0, -41, 2.2, 0, Math.PI * 2); ctx.fill();
}
function drawSkinOverlay(skin) {
  if (skin === 'ninja') {
    ctx.fillStyle = '#263238'; ctx.fillRect(-4, -29.5, 17, 4.2);
    ctx.beginPath(); ctx.moveTo(-3, -28); ctx.lineTo(-13, -31 + Math.sin(frame * 0.3) * 2); ctx.lineTo(-12, -26); ctx.fill();
    ctx.fillStyle = '#e53935'; ctx.fillRect(0, -28.6, 3, 2.4);
  } else if (skin === 'raja') {
    ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.moveTo(-3, -35); ctx.lineTo(-3, -42); ctx.lineTo(0.5, -38.5); ctx.lineTo(4, -44); ctx.lineTo(7.5, -38.5); ctx.lineTo(11, -42); ctx.lineTo(11, -35); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(4, -38, 1.3, 0, Math.PI * 2); ctx.fill();
  } else if (skin === 'astro') {
    ctx.fillStyle = 'rgba(128,216,255,0.22)'; ctx.beginPath(); ctx.arc(4, -26, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b3e5fc'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-3, -34, 4.5, 2, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#90a4ae'; rr(-16, -22, 7, 13, 3); ctx.fill();
  }
}
{ const base = drawHero; drawHero = function (cx, by, facing, anim, opts = {}) {
  if (opts.kind === 'robot') {
    ctx.save(); ctx.translate(cx, by); ctx.scale(facing * (opts.sx || 1), opts.sy || 1);
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.ghost) ctx.globalAlpha *= 0.4;
    if (opts.star) { ctx.fillStyle = `hsla(${(frame * 8) % 360},100%,60%,0.45)`; ctx.beginPath(); ctx.arc(0, -18, 24, 0, Math.PI * 2); ctx.fill(); }
    drawRobotHero({ ...opts, anim });
    if (opts.shield) { // shield ka bulbula (game jaisa)
      const pr = 25 + Math.sin(frame * 0.15) * 1.2;
      ctx.fillStyle = 'rgba(128,216,255,0.16)'; ctx.beginPath(); ctx.arc(0, -20, pr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(128,216,255,${0.55 + 0.3 * Math.sin(frame * 0.2)})`; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
    return;
  }
  base(cx, by, facing, anim, opts);
  const skin = P().skin;
  if (skin && (opts.kind || 'fox') === save.char) {
    ctx.save(); ctx.translate(cx, by); ctx.scale(facing * (opts.sx || 1), opts.sy || 1); if (opts.rot) ctx.rotate(opts.rot);
    drawSkinOverlay(skin); ctx.restore();
  }
}; }
{ const base = drawCharIcon; drawCharIcon = function (id, x, y) {
  if (id === 'robot') { ctx.fillStyle = '#90a4ae'; rr(x - 7, y - 7, 14, 14, 3); ctx.fill(); ctx.fillStyle = '#4fc3f7'; ctx.fillRect(x - 4, y - 2, 3, 3); ctx.fillRect(x + 1, y - 2, 3, 3); return; }
  base(id, x, y);
}; }

// ---------- Robot Bolt-u: naya kirdaar (🪙 100) ----------
CHARS.robot = { name: 'Bolt-u', price: 0, sikke: ROBOT_PRICE, jump: 1, speed: 0.97, glide: false, tough: false, flap: 1 };
CHAR_IDS.push('robot');
if (STR.hi.charDesc) Object.assign(STR.hi.charDesc, { robot: 'Rocket jump + aankh ka laser (F)' });
if (STR.en.charDesc) Object.assign(STR.en.charDesc, { robot: 'Rocket jump + eye laser (F)' });
{ const base = charLabel; charLabel = function (id) {
  const c = CHARS[id];
  if (!c.sikke) return base(id);
  const st = save.char === id ? t('selected') : save.chars.includes(id) ? t('select') : `🪙 ${c.sikke}`;
  return `${c.name}   -   ${st}`;
}; }
{ const base = charBuy; charBuy = function (id) {
  const c = CHARS[id];
  if (!c.sikke || save.chars.includes(id)) return base(id);
  if (P().sikke < c.sikke) { toast(L2(`🪙 ${c.sikke - P().sikke} sikke kam hain - Hathiyar Dukaan mein gems badlo`, `Need 🪙 ${c.sikke - P().sikke} more - convert gems in the Armory`), '#ff8a80'); SFX.bump(); return; }
  P().sikke -= c.sikke; save.chars.push(id); save.char = id; persist();
  SFX.power(); toast(t('newFriend', c.name), '#a5d6a7'); unlock('friend');
  track('char-' + id, 'Kirdaar khola: ' + c.name);
}; }
// kirdaar aur dukaan screen par sikke bhi dikhao
function drawSikkeBox(x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(x, y, 130, 34, 10); ctx.fill();
  ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.arc(x + 20, y + 17, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff8f00'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fff59d'; ctx.fillRect(x + 18.5, y + 11, 3, 12);
  text(String(P().sikke), x + 38, y + 17, 20, '#ffe082', 'left');
}
{ const base = drawChars; drawChars = function () { base(); drawSikkeBox(W - 340, 24); }; }
{ const base = drawShop; drawShop = function () { base(); drawSikkeBox(W - 340, 24); }; }

// ---------- 🪙 HATHIYAR DUKAAN (Armory) ----------
let convArm = null; // badalne se pehle "pakka?" (3 sec mein dobara dabao)
function convert(gems, coins) {
  if (save.wallet < gems) { toast(L2(`💎 ${gems} chahiye (tumhare paas ${save.wallet})`, `Need 💎 ${gems} (you have ${save.wallet})`), '#ff8a80'); SFX.bump(); return; }
  if (!convArm || convArm.g !== gems || frame - convArm.f > 180) {
    convArm = { g: gems, f: frame };
    toast(L2(`Pakka? 💎 ${gems} → 🪙 ${coins}. Sikke wapas gems nahi bante. Dobara dabao.`, `Sure? 💎 ${gems} → 🪙 ${coins}. Coins can't turn back into gems. Press again.`), '#ffe082');
    return;
  }
  convArm = null; save.wallet -= gems; persist(); addSikke(coins, L2('badle!', 'converted!'));
  track('convert-' + gems, `Gems badle: ${gems} -> ${coins}`);
}
function pay(n, what) {
  if (P().sikke < n) { toast(L2(`🪙 ${n - P().sikke} kam hain - gems badlo`, `Need 🪙 ${n - P().sikke} more - convert gems`), '#ff8a80'); SFX.bump(); return false; }
  P().sikke -= n; persist(); SFX.power(); track('buy-' + what, 'Sikke se kharida: ' + what); return true;
}
function armoryItems() {
  const back = { label: t('back'), act: () => { SFX.tick(); goState('shop'); } };
  const it = [
    { label: () => L2('💎 100  →  🪙 1', '💎 100  →  🪙 1'), act: () => convert(100, 1), pv: 'coin' },
    { label: () => L2('💎 1000  →  🪙 11  (+10%)', '💎 1000  →  🪙 11  (+10%)'), act: () => convert(1000, 11), pv: 'coin' },
    { label: () => L2('💎 5000  →  🪙 60  (+20%)', '💎 5000  →  🪙 60  (+20%)'), act: () => convert(5000, 60), pv: 'coin' },
  ];
  for (const g of Object.keys(GUNS)) {
    const G = GUNS[g];
    it.push({ pv: 'gun:' + g, label: () => {
      const own = P().guns.includes(g), on = P().gun === g;
      return `${G.name[lang]}  -  ${on ? L2('✔ LAGI HAI', '✔ EQUIPPED') : own ? L2('LAGAO', 'EQUIP') : '🪙 ' + G.price}`;
    }, act: () => {
      if (P().guns.includes(g)) { P().gun = P().gun === g ? '' : g; persist(); SFX.tick(); return; }
      if (pay(G.price, g)) { P().guns.push(g); P().gun = g; persist(); toast(L2(`${G.name.hi} mil gayi! F se chalao`, `${G.name.en} unlocked! Press F to shoot`), '#a5d6a7'); }
    } });
  }
  for (const g of Object.keys(GUNS)) if (P().guns.includes(g) && gunLv(g) < 3) {
    it.push({ pv: 'upg:' + g, label: () => `⬆ ${GUNS[g].name[lang]}  Lv${gunLv(g)} → Lv${gunLv(g) + 1}  -  🪙 ${UPG_PRICE[gunLv(g) + 1]}`,
      act: () => {
        const nx = gunLv(g) + 1; if (nx > 3) return;
        if (pay(UPG_PRICE[nx], 'upg-' + g + '-' + nx)) { P().gunLv = P().gunLv || {}; P().gunLv[g] = nx; persist();
          toast(L2(`${GUNS[g].name.hi} Lv${nx}! zyada damage, zyada goli`, `${GUNS[g].name.en} Lv${nx}! more damage, more ammo`), '#a5d6a7'); }
      } });
  }
  for (const k of Object.keys(BOMBS)) {
    const B = BOMBS[k];
    it.push({ pv: 'bomb:' + k, label: () => `${B.name[lang]}  x${P().bombs[k]}  -  +1  🪙 ${B.price}${P().bombSel === k ? '  ✔' : ''}`,
      act: () => { if (pay(B.price, k)) { P().bombs[k]++; P().bombSel = k; persist(); toast(L2(`${B.name.hi} +1 (B se phenko)`, `${B.name.en} +1 (press B to throw)`), '#a5d6a7'); } } });
  }
  it.push({ pv: 'drone', label: () => `DRONE  -  ${P().drone ? L2('✔ MIL GAYA', '✔ OWNED') : !save.chars.includes('robot') ? L2('pehle Robot lo', 'get the Robot first') : '🪙 ' + DRONE_PRICE}`,
    act: () => {
      if (P().drone) return;
      if (!save.chars.includes('robot')) { toast(L2('Drone sirf Robot Bolt-u ke saath! Kirdaar screen se Robot lo', 'The Drone needs Robot Bolt-u - get it on the Characters screen'), '#ffcc80'); SFX.bump(); return; }
      if (pay(DRONE_PRICE, 'drone')) { P().drone = true; persist(); toast(L2('Drone mil gaya! Robot ke saath udega', 'Drone ready! It flies with the Robot'), '#a5d6a7'); }
    } });
  for (const k of Object.keys(VEHS)) {
    const V = VEHS[k];
    it.push({ pv: 'veh:' + k, label: () => {
      const own = P().vehs.includes(k), on = P().veh === k;
      return `${V.emo} ${V.name[lang]}  -  ${on ? L2('✔ CHALU', '✔ ON') : own ? L2('LAGAO', 'USE') : '🪙 ' + V.price}`;
    }, act: () => {
      if (P().vehs.includes(k)) { P().veh = P().veh === k ? '' : k; persist(); SFX.tick(); return; }
      if (pay(V.price, 'veh-' + k)) { P().vehs.push(k); P().veh = k; persist(); toast(L2(`${V.name.hi} mil gaya! Agle level se savaari`, `${V.name.en} unlocked! Ride from the next level`), '#a5d6a7'); }
    } });
  }
  for (const k of Object.keys(SKINS)) {
    const S = SKINS[k];
    it.push({ pv: 'skin:' + k, label: () => {
      const own = P().skins.includes(k), on = P().skin === k;
      return `${L2('SKIN', 'SKIN')}: ${S.name[lang]}  -  ${on ? L2('✔ PEHNA', '✔ WEARING') : own ? L2('PEHNO', 'WEAR') : '🪙 ' + S.price}`;
    }, act: () => {
      if (P().skins.includes(k)) { P().skin = P().skin === k ? '' : k; persist(); SFX.tick(); return; }
      if (pay(S.price, 'skin-' + k)) { P().skins.push(k); P().skin = k; persist(); }
    } });
  }
  if (BETA) it.unshift(betaGems);
  it.push(back);
  return it;
}
// sirf BETA: testing ke liye muft gems (beta ka save alag hai, asli game par asar nahi)
const betaGems = { pv: 'coin', label: () => L2('🧪 BETA: +💎 1000 (sirf test)', '🧪 BETA: +💎 1000 (test only)'),
  act: () => { save.wallet += 1000; persist(); SFX.power(); toast(L2('+💎 1000 (sirf beta mein)', '+💎 1000 (beta only)'), '#b3e5fc'); } };
const ARM_DESC = {
  coin: { hi: '100 gems = 1 sikka. Bade pack par bonus. Sikke wapas gems nahi bante.', en: '100 gems = 1 coin. Bonus on bigger swaps. Coins never turn back into gems.' },
  'gun:laser': { hi: '3 damage, lambi beam. Chaand/aasmaan mein 2x, paani mein aadha. H = gun badlo.', en: '3 damage, long beam. 2x on the moon / in the sky, half in water. H = switch gun.' },
  'gun:paani': { hi: '1 damage, tez. Lava (Magmo) par 3x, barf mein aadha.', en: '1 damage, fast. 3x on lava (Magmo), half on ice.' },
  'gun:bijli': { hi: '2 damage, 3 dushman tak koodti hai. Paani mein 2x.', en: '2 damage, jumps to 3 enemies. 2x in water.' },
  'bomb:grenade': { hi: 'B dabao: aas-paas sab ko 8 damage. Ek boss par max 2. G = bomb badlo.', en: 'Press B: 8 damage around it. Max 2 per boss. G = switch bomb.' },
  'gun:barf': { hi: 'Dushman barf ka dabba ban jaata hai (4 sec) - uske upar khade ho sakte ho! Lava mein aadha.', en: 'Turns enemies into ice blocks (4 sec) you can stand on! Half in lava.' },
  'bomb:chipku': { hi: 'Dushman / boss se chipak ke phatta hai. Boss par 2 chot. Ek boss par max 2 bomb.', en: 'Sticks to an enemy / boss, then blows. 2 hits on a boss. Max 2 bombs per boss.' },
  'bomb:blackhole': { hi: 'Sirf Antariksh / chaand par: aas-paas ke sab dushman kheench ke nigal leta hai.', en: 'Space / moon only: pulls in and swallows nearby enemies.' },
  upg: { hi: 'Har upgrade: damage +30%, goli +25%. Lv3 tak.', en: 'Each upgrade: +30% damage, +25% ammo. Up to Lv3.' },
  'veh:skate': { hi: 'Zameen par 30% tez. Chot lagi to board toot jaata hai, jaan bachti hai.', en: '30% faster on the ground. A hit breaks the board, not your life.' },
  'veh:glider': { hi: 'Hawa mein jump dabaye rakho: dheere utro aur door tak jao.', en: 'Hold jump in the air: float down and go far.' },
  'veh:bike': { hi: 'Sabse tez (50%)! Daudte hue dushman se takkar = dushman gaya.', en: 'Fastest (50%)! Ram enemies while running to knock them out.' },
  'veh:rocket': { hi: 'Sirf chaand / Antariksh: hawa mein jump dabaye rakho = udo. Fuel zameen par bharta hai.', en: 'Space / moon only: hold jump in the air to fly. Fuel refills on the ground.' },
  'bomb:freeze': { hi: 'B dabao: aas-paas ke dushman 5 sec jam jaate hain. G = bomb badlo.', en: 'Press B: nearby enemies freeze for 5 sec. G = switch bomb.' },
  drone: { hi: 'Robot ke saath udta hai: gems kheenchta hai, chhota laser (0.5).', en: 'Flies with the Robot: pulls gems, small laser (0.5).' },
  'skin:ninja': { hi: 'Sirf dikhawat. Taakat wahi rehti hai.', en: 'Looks only. Powers stay the same.' },
  'skin:astro': { hi: 'Sirf dikhawat. Antariksh ki taiyaari!', en: 'Looks only. Ready for space!' },
  'skin:raja': { hi: 'Sirf dikhawat. Jungle ka raja!', en: 'Looks only. King of the jungle!' },
};
function drawArmory() {
  text(L2('🪙 HATHIYAR DUKAAN', '🪙 ARMORY'), W / 2, 36, 30, '#ffcc4d');
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(W - 200, 14, 180, 36, 12); ctx.fill();
  drawGemShape(W - 172, 32, 11); text(String(save.wallet), W - 150, 32, 20, '#b3e5fc', 'left');
  drawSikkeBox(W - 200, 54);
  const items = armoryItems(), cur = items[menuSel] && items[menuSel].pv;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(30, 70, 330, 400, 20); ctx.fill();
  ctx.save(); ctx.translate(195, 250);
  if (!cur || cur === 'coin') { ctx.scale(4, 4); ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#ff8f00'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = '#fff59d'; ctx.fillRect(-2, -9, 4, 18); }
  else if (cur.startsWith('gun:') || cur.startsWith('upg:')) drawGunIcon(cur.slice(4), -10, 10, 5);
  else if (cur.startsWith('bomb:')) drawBombIcon(cur.slice(5), 0, 10, 5);
  else if (cur === 'drone') { ctx.scale(6, 6); drawDroneShape(); }
  else if (cur.startsWith('veh:')) drawVeh(cur.slice(4), 0, 40, 1, 3.2);
  else if (cur.startsWith('skin:')) { ctx.restore(); ctx.save(); ctx.translate(195, 330); ctx.scale(4, 4);
    const was = P().skin; P().skin = cur.slice(5); drawHero(0, 0, 1, frame * 0.2, { kind: save.char, running: true, scarf: scarfCol() }); P().skin = was; }
  ctx.restore();
  const dk = cur && cur.startsWith('upg:') ? 'upg' : cur;
  if (dk && ARM_DESC[dk]) {
    const d = ARM_DESC[dk][lang], words = d.split(' '); let line = '', yy = 410;
    for (const w of words) { if ((line + w).length > 34) { text(line, 195, yy, 13, '#ffe082'); line = ''; yy += 18; } line += w + ' '; }
    text(line, 195, yy, 13, '#ffe082');
  }
  // lambi list: 12 button dikhte hain, chuna hua hamesha beech mein (upar-neeche scroll)
  const N = 12, top = Math.max(0, Math.min(items.length - N, menuSel - 5));
  for (let i = top; i < Math.min(items.length, top + N); i++) {
    const it = items[i], label = typeof it.label === 'function' ? it.label() : it.label;
    drawButton(label, 390, 98 + (i - top) * 31, 540, 27, i === menuSel, () => { menuSel = i; SFX.tick(); it.act && it.act(); }, 14);
  }
  if (top > 0) text('▲', 660, 88, 14, '#ffe082');
  if (top + N < items.length) text('▼', 660, 98 + N * 31, 14, '#ffe082');
}
SUB_SCREENS.armory = drawArmory;
MENU_STATES.add('armory');
{ const base = menuItems; menuItems = function () {
  if (state === 'armory') return armoryItems();
  const it = base();
  if (state === 'shop') it.splice(1, 0, { label: () => L2(`🪙 HATHIYAR & SKINS  (🪙 ${P().sikke})`, `🪙 ARMORY & SKINS  (🪙 ${P().sikke})`), act: () => { SFX.tick(); menuSel = 0; goState('armory'); } });
  return it;
}; }

// ---------- Khel ke beech chhoti Hathiyar dukaan (pause menu mein) ----------
let quickArm = false;
function openQuickArm() {
  if (state !== 'playing' || !weaponsOK()) return;
  paused = true; quickArm = true; menuSel = 0; SFX.tick();
}
function quickArmItems() {
  const it = [];
  for (const k of Object.keys(BOMBS).filter(bombUsable)) {
    const B = BOMBS[k];
    it.push({ label: () => `${B.name[lang]}  x${P().bombs[k]}   +1  🪙 ${B.price}`,
      act: () => { if (pay(B.price, k)) { P().bombs[k]++; P().bombSel = k; persist(); toast(L2(`${B.name.hi} +1 - B se phenko`, `${B.name.en} +1 - press B`), '#a5d6a7'); } } });
  }
  const g = player && gunFor(player);
  if (g) it.push({ label: () => L2(`${GUNS[g].name.hi}: goli bharo (${player.ammo}/${gunAmmo(g)})  🪙 2`, `${GUNS[g].name.en}: refill (${player.ammo}/${gunAmmo(g)})  🪙 2`),
    act: () => {
      if (player.ammo >= gunAmmo(g)) { toast(L2('Goli pehle se poori hai', 'Already full'), '#ffe082'); SFX.bump(); return; }
      if (pay(2, 'refill-' + g)) { for (const p of players) if (gunFor(p) === g) p.ammo = gunAmmo(g); toast(L2('Goli bhar gayi!', 'Refilled!'), '#a5d6a7'); }
    } });
  it.push({ label: () => '💎 100  →  🪙 1', act: () => convert(100, 1) });
  it.push({ label: () => '💎 1000  →  🪙 11', act: () => convert(1000, 11) });
  if (BETA) it.push(betaGems);
  it.push({ label: () => L2('▶ KHELO', '▶ PLAY'), act: () => { quickArm = false; paused = false; } });
  it.push({ label: t('back'), act: () => { quickArm = false; menuSel = 1; SFX.tick(); } });
  return it;
}
function drawQuickArm() {
  if (!quickArm) return false;
  text(L2('💣 HATHIYAR', '💣 ARMORY'), W / 2, 62, 38, '#ffcc4d');
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(W / 2 - 190, 88, 180, 34, 12); ctx.fill();
  drawGemShape(W / 2 - 164, 105, 10); text(String(save.wallet), W / 2 - 144, 105, 18, '#b3e5fc', 'left');
  drawSikkeBox(W / 2 + 10, 88);
  drawMenu(quickArmItems(), W / 2 - 230, 134, 460, 33, 39, 15);
  return true;
}
{ const base = menuItems; menuItems = function () {
  if (state === 'playing' && paused && quickArm) return quickArmItems();
  const it = base();
  if (state === 'playing' && paused && weaponsOK())
    it.splice(1, 0, { label: () => L2(`💣 HATHIYAR  (🪙 ${P().sikke})`, `💣 ARMORY  (🪙 ${P().sikke})`), act: () => { quickArm = true; menuSel = 0; SFX.tick(); } });
  return it;
}; }

// ---------- HUD: goli aur bomb ----------
{ const base = drawHUD; drawHUD = function () {
  base();
  if (!player || !weaponsOK()) return;
  const g = gunFor(player), b = P().bombs, robot = player.ch === 'robot';
  const bl = bombList();
  if (!g && !robot && !bl.length) return;
  const gunSw = !(player.trial > 0) && gunChoices().length > 1;
  const bw = 16 + (g || robot ? 62 : 0) + (gunSw ? 16 : 0) + bl.length * 46 + (bl.length > 1 ? 30 : 0);
  ctx.fillStyle = 'rgba(10,14,30,0.5)'; rr(8, 47, Math.max(120, bw), 26, 9); ctx.fill();
  let x = 24;
  if (g) { drawGunIcon(g, x, 61, 0.8); text(player.trial > 0 ? `${player.trial} ★` : String(player.ammo), x + 18, 60, 14, player.trial > 0 || player.ammo > 0 ? '#fff' : '#ff8a80', 'left'); x += 62; }
  else if (robot) { ctx.fillStyle = player.eyeCd > 0 ? '#616161' : '#ff1744'; ctx.fillRect(x - 6, 57, 12, 4); text(L2('aankh', 'eye'), x + 12, 60, 12, '#fff', 'left'); x += 62; }
  if (gunSw) { // gun badalne ka button (phone par tap, PC par H)
    ctx.fillStyle = 'rgba(255,138,128,0.92)'; rr(x - 22, 50, 28, 20, 6); ctx.fill();
    text('⇄', x - 8, 60, 15, '#3e2723');
    ui.push({ x: 10, y: 42, w: x + 8 - 10, h: 36, act: () => switchGun() });
    x += 16;
  }
  const both = bl.length > 1, cur = curBomb(), bx0 = x;
  for (const k of bl) {
    if (both && k === cur) { // chuna hua bomb: peeli chamak
      ctx.strokeStyle = '#ffeb3b'; ctx.lineWidth = 2; ctx.shadowColor = '#ffeb3b'; ctx.shadowBlur = 8;
      rr(x - 11, 49, 42, 22, 7); ctx.stroke(); ctx.shadowBlur = 0;
    }
    drawBombIcon(k, x, 62, 0.55); text('x' + b[k], x + 10, 60, 13, '#fff', 'left'); x += 46;
  }
  if (both) { // badalne ka button (phone par tap, PC par G)
    ctx.fillStyle = 'rgba(255,235,59,0.9)'; rr(x - 9, 50, 28, 20, 6); ctx.fill();
    text('⇄', x + 5, 60, 15, '#3e2723');
    ui.push({ x: bx0 - 14, y: 42, w: x + 24 - (bx0 - 14), h: 36, act: () => switchBomb() });
  }
}; }

// ---------- Lambe levels: Adventure / Duo mein har normal level ~2x lamba ----------
// Purana level waisa hi rehta hai; portal hata ke uske aage checkpoint + naya hissa (level ke hisaab se mushkil)
// aur ant mein portal. Time Trial / Boss Rush / Daily mein asli chhota level hi (purane record barabar rahein).
const LONG_MAX = 690; // ab ~2.5x lamba
function longDef(i) {
  const def = LEVELS[i];
  if (!def || def.boss || def.short) return def;
  const ext = Math.min(Math.round(def.w * 2.1), LONG_MAX - def.w);
  if (ext < 60) return def;
  return Object.assign({}, def, { w: def.w + ext, origW: def.w, build(L) {
    const P2 = Object.create(L); // purane level ka portal mat rakho
    P2.set = (x, y, c) => { if (c !== 'F') L.set(x, y, c); };
    def.build(P2);
    // purane hisse mein bhi zyada dushman: samtal zameen par har ~11-16 khaane par ek (shuru, diye aur kamron se door)
    if (L.get) {
      const r2 = makeRng(4242 + i * 77), solid = c => SOLID.has(c);
      const near = (x, y) => { for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 1; dy++) if ('@KFSHVYQ'.includes(L.get(x + dx, y + dy))) return true; return false; };
      for (let x = 14; x < def.w - 8; x += 11 + Math.floor(r2() * 6)) {
        let y = 1; while (y < ROWS && !solid(L.get(x, y))) y++;
        if (y >= ROWS || y < 3) continue;
        const flat = [-1, 1].every(dx => solid(L.get(x + dx, y)) && L.get(x + dx, y - 1) === '.');
        if (!flat || L.get(x, y - 1) !== '.' || L.get(x, y - 2) !== '.' || near(x, y - 1)) continue;
        if (r2() < 0.25 + i * 0.03) L.set(x, y - 1, r2() < 0.2 + i * 0.03 ? 'H' : 'S');
      }
    }
    const r = makeRng(9001 + i * 131), d0 = Math.min(0.9, 0.35 + i * 0.04), x0 = def.w;
    L.ground(x0 - 2, x0 + 9); L.set(x0 + 3, 14, 'K'); L.row(x0 + 5, 11, pickR(r, ['CPC', 'CRC', 'CWC', 'CTC']));
    let x = x0 + 10, nextK = x0 + 125;
    const end = def.w + ext - 16;
    while (x < end) {
      if (x >= nextK && x < end - 40) { L.ground(x, x + 6); L.set(x + 3, 14, 'K'); x += 7; nextK = x + 125; continue; } // har ~125 khaane par diya
      x += addChunk(L, x, r, Math.min(0.95, d0 + ((x - x0) / ext) * 0.4));
    }
    L.ground(x, def.w + ext - 1); L.row(x + 3, 11, 'GGGG'); L.set(def.w + ext - 4, 13, 'F');
  } });
}
const longOn = () => gameMode === 'adv' || gameMode === 'duo';
// kam power-up: Level 3 se aage har ~10 mein se 4 power dabbe (patta/aag/star/pankh/magnet/shield/turbo) gem wale dabbe ban jaate hain
function thinPowers(i) {
  if (!level || i < 2 || !longOn() || (LEVELS[i] && LEVELS[i].boss)) return;
  const cut = Math.min(5, 3 + Math.floor(i / 20)); // aage ke worlds mein aur kam
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < level.w; tx++) {
    const c = level.grid[ty][tx];
    if (c !== 'C' && CRATES[c] && ((tx * 31 + ty * 17 + i * 7) % 10) < cut) { level.grid[ty][tx] = 'C'; levelTotalGems++; }
  }
}
{ const base = loadLevel; loadLevel = function (i, keep, def) {
  if (def === undefined && longOn() && typeof i === 'number' && i >= 0) {
    const d = longDef(i);
    base(i, keep || {}, d);
    thinPowers(i);
    if (d.origW) timeLeft = Math.round(timeLeft * d.w / d.origW * 0.5); // time kam: ⏰ ghadiyan uthao (har diye ke paas +20s)
    else if (d.world && !d.boss) timeLeft = Math.round(timeLeft * 1.45); // World 4+ bhi ab ~2x lambe
    return;
  }
  return base(i, keep, def);
}; }

// ---------- ⚡ CHALLENGE: "Jaldi Karo" (ghadi se race) + "Peecha" (peeche se lava/badh/toofan) ----------
// Har world ke 2. Pehli baar paar = 🪙 1 (inaam). Hathiyar sirf wahi jo sikke se khareede.
const CHAL = [
  { id: 'r1', w: 1, kind: 'rush', theme: 'day', time: 70, d: [0.2, 0.5], len: 250, name: { hi: 'Jaldi Karo: Hare Maidan', en: 'Hurry: Green Meadow' } },
  { id: 'c1', w: 1, kind: 'chase', theme: 'lava', chase: 'lava', spd: 3.0, d: [0.15, 0.4], len: 220, name: { hi: 'Peecha: Lava ki Nadi', en: 'Chase: Lava River' } },
  { id: 'r2', w: 2, kind: 'rush', theme: 'desert', time: 72, d: [0.35, 0.65], len: 270, name: { hi: 'Jaldi Karo: Ret ki Aandhi', en: 'Hurry: Sandstorm' } },
  { id: 'c2', w: 2, kind: 'chase', theme: 'city', chase: 'badh', spd: 3.25, d: [0.3, 0.55], len: 240, name: { hi: 'Peecha: Badh Aayi!', en: 'Chase: The Flood!' } },
  { id: 'r3', w: 3, kind: 'rush', theme: 'sky', time: 75, d: [0.5, 0.8], len: 290, name: { hi: 'Jaldi Karo: Aasmaan', en: 'Hurry: Sky High' } },
  { id: 'c3', w: 3, kind: 'chase', theme: 'storm', chase: 'toofan', spd: 3.5, d: [0.45, 0.7], len: 260, name: { hi: 'Peecha: Toofan', en: 'Chase: The Storm' } },
];
const chalOpen = c => c.w === 1 || save.unlocked >= (c.w === 2 ? W2_START : W3_START);
function chalDef(c) {
  return { name: c.name[lang], theme: c.theme, w: c.len, chal: c, short: true, clocks: [],
    build(L) {
      const r = makeRng(7000 + c.w * 97 + (c.kind === 'rush' ? 1 : 2)), clocks = this.clocks = [];
      // peeche aag lagi ho to ruk ke platform ka intezaar na karna pade: hilti/girti platform wale tukde nahi
      const pool = CHUNKS.filter((_, k) => c.kind === 'rush' || (k !== 3 && k !== 10));
      L.ground(0, 18); L.set(3, 14, '@');
      let x = 19, n = 0;
      while (x < c.len - 24) {
        const d = c.d[0] + (c.d[1] - c.d[0]) * (x / c.len), ok = pool.filter(k => k.min <= d);
        x += pickR(r, ok).f(L, x, r, d); n++;
        if (c.kind === 'rush' && n % 4 === 0) { L.ground(x, x + 5); clocks.push([x + 2, 12]); x += 6; }
        if (n === 7) { L.ground(x, x + 5); L.set(x + 2, 14, 'K'); x += 6; }
      }
      L.ground(x, c.len - 1); L.row(x + 2, 11, 'GGG'); L.set(c.len - 5, 13, 'F');
    } };
}
function startChal(c) {
  if (!chalOpen(c)) { toast(L2(`Pehle World ${c.w} tak pahuncho`, `Reach World ${c.w} first`), '#ffcc80'); SFX.bump(); return; }
  track('chal-' + c.id, 'Challenge: ' + c.name.hi);
  startCustom(chalDef(c));
}
let chalClocks = [], chaseX = -1e9, chaseWait = 0;
const chal = () => (curDef && curDef.chal) || null;
{ const base = loadLevel; loadLevel = function (...a) {
  base(...a);
  const c = chal();
  chalClocks = []; chaseX = -1e9;
  if (!c) { // kahani ke lambe level: har diye ke thoda aage ek ⏰ ghadi (+20 sec). Time kam hai, ghadi uthate chalo
    if (longOn() && curDef && !curDef.boss && levelIndex >= 0)
      chalClocks = flags.map(f => ({ x: f.x + 60, y: 12 * TILE, w: 24, h: 24, got: false, ph: f.x, bonus: 1200 }));
    return;
  }
  chalClocks = (curDef.clocks || []).map(([x, y]) => ({ x: x * TILE + 4, y: y * TILE, w: 24, h: 24, got: false, ph: x }));
  if (c.kind === 'rush') timeLeft = Math.round(c.time * (diff().spd < 1 ? 1.3 : 1)) * 60;
  if (c.kind === 'chase') { chaseX = player.x - 12 * TILE; chaseWait = 100;
    toast(L2({ lava: 'Bhaago! Lava peeche aa raha hai', badh: 'Bhaago! Badh aa rahi hai', toofan: 'Bhaago! Toofan aa raha hai' }[c.chase],
      { lava: 'Run! Lava is coming', badh: 'Run! The flood is coming', toofan: 'Run! The storm is coming' }[c.chase]), '#ff8a65'); }
}; }
{ const base = updatePlaying; updatePlaying = function () {
  base();
  const c = chal();
  if (state !== 'playing') return;
  for (const k of chalClocks) if (!k.got && players.some(p => !p.dying && overlap(p, k))) {
    const b = k.bonus || 600;
    k.got = true; timeLeft += b; SFX.power(); floatText(k.x + 12, k.y - 6, '+' + b / 60 + 's', '#ffe082', 20);
  }
  if (!c) return;
  if (c.kind === 'rush' && timeLeft > 0 && timeLeft <= 1200 && timeLeft % 60 === 0) beep(1300, 1300, 0.05, 'square', 0.035);
  if (c.kind === 'chase') {
    if (chaseWait > 0) chaseWait--; else chaseX += c.spd * (diff().spd < 1 ? 0.88 : 1);
    const live = players.filter(p => !p.dying);
    if (live.length) {
      const lead = Math.max(...live.map(p => p.x));
      const gap = (c.w === 1 ? 20 : 17) * TILE; if (chaseX < lead - gap) chaseX = lead - gap; // bahut peeche na chhoote: dabaav bana rahe
      for (const p of live) if (p.x < chaseX + 6) killPlayer(false, p);
    }
    timeLeft = Math.max(timeLeft, 600); // peecha level mein ghadi se maut nahi
  }
}; }
const CHASE_COL = { lava: ['#ff6d00', '#ffab40', '#d50000'], badh: ['#1e88e5', '#90caf9', '#0d47a1'], toofan: ['#546e7a', '#cfd8dc', '#263238'] };
function drawChalWorld() {
  for (const k of chalClocks) if (!k.got) { // ⏰ ghadi
    const cx = k.x + 12, cy = k.y + 12 + Math.sin(frame * 0.08 + k.ph) * 3;
    ctx.fillStyle = 'rgba(255,224,130,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = '#ff8f00'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#4e342e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 7); ctx.moveTo(cx, cy); ctx.lineTo(cx + 5, cy + 2); ctx.stroke();
    ctx.fillStyle = '#ff8f00'; ctx.fillRect(cx - 8, cy - 15, 5, 4); ctx.fillRect(cx + 3, cy - 15, 5, 4);
  }
  const c = chal();
  if (c && c.kind === 'chase' && chaseX > -1e8) { // peeche se aati deewar, lehron wala kinara
    const [a, b, e] = CHASE_COL[c.chase], top = 0, bot = ROWS * TILE, edge = chaseX + 6;
    const g = ctx.createLinearGradient(edge - 120, 0, edge, 0); g.addColorStop(0, e); g.addColorStop(1, a);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(edge - 2000, top);
    for (let y = top; y <= bot; y += 16) ctx.lineTo(edge + Math.sin(y * 0.05 + frame * 0.15) * 8, y);
    ctx.lineTo(edge - 2000, bot); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = b; ctx.lineWidth = 4; ctx.beginPath();
    for (let y = top; y <= bot; y += 16) ctx[y ? 'lineTo' : 'moveTo'](edge + Math.sin(y * 0.05 + frame * 0.15) * 8, y);
    ctx.stroke();
  }
}
{ const base = drawItems; drawItems = function () { base(); drawChalWorld(); }; }
{ const base = render; render = function () {
  base();
  const c = chal();
  if (state === 'playing' && !paused && c && c.kind === 'rush' && timeLeft <= 1200) { // aakhri 20 sec: laal kinare
    ctx.save(); ctx.strokeStyle = `rgba(255,23,68,${0.35 + 0.3 * Math.sin(frame * 0.25)})`; ctx.lineWidth = 16; ctx.strokeRect(0, 0, W, H); ctx.restore();
  }
}; }
{ const base = runOver; runOver = function (won) {
  const c = chal();
  base(won);
  if (won && c && !P().chal[c.id]) { P().chal[c.id] = 1; persist(); addSikke(1, L2('challenge paar!', 'challenge cleared!')); }
}; }
{ const base = t; t = function (k, ...a) {
  if (k === 'myLevel' && chal()) return chal().name[lang];
  return base(k, ...a);
}; }
function chalItems() {
  return [...CHAL.map(c => ({
    label: () => `${c.kind === 'rush' ? '⏰' : '🔥'} W${c.w}  ${c.name[lang]}   ${P().chal[c.id] ? '✔' : !chalOpen(c) ? '🔒' : '🪙 +1'}`,
    act: () => startChal(c),
    d: () => !chalOpen(c) ? L2(`World ${c.w} tak pahuncho to khulega`, `Opens when you reach World ${c.w}`)
      : c.kind === 'rush' ? L2(`${c.time} sec mein toran dwar tak! ⏰ ghadi = +10 sec`, `Reach the gate in ${c.time} sec! ⏰ clock = +10 sec`)
      : L2('Peeche se aafat aa rahi hai - rukna mana hai!', 'Danger from behind - keep moving!'),
  })), { label: t('back'), act: () => { SFX.tick(); menuSel = 0; goState('modes'); } }];
}
function drawChal() {
  text(L2('⚡ CHALLENGE', '⚡ CHALLENGES'), W / 2, 40, 32, '#ffcc4d');
  const items = menuItems();
  drawMenu(items, W / 2 - 250, 78, 500, 42, 50, 18);
  const it = items[menuSel];
  if (it && it.d) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(60, 450, 840, 44, 12); ctx.fill(); text(it.d(), W / 2, 472, 16, '#ffe082'); }
}
SUB_SCREENS.chal = drawChal;
MENU_STATES.add('chal');
{ const base = menuItems; menuItems = function () {
  if (state === 'chal') return chalItems();
  const it = base();
  if (state === 'modes') it.splice(it.length - 1, 0, { label: () => L2('⚡ CHALLENGE (Jaldi Karo / Peecha)', '⚡ CHALLENGES (Hurry / Chase)'),
    act: () => { SFX.tick(); menuSel = 0; goState('chal'); }, d: () => L2('World 1-3 ke 2-2 khaas level: ghadi se race, ya peeche se lava/badh/toofan', 'Two special levels each for Worlds 1-3: race the clock, or outrun lava / flood / storm') });
  return it;
}; }
// modes mein ab 8 button: thoda chhote taaki neeche ka likha na dhake
SUB_SCREENS.modes = function () {
  text(t('mModes'), W / 2, 40, 32, '#ffcc4d');
  const items = menuItems();
  drawMenu(items, W / 2 - 200, 74, 400, 40, 46, 18);
  const it = items[menuSel];
  if (it && it.d) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(60, 450, 840, 44, 12); ctx.fill(); text(it.d(), W / 2, 472, 16, '#ffe082'); }
};
// pehle ke wrapper (sikke wala box) screen par sach mein dikhein
SUB_SCREENS.chars = drawChars; SUB_SCREENS.shop = drawShop;

// ---------- ⭐ Teesra sitara ab time se (Adventure / Duo) ----------
// Par time aaram ka: level ki lambai / 4 khaane-per-sec + 25 sec; boss level 75 sec. Purane mile sitare kabhi kam nahi hote.
let lvFrames = 0, lvKey = '';
const parSec = () => curDef && curDef.boss ? 75 : Math.round((level ? level.w0 || level.w : 200) / 4) + 25;
const fmtS = f => { const s = Math.floor(f / 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
{ const base = loadLevel; loadLevel = function (...a) {
  base(...a);
  const k = gameMode + ':' + levelIndex;
  if (k !== lvKey || (!checkpoint && levelDeaths === 0)) lvFrames = 0; // naya level: ghadi shuru (maut par chalti rehti hai)
  lvKey = k;
}; }
{ const base = updatePlaying; updatePlaying = function () { base(); if (state === 'playing') lvFrames++; }; }
{ const base = onLevelClear; onLevelClear = function () {
  const i = levelIndex, prev = save.stars[i] || 0, adv = gameMode === 'adv' || gameMode === 'duo';
  base();
  if (!adv) return;
  // mushkil 3 star: 2ra = 90% gems, 3ra = bina mare AUR samay (par) ke andar
  clearStars[1] = levelTotalGems === 0 || levelGemsGot >= Math.ceil(levelTotalGems * 0.9);
  clearStars[2] = levelDeaths === 0 && lvFrames <= parSec() * 60;
  save.stars[i] = Math.max(prev, clearStars.filter(Boolean).length);
  // poori world 3 sitare: 🪙 5 (ek baar)
  const worlds = [[0, W1_END], [W2_START, W2_END], [W3_START, LEVELS.length - 1]];
  worlds.forEach(([a, b], w) => {
    if (P().worldPaid[w + 1]) return;
    for (let j = a; j <= b; j++) if ((save.stars[j] || 0) < 3) return;
    P().worldPaid[w + 1] = 1; addSikke(5, L2(`World ${w + 1} mein sab 3 sitare!`, `All 3 stars in World ${w + 1}!`));
  });
  persist();
}; }
{ const base = t; t = function (k, ...a) {
  if (k === 'starNoDeath' && (gameMode === 'adv' || gameMode === 'duo')) return `⏱ ${fmtS(lvFrames)} / ${fmtS(parSec() * 60)}  ·  💀 ${levelDeaths}`;
  return base(k, ...a);
}; }

// ---------- Minimap: upar patti, kahan ho / checkpoint / portal / peeche ki aafat ----------
function drawMinimap() {
  if (state !== 'playing' || !level || !player || (curDef && curDef.boss) || gameMode === 'endless' || level.w < 80) return;
  const x0 = W / 2 - 150, y = 46, w = 300, sx = v => x0 + Math.max(0, Math.min(1, v / ((level.w0 || level.w) * TILE))) * w;
  ctx.fillStyle = 'rgba(10,14,30,0.5)'; rr(x0 - 8, y - 6, w + 16, 12, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x0, y - 1, w, 2);
  ctx.fillStyle = 'rgba(165,214,167,0.75)'; ctx.fillRect(x0, y - 1, sx(player.x) - x0, 2); // kitna chal liya
  for (const f of flags) { ctx.fillStyle = f.on || (checkpoint && checkpoint.tx === f.tx) ? '#66bb6a' : '#fff'; ctx.fillRect(sx(f.tx * TILE) - 1, y - 5, 2, 8); }
  if (portal) { ctx.fillStyle = '#ce93d8'; ctx.beginPath(); ctx.arc(sx(portal.x), y, 4, 0, Math.PI * 2); ctx.fill(); }
  const c = typeof chal === 'function' && chal();
  if (c && c.kind === 'chase' && chaseX > -1e8) { ctx.fillStyle = '#ff5722'; ctx.fillRect(x0, y - 3, Math.max(0, sx(chaseX) - x0), 6); }
  ctx.fillStyle = '#ffb74d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx(player.x), y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (gameMode === 'adv' || gameMode === 'duo') { // par time
    const over = lvFrames > parSec() * 60;
    text(`⭐ ${fmtS(lvFrames)}/${fmtS(parSec() * 60)}`, x0 + w + 14, y, 12, over ? '#9e9e9e' : '#ffe082', 'left');
  }
}
{ const base = drawHUD; drawHUD = function () { base(); drawMinimap(); }; }

// ---------- 🪙 Sikke ke naye inaam: roz ke inaam ka 7va din 🪙 1, hafte ka champion 🪙 10 ----------
{ const base = loginClaim; loginClaim = function () {
  const day7 = loginCanClaim() && loginNext() === 7;
  base();
  if (day7) addSikke(1, L2('7va din!', 'day 7!'));
}; }
{ const base = champClaim; champClaim = function () {
  const can = champCanClaim();
  base();
  if (can) addSikke(10, L2('Hafte ka champion!', 'Weekly champion!'));
}; }

// ---------- 🛹 SAVAARIYAN: skateboard, glider, bike, rocket (sirf sikke se) ----------
// Dukaan mein kharido aur "LAGAO". Har level / har jaan ki shuruaat mein Tikku us par savaar hota hai.
// Chot lage to savaari toot jaati hai (jaan bachti hai), agli jaan / agle level mein wapas.
// Time Trial / Boss Rush / Daily / Endless mein band (leaderboard barabar).
const VEHS = {
  skate: { name: { hi: 'SKATEBOARD', en: 'SKATEBOARD' }, price: 6, emo: '🛹' },
  glider: { name: { hi: 'GLIDER', en: 'GLIDER' }, price: 8, emo: '🪂' },
  bike: { name: { hi: 'BIKE', en: 'BIKE' }, price: 12, emo: '🏍️' },
  rocket: { name: { hi: 'ROCKET', en: 'ROCKET PACK' }, price: 15, emo: '🚀', space: true },
};
const vehFor = () => {
  const v = P().veh;
  if (!weaponsOK() || !v || !P().vehs.includes(v)) return null;
  if (VEHS[v].space && !isSpace()) return null; // rocket sirf chaand / Antariksh
  return v;
};
{ const base = loadLevel; loadLevel = function (...a) {
  base(...a);
  const v = vehFor();
  for (const p of players) { p.veh = v; p.fuel = 120; }
}; }
// chot: pehle savaari tootti hai
{ const base = hurtPlayer; hurtPlayer = function (p = player) {
  if (p && p.veh && !(p.invuln > 0 || p.dying || p.star > 0)) {
    const v = p.veh; p.veh = null; p.invuln = 110; SFX.hurt(); buzz(80); shake = Math.max(shake, 5);
    for (let i = 0; i < 12; i++) particles.push({ x: p.x + 11, y: p.y + p.h - 4, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 5, life: 34,
      color: ['#8d6e63', '#ffca28', '#90a4ae'][i % 3] });
    toast(L2(`${VEHS[v].emo} Savaari toot gayi!`, `${VEHS[v].emo} Your ride broke!`), '#ffcc80');
    return;
  }
  return base(p);
}; }
{ const base = playerCore; playerCore = function (p) {
  base(p);
  const v = p.veh;
  if (!v || p.dying || p.wet) return;
  const C = ctrlFor(p), jumpHeld = down(...C.jump);
  if ((v === 'skate' || v === 'bike') && p.onGround && Math.abs(p.vx) > 0.3) { // zyada tez
    const k = v === 'bike' ? 0.5 : 0.3;
    p.x += p.vx * k; collideX(p);
    if (frame % 5 === 0) puff(p.x + p.w / 2 - p.facing * 12, p.y + p.h, 1);
  }
  if (v === 'bike' && Math.abs(p.vx) > 2.5) { // takkar: aage ke dushman gir jaate hain
    const box = { x: p.x + (p.facing > 0 ? 0 : -10), y: p.y, w: p.w + 10, h: p.h };
    for (const e of enemies) if (e.active !== false && !e.dead && overlap(box, e)) { killEnemy(e, true); score += 200; shake = Math.max(shake, 3); }
  }
  if (v === 'glider' && !p.onGround && jumpHeld && p.vy > 1.1) { // jump dabaye rakho: dheere utro, aage sarko
    p.vy = 1.1; p.x += p.facing * 0.8; collideX(p); p.vglide = true;
  } else p.vglide = false;
  if (v === 'rocket') { // jump dabaye rakho: upar udo (fuel)
    if (p.onGround) p.fuel = Math.min(120, p.fuel + 2);
    p.thrust = !p.onGround && jumpHeld && p.fuel > 0 && !p.jumping;
    if (p.thrust) {
      p.vy = Math.max(p.vy - 0.95, -6); p.fuel--;
      if (frame % 2 === 0) particles.push({ x: p.x + p.w / 2 - p.facing * 10, y: p.y + p.h - 2, vx: (Math.random() - 0.5) * 1.5, vy: 3 + Math.random() * 2, life: 14, color: ['#ffca28', '#ff7043'][frame % 2 ? 0 : 1] });
      if (frame % 8 === 0) beep(140, 110, 0.06, 'sawtooth', 0.025);
    }
  }
}; }
function drawVeh(v, cx, by, f, s = 1, p = null) {
  ctx.save(); ctx.translate(cx, by); ctx.scale(f * s, s);
  if (v === 'skate') {
    ctx.fillStyle = '#212121'; for (const x of [-10, 10]) { ctx.beginPath(); ctx.arc(x, 3, 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ff7043'; rr(-17, -3, 34, 5, 2.5); ctx.fill(); ctx.fillStyle = '#ffd54f'; ctx.fillRect(-10, -2, 20, 1.5);
  } else if (v === 'bike') {
    ctx.strokeStyle = '#263238'; ctx.lineWidth = 3;
    for (const x of [-15, 15]) { ctx.beginPath(); ctx.arc(x, -4, 7, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = '#e53935'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-15, -4); ctx.lineTo(-4, -12); ctx.lineTo(9, -12); ctx.lineTo(15, -4); ctx.stroke();
    ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(9, -12); ctx.lineTo(12, -20); ctx.stroke();
    ctx.fillStyle = '#e53935'; rr(-6, -16, 13, 5, 2); ctx.fill();
  } else if (v === 'glider') {
    const open = !p || p.vglide;
    ctx.fillStyle = '#29b6f6'; ctx.strokeStyle = '#0277bd'; ctx.lineWidth = 1.5;
    if (open) { ctx.beginPath(); ctx.moveTo(-26, -34); ctx.quadraticCurveTo(0, -50, 26, -34); ctx.lineTo(0, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.moveTo(-24, -34); ctx.lineTo(-6, -20); ctx.moveTo(24, -34); ctx.lineTo(6, -20); ctx.stroke(); }
    else { ctx.fillRect(-12, -22, 5, 14); ctx.strokeRect(-12, -22, 5, 14); }
  } else if (v === 'rocket') {
    ctx.fillStyle = '#cfd8dc'; rr(-15, -24, 8, 16, 3); ctx.fill(); ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(-15, -24); ctx.lineTo(-11, -30); ctx.lineTo(-7, -24); ctx.fill();
    if (p && p.thrust) { ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-11, 4 + Math.random() * 6); ctx.lineTo(-8, -8); ctx.fill(); }
  }
  ctx.restore();
}
{ const base = drawPlayer; drawPlayer = function () {
  for (const p of players) if (!p.dying && p.veh && p.veh !== 'glider') drawVeh(p.veh, p.x + p.w / 2, p.y + p.h, p.facing, 1, p);
  base();
  for (const p of players) if (!p.dying && p.veh) {
    if (p.veh === 'glider') drawVeh('glider', p.x + p.w / 2, p.y + p.h, p.facing, 1, p);
    if (p.veh === 'rocket' && p.fuel < 120) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(p.x - 4, p.y - 12, 30, 4); ctx.fillStyle = p.fuel > 30 ? '#ffca28' : '#ff5252'; ctx.fillRect(p.x - 4, p.y - 12, 30 * p.fuel / 120, 4); }
  }
}; }

// ---------- WORLD 3: 2 naye level + BAADAL RAJA ----------
LEVELS.push({
  // indradhanush ka pul: gaayab hone wale baadal (girti platform), springs, hawa mein dushman
  name: 'Indradhanush Pul', theme: 'clouds', w: 236,
  build(L) {
    L.ground(0, 22); L.set(3, 14, '@');
    L.row(7, 11, 'CUC'); L.row(8, 8, 'GGG'); L.set(15, 14, 'S'); L.set(20, 14, 'H');
    L.set(25, 12, 'd'); L.set(28, 11, 'd'); L.set(31, 12, 'd'); L.row(25, 10, 'GG'); L.row(28, 9, 'GG'); L.row(31, 10, 'GG');
    L.ground(35, 70);
    L.set(39, 14, 'S'); L.set(45, 14, 'Y'); L.set(52, 14, 'H'); L.set(60, 14, 'S'); L.set(49, 6, 'V');
    L.row(42, 11, 'BNB'); L.row(55, 11, '====='); L.row(56, 10, 'GGG');
    L.set(64, 15, 'J'); L.row(63, 4, 'GGG');
    L.set(67, 14, 'K');
    L.set(73, 12, 'h'); L.row(74, 10, 'GGG');
    L.set(81, 11, 'd'); L.set(84, 10, 'd'); L.set(87, 11, 'd'); L.set(90, 12, 'd');
    L.row(81, 9, 'GG'); L.row(84, 8, 'GG'); L.row(87, 9, 'GG'); L.row(90, 10, 'GG');
    L.ground(94, 132);
    L.set(98, 14, 'H'); L.set(104, 14, 'S'); L.set(110, 14, 'Y'); L.set(118, 14, 'S'); L.set(124, 14, 'H');
    L.row(100, 11, 'CTC'); L.set(107, 5, 'V'); L.set(115, 6, 'V'); L.row(112, 14, '^^');
    L.row(113, 10, '===='); L.row(114, 9, 'GG');
    L.secret(126, 12, 131, 14); L.row(127, 14, 'GGGG'); L.row(127, 13, 'GGGG');
    L.set(135, 12, 'v'); L.row(135, 8, 'GGG');
    L.ground(141, 180);
    L.set(144, 14, 'K');
    L.set(148, 14, 'S'); L.set(154, 14, 'H'); L.set(160, 14, 'S'); L.set(167, 14, 'Y'); L.set(173, 14, 'H');
    L.row(150, 11, 'BWB'); L.row(157, 8, '====='); L.row(158, 7, 'GGG'); L.set(164, 5, 'V');
    L.set(170, 15, 'J'); L.row(169, 5, 'GGG');
    L.set(184, 12, 'h'); L.row(185, 10, 'GGG');
    L.set(192, 11, 'd'); L.set(195, 10, 'd'); L.set(198, 11, 'd'); L.row(192, 9, 'GG'); L.row(195, 8, 'GG'); L.row(198, 9, 'GG');
    L.ground(202, 235);
    L.set(206, 14, 'S'); L.set(212, 14, 'H'); L.set(218, 14, 'S'); L.row(214, 11, 'CRC');
    L.fill(223, 14, 223, 14, 'B'); L.fill(224, 13, 224, 14, 'B'); L.fill(225, 12, 226, 14, 'B'); L.row(224, 10, 'GGG');
    L.set(231, 13, 'F');
  },
}, {
  // WORLD 3 BOSS: Baadal Raja - upar tairta hai, ole girata hai, phir zameen par baith ke thak jaata hai (tab sar pe koodo!)
  name: 'Baadal Raja ka Darbar', theme: 'clouds', w: 50, boss: 'baadal',
  build(L) {
    L.ground(0, 49); L.set(3, 14, '@');
    L.row(6, 10, 'GGGG'); L.row(8, 11, 'UBP'); L.set(13, 14, 'K');
    L.row(26, 11, '===='); L.row(40, 11, '===='); L.row(33, 8, '===='); L.row(34, 7, 'GG');
  },
});
RUSH.push(LEVELS.length - 1);
NODE_COL.clouds = NODE_COL.clouds || '#ec407a';
// jo Baadal Mahal pehle hi jeet chuke hain, unke liye naya level khul jaaye
if ((save.stars[20] || 0) > 0 && save.unlocked < 21) { save.unlocked = 21; persist(); }

Object.assign(STR.hi, {
  baadalName: 'BAADAL RAJA', baadalIntro: 'BAADAL RAJA aa gaya!',
  baadalHint: n => `Jab Raja zameen par baith ke thak jaaye, sar pe koodo - ${n} baar! Parchhai = ole girne wale hain`,
  baadalDown: 'Baadal Raja bikhar gaya! Toran dwar khul gaya!',
});
Object.assign(STR.en, {
  baadalName: 'CLOUD KING', baadalIntro: 'THE CLOUD KING IS HERE!',
  baadalHint: n => `When the King sinks down tired, stomp his head - ${n} times! Shadow = hail coming`,
  baadalDown: 'The Cloud King burst! The gate is open!',
});
{ const base = t; t = function (key, ...args) {
  if (boss && boss.kind === 'baadal' && /^boss[A-Z]/.test(key)) { const k = 'baadal' + key.slice(4); if (STR.en[k] !== undefined) return base(k, ...args); }
  return base(key, ...args);
}; }
{ const base = makeBoss; makeBoss = function (kind) {
  if (kind !== 'baadal') return base(kind);
  const hp = diff().boss;
  return { kind, x: 36 * TILE, y: 2.5 * TILE, w: 124, h: 72, vx: 0, vy: 0, hp, maxHp: hp, mode: 'hover', timer: 0, invuln: 0,
    squash: 0, dead: 0, gone: false, face: -1, noPlat: true, noGlow: true, fireHits: 0, flash: 0, gunDmg: 0 };
}; }
function dropHail(b, anger) {
  const n = 1 + (anger >= 2 ? 1 : 0) + (anger >= 4 ? 1 : 0);
  const live = alivePlayers();
  for (let i = 0; i < n; i++) {
    const tp = live[i % Math.max(1, live.length)] || player;
    const x = Math.max((ARENA_LEFT + 1) * TILE, Math.min(level.w * TILE - 40, tp.x + (i - (n - 1) / 2) * 120 + (Math.random() - 0.5) * 30));
    hazards.push({ type: 'rock', ice: true, x, y: b.y + b.h - 10, w: 22, h: 30, st: 'shake', t: 0, vy: 0 });
  }
  beep(1000, 500, 0.2, 'triangle', 0.05);
}
function baadalMove(b, p) {
  const anger = b.maxHp - b.hp, floorY = 15 * TILE - b.h + 8;
  const minX = (ARENA_LEFT + 1) * TILE, maxX = level.w * TILE - TILE - b.w;
  const hoverY = 3 * TILE + Math.sin(frame * 0.04) * 12;
  if (b.mode === 'hover') {
    const target = Math.max(minX, Math.min(maxX, p.x + p.w / 2 - b.w / 2));
    const spd = 1.2 + anger * 0.22;
    b.x += Math.max(-spd, Math.min(spd, (target - b.x) * 0.04));
    b.y += (hoverY - b.y) * 0.08;
    b.face = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1;
    b.timer++;
    const every = Math.max(48, 100 - anger * 10);
    if (bossIntro === 0 && b.timer % every === 40) dropHail(b, anger);
    if (bossIntro === 0 && b.timer > Math.max(150, 260 - anger * 20)) { b.mode = 'rain'; b.timer = 0; beep(200, 90, 0.5, 'sawtooth', 0.06); }
  } else if (b.mode === 'rain') { // kaala ho ke kaanpta hai: ab neeche aayega
    b.timer++; b.x += Math.sin(frame * 1.5) * 1.6;
    if (b.timer > 44 - anger * 3) { b.mode = 'sink'; b.timer = 0; }
  } else if (b.mode === 'sink') {
    b.y += 4 + anger * 0.3;
    if (b.y >= floorY) {
      b.y = floorY; b.mode = 'stun'; b.timer = 0; b.squash = 14; shake = 10; buzz(80);
      beep(90, 40, 0.35, 'sawtooth', 0.1);
      for (let i = 0; i < 16; i++) particles.push({ x: b.x + Math.random() * b.w, y: b.y + b.h - 6, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 3, life: 30, color: '#eceff1' });
    }
  } else if (b.mode === 'stun') {
    b.timer++;
    if (b.timer > Math.max(80, 140 - anger * 8) || b.invuln > 60) { b.mode = 'rise'; b.timer = 0; }
  } else if (b.mode === 'rise') {
    b.y -= 2.6 + anger * 0.2;
    if (b.y <= hoverY) { b.mode = 'hover'; b.timer = 0; }
  }
}
{ const base = updateBoss; updateBoss = function () {
  const b = boss;
  if (!b || b.kind !== 'baadal' || !bossStarted || b.gone) return base();
  if (bossIntro > 0) bossIntro--;
  if (b.dead) {
    b.dead++; b.y += 0.6;
    if (b.dead % 3 === 0) particles.push({ x: b.x + Math.random() * b.w, y: b.y + Math.random() * b.h, vx: (Math.random() - 0.5) * 6,
      vy: -Math.random() * 5, life: 40, color: ['#ffffff', '#cfd8dc', '#ffd54f'][b.dead % 3] });
    if (b.dead === 100) {
      b.gone = true; shake = 14;
      portal = { x: 34 * TILE, y: 13 * TILE, w: 32, h: 64 };
      hazards = hazards.filter(h => !h.ice);
      SFX.clear(); unlock(b.kind);
    }
    return;
  }
  if (b.invuln > 0) b.invuln--;
  if (b.squash > 0) b.squash--;
  if (frame % 5 === 0) particles.push({ x: b.x + 10 + Math.random() * (b.w - 20), y: b.y + b.h - 8, vx: 0, vy: 1.5, g: 0.1, r: 1.6, life: 22,
    color: b.mode === 'rain' ? '#90caf9' : 'rgba(255,255,255,0.7)' });
  baadalMove(b, nearestPlayer(b.x + b.w / 2));
  // ooper hawa mein (hover) chhoone par chot, zameen par baitha ho to sar pe koodo
  bossContact(b);
}; }
function drawBaadalBody(b, hurt) {
  const anger = b.maxHp - b.hp, grey = Math.min(1, anger / Math.max(1, b.maxHp - 1));
  const base = hurt ? '#ffffff' : b.mode === 'rain' ? '#78909c' : `rgb(${Math.round(245 - grey * 80)},${Math.round(247 - grey * 75)},${Math.round(250 - grey * 60)})`;
  const shade = hurt ? '#ffffff' : b.mode === 'rain' ? '#546e7a' : `rgb(${Math.round(207 - grey * 70)},${Math.round(216 - grey * 70)},${Math.round(220 - grey * 60)})`;
  ctx.fillStyle = shade;
  for (const [x, y, r] of [[-44, -22, 22], [44, -22, 22], [-20, -16, 24], [22, -16, 24]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = base;
  for (const [x, y, r] of [[-40, -30, 22], [40, -30, 22], [-18, -44, 28], [18, -46, 30], [0, -28, 30]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  // taj
  ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.moveTo(-14, -70); ctx.lineTo(-14, -84); ctx.lineTo(-6, -76); ctx.lineTo(2, -90); ctx.lineTo(10, -76); ctx.lineTo(18, -84); ctx.lineTo(18, -70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(2, -78, 2.6, 0, Math.PI * 2); ctx.fill();
  // chehra
  ctx.save(); ctx.scale(b.face, 1);
  if (b.mode === 'stun') {
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 3;
    for (const ex of [-12, 14]) { ctx.beginPath(); ctx.moveTo(ex - 5, -46); ctx.lineTo(ex + 5, -36); ctx.moveTo(ex + 5, -46); ctx.lineTo(ex - 5, -36); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(2, -24, 6, 0, Math.PI * 2); ctx.stroke();
  } else {
    for (const ex of [-12, 14]) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, -41, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = b.mode === 'rain' ? '#d50000' : '#263238'; ctx.beginPath(); ctx.arc(ex + 2, -40, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 3; // gusse wali bhauhein
    ctx.beginPath(); ctx.moveTo(-20, -54); ctx.lineTo(-5, -49); ctx.moveTo(22, -54); ctx.lineTo(7, -49); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -22); ctx.quadraticCurveTo(2, -28 + (anger > 1 ? 0 : 8), 12, -22); ctx.stroke(); // moonchh jaisa munh
  }
  ctx.restore();
  if (b.mode === 'rain') { ctx.strokeStyle = 'rgba(144,202,249,0.8)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { const x = -50 + i * 20 + (frame * 3 % 20); ctx.beginPath(); ctx.moveTo(x, 2); ctx.lineTo(x - 4, 14); ctx.stroke(); } }
  if (b.mode === 'stun') for (let i = 0; i < 3; i++) { const a = frame * 0.12 + i * 2.1; drawStar(Math.cos(a) * 34, -100 + Math.sin(a) * 6, 7, '#ffeb3b'); }
}
{ const base = drawBoss; drawBoss = function () {
  const b = boss;
  if (!b || b.kind !== 'baadal') return base();
  if (b.gone) return;
  // ole ki parchhai zameen par
  for (const h of hazards) if (h.ice && h.st !== 'fall') { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(h.x + 11, 15 * TILE, 14, 4, 0, 0, Math.PI * 2); ctx.fill(); }
  let sx = 1, sy = 1;
  if (b.squash > 0) { const k = Math.sin((b.squash / 14) * Math.PI) * 0.2; sx = 1 + k; sy = 1 - k; }
  else sy = 1 + Math.sin(frame * 0.08) * 0.03;
  ctx.save();
  if (b.dead) { const k = Math.min(1, b.dead / 100); sx *= 1 + k * 0.6; sy *= 1 - k * 0.5; ctx.globalAlpha = 1 - k * 0.8; }
  ctx.translate(b.x + b.w / 2, b.y + b.h); ctx.scale(sx, sy);
  if (b.flash > 0) b.flash--;
  const hurt = (b.invuln > 0 && Math.floor(b.invuln / 4) % 2 === 0) || b.flash > 3;
  drawBaadalBody(b, hurt);
  ctx.restore();
}; }

// =====================================================
//  WORLD 4-9: Gehra Samundar, Neon Shehar, Jwalamukhi Dweep, Antariksh, Ulta Mahal, Crystal ka Dil
//  Har world: 4 normal + 1 twist + 1 boss level, naya udta dushman, chhupa kamra.
//  Antariksh ke liye Space Suit: 🪙 20 YA World 4-6 ke chhupe kamron se 6 hisse.
// =====================================================
Object.assign(THEMES, {
  deepsea: { top: '#0a4a6e', bot: '#05182e', far: '#0f4c75', near: '#0b3556', grass: '#26a69a', grassHi: '#64ffda',
             dirt: '#37474f', dirtDark: '#263238', sun: null, stars: false, water: true },
  neon: { top: '#0d0221', bot: '#2d1b69', far: '#24124a', near: '#160c33', grass: '#00e5ff', grassHi: '#ff80ab',
          dirt: '#311b92', dirtDark: '#1a0f4f', sun: '#ff4081', stars: true, city: true },
  volcano: { top: '#2b0a0a', bot: '#8c2a0c', far: '#4a1410', near: '#2e0c0a', grass: '#6d4c41', grassHi: '#ff7043',
             dirt: '#3e2723', dirtDark: '#1b0f0c', sun: '#ff3d00', stars: false, embers: true },
  space: { top: '#000008', bot: '#160f45', far: '#3a2f6b', near: '#241c4a', grass: '#9e9e9e', grassHi: '#e0e0e0',
           dirt: '#5c5470', dirtDark: '#3f3955', sun: null, stars: true, moon: true },
  ulta: { top: '#1a0533', bot: '#7b1fa2', far: '#4a148c', near: '#311060', grass: '#ce93d8', grassHi: '#f3e5f5',
          dirt: '#4a2c6b', dirtDark: '#341d4f', sun: '#e1bee7', stars: true, temple: true },
  crystal: { top: '#05101f', bot: '#1a2a5c', far: '#1d2f63', near: '#142249', grass: '#80deea', grassHi: '#e0f7fa',
             dirt: '#283d73', dirtDark: '#1a2a52', sun: null, stars: false, cave: true },
});
Object.assign(NODE_COL, { deepsea: '#00838f', neon: '#d500f9', volcano: '#dd2c00', space: '#3949ab', ulta: '#8e24aa', crystal: '#00bcd4' });

const NW = LEVELS.length;                 // World 4 ka pehla level (index)
const wsIdx = w => NW + (w - 4) * 8;      // world w ka pehla level
const worldOf = i => i >= NW ? 4 + Math.floor((i - NW) / 8) : i <= W1_END ? 1 : i <= W2_END ? 2 : 3;
const WORLDS = {
  4: { theme: 'deepsea', boss: 'octo', flyer: 'jelly', emo: '🌊', name: { hi: 'Gehra Samundar', en: 'Deep Sea' },
       lv: ['Moonga Bagh', 'Doobi Naav', 'Jellyfish Ghati', 'Andheri Khai', 'Bhanwar', 'Kaalu ka Adda', 'Seep ki Ghati', 'Neeli Surang'] },
  5: { theme: 'neon', boss: 'robo', flyer: 'drone', emo: '🌃', name: { hi: 'Neon Shehar', en: 'Neon City' },
       lv: ['Neon Galiyan', 'Chhat se Chhat', 'Switch Ghar', 'Robo Factory', 'Laser Galiyara', 'Robo-Raja ka Tower', 'Bijli Bazaar', 'Signal Tower'] },
  6: { theme: 'volcano', boss: 'dragon', flyer: 'spirit', emo: '🌋', name: { hi: 'Jwalamukhi Dweep', en: 'Volcano Isle' },
       lv: ['Garam Ret', 'Fuvvaron ki Ghati', 'Raakh ka Jungle', 'Pighla Pul', 'Lava ka Jwaar', 'Agni Dragon ki Gufa', 'Angaar Ghati', 'Kaala Pahaad'] },
  7: { theme: 'space', boss: 'ufo', flyer: 'ufo', emo: '🚀', name: { hi: 'Antariksh', en: 'Outer Space' }, grav: 0.5,
       lv: ['Rocket Launch', 'Asteroid Belt', 'Space Station', 'Laal Grah', 'Black Hole ka Kinara', 'Ufo-Raja ka Jahaz', 'Tara Mandal', 'Toota Satellite'] },
  8: { theme: 'ulta', boss: 'ghadi', flyer: 'clock', emo: '🙃', name: { hi: 'Ulta Mahal', en: 'Upside Palace' },
       lv: ['Ulta Darwaza', 'Tairte Kamre', 'Ghadi Ghar', 'Sheesh Mahal', 'Ulti Galiyan', 'Jaadugar Ghadi', 'Jhoomar Hall', 'Ulti Seedhiyan'] },
  9: { theme: 'crystal', boss: 'saya', flyer: 'shadow', emo: '💎', name: { hi: 'Crystal ka Dil', en: 'Crystal Heart' },
       lv: ['Chamakti Gufa', 'Tooti Seedhi', 'Saaye ka Raasta', 'Dil ki Dhadkan', 'Sab Milke', 'Andhera Saya', 'Heera Khadaan', 'Noor ki Surang'] },
};
const P_SUIT_LV = { 4: [0, 2], 5: [0, 2], 6: [0, 2] }; // Space Suit ke 6 hisse kahan chhupe hain
const suitParts = () => Object.keys(P().parts || {}).length;
const hasSuit = () => !!P().suit || suitParts() >= 6;
const W7_LV = i => i >= wsIdx(7) && i < wsIdx(8);

// ---- har world ke khaas tukde (chunk) ----
function wChunk(w, k, L, x, r, d, X) {
  const twist = k === 4;
  if (w === 4 || (w === 9 && twist && x < 120)) { // samundar: bulbule wala pathar, machhli, jellyfish
    const c = ri(r, 0, 2);
    if (c === 0) { L.ground(x, x + 11); X.vents.push(x + 5); L.row(x + 3, 9, 'GGG'); L.set(x + 9, 10, 'Q'); return 12; }
    if (c === 1) { L.ground(x, x + 13); L.set(x + 6, 9, 'V'); L.fill(x + 3, 12, x + 4, 14, 'B'); L.row(x + 8, 7, 'GGG'); return 14; }
    L.ground(x, x + 4); L.ground(x + 9, x + 14); L.row(x + 5, 8, 'GGGG'); L.set(x + 7, 6, 'Q'); return 15;
  }
  if (w === 5 || (w === 9 && k === 1)) { // neon: oonchi deewar (wall jump), switch wala darwaza
    const c = twist ? 2 : ri(r, 0, 2);
    if (c === 0) { // oonchi deewar: wall jump se chadho
      const h = 6 + ri(r, 0, 1);
      L.ground(x, x + 15); L.fill(x + 6, 15 - h, x + 7, 14, 'B'); L.row(x + 6, 14 - h, 'GG'); L.fill(x + 8, 15 - h, x + 11, 15 - h, 'B');
      L.fill(x + 8, 16 - h, x + 11, 14, '#'); return 16;
    }
    if (c === 1) { // switch dabao, darwaza khulega
      L.ground(x, x + 15); X.switches.push({ x: x + 4, door: x + 10 }); L.fill(x + 10, 4, x + 10, 14, 'B'); L.row(x + 12, 11, 'GG'); return 16;
    }
    L.ground(x, x + 13); X.lasers.push(x + 7); L.row(x + 3, 11, 'GG'); if (r() < 0.5) L.set(x + 11, 9, 'V'); return 14;
  }
  if (w === 6) { // jwalamukhi: lava ke fuvvare, girte pathar
    const c = ri(r, 0, 2);
    if (c === 0) { L.ground(x, x + 14); X.geysers.push(x + 5); X.geysers.push(x + 10); L.row(x + 6, 8, 'GGGG'); return 15; }
    if (c === 1) { L.ground(x, x + 13); L.set(x + 5, 2, 'r'); L.set(x + 9, 2, 'r'); L.set(x + 11, 14, 'H'); return 14; }
    L.ground(x, x + 3); L.row(x + 5, 12, '==='); X.geysers.push(x + 6); L.ground(x + 10, x + 14); L.row(x + 5, 9, 'GGG'); return 15;
  }
  if (w === 7) { // antariksh: oxygen tank, tairte tapu, asteroid
    const c = ri(r, 0, 2);
    if (c === 0) { L.ground(x, x + 12); X.tanks.push([x + 6, 12]); L.set(x + 9, 2, 'r'); return 13; }
    if (c === 1) { L.ground(x, x + 3); L.row(x + 6, 11, '===='); L.row(x + 12, 8, '===='); L.row(x + 12, 6, 'GGG'); L.ground(x + 18, x + 21); X.tanks.push([x + 13, 6]); return 22; }
    L.ground(x, x + 14); L.set(x + 7, 8, 'V'); L.row(x + 4, 11, 'BCB'); return 15;
  }
  // 8 aur 9: ulti gravity wale khambhe (andar jao to upar uthoge), samay dheema ⏳
  const c = ri(r, 0, 2);
  if (c === 0 || (w === 8 && twist && c !== 2)) {
    const gw = 8 + ri(r, 0, 2);
    L.ground(x, x + 3); X.zones.push([x + 4, x + 3 + gw]); L.row(x + 6, 5, 'GGGG');
    if (twist) L.row(x + 4, 16, '^'.repeat(gw));
    L.ground(x + 4 + gw, x + 8 + gw); return 9 + gw;
  }
  if (c === 1) { L.ground(x, x + 13); X.orbs.push([x + 6, 11]); L.set(x + 10, 14, 'H'); L.set(x + 4, 9, 'V'); return 14; }
  if (w === 9) { L.ground(x, x + 14); X.geysers.push(x + 7); L.row(x + 3, 11, 'GG'); return 15; }
  if (w === 8) return flipChunk(L, X, x, r); // ulti gravity: 🔄 gola chhuo, chhat par chalo
  L.ground(x, x + 14); L.set(x + 4, 14, 'S'); L.set(x + 9, 8, 'V'); L.row(x + 6, 11, 'BGB'); return 15;
}

function worldDef(w, k) {
  const Wd = WORLDS[w], boss = k === 5, twist = k === 4;
  const def = { name: Wd.lv[k], theme: Wd.theme, world: w, wk: k, short: true, grav: Wd.grav, X: null };
  if (boss) {
    def.w = 50; def.boss = Wd.boss;
    def.build = function (L) {
      this.X = { vents: [], tanks: [], geysers: [], zones: [], switches: [], lasers: [], orbs: [], parts: [] };
      L.ground(0, 49); L.set(3, 14, '@'); L.row(6, 10, 'GGGG'); L.row(8, 11, 'UBP'); L.set(13, 14, 'K');
      L.row(26, 11, '===='); L.row(40, 11, '===='); L.row(33, 8, '===='); L.row(34, 7, 'GG');
      if (w === 7) { this.X.tanks.push([30, 13], [44, 13]); }
    };
    return def;
  }
  def.w = Math.round(((twist ? 236 : 206 + (k > 5 ? 34 : k * 10)) + (w - 4) * 4) * 2.6); // ab lambe levels
  if (w === 4) def.water = [[18, 3, def.w - 22, 14]];
  if (w === 9 && twist) def.water = [[18, 3, 118, 14]];
  if (w === 4 && twist) def.current = -0.75;            // Bhanwar: paani peeche dhakelta hai
  if (w === 5 || w === 9) def.wallJump = true;
  if (w === 6 && twist) def.tide = true;                // lava ka jwaar: upar chadhta-utarta
  if (w === 7) { def.o2 = true; def.jet = true; }
  if (w === 7 && twist) def.pull = 0.55;                // black hole peeche kheenchta hai
  def.build = function (L) {
    const r = makeRng(5000 + w * 101 + k * 13), len = this.w;
    const X = this.X = { vents: [], tanks: [], geysers: [], zones: [], switches: [], lasers: [], orbs: [], parts: [] };
    const d0 = Math.min(0.92, 0.42 + (w - 4) * 0.08 + Math.min(k, 4) * 0.04);
    L.ground(0, 17); L.set(3, 14, '@'); L.row(7, 11, pickR(r, ['CPC', 'CUC', 'CRC', 'CWC']));
    if (w === 7) X.tanks.push([12, 12]);
    let x = 18, cpi = 0, sec = false;
    const cps = [1, 2, 3, 4].map(n => Math.floor(len * n / 5)); // lamba level: 3 diye (pehle 5)
    const pool = CHUNKS.filter((_, n) => !(this.tide && (n === 3 || n === 10)));
    while (x < len - 24) {
      if (cpi < cps.length && x >= cps[cpi]) {
        L.ground(x, x + 6); L.set(x + 2, 14, 'K'); if (w === 7) X.tanks.push([x + 4, 12]);
        if (w === 4 || (w === 9 && twist && x < 120)) X.vents.push(x + 5);
        x += 7; cpi++; continue;
      }
      if (!sec && x >= len * 0.5) { // chhupa kamra (yahan suit ka hissa / Gubbu)
        L.ground(x, x + 12); L.secret(x + 4, 12, x + 10, 14); L.row(x + 5, 14, 'GGG'); L.row(x + 5, 13, 'GGG');
        if ((P_SUIT_LV[w] || []).includes(k)) X.parts.push({ x: x + 8, y: 13, kind: 'part', id: w + '-' + k });
        if (w === 7 && k === 3) X.parts.push({ x: x + 8, y: 13, kind: 'gubbu', id: 'gubbu' });
        if (w === 4 || w === 7) (w === 4 ? X.vents.push(x + 2) : X.tanks.push([x + 2, 12]));
        x += 13; sec = true; continue;
      }
      const d = Math.min(0.95, d0 + (x / len) * 0.35);
      if (this.tide) { // lava jwaar: har 6-7 khaane par ooncha patthar (jwaar aaye to us par chadho)
        L.ground(x, x + 6); L.fill(x + 2, 12, x + 4, 14, 'B'); L.row(x + 2, 10, 'GGG');
        if (r() < 0.4) L.set(x + 5, 14, r() < 0.5 ? 'S' : 'H');
        x += 7; continue;
      }
      if (r() < (twist ? 0.7 : 0.5)) x += wChunk(w, k, L, x, r, d, X);
      else { const ok = pool.filter(c => c.min <= d); x += pickR(r, ok).f(L, x, r, d); }
      if (w === 4 && r() < 0.3) X.vents.push(x - 3);
    }
    L.ground(x, len - 1); L.row(x + 3, 11, 'GGGG');
    if (w === 7) X.tanks.push([x + 2, 12]);
    L.fill(len - 12, 14, len - 12, 14, 'B'); L.fill(len - 11, 13, len - 11, 14, 'B'); L.fill(len - 10, 12, len - 9, 14, 'B');
    L.set(len - 4, 13, 'F');
  };
  return def;
}
for (let w = 4; w <= 9; w++) for (const k of [0, 1, 2, 3, 6, 7, 4, 5]) LEVELS.push(worldDef(w, k));
for (let w = 4; w <= 9; w++) RUSH.push(wsIdx(w) + 7);
// Baadal Raja ko pehle hi hara chuke ho to World 4 khul jaaye
if ((save.stars[NW - 1] || 0) > 0 && save.unlocked < NW) { save.unlocked = NW; persist(); }

// ---------- har level ki duniya ki cheezein ----------
let wObj = { bub: [], items: [], sw: [], t: 0 }, inkT = 0, slowP = 0, slowW = 0, gshots = [], AUTOBOT = false;
const AIRMAX = () => Math.round((curDef && curDef.o2 ? 1500 : 1200) * (diff().spd < 1 ? 1.3 : diff().spd > 1 ? 0.85 : 1));
{ const base = loadLevel; loadLevel = function (...a) {
  base(...a);
  wObj = { bub: [], items: [], sw: [], t: 0 }; inkT = 0; slowP = 0; slowW = 0; gshots = [];
  const X = curDef && curDef.X, Wd = curDef && WORLDS[curDef.world];
  for (const p of players) { p.air = AIRMAX(); p.jet = 60; }
  if (!X) return;
  for (const e of enemies) if (e.type === 'bat') e.skin = Wd.flyer;
  for (const [tx, ty] of X.tanks) wObj.items.push({ kind: 'o2', x: tx * TILE + 4, y: ty * TILE, w: 24, h: 28 });
  for (const [tx, ty] of X.orbs) wObj.items.push({ kind: 'orb', x: tx * TILE + 4, y: ty * TILE, w: 24, h: 24 });
  for (const q of X.parts) {
    if (q.kind === 'part' && (P().parts || {})[q.id]) continue;
    if (q.kind === 'gubbu' && save.chars.includes('gubbu')) continue;
    wObj.items.push({ kind: q.kind, id: q.id, x: q.x * TILE + 2, y: q.y * TILE - 4, w: 28, h: 36 });
  }
  for (const s of X.switches) wObj.sw.push({ x: s.x * TILE, y: 15 * TILE - 8, w: 32, h: 8, door: s.door, on: false });
}; }
const inZone = p => curDef && curDef.X && curDef.X.zones.some(([a, b]) => p.x + p.w / 2 >= a * TILE && p.x + p.w / 2 < (b + 1) * TILE);
const touchWall = p => {
  const ys = [p.y + 4, p.y + p.h - 4].map(y => Math.floor(y / TILE));
  if (ys.some(ty => isSolid(Math.floor((p.x + p.w + 2) / TILE), ty))) return 1;
  if (ys.some(ty => isSolid(Math.floor((p.x - 2) / TILE), ty))) return -1;
  return 0;
};
function tideTop() { // lava jwaar ki satah (pixel); neeche = khatra
  const c = wObj.t % 380;
  const lo = 16.4 * TILE, hi = 13.2 * TILE;
  if (c < 220) return lo;
  if (c < 260) return lo + (hi - lo) * (c - 220) / 40;
  if (c < 320) return hi;
  if (c < 360) return hi + (lo - hi) * (c - 320) / 40;
  return lo;
}
const geyserOn = gx => { const c = (wObj.t + gx * 37) % 200; return c >= 150 ? 2 : c >= 110 ? 1 : 0; };
const laserOn = lx => { const c = (wObj.t + lx * 23) % 160; return c < 70 ? 2 : c > 140 ? 1 : 0; };

// ---- chaal (physics): wall jump, ulti gravity, jetpack, dheema samay ----
{ const base = playerCore; playerCore = function (p) {
  const D = curDef || {};
  let wj = 0;
  if (D.wallJump && !p.onGround && !p.wet && !p.dying) {
    const side = touchWall(p), C = ctrlFor(p);
    if (side && hit(...C.jump) && p.coyote <= 1) wj = side;
    else if (side && p.vy > 2.2 && down(...(side > 0 ? C.right : C.left))) { p.vy = 2.2; if (frame % 5 === 0) puff(p.x + (side > 0 ? p.w : 0), p.y + p.h - 4, 1); }
  }
  if (inZone(p)) { // ulti gravity: upar ki taraf kheenchta hai
    p.vy -= GRAV * lvGrav() * 1.85; if (p.vy < -5) p.vy = -5;
    if (p.y < 2.5 * TILE) { p.y = 2.5 * TILE; if (p.vy < 0) p.vy = 0; }
    if (frame % 4 === 0) particles.push({ x: p.x + Math.random() * p.w, y: p.y + p.h, vx: 0, vy: -1.5, g: 0, r: 2, life: 16, color: 'rgba(225,190,231,0.9)' });
  }
  const x0 = p.x;
  base(p);
  if (wj) {
    p.vy = -12; p.jumping = true; p.buffer = 0; p.wjT = 7; p.wjS = wj; SFX.jump(); p.facing = -wj;
    puff(p.x + (wj > 0 ? p.w : 0), p.y + p.h / 2, 5, 'rgba(0,229,255,0.9)');
  }
  if (p.wjT > 0) { p.wjT--; p.vx = -p.wjS * 3.2; }
  if (D.jet && !p.onGround && !p.wet && p.vy > 0 && down(...ctrlFor(p).jump) && p.jet > 0 && !p.veh) {
    p.vy -= 0.62; p.jet--; p.jetOn = 3;
    if (frame % 2 === 0) particles.push({ x: p.x + p.w / 2 - p.facing * 8, y: p.y + p.h - 4, vx: 0, vy: 2, g: 0, r: 2.5, life: 12, color: Math.random() < 0.5 ? '#ffca28' : '#ff7043' });
  }
  if (p.onGround) p.jet = 60;
  if (p.jetOn > 0) p.jetOn--;
  if (D.current && p.wet) { p.x += D.current; collideX(p); }
  if (D.pull) { p.x -= D.pull; collideX(p); if (p.x < 0) p.x = 0; }
  if (slowP > 0) p.x -= (p.x - x0) * 0.4; // Jaadugar Ghadi ka jaadu: sab dheema
  if (p.ch === 'gubbu' && p.gliding) p.vy = 0.55; // Gubbu: hawa mein bahut der tairta hai
}; }
// samay dheema ⏳: dushman aadhi raftaar
{ const base = updateEnemies; updateEnemies = function () { if (slowW > 0 && frame % 2) return; base(); }; }

{ const base = updatePlaying; updatePlaying = function () {
  base();
  if (state !== 'playing' || !curDef || !curDef.X) { gshotsTick(); return; }
  const X = curDef.X, live = players.filter(p => !p.dying);
  wObj.t++;
  if (inkT > 0) inkT--; if (slowP > 0) slowP--; if (slowW > 0) slowW--;
  // saans / oxygen
  for (const p of live) {
    if (p.air === undefined) p.air = AIRMAX();
    const under = curDef.o2 || (level.water && inWater(p.x + p.w / 2, p.y + 4));
    if (under && !AUTOBOT) p.air--; else if (!curDef.o2) p.air = Math.min(AIRMAX(), p.air + 10);
    if (p.air <= 0) { p.air = AIRMAX(); killPlayer(false, p); continue; }
    if (under && p.air < 300 && p.air % 60 === 0) beep(700, 500, 0.08, 'square', 0.04);
  }
  // bulbule (paani ke andar saans)
  for (const vx of X.vents) if ((wObj.t + vx * 13) % 75 === 0 && Math.abs(vx * TILE - cam.x - W / 2) < W) wObj.bub.push({ x: vx * TILE + 16, y: 15 * TILE - 6, r: 9 + Math.random() * 4 });
  for (const b of wObj.bub) {
    b.y -= 1.1; b.x += Math.sin((b.y + b.r) * 0.05) * 0.4;
    if (!inWater(b.x, b.y)) b.gone = true;
    for (const p of live) if (!b.gone && Math.hypot(p.x + p.w / 2 - b.x, p.y + p.h / 2 - b.y) < b.r + 14) {
      b.gone = true; p.air = Math.min(AIRMAX(), p.air + 360); beep(500, 900, 0.08, 'sine', 0.05); floatText(b.x, b.y - 10, '+saans', '#b3e5fc', 14);
    }
  }
  wObj.bub = wObj.bub.filter(b => !b.gone);
  // cheezein uthao: oxygen, ⏳, suit ka hissa, Gubbu
  for (const it of wObj.items) for (const p of live) if (!it.got && overlap(p, it)) {
    it.got = true;
    if (it.kind === 'o2') { p.air = AIRMAX(); SFX.power(); floatText(it.x + 12, it.y - 8, 'O₂ +', '#80d8ff', 18); }
    else if (it.kind === 'orb') { slowW = 420; SFX.power(); toast(L2('⏳ Samay dheema! Dushman aadhi raftaar', '⏳ Time slowed! Enemies at half speed'), '#e1bee7'); }
    else if (it.kind === 'part') {
      P().parts = P().parts || {}; P().parts[it.id] = 1; persist(); SFX.power();
      toast(suitParts() >= 6 ? L2('🚀 Space Suit poora ban gaya! Antariksh khul gaya', '🚀 Space Suit complete! Outer Space is open')
        : L2(`🧩 Space Suit ka hissa mila! (${suitParts()}/6)`, `🧩 Space Suit part found! (${suitParts()}/6)`), '#80d8ff');
      track('suit-part-' + it.id, 'Suit hissa: ' + it.id);
    } else if (it.kind === 'gubbu') {
      if (!save.chars.includes('gubbu')) save.chars.push('gubbu'); persist(); SFX.power(); unlock('friend');
      toast(L2('👽 Alien GUBBU dost ban gaya! Kirdaar mein chuno - hawa mein der tak tairta hai', '👽 Alien GUBBU joined you! Pick him in Characters - he floats for ages'), '#b9f6ca');
      track('gubbu', 'Gubbu mila');
    }
  }
  // switch -> darwaza khule
  for (const s of wObj.sw) if (!s.on && live.some(p => p.onGround && overlap(p, { x: s.x, y: s.y - 6, w: s.w, h: 14 }))) {
    s.on = true; SFX.power(); shake = 6;
    for (let ty = 0; ty < 15; ty++) if (level.grid[ty][s.door] === 'B') { level.grid[ty][s.door] = '.'; puff(s.door * TILE + 16, ty * TILE + 16, 2, 'rgba(0,229,255,0.9)'); }
    floatText(s.x + 16, s.y - 20, L2('Darwaza khula!', 'Door open!'), '#80ffea', 16);
  }
  // fuvvare, laser, lava jwaar
  for (const p of live) {
    for (const gx of X.geysers) if (geyserOn(gx) === 2 && overlap(p, { x: gx * TILE + 4, y: 8 * TILE, w: 24, h: 7 * TILE })) hurtPlayer(p);
    for (const lx of X.lasers) if (laserOn(lx) === 2 && overlap(p, { x: lx * TILE + 10, y: 3 * TILE, w: 12, h: 12 * TILE })) hurtPlayer(p);
    if (curDef.tide && p.y + p.h > tideTop() + 6) { hurtPlayer(p); if (!p.dying) { p.vy = -12; p.onGround = false; } }
  }
  if (curDef.tide && wObj.t % 380 === 180) toast(L2('⚠ Lava upar aa raha hai! Oonche patthar par chadho', '⚠ Lava rising! Get up high'), '#ff8a65');
  gshotsTick();
}; }

// ---------- dikhana: duniya ki cheezein ----------
function drawWorldBits() {
  const X = curDef && curDef.X; if (!X) return;
  const x0 = cam.x - 64, x1 = cam.x + W + 64, vis = x => x * TILE > x0 && x * TILE < x1;
  for (const [a, b] of X.zones) { // ulti gravity khambha
    const g = ctx.createLinearGradient(0, 15 * TILE, 0, 2 * TILE); g.addColorStop(0, 'rgba(186,104,200,0.32)'); g.addColorStop(1, 'rgba(186,104,200,0.05)');
    ctx.fillStyle = g; ctx.fillRect(a * TILE, 2 * TILE, (b - a + 1) * TILE, 14 * TILE);
    ctx.fillStyle = 'rgba(243,229,245,0.7)';
    for (let i = 0; i < 6; i++) { const yy = 15 * TILE - ((wObj.t * 2 + i * 70) % (13 * TILE)); text('⌃', a * TILE + 10 + ((i * 53) % Math.max(1, (b - a) * TILE)), yy, 18, 'rgba(243,229,245,0.6)'); }
  }
  for (const vx of X.vents) if (vis(vx)) { ctx.fillStyle = '#455a64'; rr(vx * TILE + 4, 15 * TILE - 10, 24, 12, 5); ctx.fill(); ctx.fillStyle = '#90caf9'; ctx.fillRect(vx * TILE + 14, 15 * TILE - 10, 4, 4); }
  for (const b of wObj.bub) { ctx.strokeStyle = 'rgba(225,245,254,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = 'rgba(179,229,252,0.25)'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, 2, 0, Math.PI * 2); ctx.fill(); }
  for (const gx of X.geysers) if (vis(gx)) {
    const st = geyserOn(gx), cx = gx * TILE + 16;
    ctx.fillStyle = '#4e342e'; rr(cx - 14, 15 * TILE - 8, 28, 10, 4); ctx.fill(); ctx.fillStyle = st ? '#ff9100' : '#bf360c'; ctx.fillRect(cx - 6, 15 * TILE - 8, 12, 4);
    if (st === 1 && frame % 3 === 0) particles.push({ x: cx + (Math.random() - 0.5) * 16, y: 15 * TILE - 8, vx: 0, vy: -2 - Math.random() * 2, life: 14, color: '#ffab40' });
    if (st === 2) {
      const g = ctx.createLinearGradient(0, 15 * TILE, 0, 8 * TILE); g.addColorStop(0, '#ff3d00'); g.addColorStop(0.6, '#ffab00'); g.addColorStop(1, 'rgba(255,235,59,0)');
      ctx.fillStyle = g; const wob = Math.sin(frame * 0.5) * 3; ctx.fillRect(cx - 12 + wob, 8 * TILE, 24, 7 * TILE);
    }
  }
  for (const lx of X.lasers) if (vis(lx)) {
    const st = laserOn(lx), cx = lx * TILE + 16;
    ctx.fillStyle = '#37474f'; ctx.fillRect(cx - 8, 3 * TILE - 10, 16, 10); ctx.fillRect(cx - 8, 15 * TILE - 4, 16, 6);
    if (st === 2) { ctx.fillStyle = 'rgba(255,23,68,0.35)'; ctx.fillRect(cx - 9, 3 * TILE, 18, 12 * TILE); ctx.fillStyle = '#ff1744'; ctx.fillRect(cx - 3, 3 * TILE, 6, 12 * TILE); ctx.fillStyle = '#ffcdd2'; ctx.fillRect(cx - 1, 3 * TILE, 2, 12 * TILE); }
    else if (st === 1 && frame % 8 < 4) { ctx.fillStyle = 'rgba(255,23,68,0.5)'; ctx.fillRect(cx - 1, 3 * TILE, 2, 12 * TILE); }
  }
  for (const s of wObj.sw) { // switch + darwaze ki neon chamak
    ctx.fillStyle = '#263238'; ctx.fillRect(s.x + 2, s.y + 2, 28, 6);
    ctx.fillStyle = s.on ? '#00e676' : '#ff1744'; rr(s.x + 6, s.on ? s.y + 2 : s.y - 4, 20, s.on ? 4 : 8, 3); ctx.fill();
    if (!s.on) { ctx.strokeStyle = `rgba(0,229,255,${0.5 + 0.3 * Math.sin(frame * 0.2)})`; ctx.lineWidth = 3; ctx.strokeRect(s.door * TILE + 2, 4 * TILE + 2, TILE - 4, 11 * TILE - 4); }
  }
  for (const it of wObj.items) if (!it.got && it.x > x0 && it.x < x1) {
    if ((it.kind === 'part' || it.kind === 'gubbu') && !level.secrets.some(s => s.found && it.x >= s.x1 * TILE - TILE && it.x <= (s.x2 + 2) * TILE)) continue; // chhupe kamre ke andar
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2 + Math.sin(frame * 0.08 + it.x) * 3;
    if (it.kind === 'o2') {
      ctx.fillStyle = 'rgba(128,216,255,0.3)'; ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0f7fa'; rr(cx - 8, cy - 12, 16, 24, 6); ctx.fill(); ctx.fillStyle = '#0288d1'; ctx.fillRect(cx - 4, cy - 16, 8, 5);
      text('O₂', cx, cy + 1, 11, '#01579b');
    } else if (it.kind === 'orb') {
      ctx.fillStyle = 'rgba(206,147,216,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.fill(); text('⏳', cx, cy + 1, 22, '#fff');
    } else if (it.kind === 'part') {
      ctx.fillStyle = 'rgba(128,216,255,0.4)'; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill(); drawSuitIcon(cx, cy, 0.7);
    } else if (it.kind === 'gubbu') {
      ctx.fillStyle = 'rgba(185,246,202,0.4)'; ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(cx, cy + 16); ctx.scale(0.9, 0.9); drawHero(0, 0, 1, 0, { kind: 'gubbu' }); ctx.restore();
    }
  }
  if (curDef.tide) { // lava jwaar
    const ty = tideTop();
    if (ty < ROWS * TILE) {
      const g = ctx.createLinearGradient(0, ty, 0, ROWS * TILE); g.addColorStop(0, '#ffab00'); g.addColorStop(0.15, '#ff3d00'); g.addColorStop(1, '#8c1d00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, ROWS * TILE);
      for (let x = x0; x <= x1; x += 16) ctx.lineTo(x, ty + Math.sin(x * 0.05 + frame * 0.12) * 4);
      ctx.lineTo(x1, ROWS * TILE); ctx.closePath(); ctx.fill();
    }
  } else if (curDef.theme === 'volcano') { // khaddon mein lava
    for (let tx = Math.max(0, Math.floor(x0 / TILE)); tx < Math.min(level.w, x1 / TILE); tx++) if (!isSolid(tx, 16)) {
      ctx.fillStyle = '#ff3d00'; ctx.fillRect(tx * TILE, 16 * TILE + 6 + Math.sin(tx + frame * 0.1) * 3, TILE, TILE);
      ctx.fillStyle = '#ffab00'; ctx.fillRect(tx * TILE, 16 * TILE + 6 + Math.sin(tx + frame * 0.1) * 3, TILE, 4);
    }
  }
}
{ const base = drawItems; drawItems = function () { base(); drawWorldBits(); }; }
function drawSuitIcon(cx, cy, s = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = '#eceff1'; rr(-14, -2, 28, 26, 8); ctx.fill(); ctx.fillStyle = '#ff7043'; ctx.fillRect(-14, 8, 28, 4);
  ctx.fillStyle = '#eceff1'; ctx.beginPath(); ctx.arc(0, -10, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.ellipse(0, -10, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-4, -13, 3, 2, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// saans / oxygen ki patti, space helmet, jetpack
{ const base = drawPlayer; drawPlayer = function () {
  base();
  if (!curDef || !curDef.X) return;
  for (const p of players) if (!p.dying) {
    if (curDef.o2 && p.ch !== 'robot' && p.ch !== 'gubbu' && !(typeof spaceSuit === 'function' && spaceSuit(p.ch))) { ctx.strokeStyle = 'rgba(179,229,252,0.8)'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(179,229,252,0.15)'; ctx.beginPath(); ctx.arc(p.x + p.w / 2 + p.facing * 2, p.y + 8, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    const mx = AIRMAX();
    if (p.air !== undefined && p.air < mx - 5 && (curDef.o2 || level.water)) {
      const k = p.air / mx, x = p.x - 6, y = p.y - 18;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(x - 2, y - 2, 38, 9, 4); ctx.fill();
      ctx.fillStyle = k > 0.35 ? '#4fc3f7' : frame % 20 < 10 ? '#ff5252' : '#ff8a80'; ctx.fillRect(x, y, 34 * k, 5);
      text(curDef.o2 ? 'O₂' : '🫧', x - 10, y + 2, 10, '#e1f5fe');
    }
  }
}; }
// naye udte dushman (har world ka apna)
function drawSkin(e) {
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2, a = e.anim;
  ctx.save(); ctx.translate(cx, cy);
  if (e.dead) { if (e.flip) ctx.scale(1, -1); else ctx.scale(1.3, 0.4); }
  const eyes = (y, col = '#fff', pup = '#222') => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-4, y, 3, 0, Math.PI * 2); ctx.arc(4, y, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = pup; ctx.beginPath(); ctx.arc(-4, y + 0.5, 1.4, 0, Math.PI * 2); ctx.arc(4, y + 0.5, 1.4, 0, Math.PI * 2); ctx.fill(); };
  if (e.skin === 'jelly') {
    ctx.fillStyle = 'rgba(244,143,177,0.85)'; ctx.beginPath(); ctx.arc(0, -2, 13, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(244,143,177,0.8)'; ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 5, -2); ctx.quadraticCurveTo(i * 5 + Math.sin(a + i) * 4, 8, i * 5, 16); ctx.stroke(); }
    eyes(-6);
  } else if (e.skin === 'drone') {
    ctx.fillStyle = '#546e7a'; rr(-12, -6, 24, 12, 4); ctx.fill(); ctx.fillStyle = '#00e5ff'; ctx.fillRect(-7, -2, 14, 4);
    ctx.fillStyle = '#b0bec5'; const sp = Math.abs(Math.sin(a * 3)) * 9; ctx.fillRect(-14 - sp / 2, -11, sp + 4, 2); ctx.fillRect(10 - sp / 2, -11, sp + 4, 2);
    ctx.fillRect(-12, -10, 2, 4); ctx.fillRect(10, -10, 2, 4); ctx.fillStyle = '#ff1744'; ctx.fillRect(-2, 6, 4, 3);
  } else if (e.skin === 'spirit') {
    const f = Math.sin(a * 2) * 3;
    ctx.fillStyle = '#ff6d00'; ctx.beginPath(); ctx.moveTo(-12, 6); ctx.quadraticCurveTo(-14, -8, 0, -16 - f); ctx.quadraticCurveTo(14, -8, 12, 6); ctx.quadraticCurveTo(0, 12, -12, 6); ctx.fill();
    ctx.fillStyle = '#ffd740'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); eyes(-1, '#fff', '#bf360c');
  } else if (e.skin === 'ufo') {
    ctx.fillStyle = 'rgba(178,235,242,0.8)'; ctx.beginPath(); ctx.arc(0, -3, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#76ff03'; ctx.beginPath(); ctx.arc(0, -3, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#90a4ae'; ctx.beginPath(); ctx.ellipse(0, 1, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = -1; i <= 1; i++) { ctx.fillStyle = (Math.floor(a) + i) % 2 ? '#ffeb3b' : '#ff4081'; ctx.beginPath(); ctx.arc(i * 7, 2, 1.8, 0, Math.PI * 2); ctx.fill(); }
  } else if (e.skin === 'clock') {
    ctx.fillStyle = '#7e57c2'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 8, -2); ctx.lineTo(sd * 20, -8 - Math.sin(a * 2) * 6); ctx.lineTo(sd * 16, 3); ctx.fill(); }
    ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#4e342e'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); ctx.moveTo(0, 0); ctx.lineTo(0, -5); ctx.stroke();
  } else { // shadow
    ctx.fillStyle = 'rgba(30,10,50,0.9)'; ctx.beginPath(); ctx.moveTo(-13, 8); ctx.quadraticCurveTo(-14, -12, 0, -13); ctx.quadraticCurveTo(14, -12, 13, 8);
    for (let i = 0; i < 4; i++) ctx.lineTo(13 - i * 8.6 - 4.3, 4 + Math.sin(a * 2 + i) * 3), ctx.lineTo(13 - (i + 1) * 8.6, 8);
    ctx.fill(); ctx.fillStyle = '#e040fb'; ctx.beginPath(); ctx.arc(-4, -3, 2.4, 0, Math.PI * 2); ctx.arc(4, -3, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
{ const base = drawEnemies; drawEnemies = function () {
  const sk = enemies.filter(e => e.skin && e.active);
  for (const e of sk) e.active = false;
  try { base(); } finally { for (const e of sk) e.active = true; }
  for (const e of sk) drawSkin(e);
}; }
// andhera (Kaalu ki syahi), dheema samay, lava chetavni - screen par
{ const base = render; render = function () {
  base();
  if (state !== 'playing' && state !== 'ready') return;
  if (inkT > 0 && player) {
    const k = Math.min(1, inkT / 30), px = player.x + player.w / 2 - cam.x, py = player.y + player.h / 2;
    const g = ctx.createRadialGradient(px, py, 70, px, py, 190); g.addColorStop(0, 'rgba(10,0,25,0)'); g.addColorStop(1, `rgba(10,0,25,${0.93 * k})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (slowP > 0 || slowW > 0) { ctx.fillStyle = `rgba(171,71,188,${slowP > 0 ? 0.16 : 0.08})`; ctx.fillRect(0, 0, W, H); text('⏳', W - 30, 100, 26, '#fff'); }
  if (curDef && curDef.tide) { const c = wObj.t % 380; if (c >= 170 && c < 230 && frame % 20 < 12) text(L2('⚠ LAVA!', '⚠ LAVA!'), W / 2, 110, 30, '#ff6e40'); }
}; }

// ---------- 6 naye BOSS (Baadal Raja jaisa: upar se hamla, phir neeche baith ke thakta hai - tab sar pe koodo!) ----------
const GB = {
  octo:   { w: 112, h: 92, name: ['KAALU OCTOPUS', 'INKY THE OCTOPUS'], intro: ['KAALU OCTOPUS jaag gaya!', 'INKY THE OCTOPUS WAKES UP!'],
            hint: ['Syahi ke gole se bacho. Jab neeche baith ke haanpe, sar pe koodo', 'Dodge the ink blobs. When he sinks down panting, stomp his head'], down: ['Kaalu bhaag gaya! Toran dwar khul gaya!', 'Inky swam away! The gate is open!'] },
  robo:   { w: 96, h: 104, name: ['ROBO-RAJA', 'ROBO KING'], intro: ['ROBO-RAJA chalu ho gaya!', 'ROBO KING POWERS UP!'],
            hint: ['Haath se missile aur laser maarta hai. Garam hokar ruke (dhuan nikle) to sar pe koodo', 'He fires missiles and lasers from his hand. When he overheats (smoke), stomp his head'], down: ['Robo-Raja band ho gaya! Toran dwar khul gaya!', 'Robo King shut down! The gate is open!'] },
  dragon: { w: 130, h: 86, name: ['AGNI DRAGON', 'FIRE DRAGON'], intro: ['AGNI DRAGON aa gaya!', 'THE FIRE DRAGON IS HERE!'],
            hint: ['Munh se aag phoonkta hai, side mein bhaago. Zameen par thake to sar pe koodo', 'He breathes fire, run sideways. When he lands tired, stomp his head'], down: ['Dragon ki aag bujh gayi! Toran dwar khul gaya!', 'The dragon\'s fire is out! The gate is open!'] },
  ufo:    { w: 140, h: 70, name: ['UFO-RAJA', 'UFO KING'], intro: ['UFO-RAJA utar aaya!', 'THE UFO KING LANDS!'],
            hint: ['Neeli roshni = kheenchne wali kiran, hat jao! Utre to upar koodo', 'Blue light = tractor beam, move! When it lands, stomp on top'], down: ['UFO-Raja ghar bhaag gaya! Toran dwar khul gaya!', 'The UFO King flew home! The gate is open!'] },
  ghadi:  { w: 104, h: 104, name: ['JAADUGAR GHADI', 'WIZARD CLOCK'], intro: ['JAADUGAR GHADI ne samay roka!', 'THE WIZARD CLOCK STOPS TIME!'],
            hint: ['Suiyon se bacho, jaadu se sab dheema hoga. Neeche aaye to sar pe koodo', 'Dodge the clock hands, magic slows you. When it lands, stomp it'], down: ['Ghadi ka jaadu toota! Toran dwar khul gaya!', 'The clock\'s magic broke! The gate is open!'] },
  saya:   { w: 120, h: 110, name: ['ANDHERA SAYA', 'THE DARK SHADOW'], intro: ['ANDHERA SAYA - aakhri ladai!', 'THE DARK SHADOW - FINAL BATTLE!'],
            hint: ['3 roop: syahi, laser, aag. Har baar neeche aaye to sar pe koodo', '3 forms: ink, laser, fire. Each time it lands, stomp its head'], down: ['Andhera Saya mit gaya! Crystal bach gaya!', 'The Dark Shadow is gone! The Crystal is safe!'] },
};
for (const k in GB) {
  const g = GB[k];
  STR.hi[k + 'Name'] = g.name[0]; STR.en[k + 'Name'] = g.name[1];
  STR.hi[k + 'Intro'] = g.intro[0]; STR.en[k + 'Intro'] = g.intro[1];
  STR.hi[k + 'Hint'] = n => `${g.hint[0]} - ${n} baar!`; STR.en[k + 'Hint'] = n => `${g.hint[1]} - ${n} times!`;
  STR.hi[k + 'Down'] = g.down[0]; STR.en[k + 'Down'] = g.down[1];
}
{ const base = t; t = function (key, ...args) {
  if (boss && GB[boss.kind] && /^boss[A-Z]/.test(key)) { const k = boss.kind + key.slice(4); if (STR.en[k] !== undefined) return base(k, ...args); }
  return base(key, ...args);
}; }
{ const base = makeBoss; makeBoss = function (kind) {
  if (!GB[kind]) return base(kind);
  const hp = diff().boss + (kind === 'saya' ? 2 : 0), g = GB[kind];
  return { kind, x: 36 * TILE, y: 3 * TILE, w: g.w, h: g.h, vx: 0, vy: 0, hp, maxHp: hp, mode: 'hover', timer: 0, invuln: 0,
    squash: 0, dead: 0, gone: false, face: -1, noPlat: true, noGlow: true, fireHits: 0, flash: 0, gunDmg: 0, atk: 0, phase: 1 };
}; }
const gbForm = b => b.kind !== 'saya' ? b.kind : b.phase === 1 ? 'octo' : b.phase === 2 ? 'robo' : 'dragon';
function gbShoot(b, p, anger) {
  const cx = b.x + b.w / 2, cy = b.y + b.h - 10, form = gbForm(b), tx = p.x + p.w / 2;
  b.atk++;
  const ball = (vx, vy, col, r = 9, g = 0.18) => gshots.push({ x: cx, y: cy, vx, vy, g, r, col, life: 260 });
  if (form === 'octo') {
    const n = 1 + (anger >= 2 ? 1 : 0) + (anger >= 4 ? 1 : 0);
    for (let i = 0; i < n; i++) ball((tx - cx) / 70 + (i - (n - 1) / 2) * 1.6, -3, '#311b92', 10);
    if (b.atk % 3 === 0) { inkT = 170; beep(160, 60, 0.4, 'sawtooth', 0.06); toast(L2('Syahi! Andhera ho gaya', 'Ink! It\'s dark'), '#b39ddb'); }
  } else if (form === 'robo') {
    gshots.push({ beam: 'h', y: Math.min(14 * TILE + 4, p.y + p.h - 18), h: 18, warn: 55, on: 26 });
    if (b.atk % 2 === 0 && enemies.filter(e => !e.dead).length < 2) { // chhota drone
      enemies.push({ type: 'bat', skin: 'drone', x: cx, y: b.y + b.h, w: 26, h: 18, ox: cx, oy: 9 * TILE, range: 140, vx: -1.3, speed: 1.3, vy: 0, t: 0, active: true, dead: 0, anim: 0 });
    }
  } else if (form === 'dragon') {
    const n = 2 + Math.min(2, Math.floor(anger / 2));
    for (let i = 0; i < n; i++) ball((tx - cx) / 60 + (i - (n - 1) / 2) * 2.2, -4 - i % 2, '#ff6d00', 9, 0.22);
    beep(120, 300, 0.3, 'sawtooth', 0.06);
  } else if (form === 'ufo') {
    gshots.push({ beam: 'v', x: tx - 26, w: 52, warn: 50, on: 34 });
    if (anger >= 3) gshots.push({ beam: 'v', x: tx - 26 + (Math.random() < 0.5 ? -150 : 150), w: 52, warn: 60, on: 30 });
  } else if (form === 'ghadi') {
    for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i - 2) * 0.38; gshots.push({ x: cx, y: cy, vx: Math.cos(a) * 3.4, vy: Math.sin(a) * 3.4, g: 0, r: 7, col: '#ffb300', life: 200, hand: true }); }
    if (b.atk % 3 === 0) { slowP = 160; beep(900, 200, 0.5, 'sine', 0.06); toast(L2('Tik-tik... sab dheema!', 'Tick-tock... everything slows!'), '#e1bee7'); }
  }
  if (b.kind === 'saya' && b.phase === 3 && b.atk % 2 === 0) gshots.push({ beam: 'v', x: tx - 26, w: 52, warn: 55, on: 30 });
}
function gshotsTick() {
  if (!gshots.length) return;
  const live = players.filter(p => !p.dying);
  for (const s of gshots) {
    if (s.beam) {
      if (s.warn > 0) { s.warn--; continue; }
      if (--s.on <= 0) { s.gone = true; continue; }
      const box = s.beam === 'h' ? { x: (ARENA_LEFT + 1) * TILE, y: s.y, w: level.w * TILE, h: s.h } : { x: s.x, y: 0, w: s.w, h: 15 * TILE };
      for (const p of live) if (overlap(p, box)) hurtPlayer(p);
      continue;
    }
    s.life--; s.vy += s.g; s.x += s.vx; s.y += s.vy;
    if (s.y > 15 * TILE - s.r || s.life <= 0) { s.gone = true; puff(s.x, 15 * TILE - 4, 4, s.col === '#311b92' ? 'rgba(49,27,146,0.8)' : 'rgba(255,171,0,0.9)'); continue; }
    for (const p of live) if (overlap(p, { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 })) { hurtPlayer(p); s.gone = true; break; }
  }
  gshots = gshots.filter(s => !s.gone);
}
function gbMove(b, p) {
  const anger = b.maxHp - b.hp, floorY = 15 * TILE - b.h + 6;
  const minX = (ARENA_LEFT + 1) * TILE, maxX = level.w * TILE - TILE - b.w;
  const hoverY = 2.6 * TILE + Math.sin(frame * 0.045) * 12;
  if (b.kind === 'saya' && typeof sayaDaur === 'function') sayaDaur(b); else if (b.kind === 'saya') { const ph = b.hp > b.maxHp * 2 / 3 ? 1 : b.hp > b.maxHp / 3 ? 2 : 3; if (ph !== b.phase) { b.phase = ph; shake = 12; toast(L2(`Saya ka roop ${ph}!`, `Shadow form ${ph}!`), '#ea80fc'); } }
  if (b.mode === 'hover') {
    const target = Math.max(minX, Math.min(maxX, p.x + p.w / 2 - b.w / 2));
    const spd = 1.3 + anger * 0.22;
    b.x += Math.max(-spd, Math.min(spd, (target - b.x) * 0.04));
    b.y += (hoverY - b.y) * 0.08;
    b.face = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1;
    b.timer++;
    const every = Math.max(56, 105 - anger * 9);
    if (bossIntro === 0 && b.timer % every === 45) gbShoot(b, p, anger);
    if (bossIntro === 0 && b.timer > Math.max(170, 280 - anger * 18)) { b.mode = 'wind'; b.timer = 0; beep(200, 90, 0.5, 'sawtooth', 0.06); }
  } else if (b.mode === 'wind') {
    b.timer++; b.x += Math.sin(frame * 1.5) * 1.6;
    if (b.timer > 44 - anger * 3) { b.mode = 'sink'; b.timer = 0; }
  } else if (b.mode === 'sink') {
    b.y += 4.5 + anger * 0.3;
    if (b.y >= floorY) {
      b.y = floorY; b.mode = 'stun'; b.timer = 0; b.squash = 14; shake = 10; buzz(80); beep(90, 40, 0.35, 'sawtooth', 0.1);
      for (let i = 0; i < 14; i++) particles.push({ x: b.x + Math.random() * b.w, y: b.y + b.h - 6, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 3, life: 30, color: '#b0bec5' });
    }
  } else if (b.mode === 'stun') {
    b.timer++;
    if (b.timer > Math.max(85, 145 - anger * 8) || b.invuln > 60) { b.mode = 'rise'; b.timer = 0; }
  } else if (b.mode === 'rise') {
    b.y -= 2.7 + anger * 0.2;
    if (b.y <= hoverY) { b.mode = 'hover'; b.timer = 0; }
  }
}
{ const base = updateBoss; updateBoss = function () {
  const b = boss;
  if (!b || !GB[b.kind] || !bossStarted || b.gone) return base();
  if (bossIntro > 0) bossIntro--;
  if (b.dead) {
    b.dead++; b.y += 0.6; gshots = []; inkT = 0; slowP = 0;
    if (b.dead % 3 === 0) particles.push({ x: b.x + Math.random() * b.w, y: b.y + Math.random() * b.h, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5, life: 40, color: ['#ffffff', '#ffd54f', '#ea80fc'][b.dead % 3] });
    if (b.dead === 100) { b.gone = true; shake = 14; portal = { x: 34 * TILE, y: 13 * TILE, w: 32, h: 64 }; SFX.clear(); unlock(b.kind); }
    return;
  }
  if (b.invuln > 0) b.invuln--;
  if (b.squash > 0) b.squash--;
  gbMove(b, nearestPlayer(b.x + b.w / 2));
  bossContact(b);
}; }
function drawGBBody(b, hurt) {
  const form = gbForm(b), anger = b.maxHp - b.hp, stun = b.mode === 'stun', wind = b.mode === 'wind', f = frame;
  const H_ = b.h;
  const eyesAt = (y, dx, col = '#fff', pup = '#263238', r = 7) => {
    if (stun) { ctx.strokeStyle = '#263238'; ctx.lineWidth = 3; for (const ex of [-dx, dx]) { ctx.beginPath(); ctx.moveTo(ex - 5, y - 5); ctx.lineTo(ex + 5, y + 5); ctx.moveTo(ex + 5, y - 5); ctx.lineTo(ex - 5, y + 5); ctx.stroke(); } return; }
    for (const ex of [-dx, dx]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ex, y, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = wind ? '#d50000' : pup; ctx.beginPath(); ctx.arc(ex + 2 * b.face, y + 1, r * 0.45, 0, Math.PI * 2); ctx.fill(); }
  };
  if (b.kind === 'saya') { ctx.shadowColor = '#e040fb'; ctx.shadowBlur = 24; }
  if (form === 'octo') {
    const col = hurt ? '#fff' : b.kind === 'saya' ? '#2a0845' : '#5e35b1', dk = hurt ? '#fff' : b.kind === 'saya' ? '#14001f' : '#4527a0';
    ctx.fillStyle = dk;
    for (let i = 0; i < 8; i++) { const x = -48 + i * 13.7; ctx.beginPath(); ctx.moveTo(x - 6, -30); ctx.quadraticCurveTo(x + Math.sin(f * 0.1 + i) * 10, -12, x + Math.sin(f * 0.12 + i) * 6, 0); ctx.lineTo(x + 6, -30); ctx.fill(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -56, 50, 38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-18, -74, 14, 8, -0.4, 0, Math.PI * 2); ctx.fill();
    eyesAt(-54, 17, '#fff', '#1a0033', 10);
  } else if (form === 'robo') {
    ctx.fillStyle = hurt ? '#fff' : b.kind === 'saya' ? '#311b46' : '#78909c'; rr(-42, -78, 84, 70, 10); ctx.fill();
    ctx.fillStyle = hurt ? '#fff' : '#455a64'; rr(-30, -104, 60, 30, 8); ctx.fill(); ctx.fillRect(-24, -8, 14, 10); ctx.fillRect(10, -8, 14, 10);
    ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.moveTo(-18, -104); ctx.lineTo(-12, -116); ctx.lineTo(-4, -106); ctx.lineTo(4, -118); ctx.lineTo(12, -106); ctx.lineTo(20, -116); ctx.lineTo(24, -104); ctx.fill();
    ctx.fillStyle = stun ? '#455a64' : wind || frame % 30 < 15 ? '#ff1744' : '#ff8a80'; rr(-22, -96, 44, 12, 6); ctx.fill();
    ctx.fillStyle = '#00e5ff'; for (let i = 0; i < 3; i++) ctx.fillRect(-24 + i * 18, -50, 12, 6);
    ctx.fillStyle = '#90a4ae'; ctx.fillRect(-52, -70 + Math.sin(f * 0.1) * 6, 10, 34); ctx.fillRect(42, -70 - Math.sin(f * 0.1) * 6, 10, 34);
  } else if (form === 'dragon') {
    const col = hurt ? '#fff' : b.kind === 'saya' ? '#4a0d2b' : '#d84315', bel = hurt ? '#fff' : '#ffb74d', wing = Math.sin(f * 0.15) * 0.5;
    ctx.fillStyle = hurt ? '#fff' : b.kind === 'saya' ? '#2a0845' : '#bf360c';
    for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 18, -60); ctx.rotate(sd * (0.4 + wing)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sd * 60, -30); ctx.lineTo(sd * 50, 0); ctx.lineTo(sd * 40, 10); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -36, 46, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = bel; ctx.beginPath(); ctx.ellipse(0, -28, 28, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.scale(b.face, 1); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(44, -62, 24, 18, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3e0'; ctx.beginPath(); ctx.moveTo(34, -78); ctx.lineTo(30, -94); ctx.lineTo(42, -80); ctx.moveTo(48, -78); ctx.lineTo(50, -94); ctx.lineTo(56, -78); ctx.fill();
    if (!stun) { ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(50, -66, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(49, -70, 2, 8); }
    else { ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(46, -70); ctx.lineTo(54, -62); ctx.moveTo(54, -70); ctx.lineTo(46, -62); ctx.stroke(); }
    if (wind) drawFlame(70, -58, 7);
    ctx.restore();
  } else if (form === 'ufo') {
    ctx.fillStyle = 'rgba(178,235,242,0.85)'; ctx.beginPath(); ctx.arc(0, -40, 32, Math.PI, 0); ctx.fill();
    ctx.fillStyle = hurt ? '#fff' : '#76ff03'; ctx.beginPath(); ctx.ellipse(0, -46, 16, 18, 0, 0, Math.PI * 2); ctx.fill();
    eyesAt(-50, 7, '#000', '#76ff03', 5);
    ctx.fillStyle = hurt ? '#fff' : '#90a4ae'; ctx.beginPath(); ctx.ellipse(0, -26, 70, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#607d8b'; ctx.beginPath(); ctx.ellipse(0, -18, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 7; i++) { ctx.fillStyle = (Math.floor(f / 8) + i) % 2 ? '#ffeb3b' : '#ff4081'; ctx.beginPath(); ctx.arc(-54 + i * 18, -26, 4, 0, Math.PI * 2); ctx.fill(); }
  } else if (form === 'ghadi') {
    ctx.fillStyle = hurt ? '#fff' : '#5e35b1'; ctx.beginPath(); ctx.moveTo(-34, -84); ctx.lineTo(4, -134); ctx.lineTo(36, -84); ctx.fill();
    ctx.fillStyle = '#ffeb3b'; drawStar(4, -104, 6, '#ffeb3b');
    ctx.fillStyle = hurt ? '#fff' : '#fff8e1'; ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -46, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6d4c41'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.fillRect(Math.cos(a) * 34 - 2, -46 + Math.sin(a) * 34 - 2, 4, 4); }
    ctx.strokeStyle = '#3e2723'; ctx.lineWidth = 4; const a1 = f * (wind ? 0.3 : 0.05), a2 = f * 0.008;
    ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(Math.cos(a1) * 30, -46 + Math.sin(a1) * 30); ctx.moveTo(0, -46); ctx.lineTo(Math.cos(a2) * 20, -46 + Math.sin(a2) * 20); ctx.stroke();
    eyesAt(-62, 14, '#fff', '#4a148c', 6);
    ctx.fillStyle = '#ffb300'; ctx.fillRect(-30, -6, 10, 6); ctx.fillRect(20, -6, 10, 6);
  }
  ctx.shadowBlur = 0;
  if (stun) for (let i = 0; i < 3; i++) { const a = frame * 0.12 + i * 2.1; drawStar(Math.cos(a) * 34, -H_ - 14 + Math.sin(a) * 6, 7, '#ffeb3b'); }
  if (b.kind === 'saya') { ctx.fillStyle = 'rgba(234,128,252,0.8)'; for (let i = 0; i < b.phase; i++) drawStar(-16 + i * 16, -H_ - 30, 5, '#ea80fc'); }
}
{ const base = drawBoss; drawBoss = function () {
  const b = boss;
  if (b && GB[b.kind] && !b.gone) {
    let sx = 1, sy = 1;
    if (b.squash > 0) { const k = Math.sin((b.squash / 14) * Math.PI) * 0.2; sx = 1 + k; sy = 1 - k; } else sy = 1 + Math.sin(frame * 0.08) * 0.03;
    ctx.save();
    if (b.dead) { const k = Math.min(1, b.dead / 100); sx *= 1 + k * 0.5; sy *= 1 - k * 0.5; ctx.globalAlpha = 1 - k * 0.8; }
    ctx.translate(b.x + b.w / 2, b.y + b.h); ctx.scale(sx, sy);
    if (b.flash > 0) b.flash--;
    drawGBBody(b, (b.invuln > 0 && Math.floor(b.invuln / 4) % 2 === 0) || b.flash > 3);
    ctx.restore();
  } else base();
  // boss ke hamle
  for (const s of gshots) {
    if (s.beam === 'h') {
      const x0 = (ARENA_LEFT + 1) * TILE, wdt = level.w * TILE - x0;
      if (s.warn > 0) { if (frame % 8 < 5) { ctx.fillStyle = 'rgba(255,23,68,0.45)'; ctx.fillRect(x0, s.y + s.h / 2 - 1, wdt, 3); } }
      else { ctx.fillStyle = 'rgba(255,23,68,0.4)'; ctx.fillRect(x0, s.y - 4, wdt, s.h + 8); ctx.fillStyle = '#ff1744'; ctx.fillRect(x0, s.y + 2, wdt, s.h - 4); ctx.fillStyle = '#ffebee'; ctx.fillRect(x0, s.y + s.h / 2 - 2, wdt, 4); }
    } else if (s.beam === 'v') {
      if (s.warn > 0) { ctx.fillStyle = `rgba(128,216,255,${frame % 8 < 5 ? 0.3 : 0.12})`; ctx.fillRect(s.x, 0, s.w, 15 * TILE); }
      else { const g = ctx.createLinearGradient(s.x, 0, s.x + s.w, 0); g.addColorStop(0, 'rgba(128,216,255,0.2)'); g.addColorStop(0.5, 'rgba(224,247,250,0.95)'); g.addColorStop(1, 'rgba(128,216,255,0.2)'); ctx.fillStyle = g; ctx.fillRect(s.x, 0, s.w, 15 * TILE); }
    } else if (s.hand) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx)); ctx.fillStyle = '#3e2723'; ctx.fillRect(-12, -2, 20, 4); ctx.fillStyle = s.col; ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(16, 0); ctx.lineTo(8, 6); ctx.fill(); ctx.restore();
    } else if (typeof gfxBossShot === 'function' && gfxBossShot(s.x, s.y, s.r * 4.4, Math.atan2(s.vy, s.vx))) {
      // tasveer wali boss ki goli (dushman.js)
    } else {
      ctx.fillStyle = s.col === '#311b92' ? 'rgba(49,27,146,0.35)' : 'rgba(255,152,0,0.35)'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s.col; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(s.x - 3, s.y - 3, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}; }

// ---------- kahani: har world ke baad crystal ka tukda ----------
Object.assign(STR.hi, {
  stW4: 'Par ye kya! ANDHERA SAYA ne Crystal ke 6 tukde kar diye\naur duniya ke 6 kone mein bikher diye. Chalo dhoondhne!',
  stW5: 'Pehla tukda mila! Kaalu ki syahi ke peeche chamak raha tha.\nAgla tukda NEON SHEHAR ki oonchi imaraton mein hai.',
  stW6: 'Doosra tukda! Robo-Raja ke tower mein tha.\nAb JWALAMUKHI DWEEP - aag aur lava ka desh.',
  stW7: 'Teesra tukda! Dragon ki gufa se nikla.\nAgla tukda ANTARIKSH mein hai - Space Suit pehen ke chalo!',
  stW8: 'Chautha tukda! Ufo-Raja ke jahaz mein tha.\nAb ULTA MAHAL - jahan gravity bhi ulti chalti hai.',
  stW9: 'Paanchva tukda! Jaadugar Ghadi ke andar.\nAakhri tukda CRYSTAL KE DIL mein hai - Andhera Saya wahin hai!',
  stEnd1: 'Andhera Saya mit gaya! Crystal ke saare 6 tukde jud gaye\naur duniya pehle se bhi zyada chamak uthi!',
  stEnd2: 'Tikku aur uske dost ghar laute - ab har world mein\nroshni hai. Shabaash, Crystal ke rakhwale!',
  suitTitle: '🚀 SPACE SUIT', suitNeed: 'Antariksh mein saans lene ke liye Space Suit chahiye!',
});
Object.assign(STR.en, {
  stW4: 'But wait! THE DARK SHADOW broke the Crystal into 6 pieces\nand scattered them across the world. Let\'s find them!',
  stW5: 'First piece found! It glowed behind Inky\'s ink.\nThe next piece is in the tall towers of NEON CITY.',
  stW6: 'Second piece! It was in the Robo King\'s tower.\nNow VOLCANO ISLE - a land of fire and lava.',
  stW7: 'Third piece! Out of the dragon\'s cave.\nThe next piece is in OUTER SPACE - wear the Space Suit!',
  stW8: 'Fourth piece! It was on the UFO King\'s ship.\nNow the UPSIDE PALACE - where even gravity flips.',
  stW9: 'Fifth piece! Inside the Wizard Clock.\nThe last piece is in the CRYSTAL HEART - the Dark Shadow waits there!',
  stEnd1: 'The Dark Shadow is gone! All 6 Crystal pieces join\nand the world shines brighter than ever!',
  stEnd2: 'Tikku and friends head home - every world is bright\nagain. Well done, Guardian of the Crystal!',
  suitTitle: '🚀 SPACE SUIT', suitNeed: 'You need a Space Suit to breathe in Outer Space!',
});
const W_INTRO = { 4: [{ th: 'night', scene: 'gone', key: 'stW4' }], 5: [{ th: 'deepsea', scene: 'piece', key: 'stW5' }], 6: [{ th: 'neon', scene: 'piece', key: 'stW6' }],
  7: [{ th: 'volcano', scene: 'piece', key: 'stW7' }], 8: [{ th: 'space', scene: 'piece', key: 'stW8' }], 9: [{ th: 'ulta', scene: 'piece', key: 'stW9' }] };
const ENDING9 = [{ th: 'crystal', scene: 'home', key: 'stEnd1' }, { th: 'day', scene: 'party', key: 'stEnd2' }];
const storySeen = w => (P().wstory || {})[w];
const markStory = w => { P().wstory = P().wstory || {}; P().wstory[w] = 1; persist(); };
{ const base = afterClear; afterClear = function () {
  const i = levelIndex, adv = gameMode === 'adv' || gameMode === 'duo';
  const wn = i === NW - 1 ? 3 : i >= NW && (i - NW) % 8 === 7 ? worldOf(i) : 0;
  if (!adv || !wn) return base();
  track('world-' + (i + 1) + '-clear', 'World ' + (i + 1) + ' paar kiya'); saveHighScore();
  checkpoint = null; levelDeaths = 0;
  if (save.set.diff === 2) unlock('hard');
  const keep = { leaf: player.leaf, fire: player.fire, wing: player.wing, shield: player.shield };
  if (wn === 9) { // poora game khatam!
    winWorld = 3; track('win9', 'World 9 jeeta - poora game');
    startStory(ENDING9, () => { state = 'win'; stateTimer = 0; endRun('adv', true); });
    return;
  }
  if (wn === 3) unlock('w3');
  const next = wn + 1, pages = (wn === 3 ? ENDING3 : []).concat(W_INTRO[next]);
  markStory(next);
  startStory(pages, () => {
    levelIndex = i + 1;
    if (next === 7 && !hasSuit()) { mapSel = i + 1; menuSel = 0; goState('suit'); return; }
    loadLevel(levelIndex, keep); state = 'ready'; stateTimer = 0;
  });
}; }
{ const base = startFrom; startFrom = function (i) {
  if (W7_LV(i) && !hasSuit()) { mapSel = i; menuSel = 0; SFX.bump(); goState('suit'); return; }
  base(i);
  const w = worldOf(i);
  if (w >= 4 && i === wsIdx(w) && gameMode === 'adv' && !storySeen(w)) { markStory(w); startStory(W_INTRO[w], () => { state = 'ready'; stateTimer = 0; }); }
}; }

// ---------- Space Suit screen ----------
function suitItems() {
  return [
    { label: () => P().suit ? L2('✔ Space Suit tumhara hai - ▶ KHELO', '✔ You own the Space Suit - ▶ PLAY') : L2('🪙 20 mein Space Suit lo', 'Get the Space Suit for 🪙 20'),
      act: () => { if (!hasSuit()) { if (!pay(20, 'suit')) return; P().suit = 1; persist(); toast(L2('🚀 Space Suit mil gaya!', '🚀 Space Suit is yours!'), '#80d8ff'); }
        startFrom(W7_LV(mapSel) ? mapSel : wsIdx(7)); } },
    { label: () => L2(`🧩 Hisse mile: ${suitParts()}/6`, `🧩 Parts found: ${suitParts()}/6`),
      act: () => { if (hasSuit()) return startFrom(wsIdx(7)); toast(L2('World 4, 5, 6 ke pehle aur teesre level ke chhupe kamre dhoondho', 'Search the secret rooms of levels 1 and 3 in Worlds 4, 5 and 6'), '#ffe082'); } },
    { label: t('back'), act: () => { SFX.tick(); goState('map'); } },
  ];
}
function drawSuit() {
  text(t('suitTitle'), W / 2, 44, 34, '#80d8ff');
  drawSikkeBox(W - 200, 20);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(60, 90, 300, 340, 20); ctx.fill();
  drawSuitIcon(210, 250, 4 + Math.sin(frame * 0.05) * 0.1);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i < suitParts() ? '#4fc3f7' : 'rgba(255,255,255,0.2)'; rr(90 + i * 42, 380, 34, 20, 6); ctx.fill(); }
  text(t('suitNeed'), 640, 110, 17, '#ffe082');
  text(L2('Sirf sikke se ya khud dhoondh ke - free nahi', 'Coins or explore - never free'), 640, 136, 13, '#b0bec5');
  drawMenu(menuItems(), 420, 170, 440, 50, 64, 19);
}
SUB_SCREENS.suit = drawSuit;
MENU_STATES.add('suit');
{ const base = menuItems; menuItems = function () {
  if (state === 'suit') return suitItems();
  const it = base();
  if (state === 'chars' && !save.chars.includes('gubbu')) return it.filter(x => x.ch !== 'gubbu');
  return it;
}; }

// ---------- 👽 Alien GUBBU: chhupa dost-kirdaar (Antariksh ke Laal Grah ke chhupe kamre mein) ----------
CHARS.gubbu = { name: 'Gubbu', price: 0, jump: 1.02, speed: 0.95, glide: true, tough: false };
CHAR_IDS.push('gubbu');
CHAR_LOOK.gubbu = { body: '#76ff03', belly: '#ccff90', leg: '#33691e' };
if (STR.hi.charDesc) STR.hi.charDesc.gubbu = 'Alien dost: hawa mein bahut der tairta hai';
if (STR.en.charDesc) STR.en.charDesc.gubbu = 'Alien friend: floats in the air for ages';
{ const base = drawHero; drawHero = function (cx, by, facing, anim, opts = {}) {
  base(cx, by, facing, anim, opts);
  if (opts.kind !== 'gubbu') return;
  ctx.save(); ctx.translate(cx, by); ctx.scale(facing * (opts.sx || 1), opts.sy || 1);
  ctx.strokeStyle = '#33691e'; ctx.lineWidth = 1.6; // do antenna
  for (const ax of [-2, 6]) { ctx.beginPath(); ctx.moveTo(ax, -30); ctx.lineTo(ax + Math.sin(frame * 0.1 + ax) * 3, -40); ctx.stroke(); ctx.fillStyle = '#ff4081'; ctx.beginPath(); ctx.arc(ax + Math.sin(frame * 0.1 + ax) * 3, -41, 2.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}; }

// ---------- World Map: 3 panne (World 1-3, 4-6, 7-9) ----------
const mapPage = () => mapSel < NW ? 0 : mapSel < wsIdx(7) ? 1 : 2;
const pageNode = i => { const j = i - NW, row = Math.floor(j / 8) % 3, c = j % 8; return { x: 82 + (row === 1 ? 7 - c : c) * 113, y: 122 + row * 108 + Math.sin(c * 1.4) * 6 }; };
function goPage(pg) {
  const first = pg === 0 ? 0 : pg === 1 ? NW : wsIdx(7), maxU = Math.min(save.unlocked, LEVELS.length - 1);
  if (first > maxU) { toast(L2(`World ${pg === 1 ? 4 : 7} abhi band hai - pehle pichhla world jeeto`, `World ${pg === 1 ? 4 : 7} is locked - beat the world before it`), '#ffcc80'); SFX.bump(); return; }
  SFX.tick(); mapSel = pg === 0 ? Math.min(maxU, NW - 1) : Math.min(maxU, first + 23);
}
function drawPageArrows(pg) {
  if (pg > 0) drawButton(pg === 1 ? '◀ W1-3' : '◀ W4-6', 150, 14, 130, 44, false, () => goPage(pg - 1), 17);
  if (pg < 2) drawButton(pg === 0 ? 'W4-6 ▶' : 'W7-9 ▶', W - 280, 14, 130, 44, false, () => goPage(pg + 1), 17);
}
{ const base = drawMap; drawMap = function () {
  const pg = mapPage();
  if (pg === 0) {
    const extra = LEVELS.splice(NW);
    try { base(); } finally { LEVELS.push(...extra); }
    drawPageArrows(0); return;
  }
  cam.x = frame * 0.6;
  if (typeof drawYatraBg === 'function') drawYatraBg(pg); else { drawBackground(THEMES[pg === 1 ? 'deepsea' : 'space'], cam.x); overlay(0.25); }
  const title = gameMode === 'trial' ? t('modeTrial') : gameMode === 'duo' ? t('modeDuo') : t('map');
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(W / 2 - 190, 12, 380, 48, 14); ctx.fill();
  text(title, W / 2, 37, 30, '#ffcc4d');
  drawPageArrows(pg);
  const maxU = Math.min(save.unlocked, LEVELS.length - 1), i0 = pg === 1 ? NW : wsIdx(7), i1 = i0 + 24;
  ctx.save(); ctx.setLineDash([1, 13]); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(198,40,40,0.85)';
  ctx.beginPath(); for (let i = i0; i < i1; i++) { const n = pageNode(i); i === i0 ? ctx.moveTo(n.x, n.y) : ctx.lineTo(n.x, n.y); } ctx.stroke(); ctx.restore();
  for (let r = 0; r < 3; r++) { // world ka naam
    const w = (pg === 1 ? 4 : 7) + r, n = pageNode(i0 + r * 8), open = maxU >= i0 + r * 8;
    const lbl = `${WORLDS[w].emo} WORLD ${w}: ${WORLDS[w].name[lang]}` + (w === 7 && !hasSuit() ? `  🚀🔒 (🪙20 / 🧩${suitParts()}/6)` : '');
    ctx.font = 'bold 14px system-ui, sans-serif'; const tw = ctx.measureText(lbl).width + 24;
    const lx = r === 1 ? Math.min(W - 10 - tw, n.x - tw + 30) : Math.max(10, n.x - 30);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(lx, n.y - 58, tw, 24, 10); ctx.fill();
    text(lbl, lx + 12, n.y - 46, 14, open ? '#ffcc4d' : '#bdbdbd', 'left');
  }
  for (let i = i0; i < i1; i++) {
    const L = LEVELS[i], n = pageNode(i), open = i <= maxU, sel = i === mapSel, r = L.boss ? 26 : 21;
    if (sel) { const g = ctx.createRadialGradient(n.x, n.y, r, n.x, n.y, r + 24); g.addColorStop(0, 'rgba(255,241,118,0.6)'); g.addColorStop(1, 'rgba(255,241,118,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, r + 24, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(n.x, n.y + r - 2, r, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = open ? NODE_COL[L.theme] || '#8bc34a' : '#616161'; ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(n.x - r * 0.3, n.y - r * 0.4, r * 0.45, r * 0.25, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = sel ? 5 : 3; ctx.strokeStyle = sel ? '#fff59d' : L.boss ? '#ff1744' : '#ffffff'; ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.stroke();
    if (open) text(String(i + 1), n.x, n.y + 1, 19, '#fff'); else drawLock(n.x, n.y);
    if (gameMode === 'trial') { if (save.times[i]) text(fmtTime(save.times[i]), n.x, n.y + r + 13, 11, '#e1f5fe'); }
    else for (let k = 0; k < 3; k++) drawStar(n.x - 14 + k * 14, n.y + r + 12, 6, k < (save.stars[i] || 0) ? '#ffd54f' : 'rgba(255,255,255,0.3)');
    if (L.boss) text('BOSS', n.x, n.y + r + 27, 11, '#ff8a80'); else if (L.wk === 4) text('TWIST', n.x, n.y + r + 27, 10, '#80d8ff');
    ui.push({ x: n.x - r - 8, y: n.y - r - 8, w: 2 * r + 16, h: 2 * r + 16, act: () => { if (!open) return toastLocked(); if (mapSel === i) startFrom(i); else { mapSel = i; SFX.tick(); } } });
  }
  const n = pageNode(mapSel), hop = Math.abs(Math.sin(frame * 0.1)) * 10;
  ctx.save(); ctx.translate(n.x, n.y - (LEVELS[mapSel].boss ? 26 : 21) - 2 - hop); ctx.scale(1.3, 1.3); drawHero(0, 0, 1, 0, { kind: save.char, scarf: scarfCol() }); ctx.restore();
  const L = LEVELS[mapSel];
  ctx.fillStyle = 'rgba(10,12,30,0.72)'; rr(220, 404, 520, 56, 14); ctx.fill();
  text(`WORLD ${mapSel + 1}  -  ${L.name}`, W / 2, 424, 22, '#fff');
  const sub = gameMode === 'trial' ? `${t('best')}: ${save.times[mapSel] ? fmtTime(save.times[mapSel]) : '--'}` : `${t('sDiff')}: ${t('diffs')[save.set.diff]}`;
  text(sub, W / 2, 447, 14, '#ffe082');
  drawButton(t('back'), 20, 480, 170, 44, false, mapBack, 18);
  drawButton(t('play'), W / 2 - 110, 474, 220, 52, true, () => { SFX.tick(); startFrom(mapSel); }, 22);
  if (!drawMapBoosts() && !touchMode) text(t('mapHint'), W - 20, 502, 13, '#fff', 'right');
}; }

// =====================================================
//  v30: Mega Pack, Drone upgrade, savaari skins, ULTI GRAVITY (chhat par chalna),
//  version number (Settings) aur "Kya naya hai" popup
// =====================================================
const GAME_VER = '3.1';
if (!Array.isArray(P().vskins)) P().vskins = [];
if (!P().vskin || typeof P().vskin !== 'object') P().vskin = {};

// ---------- 🎁 Mega Pack (sab bomb ek saath, sasta) ----------
const MEGA_PRICE = 30, MEGA = { grenade: 2, freeze: 2, chipku: 1, blackhole: 1 }; // alag-alag = 🪙 43
// ---------- 🛸 Drone upgrade ----------
const DRONE_UPG = { 2: 10, 3: 20 };
const droneLv = () => Math.min(3, P().droneLv || 1);
const DRONE_STAT = { 1: { dmg: 0.5, cd: 110, pull: 130, n: 1 }, 2: { dmg: 1, cd: 80, pull: 180, n: 1 }, 3: { dmg: 1, cd: 60, pull: 230, n: 2 } };
droneTick = function () {
  const p = player;
  if (!(weaponsOK() && P().drone && p && p.ch === 'robot' && !p.dying)) { drone = null; return; }
  const S = DRONE_STAT[droneLv()];
  if (!drone) drone = { x: p.x, y: p.y - 40, cd: 60 };
  const tx = p.x + p.w / 2 - p.facing * 28, ty = p.y - 34 + Math.sin(frame * 0.08) * 4;
  drone.x += (tx - drone.x) * 0.12; drone.y += (ty - drone.y) * 0.12;
  for (const g of gems) {
    if (g.got) continue;
    const dx = p.x + p.w / 2 - (g.x + 8), dy = p.y + p.h / 2 - (g.y + 10), d = Math.hypot(dx, dy);
    if (Math.hypot(g.x - drone.x, g.y - drone.y) < S.pull && d > 1) { const s = Math.min(d, 6) / d; g.x += dx * s; g.y += dy * s; }
  }
  if (--drone.cd <= 0) {
    const tg = [];
    for (const e of enemies) if (e.active && !e.dead) { const d = Math.hypot(e.x + e.w / 2 - drone.x, e.y + e.h / 2 - drone.y); if (d < 230) tg.push([d, e]); }
    if (bossLive()) { const d = Math.hypot(boss.x + boss.w / 2 - drone.x, boss.y + boss.h / 2 - drone.y); if (d < 230) tg.push([d - 1, boss]); }
    tg.sort((a, b) => a[0] - b[0]);
    const hitList = tg.slice(0, S.n).map(t => t[1]);
    for (const best of hitList) {
      beams.push({ x1: drone.x, y1: drone.y + 2, x2: best.x + best.w / 2, y2: best.y + best.h / 2, col: droneLv() > 1 ? '#ff5252' : '#ff8a80', life: 7 });
      if (best === boss) dmgBoss(S.dmg); else dmgEnemy(best, S.dmg);
    }
    if (hitList.length) { beep(2000, 1200, 0.05, 'square', 0.02); drone.cd = S.cd; } else drone.cd = 20;
  }
};

// ---------- 🛹 Savaari skins (sirf dikhawat) ----------
const VSKINS = {
  neon: { veh: 'skate', name: { hi: 'NEON BOARD', en: 'NEON BOARD' }, price: 5 },
  race: { veh: 'bike', name: { hi: 'LAL RACING BIKE', en: 'RED RACING BIKE' }, price: 8 },
};
let vskinForce = null; // dukaan mein dikhane ke liye
{ const base = drawVeh; drawVeh = function (v, cx, by, f, s = 1, p = null) {
  const sk = vskinForce || P().vskin[v];
  if (v === 'skate' && sk === 'neon') {
    ctx.save(); ctx.translate(cx, by); ctx.scale(f * s, s);
    ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#e040fb'; for (const x of [-10, 10]) { ctx.beginPath(); ctx.arc(x, 3, 3.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#00e5ff'; rr(-18, -3, 36, 5, 2.5); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#ffffff'; ctx.fillRect(-12, -2, 6, 1.5); ctx.fillStyle = '#e040fb'; ctx.fillRect(-4, -2, 14, 1.5);
    if (p && Math.abs(p.vx) > 2 && frame % 3 === 0) particles.push({ x: cx - f * 16, y: by + 2, vx: -f, vy: 0, g: 0, r: 2, life: 12, color: frame % 2 ? '#00e5ff' : '#e040fb' });
    ctx.restore(); return;
  }
  if (v === 'bike' && sk === 'race') {
    ctx.save(); ctx.translate(cx, by); ctx.scale(f * s, s);
    ctx.fillStyle = '#212121'; for (const x of [-16, 16]) { ctx.beginPath(); ctx.arc(x, -5, 7.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#d50000'; for (const x of [-16, 16]) { ctx.beginPath(); ctx.arc(x, -5, 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(-20, -9); ctx.lineTo(-8, -18); ctx.lineTo(10, -19); ctx.lineTo(22, -10); ctx.lineTo(14, -6); ctx.lineTo(-14, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -12, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d50000'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('7', 0, -12);
    ctx.fillStyle = '#80d8ff'; ctx.beginPath(); ctx.moveTo(10, -19); ctx.lineTo(16, -24); ctx.lineTo(18, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-18, -11, 10, 1.5);
    ctx.restore(); return;
  }
  return base(v, cx, by, f, s, p);
}; }

{ const base = armoryItems; armoryItems = function () {
  const it = base();
  const mega = { pv: 'mega', label: () => L2(`🎁 MEGA PACK (2💣 2❄️ 1🩷 1🌀)  -  🪙 ${MEGA_PRICE}`, `🎁 MEGA PACK (2💣 2❄️ 1🩷 1🌀)  -  🪙 ${MEGA_PRICE}`),
    act: () => {
      if (pay(MEGA_PRICE, 'mega')) {
        for (const k of Object.keys(MEGA)) P().bombs[k] = (P().bombs[k] || 0) + MEGA[k];
        persist(); toast(L2('🎁 Mega Pack khula! 6 bomb mile (B se phenko, G se badlo)', '🎁 Mega Pack opened! 6 bombs (B to throw, G to switch)'), '#a5d6a7');
      }
    } };
  const di = it.findIndex(x => x.pv === 'drone');
  const add = [mega];
  if (P().drone && droneLv() < 3) add.push({ pv: 'dupg', label: () => `⬆ DRONE  Lv${droneLv()} → Lv${droneLv() + 1}  -  🪙 ${DRONE_UPG[droneLv() + 1]}`,
    act: () => {
      const nx = droneLv() + 1; if (nx > 3) return;
      if (pay(DRONE_UPG[nx], 'drone-' + nx)) { P().droneLv = nx; persist();
        toast(nx === 3 ? L2('🛸 Drone Lv3! do dushman ek saath, door tak gems', '🛸 Drone Lv3! two targets at once, longer gem pull') : L2('🛸 Drone Lv2! laser 2x, tez', '🛸 Drone Lv2! 2x laser, faster'), '#a5d6a7'); }
    } });
  it.splice(di >= 0 ? di + 1 : it.length - 1, 0, ...add);
  const bi = it.findIndex(x => x.pv && x.pv.startsWith('skin:'));
  const vs = Object.keys(VSKINS).map(k => {
    const S = VSKINS[k];
    return { pv: 'vskin:' + k, label: () => {
      const own = P().vskins.includes(k), on = P().vskin[S.veh] === k;
      return `${S.veh === 'skate' ? '🛹' : '🏍️'} ${S.name[lang]}  -  ${on ? L2('✔ LAGA HAI', '✔ ON') : own ? L2('LAGAO', 'USE') : '🪙 ' + S.price}`;
    }, act: () => {
      if (P().vskins.includes(k)) { P().vskin[S.veh] = P().vskin[S.veh] === k ? '' : k; persist(); SFX.tick(); return; }
      if (!P().vehs.includes(S.veh)) { toast(L2(`Pehle ${VEHS[S.veh].name.hi} lo`, `Get the ${VEHS[S.veh].name.en} first`), '#ffcc80'); SFX.bump(); return; }
      if (pay(S.price, 'vskin-' + k)) { P().vskins.push(k); P().vskin[S.veh] = k; persist(); toast(L2(`${S.name.hi} laga diya!`, `${S.name.en} on!`), '#a5d6a7'); }
    } };
  });
  it.splice(bi >= 0 ? bi : it.length - 1, 0, ...vs);
  return it;
}; }
Object.assign(ARM_DESC, {
  mega: { hi: '2 Grenade + 2 Freeze + 1 Chipku + 1 Black Hole. Alag-alag 🪙 43 ke, yahan sirf 🪙 30.', en: '2 Grenade + 2 Freeze + 1 Sticky + 1 Black Hole. 🪙 43 separately, just 🪙 30 here.' },
  dupg: { hi: 'Lv2: laser 1 damage, tez, door se gems. Lv3: do dushman ek saath.', en: 'Lv2: 1-damage laser, faster, longer gem pull. Lv3: two targets at once.' },
  'vskin:neon': { hi: 'Skateboard ka chamakta neon roop. Sirf dikhawat.', en: 'A glowing neon skateboard. Looks only.' },
  'vskin:race': { hi: 'Bike ka laal racing roop, number 7. Sirf dikhawat.', en: 'A red racing bike, number 7. Looks only.' },
});
{ const base = drawArmory; drawArmory = function () {
  base();
  const items = armoryItems(), cur = items[menuSel] && items[menuSel].pv;
  if (cur === 'mega') {
    ['grenade', 'freeze', 'chipku', 'blackhole'].forEach((k, i) => drawBombIcon(k, 195 + (i % 2 ? 40 : -40), 215 + (i > 1 ? 70 : 0), 3));
    text('🎁 -45%', 195, 150, 26, '#ffd54f');
  } else if (cur === 'dupg') {
    ctx.save(); ctx.translate(195, 250); ctx.scale(6, 6); drawDroneShape(); ctx.restore();
    text(`Lv${droneLv()} → Lv${droneLv() + 1}`, 195, 150, 24, '#ffd54f');
  } else if (cur && cur.startsWith('vskin:')) {
    const S = VSKINS[cur.slice(6)]; vskinForce = cur.slice(6);
    try { drawVeh(S.veh, 195, 290, 1, 3.2); } finally { vskinForce = null; }
  }
}; }
SUB_SCREENS.armory = drawArmory;

// ---------- 🙃 ULTI GRAVITY: 🔄 gola chhuo -> chhat par ulta chalo ----------
// Tarkeeb: ulte khiladi ke liye physics chalate waqt naksha (grid) upar-neeche palat dete hain,
// to game ka purana physics hi chhat ko "zameen" maan leta hai. Phir sab wapas seedha.
function flipChunk(L, X, x, r) {
  X.flips = X.flips || [];
  const gw = 10 + ri(r, 0, 3);
  L.ground(x, x + 3);
  X.flips.push([x + 1, 14]);                       // neeche ka gola: chhat par jao
  L.row(x + 1, 2, 'B'.repeat(gw + 6));               // chhat
  L.row(x + 5, 3, 'G'.repeat(Math.min(6, gw - 4)));  // chhat ke neeche latke gems
  X.flips.push([x + 3 + gw, 3]);                   // chhat ke ant ka gola: wapas neeche
  L.ground(x + 2 + gw, x + 8 + gw);
  return 9 + gw;
}
{ const base = playerCore; playerCore = function (p) {
  if (!p.gflip || !level) return base(p);
  const Hh = ROWS * TILE, g = level.grid, sp = plats;
  g.reverse(); p.y = Hh - p.y - p.h; p.vy = -p.vy; p.ride = null; plats = [];
  try { base(p); } finally { g.reverse(); p.y = Hh - p.y - p.h; p.vy = -p.vy; plats = sp; }
}; }
{ const base = killPlayer; killPlayer = function (fell, p = player) { if (p) { p.gflip = false; p.flipOn = null; } return base(fell, p); }; }
{ const base = loadLevel; loadLevel = function (...a) {
  base(...a);
  for (const p of players) { p.gflip = false; p.flipOn = null; }
  wObj.flips = [];
  const X = curDef && curDef.X;
  if (X && X.flips) for (const [tx, ty] of X.flips) wObj.flips.push({ x: tx * TILE - 4, y: 0, w: 40, h: ROWS * TILE, cy: ty * TILE + 16 }); // poora khamba: koodte hue bhi lag jaaye
}; }
let flipTold = false;
{ const base = updatePlaying; updatePlaying = function () {
  base();
  if (state !== 'playing' || !wObj.flips || !wObj.flips.length) return;
  for (const p of players) {
    if (p.dying) continue;
    for (const f of wObj.flips) {
      const ov = overlap(p, f);
      if (ov && p.flipOn !== f) {
        p.flipOn = f; p.gflip = !p.gflip; p.vy = 0; p.onGround = false; p.jumping = false; p.coyote = 0;
        beep(p.gflip ? 300 : 900, p.gflip ? 900 : 300, 0.2, 'triangle', 0.07); shake = 4;
        for (let i = 0; i < 10; i++) particles.push({ x: f.x + 20, y: f.cy, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, g: 0, r: 2.5, life: 22, color: i % 2 ? '#e040fb' : '#b388ff' });
        if (p.gflip && !flipTold) { flipTold = true; toast(L2('🙃 ULTI GRAVITY! Ab chhat hi zameen hai. Agla 🔄 gola = wapas seedhe', '🙃 GRAVITY FLIPPED! The ceiling is your floor. Next 🔄 orb = back down'), '#e1bee7'); }
      } else if (!ov && p.flipOn === f) p.flipOn = null;
    }
  }
}; }
function drawFlipOrbs() {
  if (!wObj.flips) return;
  for (const f of wObj.flips) {
    if (f.x + f.w < cam.x - 40 || f.x > cam.x + W + 40) continue;
    const cx = f.x + 20, cy = f.cy + Math.sin(frame * 0.07 + f.x) * 3;
    ctx.save(); ctx.globalAlpha = 0.12 + Math.sin(frame * 0.1) * 0.05; ctx.fillStyle = '#b388ff'; ctx.fillRect(f.x + 8, 0, f.w - 16, ROWS * TILE);
    ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#7c4dff'; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(frame * 0.06); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2;
    for (const s of [0, Math.PI]) { ctx.beginPath(); ctx.arc(0, 0, 7, s, s + 2.2); ctx.stroke();
      const ax = Math.cos(s + 2.2) * 7, ay = Math.sin(s + 2.2) * 7; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ax, ay, 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}
{ const base = drawItems; drawItems = function () { base(); drawFlipOrbs(); }; }
// ulta khiladi ulta dikhe (apne beech ke aas-paas palat ke)
let flipDrawSet = null;
{ const base = drawPlayer; drawPlayer = function () {
  const fl = players.filter(p => p.gflip && !p.dying);
  if (fl.length && fl.length === players.length && players.length === 1) {
    const q = fl[0], cy = q.y + q.h / 2;
    ctx.save(); ctx.translate(0, 2 * cy); ctx.scale(1, -1); try { base(); } finally { ctx.restore(); }
    return;
  }
  flipDrawSet = fl.length ? fl : null;
  try { base(); } finally { flipDrawSet = null; }
}; }
{ const base = drawHero; drawHero = function (x, by, ...rest) {
  const q = flipDrawSet && flipDrawSet.find(q => Math.abs(q.x + q.w / 2 - x) < 0.5 && Math.abs(q.y + q.h - by) < 0.5);
  if (!q) return base(x, by, ...rest);
  ctx.save(); ctx.translate(0, 2 * (q.y + q.h / 2)); ctx.scale(1, -1);
  try { base(x, by, ...rest); } finally { ctx.restore(); }
}; }

// ---------- Version number (Settings) + "Kya naya hai" ----------
const WHATS_NEW = [
  ['⚡', 'Kirdaaron ki taakat: Kirdaar screen par "Sabki taakat dekho"', 'Character powers: "See all powers" on the Characters screen'],
  ['🌊', 'Naye Worlds 4-9: 36 level, 6 naye boss', 'New Worlds 4-9: 36 levels, 6 new bosses'],
  ['🙃', 'Ulti gravity: Ulta Mahal mein 🔄 gola chhuo, chhat par chalo', 'Flip gravity: touch a 🔄 orb in the Upside Palace, walk on the ceiling'],
  ['🚀', 'Space Suit (🪙 20 ya 6 chhupe hisse) aur Alien Gubbu', 'Space Suit (🪙 20 or 6 hidden parts) and Alien Gubbu'],
  ['🎁', 'Mega Pack: 6 bomb 🪙 30 mein (Black Hole ab 🪙 20)', 'Mega Pack: 6 bombs for 🪙 30 (Black Hole now 🪙 20)'],
  ['🛸', 'Drone upgrade Lv2 / Lv3', 'Drone upgrade Lv2 / Lv3'],
  ['🛹', 'Savaari skins: Neon Board, Lal Racing Bike', 'Ride skins: Neon Board, Red Racing Bike'],
  ['🗺️', 'World Map ke 3 panne (upar ▶ button)', 'World Map now has 3 pages (▶ at the top)'],
];
const isAutotest = /[?&]autotest=1/.test(location.search);
function closeNew() { P().seenVer = GAME_VER; persist(); SFX.tick(); menuSel = 0; goState('title'); }
function drawWhatsNew() {
  ctx.fillStyle = 'rgba(10,12,30,0.78)'; rr(110, 26, W - 220, 420, 20); ctx.fill();
  ctx.strokeStyle = '#ffcc4d'; ctx.lineWidth = 2; rr(110, 26, W - 220, 420, 20); ctx.stroke();
  text(L2(`✨ KYA NAYA HAI  ·  v${GAME_VER}`, `✨ WHAT'S NEW  ·  v${GAME_VER}`), W / 2, 62, 28, '#ffcc4d');
  WHATS_NEW.forEach(([e, hi, en], i) => { text(e, 160, 106 + i * 42, 22, '#fff'); text(lang === 'hi' ? hi : en, 192, 106 + i * 42, 17, '#fff', 'left'); });
  drawMenu(menuItems(), W / 2 - 130, 466, 260, 48, 0, 20);
}
SUB_SCREENS.whatsnew = drawWhatsNew;
MENU_STATES.add('whatsnew');
SUB_SCREENS.settings = function () {
  text(t('mSettings'), W / 2, 36, 30, '#ffcc4d');
  drawMenu(menuItems(), W / 2 - 240, 60, 480, 35, 40, 17);
  text(`Tikku Run v${GAME_VER}${BETA ? ' BETA' : ''}`, W / 2, H - 14, 13, 'rgba(255,255,255,0.6)');
};
{ const base = menuItems; menuItems = function () {
  if (state === 'whatsnew') return [{ label: () => L2('THIK HAI  ▶', 'OK  ▶'), act: closeNew }];
  const it = base();
  if (state === 'settings') it.splice(it.length - 1, 0, { label: () => L2(`✨ KYA NAYA HAI  (v${GAME_VER})`, `✨ WHAT'S NEW  (v${GAME_VER})`), act: () => { SFX.tick(); menuSel = 0; goState('whatsnew'); } });
  return it;
}; }
{ const base = render; render = function () {
  if (state === 'title' && P().seenVer !== GAME_VER && !isAutotest) {
    // naye khiladi ko popup nahi, sirf purane (jinhone kuch khela hai) ko
    if (save.unlocked > 0 || P().sikke > 0) { menuSel = 0; goState('whatsnew'); } else { P().seenVer = GAME_VER; persist(); }
  }
  base();
  if (state === 'title') text('v' + GAME_VER, 14, H - 12, 12, 'rgba(255,255,255,0.5)', 'left');
}; }

// ---------- ⚡ Kirdaaron ki taakat: har kirdaar kya kar sakta hai ----------
const POWERS = {
  fox:    [['⚖️', 'Sab kuch barabar', 'Well balanced'], ['⭐', 'Shuruaat ke liye best', 'Best to start with']],
  bunny:  [['🦘', 'Sabse ooncha jump', 'Highest jump']],
  panda:  [['🌵', 'Kaanton wale par bhi kood', 'Stomps spiky enemies']],
  owl:    [['🪶', 'Jump dabaye rakho = glide', 'Hold jump to glide']],
  tota:   [['🪽', 'Hawa mein 2 baar aur udaan', '2 extra flaps in mid-air']],
  turtle: [['🐢', 'Har jaan 1 chot khol par', 'Shell blocks 1 hit/life']],
  robot:  [['🚀', 'Rocket jump: hawa mein +1', 'Rocket jump: +1 air jump'],
           ['👁️', 'Aankh ka laser (F), muft', 'Eye laser (F), free'],
           ['🛸', 'Drone saathi (sirf Bolt-u)', 'Drone buddy (Bolt-u only)']],
  gubbu:  [['👽', 'Hawa mein der tak tairta', 'Floats for ages'], ['🔭', 'Antariksh mein chhupa', 'Hidden in Space']],
};
function charPrice(id) {
  const c = CHARS[id];
  if (save.chars.includes(id)) return ['✔ ' + L2('TUMHARA', 'OWNED'), '#a5d6a7'];
  if (c.sikke) return ['🪙 ' + c.sikke, '#ffe082'];
  if (id === 'gubbu') return [L2('🔒 CHHUPA', '🔒 HIDDEN'), '#b0bec5'];
  return ['💎 ' + c.price, '#b3e5fc'];
}
function drawPowers() {
  text(L2('⚡ KIRDAARON KI TAAKAT', '⚡ CHARACTER POWERS'), W / 2, 34, 30, '#ffcc4d');
  const ids = CHAR_IDS.filter(id => POWERS[id]), cw = 222, ch = 196, gx = 8, gy = 8;
  const x0 = (W - (4 * cw + 3 * gx)) / 2, y0 = 62;
  const maxJ = Math.max(...ids.map(id => CHARS[id].jump)), maxS = Math.max(...ids.map(id => CHARS[id].speed));
  ids.forEach((id, i) => {
    const c = CHARS[id], x = x0 + (i % 4) * (cw + gx), y = y0 + Math.floor(i / 4) * (ch + gy);
    const hidden = id === 'gubbu' && !save.chars.includes('gubbu'), star = id === 'robot';
    ctx.fillStyle = star ? 'rgba(79,195,247,0.16)' : 'rgba(0,0,0,0.42)'; rr(x, y, cw, ch, 14); ctx.fill();
    if (star) { ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2; rr(x, y, cw, ch, 14); ctx.stroke(); }
    // kirdaar ki tasveer
    ctx.save(); ctx.translate(x + 38, y + 74); ctx.scale(1.9, 1.9);
    if (hidden) ctx.filter = 'brightness(0)';
    drawHero(0, 0, 1, frame * 0.2, { kind: id, running: true, scarf: scarfCol() }); ctx.restore();
    text(hidden ? '???' : c.name, x + 76, y + 24, 19, '#fff', 'left');
    const [pt, pc] = charPrice(id); text(pt, x + 76, y + 46, 13, pc, 'left');
    // jump / speed patti (sabse zyada wale ke hisaab se)
    [[L2('JUMP', 'JUMP'), c.jump / maxJ], [L2('SPEED', 'SPEED'), c.speed / maxS]].forEach(([lb, v], k) => {
      const by = y + 64 + k * 16;
      text(lb, x + 76, by + 3, 10, '#cfd8dc', 'left');
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(x + 120, by - 1, 88, 7, 3); ctx.fill();
      ctx.fillStyle = '#ffcc4d'; rr(x + 120, by - 1, 88 * Math.max(0.15, (v - 0.8) / 0.2), 7, 3); ctx.fill();
    });
    (POWERS[id] || []).forEach(([e, hi, en], k) => {
      const ty = y + 112 + k * 26;
      text(e, x + 20, ty, 15, '#fff');
      text(hidden && k === 0 ? '???' : (lang === 'hi' ? hi : en), x + 34, ty, 12, star ? '#e1f5fe' : '#fff', 'left');
    });
    if (star) text(L2('⭐ KHAAS KIRDAAR', '⭐ SPECIAL HERO'), x + cw - 10, y + ch - 12, 11, '#4fc3f7', 'right');
  });
  drawMenu(menuItems(), W / 2 - 120, H - 50, 240, 40, 0, 18);
}
SUB_SCREENS.powers = drawPowers;
MENU_STATES.add('powers');
{ const base = menuItems; menuItems = function () {
  if (state === 'powers') return [{ label: t('back'), act: () => { menuSel = 0; goState('chars'); } }];
  const it = base();
  if (state === 'chars') it.splice(it.length - 1, 0, { label: () => L2('⚡ SABKI TAAKAT DEKHO', '⚡ SEE ALL POWERS'), act: () => { SFX.tick(); menuSel = 0; goState('powers'); } });
  return it;
}; }

// ---------- 🎮 Joypad: saste USB pad (1-2-3-4 wale) ke liye sahi button + apni marzi ke button ----------
// Xbox/PS jaise "standard" pad: purana hisaab. Baaki (1,2,3,4 likhe wale) pad: button "3" = jump, "4" = fire.
const PAD_ACTS = [
  ['jump', '⬆️', 'JUMP', 'JUMP'], ['fire', '🔥', 'FIRE / LASER', 'FIRE / LASER'], ['run', '»', 'DAUDO (RUN)', 'RUN'],
  ['bomb', '💣', 'BOMB FENKO', 'THROW BOMB'], ['gsw', '🔫', 'GUN BADLO', 'SWITCH GUN'], ['bsw', '🔁', 'BOMB BADLO', 'SWITCH BOMB'],
];
const PAD_DEF = {
  std: { jump: [0], fire: [2, 3], run: [1, 6, 7], bomb: [5], gsw: [4], bsw: [] },
  gen: { jump: [2], fire: [3], run: [0, 5, 7], bomb: [1], gsw: [4], bsw: [6] }, // 1→0, 2→1, 3→2, 4→3, L1 4, R1 5, L2 6, R2 7
};
let padCap = null, padLast = '', padName = '';
function padMap(gp) {
  const base = PAD_DEF[gp.mapping === 'standard' ? 'std' : 'gen'], my = P().padMap || {};
  const used = Object.values(my); // jo button kisi naye kaam ko diya, wo purane kaam se hat jaaye
  const m = {}; for (const [a] of PAD_ACTS) m[a] = my[a] != null ? [my[a]] : base[a].filter(i => !used.includes(i));
  return m;
}
pollPad = function () {
  if (!navigator.getGamepads) return;
  let pads; try { pads = navigator.getGamepads(); } catch (e) { return; }
  const now = new Set(), duoPlay = gameMode === 'duo' && !isMenuState(), menu = isMenuState();
  let slot = 0;
  for (const gp of pads || []) {
    if (!gp) continue;
    const b = i => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5);
    const down = []; gp.buttons.forEach((x, i) => { if (b(i)) down.push(i); });
    if (slot === 0) { padName = (gp.id || '').replace(/\(.*?\)/g, '').trim().slice(0, 28); if (down.length) padLast = down.map(i => i + 1).join(' + '); }
    // button badalne wali screen: agla naya button pakdo
    if (padCap && slot === 0) {
      if (padCap.wait) { if (!down.length) padCap.wait = false; }
      else if (down.length) {
        const pm = P().padMap = P().padMap || {};
        for (const k in pm) if (pm[k] === down[0]) delete pm[k]; // ek button = ek kaam
        pm[padCap.act] = down[0]; persist(); SFX.power();
        toast(L2(`Ho gaya: button ${down[0] + 1}`, `Done: button ${down[0] + 1}`), '#a5d6a7');
        padCap = null; padHeld = new Set(down.map(i => 'PadRaw' + i)); return;
      }
      slot++; continue;
    }
    const m = padMap(gp), any = a => m[a].some(b);
    // D-pad: button, analog stick, ya "hat" axis (saste pad mein D-pad yahan aata hai)
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, hat = gp.axes.length > 9 ? gp.axes[9] : 9;
    const hatOn = hat >= -1.05 && hat <= 1.05;
    const hU = hatOn && (hat < -0.7 || hat > 0.9), hR = hatOn && hat > -0.75 && hat < -0.1, hD = hatOn && hat > -0.2 && hat < 0.45, hL = hatOn && hat > 0.4 && hat < 1.05;
    const L = b(14) || ax < -0.45 || hL, R = b(15) || ax > 0.45 || hR;
    const J = any('jump'), Run = any('run'), F = any('fire'), Bo = any('bomb'), Gs = any('gsw'), Bs = any('bsw');
    const tag = 'G' + Math.min(slot, 1);
    if (L) now.add(tag + 'L'); if (R) now.add(tag + 'R'); if (J) now.add(tag + 'J'); if (Run) now.add(tag + 'Run'); if (F) now.add(tag + 'F');
    if (!duoPlay) {
      if (L) now.add('ArrowLeft'); if (R) now.add('ArrowRight'); if (J) now.add('Space'); if (Run) now.add('ShiftLeft'); if (F) now.add('KeyF');
      if (!menu) { if (Bo) now.add('KeyB'); if (Gs) now.add('KeyH'); if (Bs) now.add('KeyG'); }
    }
    if (b(9)) now.add('PadStart');
    if (b(8) || (menu && (gp.mapping === 'standard' ? b(1) : Bo))) now.add('PadBack');
    if (b(12) || ay < -0.6 || hU) now.add('PadUp');
    if (b(13) || ay > 0.6 || hD) now.add('PadDown');
    slot++;
  }
  for (const k of now) if (!padHeld.has(k)) { keys[k] = true; pressed.add(k); }
  for (const k of padHeld) if (!now.has(k)) keys[k] = false;
  if (now.size && touchMode) setTouchMode(false);
  padHeld = now;
};
function padBtnTxt(a) {
  const my = (P().padMap || {})[a];
  if (my != null) return L2('button ', 'button ') + (my + 1);
  const d = PAD_DEF.gen[a]; return d.length ? d.map(i => i < 4 ? String(i + 1) : ['L1', 'R1', 'L2', 'R2'][i - 4]).join(' / ') : '-';
}
function drawPadSet() {
  text(L2('🎮 JOYPAD BUTTON', '🎮 JOYPAD BUTTONS'), W / 2, 34, 30, '#ffcc4d');
  const has = navigator.getGamepads && [...(navigator.getGamepads() || [])].some(Boolean);
  text(has ? L2(`Juda hai: ${padName || 'joypad'}   ·   abhi dabaya: ${padLast || '-'}`, `Connected: ${padName || 'joypad'}   ·   last pressed: ${padLast || '-'}`)
           : L2('Joypad nahi mila - laga ke koi button dabao', 'No joypad found - plug it in and press a button'), W / 2, 66, 14, has ? '#a5d6a7' : '#ff8a80');
  drawMenu(menuItems(), W / 2 - 250, 86, 500, 38, 44, 17);
  text(padCap ? L2('👉 Ab joypad par naya button dabao...', '👉 Now press the new button on the joypad...')
              : L2('Badalna ho to line chuno, phir joypad ka button dabao. Aage-peeche = D-pad / stick, Start = ruko, Select = wapas', 'Pick a line, then press the joypad button. Move = D-pad / stick, Start = pause, Select = back'),
       W / 2, H - 16, padCap ? 18 : 12, padCap ? '#ffe082' : 'rgba(255,255,255,0.7)');
}
SUB_SCREENS.padset = drawPadSet;
MENU_STATES.add('padset');
{ const base = menuItems; menuItems = function () {
  if (state === 'padset') return [
    ...PAD_ACTS.map(([a, e, hi, en]) => ({ label: () => `${e}  ${lang === 'hi' ? hi : en}   -   ${padCap && padCap.act === a ? '...' : padBtnTxt(a)}`,
      act: () => { padCap = { act: a, wait: true }; SFX.tick(); } })),
    { label: () => L2('↺  PEHLE JAISA (DEFAULT)', '↺  RESET TO DEFAULT'), act: () => { P().padMap = {}; padCap = null; persist(); SFX.tick(); } },
    { label: t('back'), act: () => { padCap = null; menuSel = 0; goState('settings'); } },
  ];
  const it = base();
  if (state === 'settings') it.splice(it.length - 1, 0, { label: () => L2('🎮  JOYPAD BUTTON', '🎮  JOYPAD BUTTONS'), act: () => { SFX.tick(); menuSel = 0; goState('padset'); } });
  return it;
}; }

// ---------- BETA nishan ----------
{ const base = render; render = function () {
  base();
  if (BETA) { ctx.save(); ctx.fillStyle = 'rgba(255,82,82,0.85)'; rr(W - 78, H - 30, 68, 22, 8); ctx.fill(); text('BETA', W - 44, H - 19, 14, '#fff'); ctx.restore(); }
}; }

// =====================================================
//  AUTO-TESTER: index.html?autotest=1  (headless Chrome se chalta hai, tests\run_tests.py)
//  Har level: banao, chitra banao, bot se khelo; boss ko khud haraao; har screen render karo.
//  Nateeja <pre id="autotest"> mein JSON.
// =====================================================
if (/[?&]autotest=1/.test(location.search)) setTimeout(runAutotest, 50);
function runAutotest() {
  const out = { levels: [], screens: [], errors: [] };
  const safe = (fn, tag) => { try { return fn(); } catch (e) { out.errors.push(`${tag}: ${e && e.message}`); return undefined; } };
  const savedSave = JSON.stringify(save);
  persist = function () {}; // test se asli save na badle
  save.set.diff = 1; gameMode = 'adv';
  const press = k => { keys[k] = true; pressed.add(k); };
  const botPlay = (i, r, cpTx) => {
      AUTOBOT = true;
      resetRun(99); checkpoint = cpTx ? { level: i, tx: cpTx } : null; levelIndex = i; loadLevel(i); state = 'playing'; paused = false;
      r.w = level.w; r.hasPortal = !!portal || !!LEVELS[i].boss; r.gems = levelTotalGems;
      render();
      let maxX = 0, stuck = 0, lastX = 0, jumpT = 0, deaths = 0, frames = 0;
      const limit = LEVELS[i].boss ? 900 : 9000;
      for (; frames < limit; frames++) {
        if (state === 'dying') { deaths++; if (deaths > 6) break; loadLevel(levelIndex, {}, curDef); state = 'playing'; continue; }
        if (state !== 'playing' || levelIndex !== i) break;
        // bot: daudo, deewar / khadda aaye to koodo, hawa mein khadda ho to double jump (patta power)
        const p = player; p.star = 9999; p.invuln = 5; p.leaf = true; timeLeft = 99999;
        for (const k of ['ArrowRight', 'ShiftLeft', 'Space']) keys[k] = false;
        keys.ArrowRight = true; keys.ShiftLeft = true;
        const footRow = Math.floor((p.y + p.h - 4) / TILE);
        const groundAt = (px, rows) => { const tx = Math.floor(px / TILE); for (let d = 1; d <= rows; d++) if (isSolid(tx, footRow + d) || isOneWay(tx, footRow + d)) return true; return false; };
        const solidB = (tx, ty) => isSolid(tx, ty) || level.secrets.some(s => !s.found && tx >= s.x1 && tx <= s.x2 + 1 && ty >= s.y1 - 1 && ty <= s.y2); // chhupa kamra = deewar samjho
        const wall = [20, 34].some(a => solidB(Math.floor((p.x + p.w + a - 14) / TILE), footRow) || solidB(Math.floor((p.x + p.w + a - 14) / TILE), footRow - 1));
        const gap = [24, 48].some(a => !groundAt(p.x + p.w / 2 + a, 3));
        if (p.gflip) { /* chhat par: bas daudo */ }
        else if (p.onGround && (wall || gap || stuck > 40)) { jumpT = lvGrav() < 1 ? 40 : 20; press('Space'); }
        else if (!p.onGround && p.vy > 0.5 && p.canDouble && !groundAt(p.x + p.w / 2 + 20, 5)) { press('Space'); jumpT = 14; }
        else if (!p.onGround && curDef && curDef.wallJump && touchWall(p) > 0 && p.vy > -4) { press('Space'); jumpT = 10; }
        if (p.wet && frames % 12 === 0) press('Space'); // paani mein tairo
        if (jumpT > 0) { keys.Space = true; jumpT--; }
        const back = stuck > 120 && (stuck - 120) % 150 < 45; // atak gaye: thoda peeche jao, phir daud ke koodo
        if (back) { keys.ArrowRight = false; keys.ArrowLeft = true; } else keys.ArrowLeft = false;
        update();
        if (chal() && chal().kind === 'chase') r.minLead = Math.min(r.minLead === undefined ? 1e9 : r.minLead, Math.round((p.x - chaseX) / TILE));
        if (p.x > maxX + 1) { maxX = p.x; stuck = 0; } else stuck++;
        if (stuck > 700) break;
        lastX = p.x;
      }
      for (const k of ['ArrowRight', 'ArrowLeft', 'ShiftLeft', 'Space']) keys[k] = false;
      AUTOBOT = false;
      r.reach = Math.round(maxX / TILE); r.deaths = deaths; r.frames = frames;
      r.done = state === 'clear' || levelIndex !== i;
      if (LEVELS[i].boss) { // boss: arena tak pahuncho, phir boss AI chalao aur khud haraao
        player.x = 26 * TILE; player.y = 13 * TILE; state = 'playing';
        for (let f = 0; f < 400; f++) { player.star = 9999; timeLeft = 99999; update(); if (state !== 'playing') break; }
        r.bossStarted = bossStarted;
        let guard = 0;
        while (boss && !boss.dead && guard++ < 40) { boss.invuln = 0; damageBoss(); for (let f = 0; f < 3; f++) { player.star = 9999; update(); } }
        for (let f = 0; f < 140 && state === 'playing'; f++) { player.star = 9999; update(); }
        r.bossBeaten = !!(boss && boss.gone) && !!portal;
        r.done = r.bossBeaten;
      }
      r.ok = r.hasPortal && (r.done || r.reach >= level.w - 12);
      render();
  };
  for (let i = 0; i < LEVELS.length; i++) {
    const r = { i: i + 1, name: LEVELS[i].name, ok: false };
    safe(() => botPlay(i, r), 'level ' + (i + 1));
    const ow = longOn() && longDef(i).origW;
    if (ow) { // lambe level ka naya hissa: checkpoint se alag khel ke dekho
      const e = { ok: false };
      safe(() => botPlay(i, e, ow + 3), 'ext ' + (i + 1));
      r.ext = e.ok; r.extReach = e.reach;
    }
    out.levels.push(r);
  }
  // hathiyar: goli, bomb, drone, freeze
  safe(() => {
    Object.assign(P(), { sikke: 999, guns: ['laser', 'paani', 'bijli'], gun: 'laser', bombs: { grenade: 3, freeze: 3 }, drone: true });
    if (!save.chars.includes('robot')) save.chars.push('robot'); save.char = 'robot';
    resetRun(9); levelIndex = 0; loadLevel(0); state = 'playing';
    for (const g of ['laser', 'paani', 'bijli']) { P().gun = g; player.ammo = 5; player.gunCd = 0; press('KeyF'); update(); for (let f = 0; f < 40; f++) update(); }
    P().bombSel = 'grenade'; press('KeyB'); for (let f = 0; f < 90; f++) update();
    P().bombSel = 'freeze'; press('KeyB'); for (let f = 0; f < 90; f++) update();
    for (let f = 0; f < 200; f++) { player.star = 9999; keys.ArrowRight = true; update(); } keys.ArrowRight = false;
    render();
    out.weapons = { grenadeLeft: P().bombs.grenade, freezeLeft: P().bombs.freeze, drone: !!drone };
  }, 'weapons');
  // bomb khatam -> B dabao -> chhoti dukaan khule, kharido, khel wapas
  safe(() => {
    P().bombs.grenade = 0; P().bombs.freeze = 0; P().sikke = 20; paused = false;
    press('KeyB'); for (let f = 0; f < 3; f++) update();
    const opened = paused && quickArm; render();
    quickArmItems()[0].act(); const bought = P().bombs.grenade === 1 && P().sikke === 15;
    quickArmItems().find(i => i.label() === L2('▶ KHELO', '▶ PLAY')).act(); update();
    if (!(opened && bought && !paused)) out.errors.push(`quick armory: opened ${opened} bought ${bought} paused ${paused}`);
    out.quickArm = opened && bought;
    P().bombs.grenade = 2; P().bombs.freeze = 2; P().bombSel = 'grenade';
    press('KeyG'); update(); const sw1 = P().bombSel; render();
    const z = ui.find(u => u.y === 42 && u.x !== 10); if (z) z.act(); const sw2 = P().bombSel;
    if (!(sw1 === 'freeze' && sw2 === 'grenade')) out.errors.push(`bomb switch: G ${sw1}, tap ${sw2} (zone ${!!z})`);
    P().guns = ['laser', 'paani']; P().gun = 'laser'; player.ammo = 7; player.ammoBy = {}; player.trial = 0;
    press('KeyH'); update(); const g1 = P().gun, a1 = player.ammo; render();
    const gz = ui.find(u => u.x === 10 && u.y === 42); if (gz) gz.act(); const g2 = P().gun, a2 = player.ammo;
    const L3 = gunChoices(), exp = L3[(L3.indexOf('paani') + 1) % L3.length];
    if (!(g1 === 'paani' && a1 === gunAmmo('paani') && g2 === exp && (exp !== 'laser' || a2 === 7))) out.errors.push(`gun switch: H ${g1}/${a1}, tap ${g2}/${a2} (zone ${!!gz})`);
  }, 'quickArm');
  // naye hathiyar: Barf gun dushman ko dabba banaye, Chipku chipke, Black Hole sirf chaand par, upgrade se damage badhe
  safe(() => {
    gameMode = 'adv'; checkpoint = null; resetRun(99); levelIndex = 1; loadLevel(1); state = 'playing'; paused = false;
    const r = {};
    const e = enemies.find(z => z.active !== false && !z.dead && !z.flying) || enemies[0];
    Object.assign(P(), { guns: ['barf', 'laser'], gun: 'barf', gunLv: {} });
    if (e) {
      e.active = true; iceEnemy(e);
      const tx = Math.floor((e.x + e.w / 2) / TILE), ty = Math.floor((e.y + 4) / TILE);
      r.ice = e.dead || (e.frozen > 0 && level.grid[ty][tx] === '=');
      e.frozen = 1; for (let f = 0; f < 3; f++) update();
      r.thaw = e.dead || level.grid[ty][tx] !== '=';
    }
    const d1 = gunDmg('laser'); P().gunLv = { laser: 3 }; r.upg = gunDmg('laser') > d1 && gunAmmo('laser') > GUNS.laser.ammo;
    P().bombs = { grenade: 0, freeze: 0, chipku: 1, blackhole: 1 }; P().bombSel = 'chipku';
    r.bhLocked = bombList().join() === 'chipku'; // Sunset Cliffs par black hole nahi
    const e2 = enemies.find(z => !z.dead);
    if (e2) { e2.active = true; player.x = e2.x - 40; player.y = e2.y; player.facing = 1; player.dying = false;
      throwBomb(player); let stuck = false;
      for (let f = 0; f < 60; f++) { update(); if (bombsLive.some(o => o.stick)) stuck = true; }
      r.chipku = stuck || P().bombs.chipku === 0; }
    const moon = LEVELS.findIndex(L => L.theme === 'moon');
    if (moon >= 0) { loadLevel(moon); state = 'playing'; r.bhMoon = bombList().includes('blackhole'); }
    render();
    for (const k of ['ice', 'thaw', 'upg', 'bhLocked', 'chipku', 'bhMoon']) if (r[k] === false) out.errors.push('new weapons: ' + k + ' ' + JSON.stringify(r));
    out.newWeapons = r;
    P().gunLv = {}; P().bombs = { grenade: 0, freeze: 0, chipku: 0, blackhole: 0 };
  }, 'newWeapons');
  // savaariyan: lagti hain, tez chalati hain, chot par tootti hain (jaan nahi jaati), glider dheere girata, rocket udata
  safe(() => {
    const r = {}, startL = i => { gameMode = 'adv'; checkpoint = null; resetRun(99); levelIndex = i; loadLevel(i); state = 'playing'; paused = false; };
    const runX = frames => { const x0 = player.x; for (let f = 0; f < frames; f++) { keys.ArrowRight = true; keys.ShiftLeft = true; player.invuln = 5; update(); } keys.ArrowRight = keys.ShiftLeft = false; return player.x - x0; };
    P().vehs = ['skate', 'glider', 'bike', 'rocket'];
    P().veh = ''; startL(0); const plain = runX(45);
    P().veh = 'bike'; startL(0); r.mounted = player.veh === 'bike'; const fast = runX(45); r.faster = fast > plain * 1.15;
    player.invuln = 0; player.star = 0; const l0 = lives; hurtPlayer(player); r.crash = !player.veh && !player.dying && lives === l0;
    P().veh = 'glider'; startL(0); player.y -= 200; player.vy = 2; keys.Space = true; for (let f = 0; f < 4; f++) update(); r.glide = player.vy <= 1.2; keys.Space = false;
    P().veh = 'rocket'; startL(0); r.rocketOff = !player.veh;
    const moon = LEVELS.findIndex(L => L.theme === 'moon');
    startL(moon); r.rocketMoon = player.veh === 'rocket';
    player.y -= 100; player.vy = 0; player.onGround = false; player.jumping = false; keys.Space = true; const y0 = player.y; for (let f = 0; f < 10; f++) update(); keys.Space = false; r.fly = player.y < y0;
    render();
    for (const k of Object.keys(r)) if (!r[k]) out.errors.push('vehicles: ' + k + ' ' + JSON.stringify(r));
    out.vehicles = r; P().veh = ''; P().vehs = [];
  }, 'vehicles');
  // challenge levels: banen, portal ho, ghadi time badhaye, peecha khade khiladi ko pakde
  out.chal = [];
  const unl = save.unlocked; save.unlocked = 99;
  for (const c of CHAL) safe(() => {
    startChal(c); state = 'playing'; paused = false; render();
    const r = { id: c.id, w: level.w, portal: !!portal, ok: false };
    if (c.kind === 'rush') {
      const k = chalClocks[0], t0 = timeLeft;
      r.clocks = chalClocks.length;
      if (k) { player.x = k.x; player.y = k.y; player.vy = 0; update(); }
      r.ok = r.portal && r.clocks >= 3 && timeLeft > t0 + 500;
    } else {
      const l0 = lives; let caught = false;
      for (let f = 0; f < 900 && !caught; f++) { player.invuln = 0; keys.ArrowRight = false; update(); caught = state !== 'playing' || lives < l0 || player.dying; }
      r.ok = r.portal && caught;
    }
    render();
    LEVELS.push(chalDef(c)); const e = {};
    try { botPlay(LEVELS.length - 1, e); } finally { LEVELS.pop(); }
    r.bot = { ok: e.ok, sec: Math.round(e.frames / 60), deaths: e.deaths, reach: e.reach, minLead: e.minLead };
    if (!r.ok) out.errors.push('challenge ' + c.id + ': ' + JSON.stringify(r));
    out.chal.push(r);
  }, 'chal ' + c.id);
  save.unlocked = unl; gameMode = 'adv';
  // naye worlds 4-9: har chaal khud jaancho
  safe(() => {
    const r = {}, startL = i => { gameMode = 'adv'; checkpoint = null; resetRun(99); levelIndex = i; loadLevel(i); state = 'playing'; paused = false; AUTOBOT = false; };
    const tick = (n, f) => { for (let k = 0; k < n; k++) { if (f) f(); update(); } };
    r.count = LEVELS.length - NW; r.bosses = RUSH.length;
    // samundar: saans khatam = jaan gayi; bulbula = saans wapas
    startL(wsIdx(4)); r.water = !!level.water && curDef.X.vents.length > 2;
    player.x = 40 * TILE; player.y = 10 * TILE; const l0 = lives; let died = false;
    tick(1600, () => { player.invuln = 5; if (state !== 'playing') died = true; });
    r.drown = died || lives < l0;
    startL(wsIdx(4)); player.x = 40 * TILE; player.y = 10 * TILE; update(); player.air = 100;
    wObj.bub.push({ x: player.x + 11, y: player.y + 14, r: 10 }); update(); r.bubble = player.air > 300;
    // neon: wall jump + switch darwaza
    startL(wsIdx(5));
    let wx = -1; for (let tx = 20; tx < level.w - 2 && wx < 0; tx++) if (level.grid[9][tx] === 'B' && level.grid[14][tx] === 'B' && level.grid[14][tx - 1] === '.') wx = tx;
    if (wx > 0) { player.x = wx * TILE - player.w - 1; player.y = 11 * TILE; player.vy = 1; player.onGround = false; player.coyote = 0; press('Space'); keys.Space = true; update(); keys.Space = false; r.wallJump = player.vy < -6; } else r.wallJump = 'no wall';
    let sl = -1; for (let k = wsIdx(5); k < wsIdx(6) && sl < 0; k++) { startL(k); if (wObj.sw.length) sl = k; }
    if (sl >= 0) { const s = wObj.sw[0]; player.x = s.x + 4; player.y = 15 * TILE - player.h; player.vy = 0; tick(3); r.door = s.on && level.grid[10][s.door] === '.'; } else r.door = 'no switch';
    // jwalamukhi: lava jwaar
    startL(wsIdx(6) + 6); const l1 = lives; player.x = 30 * TILE; player.y = 15 * TILE - player.h; player.invuln = 0; player.star = 0; player.shield = false; player.leaf = false;
    wObj.t = 250; tick(2); r.tide = lives < l1 || player.dying || player.invuln > 0;
    // antariksh: kam gravity, oxygen ghatta hai, jetpack; Space Suit ke bina nahi
    startL(wsIdx(7)); const a0 = player.air; tick(10); r.o2 = player.air < a0 && curDef.grav === 0.5;
    P().suit = 0; P().parts = {}; P().sikke = 20; gameMode = 'adv'; startFrom(wsIdx(7)); r.suitLock = state === 'suit'; render();
    suitItems()[0].act(); r.suitBuy = state !== 'suit' && P().sikke === 0 && levelIndex === wsIdx(7) && P().suit === 1;
    for (let f = 0; f < 400 && state === 'story'; f++) { press('Enter'); update(); }
    save.chars = save.chars.filter(c => c !== 'gubbu');
    startL(wsIdx(7) + 3); const gi = wObj.items.find(q => q.kind === 'gubbu');
    if (gi) { player.x = gi.x; player.y = gi.y; tick(2); } r.gubbu = save.chars.includes('gubbu');
    // ulta mahal: ulti gravity mein upar uthna
    startL(wsIdx(8)); const z = curDef.X.zones[0];
    if (z) { player.x = (z[0] + 2) * TILE; player.y = 12 * TILE; player.vy = 0; const y0 = player.y; tick(30); r.zone = player.y < y0 - 40; } else r.zone = 'no zone';
    // world khatam -> kahani -> agla world; World 9 -> jeet
    gameMode = 'adv'; startL(NW - 1); levelIndex = NW - 1; afterClear(); const st1 = state;
    for (let f = 0; f < 50 && state === 'story'; f++) finishStory();
    r.toW4 = st1 === 'story' && state === 'ready' && levelIndex === NW;
    startL(wsIdx(9) + 7); levelIndex = wsIdx(9) + 7; afterClear(); for (let f = 0; f < 50 && state === 'story'; f++) finishStory();
    r.win9 = state === 'win';
    // map ke panne
    gameMode = 'adv'; save.unlocked = LEVELS.length - 1;
    for (const m of [3, NW + 2, NW + 9, wsIdx(7) + 1, wsIdx(9) + 7]) { state = 'map'; mapSel = m; ui = []; render(); }
    r.map = true;
    render();
    for (const k of Object.keys(r)) if (r[k] !== true && k !== 'count' && k !== 'bosses') out.errors.push('worlds: ' + k + ' ' + JSON.stringify(r[k]));
    out.worlds = r; P().suit = 0; P().parts = {};
  }, 'worlds');
  // v30: ulti gravity, Mega Pack, Drone upgrade, savaari skins, version
  safe(() => {
    const r = {}, startL = i => { gameMode = 'adv'; checkpoint = null; resetRun(99); levelIndex = i; loadLevel(i); state = 'playing'; paused = false; AUTOBOT = false; };
    const tick = (n, f) => { for (let k = 0; k < n; k++) { if (f) f(); update(); } };
    let fl = -1; for (let k = wsIdx(8); k < wsIdx(8) + 5 && fl < 0; k++) { startL(k); if (wObj.flips.length) fl = k; }
    r.flipLevels = 0; for (let k = wsIdx(8); k < wsIdx(8) + 5; k++) { startL(k); if (wObj.flips.length) r.flipLevels++; }
    if (fl >= 0) {
      startL(fl); const f0 = wObj.flips[0], f1 = wObj.flips[1];
      player.x = f0.x + 2; player.y = 15 * TILE - player.h; player.vy = 0; player.invuln = 999;
      tick(2); const on = player.gflip;
      tick(70, () => { player.invuln = 999; }); render();
      r.flip = on && player.gflip && player.onGround && player.y < 4 * TILE && !player.dying;
      const x0 = player.x; keys.ArrowRight = true; tick(30, () => { player.invuln = 999; }); keys.ArrowRight = false;
      r.ceilWalk = player.x > x0 + 40 && player.y < 4 * TILE;
      player.x = f1.x + 2; player.y = 3 * TILE; tick(2);
      const off = !player.gflip; tick(70, () => { player.invuln = 999; });
      r.flipBack = off && player.onGround && player.y > 12 * TILE;
    } else r.flip = 'no flip level';
    // mega pack
    P().sikke = MEGA_PRICE; P().bombs = { grenade: 0, freeze: 0, chipku: 0, blackhole: 0 }; state = 'armory';
    armoryItems().find(x => x.pv === 'mega').act();
    r.mega = P().sikke === 0 && P().bombs.grenade === 2 && P().bombs.blackhole === 1;
    // drone upgrade
    P().drone = true; P().droneLv = 1; P().sikke = 30;
    armoryItems().find(x => x.pv === 'dupg').act(); armoryItems().find(x => x.pv === 'dupg').act();
    r.droneUp = droneLv() === 3 && P().sikke === 0 && !armoryItems().some(x => x.pv === 'dupg');
    // savaari skin
    P().vehs = ['skate']; P().vskins = []; P().vskin = {}; P().sikke = 5;
    armoryItems().find(x => x.pv === 'vskin:neon').act();
    r.vskin = P().vskin.skate === 'neon' && P().sikke === 0;
    for (let k = 0; k < armoryItems().length; k++) { menuSel = k; ui = []; render(); }
    // version / kya naya hai
    state = 'whatsnew'; menuSel = 0; render(); menuItems()[0].act(); r.whatsNew = state === 'title' && P().seenVer === GAME_VER;
    state = 'settings'; r.verBtn = menuItems().some(x => String(typeof x.label === 'function' ? x.label() : x.label).includes(GAME_VER));
    P().droneLv = 1; P().drone = false; P().vehs = []; P().vskins = []; P().vskin = {}; P().sikke = 0;
    for (const k of Object.keys(r)) if (r[k] !== true && k !== 'flipLevels') out.errors.push('v30: ' + k + ' ' + JSON.stringify(r[k]));
    out.v30 = r;
  }, 'v30');
  // saari screens
  for (const s of ['title', 'shop', 'armory', 'chars', 'map', 'settings', 'achievements', 'scores', 'modes', 'chal', 'suit', 'whatsnew', 'powers', 'padset']) {
    safe(() => { state = s; menuSel = 0; for (let k = 0; k < 14; k++) { menuSel = k; ui = []; render(); } out.screens.push(s); }, 'screen ' + s);
  }
  try { localStorage.setItem(SAVE_KEY, savedSave); } catch (e) {}
  const pre = document.createElement('pre'); pre.id = 'autotest'; pre.textContent = JSON.stringify(out); document.body.appendChild(pre);
}
window.addEventListener('error', e => { const pre = document.getElementById('autotest-errors') || Object.assign(document.createElement('pre'), { id: 'autotest-errors' });
  pre.textContent += (e.message || 'error') + ' @' + (e.lineno || '') + '\n'; if (!pre.parentNode && document.body) document.body.appendChild(pre); });

// ---- (dev) level ka naksha: index.html?dumplv=46&from=60&to=130 ----
if (/[?&]dumplv=\d+/.test(location.search)) setTimeout(() => {
  const q = k => +(new URLSearchParams(location.search).get(k) || 0);
  const i = q('dumplv') - 1; persist = function () {};
  resetRun(99); levelIndex = i; gameMode = 'adv'; loadLevel(i); state = 'playing';
  const x0 = q('from'), x1 = Math.min(level.w, q('to') || level.w), lines = [];
  lines.push(`L${i + 1} ${LEVELS[i].name} w=${level.w} theme=${level.themeName} grav=${typeof lvGrav === 'function' ? lvGrav() : '?'} def=${JSON.stringify(Object.fromEntries(Object.entries(curDef || {}).filter(([k, v]) => typeof v !== 'object')))} X=${curDef && curDef.X ? JSON.stringify(Object.fromEntries(Object.entries(curDef.X).map(([k, v]) => [k, Array.isArray(v) ? v.length : v]))) : '-'}`);
  let hdr = '   '; for (let x = x0; x < x1; x++) hdr += x % 10 === 0 ? String((x / 10) % 10) : ' '; lines.push(hdr);
  for (let y = 0; y < ROWS; y++) { let s = String(y).padStart(2) + ' '; for (let x = x0; x < x1; x++) s += (level.grid[y] && level.grid[y][x]) || '.'; lines.push(s); }
  const ent = (n, a) => (a || []).filter(o => o.x / TILE >= x0 && o.x / TILE < x1).forEach(o => lines.push(`${n} tx=${(o.x / TILE).toFixed(1)} ty=${(o.y / TILE).toFixed(1)} ${['kind', 'type', 'w', 'h', 'vx', 'range', 'dir'].filter(k => o[k] !== undefined).map(k => k + '=' + (typeof o[k] === 'number' ? +o[k].toFixed(2) : o[k])).join(' ')}`));
  for (const k of ['enemies', 'plats', 'springs', 'items', 'hazards', 'movers', 'fallers', 'switches', 'doors']) { try { ent(k, eval(k)); } catch (e) {} }
  const pre = document.createElement('pre'); pre.id = 'dump'; pre.textContent = lines.join('\n'); document.body.appendChild(pre);
}, 50);
// ---- (dev) khadda paar ho sakta hai? index.html?trylv=46&sx=76&gx=92&n=600 ----
if (/[?&]trylv=\d+/.test(location.search)) setTimeout(() => {
  const q = k => +(new URLSearchParams(location.search).get(k) || 0);
  const i = q('trylv') - 1, sx = q('sx'), gx = q('gx'), N = q('n') || 600; persist = function () {};
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let ok = 0, best = 0, bestPlan = '', okPlan = '';
  for (let t = 0; t < N; t++) {
    resetRun(99); levelIndex = i; gameMode = 'adv'; loadLevel(i); state = 'playing'; paused = false; AUTOBOT = true;
    const p = player; p.x = sx * TILE; p.y = 13 * TILE; p.vx = 0; p.vy = 0;
    for (let f = 0; f < 30; f++) { p.star = 9999; update(); } // zameen par tik jao
    // plan: [kab dabao, kitni der dabaye rakho] x 3, peeche se daud ke aana (run-up)
    const plan = [], back = Math.floor(rnd() * 40);
    let f0 = back; for (let k = 0; k < 3; k++) { f0 += 4 + Math.floor(rnd() * 70); plan.push([f0, 1 + Math.floor(rnd() * 60)]); }
    let maxX = 0, died = false;
    for (let f = 0; f < 700; f++) {
      if (state !== 'playing') { died = state === 'dying'; break; }
      p.star = 9999; timeLeft = 99999;
      for (const k of ['ArrowRight', 'ArrowLeft', 'ShiftLeft', 'Space']) keys[k] = false;
      if (f < back) keys.ArrowLeft = true; else keys.ArrowRight = true;
      keys.ShiftLeft = true;
      for (const [a, h] of plan) { if (f === a) { keys.Space = true; pressed.add('Space'); } else if (f > a && f < a + h) keys.Space = true; }
      if (q('tap') && f % q('tap') === 0) { keys.Space = true; pressed.add('Space'); } // tairna: baar-baar dabao
      update();
      if (p.dying) { died = true; break; }
      maxX = Math.max(maxX, p.x);
      if (p.onGround && p.x >= gx * TILE) break;
    }
    const win = !died && player.onGround && player.x >= gx * TILE;
    if (win) { ok++; if (!okPlan) okPlan = JSON.stringify({ back, plan }); }
    if (maxX > best) { best = maxX; bestPlan = JSON.stringify({ back, plan, died }); }
  }
  AUTOBOT = false;
  const pre = document.createElement('pre'); pre.id = 'dump';
  pre.textContent = `L${i + 1}: ${ok}/${N} koshish paar (khaana ${gx}). sabse door ${(best / TILE).toFixed(1)}. ${okPlan ? 'jeeta: ' + okPlan : 'best: ' + bestPlan}`;
  document.body.appendChild(pre);
}, 50);
// ---- (dev) poora level tukdon mein: index.html?sweeplv=46&n=150 ----
if (/[?&]sweeplv=\d+/.test(location.search)) setTimeout(() => {
  const q = k => +(new URLSearchParams(location.search).get(k) || 0);
  const i = q('sweeplv') - 1, N = q('n') || 150; persist = function () {};
  resetRun(99); levelIndex = i; gameMode = 'adv'; loadLevel(i);
  const W0 = level.w, stand = x => { for (let y = 2; y < ROWS; y++) if (isSolid(x, y)) return (!isSolid(x, y - 1) && !isSolid(x, y - 2)) ? y : -1; return -1; };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fails = [], lines = []; let wins = 0, tried = 0;
  for (let s = 3; s < W0 - 14; s += 6) {
    let sx = s; while (sx < s + 6 && stand(sx) < 0) sx++; if (stand(sx) < 0) continue;
    let gx = sx + 10; while (gx < W0 - 2 && stand(gx) < 0) gx++;
    tried++; let ok = false, best = 0;
    let cnt = 0;
    for (let t = 0; t < N; t++) { ok = false;
      resetRun(99); levelIndex = i; loadLevel(i); state = 'playing'; paused = false; AUTOBOT = true;
      const p = player; p.x = sx * TILE + 4; p.y = stand(sx) * TILE - p.h - 1; p.vx = 0; p.vy = 0;
      const plan = [], back = Math.floor(rnd() * 30);
      let f0 = back; for (let k = 0; k < 4; k++) { f0 += 4 + Math.floor(rnd() * 60); plan.push([f0, 1 + Math.floor(rnd() * 60)]); }
      const hug = rnd() < 0.5; // deewar se chipke raho (wall jump)
      for (let f = 0; f < 600; f++) {
        if (state !== 'playing' || p.dying) break;
        p.star = 9999; timeLeft = 99999; p.air = 9999;
        for (const k of ['ArrowRight', 'ArrowLeft', 'ShiftLeft', 'Space']) keys[k] = false;
        if (f < back) keys.ArrowLeft = true; else if (hug || !(p.wjT > 0)) keys.ArrowRight = true;
        keys.ShiftLeft = true;
        for (const [a, h] of plan) { if (f === a) { keys.Space = true; pressed.add('Space'); } else if (f > a && f < a + h) keys.Space = true; }
        update();
        best = Math.max(best, p.x / TILE);
        if (p.onGround && p.x >= gx * TILE) { ok = true; break; }
      }
      if (ok) cnt++;
    }
    if (cnt) wins++; if (cnt / N < 0.08) fails.push(`${sx}->${gx} ${cnt}/${N} (door ${best.toFixed(1)})`);
  }
  AUTOBOT = false;
  const pre = document.createElement('pre'); pre.id = 'dump';
  const tanks = (curDef.X && curDef.X.tanks || []).map(t => t[0]).sort((a, b) => a - b);
  pre.textContent = `L${i + 1} ${LEVELS[i].name}: ${wins}/${tried} tukde paar. ${fails.length ? 'MUSHKIL (<8%): ' + fails.join(', ') : 'koi bahut mushkil nahi'}${tanks.length ? ' | o2 tanks: ' + tanks.join(',') + ' air=' + AIRMAX() : ''}`;
  document.body.appendChild(pre);
}, 50);
