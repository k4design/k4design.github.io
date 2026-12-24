import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { cx, cy, heading, pitch, camAt, frame, clamp, lerp, smooth, dayAt, ground, noise, END, PARK, TUNNEL, FEST } from './road.js';
import { buildWorld, signPics } from './world.js';
import { PICS, sheet, url } from './pics.js';
import { ridges, sun as disc, wagon } from './art.js';
import { buildCar } from './car.js';
import { buildSky, envAt, sdfText } from './sky.js';
import { buildFest } from './fest.js';
import { Radio, BANDS, ROWS } from './audio.js';
import { ACTS } from './acts.js';
import { GIFT, DAYS, CHAPTERS } from './gift.js';
import { setupEnding } from './ending.js';

const $ = s => document.querySelector(s), B = document.body, Q = new URLSearchParams(location.search);
const act = n => ACTS.find(a => a.name === n), small = Math.min(innerWidth, innerHeight) < 560, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
CHAPTERS.forEach(c => c.a = c.act && act(c.act));
const SONGS = CHAPTERS.filter(c => c.a), CRUISE = 21;

$('#to').textContent = GIFT.to + ','; $('#coverline').textContent = GIFT.cover;

// ── state ────────────────────────────────────────────────────
const D = { s: 34, v: 0, mode: 'cover', paused: false, boost: 0, t: 0, light: 0, night: 0, fin: 0, chapter: -1 };
const radio = new Radio();

