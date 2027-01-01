// asli3d.js - asli 3D: three.js duniya (gehrai wali zameen, ped, GLB kirdaar). Khel ka hisaab 2D hi rehta hai; z=0 ka tal bilkul 2D canvas se milta hai.
import * as THREE from 'three';
import { GLTFLoader } from './three/jsm/loaders/GLTFLoader.js';
import * as SK from './three/jsm/utils/SkeletonUtils.js';
import { RoomEnvironment } from './three/jsm/environments/RoomEnvironment.js';
const Q = new URLSearchParams(location.search), V = '?v=' + (window.T3V || 1), D = 1100, ZF = 22, ZB = -170, rad = Math.PI / 180;
const A = window.A3D = { ok: false, req: [], use: false, slow: 0, off(why) { A.ok = false; A.why = why; } };
let R, cam3, sW, sC, env, last = performance.now(), dt = 0;
const loader = new GLTFLoader(), models = new Map(), tex = new Map(), TL = new THREE.TextureLoader();
function T(src, rep) { let t = tex.get(src); if (t) return t; t = TL.load(src + V, () => { t.ok = true; }, undefined, () => { t.bad = true; }); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = rep || THREE.RepeatWrapping; t.anisotropy = 4; tex.set(src, t); return t; }
function model(n) { let m = models.get(n); if (m) return m.scene ? m : null; m = {}; models.set(n, m); loader.load('glb/' + n + '.glb' + V, g => {
  const b = new THREE.Box3().setFromObject(g.scene); g.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; const s = o.material; if (s && s.map) s.map.anisotropy = 4; if (s) { s.envMapIntensity = 0.55; if (s.metalness > 0.6) s.metalness = 0.6; } } if (/^Icosphere/.test(o.name)) o.visible = false; });
  m.h = Math.max(0.01, b.max.y - b.min.y); m.y0 = b.min.y; m.w = b.max.x - b.min.x; m.clips = {}; for (const c of g.animations) m.clips[c.name] = c; m.scene = g.scene; }, undefined, () => { m.bad = true; }); return null; }
A.model = n => A.ok && !!model(n); A.bad = n => { const m = models.get(n); return !!(m && m.bad); };

// ---------------- duniya ke roop ----------------
const LITE = Q.has('halka3d'), tree = (n, h, sp, z0 = -250, z1 = -820, y = 0, fl = 0) => ({ n, h, sp, z0, z1, y, fl });
const W3 = {
  day: [tree('jungle_ped', 360, 230), tree('jungle_ped', 300, 520, -210, -260), tree('mushroom', 34, 330, -60, -150)], jungle: [tree('jungle_ped', 390, 170), tree('baans', 190, 300, -200, -330), tree('mushroom', 34, 300, -60, -150)],
  temple: [tree('jungle_ped', 360, 260), tree('mandir_khamba', 200, 420, -210, -360), tree('baans', 200, 380, -220, -380)], sunset: [tree('laal_chattaan', 330, 520, -480, -900), tree('gufa_patthar_1', 80, 420, -190, -300)],
  autumn: [tree('patjhad_ped', 330, 250), tree('patjhad_ped_laal', 300, 420)], night: [tree('jungle_ped', 360, 220), tree('bada_kaala_ped', 430, 1100, -420, -600), tree('mushroom', 34, 330, -60, -150)],
  snow: [tree('barf_ped', 250, 150, -210, -760), tree('barf_dher', 60, 300, -190, -300)], icecave: [tree('rang_crystal_cyan', 130, 210, -190, -520)], cave: [tree('rang_crystal_violet', 130, 260, -190, -520), tree('rang_crystal_cyan', 110, 330, -190, -420)],
  crystal: [tree('rang_crystal_gulabi', 190, 230, -200, -560), tree('rang_crystal_violet', 230, 260, -260, -640), tree('rang_crystal_cyan', 120, 300, -190, -360)], desert: [tree('cactus', 150, 330, -190, -620), tree('laal_chattaan', 260, 900, -600, -900)],
  candy: [tree('lollipop_pink', 250, 330, -200, -560), tree('lollipop_neela', 210, 390, -200, -520), tree('mithai_ghar_pink', 230, 900, -330, -560), tree('mithai_ghar_neela', 230, 1100, -330, -600)],
  city: [tree('neon_imarat_1', 600, 520, -620, -1000), tree('neon_imarat_2', 520, 640, -620, -1000), tree('neon_imarat_3', 480, 700, -560, -900)], neon: [tree('neon_imarat_2', 560, 560, -620, -1000), tree('neon_imarat_3', 500, 620, -560, -940)],
  water: [tree('moonga_pankha', 110, 210, -190, -520), tree('moonga_shaakh', 100, 240, -190, -460), tree('moonga_gol', 70, 260, -190, -420), tree('samundri_ghaas', 170, 190, -190, -560)], deepsea: [tree('samundri_ghaas', 170, 260, -190, -520), tree('moonga_shaakh', 100, 380, -190, -420)],
  lava: [tree('magmo_patthar', 70, 300, -190, -420), tree('gufa_patthar_1', 150, 340, -210, -560)], volcano: [tree('gufa_patthar_2', 190, 300, -210, -560), tree('magmo_patthar', 70, 340, -190, -380)], storm: [tree('qila_khamba', 330, 380, -230, -520), tree('gufa_patthar_2', 90, 420, -190, -300)],
  moon: [tree('gufa_patthar_1', 90, 330, -190, -560)], space: [tree('asteroid_1', 120, 330, -300, -800, 0, 1), tree('asteroid_2', 90, 380, -240, -700, 0, 1)], sky: [tree('hawa_dweep_1', 260, 620, -420, -900, 0, 1), tree('safed_baadal_1', 90, 420, -240, -800, 0, 1)],
  clouds: [tree('safed_khamba', 330, 360, -210, -480), tree('safed_baadal_2', 100, 330, -240, -800, 0, 1)], ulta: [tree('mandir_khamba', 260, 420, -220, -420)] };
