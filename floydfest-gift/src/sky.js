import * as THREE from 'three';
import { clamp, lerp, smooth } from './road.js';

const C = h => new THREE.Color(h), D = Math.PI / 180;
// where on the road, then: sky top, middle, horizon, near ridge, far ridge, sun light, sun strength, sky fill, ground fill, fill strength, sun azimuth, elevation, stars, disc colour, lamps
const ENV = [
  [0, '#0c1238', '#233a7d', '#6f86c9', '#141d4a', '#3f5398', '#a9bdff', 1.5, '#5b74c8', '#38427e', 1.35, 38, 30, 1, '#fff6d8', 1],
  [500, '#111a4a', '#34509a', '#a9a3d6', '#1c2a62', '#5a6cb0', '#b9c4ff', 1.6, '#6e86d4', '#454c8a', 1.45, 38, 30, .9, '#fff6d8', 1],
  [900, '#2a478f', '#8a7dba', '#ffb59a', '#2b3f7e', '#9a86bb', '#ffc3a0', 1.9, '#8a9ae0', '#6c6aa8', 1.5, 44, 22, .35, '#ffe9c4', .8],
  [1190, '#4577b8', '#c9a5bd', '#ffd0a0', '#3b5c98', '#c2a0b8', '#ffd4a8', 2.2, '#a9bdf0', '#8a86b0', 1.5, 44, 26, 0, '#fff0cc', .4],
  [1330, '#4aa3cf', '#a8dcdc', '#fff0cc', '#37788f', '#a6cfcf', '#fff0cf', 2.7, '#bfe2f4', '#9a9a7a', 1.5, 46, 40, 0, '#fff7dc', 0],
  [1850, '#3398cc', '#92d2e2', '#fdf4d8', '#2d7a86', '#9dcbd4', '#fff4d8', 2.9, '#bfe6f6', '#8a9a68', 1.5, 48, 48, 0, '#fffbe6', 0],
  [2500, '#2b96cf', '#8fdbe0', '#fff2c4', '#2a7a72', '#a4d2bd', '#fff0c8', 3.0, '#c4e8ee', '#8a9a5a', 1.45, 48, 46, 0, '#fff8d8', 0],
  [3100, '#339fce', '#a9e2dc', '#ffeaa6', '#2d7a76', '#b5d9b4', '#ffe9b0', 3.15, '#cdeaf0', '#93945a', 1.45, 46, 36, 0, '#fff5cc', 0],
  [3500, '#58b0dc', '#ffc582', '#ffb12e', '#3d7a8e', '#f5a860', '#ffd48a', 3.25, '#d8e4ea', '#a8804c', 1.4, 42, 24, 0, '#fff2bc', .15],
  [3900, '#6f74b8', '#ff9f68', '#ffb93c', '#424575', '#ee8458', '#ffae5c', 3.1, '#c0a6cc', '#96624c', 1.3, 36, 15, 0, '#fff2b4', .5],
  [4180, '#35307a', '#e8506a', '#ff9a3d', '#2a2456', '#c04a68', '#ff8a4a', 2.3, '#8a70b0', '#6a4058', 1.15, 32, 10, .2, '#ffdf8a', .9],
  [4300, '#1d1c56', '#a83a72', '#ff7a45', '#1b1a44', '#8a3868', '#ff7a5a', 1.6, '#6a5aa8', '#4a3058', 1.1, 32, 7, .6, '#ffc97a', 1],
  [4400, '#0a0d30', '#232562', '#8a3a78', '#0f1238', '#3f2f6c', '#8a86e0', 1.0, '#4a4a98', '#33284e', 1.15, 32, 14, 1, '#fff0d0', 1]
].map(r => r.map((v, i) => typeof v === 'string' ? C(v) : v));
const KEYS = ['s', 'top', 'mid', 'low', 'near', 'far', 'sun', 'sunK', 'hs', 'hg', 'hk', 'az', 'el', 'stars', 'disc', 'lamp'];
const env = {}; KEYS.forEach((k, i) => env[k] = ENV[0][i].isColor ? new THREE.Color() : 0);
export function envAt(s) { let i = 1; while (i < ENV.length - 1 && ENV[i][0] < s) i++; const a = ENV[i - 1], b = ENV[i], t = clamp((s - a[0]) / (b[0] - a[0])); KEYS.forEach((k, j) => { if (a[j].isColor) env[k].copy(a[j]).lerp(b[j], t); else env[k] = lerp(a[j], b[j], t); }); return env; }

const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;

