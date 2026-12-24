import * as THREE from 'three';
import { box, cyl, paint, merge, VC } from './world.js';
import { cx, cy, ground, FEST, rng, noise } from './road.js';

const STAGE = 150;
export function buildFest(scene, U, glow, q) {
  const g = new THREE.Group(), R = rng(9), X = cx(FEST), Y = cy(FEST); g.position.set(X, 0, -FEST); scene.add(g);
  const gy = (u, d) => cy(FEST + d) + ground(FEST + d, u + X - cx(FEST + d));
  const C = h => new THREE.Color(h), lit = new THREE.MeshBasicMaterial({ vertexColors: true });
  const fl = gy(6, STAGE);
  const st = new THREE.Group(); st.position.set(6, fl, -STAGE); g.add(st);

  // timber and steel main stage
  const wood = '#5a3a3f', steel = '#3a3856', b = [box(62, 2.6, 24, 0, 1.3, -4, '#241c34'), box(62, .4, .6, 0, 2.6, 8, '#ff9a4a'), box(46, 1.6, 6, 0, 3.3, -9, '#33264a')];
  for (const x of [-27, 27]) for (const z of [6, -12]) { b.push(box(1.8, 27, 1.8, x, 15, z, wood)); for (let i = 0; i < 6; i++) b.push(box(.35, 5.4, .35, x, 5 + i * 4.2, z + 1, '#7a5250', 0, i % 2 ? .55 : -.55)); }
  const arc = (r0, r1, sq, d, z, c) => { const s = new THREE.Shape(); s.absellipse(0, 0, r1, r1 * sq, 0, Math.PI, false); s.absellipse(0, 0, r0, r0 * sq, Math.PI, 0, true); return paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 28 }).translate(0, 26.4, z), c); };
  b.push(arc(29, 31.4, .34, 24, -14, '#6a4650'), arc(31.4, 32.4, .34, 25, -14.5, '#e9a35a'));
  for (let i = -5; i <= 5; i++) b.push(box(.45, Math.sqrt(1 - (i / 6) ** 2) * 9.6, .45, i * 4.8, 26.4 + Math.sqrt(1 - (i / 6) ** 2) * 4.8, 9.6, '#8a5a58'));
  b.push(box(58, .9, .9, 0, 26.4, 9.6, steel), box(58, .9, .9, 0, 26.4, 0, steel));
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.push(box(4, 1.7, 2, s * (22 - i * .04), 24 - i * 1.8, 9.4 + (i * i) * .05, '#1a1628'));
  for (const s of [-1, 1]) { b.push(box(12, 17, 1, s * 38, 9.6, 2, '#2a2140'), box(.8, 21, .8, s * 32.5, 10, 2, steel), box(.8, 21, .8, s * 44, 10, 2, steel)); for (let i = 0; i < 5; i++) b.push(box(3.4, 1.6, 2.4, s * (14 + i * 1.5), 4 + (i % 2) * 1.6, 3 - i, '#17132a')); }
  st.add(new THREE.Mesh(merge(b), VC));
  const screen = new THREE.ShaderMaterial({ uniforms: { ...U, on: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float time,bass,amp,on;uniform sampler2D spec;uniform float head;
    void main(){vec2 p=(u-vec2(.5,.12))*vec2(2.3,1.);float r=length(p);float k=r*9.-time*.9-bass*1.2;float i=mod(floor(k),5.);vec3 c=i<1.?vec3(1.,.72,.22):i<2.?vec3(.93,.25,.18):i<3.?vec3(.45,.1,.35):i<4.?vec3(.08,.42,.45):vec3(1.,.9,.7);
    float s=texture2D(spec,vec2(abs(u.x-.5)*1.7,head)).r;float m=1.-smoothstep(.0,.02,u.y-(.12+s*.36+.05*sin(u.x*30.)*s));c=mix(c,vec3(.05,.03,.14),m);gl_FragColor=vec4(c*on*(.62+amp*.5),1.);
    #include <colorspace_fragment>
    }` });
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(48, 21), screen); sc.position.set(0, 14.6, -11.4); st.add(sc);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 15), screen); w.position.set(s * 38, 10, 2.6); st.add(w); }
  // the band
  const bandG = []; const man = (x, z, h = 1, arm = 0) => { bandG.push(paint(new THREE.CapsuleGeometry(.55 * h, 1.5 * h, 3, 7).translate(x, 4.6, z), '#120d22'), paint(new THREE.SphereGeometry(.42 * h, 8, 6).translate(x, 6.5, z), '#120d22')); if (arm) bandG.push(box(2.8, .3, .3, x + .5 * arm, 4.7, z + .6, '#d9883a', 0, .5 * arm), box(1, 1.1, .35, x - .5 * arm, 4.2, z + .6, '#d9883a', 0, .5 * arm)); };
  man(0, 5, 1.15, 1); man(-8, 4, 1.05, -1); man(8.5, 4, 1.05, 1); man(-15, 1, 1); man(15, 0, 1); bandG.push(cyl(1.3, 1.3, 1.6, 12, 0, 5.2, -7, '#e9452f', Math.PI / 2), cyl(.8, .8, .8, 10, -2.2, 6, -6.6, '#f4c95d'), cyl(.8, .8, .8, 10, 2.2, 6, -6.6, '#f4c95d')); man(0, -8.4, 1.1);
  const band = new THREE.Mesh(merge(bandG), lit); st.add(band);

  // moving light beams
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, bass: U.bass }, vertexShader: 'attribute vec3 tint;varying vec2 u;varying vec3 t;varying float f;void main(){u=uv;t=tint;vec3 n=normalize(normalMatrix*normal);f=abs(n.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;varying vec3 t;varying float f;uniform float k,bass;void main(){gl_FragColor=vec4(t*pow(clamp(u.y,0.,1.),1.6)*(.10+.55*pow(clamp(f,0.,1.),1.5))*k*(.30+bass*.55),1.);}' });
  const beams = []; const bc = ['#ffb347', '#ff4a6a', '#48d0c8', '#ffe39a', '#a06bff'].map(C);
  for (let i = 0; i < 14; i++) { const L = 120 + R() * 50, geo = new THREE.ConeGeometry(5.5, L, 18, 1, true).translate(0, -L / 2, 0).rotateX(Math.PI), c = bc[i % 5], a = new Float32Array(geo.attributes.position.count * 3); for (let k = 0; k < a.length; k += 3) c.toArray(a, k); geo.setAttribute('tint', new THREE.BufferAttribute(a, 3)); const m = new THREE.Mesh(geo, beamM); m.position.set(-26 + i * 4, 27, 8); m.frustumCulled = false; m.userData = { a: R() * 6, i }; st.add(m); beams.push(m); }
  const spr = (c, s, x, y, z, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); m.position.set(x, y, z); m.scale.setScalar(s); m.userData.o = o; g.add(m); return m; };
  const halos = [spr('#ff8a4a', 150, 6, fl + 14, -STAGE + 4, .55), spr('#ffd08a', 60, 6, fl + 9, -STAGE + 9, .5)];

  // the crowd
  const person = arms => { const a = [new THREE.CapsuleGeometry(.3, .85, 2, 6).translate(0, .9, 0), new THREE.SphereGeometry(.2, 6, 5).translate(0, 1.72, 0)]; if (arms) a.push(new THREE.BoxGeometry(.13, .8, .13).rotateZ(.35).translate(-.4, 1.75, 0), new THREE.BoxGeometry(.13, .8, .13).rotateZ(-.35).translate(.4, 1.75, 0)); return merge(a.map(x => paint(x, '#fff'))); };
  const cm = new THREE.ShaderMaterial({ uniforms: { ...U, k: { value: 0 }, sky: { value: C('#3a3370') } }, vertexShader: `varying vec3 c;varying vec3 n;uniform float time,bass,amp;void main(){n=normal;vec3 p=position;vec4 w=instanceMatrix*vec4(0.,0.,0.,1.);float ph=fract(sin(dot(w.xz,vec2(12.98,78.2)))*43758.5);p.y+=abs(sin(time*(2.6+ph)+ph*6.3))*(.10+bass*.32);p.x+=sin(time*1.7+ph*6.3)*.10*p.y;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 c;varying vec3 n;uniform float k,bass;uniform vec3 sky;void main(){vec3 N=normalize(n);float back=max(0.,dot(N,normalize(vec3(0.,.55,-1.))));float up=max(0.,N.y);vec3 col=c*(sky*(.35+.5*up))+vec3(1.,.55,.28)*pow(back,1.4)*k*(.75+bass*.7)+c*up*.25*k;gl_FragColor=vec4(col,1.);\n#include <colorspace_fragment>\n}` });
  const cc = ['#e8654a', '#f0c060', '#4f9aa8', '#e9e2d6', '#8a5aa0', '#d94a6a', '#5a8a5a', '#3a4a80'].map(C), m = new THREE.Matrix4(), qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (const [arms, n] of [[0, 1500 * q | 0], [1, 700 * q | 0]]) { const im = new THREE.InstancedMesh(person(arms), cm, n); for (let i = 0; i < n; i++) { const t = Math.pow(R(), .72), d = STAGE - 16 - t * 84, w = 24 + t * 38, u = 6 + (R() + R() - 1) * w * 1.15; p.set(u, gy(u, d), -d); s.setScalar(1.35 + R() * .4); im.setMatrixAt(i, m.compose(p, qn.setFromAxisAngle(up, (R() - .5) * .8), s)); im.setColorAt(i, cc[Math.floor(R() * 8)]); } im.frustumCulled = false; g.add(im); }

  // glowing tents on the hillsides, vendor row, flags, string lights
  const T = [], solid = [];
  const tent = (u, d, r, c1, c2) => { const y = gy(u, d); T.push(paint(new THREE.ConeGeometry(r, r * 1.15, 10).translate(u, y + r * .95, -d), c1, (k, x, yy) => k.lerp(C(c2), Math.min(1, Math.max(0, (yy - y) / (r * 1.4))))), paint(new THREE.CylinderGeometry(r, r * 1.02, r * .5, 10, 1, true).translate(u, y + r * .22, -d), c1)); };
  for (let i = 0; i < 60; i++) { const side = i % 2 ? 1 : -1, d = 30 + R() * 190, u = side * (74 + R() * 50) + 4; tent(u, d, 2 + R() * 1.7, ['#ffc45e', '#ffb04a', '#ffd98a', '#ff9a5a'][i % 4], ['#a34a3a', '#8a3a4a', '#b0603a'][i % 3]); }
  for (let i = 0; i < 18; i++) { const side = i % 2 ? 1 : -1, d = 46 + Math.floor(i / 2) * 11, u = side * 60 + 6, y = gy(u, d), c = ['#e9452f', '#f4c95d', '#2f9c95', '#f7e8c8', '#e87a3a'][i % 5]; T.push(paint(new THREE.ConeGeometry(5.2, 2.4, 4).rotateY(Math.PI / 4).translate(u, y + 5.4, -d), c, k => k.multiplyScalar(.7))); solid.push(box(.2, 4.4, .2, u - 3.4, y + 2.2, -d - 3.4, '#cfc4d6'), box(.2, 4.4, .2, u + 3.4, y + 2.2, -d - 3.4, '#cfc4d6'), box(.2, 4.4, .2, u - 3.4, y + 2.2, -d + 3.4, '#cfc4d6'), box(.2, 4.4, .2, u + 3.4, y + 2.2, -d + 3.4, '#cfc4d6')); T.push(box(6.4, 1.4, 6.4, u, y + 2.2, -d, '#ffcf7a')); }
  for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, d = 24 + Math.floor(i / 2) * 10, u = side * (44 + 6 * noise(i, 3)) + 6, y = gy(u, d), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 9); sh.quadraticCurveTo(2.6, 8.4, 2.2, 5.5); sh.lineTo(1.7, 0); solid.push(cyl(.08, .1, 13, 5, u, y + 6.5, -d, '#d9d0e0')); T.push(paint(new THREE.ShapeGeometry(sh).translate(u, y + 4, -d), ['#ff6a4a', '#ffc94a', '#3fb8ae', '#ff8ab0', '#ffe9b8'][i % 5], k => k.multiplyScalar(.75))); }
  const tentM = new THREE.MeshBasicMaterial({ vertexColors: true, side: 2 }); const tents = new THREE.Mesh(merge(T), tentM); g.add(tents, new THREE.Mesh(merge(solid), VC));
  const bulbs = []; const line = (a, b2, n, sag) => { for (let i = 0; i <= n; i++) { const t = i / n; bulbs.push([a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b2[2] - a[2]) * t]); } };
  for (const sd of [-1, 1]) for (let i = 0; i < 12; i++) { const d = 24 + i * 10, u = sd * 44 + 6, v = sd * 60 + 6, a = [u, gy(u, d) + 12.5, -d], b2 = [u, gy(u, d + 10) + 12.5, -d - 10]; line(a, b2, 9, 1.8); if (i % 2 === 0) line(a, [v, gy(v, d) + 7, -d], 12, 2.2); }
  const bm = new THREE.MeshBasicMaterial({ color: '#ffdf9a' }), bi = new THREE.InstancedMesh(new THREE.SphereGeometry(.24, 6, 5), bm, bulbs.length); bulbs.forEach((v, i) => bi.setMatrixAt(i, m.identity().setPosition(...v))); bi.frustumCulled = false; g.add(bi);
  const treesDark = 0;
  return {
    g, stage: st, update(t, k, bass) {
      g.visible = k > .002; if (!g.visible) return; screen.uniforms.on.value = k; beamM.uniforms.k.value = k; cm.uniforms.k.value = k; halos.forEach(h => h.material.opacity = h.userData.o * k * (.7 + bass * .5)); bm.color.set('#ffdf9a').multiplyScalar(.5 + k * 1.3); tentM.color.setScalar(.42 + k * .62);
      for (const b of beams) { const { a, i } = b.userData, x = (i - 6.5) / 6.5; b.rotation.z = -x * .75 + Math.sin(t * .5 + a) * .28; b.rotation.x = .3 + Math.sin(t * .37 + a * 2) * .3; }
      band.position.y = Math.abs(Math.sin(t * 3)) * bass * .5;
    }
  };
}