const FLOAT = new Set(['sky', 'space', 'clouds']), DARK = { night: [.62, '#7f9fff', '#2a3566'], moon: [.95, '#e8ecff', '#2a2f55'], space: [.95, '#e8dcff', '#4a3a80'], deepsea: [.7, '#7fc4ff', '#1b4468'], cave: [.75, '#c9a8ff', '#4a3b78'], storm: [.75, '#a8b8e8', '#39476a'], neon: [.8, '#ff9ae0', '#3f3a80'], city: [.8, '#9ad8ff', '#3a4080'], ulta: [.9, '#ffd9a0', '#5a3a90'], volcano: [.95, '#ffa060', '#6a3020'], lava: [1.1, '#ffb070', '#7a4028'], icecave: [1, '#d8f2ff', '#4a86b0'] };
const GREEN = new Set(['day', 'jungle', 'temple', 'sunset', 'autumn', 'night', 'sky']);

function init() {
  const c = document.createElement('canvas'); R = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const gl = R.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); if (x && /swiftshader|llvmpipe|software/i.test(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) && !Q.has('zabardasti')) return A.off('software');
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); A.lost = true; }); c.addEventListener('webglcontextrestored', () => { A.lost = false; });
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.08; R.autoClear = false; R.setPixelRatio(1);
  cam3 = new THREE.PerspectiveCamera(2 * Math.atan(H / 2 / D) / rad, W / H, 60, 4200); const pm = new THREE.PMREMGenerator(R); env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  sC = new THREE.Scene(); sC.environment = env; sC.environmentIntensity = .38; const h = new THREE.HemisphereLight('#cfdcf5', '#7a6450', .85), s = new THREE.DirectionalLight('#fff0d6', 2.7), r = new THREE.DirectionalLight('#bcd6ff', 1.7); s.position.set(-.55, .9, .9); r.position.set(.8, .6, -.9); sC.add(h, s, r, s.target, r.target);
  sW = null; A.size(); A.ok = true;
}
A.size = () => { if (R) R.setSize(Math.round(W * T3.R), Math.round(H * T3.R), false); };

// ---------------- level se 3D ----------------
let cur = null, lv = null, sig = '', nm = '', bg, mid, inst = [];
class Geo { constructor() { this.p = []; this.u = []; this.c = []; this.n = []; this.i = []; }
  q(a, b, c, d, u0, v0, u1, v1, n, c0 = 1, c1 = c0) { const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); for (let i = 0; i < 4; i++) { this.n.push(...n); const s = i < 2 ? c0 : c1; this.c.push(s, s, s); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  mesh(m) { const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); g.setIndex(this.i); const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o; } }
