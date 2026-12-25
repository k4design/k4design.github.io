import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHAPTERS } from './gift.js';
import { sheet, cover } from './pics.js';
import { cx, cy, heading, ground, snowAt, leafAt, camAt, frame, rng, noise, clamp, lerp, smooth, TUNNEL, END, FEST } from './road.js';

const C = h => new THREE.Color(h);
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([95, 95, 95, 255, 175, 175, 175, 255, 232, 232, 232, 255, 255, 255, 255, 255]), 4, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (o = {}) => { const { flat, ...r } = o; const m = new THREE.MeshToonMaterial({ gradientMap: grad, ...r }); if (flat) m.flatShading = true; return m; };
export const VC = toon({ vertexColors: true });

// ── small geometry helpers ───────────────────────────────────
export function paint(g, color, fn) {
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals();
  const p = g.attributes.position, a = new Float32Array(p.count * 3), c = C(color), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { k.copy(c); if (fn) fn(k, p.getX(i), p.getY(i), p.getZ(i), i); k.toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1'); return g;
}
export const box = (w, h, d, x, y, z, c, ry = 0, rz = 0, rx = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z), c);
export const cyl = (r1, r2, h, n, x, y, z, c, rx = 0, rz = 0) => paint(new THREE.CylinderGeometry(r1, r2, h, n).rotateX(rx).rotateZ(rz).translate(x, y, z), c);
export const merge = a => mergeGeometries(a);
const blob = (r, x, y, z, seed, c, sq = .85) => { const g = new THREE.IcosahedronGeometry(r, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + .16 * noise(X * 1.3 + seed, Y * 1.3 + Z); p.setXYZ(i, X * k, Y * k * sq, Z * k); } g.translate(x, y, z); return paint(g, c); };

function treeGeos() {
  const cones = (snow) => { const a = [cyl(.22, .32, 1.6, 5, 0, .6, 0, '#5a4034')]; for (let i = 0; i < 4; i++) { const r = 2.3 - i * .5, h = 3.0 - i * .25, y = 2.1 + i * 1.75; const g = new THREE.ConeGeometry(r, h, 7, 2).rotateY(i * 1.1).translate(0, y, 0); a.push(paint(g, snow ? '#3f6470' : '#ffffff', snow ? (k, x, yy) => { if (yy > y - h * .2) k.set('#f4f7ff'); } : (k, x, yy) => { if (yy < y - h * .4) k.multiplyScalar(.72); })); } return merge(a); };
  const limb = (x0, y0, z0, x1, y1, z1, r) => { const v = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), L = v.length(); const g = new THREE.CylinderGeometry(r * .35, r, L, 4).translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); g.translate(x0, y0, z0); return paint(g, '#6b5248'); };
  const b = [limb(0, -.4, 0, .15, 3.4, .1, .3)], R = rng(5);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 2.2 + i * .28, l = 2.2 - i * .1; const X = Math.cos(a) * l, Z = Math.sin(a) * l, Y = y + 1.6 + R(); b.push(limb(.1, y, .1, X, Y, Z, .13)); b.push(limb(X * .55, lerp(y, Y, .55), Z * .55, X * .8 + R() - .5, Y + 1.1, Z * .8 + R() - .5, .07)); }
  const can = merge([blob(1.9, 0, 5.4, 0, 1, '#fff'), blob(1.5, 1.5, 4.4, .5, 2, '#e9e9e9'), blob(1.5, -1.4, 4.6, .4, 3, '#f4f4f4'), blob(1.3, .2, 4.2, -1.5, 4, '#dcdcdc'), blob(1.2, -.2, 6.6, .3, 5, '#fff'), blob(1.1, .3, 4.0, 1.6, 6, '#e6e6e6')]);
  const bush = merge([blob(.8, 0, .4, 0, 8, '#fff', .75), blob(.6, .7, .3, .2, 9, '#e4e4e4', .75), blob(.55, -.6, .3, -.2, 10, '#efefef', .75)]);
  const tuft = merge([0, 1, 2, 3].map(i => paint(new THREE.ConeGeometry(.07, .55 + .12 * i, 3).rotateZ((i - 1.5) * .28).rotateY(i * 1.7).translate((i - 1.5) * .09, .22, 0), '#fff')));
  const flower = merge([paint(new THREE.CylinderGeometry(.02, .02, .5, 3).translate(0, .25, 0), '#5d8f4a'), paint(new THREE.CylinderGeometry(.15, .05, .1, 6).translate(0, .52, 0), '#fff')]);
  const rock = paint(new THREE.DodecahedronGeometry(.7, 0).scale(1.2, .7, 1), '#fff');
  return { pine: cones(false), pineSnow: cones(true), bare: merge(b), trunk: merge([limb(0, -.4, 0, .1, 4.4, .05, .3), limb(.1, 2.6, 0, 1.2, 4.2, .4, .14), limb(.05, 2.4, 0, -1.1, 4.3, .3, .14)]), can, bush, tuft, flower, rock };
}