// ── signed distance field, so lettering can throw echoes ─────
const INF = 1e20;
function edt1(f, n, d, v, z) { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = ((f[q] + q * q) - (f[r] + r * r)) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; } }
function edt(g, w, h) { const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; edt1(f, h, d, v, z); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; } for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; edt1(f, w, d, v, z); for (let x = 0; x < w; x++) g[y * w + x] = d[x]; } return g; }
export function sdfText(lines, W = 1280, H = 400, pad = 120, sizes = null) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
  let z = 300; const font = k => `${k}px Shrikhand`; const mw = () => Math.max(...lines.map((l, i) => { x.font = font(z * (sizes ? sizes[i] : 1)); return x.measureText(l).width; }));
  while (mw() > W - pad * 2 || z * lines.length * .98 > H - pad * 1.25) z -= 3;
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const lh = z * .98;
  lines.forEach((l, i) => { x.font = font(z * (sizes ? sizes[i] : 1)); x.fillText(l, W / 2 - z * .03, H / 2 + (i - (lines.length - 1) / 2) * lh + z * .04); });
  const a = x.getImageData(0, 0, W, H).data, o = new Float64Array(W * H), n = new Float64Array(W * H); let mnx = W, mxx = 0;
  for (let i = 0; i < W * H; i++) { const v = a[i * 4 + 3] / 255; o[i] = v >= 1 ? 0 : v <= 0 ? INF : Math.max(0, .5 - v) ** 2; n[i] = v >= 1 ? INF : v <= 0 ? 0 : Math.max(0, v - .5) ** 2; if (v > .5) { const X = i % W; if (X < mnx) mnx = X; if (X > mxx) mxx = X; } }
  edt(o, W, H); edt(n, W, H); const out = new Uint16Array(W * H); for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) out[(H - 1 - y) * W + X] = THREE.DataUtils.toHalfFloat(Math.sqrt(o[y * W + X]) - Math.sqrt(n[y * W + X]));
  const t = new THREE.DataTexture(out, W, H, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.userData = { W, H, z, n: lines.length, x0: mnx / W, x1: mxx / W }; return t;
}