const mat3 = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t, roughness: .92, metalness: 0, vertexColors: true, envMapIntensity: .35, ...o });
let atlas = null, atlasK = '';
function wallTex() { const k = khandhar(); if (atlasK === k.m) return atlas; atlasK = k.m; const c = document.createElement('canvas'); c.width = 6 * 128; c.height = 256; const x = c.getContext('2d'); for (let v = 0; v < 6; v++) { x.drawImage(khTile(k, 0, v), v * 128, 0, 128, 128); x.drawImage(khTile(k, 1, v), v * 128, 128, 128, 128); } atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; return atlas; }
function signature() { let b = 0, g = 0; for (let y = 0; y < ROWS; y++) { const r = level.grid[y]; for (let x = 0; x < level.w; x++) { if (r[x] === 'B') b += 1 + (x * 7 + y) % 13; else if (r[x] === '#') g += 1 + (x * 5 + y) % 11; } } return b + '_' + g; }
const isGr = t => t === '#' || t === 'I' || t === 'J';
function build() {
  if (sW) sW.traverse(o => { if (o.geometry && !o.isInstancedMesh) o.geometry.dispose(); });
  cur = level.grid; lv = level; sig = signature(); nm = t3Theme(level.theme); inst = [];
  sW = new THREE.Scene(); sW.environment = env; const dk = DARK[nm] || [1.15, '#fff0d0', '#93a889']; sW.environmentIntensity = .5 * dk[0];
  const h = new THREE.HemisphereLight(dk[1], dk[2], 1.25 * dk[0]), s = new THREE.DirectionalLight(dk[1], 2.3 * dk[0]); s.position.set(-.6, 1, .75); sW.add(h, s, s.target);
  const zt = T('teend/z_' + nm + '.webp'), ut = T('teend/u_' + nm + '.webp', THREE.MirroredRepeatWrapping), G = level.grid, F = new Geo(), U = new Geo(), L = new Geo(), B = new Geo(), tops = [];
  const at = (x, y) => x < 0 || x >= level.w ? '#' : y < 0 ? '.' : y >= ROWS ? '#' : G[y][x], S = TILE;
  for (let ty = 0; ty < ROWS; ty++) for (let tx = -14; tx < level.w + 14; tx++) {
    const out = tx < 0 || tx >= level.w, t = out ? (ty >= 15 ? '#' : '.') : G[ty][tx], x = tx * S, y = -ty * S;
    if (isGr(t)) {
      let e = 0; while (e < 6 && ty - e - 1 >= 0 && isGr(out ? (ty - e - 1 >= 15 ? '#' : '.') : G[ty - e - 1][tx])) e++;
      const u = ((tx % 8) + 8) % 8 / 8, r = e ? 1 + (e - 1) % 3 : 0, v0 = 1 - (29 + 72 * r) / 317, v1 = 1 - (29 + 72 * (r + 1)) / 317, sh = 1 - Math.min(.42, e * .10);
      F.q([x, y - S, ZF], [x + S, y - S, ZF], [x + S, y, ZF], [x, y, ZF], u, v1 + .002, u + .125, v0, [0, 0, 1], sh - .08, sh);
      if (!e && !(out && ty !== 15)) { U.q([x, y, ZF], [x + S, y, ZF], [x + S, y, ZB], [x, y, ZB], x / 150, 0, (x + S) / 150, 1.3, [0, 1, 0], 1.02, .74); L.q([x, y - 7, ZF + .6], [x + S, y - 7, ZF + .6], [x + S, y + 13, ZF + .6], [x, y + 13, ZF + .6], u, 1 - 45 / 317, u + .125, 1, [0, .5, .86], 1); if (!out) tops.push(x, y); }
      const lt = out ? '#' : at(tx - 1, ty), rt = out ? '#' : at(tx + 1, ty);
      if (!isGr(lt)) F.q([x, y - S, ZB], [x, y - S, ZF], [x, y, ZF], [x, y, ZB], 0, v1, .6, v0, [-1, 0, 0], sh * .72); if (!isGr(rt)) F.q([x + S, y - S, ZF], [x + S, y - S, ZB], [x + S, y, ZB], [x + S, y, ZF], 0, v1, .6, v0, [1, 0, 0], sh * .72);
      if (!out && ty < ROWS - 1 && !isGr(at(tx, ty + 1))) F.q([x, y - S, ZB], [x + S, y - S, ZB], [x + S, y - S, ZF], [x, y - S, ZF], u, v1, u + .125, v0, [0, -1, 0], .45);
    } else if (t === 'B' && !floatB(tx, ty)) {
      const hs = (hash2(tx, ty) >>> 3) % 6, op = at(tx, ty - 1), top = op !== 'B' && !isGr(op), u = hs / 6, w = 1 / 6, v = top ? 0 : .5, f = 14, b = -74;
      B.q([x, y - S, f], [x + S, y - S, f], [x + S, y, f], [x, y, f], u + .002, v + .004, u + w - .002, v + .496, [0, 0, 1], 1);
      if (top) B.q([x, y, f], [x + S, y, f], [x + S, y, b], [x, y, b], u + .004, .42, u + w - .004, .48, [0, 1, 0], 1.1, .85);
      const l = at(tx - 1, ty), r = at(tx + 1, ty); if (l !== 'B' && !isGr(l)) B.q([x, y - S, b], [x, y - S, f], [x, y, f], [x, y, b], u + .002, v + .004, u + w - .002, v + .496, [-1, 0, 0], .7); if (r !== 'B' && !isGr(r)) B.q([x + S, y - S, f], [x + S, y - S, b], [x + S, y, b], [x + S, y, f], u + .002, v + .004, u + w - .002, v + .496, [1, 0, 0], .7);
      const d = at(tx, ty + 1); if (d !== 'B' && !isGr(d)) B.q([x, y - S, b], [x + S, y - S, b], [x + S, y - S, f], [x, y - S, f], u + .002, .5, u + w - .002, .6, [0, -1, 0], .5); }
  }
  const lava = nm === 'lava' || nm === 'volcano' || nm === 'city' || nm === 'neon' || nm === 'ulta';
  sW.add(F.mesh(mat3(zt)), U.mesh(mat3(ut)), B.mesh(mat3(wallTex())), L.mesh(mat3(zt, { transparent: false, alphaTest: .45, side: THREE.DoubleSide, ...(lava ? { emissive: '#ffffff', emissiveMap: zt, emissiveIntensity: .8 } : {}) })));
  // ghaas ke guchhe (halke card)
  if (GREEN.has(nm) && tops.length) { const n = Math.min(1500, tops.length / 2 * 3), g = new THREE.PlaneGeometry(1, 1); g.translate(0, .5, 0); const tt = T('teend/jhaadi.webp'), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: tt, alphaTest: .4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .3 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), tint = { autumn: '#ffb060', sunset: '#ffe08a', night: '#9ad0c8' }[nm] || '#ffffff'; m.frustumCulled = false;
    for (let i = 0; i < n; i++) { const k = Math.floor(i / 3) * 2 % tops.length, h2 = hash2(i, 71) >>> 0, z = i % 3 ? -30 - (h2 % 130) : 14 + (h2 % 7), s2 = 13 + (h2 >>> 8) % 13; e.set(-.12, ((h2 >>> 5) % 100) / 100 - .5, 0); M.compose(new THREE.Vector3(tops[k] + (h2 >>> 12) % 32, tops[k + 1] - 1, z), q.setFromEuler(e), new THREE.Vector3(s2, s2, 1)); m.setMatrixAt(i, M); m.setColorAt(i, c.set(tint).multiplyScalar(.75 + ((h2 >>> 9) % 40) / 100)); } sW.add(m); }
  // door ki zameen
  mid = null; if (!FLOAT.has(nm)) { const mt = T('teend/u_' + nm + '.webp', THREE.MirroredRepeatWrapping).clone(); mt.needsUpdate = true; mt.repeat.set(16, 6); mid = new THREE.Mesh(new THREE.PlaneGeometry(5200, 1500), new THREE.MeshStandardMaterial({ map: mt, roughness: 1, color: '#c4c4c4', envMapIntensity: .3 })); mid.rotation.x = -Math.PI / 2; mid.position.set(0, -15 * S - 10, ZB - 6 - 750); mid.mt = mt; sW.add(mid);
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(5200, 400), new THREE.MeshBasicMaterial({ color: new THREE.Color(dk[2]).multiplyScalar(.16), fog: false })); fr.position.set(0, -15 * S - 210, ZB - 6); mid.fr = fr; sW.add(fr); }
  const bt = T('bg3/' + nm + '.webp', nm === 'city' || nm === 'neon' ? THREE.RepeatWrapping : THREE.MirroredRepeatWrapping); const k = (D + 1700) / D; bg = new THREE.Mesh(new THREE.PlaneGeometry(W * k * 1.02, H * k * 1.02), new THREE.MeshBasicMaterial({ map: bt, fog: false, toneMapped: false, depthWrite: false })); bg.position.z = -1700; bg.renderOrder = -10; sW.add(bg);
  sW.fog = new THREE.Fog(dk[2] === '#93a889' ? '#c9dce0' : dk[2], 1330, 2720); A.fogTodo = bt;
  for (const w of W3[nm] || []) inst.push({ w, done: false });
}
function props() { // GLB aate hi ped-patthar lagao
  for (const it of inst) if (!it.done) { const m = model(it.w.n); if (!m) { if (A.bad(it.w.n)) it.done = true; continue; } it.done = true; const w = it.w, n = Math.min(90, Math.ceil((level.w * TILE + 1600) / w.sp / (LITE ? 2 : 1))), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = [];
    for (let i = 0; i < n; i++) { const h = hash2(i * 3 + 1, w.sp) >>> 0, z = w.z0 + (w.z1 - w.z0) * ((h >>> 3) % 100) / 100, s = w.h / m.h * (.78 + ((h >>> 10) % 45) / 100), x = -600 + i * w.sp * (LITE ? 2 : 1) + (h >>> 17) % Math.round(w.sp * .8), y = w.fl ? -60 - (h >>> 7) % 300 : -15 * TILE - (z < ZB - 4 ? 10 : 0) - m.y0 * s - 2; e.set(0, (h % 628) / 100, 0); P.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e).clone(), new THREE.Vector3(s, s, s))); }
    m.scene.updateMatrixWorld(true); m.scene.traverse(o => { if (!o.isMesh || !o.visible) return; const I = new THREE.InstancedMesh(o.geometry, o.material, P.length); P.forEach((p, i) => { M.multiplyMatrices(p, o.matrixWorld); I.setMatrixAt(i, M); }); I.frustumCulled = false; sW.add(I); }); }
}
// zoom ke saath bhi poori saafi: sirf dikhne wala hissa render karo
function zoom() { const Z = T3.Z; if (Z > 1.001) cam3.setViewOffset(W, H, T3.fx, T3.fy, W / Z, H / Z); else cam3.clearViewOffset(); }
function put2d() { const Z = T3.Z; if (Z > 1.001) ctx.drawImage(R.domElement, T3.fx, T3.fy, W / Z, H / Z); else ctx.drawImage(R.domElement, 0, 0, W, H); }
let tick = 0;
A.world = th => { // peeche ki poori duniya. true = 3D ban gaya
  if (!A.ok || A.lost || !level || viewScale !== 1 || Object.keys(THEMES).length === 0) return false;
  const now = performance.now(); dt = Math.min(.05, (now - last) / 1000); last = now; A.req.length = 0; A.use = false;
  if (cur !== level.grid || lv !== level || (++tick % 12 === 0 && signature() !== sig)) build();
  const zt = T('teend/z_' + nm + '.webp'), bt = bg.material.map; if (!zt.ok || !bt.ok) return false; props();
  if (A.fogTodo) { try { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'), im = bt.image; x.drawImage(im, 0, im.height * .52, im.width, im.height * .14, 0, 0, 1, 1); const p = x.getImageData(0, 0, 1, 1).data; sW.fog.color.setRGB(p[0] / 255, p[1] / 255, p[2] / 255, THREE.SRGBColorSpace); } catch (e) { /* koi baat nahi */ } A.fogTodo = null; }
  const cx = cam.x + W / 2; cam3.position.set(cx, -H / 2, D); cam3.lookAt(cx, -H / 2, 0); bg.position.x = cx; bg.position.y = -H / 2; zoom(); const iw = bt.image.width * H / bt.image.height; bt.repeat.set(W / iw, 1); bt.offset.x = (cam.x * .10 + 40) / iw;
  if (mid) { mid.position.x = cx; mid.fr.position.x = cx; mid.mt.offset.x = cx / 325 % 2; }
  R.clear(); R.render(sW, cam3); put2d(); A.use = true; return true;
};

// ---------------- kirdaar ----------------
const live = new Map(); A.kd = {}; let seen = 0;
const hue = (m, t) => { if (!t || !(t[0] || t[1] !== 1 || t[2] !== 1)) return m; const c = m.clone(); c.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 { vec3 k=vec3(.57735); float a=${(t[0] * rad).toFixed(4)}; vec3 q=diffuseColor.rgb; q=q*cos(a)+cross(k,q)*sin(a)+k*dot(k,q)*(1.-cos(a)); float l=dot(q,vec3(.3,.59,.11)); diffuseColor.rgb=clamp(mix(vec3(l),q,${(t[1] || 1).toFixed(3)})*${(t[2] || 1).toFixed(3)},0.,1.); }`); }; c.customProgramCacheKey = () => 'h' + t.join(); return c; };
function actor(key, r) {
  let a = live.get(key); if (a && a.n === r.n) return a; const m = model(r.n); if (!m) return null; if (a) { sC.remove(a.g); if (a.sk) sC.remove(a.sk); }
  const s = SK.clone(m.scene), g = new THREE.Group(); g.add(s); if (r.tint) s.traverse(o => { if (o.isMesh) o.material = hue(o.material, r.tint); });
  let U = null; if (/^du_/.test(r.n)) { U = { t: { value: 0 }, k: { value: 0 } }; const kind = { legs: 1, flap: 2, sway: 3, hop: 4, float: 5 }[r.clip] || A.kd[r.n] || 1; A.kd[r.n] = kind; s.traverse(o => { if (!o.isMesh) return; const c = o.material.clone(); c.onBeforeCompile = q => { q.uniforms.uT = U.t; q.uniforms.uK = U.k; q.vertexShader = 'uniform float uT; uniform float uK;\n' + q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float hh = clamp(transformed.y, 0., 1.);
    ${kind === 1 ? 'float lg = 1. - smoothstep(.10, .34, hh); transformed.z += sin(uT * 11. + sign(transformed.x) * 1.57 + transformed.z * 3.) * .11 * lg; transformed.y += max(0., cos(uT * 11. + sign(transformed.x) * 1.57 + transformed.z * 3.)) * .05 * lg; transformed.x += sin(uT * 5.5) * .035 * hh;' : ''}
    ${kind === 2 ? 'float wx = max(0., abs(transformed.x) - .17) * smoothstep(.32, .5, hh); float wa = sin(uT * 26.) * 1.15; transformed.y += wx * wa; transformed.z -= wx * abs(wa) * .25;' : ''}
    ${kind === 3 ? 'transformed.x += sin(uT * 2.4 + hh * 1.5) * .06 * hh * hh; transformed.z += uK * .28 * hh * hh;' : ''}`); }; c.customProgramCacheKey = () => 'du' + kind; o.material = c; }); }
  a = { n: r.n, U, kind: A.kd[r.n], ph: Math.random() * 9, g, s, m, mix: new THREE.AnimationMixer(s), act: {}, now: '', yaw: r.dir > 0 ? 62 : -62, sc: r.h / m.h }; sC.add(g); live.set(key, a); return a;
}
function play(a, name, r) { const c = a.m.clips[name] ? name : a.m.clips.idle ? 'idle' : Object.keys(a.m.clips)[0]; if (!c) return; let q = a.act[c]; if (!q) q = a.act[c] = a.mix.clipAction(a.m.clips[c]);
  if (a.now !== c) { const o = a.act[a.now]; q.reset(); q.enabled = true; q.setEffectiveWeight(1); q.play(); if (o) o.crossFadeTo(q, r.fade || .13, false); a.now = c; }
  if (r.phase != null) { q.paused = true; q.time = a.m.clips[c].duration * r.phase; } else { q.paused = false; q.timeScale = r.speed || 1; } }