const GROUND = { snow: C('#e6edff'), snow2: C('#cfdcfb'), dead: C('#a08a62'), spring: C('#9cc65a'), summer: C('#69a848'), july: C('#86a83e'), rock: C('#8c8494') };
function groundColor(s, u, out) {
  const n = noise(s * .06, u * .06), g = leafAt(s);
  out.copy(GROUND.dead).lerp(GROUND.spring, smooth(.0, .5, g + n * .12)).lerp(GROUND.summer, smooth(.6, 1, g)).lerp(GROUND.july, smooth(3100, 3700, s));
  out.multiplyScalar(.92 + n * .1);
  const w = snowAt(s, u); if (w > 0) out.lerp(n > .1 ? GROUND.snow : GROUND.snow2, w);
  return out;
}

const US = [-230, -190, -150, -118, -92, -72, -56, -44, -34, -26, -20, -15, -11.5, -9, -7, -5.6, -4.8, 4.8, 5.6, 7, 9, 11.5, 15, 20, 26, 34, 44, 56, 72, 92, 118, 150, 190, 230];
function terrain(s0, len, step = 4) {
  const n = Math.round(len / step), pos = [], col = [], c = new THREE.Color(), P = (s, u) => [cx(s) + u, cy(s) + ground(s, u), -s];
  for (let i = 0; i < n; i++) for (let j = 0; j < US.length - 1; j++) {
    const a = s0 + i * step, b = a + step, u = US[j], v = US[j + 1];
    if (u === -4.8 && a < FEST + 12) continue;
    const q = [P(a, u), P(a, v), P(b, v), P(b, u)], f = (i + j) % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
    for (const t of f) { groundColor(a + (t[1] === 1 ? 1 : 3), (u + v) / 2 + t[2], c); if (a > FEST) c.lerp(C('#6f8f3e'), .5); for (const k of t) { pos.push(...q[k]); col.push(c.r, c.g, c.b); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function ribbon(s0, len, u0, u1, y, colFn, step = 3) {
  const pos = [], col = [], c = new THREE.Color();
  for (let s = s0; s < s0 + len - .01; s += step) { const e = Math.min(s + step, s0 + len); const p = (s, u) => [cx(s) + u, cy(s) + y, -s]; const q = [p(s, u0), p(s, u1), p(e, u1), p(e, u0)]; colFn(s, c); for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k]); col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}

// ── painted signs ────────────────────────────────────────────
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// Same, but it repaints when a photograph turns up.
const TEX = [], print = (w, h, names, draw) => { let t; const paint = (x, W, H) => draw(x, W, H, names.map(sheet)); t = tex(w, h, paint); TEX.push(t); for (const n of names) if (!sheet(n).ok) sheet(n).on(() => { paint(t.image.getContext('2d'), w, h); t.needsUpdate = true; }); return t; };
const paper = (x, o, X, Y, W, H, c, squash) => { x.fillStyle = c; x.fillRect(X, Y, W, H); if (o.ok) cover(x, o, X, Y, W, H, squash); };
const fit = (x, s, w, size, font) => { do { x.font = font.replace('$', size); size -= 2; } while (x.measureText(s).width > w && size > 10); return size + 2; };
function echoText(x, str, X, Y, layers, fill) { x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [w, c] of layers) { x.lineWidth = w; x.strokeStyle = c; x.strokeText(str, X, Y); } x.fillStyle = fill; x.fillText(str, X, Y); }
const SH = "$px Shrikhand", OV = "900 $px Overpass";

const SIGNS = [ // s, side, kind, lines, colours
  [432, -1, 'barn', ['HEAR', 'Johnny Mullenax'], '#2b2430', '#f8edd2'],
  [834, 1, 'bill', ['Kashus', 'Culpepper'], '#f0b03a', '#2a1d3a', '#e4572e'],
  [932, -1, 'water', ['DUG'], '#e8eef5', '#c8402f'],
  [1128, 1, 'bill', ['The Lowest', 'Pair'], '#4a6fa5', '#14203f', '#cfe0f2'],
  [1452, -1, 'bill', ['Evan', 'Honer'], '#2f9c95', '#173a45', '#ffd35c'],
  [1806, -1, 'barn', ['SEE', 'Shadowgrass'], '#8c2f2b', '#fbeecb'],
  [1938, -1, 'march', ['TONIGHT', 'ERIN & THE', 'WILDFIRE']],
  [2302, 1, 'bill', ['Palmyra'], '#ef7a4a', '#3b1230', '#ffe0a0'],
  [2422, -1, 'bill', ['Mo Lowda', '& the Humble'], '#e8453c', '#3b1230', '#ffe0a0'],
  [2596, 1, 'state', ['Welcome to', 'Virginia']],
  [2806, -1, 'march', ['LIVE MUSIC', 'EDDIE 9V', 'ALL SUMMER']],
  [2932, -1, 'barn', ['DON\'T MISS', 'Hannah Dasher'], '#23505a', '#ffe9b8'],
  [3292, 1, 'bill', ['Dirty', 'Texans'], '#ffd75e', '#7a2330', '#ef6a4a'],
  [3352, -1, 'bill', ['Organ', 'Fairchild'], '#5a2f6e', '#241036', '#ffb347'],
  [3806, 1, 'road', ['Jacoozy', 'Frute']],
  [4264, 1, 'road', ['Floyd County', 'You made it']]
];
const SHOW = { 432: ['Johnny Mullenax'], 834: ['Kashus Culpepper'], 932: ['DUG'], 1128: ['The Lowest Pair'], 1452: ['Evan Honer'], 1806: ['Shadowgrass'], 1938: ['Erin & the Wildfire'], 2302: ['Palmyra'], 2422: ['Mo Lowda & the Humble'], 2806: ['Eddie 9V'], 2932: ['Hannah Dasher'], 3292: ['Dirty Texans'], 3352: ['Organ Fairchild'], 3806: ['Jacoozy', 'Frute'] };
export const signPics = Object.values(SHOW).flat();
function sign(kind, L, pics, c1, c2, c3) {
  const g = new THREE.Group(), geos = []; const add = (m) => { m.castShadow = true; g.add(m); return m; };
  const face = (w, h, t, x, y, z, glow = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: t }) : toon({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22 })); m.position.set(x, y, z); g.add(m); return m; };
  if (kind === 'bill') {
    const t = tex(860, 512, (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.save(); x.translate(w * .5, h * 1.05); for (let i = 11; i > 0; i--) { x.beginPath(); x.arc(0, 0, i * 58, Math.PI, 0); x.fillStyle = i % 2 ? c1 : c3; x.globalAlpha = i % 2 ? 1 : .55; x.fill(); } x.restore(); const z = Math.min(...L.map(s => fit(x, s, w * .84, 200, SH))); x.font = SH.replace('$', z); L.forEach((s, i) => echoText(x, s, w * .515, h * (L.length < 2 ? .52 : .3 + .42 * i), [[40, c2], [23, c3], [12, c2]], '#fff3d6')); x.lineWidth = 18; x.strokeStyle = '#fff3d6'; x.strokeRect(9, 9, w - 18, h - 18); });
    const ph = print(640, 640, pics, (x, w, h, [o]) => { x.fillStyle = '#fff3d6'; x.fillRect(0, 0, w, h); paper(x, o, 20, 20, w - 40, h - 40, c2); });
    face(9.24, 5.5, t, 3.4, 6.2, .16); face(7, 7, ph, -4.7, 6.7, .34);
    geos.push(box(9.7, 6, .25, 3.4, 6.2, 0, '#4b3a3a'), box(7.4, 7.4, .3, -4.7, 6.7, .14, c2), ...[-7, -2.6, 2, 6.6].map(X => box(.35, 6, .35, X, 1, -.2, '#5b463c')), box(16.4, .15, .9, -.2, 3.0, .6, '#5b463c'));
  } else if (kind === 'road') {
    const t = tex(1024, 512, (x, w, h) => { x.fillStyle = '#11644a'; x.fillRect(0, 0, w, h); x.lineWidth = 14; x.strokeStyle = '#f7f4e6'; x.beginPath(); x.roundRect(20, 20, w - 40, h - 40, 46); x.stroke(); x.fillStyle = '#f7f4e6'; x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((s, i) => { fit(x, s, w * .82, i ? 118 : 170, OV.replace('900', '800')); x.fillText(s, w / 2, h * (.36 + .34 * i)); }); });
    face(6.4, 3.2, t, 0, 4.2, .1); geos.push(box(6.5, 3.3, .1, 0, 4.2, 0, '#7f8890'), box(.18, 5.6, .18, -2.2, 1.6, -.12, '#8d949c'), box(.18, 5.6, .18, 2.2, 1.6, -.12, '#8d949c'));
    pics.forEach((n, i) => { const X = i ? 1.68 : -1.68; face(3.1, 3.1, print(360, 360, [n], (x, w, h, [o]) => { x.fillStyle = '#f7f4e6'; x.fillRect(0, 0, w, h); paper(x, o, 14, 14, w - 28, h - 28, '#11644a'); }), X, 7.6, .1); geos.push(box(3.2, 3.2, .1, X, 7.6, 0, '#7f8890'), box(.18, 4, .18, X, 6.4, -.12, '#8d949c')); });
  } else if (kind === 'state') {
    const t = tex(1024, 640, (x, w, h) => { x.fillStyle = '#f7ecd0'; x.fillRect(0, 0, w, h); x.fillStyle = '#23508a'; x.fillRect(22, 22, w - 44, h - 44); for (let r = 0; r < 5; r++) { x.fillStyle = ['#2f66a3', '#3f7bb5', '#2a5a45', '#1f4637', '#173429'][r]; x.beginPath(); x.moveTo(22, h - 22); for (let i = 0; i <= 60; i++) x.lineTo(22 + (w - 44) * i / 60, h * (.62 + r * .065) - 44 * noise(i * .13 + r * 7, r) - 14); x.lineTo(w - 22, h - 22); x.fill(); } x.fillStyle = '#fff3d6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 78px Overpass'; x.fillText(L[0], w / 2, h * .17); fit(x, L[1], w * .8, 220, SH); echoText(x, L[1], w / 2, h * .41, [[34, '#173429'], [18, '#d9432f'], [8, '#173429']], '#fff3d6'); });
    face(7.4, 4.6, t, 0, 4.2, .14); geos.push(box(7.7, 4.9, .2, 0, 4.2, 0, '#6b4b39'), box(.4, 6, .4, -3.2, 1.2, -.2, '#6b4b39'), box(.4, 6, .4, 3.2, 1.2, -.2, '#6b4b39'));
  } else if (kind === 'march') {
    const t = tex(1024, 640, (x, w, h) => { x.fillStyle = '#fdf6e3'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9cfb4'; x.lineWidth = 5; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(0, h * i / 3 - 8); x.lineTo(w, h * i / 3 - 8); x.stroke(); } x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((s, i) => { x.fillStyle = i ? '#1d1a26' : '#d9382c'; fit(x, s, w * .9, 172, OV); x.fillText(s, w / 2, h * (i + .5) / 3 + 6); }); });
    face(7.4, 4.6, t, 0, 4.6, .32, 1); geos.push(box(7.9, 5.1, .5, 0, 4.6, 0, '#d9382c'), box(.5, 5, .5, -2.6, 1, 0, '#e9e2cf'), box(.5, 5, .5, 2.6, 1, 0, '#e9e2cf'), box(8.6, .5, .7, 0, 7.4, 0, '#f2b33d'), box(6.3, 6.3, .5, 0, 10.7, 0, '#d9382c'));
    face(5.7, 5.7, print(512, 512, pics, (x, w, h, [o]) => paper(x, o, 0, 0, w, h, '#1d1a26')), 0, 10.7, .32, 1);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffe7a3' }), 24), m = new THREE.Matrix4(); for (let i = 0; i < 24; i++) bulbs.setMatrixAt(i, m.setPosition(-4.1 + i * .357, 7.4, .42)); g.add(bulbs);
  } else if (kind === 'water') {
    const t = print(2048, 512, pics, (x, w, h, [o]) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = c2; x.fillRect(0, 0, w, 40); x.fillRect(0, h - 40, w, 40); x.font = SH.replace('$', 165); for (const k of [.25, .75]) { echoText(x, L[0], w * k - 95, h * .53, [[42, c2], [25, '#f4c95d'], [11, c2]], '#fff3d6'); x.fillStyle = c2; x.fillRect(w * k + 72, 66, 306, 380); paper(x, o, w * k + 84, 80, 282, 352, c2, 1.25); } });
    const tank = add(new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 5, 24, 1, true).rotateY(-Math.PI / 2), toon({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .2 }))); tank.position.y = 13;
    geos.push(paint(new THREE.ConeGeometry(4.3, 2.2, 24).translate(0, 16.6, 0), '#c8402f'), paint(new THREE.SphereGeometry(4, 20, 8, 0, 6.3, Math.PI / 2, Math.PI / 2).scale(1, .5, 1).translate(0, 10.5, 0), '#cfd8e4'));
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) geos.push(cyl(.16, .2, 13, 5, a * 2.6, 4.6, b * 2.6, '#aab4c4', b * .05, -a * .05)); geos.push(cyl(.5, .5, 11, 8, 0, 5, 0, '#aab4c4'));
  } else {                                                               // barn with a painted roof
    const t = print(1400, 700, pics, (x, w, h, [o]) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.globalAlpha = .13; x.fillStyle = '#000'; for (let i = 0; i < 14; i++) x.fillRect(0, i * 50, w, 4); for (let i = 0; i < 260; i++) { x.fillRect((i * 577) % w, Math.floor((i * 131) % 14) * 50, 3, 50); } x.globalAlpha = 1; x.fillStyle = c2; x.textAlign = 'center'; x.textBaseline = 'middle'; const W2 = L[1].split(' '), z = Math.min(...W2.map(s => fit(x, s, 700, 250, SH))), X = 1012; x.font = '900 104px Overpass'; x.fillText(L[0], X, h * (W2.length > 1 ? .16 : .28)); x.font = SH.replace('$', z); W2.forEach((s, i) => x.fillText(s, X, h * (W2.length > 1 ? .44 + .32 * i : .6))); x.fillRect(30, 40, 590, 620); paper(x, o, 44, 54, 562, 592, c1, 1.48); });
    const W = 14, D = 9, H = 5, rise = 5.2, sl = Math.hypot(D / 2 + .7, rise);
    const roof = add(new THREE.Mesh(new THREE.PlaneGeometry(W + 1.4, sl), toon({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25, side: 2 }))); const ang = Math.atan2(D / 2 + .7, rise); roof.rotation.x = -ang; roof.position.set(0, H + rise / 2 - .2, (D / 2 + .7) / 2);
    const back = add(new THREE.Mesh(new THREE.PlaneGeometry(W + 1.4, sl), toon({ color: c1, side: 2 }))); back.rotation.x = ang; back.position.set(0, H + rise / 2 - .2, -(D / 2 + .7) / 2);
    const red = '#a63a2e'; const gable = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(D / 2, H), new THREE.Vector2(0, H + rise - .5), new THREE.Vector2(-D / 2, H)]);
    geos.push(paint(new THREE.ExtrudeGeometry(gable, { depth: W, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-W / 2, 0, 0), red, (k, x) => { if (Math.floor((x + 20) * 1.1) % 2) k.multiplyScalar(.93); }), box(3.4, 3.6, .15, 0, 1.8, D / 2 + .05, '#7c241d'), box(3.6, .25, .2, 0, 3.7, D / 2 + .1, '#f6ead0'), box(.22, 3.8, .2, -1.8, 1.9, D / 2 + .1, '#f6ead0'), box(.22, 3.8, .2, 1.8, 1.9, D / 2 + .1, '#f6ead0'), box(.18, 4.7, .2, 0, 1.8, D / 2 + .13, '#f6ead0', 0, .76), box(.18, 4.7, .2, 0, 1.8, D / 2 + .13, '#f6ead0', 0, -.76), box(W, 1.6, D, 0, -.7, 0, '#8d8792'), cyl(1.9, 1.9, 9, 14, -W / 2 - 2.6, 4, -1, '#d9d3c8'), paint(new THREE.SphereGeometry(1.95, 14, 6, 0, 6.3, 0, 1.57).translate(-W / 2 - 2.6, 8.5, -1), '#8f9aa8'));
  }
  add(new THREE.Mesh(merge(geos), VC)); return g;
}