const LAYERS = [[430, .3, 1.5, 3.2], [560, 1.7, 1.7, 2.7], [720, 3.1, 1.9, 2.3], [880, 4.4, 2.1, 1.9], [1170, 5.7, 2.3, 1.5], [1370, 6.9, 2.6, 1.2], [1560, 8.3, 3.0, 1.0]];
export function buildSky(scene, spectrum) {
  const ring = new THREE.Group(); scene.add(ring);
  const U = { time: { value: 0 }, spec: { value: spectrum }, head: { value: 0 }, amp: { value: 0 }, bass: { value: 0 }, focus: { value: 0 }, cam: { value: new THREE.Vector2() } };
  // dome
  const du = { ...U, top: { value: C(0) }, mid: { value: C(0) }, low: { value: C(0) }, disc: { value: C(0) }, sun: { value: new THREE.Vector3(0, .3, -1) }, stars: { value: 0 }, big: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, dots: { value: 5 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2400, 48, 24), new THREE.ShaderMaterial({
    side: 1, depthWrite: false, fog: false, uniforms: du,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,low,disc,sun;uniform float time,stars,bass,amp,big,dots;uniform vec2 cam;${NOISE}
    void main(){vec3 v=normalize(d);float e=asin(clamp(v.y,-1.,1.))*57.3;
      // a printed gradient: flat steps joined by halftone dots
      vec2 g=mat2(.866,.5,-.5,.866)*gl_FragCoord.xy/dots;float ht=length(fract(g)-.5)*1.25;
      float x=clamp((e-2.)/52.,0.,1.);float k=x*11.;float q=(floor(k)+step(ht,fract(k)))/11.;q=mix(x,q,.6);
      vec3 c=q<.36?mix(low,mid,q/.36):mix(mid,top,smoothstep(0.,1.,(q-.36)/.64));
      float a=acos(clamp(dot(v,sun),-1.,1.))*57.3;
      // the sun and its echoes
      float R=3.3+big*2.2+bass*.5;float w=fwidth(a);
      for(int i=6;i>0;i--){float r=R+float(i)*(2.1+big*1.3)+bass*float(i)*.35;c=mix(c,mix(disc,c,.45+float(i)*.085),(1.-smoothstep(r-w,r+w,a))*.36);}
      c=mix(c,disc*1.08,1.-smoothstep(R-w,R+w,a));
      // flat ribbon clouds
      float az=atan(v.x,-v.z);float n=vn(vec2(az*5.+time*.006+cam.x*.0004,e*.62))*.6+vn(vec2(az*13.+time*.01,e*1.5+7.))*.4;float cl=smoothstep(.61,.625,n)*smoothstep(6.,12.,e)*(1.-smoothstep(24.,38.,e));float cl2=smoothstep(.685,.70,n)*smoothstep(6.,12.,e)*(1.-smoothstep(24.,38.,e));
      c=mix(c,mix(low,disc,.35),cl*.34*(1.-stars*.75));c=mix(c,mix(low,disc,.75),cl2*.4*(1.-stars*.8));
      if(stars>0.){vec2 p=vec2(az*60.,e*1.05);vec2 i=floor(p);float r=h1(i);vec2 o=vec2(h1(i+3.),h1(i+7.))*.7+.15;float s=length((fract(p)-o)*vec2(cos(e/57.3),1.));float tw=.6+.4*sin(time*2.+r*40.);c+=vec3(1.,.95,.82)*(1.-smoothstep(0.,.09*(.5+r*.7),s))*step(.76,r)*stars*tw*smoothstep(5.,18.,e)*1.3;}
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); dome.renderOrder = -20; ring.add(dome);

  // ridgelines: each one hears the music a little later than the one in front
  const ridges = LAYERS.map(([R, el, rough, react], i) => {
    const N = 900, arc = 190 * D, pos = [], idx = []; for (let k = 0; k <= N; k++) for (const v of [0, 1]) pos.push((k / N - .5) * arc, v, 0); for (let k = 0; k < N; k++) idx.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      side: 2, uniforms: { ...U, R: { value: R }, el: { value: el }, rough: { value: rough }, react: { value: react }, id: { value: i }, yaw: { value: 0 }, col: { value: C(0) }, mist: { value: C(0) }, line: { value: C(0) } },
      vertexShader: `uniform float R,el,rough,react,id,yaw,amp,head,focus;uniform vec2 cam;uniform sampler2D spec;varying float vD,vA,vL;${NOISE}
      void main(){float a=position.x+yaw;vec2 dir=vec2(sin(a),-cos(a));vec2 w=(dir*R+cam*(.32-.03*id))*.0031+id*17.3;
        float n=vn(w)*.55+vn(w*2.3)*.27+vn(w*5.1)*.13+vn(w*13.)*.05*(1.-id*.1);
        float da=a-focus;da=atan(sin(da),cos(da));float u=clamp(abs(da)/.95,0.,1.);
        float row=fract(head-(id*5.+1.)/128.);float s=texture2D(spec,vec2(u*.86+.02,row)).r;
        float env=1.-smoothstep(.75,1.05,abs(da));
        float comb=.45+.55*pow(abs(sin(da*(34.+id*3.)+id))+.0001,1.5);
        float e=el+(n-.42)*rough*4.2+s*react*env*amp*comb*1.35;
        float y=position.y>.5?R*tan(e*.01745):-R*.35;vL=s*env*amp;vA=da;vD=0.;
        vD=position.y>.5?0.:R*tan(e*.01745)+R*.35;
        gl_Position=projectionMatrix*viewMatrix*vec4(modelMatrix[3].x+dir.x*R,modelMatrix[3].y+y,modelMatrix[3].z+dir.y*R,1.);}`,
      fragmentShader: `uniform vec3 col,mist,line;uniform float R,id,time,amp,bass;varying float vD,vA,vL;
      void main(){float d=vD/R*57.3;vec3 c=mix(col,mist,smoothstep(.3,4.6,d));
        float sp=.62;float k=d/sp-.55;float f=abs(fract(k)-.5);float w=fwidth(k);float l=1.-smoothstep(.09,.09+w*1.4,abs(f-.0)-.0);
        l*=step(0.,k)*(1.-smoothstep(1.6,5.5+vL*3.,k));
        c=mix(c,line,l*(.26+.6*clamp(vL*1.6,0.,1.)));
        float rim=1.-smoothstep(.0,.16,d);c=mix(c,line,rim*(.35+.5*clamp(vL*1.5,0.,1.)));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
    const r = new THREE.Mesh(g, m); r.frustumCulled = false; r.renderOrder = -10 - i; ring.add(r); return r;
  });
  // valley mist
  const mistM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: C(0) } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform vec3 c;void main(){float r=length(p);gl_FragColor=vec4(c,smoothstep(150.,330.,r)*.96);\n#include <colorspace_fragment>\n}' });
  const mist = new THREE.Mesh(new THREE.RingGeometry(140, 440, 48, 1).rotateX(-Math.PI / 2), mistM); mistM.vertexShader = mistM.vertexShader.replace('p=position.xy', 'p=position.xz'); mist.position.y = -30; mist.renderOrder = -5; ring.add(mist);

  // lettering that rises from behind the ridges
  const tm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U, map: { value: null }, tx: { value: new THREE.Vector2(1280, 400) }, rise: { value: 0 }, fall: { value: 0 }, c1: { value: C(0) }, c2: { value: C(0) }, c3: { value: C(0) }, ink: { value: C('#1a1230') }, face: { value: C('#fff4d8') }, reach: { value: 1 }, glow: { value: 0 } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vU;uniform sampler2D map;uniform vec2 tx;uniform float rise,fall,time,bass,amp,reach,glow;uniform vec3 c1,c2,c3,ink,face;
    float ez(float t){t=clamp(t,0.,1.);float b=1.6;t-=1.;return t*t*((b+1.)*t+b)+1.;}
    void main(){float dl=abs(vU.x-.5)*1.1;float up=ez(rise*1.55-dl);float dn=smoothstep(0.,1.,fall*1.5-dl);
      float wob=sin(vU.x*9.+time*1.7)*.006*(1.+bass*4.);
      vec2 u=vec2(vU.x,vU.y+(1.-up)*1.25+dn*1.25+wob);if(u.y>1.||u.y<0.)discard;
      float d=texture2D(map,u).r;float w=max(fwidth(d),.6);float th=8.5+bass*3.2;
      vec3 c=face;float a=1.;
      float ins=smoothstep(-w,w,d+7.)*(1.-smoothstep(-w,w,d+4.));c=mix(c,c1,ins*.9);
      vec3 b=ink;float k=(d-3.5)/th;
      if(k>0.){if(k<1.)b=c1;else if(k<1.35)b=ink;else if(k<2.35)b=c2;else if(k<2.7)b=ink;else if(k<3.7)b=c3;else b=ink;}
      c=mix(c,b,smoothstep(-w*.6,w*.6,d));
      float edge=3.5+th*4.05;a=1.-smoothstep(edge-w,edge+w,d);
      // the echo: rings leaving the letters
      float o=d-edge;float sp=15.;float r=abs(fract(o/sp-time*.55)-.5)*sp;float ln=(1.-smoothstep(1.,1.+w*1.3,r))*smoothstep(1.,5.,o)*(1.-smoothstep(10.,58.*reach,o))*(.35+amp*.9)*step(.2,rise)*(1.-dn);
      float al=max(a,ln*.8);c=mix(face,c,a);vec2 m=smoothstep(vec2(0.),vec2(.02,.04),vU)*smoothstep(vec2(0.),vec2(.02,.04),1.-vU);al*=m.x*m.y;
      c+=face*glow*exp(-max(d,0.)*.05)*.0;
      gl_FragColor=vec4(c,al);
      #include <colorspace_fragment>
    }` });
  const title = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), tm); title.renderOrder = -13.5; title.visible = false; title.frustumCulled = false; ring.add(title);

  const tmp = new THREE.Color();
  return {
    U, du, tm, title, ring, dome, ridges,
    update(e, cam, base, yaw, titleYaw) {
      ring.position.set(cam.position.x, base, cam.position.z); du.top.value.copy(e.top); du.mid.value.copy(e.mid); du.low.value.copy(e.low); du.disc.value.copy(e.disc); du.stars.value = e.stars;
      U.cam.value.set(cam.position.x, cam.position.z); dome.position.y = cam.position.y - base;
      ridges.forEach((r, i) => { const t = i / (LAYERS.length - 1), u = r.material.uniforms; u.yaw.value = yaw; u.col.value.copy(e.near).lerp(e.far, Math.pow(t, .8)); u.mist.value.copy(u.col.value).lerp(e.low, .62); u.line.value.copy(e.low).lerp(e.disc, .55); });
      mistM.uniforms.c.value.copy(ridges[0].material.uniforms.mist.value);
      const R = 930; title.position.set(Math.sin(titleYaw) * R, title.userData.y || 200, -Math.cos(titleYaw) * R); title.rotation.y = -titleYaw;
      return tmp.copy(ridges[0].material.uniforms.mist.value);
    },
    setTitle(t, ink) { tm.uniforms.map.value = t; tm.uniforms.tx.value.set(t.userData.W, t.userData.H); if (ink) { tm.uniforms.c1.value.set(ink[0]); tm.uniforms.c2.value.set(ink[1]); tm.uniforms.c3.value.set(ink[2]); } }
  };
}
