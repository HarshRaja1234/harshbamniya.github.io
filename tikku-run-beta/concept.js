// Tikku Run - DEV concept chitra (game mein load nahi hota; sirf index.html?concept=anim / ?concept=bg par).
// Ye dikhata hai ki agla graphics kaam (asli chaal + gehrai wala background) kaisa dikhega.
(function () {
  const mode = (location.search.match(/concept=(\w+)/) || [])[1];
  if (!mode) return;
  persist = function () {};
  resetRun(99); levelIndex = 0; gameMode = 'adv'; loadLevel(0); state = 'playing'; update = function () {};
  const th = level.theme;
  const lbl = (s, x, y, sz = 15, c = '#fff') => text(s, x, y, sz, c);

  // ---- naye jode wale pair: kulha -> ghutna -> pair ----
  function leg(hx, hy, a1, a2, col, L = 5.2) {
    const kx = hx + Math.sin(a1) * L, ky = hy + Math.cos(a1) * L;
    const fx = kx + Math.sin(a1 - a2) * L, fy = ky + Math.cos(a1 - a2) * L;
    ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(fx + 1.6, fy, 3.2, 2, 0, 0, Math.PI * 2); ctx.fill();
  }
  // naya kirdaar: purane dabbe wale pair kaat kar, jode wale pair + jhukaav + squash/stretch
  function hero2(kind, x, by, sc, pose) {
    const P = CHAR_LOOK[kind];
    ctx.save(); ctx.translate(x, by); ctx.scale(sc, sc);
    const lift = pose.lift || 0;
    // pair (peeche wala thoda gehra)
    ctx.save(); ctx.translate(0, -lift);
    leg(-3, -7, pose.l2[0], pose.l2[1], shade(P.leg, -25));
    ctx.restore();
    // shareer: purana drawHero, par pairon ka hissa kaat kar
    ctx.save(); ctx.translate(0, -lift); ctx.rotate(pose.lean || 0);
    const oldLeg = P.leg; P.leg = 'rgba(0,0,0,0)'; // purane dabbe wale pair chhupao
    try { drawHero(0, 0, 1, pose.anim || 0, { kind, running: false, scarf: '#2e9d5b', sx: pose.sx, sy: pose.sy, vy: pose.vy || 0 }); } finally { P.leg = oldLeg; }
    ctx.restore();
    ctx.save(); ctx.translate(0, -lift); leg(3, -7, pose.l1[0], pose.l1[1], P.leg); ctx.restore();
    ctx.restore();
  }
  function shade(hex, amt) { const n = parseInt(hex.slice(1), 16); const c = s => Math.max(0, Math.min(255, (n >> s & 255) + amt)); return `rgb(${c(16)},${c(8)},${c(0)})`; }

  function drawAnim() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBackground(th, 0);
    ctx.fillStyle = 'rgba(10,15,35,0.55)'; ctx.fillRect(0, 0, W, H);
    lbl('1. ASLI JAISI CHAAL (animation) - kaise banaunga', W / 2, 28, 22, '#ffd54f');
    // --- abhi ---
    lbl('ABHI: pair = 2 chhote dabbe, bas aage-peeche khiskte hain', W / 2, 62, 15, '#ff8a80');
    for (let i = 0; i < 6; i++) { const x = 120 + i * 140; ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x - 55, 72, 110, 110);
      ctx.save(); ctx.translate(x, 168); ctx.scale(2.2, 2.2); drawHero(0, 0, 1, i * 1.05, { kind: 'fox', running: true, scarf: '#2e9d5b' }); ctx.restore(); }
    // --- naya daud chakkar ---
    lbl('NAYA: ghutne mudenge, shareer aage jhukega, upar-neeche uchhlega (6 frame ka daud-chakkar)', W / 2, 206, 15, '#b9f6ca');
    for (let i = 0; i < 6; i++) {
      const p = i / 6 * Math.PI * 2, x = 120 + i * 140;
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x - 55, 216, 110, 116);
      const l1 = [Math.sin(p) * 0.9, 0.2 + Math.max(0, Math.sin(p + 1.4)) * 1.3];
      const l2 = [Math.sin(p + Math.PI) * 0.9, 0.2 + Math.max(0, Math.sin(p + Math.PI + 1.4)) * 1.3];
      hero2('fox', x, 318, 2.2, { l1, l2, lean: 0.12, lift: Math.abs(Math.cos(p)) * 2.2, anim: p });
      lbl(`${i + 1}`, x + 44, 232, 12, 'rgba(255,255,255,0.5)');
    }
    // --- koodna ---
    lbl('NAYA KOODNA: baithna -> khinchna -> hawa mein -> girke dabna (squash & stretch)', W / 2, 350, 15, '#b9f6ca');
    const J = [
      ['1 baitho', { l1: [0.9, 1.9], l2: [0.7, 1.8], sx: 1.15, sy: 0.82, lean: 0.05 }, 0],
      ['2 uchhlo', { l1: [-0.15, 0.1], l2: [0.2, 0.2], sx: 0.86, sy: 1.18, lean: -0.05 }, 10],
      ['3 hawa mein', { l1: [0.9, 1.6], l2: [-0.4, 0.9], lean: 0.1 }, 28],
      ['4 utarna', { l1: [0.3, 0.4], l2: [-0.2, 0.3], sx: 0.95, sy: 1.06 }, 14],
      ['5 girke dabo', { l1: [0.8, 1.7], l2: [0.6, 1.6], sx: 1.22, sy: 0.78 }, 0],
      ['6 khade', { l1: [0.1, 0.15], l2: [-0.1, 0.15] }, 0],
    ];
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.setLineDash([4, 5]); ctx.lineWidth = 2; ctx.beginPath();
    J.forEach(([, , h], i) => { const x = 120 + i * 140, y = 488 - h * 1.6 - 20; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.setLineDash([]);
    J.forEach(([n, pose, h], i) => { const x = 120 + i * 140; drawShadow(x, 488, 16 - h * 0.15); hero2('fox', x, 488 - h * 1.6, 1.75, pose); lbl(n, x, 512, 14, '#fff'); });
    lbl('+ poonch, kaan, scarf hawa ke hisaab se lehrayenge  ·  khade rehne par saans + idhar-udhar dekhna  ·  dushman bhi isi tarah', W / 2, 532, 13, 'rgba(255,255,255,0.75)');
  }

  // ---- 6 parat wala background ----
  function ridge(y, amp, f, seed, col, par, cx) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) { const wx = x + cx * par; ctx.lineTo(x, y - Math.abs(Math.sin(wx * f + seed)) * amp - Math.sin(wx * f * 2.3 + seed * 2) * amp * 0.35); }
    ctx.lineTo(W, H); ctx.fill();
  }
  function drawBg() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const cx = 300;
    // 1 aasmaan
    let g = ctx.createLinearGradient(0, 0, 0, H * 0.7); g.addColorStop(0, '#2f6fd8'); g.addColorStop(0.55, '#7fc4f5'); g.addColorStop(1, '#ffe9c9');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); const sg = ctx.createRadialGradient(760, 110, 20, 760, 110, 170); sg.addColorStop(0, 'rgba(255,255,240,0.95)'); sg.addColorStop(0.3, 'rgba(255,240,190,0.35)'); sg.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = sg; ctx.fillRect(560, 0, 400, 300); ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.arc(760, 110, 32, 0, 7); ctx.fill(); ctx.restore();
    for (const [x, y] of [[150, 90], [420, 60], [600, 150]]) ctx.drawImage(gCloud.anime, x - 40, y - 52);
    // 2 door ke barf wale pahaad: neela-bhoora pahaad, chotiyon par barf, neeche dhundh
    const far = () => { ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 6) { const wx = x + cx * 0.05; ctx.lineTo(x, 330 - Math.abs(Math.sin(wx * 0.006 + 1)) * 150 - Math.sin(wx * 0.017 + 2) * 30); } ctx.lineTo(W, H); ctx.closePath(); };
    g = ctx.createLinearGradient(0, 170, 0, 330); g.addColorStop(0, '#8da3c8'); g.addColorStop(1, '#a9bbd8'); ctx.fillStyle = g; far(); ctx.fill();
    g = ctx.createLinearGradient(0, 170, 0, 260); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.55, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; far(); ctx.fill();
    ctx.fillStyle = 'rgba(60,80,130,0.18)'; // pahaad ki dhalaan ki chhaya (daayen taraf)
    for (let x = 0; x <= W; x += 6) { const wx = x + cx * 0.05; const y = 330 - Math.abs(Math.sin(wx * 0.006 + 1)) * 150 - Math.sin(wx * 0.017 + 2) * 30; if (Math.cos(wx * 0.006 + 1) * Math.sin(wx * 0.006 + 1) < 0) ctx.fillRect(x, y, 6, 330 - y); }
    g = ctx.createLinearGradient(0, 240, 0, 340); g.addColorStop(0, 'rgba(255,244,228,0)'); g.addColorStop(1, 'rgba(255,244,228,0.7)'); ctx.fillStyle = g; ctx.fillRect(0, 240, W, 100);
    // 3 beech ke hare pahaad
    ridge(375, 70, 0.009, 2, '#6fae7d', 0.2, cx);
    g = ctx.createLinearGradient(0, 330, 0, 400); g.addColorStop(0, 'rgba(225,240,255,0)'); g.addColorStop(1, 'rgba(225,240,255,0.45)'); ctx.fillStyle = g; ctx.fillRect(0, 330, W, 70);
    // 4 jungle ki ped-pankti (silhouette)
    ctx.fillStyle = '#3f7d4f';
    for (let i = 0; i < 40; i++) { const x = ((i * 47 - cx * 0.4) % 1000 + 1000) % 1000 - 20, h = 30 + (i * 37) % 30; ctx.beginPath(); ctx.arc(x, 400 - h, 18 + (i % 3) * 5, 0, 7); ctx.fill(); ctx.fillRect(x - 2, 400 - h, 4, h); }
    ctx.fillRect(0, 398, W, 30);
    // 5 paas ke ped (abhi wale, roshni ke saath)
    for (let i = 0; i < 5; i++) roundTree(80 + i * 210, 452, 130, '#6d4c41', '#4caf50');
    // zameen (khel wali parat)
    ctx.fillStyle = '#4caf50'; ctx.fillRect(0, 452, W, 12); ctx.fillStyle = '#8d5a33'; ctx.fillRect(0, 464, W, 80);
    ctx.fillStyle = gTex.soil; ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.5; ctx.fillRect(0, 464, W, 80); ctx.restore();
    ctx.save(); ctx.translate(430, 452); ctx.scale(1.6, 1.6); drawHero(0, 0, 1, frame * 0.2, { kind: 'fox', running: true, scarf: '#2e9d5b' }); ctx.restore();
    // 6 sabse aage: dhundhle patte aur ghaas (camera focus jaisa)
    ctx.save(); if ('filter' in ctx) ctx.filter = 'blur(5px)';
    ctx.fillStyle = 'rgba(20,70,35,0.9)';
    for (const [x, s] of [[-20, 1.3], [880, 1.5], [700, 0.9]]) { ctx.beginPath(); for (let k = 0; k < 7; k++) { const a = -1.9 + k * 0.32; ctx.moveTo(x, H + 10); ctx.quadraticCurveTo(x + Math.cos(a) * 60 * s, H - 70 * s, x + Math.cos(a) * 110 * s, H - Math.abs(Math.sin(a)) * 150 * s); ctx.lineTo(x + Math.cos(a) * 110 * s + 10, H - Math.abs(Math.sin(a)) * 150 * s + 8); ctx.closePath(); } ctx.fill(); }
    ctx.restore();
    // labels
    const tag = (s, x, y) => { ctx.fillStyle = 'rgba(0,0,0,0.55)'; const w = s.length * 7.2 + 16; rr(x - w / 2, y - 13, w, 22, 6); ctx.fill(); lbl(s, x, y + 3, 13, '#fff'); };
    lbl('2. GEHRAI WALA BACKGROUND (6 parat) - kaise banaunga', W / 2, 28, 22, '#1a237e');
    tag('1 aasmaan + suraj: hilta nahi', 150, 150);
    tag('2 door ke barf wale pahaad: bahut dheere (5%)', 300, 205);
    tag('3 beech ke pahaad: dheere (20%)', 640, 290);
    tag('4 jungle ki pankti: 40%', 200, 345);
    tag('5 paas ke ped: 60%', 760, 395);
    tag('khel ki zameen + Tikku: 100%', 520, 500);
    tag('6 sabse aage dhundhle patte: 130% (focus effect)', 760, 520);
  }

  setTimeout(() => { render = mode === 'bg' ? drawBg : drawAnim; }, 60);
})();