function horseGeo(color, mane, graze, legs = true) {
  const n = graze ? [box(.34, 1.2, .46, 0, 1.25, -1.25, color, 0, 0, 1.95), box(.28, .32, .8, 0, .68, -1.9, color, 0, 0, -.95)] : [box(.34, 1.3, .5, 0, 2.05, -1.12, color, 0, 0, -.72), box(.29, .36, .92, 0, 2.5, -1.75, color, 0, 0, .32), box(.12, 1.25, .22, 0, 2.28, -.86, mane, 0, 0, -.72), box(.07, .22, .1, .1, 2.8, -1.42, color), box(.07, .22, .1, -.1, 2.8, -1.42, color)];
  const L = [[-.24, -.78], [.24, -.78], [-.24, .8], [.24, .8]]; if (legs) for (const [x, z] of L) n.push(box(.17, 1.2, .2, x, .58, z, color), box(.19, .16, .24, x, .06, z, '#2a2028'));
  return merge([box(.74, .84, 1.95, 0, 1.52, 0, color), box(.66, .7, .5, 0, 1.6, -1, color), box(.18, 1.0, .2, 0, legs ? 1.35 : 1.62, 1.2, mane, 0, 0, legs ? -.22 : -1.0), ...n]);
}
const COATS = [['#6b3f2a', '#241714'], ['#c98f52', '#f3e2c0'], ['#e9e2d6', '#a89a8a'], ['#40302f', '#17110f'], ['#9a5a34', '#3a211a']];
function herd(scene) {
  const H = [[13.6, 8, 0], [16.4, 13, 1], [15.2, .5, 2], [19, 6, 3], [18.2, -5, 4], [22, 17, 0]].map(([u, ds, k]) => { const g = new THREE.Group(), [c, m] = COATS[k], b = new THREE.Mesh(horseGeo(c, m, false, false), VC); b.castShadow = true; g.add(b); const legs = [[-.24, -.78], [.24, -.78], [-.24, .8], [.24, .8]].map(([x, z]) => { const l = new THREE.Mesh(merge([box(.17, .72, .2, 0, -.34, 0, color2(c)), box(.14, .66, .16, 0, -.98, .06, color2(c)), box(.18, .16, .24, 0, -1.34, .03, '#2a2028')]), VC); l.castShadow = true; l.position.set(x, 1.4, z); b.add(l); return l; }); g.scale.setScalar(1.34); g.visible = false; scene.add(g); return { g, b, legs, u, ds, ph: k * 1.7 + u }; });
  function color2(c) { return c; }
  return (s, t, v) => { const on = smooth(1975, 2055, s) * (1 - smooth(2235, 2330, s)); for (const h of H) { h.g.visible = on > .01; if (!on) continue; const S = clamp(s + h.ds + Math.sin(t * .4 + h.ph) * 1.6 - (1 - smooth(1975, 2055, s)) * 55 + smooth(2235, 2330, s) * 60, 1890, 2420), a = t * 9.5 + h.ph; h.g.position.set(cx(S) + h.u, cy(S) + ground(S, h.u), -S); h.g.rotation.y = -heading(S); h.b.position.y = .12 + Math.abs(Math.sin(a * .5 + .4)) * .42; h.b.rotation.x = Math.sin(a) * .11; h.legs.forEach((l, i) => l.rotation.x = Math.sin(a + [0, .7, 2.5, 3.2][i]) * .85 + (i > 1 ? .1 : -.1)); } };
}
const titleZone = s => CHAPTERS.some(c => c.a && s > c.s - 6 && s < c.s + (c.end - c.s) * .42 + 58);
export function buildWorld(scene, quality) {
  const T = treeGeos(), chunks = [], LEN = 60, total = Math.ceil((FEST + 300) / LEN), R = rng(77);
  const mats = { tree: VC, snowTree: VC };
  const cam = [], v = new THREE.Vector3(); for (let s = 0; s <= FEST; s += 6) { const k = camAt(s); frame(s, k[1], k[2], -k[3], v); cam.push([s, v.x, v.z, cx(s) + 1.8, -s]); }
  const blocked = (x, z, s, pad) => { for (let i = Math.max(0, Math.floor(s / 6) - 7); i < Math.min(cam.length, Math.floor(s / 6) + 8); i++) { const [, ax, az, bx, bz] = cam[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < pad) return true; } return false; };
  const signAt = SIGNS.map(([s, side, k]) => [s, side * (k === 'barn' ? 27 : k === 'water' ? 30 : k === 'road' || k === 'state' ? 10.5 : k === 'bill' ? 18 : 15), k]);
  const nearSign = (s, u) => signAt.some(([a, b, k]) => { const back = k === 'barn' ? 12 : 5, run = k === 'barn' || k === 'water' ? 70 : k === 'bill' ? 62 : 46; return s < a + back && s > a - run && Math.sign(u) === Math.sign(b) && Math.abs(u) < Math.abs(b) + (k === 'barn' ? 13 : k === 'water' ? 8 : k === 'bill' ? 10 : 7); });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const pals = { blossom: ['#f27fae', '#e85c9c', '#ffd9e6', '#fff1f2', '#f7a8c4'].map(C), lime: ['#b9d85a', '#a3cc52', '#cfe07a'].map(C), summer: ['#4f9a4c', '#3f8a4a', '#69ad4a', '#2f7a50'].map(C), july: ['#5a9a3e', '#7fae3c', '#3f8444', '#a2b83e'].map(C), pine: ['#2f6b5a', '#28605a', '#3a7a5a'].map(C), fl: ['#ffd23f', '#ffffff', '#f58ab8', '#ff8a3d', '#b98af0'].map(C) };
  const pick = a => a[Math.floor(R() * a.length)];
  const low = (k, s, u) => s > 3880 && s < 4130 && u < -16 && u > -84 && (k === 'pine' || k === 'trunk' || k === 'can');   // young trees on this hill, so they stay under the name in the sky

  for (let ci = 0; ci < total; ci++) {
    const s0 = ci * LEN, g = new THREE.Group(), L = { pine: [], pineSnow: [], bare: [], trunk: [], can: [], bush: [], tuft: [], flower: [], rock: [] };
    const put = (k, s, u, y, scale, color, ry = R() * 6.3, sy = 1) => { p.set(cx(s) + u, cy(s) + ground(s, u) + y, -s); e.set((R() - .5) * .08, ry, (R() - .5) * .08); if (low(k, s, u)) scale *= .42; sc.set(scale, scale * sy, scale); L[k].push([m.clone().compose(p, q.setFromEuler(e), sc), color]); };
    const festival = s0 >= FEST - 60;
    const nT = festival ? 90 : 120 * quality;
    for (let i = 0; i < nT; i++) {
      const s = s0 + R() * LEN; let u = (R() < .56 ? -1 : 1) * (10 + Math.pow(R(), 1.5) * 95);
      if (s > FEST - 30) { if (Math.abs(u) < 100 && s > FEST + 2) u = Math.sign(u) * (112 + R() * 70); if (Math.abs(u) < 26) continue; }
      if (s > TUNNEL[0] - 8 && s < TUNNEL[1] + 8 && Math.abs(u) < 26) continue;
      const past = smooth(1850, 1920, s) * (1 - smooth(2230, 2310, s)); if (u > 0 && u < 75 && R() < past) continue;
      const view = clamp(.62 + .5 * Math.sin(s / 130 + .4)); if (u > 0 && u < 60 && R() < view * .85) continue;
      const density = noise(s * .02 + 40, u * .03); if (density < -.35) continue;
      const x = cx(s) + u; if (blocked(x, -s, s, Math.abs(u) < 14 ? 4.6 : 4)) continue; if (nearSign(s, u)) continue;
      const tz = titleZone(s); if (tz && Math.abs(u) < 19) continue; const size = (.75 + R() * .75) * (tz && Math.abs(u) < 34 ? .72 : 1), w = snowAt(s, u), lf = leafAt(s);
      if (R() < (s > 1310 && s < 1950 ? .16 : lerp(.55, .3, lf))) { if (w > .45) put('pineSnow', s, u, 0, size, C('#ffffff').multiplyScalar(.93 + R() * .07)); else put('pine', s, u, 0, size, pick(pals.pine)); }
      else { const ry = R() * 6.3, s2 = size * .95; put(lf > .01 ? 'trunk' : 'bare', s, u, 0, s2, C('#fff').multiplyScalar(.8 + R() * .3), ry); if (lf > .01) { const blossom = 1 - smooth(1700, 2050, s + (R() - .5) * 200); const cc = R() < blossom * .8 ? pick(pals.blossom) : (s < 2150 ? pick(pals.lime) : s < 3200 ? pick(pals.summer) : pick(pals.july)); put('can', s, u, 0, s2 * lerp(.86, 1.08, smooth(1320, 2000, s)), cc, ry); } }
    }
    if (!festival) for (let i = 0; i < 26; i++) { const s = s0 + R() * LEN, u = (R() < .5 ? -1 : 1) * (7.2 + R() * 26); if ((s > TUNNEL[0] - 6 && s < TUNNEL[1] + 6 && Math.abs(u) < 20) || blocked(cx(s) + u, -s, s, 2.4) || nearSign(s, u)) continue; const w = snowAt(s, u); if (R() < .4) put('rock', s, u, -.1, .4 + R() * .9, w > .5 ? C('#dfe7fb') : C('#8f8796')); else put('bush', s, u, 0, .7 + R() * .8, w > .5 ? C('#e9f0ff') : s < 1330 ? C('#7d6a4c') : s < 1900 ? (R() < .35 ? pick(pals.blossom) : C('#8fbf55')) : R() < .22 ? C('#e58ac0') : C('#4d8f4a')); }
    if (s0 > 1240) for (let i = 0; i < 420 * quality; i++) { const s = s0 + R() * LEN, u = (R() < .5 ? -1 : 1) * (5.6 + Math.pow(R(), 1.4) * 34); if (s < TUNNEL[1] + 4) continue; if (s > FEST + 20 && Math.abs(u) < 60) continue; groundColor(s, u, col); put('tuft', s, u, -.05, .8 + R() * .9, col.clone().multiplyScalar(.82 + R() * .3)); }
    if (s0 > 1500 && !festival) for (let i = 0; i < 260 * quality; i++) { const s = s0 + R() * LEN, u0 = noise(s * .05, 7) * 6; const u = (R() < .5 ? -1 : 1) * (6.4 + Math.abs(u0) + Math.pow(R(), 1.6) * 20); if (noise(s * .08, u * .05 + 30) < -.05) continue; put('flower', s, u, -.05, 1 + R() * .7, pals.fl[Math.floor(clamp(noise(s * .013, 3) * .5 + .5) * 3.2 + R() * 1.6) % 5]); }

    const ter = new THREE.Mesh(terrain(s0, LEN), VC); ter.receiveShadow = true; g.add(ter);
    for (const k in L) { if (!L[k].length) continue; const im = new THREE.InstancedMesh(T[k], VC, L[k].length); L[k].forEach(([mm, c], i) => { im.setMatrixAt(i, mm); im.setColorAt(i, c); }); im.castShadow = k !== 'tuft' && k !== 'flower'; im.receiveShadow = k !== 'can' && k !== 'tuft'; im.computeBoundingSphere(); g.add(im); }

    // road surface
    if (s0 < FEST) {
      const len = Math.min(LEN, FEST + 12 - s0), asph = C('#4a4a66'), asph2 = C('#5d5a70'), sn = C('#d5e0fb'), dirt = C('#a98a5c');
      const rc = k => (s, c) => { c.copy(asph).lerp(asph2, smooth(1400, 3000, s)); const w = snowAt(s, 0) * (s > TUNNEL[0] && s < TUNNEL[1] ? 0 : 1); c.lerp(sn, w * k); if (s > 4285) c.lerp(dirt, smooth(4285, 4305, s)); };
      const parts = [ribbon(s0, len, -4.9, 4.9, 0, rc(.92))];
      for (const a of [-2.75, -1.1, .95, 2.6]) if (s0 < 1200) parts.push(ribbon(s0, len, a, a + .42, .02, rc(.45)));
      if (s0 + LEN > 1000) for (const a of [-.2, .08]) parts.push(ribbon(Math.max(s0, 1000), Math.min(s0 + len, 4288) - Math.max(s0, 1000), a, a + .13, .025, (s, c) => { c.set('#f2b632'); c.lerp(asph, 1 - smooth(1000, 1210, s)); }));
      for (const a of [-4.55, 4.42]) if (s0 + LEN > 1200) parts.push(ribbon(Math.max(s0, 1206), Math.min(s0 + len, 4288) - Math.max(s0, 1206), a, a + .13, .025, (s, c) => c.set('#efe9dc')));
      const r = new THREE.Mesh(merge(parts.filter(x => x.attributes.position.count)), VC); r.receiveShadow = true; g.add(r);
      // split-rail fence on the left, stone wall at the overlooks on the right
      const fence = []; const F = (s, u, y) => new THREE.Vector3(cx(s) + u, cy(s) + ground(s, u) + y, -s);
      for (let s = s0; s < s0 + LEN; s += 4) {
        if (s > TUNNEL[0] - 20 && s < TUNNEL[1] + 20 || s > FEST - 16) continue; const w = snowAt(s, -8);
        const wall = noise(s / 90, 55) > .12 && s < 4200, past = s > 1870 && s < 2280;
        if (noise(Math.floor(s / 40), 90) > -.35) rail(-7.6, w); if (past) rail(8.4, 0); else if (wall) { for (let k = 0; k < 4; k++) { const S = s + k, a = F(S, 7.4, .32), h = .62 + (R() - .5) * .12; fence.push(box(.62, h, .96, a.x, a.y, a.z, w > .5 && R() < .5 ? '#dfe7fb' : pick(['#8b8593', '#9b93a0', '#7a7484', '#a59ca4']), -heading(S))); } }
        function rail(u, w) { const a = F(s, u, 0), b = F(s + 4, u, 0); fence.push(box(.22, 1.35, .22, a.x, a.y + .5, a.z, '#7b6353')); if (w > .5) fence.push(box(.3, .1, .3, a.x, a.y + 1.2, a.z, '#f4f7ff')); for (const y of [.42, .85]) { const d = b.clone().sub(a), L = d.length(); const rg = new THREE.BoxGeometry(.1, .15, L + .3).rotateX(Math.asin(d.y / L)).rotateY(Math.atan2(-d.x, -d.z) + 0); rg.translate((a.x + b.x) / 2, (a.y + b.y) / 2 + y, (a.z + b.z) / 2); fence.push(paint(rg, w > .5 ? '#c9cfe6' : '#94785f')); } }
      }
      if (fence.length) { const f = new THREE.Mesh(merge(fence), VC); f.castShadow = f.receiveShadow = true; g.add(f); }
    }
    g.userData = { s0, s1: s0 + LEN }; scene.add(g); chunks.push(g);
  }

  const host = s => chunks[Math.min(chunks.length - 1, Math.floor(s / LEN))];
  SIGNS.forEach(([s, side, k, lines, ...c], i) => { const g = sign(k, lines, SHOW[s] || [], ...c), u = signAt[i][1]; g.position.set(cx(s) + u, cy(s) + ground(s, u) + (k === 'barn' ? .6 : -.1), -s); g.rotation.y = -heading(s - 30) - side * (k === 'barn' ? .5 : k === 'water' ? .34 : .26); host(s).add(g); });

  for (let i = 0; i < 9; i++) { const s = i < 5 ? 1890 + i * 21 + R() * 8 : 2250 + R() * 40, u = 14 + R() * 18, [a, b] = COATS[i % 5]; const h = new THREE.Mesh(horseGeo(a, b, i % 3 !== 0), VC); h.position.set(cx(s) + u, cy(s) + ground(s, u) - .02, -s); h.rotation.y = R() * 6.3; h.castShadow = true; h.scale.setScalar(1.3); host(s).add(h); }
  const run = herd(scene);

  tunnel(scene, chunks, host);
  return { chunks, tex: TEX, update(s, far, t) { run(s, t); for (const c of chunks) c.visible = c.userData.s1 > s - 70 && c.userData.s0 < s + far; } };
}