// r = {key,n,x,y,h,dir,clip,phase,speed,tint,sx,sy,rot,yaw,mid,op}
// haddi ko kisi disha mein modna (clip ke upar se)
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), BN = (a, n) => { a.bn = a.bn || {}; if (!(n in a.bn)) a.bn[n] = a.s.getObjectByName(n) || null; return a.bn[n]; };
function mod(bone, child, dir, k = 1) { bone.getWorldPosition(v1); child.getWorldPosition(v2).sub(v1).normalize(); q1.setFromUnitVectors(v2, dir); bone.getWorldQuaternion(q2); q1.multiply(q2); bone.parent.getWorldQuaternion(q3).invert(); q3.multiply(q1); if (k < 1) bone.quaternion.slerp(q3, k); else bone.quaternion.copy(q3); bone.updateMatrixWorld(true); }
const dv = new THREE.Vector3(), gq = new THREE.Quaternion();
function poonch(a) { a.pt = (a.pt || 0) + dt; a.g.updateMatrixWorld(true); a.g.getWorldQuaternion(gq); for (let i = 1; i < 7; i++) { const b = BN(a, 'tail' + i), c = BN(a, 'tail' + (i + 1)); if (!b || !c) return; const s = Math.sin(a.pt * 2.6 - i * .62) * (.10 + i * .085), u = Math.sin(a.pt * 1.7 - i * .5) * .10 + (i < 3 ? -.30 : .02 + (i - 3) * .13); dv.set(Math.sin(s) - .16, u, -Math.cos(s)).normalize().applyQuaternion(gq); mod(b, c, dv); } }
function haath(a, r) { a.g.updateMatrixWorld(true); if (a.hs !== seen - 1) a.hk = 0; a.hs = seen; a.hk = Math.min(1, a.hk + dt * 7); for (const o of r.haath.dono ? [1, -1] : [1]) { const S = r.dir * o > 0 ? 'L' : 'R', u = BN(a, 'upper_arm' + S), f = BN(a, 'forearm' + S), h = BN(a, 'hand' + S); if (!u || !f || !h) continue; dv.set(Math.cos(r.haath.a) * o, -Math.sin(r.haath.a), .25).normalize(); mod(u, f, dv, a.hk); mod(f, h, dv, a.hk); } }
function sar(a, r) { a.g.updateMatrixWorld(true); const n = BN(a, 'neck'), h = BN(a, 'head'); if (!n || !h) return; dv.set(Math.cos(r.sar) * .55, .62 - Math.sin(r.sar) * .35, .18).normalize(); mod(n, h, dv, .55);
  if (!a.face) { a.s.traverse(o => { if (o.isSkinnedMesh && !a.face) { const k = o.skeleton.bones.indexOf(h); if (k >= 0) a.face = new THREE.Vector3(0, -.12, 1).transformDirection(o.skeleton.boneInverses[k]); } }); if (!a.face) return; } // chehra aag ki disha mein
  h.getWorldQuaternion(q2); v2.copy(a.face).applyQuaternion(q2).normalize(); dv.set(Math.cos(r.sar), -Math.sin(r.sar), .28).normalize(); q1.setFromUnitVectors(v2, dv); q1.multiply(q2); h.parent.getWorldQuaternion(q3).invert(); q3.multiply(q1); h.quaternion.slerp(q3, .72); h.updateMatrixWorld(true); }
