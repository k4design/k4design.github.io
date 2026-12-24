import * as THREE from 'three';
import { box, cyl, paint, merge, toon, VC } from './world.js';

const RED = '#d63d2c', CREAM = '#f7e8c8', GLASS = '#22304a', CHROME = '#d9dee8', DARK = '#1d1a26';
export function buildCar(plate) {
  const car = new THREE.Group(), body = new THREE.Group(); car.add(body);
  const mesh = (g, m = VC, p = body) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; p.add(x); return x; };
  // lower body, side profile in (length, height), front is +x here then turned to -z
  const s = new THREE.Shape(); s.moveTo(-2.5, .42); const arch = (x) => { s.lineTo(x - .5, .42); s.absarc(x, .42, .5, Math.PI, 0, true); }; arch(-1.45); arch(1.5); s.lineTo(2.5, .42); s.lineTo(2.56, .62); s.lineTo(2.5, 1.0); s.lineTo(2.36, 1.1); s.lineTo(.98, 1.17); s.lineTo(-2.5, 1.17); s.lineTo(-2.58, .7); s.closePath();
  const turn = (g, w) => g.translate(0, 0, -w / 2).rotateY(Math.PI / 2);
  const ext = (sh, w, b = .05) => turn(new THREE.ExtrudeGeometry(sh, { depth: w - b * 2, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, b), w);
  mesh(paint(ext(s, 1.9), RED));
  // glasshouse
  const c = new THREE.Shape([[.98, 1.15], [.42, 1.72], [-2.28, 1.74], [-2.5, 1.15]].map(a => new THREE.Vector2(...a)));
  mesh(paint(ext(c, 1.7, .04), GLASS));
  const roof = new THREE.Shape([[.48, 1.7], [.4, 1.8], [-2.3, 1.82], [-2.36, 1.72]].map(a => new THREE.Vector2(...a)));
  mesh(paint(ext(roof, 1.76, .05), CREAM));
  const bits = [];
  const pil = (z0, y0, z1, y1, w = .1) => { for (const x of [-.875, .875]) { const L = Math.hypot(z1 - z0, y1 - y0); bits.push(paint(new THREE.BoxGeometry(.06, L, w).rotateX(Math.atan2(z1 - z0, y1 - y0)).translate(x, (y0 + y1) / 2, (z0 + z1) / 2), RED)); } };
  pil(-.98, 1.15, -.44, 1.74, .11); pil(.1, 1.15, .1, 1.76); pil(1.1, 1.15, 1.1, 1.76); pil(2.46, 1.15, 2.26, 1.76, .16);
  // wood panels with cream trim
  for (const x of [-.965, .965]) {
    bits.push(box(.03, .4, 4.3, x, .88, .05, '#a5673a'), box(.045, .045, 4.4, x, 1.1, .05, CREAM), box(.045, .045, 4.4, x, .67, .05, CREAM), box(.045, .45, .045, x, .88, -2.13, CREAM), box(.045, .45, .045, x, .88, 2.24, CREAM));
    for (let i = 0; i < 3; i++) bits.push(box(.036, .02, 4.2, x, .78 + i * .1, .05, '#87502c'));
    bits.push(box(.05, .04, .2, x, 1.02, -.05, CHROME), box(.05, .04, .2, x, 1.02, .95, CHROME), box(.16, .13, .1, x * 1.09, 1.27, -.72, CHROME));
  }
  bits.push(box(1.98, .17, .16, 0, .52, -2.58, CHROME), box(1.98, .17, .16, 0, .52, 2.62, CHROME), box(1.5, .3, .06, 0, .86, -2.53, '#2a2530')); for (let i = 0; i < 9; i++) bits.push(box(.05, .28, .07, -.6 + i * .15, .86, -2.55, CHROME));
  bits.push(box(1.62, .36, .06, 0, .88, 2.57, '#a5673a'), box(1.7, .04, .08, 0, 1.08, 2.58, CREAM), box(1.7, .04, .08, 0, .69, 2.58, CREAM));
  // rack
  for (const x of [-.72, .72]) bits.push(cyl(.025, .025, 2.4, 6, x, 1.95, .95, CHROME, Math.PI / 2)); for (const z of [-.2, .55, 1.3, 2.05]) bits.push(cyl(.022, .022, 1.44, 6, 0, 1.95, z, CHROME, 0, Math.PI / 2)); for (const x of [-.72, .72]) for (const z of [-.2, 2.05]) bits.push(box(.04, .14, .06, x, 1.88, z, CHROME));
  // seats and two passengers
  for (const x of [-.4, .4]) bits.push(box(.5, .5, .14, x, 1.25, .12, '#7a4a35'), box(.2, .16, .1, x, 1.55, .12, '#7a4a35'));
  mesh(merge(bits));
  const heads = [paint(new THREE.SphereGeometry(.15, 10, 8).translate(-.4, 1.5, -.12), '#e8b28c'), paint(new THREE.SphereGeometry(.15, 10, 8).translate(.4, 1.48, -.12), '#e8b28c')]; mesh(merge(heads));
  const winter = new THREE.Group(), summer = new THREE.Group(); body.add(winter, summer);
  // Santa hats, and the tree on the roof
  const w = []; for (const x of [-.4, .4]) w.push(paint(new THREE.ConeGeometry(.15, .26, 8).rotateX(.35).translate(x, 1.68, -.06), '#e23b2e'), paint(new THREE.TorusGeometry(.13, .04, 6, 10).rotateX(Math.PI / 2).translate(x, 1.57, -.12), '#ffffff'));
  for (let i = 0; i < 5; i++) w.push(paint(new THREE.ConeGeometry(.66 - i * .1, .95, 9).rotateX(-Math.PI / 2).translate(0, 2.36 - i * .015, 1.75 - i * .62), i % 2 ? '#2f7a56' : '#286a4c')); w.push(cyl(.07, .09, .5, 6, 0, 2.34, 2.35, '#6b4a35', Math.PI / 2));
  for (const z of [.35, 1.35]) w.push(paint(new THREE.TorusGeometry(.6 - (1.35 - z) * .16, .02, 5, 14, Math.PI).translate(0, 2.0, z), '#f6e2b0'));
  mesh(merge(w), VC, winter);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 6, 5), new THREE.MeshBasicMaterial(), 34), m = new THREE.Matrix4(), cs = ['#ffd35c', '#ff5a4a', '#6fd0ff', '#ff9fd0', '#8dff9a'];
  for (let i = 0; i < 34; i++) { const t = i / 34, a = i * 1.7, r = .68 - t * .46; bulbs.setMatrixAt(i, m.setPosition(Math.cos(a) * r, 2.36 + Math.sin(a) * r * .92, 1.95 - t * 2.9)); bulbs.setColorAt(i, new THREE.Color(cs[i % 5]).multiplyScalar(1.7)); } winter.add(bulbs);
  // camp gear for summer
  const g = [box(.62, .34, .44, -.36, 2.14, 1.65, '#f4f0e4'), box(.64, .1, .46, -.36, 2.34, 1.65, '#2f8f95'), box(.6, .3, .8, .36, 2.12, 1.5, '#e9a93a'), cyl(.15, .15, 1.2, 10, 0, 2.12, .82, '#3f7fae', 0, Math.PI / 2), cyl(.15, .15, 1.2, 10, 0, 2.12, .5, '#c94b3a', 0, Math.PI / 2), cyl(.155, .155, .1, 10, .35, 2.12, .82, CREAM, 0, Math.PI / 2), cyl(.155, .155, .1, 10, -.35, 2.12, .5, CREAM, 0, Math.PI / 2)];
  const gt = new THREE.Shape(); gt.absellipse(0, 0, .3, .27, 0, 6.3); const gt2 = new THREE.Shape(); gt2.absellipse(0, .36, .22, .2, 0, 6.3); for (const sh of [gt, gt2]) g.push(paint(new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(.12, 2.4, 1.55), '#3a2a35')); g.push(box(.14, .13, .85, .12, 2.47, .72, '#3a2a35'));
  for (const x of [-.4, .4]) g.push(paint(new THREE.CylinderGeometry(.14, .16, .13, 10).translate(x, 1.64, -.12), '#efd9a0'), paint(new THREE.CylinderGeometry(.26, .26, .025, 12).translate(x, 1.58, -.12), '#efd9a0'));
  mesh(merge(g), VC, summer); summer.visible = false;
  // plate
  const pc = document.createElement('canvas'); pc.width = 256; pc.height = 128; const x = pc.getContext('2d'); x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#23508a'; x.lineWidth = 8; x.strokeRect(6, 6, 244, 116); x.fillStyle = '#23508a'; x.textAlign = 'center'; x.font = '700 22px Overpass'; x.fillText('FRONT ROW', 128, 34); let z = 70; do { x.font = `900 ${z}px Overpass`; z -= 2; } while (x.measureText(plate).width > 220); x.fillText(plate, 128, 98); const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(.52, .26), new THREE.MeshBasicMaterial({ map: pt, color: '#cfcfd6' })); pl.position.set(0, .88, 2.62); body.add(pl);
  // lamps
  const head = new THREE.MeshBasicMaterial({ color: '#fff0c0' }), tail = new THREE.MeshBasicMaterial({ color: '#ff3a2a' });
  for (const a of [-.74, .74]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .06, 14).rotateX(Math.PI / 2), head); h.position.set(a, .87, -2.56); body.add(h); const t = new THREE.Mesh(new THREE.BoxGeometry(.17, .34, .06), tail); t.position.set(a * 1.16, .88, 2.58); body.add(t); }
  const wheels = []; for (const [a, b] of [[-.86, -1.5], [.86, -1.5], [-.86, 1.45], [.86, 1.45]]) { const wg = merge([paint(new THREE.CylinderGeometry(.42, .42, .24, 18).rotateZ(Math.PI / 2), DARK), paint(new THREE.CylinderGeometry(.27, .27, .25, 14).rotateZ(Math.PI / 2), CREAM), paint(new THREE.CylinderGeometry(.17, .17, .27, 6).rotateZ(Math.PI / 2), CHROME), box(.262, .06, .5, 0, 0, 0, '#c9b98f')]); const w2 = mesh(wg, VC, car); w2.position.set(a, .42, b); wheels.push(w2); }
  // light cones + glow
  const coneMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform float k;void main(){float a=pow(clamp(vU.y,0.,1.),2.2);gl_FragColor=vec4(vec3(1.,.86,.55)*a*.13*k,1.);}' });
  for (const a of [-.74, .74]) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 17, 20, 1, true).translate(0, -8.5, 0).rotateX(Math.PI / 2 - .045), coneMat); c.position.set(a, .87, -2.6); body.add(c); }
  const gl = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const spr = (c, x, y, z, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: gl, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); m.position.set(x, y, z); m.scale.setScalar(s); body.add(m); return m; };
  const glows = [spr('#ff2a1a', -.86, .88, 2.72, 1.5), spr('#ff2a1a', .86, .88, 2.72, 1.5), spr('#ffd890', -.74, .87, -2.75, 2.4), spr('#ffd890', .74, .87, -2.75, 2.4)];
  const spot = new THREE.SpotLight('#ffe0a0', 0, 75, .42, .55, .9); spot.position.set(0, 1.1, -2.4); spot.target.position.set(0, -.6, -26); car.add(spot, spot.target);
  return { car, body, wheels, winter, summer, bulbs, lights(k) { coneMat.uniforms.k.value = k; spot.intensity = 34 * k; glows.forEach((g, i) => g.material.opacity = k * (i < 2 ? .7 : .55)); head.color.set('#fff0c0').multiplyScalar(.55 + k * 1.4); tail.color.set('#ff3a2a').multiplyScalar(.5 + k * 1.3); }, glow: gl };
}