function tunnel(scene, chunks, host) {
  const [t0, t1] = TUNNEL, g = new THREE.Group(), pos = [], col = [], c = new THREE.Color(), N = 14, r = 7.2, h = 7.6;
  const arch = (s, a, R, H) => [cx(s) + Math.cos(a) * R, cy(s) + Math.max(0, Math.sin(a)) * H - .1, -s];
  const strip = (R, H, fn, flip, s0 = t0, s1 = t1, step = 5) => { for (let s = s0; s < s1 - .1; s += step) for (let i = 0; i < N; i++) { const a = Math.PI * i / N, b = Math.PI * (i + 1) / N, e = Math.min(s1, s + step), q = [arch(s, a, R, H), arch(s, b, R, H), arch(e, b, R, H), arch(e, a, R, H)]; fn(s, i); for (const k of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { pos.push(...q[k]); col.push(c.r, c.g, c.b); } } };
  const mk = mat => { const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos.splice(0), 3)); m.setAttribute('color', new THREE.Float32BufferAttribute(col.splice(0), 3)); m.computeVertexNormals(); const x = new THREE.Mesh(m, mat); g.add(x); return x; };
  strip(r, h, (s, i) => { const k = (s - t0) / 5 | 0; c.set((i + k) % 2 ? '#4c3c50' : '#514155'); const lamp = Math.abs(((s - t0) % 20) - 8) / 10; c.multiplyScalar(.55 + .9 * Math.max(0, 1 - lamp) * (i > 3 && i < 10 ? 1 : .55)); if (s > t1 - 16) c.lerp(new THREE.Color('#ffd9c0'), .28); }, true);
  mk(new THREE.MeshBasicMaterial({ vertexColors: true, side: 2, fog: false }));
  strip(15, 14.5, (s, i) => { groundColor(s, 20 + i, c); }, false); const cap = mk(VC); cap.castShadow = true;
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), 12), m = new THREE.Matrix4(); let n = 0; for (let s = t0 + 8; s < t1; s += 20) for (const k of [-1, 1]) lamps.setMatrixAt(n++, m.setPosition(cx(s) + k * 5.4, cy(s) + 4.7, -s)); lamps.count = n; g.add(lamps);
  for (const [s, dir] of [[t0, 1], [t1, -1]]) {                          // stone portals
    const R = rng(s), st = [], pick = a => a[Math.floor(R() * a.length)], snow = s === t0;
    for (let y = 0; y < 13; y++) for (let x = -11; x < 11; x++) { const X = (x + .5 + (y % 2) * .5) * 1.5, Y = y * .95 + .3; if (Math.hypot(X / (r + .5), Y / (h + .4)) < 1.05 || Y > 11.4 - Math.abs(X) * .12) continue; st.push(box(1.44, .89, .9 + R() * .3, X, Y, 0, pick(['#8f8894', '#9f97a2', '#7f7887', '#aba2a8']))); }
    for (let i = 0; i < 15; i++) { const a = Math.PI * (i + .5) / 15, rr = r + .55; st.push(paint(new THREE.BoxGeometry(1.5, 1.35, 1.5).rotateZ(a).translate(Math.cos(a) * rr, Math.sin(a) * (h + .55), 0), i === 7 ? '#d8cfc8' : pick(['#b5acb0', '#a59ca4']))); }
    if (snow) for (let x = -11; x < 11; x++) st.push(box(1.5, .4, 1.4, (x + .5) * 1.5, 11.9 - Math.abs(x) * .16, 0, '#f4f7ff'));
    const p = new THREE.Mesh(merge(st), VC); p.position.set(cx(s), cy(s), -s); p.rotation.y = -heading(s); p.castShadow = p.receiveShadow = true; g.add(p);
  }
  host(t0).add(g); const c0 = host(t0); g.userData.keep = true; scene.add(g);
}