// ---- savaari: skateboard (pair ke neeche) aur rocket (peeth par). SVR = chhati ki haddi se [peeche, upar, naap]
const SVR = { tikku: [.1449, .0344, .483], bunty: [.0829, .0288, .55], bholu: [.2033, .0537, .651], chiku: [.1698, .0853, .424], mithu: [.1704, .0695, .388], kachhu: [.2511, .0312, .467], tikku_space: [.141, .0244, .47], bunty_space: [.0675, .0238, .58], bholu_space: [.1708, .0415, .654], chiku_space: [.1681, .0836, .466], mithu_space: [.1685, .0681, .423], kachhu_space: [.2497, .0297, .48], bolt_u: [.1632, .0209, .512], gubbu: [.1061, .0143, .395] };
const YX = new THREE.Vector3(0, 1, 0), dS = new THREE.Vector3(), qf = new THREE.Quaternion();
const disha = (x, y, z) => dS.set(x, z, -y).normalize().applyQuaternion(gq); // kirdaar ke hisaab se: x baaju, y peeche, z upar
function ghuma(b, ax, an) { if (!b) return; b.getWorldQuaternion(q2); q1.setFromAxisAngle(ax, an).multiply(q2); b.parent.getWorldQuaternion(q3).invert(); b.quaternion.copy(q3.multiply(q1)); b.updateMatrixWorld(true); }
function svHat(a) { if (a.sk) a.sk.visible = false; if (a.rk) a.rk.visible = false; }
function savaari(a, r) {
  const v = r.sv; if (!v) return svHat(a); const m = model(v.t === 'rocket' ? 'sv_rocket' : 'sv_skate'); if (!m) return;
  if (v.t === 'rocket') { if (a.sk) a.sk.visible = false;
    if (!a.rk) { const c = BN(a, 'chest'), q = SVR[a.n]; if (!c || !q) return; let inv = null; a.s.traverse(o => { if (o.isSkinnedMesh && !inv) { const k = o.skeleton.bones.indexOf(c); if (k >= 0) inv = o.skeleton.boneInverses[k]; } }); if (!inv) return;
      const p = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(inv).invert()), o = a.rk = m.scene.clone(true); o.matrixAutoUpdate = false; o.matrix.compose(new THREE.Vector3(p.x, p.y + q[1], p.z - q[0]), new THREE.Quaternion(), new THREE.Vector3(q[2], q[2], q[2])).premultiply(inv); c.add(o); a.aag = o.getObjectByName('aag'); if (a.aag) a.aag.traverse(x => { if (x.isMesh) { const in2 = /aag2/.test(x.material.name); x.material = new THREE.MeshBasicMaterial({ color: in2 ? '#ffe45c' : '#ff6a00', transparent: true, opacity: in2 ? 1 : .72, toneMapped: false, depthWrite: in2 }); x.renderOrder = in2 ? 1 : 2; } }); }
    a.rk.visible = true; if (a.aag) { a.aag.visible = !!v.on; a.aag.scale.set(1, .8 + Math.random() * .5, 1); } return; }
  if (a.rk) a.rk.visible = false;
  if (!a.sk || a.skN !== !!v.neon) { if (a.sk) sC.remove(a.sk); a.skN = !!v.neon; a.sk = m.scene.clone(true); if (v.neon) { const C = { lakdi: '#00e5ff', patti: '#e040fb', pahiya: '#e040fb', hub: '#00e5ff' }; a.sk.traverse(o => { if (!o.isMesh) return; const c = C[o.material.name.replace(/\W?\d+$/, '')]; if (c) { o.material = o.material.clone(); o.material.color.set(c); o.material.emissive.set(c); o.material.emissiveIntensity = .9; } }); } a.pah = []; a.sk.traverse(o => { if (/^pahiya\d$/.test(o.name)) a.pah.push(o); }); a.ghum = 0; sC.add(a.sk); }
  const L = BN(a, 'footL'), Rr = BN(a, 'footR'); if (!L || !Rr) { a.sk.visible = false; return; } a.g.updateMatrixWorld(true); a.g.getWorldQuaternion(gq); const gy = a.g.position.y, low = () => Math.min(L.getWorldPosition(v1).y, Rr.getWorldPosition(v2).y), y0 = low(); a.skt = (a.skt || 0) + dt; const jh = Math.sin(a.skt * 3.1) * .12 + (v.hawa ? .45 : 0);
  for (const s of [1, -1]) { const S = s > 0 ? 'L' : 'R', th = BN(a, 'thigh' + S), sh = BN(a, 'shin' + S), ft = s > 0 ? L : Rr, ua = BN(a, 'upper_arm' + S), fa = BN(a, 'forearm' + S), ha = BN(a, 'hand' + S), wi = BN(a, 'wing_in' + S), wo = BN(a, 'wing_out' + S);
    if (th && sh) { ft.getWorldQuaternion(qf); mod(th, sh, disha(s * .62, -.38, -.8)); mod(sh, ft, disha(s * .06, .3, -.95)); ft.parent.getWorldQuaternion(q3).invert(); ft.quaternion.copy(q3.multiply(qf)); ft.updateMatrixWorld(true); }
    if (!v.haath) { if (ua && fa && ha) { mod(ua, fa, disha(s * .9, -.1, -.28 + jh * s + (v.hawa ? .5 : 0))); mod(fa, ha, disha(s * .9, -.25, .2 - jh * s)); } else if (wi && wo) mod(wi, wo, disha(s * .95, 0, .05 + jh)); } }
  ghuma(BN(a, 'head'), YX, .5 * r.dir);
  const h = r.h, dx = Math.abs(L.getWorldPosition(v1).x - Rr.getWorldPosition(v2).x), k = Math.max(dx * 1.34 + h * .2, h * .74), bh = k * .146, x = (v1.x + v2.x) / 2, z = (v1.z + v2.z) / 2; a.g.position.y = gy + y0 - low() + bh; a.g.updateMatrixWorld(true); dS.set(0, 0, 1).applyQuaternion(gq);
  a.sk.position.set(x + dS.x * h * .03, gy + bh, z + dS.z * h * .03); a.sk.scale.setScalar(k); a.sk.rotation.set(0, r.dir > 0 ? 0 : Math.PI, 0); a.sk.visible = a.g.visible; a.ghum -= Math.abs(v.vx || 0) * 60 * dt / (k * .05); for (const p of a.pah) p.rotation.z = a.ghum;
}
const JX = new THREE.Vector3(1, 0, 0);
function jabda(a, k) { const b = BN(a, 'jaw'); if (!b) return; if (!b.userData.r) b.userData.r = b.quaternion.clone(); a.jk = (a.jk || 0) + (k - (a.jk || 0)) * Math.min(1, dt * 16); b.quaternion.copy(b.userData.r).multiply(q1.setFromAxisAngle(JX, a.jk * .66)); b.updateMatrixWorld(true); }
A.munh = key => { const a = live.get(key), b = a && a.g.visible && BN(a, 'jaw'), h = b && BN(a, 'head'); if (!h) return null; b.getWorldPosition(v1); h.getWorldQuaternion(q2); const k = a.g.scale.y; // jabde ke kabze se chehre ki disha mein, honthon ke beech
  if (a.face) dv.copy(a.face).applyQuaternion(q2).normalize(); else dv.set(Math.sin(a.yaw * rad), -.2, Math.cos(a.yaw * rad)); return { x: v1.x + dv.x * k * .58, y: -(v1.y + dv.y * k * .52) }; };