async function boot() {
  await Promise.all([document.fonts.load('40px Shrikhand', 'Mom'), document.fonts.load('900 40px Overpass', 'MOM'), document.fonts.load('800 40px Overpass', 'MOM')]).catch(() => {});
  const canvas = $('#gl'), gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  await Promise.race([Promise.all(signPics.map(n => sheet(n).done)), new Promise(r => setTimeout(r, 2600))]);   // the painted signs carry photographs
  const maxDpr = small ? 1.75 : 2; let dpr = Math.min(devicePixelRatio, maxDpr); gl.setPixelRatio(dpr); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, .3, 4200); scene.fog = new THREE.Fog('#000', 60, 430);
  const sun = new THREE.DirectionalLight('#fff', 2), hemi = new THREE.HemisphereLight('#fff', '#888', 1); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 330 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; scene.add(sun, sun.target, hemi);
  const spec = new THREE.DataTexture(radio.data, BANDS, ROWS, THREE.RedFormat, THREE.UnsignedByteType); spec.wrapT = THREE.RepeatWrapping; spec.minFilter = spec.magFilter = THREE.LinearFilter;
  const sky = buildSky(scene, spec), quality = small ? .55 : 1, world = buildWorld(scene, quality); await tick();
  const car = buildCar(GIFT.plate); scene.add(car.car); const fest = buildFest(scene, sky.U, car.glow, quality); await tick();

  // lettering for each song, made ahead of time
  const titles = []; for (const c of CHAPTERS) { if (!c.a) continue; const long = c.big[0].length > 11 && innerWidth / innerHeight < 1; const L = innerWidth / innerHeight < 1 ? split(c.big[0]) : c.big; titles.push([c, sdfText(L, 1280, L.length > 1 ? 560 : 400)]); await tick(); }
  const finT = sdfText(['FloydFest', '27 Echoes'], 1400, 760, 130, [1, .62]);
  function split(s) { const w = s.split(' '); if (w.length < 2) return [s]; const m = Math.ceil(w.length / 2); return w.length === 3 && w[0].length < 4 ? [w.slice(0, 2).join(' '), w[2]] : [w.slice(0, m).join(' '), w.slice(m).join(' ')]; }

  // weather: snow, petals, fireflies share one cloud that follows the camera
  const W = weather(small ? 700 : 1500); scene.add(W.pts);

  const comp = new EffectComposer(gl, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .4, .55, .82); comp.addPass(bloom);
  const post = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 }, flash: { value: 0 }, px: { value: new THREE.Vector2() }, vig: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float time,flash,vig;uniform vec2 px;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    vec3 sr(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
    void main(){vec2 o=px*.7;vec3 c=vec3(texture2D(tDiffuse,u+o*vec2(.9,.3)).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o*vec2(.7,.4)).b);
      c=c/(1.+max(vec3(0.),c-.85)*.55);c=sr(c);float g=h(floor(gl_FragCoord.xy/1.5)+floor(time*12.)*7.)-.5;float p=h(floor(gl_FragCoord.xy/2.))-.5;c+=g*.028+p*.022;
      vec2 q=(u-.5)*vec2(1.,.9);c*=1.-vig*.34*smoothstep(.28,.82,length(q)*1.15);c=mix(c,vec3(1.,.96,.86),flash);gl_FragColor=vec4(c,1.);}` }); comp.addPass(post);

  function size() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(dpr); gl.setSize(w, h, false); comp.setPixelRatio(dpr); comp.setSize(w, h); bloom.resolution.set(w / 2, h / 2); cam.aspect = w / h; post.uniforms.px.value.set(1 / w, 1 / h); sky.du.dots.value = 5 * dpr; }
  addEventListener('resize', size); size();

  // ── per-frame ──────────────────────────────────────────────
  const p = new THREE.Vector3(), l = new THREE.Vector3(), cp = new THREE.Vector3(), cl = new THREE.Vector3(), fwd = new THREE.Vector3(), sd = new THREE.Vector3(); let yaw = 0, tyaw = 0, snap = true, last = performance.now(), cur = null, base = 0, flash = 0, slow = 0, frames = 0;
  D.jump = s => { D.s = s; snap = true; flash = .9; if (radio.ctx) radio.tune(.12, .3); };
  D.ending = setupEnding({ D, radio, GIFT, ACTS, B, $ });

  function step(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; D.t += dt; if (!D.hold) frame1(dt);
    if (!D.hold) { comp.render(); if (++frames > 90 && D.mode !== 'cover') { slow = lerp(slow, dt, .02); if (slow > .023 && dpr > 1) { dpr = Math.max(1, dpr - .35); slow = .016; frames = 0; size(); } } }
    requestAnimationFrame(step);
  }
  function frame1(dt) {
    const t = D.t;
    if (D.mode === 'drive') {
      const want = D.paused ? 0 : CRUISE * (1 - smooth(END - 40, PARK, D.s) * .96); D.v = lerp(D.v, want, 1 - Math.exp(-dt * (D.paused ? 2.4 : .9))); D.boost *= Math.exp(-dt * 2.2);
      D.s = clamp(D.s + (D.v + D.boost) * dt, 0, PARK); if (D.s > PARK - 1.2) finale();
    } else if (D.mode !== 'cover') { D.v = lerp(D.v, 0, 1 - Math.exp(-dt * 2)); D.fin += dt; D.night = Math.min(1, D.night + dt / 9); }
    D.light = lerp(D.light, D.mode === 'cover' ? 0 : 1, 1 - Math.exp(-dt * 3));
    const s = D.s, e = envAt(D.mode === 'fin' || D.night ? 4300 + 100 * D.night : s), speed = clamp((D.v + Math.abs(D.boost)) / CRUISE, 0, 2.4);
    const inT = smooth(TUNNEL[0] - 4, TUNNEL[0] + 8, s) * (1 - smooth(TUNNEL[1] - 6, TUNNEL[1] + 6, s));

    // car
    const h = heading(s), bump = calm ? 0 : (noise(s * .9, 1) * .018 + noise(s * .23, 5) * .03) * clamp(speed); frame(s, 1.8, 0, 0, car.car.position); car.car.rotation.set(0, -h, 0); car.body.rotation.x = pitch(s) + bump * .35 - (D.accel || 0); car.body.rotation.z = -(heading(s + 8) - h) * .5 + bump * .4; car.body.position.y = bump; car.wheels.forEach(w => w.rotation.x -= D.v * dt / .42);
    const summer = s > (TUNNEL[0] + TUNNEL[1]) / 2; car.winter.visible = !summer; car.summer.visible = summer; car.lights(D.light * Math.max(e.lamp, inT));

    // camera
    const k = camAt(s), portrait = clamp(1.25 - innerWidth / innerHeight), wide = 1 + portrait * .55; frame(s, k[1] * (1 - portrait * .25), k[2] * (1 + portrait * .25), -k[3] * wide, p); frame(s, 1.8 * .5 + k[4] * (1 - portrait * .4), k[5] + portrait * 2.2, k[6], l);
    const gy = cy(s + Math.min(0, -k[3])) + ground(Math.max(0, s - k[3]), k[1]) + 1.1; if (p.y < gy && !inT) p.y = gy;
    if (D.mode === 'fin') { const z = smooth(0, 14, D.fin); p.y += z * 1.5; l.y += Math.sin(t * .1) * .3; }
    if (!calm) { p.x += Math.sin(t * .37) * .12; p.y += Math.sin(t * .51) * .07 + noise(t * 9, 3) * .012 * speed; }
    const f = snap ? 1 : 1 - Math.exp(-dt * 5); cp.lerp(p, f); cl.lerp(l, f); cam.position.copy(cp); cam.lookAt(cl); const fov = k[7] * (1 + portrait * .32) + clamp(speed - 1, 0, 1.4) * 5; if (Math.abs(cam.fov - fov) > .02) cam.fov = snap ? fov : lerp(cam.fov, fov, f); cam.updateProjectionMatrix();
    cam.getWorldDirection(fwd); const y1 = Math.atan2(fwd.x, -fwd.z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); yaw = snap ? y1 : yaw + wrap(y1 - yaw) * f; tyaw = snap ? y1 : tyaw + wrap(y1 - tyaw) * (1 - Math.exp(-dt * 1.6));
    base = snap ? cy(s) : lerp(base, cy(s), 1 - Math.exp(-dt * 2));

    // chapter, title, narration
    let i = CHAPTERS.length - 1; while (i > 0 && CHAPTERS[i].s > s) i--; const c = CHAPTERS[i], q = (s - c.s) / Math.max(1, c.end - c.s); if (i !== D.chapter) { D.chapter = i; chapter(c); }
    let show = null, rise = 0, fall = 0; if (D.mode === 'fin') { show = finT; rise = smooth(1.2, 6.2, D.fin); fall = D.ending.hideTitle(); if (cur !== finT) { cur = finT; sky.setTitle(finT, ['#ffcf4a', '#e8453c', '#1f8a8a']); } } else if (c.a) { const T = titles.find(x => x[0] === c)[1]; if (cur !== T) { cur = T; sky.setTitle(T, c.ink); } show = T; rise = smooth(.015 + (c.wait || 0), .13 + (c.wait || 0), q); fall = smooth(.335, .43, q); }
    sky.title.renderOrder = D.mode === 'fin' ? 5 : -13.5; sky.title.visible = !!show && D.mode !== 'cover' && fall < 1 && rise > 0;
    if (show) { const u = show.userData, big = D.mode === 'fin', hw = Math.tan(cam.fov * .00873) * cam.aspect * 930, tw = u.x1 - u.x0, w2 = Math.min(hw * 2 * (big ? .84 : .8) / tw, (big ? 142 : 200) * u.W / u.z), lh = u.z * w2 / u.W; sky.title.scale.set(w2, w2 * u.H / u.W, 1); sky.title.userData.y = 104 + (big ? portrait * 20 : Math.max(portrait * 62, clamp((190 - lh) / 100) * 44)) + lh * (.5 + (u.n - 1) * .49); sky.tm.uniforms.rise.value = rise; sky.tm.uniforms.fall.value = fall; sky.tm.uniforms.reach.value = big ? 2.2 : 1; }
    snapshot(D.mode === 'drive' && c.a && q > .03 + (c.wait || 0) && q < .405 ? c : null);
    if (D.mode === 'drive') caption(c.lines.find(x => q >= x[0] && q <= x[1])); else if (D.mode === 'cover') caption(null);

    // light and air
    const U = sky.U; U.time.value = t; U.bass.value = radio.bass; U.amp.value = radio.amp; U.head.value = (radio.row + .5) / ROWS; spec.needsUpdate = true;
    const sunAz = tyaw * .35 + e.az * .01745 * .75, el = e.el * .01745; sd.set(Math.sin(sunAz) * Math.cos(el), Math.sin(el), -Math.cos(sunAz) * Math.cos(el));
    const discAz = tyaw + (cam.aspect < 1 ? .1 : .30) + D.night * .26, discEl = clamp(e.el * .62, 6, 24) * .01745; sky.du.sun.value.set(Math.sin(discAz) * Math.cos(discEl), Math.sin(discEl), -Math.cos(discAz) * Math.cos(discEl)); sky.du.big.value = smooth(3300, 4100, s) * (1 - D.night);
    U.focus.value = tyaw; const fog = sky.update(e, cam, base, yaw, tyaw); scene.fog.color.copy(fog); scene.fog.near = lerp(70, 130, D.night); scene.fog.far = 430 + D.night * 120;
    sun.color.copy(e.sun); sun.intensity = e.sunK * (1 - inT * .8); hemi.color.copy(e.hs); hemi.groundColor.copy(e.hg); hemi.intensity = e.hk * (1 - inT * .45); const tx = lerp(cp.x, car.car.position.x, .5) + fwd.x * 18, tz = lerp(cp.z, car.car.position.z, .5) + fwd.z * 18; sun.target.position.set(Math.round(tx / 2) * 2, cy(s), Math.round(tz / 2) * 2); sun.position.copy(sun.target.position).addScaledVector(sd, 160);
    if (s > 80 && s < TUNNEL[1] && inT > .5) flash = Math.max(flash, 0); if (D.ps < TUNNEL[1] - 2 && s >= TUNNEL[1] - 2 && !snap) flash = Math.max(flash, .55); D.ps = s;
    flash = Math.max(0, flash - dt * .85); post.uniforms.flash.value = flash * flash; post.uniforms.time.value = t; bloom.strength = .3 + e.lamp * .3 + D.night * .15; bloom.threshold = 1.02;
    world.update(s - (k[3] < 0 ? 12 : 0), 470, t); fest.update(t, Math.max(smooth(4090, 4300, s) * .8, D.night), radio.bass); W.update(cam, s, t, e, D.night, inT);
    radio.idle = D.mode !== 'cover'; radio.update(dt, D.mode === 'cover' ? 0 : speed, smooth(2600, 3300, s) * smooth(3600, 4300, s) * .8 + D.night * .4, D.mode === 'fin' ? .42 : .07, t);
    hud(s); snap = false;
  }

  function chapter(c) {
    if (D.mode === 'cover') return;
    ink(c.ink);
    if (c.a) { radio.play(c.a); } else if (c.s === 0) { radio.stop(); }
    const i = SONGS.indexOf(c); if (i >= 0) { stBtns[i].classList.add('lit'); if (SONGS[i + 1]) radio.load(SONGS[i + 1].a); if (SONGS[i + 2]) radio.load(SONGS[i + 2].a); } nowPlaying();
  }
  function finale() { if (D.mode !== 'drive') return; D.mode = 'fin'; D.fin = 0; B.classList.add('finale'); if (!radio.cur) radio.play(act('Ziggy Marley')); D.ending.start(); }
  D.finale = finale; D.finaleSong = () => radio.play(act('Ziggy Marley'));

  // ── controls ───────────────────────────────────────────────
  $('#key').onclick = () => { if (D.mode !== 'cover') return; $('#key').classList.add('on'); try { radio.start(); radio.crank(); setTimeout(() => D.s < 330 && radio.carol(), 1500); } catch (x) { console.warn(x); } radio.load(SONGS[0].a); D.mode = 'pre'; setTimeout(() => { D.mode = 'drive'; D.fin = 0; D.night = 0; B.classList.add('driving'); D.chapter = -1; }, calm ? 200 : 1300); };
  const pause = v => { D.paused = v ?? !D.paused; B.classList.toggle('stopped', D.paused); $('#go').setAttribute('aria-label', D.paused ? 'Keep driving' : 'Pull over'); };
  $('#go').onclick = () => pause(); $('#vol').onclick = mute; function mute() { radio.muted = !radio.muted; radio.applyMute(); B.classList.toggle('muted', radio.muted); $('#vol').setAttribute('aria-label', radio.muted ? 'Turn the radio on' : 'Mute the radio'); }
  const skip = d => { if (D.mode !== 'drive') return; const i = CHAPTERS.findIndex(c => c === CHAPTERS[D.chapter]), n = clamp(i + d, 0, CHAPTERS.length - 1); D.jump(n === CHAPTERS.length - 1 ? 4180 : CHAPTERS[n].s + (n ? 2 : 40)); };
  addEventListener('keydown', x => { if (D.mode === 'cover') { if (x.code === 'Space' || x.code === 'Enter') { x.preventDefault(); $('#key').click(); } return; } if (x.key === 'm') mute(); if (x.key === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); if (x.key === 'h') radio.honk(); if (D.mode !== 'drive') return; if (x.code === 'Space' && x.target.tagName !== 'BUTTON') { x.preventDefault(); pause(); } if (x.key === 'ArrowRight') skip(1); if (x.key === 'ArrowLeft') skip(-1); if (x.key === 'ArrowUp') D.boost = 46; });
  addEventListener('wheel', x => { if (D.mode === 'drive') D.boost = clamp(D.boost + x.deltaY * .16, -70, 90); }, { passive: true });
  let ty = null, moved = 0; canvas.addEventListener('pointerdown', x => { ty = x.clientY; moved = 0; }); addEventListener('pointermove', x => { if (ty === null || D.mode !== 'drive') return; const d = ty - x.clientY; moved += Math.abs(d); D.boost = clamp(D.boost + d * .5, -70, 90); ty = x.clientY; }); addEventListener('pointerup', () => { if (ty !== null && moved < 6 && D.mode === 'drive') radio.honk(); ty = null; });
  document.addEventListener('visibilitychange', () => { if (radio.ctx && D.mode !== 'cover') radio.hold(document.hidden); });

  // ── dashboard ──────────────────────────────────────────────
  const X = s => clamp(s / END) * 100, stBtns = SONGS.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.left = X(c.s) + '%'; b.setAttribute('aria-label', 'Station ' + (i + 1)); b.onclick = x => { x.stopPropagation(); if (D.mode === 'drive') D.jump(c.s + 2); }; $('#stations').append(b); return b; });
  { const ms = [['Jan', 7], ['Feb', 38], ['Mar', 66], ['Apr', 97], ['May', 127], ['Jun', 158], ['Jul', 188]]; for (const [n, d] of ms) { let s = 0; while (dayAt(s) < d) s += 4; const e = document.createElement('span'); e.textContent = n; e.style.left = X(s) + '%'; $('#months').append(e); } }
  $('#dial').onclick = x => { const r = $('#dial').getBoundingClientRect(), k = clamp((x.clientX - r.left) / r.width); if (D.mode === 'drive') D.jump(Math.min(k * END, 4240)); };
  // The days roll over like an odometer: each one rests, then turns.
  $('#days').innerHTML = counter(); const drums = [...document.querySelectorAll('#days .drum')], needle = $('#needle'), rolled = [-1, -1, -1]; let shown = -1;
  const roll = v => { const n = Math.ceil(v), p = n - (calm ? 0 : smooth(.56, 1, n - v)), o = p % 10, c1 = Math.max(0, o - 9), t = Math.floor(p / 10) % 10, h = Math.floor(p / 100) % 10; [h + (t === 9 ? c1 : 0), t + c1, o].forEach((d, i) => { if (Math.abs(d - rolled[i]) > .002) { rolled[i] = d; drums[i].setAttribute('transform', `translate(0 ${(-d * CELL).toFixed(2)})`); } }); };
  const ink = (c = ['#f4c95d', '#e4572e', '#7fb7d6']) => c.forEach((x, i) => B.style.setProperty('--c' + (i + 1), x));  ink();
  // A print of whoever is on the radio stands up beside the car while their name is in the sky.
  const prints = SONGS.map(c => { const p = PICS[c.a.name], f = document.createElement('figure'), im = new Image(); im.alt = ''; im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.onerror = () => f.dead = true; im.src = url(p, 600); im.decode?.().catch(() => {}); im.style.objectPosition = p.pos; f.style.setProperty('--ar', p.ar); const t = document.createElement('figcaption'); t.textContent = c.big[0]; f.append(im, t); $('#prints').append(f); return f; }); let up = null;
  function snapshot(c) { if (c === up) return; up = c; const k = SONGS.indexOf(c); prints.forEach((f, i) => f.classList.toggle('on', i === k && !f.dead)); }
  const thumb = $('#thumb'), blank = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#ff9a4a"/>${disc(140, 66, 24, '#fff0b0', '#ff9a4a', 5)}${ridges(200, 200, ['#ee6a5a', '#b8405f', '#6d2a58', '#34194a'], 7, .5, .9)}${wagon(46, 186, 1)}</svg>`); thumb.onerror = () => { thumb.src = blank; };
  function hud(s) { needle.style.left = X(s) + '%'; const y = dayAt(s), d = Math.floor(y); roll(DAYS - y); if (d === shown) return; shown = d; const w = DAYS - d === 1 ? 'day' : 'days'; document.querySelectorAll('#days .w1').forEach(x => { if (x.textContent !== w) x.textContent = w; }); $('#date').textContent = new Date(2026, 11, 25 + d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
  function nowPlaying() { const P = radio.cur; $('#song').textContent = P ? P.act.song : radio.carolOn || D.s < 340 ? 'Silent Night' : ''; { const src = P ? url(PICS[P.act.name], 600) : blank; if (thumb.dataset.for !== (P ? P.act.name : '')) { thumb.dataset.for = P ? P.act.name : ''; thumb.style.objectPosition = P ? PICS[P.act.name].pos : ''; thumb.src = src; } } $('#artist').textContent = P ? (P.ok === false ? 'No signal. The radio needs the internet.' : P.act.by) : 'Christmas morning'; } D.now = nowPlaying; nowPlaying();
  const cap = $('#caption'), capP = cap.firstElementChild; let line = null; function caption(L) { if (L === line) return; line = L; if (L) { capP.textContent = L[2]; cap.classList.add('on'); } else cap.classList.remove('on'); }

  D.caption = caption; window.__drive = { D, radio, cam, gl, comp, render(s, t = 3, mode) { D.hold = true; if (mode) D.mode = mode; D.s = s; D.t = t; snap = true; flash = 0; D.light = D.mode === 'cover' ? 0 : 1; D.boost = 0; frame1(0); snap = true; frame1(0.0001); D.ps = s; flash = 0; post.uniforms.flash.value = 0; comp.render(); return gl.info.render; }, fakeAudio(v) { for (let r = 0; r < ROWS; r++) for (let i = 0; i < BANDS; i++) radio.data[r * BANDS + i] = 255 * v * Math.pow(.5 + .5 * Math.sin(i * .9 + r * .35), 2) * (1 - i / BANDS * .5); radio.amp = v; radio.bass = v * .8; } };
  // Show the whole road to the graphics card once, behind the loading screen, so nothing hitches on the drive.
  { const was = { s: D.s, t: D.t, chapter: D.chapter, hold: D.hold, light: D.light, ps: D.ps }; for (const [, T] of titles) gl.initTexture(T); for (const T of world.tex) gl.initTexture(T); gl.initTexture(finT); sky.setTitle(titles[0][1], titles[0][0].ink); cur = titles[0][1];
    for (const s of [500, 900, 1420, 1740, 1810, 2130, 2700, 3400, 4100, 4299]) { window.__drive.render(s); if (s === 500 || s === 4299) { sky.title.visible = true; sky.tm.uniforms.rise.value = 1; comp.render(); sky.title.visible = false; } await tick(); }
    Object.assign(D, was); flash = 0; snap = true; }
  last = performance.now(); requestAnimationFrame(step); await tick(); await tick(); B.classList.remove('is-loading');
}
// The countdown: one sticker, outlined in the same echoing bands as the names in the sky.
const CELL = 100;
function counter() {
  const W = 66, X0 = 34, Y0 = 34, H = 100, n = 3, box = (w, c) => `<rect x="${X0 - 6}" y="${Y0 - 6}" width="${n * W + 14}" height="${H + 12}" rx="14" stroke-width="${w}" ${c}/>`;
  const words = (w, c) => `<g stroke-width="${w}" ${c}><text class="w1" x="262" y="80">days</text><text x="262" y="132">to go</text></g>`, layer = (w, k) => { const c = `class="${k}"`; return box(w, c) + words(w, c); };
  const col = Array.from({ length: 12 }, (_, i) => `<text x="${W / 2 - 1}" y="${(i - 0) * CELL + 80}">${i % 10}</text>`).join('');
  return `<svg viewBox="0 0 448 186"><defs><linearGradient id="dr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0616" stop-opacity=".78"/><stop offset=".24" stop-color="#0a0616" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".13"/><stop offset=".72" stop-color="#0a0616" stop-opacity="0"/><stop offset="1" stop-color="#0a0616" stop-opacity=".82"/></linearGradient>${[0, 1, 2].map(i => `<clipPath id="dc${i}"><rect x="0" y="0" width="${W - 3}" height="${H}" rx="7"/></clipPath>`).join('')}</defs>
  <g class="echo">${layer(54, 'e3')}${layer(39, 'ek')}${layer(35, 'e2')}${layer(23, 'ek')}${layer(19, 'e1')}${layer(9, 'ek')}</g>${words(0, 'class="ef"')}
  ${[0, 1, 2].map(i => `<g transform="translate(${X0 + 1 + i * (W + 1)} ${Y0})" clip-path="url(#dc${i})"><rect width="${W}" height="${H}" fill="${i > 1 ? '#e4452f' : '#241b40'}"/><g class="drum">${col}</g><rect width="${W}" height="${H}" fill="url(#dr)"/></g>`).join('')}
  </svg><em id="date"></em>`;
}
const tick = () => new Promise(r => setTimeout(r, 0));

function weather(N) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(N * 3), b = new Float32Array(N); for (let i = 0; i < N; i++) { a.set([Math.random(), Math.random(), Math.random()], i * 3); b[i] = Math.random(); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('r', new THREE.BufferAttribute(b, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, snow: { value: 0 }, petal: { value: 0 }, fly: { value: 0 }, px: { value: 1 }, tint: { value: new THREE.Color() } }, vertexShader: `attribute float r;uniform float t,snow,petal,fly,px;uniform vec3 c;varying vec4 q;varying float k;void main(){vec3 S=vec3(64.,30.,64.);vec3 p=position*S;float on;vec3 v;float z;
      float kind=snow>.01?0.:petal>.01?1.:2.;
      if(kind<.5){v=vec3(1.1+sin(t*.7+r*30.)*.4,-2.6-r*2.2,.6);on=step(r,snow);z=.16+r*.14;}else if(kind<1.5){v=vec3(1.6,-.9-r*.7,.8);on=step(r,petal*.42);z=.2+r*.12;}else{v=vec3(.25*sin(r*40.),.12*cos(r*60.),.2);on=step(r,fly*.5);z=.22;}
      p+=v*t;p.x+=sin(t*(.6+r)+r*50.)*.8;p.y+=cos(t*(.5+r)+r*20.)*.5;p=mod(p-c,S)-S*.5;p.y+=kind>1.5?-4.:3.;vec3 w=c+p;vec4 e=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*e;float d=-e.z;float bl=kind>1.5?pow(max(0.,sin(t*(1.2+r*1.6)+r*90.)),3.):1.;k=kind;
      q=vec4(kind<.5?vec3(1.):kind<1.5?mix(vec3(1.,.62,.78),vec3(1.,.9,.93),r*1.9):vec3(1.7,1.5,.45),on*bl*smoothstep(1.,4.,d)*(1.-smoothstep(24.,32.,d)));gl_PointSize=min(26.*px,z*px*620./d)*step(.001,on);}`, fragmentShader: 'varying vec4 q;varying float k;uniform vec3 tint;void main(){vec2 p=gl_PointCoord-.5;float l=length(p);float a=k>1.5?exp(-l*l*26.):1.-smoothstep(.36,.46,k>.5?length(p*vec2(1.,1.7)):l);if(a*q.a<.02)discard;gl_FragColor=vec4(k>1.5?q.rgb:q.rgb*tint,a*q.a*.92);\n#include <colorspace_fragment>\n}' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; const u = m.uniforms;
  return { pts, update(cam, s, t, e, night, inT) { u.t.value = t; u.c.value.copy(cam.position); u.px.value = cam.view ? 1 : devicePixelRatio * innerHeight / 900; u.snow.value = (1 - smooth(1040, 1190, s)) * (1 - inT); u.petal.value = smooth(1330, 1370, s) * (1 - smooth(1900, 2150, s)); u.fly.value = Math.max(smooth(3900, 4150, s), night) ; u.tint.value.copy(e.hs).lerp(new THREE.Color('#fff'), .55).multiplyScalar(1.1); } };
}
boot().catch(e => { console.error(e); B.classList.remove('is-loading'); });