A.point = (key, bone) => { const a = live.get(key); if (!a || !a.g.visible) return null; const b = BN(a, bone); if (!b) return null; b.getWorldPosition(v1); return { x: v1.x, y: -v1.y }; };
A.put = r => { if (!A.use || !model(r.n)) return false; A.req.push(r); return true; };
A.flush = () => {
  if (!A.use) return; seen++; let any = false;
  for (const r of A.req) { const a = actor(r.key, r); if (!a) continue; any = true; a.seen = seen; let bx = 1, by2 = 1, up = 0, lean = 0;
    if (a.U) { const dead = r.clip === 'dead'; if (!dead) a.U.t.value += dt * (r.speed || 1); const t = a.U.t.value + a.ph; a.U.k.value += ((r.clip === 'atk' ? 1 : 0) - a.U.k.value) * Math.min(1, dt * 14);
      if (!dead) { if (a.kind === 4) { const q = Math.abs(Math.sin(t * 5)); up = q * r.h * .28; by2 = .86 + q * .2; bx = 1.1 - q * .13; } else if (a.kind === 5 || a.kind === 2) { up = Math.sin(t * 3.2) * r.h * .07; lean = Math.sin(t * 2.1) * .12; } else if (a.kind === 1) { up = Math.abs(Math.sin(t * 11)) * r.h * .035; lean = Math.sin(t * 5.5) * .05; } else { by2 = 1 + Math.sin(t * 2.6) * .035; bx = 1 - Math.sin(t * 2.6) * .025; } if (r.clip === 'atk') { bx *= 1.12; by2 *= .92; } } }
    else { play(a, r.clip, r); a.mix.update(dt); } const want = r.yaw != null ? r.yaw : r.dir > 0 ? 62 : -62; a.yaw += (want - a.yaw) * Math.min(1, dt * 13); const k = r.h / a.m.h;
    a.s.position.y = -a.m.y0 - (r.mid ? a.m.h / 2 : 0); a.g.scale.set(k * (r.sx || 1) * bx, k * (r.sy || 1) * by2, k * bx); a.g.position.set(r.x, -r.y + up, r.z || 0); a.g.rotation.set(r.tilt || 0, a.yaw * rad + (r.ghum || 0), (r.rot || 0) + lean, 'ZYX'); a.g.visible = r.op !== 0; if (r.poonch) poonch(a); if (r.haath) haath(a, r); if (r.sar != null) sar(a, r); if (r.jabda != null) jabda(a, r.jabda); if (r.sv || a.sk || a.rk) savaari(a, r); }
  for (const [k, a] of live) if (a.seen !== seen) { a.g.visible = false; if (a.sk) a.sk.visible = false; if (seen - a.seen > 600) { sC.remove(a.g); if (a.sk) sC.remove(a.sk); live.delete(k); } }
  A.req.length = 0; if (!any) return; R.clear(); R.render(sC, cam3); ctx.save(); ctx.translate(Math.round(cam.x), 0); put2d(); ctx.restore();
};
A.info = () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, live: live.size, why: A.why });
A.jaanch = () => [...live].filter(([k, a]) => a.seen === seen).map(([k, a]) => { const b = new THREE.Box3().setFromObject(a.g, true); return [k, a.n, a.now, Math.round(a.g.position.x), Math.round(-a.g.position.y), a.g.visible, Math.round(b.min.x - a.g.position.x), Math.round(b.max.x - a.g.position.x), Math.round(b.max.y - b.min.y), Math.round(b.min.y - a.g.position.y)].join(' '); });
A.haddi = () => { const a = live.get('boss'), o = []; if (a) a.s.traverse(x => { if (x.isBone) o.push(x.name); }); return [a && a.hk, a && a.now, o.join(' ')]; };
A.testGpu = () => { const g = R.getContext(), p = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); };
try { if (T3.on && !Q.has('asli3d') || Q.get('asli3d') === '1') init(); } catch (e) { A.off(String(e)); }
