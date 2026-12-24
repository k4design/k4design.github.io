import { ticket, tag, ridges, sun, wagon } from './art.js';
import { GATES } from './gift.js';
import { PICS, url } from './pics.js';
import { clamp } from './road.js';

export function setupEnding({ D, radio, GIFT, ACTS, B, $ }) {
  const inside = $('#inside'), page = $('#page'), esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let T = [], fallAt = 0; const later = (f, s) => T.push(setTimeout(f, s * 1000)), clear = () => { T.forEach(clearTimeout); T = []; };
  const say = s => D.caption(s ? [0, 0, s] : null), names = GIFT.ticketNames.map(esc);

  inside.innerHTML = `
  <svg class="cab" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="roofg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120b20"/><stop offset="1" stop-color="#3a2340"/></linearGradient><linearGradient id="dashg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b3548"/><stop offset=".12" stop-color="#40223a"/><stop offset="1" stop-color="#150c22"/></linearGradient></defs>
    <path fill="url(#roofg)" fill-rule="evenodd" d="M-400-200H2000V1100H-400ZM250 150Q800 96 1350 150Q1392 156 1404 196L1520 700H80L196 196Q208 156 250 150Z"/>
    <path fill="none" stroke="#ff9a6a" stroke-opacity=".5" stroke-width="5" d="M250 150Q800 96 1350 150Q1392 156 1404 196L1520 700H80L196 196Q208 156 250 150Z"/>
    <path fill="url(#dashg)" d="M-400 700Q800 610 2000 700V1100H-400Z"/><path fill="none" stroke="#ffb27a" stroke-opacity=".55" stroke-width="4" d="M-400 700Q800 610 2000 700"/>
    <g fill="none" stroke="#1a1026"><path stroke-width="44" d="M130 930A265 265 0 0 1 660 930"/><path stroke="#6d4054" stroke-width="7" d="M112 930A283 283 0 0 1 678 930"/><path stroke-width="38" d="M250 900H540"/></g>
    <g><path d="M790 0h20v128h-20z" fill="#1a1026"/><rect x="620" y="112" width="360" height="104" rx="46" fill="#1a1026" stroke="#7b4a5c" stroke-width="5"/><rect x="636" y="126" width="328" height="76" rx="34" fill="#3a2c5e"/><path d="M650 188Q720 150 800 172T950 168V170Q956 200 928 202H670Q646 202 650 188Z" fill="#231a42"/><path d="M660 142Q800 128 930 140" stroke="#ff9f7a" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/></g>
    <g transform="translate(330 118)"><path d="M-130-60H230Q248-60 244-40L232 60Q228 78 210 78H-120Q-138 78-140 60L-148-40Q-150-60-130-60Z" fill="#4a2c40" stroke="#7b4a5c" stroke-width="4"/></g>
  </svg>
  <button id="visor" type="button" aria-label="Pull down the visor"><i class="peek"></i><i class="peek"></i><span></span></button>
  <div id="tixs">${names.map((n, i) => ticket(n, i)).join('')}</div>
  <div id="mirrortag">${tag()}</div>
  <button id="next" class="board" type="button"></button>`;

  const next = $('#next'); let act = null; const offer = (label, f) => { next.textContent = label; act = f; next.classList.add('on'); next.focus({ preventScroll: true }); }; next.onclick = () => { const f = act; act = null; next.classList.remove('on'); f && f(); };
  addEventListener('keydown', e => { if (D.mode === 'fin' && act && page.hidden && ['ArrowRight', 'Space'].includes(e.code) && e.target !== next) { e.preventDefault(); next.click(); } });

  const fitCab = () => { const k = Math.max(innerWidth / 1600, innerHeight / 900), tall = innerWidth < innerHeight; inside.style.setProperty('--k', k); inside.style.setProperty('--vx', (tall ? 0 : Math.min(470 * k, innerWidth / 2 - 210 * k)) + 'px'); inside.classList.toggle('tall', tall); }; fitCab(); addEventListener('resize', fitCab);
  function start() {
    clear(); fallAt = 0; inside.hidden = false; inside.className = ''; fitCab(); say(null);
    later(() => { B.classList.add('big'); say("You're going."); }, 7); later(() => say('July 23, 24 and 25. The whole weekend.'), 11); later(() => offer('Look around the car', cab), 14.5);
  }
  function cab() { clear(); fallAt = D.fin; B.classList.remove('big'); say(null); inside.classList.add('cabin'); later(() => { say("There's something tucked in the visor."); offer('Pull it down', visor); }, 1.5); }
  function visor() { clear(); say(null); act = null; next.classList.remove('on'); inside.classList.add('down'); later(() => { inside.classList.add('tickets'); radio.ctx && radio.honk(); }, .55); later(() => say(`Two tickets. One for each of you.`), 2.2); later(() => offer('Now look at the mirror', mirror), 5.6); }
  function mirror() { clear(); say(null); inside.classList.add('tagged'); later(() => say("Parking's covered too. All three days."), 1.4); later(() => offer('Read the card', card), 4.4); }
  function card() { clear(); say(null); page.hidden = false; page.scrollTop = 0; requestAnimationFrame(() => requestAnimationFrame(() => B.classList.add('paged'))); page.focus({ preventScroll: true }); setTimeout(() => { D.hold = true; inside.hidden = true; }, 1300); }
  $('#visor').onclick = () => { if (inside.classList.contains('cabin') && !inside.classList.contains('down')) visor(); };

  // tickets catch the light
  const tilt = (e, el) => { const r = el.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width), y = clamp((e.clientY - r.top) / r.height); el.style.setProperty('--ry', (x - .5) * 16 + 'deg'); el.style.setProperty('--rx', (.5 - y) * 14 + 'deg'); el.style.setProperty('--fx', x * 100 + '%'); };
  document.addEventListener('pointermove', e => { const el = e.target.closest && e.target.closest('.tix'); document.querySelectorAll('.tix.lit').forEach(x => { if (x !== el) { x.classList.remove('lit'); x.style.removeProperty('--rx'); x.style.removeProperty('--ry'); } }); if (el) { el.classList.add('lit'); tilt(e, el); } });

  // ── the card ───────────────────────────────────────────────
  const cut = (cols, seed) => `<svg class="cut" viewBox="0 0 1600 190" preserveAspectRatio="none" aria-hidden="true">${ridges(1600, 190, cols, seed, .38, .8, '#fff4d8', 3)}</svg>`;
  const size = i => i < 4 ? 'a' : i < 9 ? 'b' : 'c', bare = a => a.name.replace(' & Palmetto Motel', '');
  const face = (a, i) => { const p = PICS[a.name]; return `<button type="button" class="${size(i)}" data-i="${i}"><i><img src="${url(p, i < 9 ? 600 : 400)}" alt="" loading="lazy" decoding="async" crossorigin="anonymous" style="object-position:${p.pos}"></i><b>${esc(bare(a))}</b></button>`; };
  const out = (h, t) => `<a href="${h}" target="_blank" rel="noopener">${esc(t)}</a>`, mine = ACTS.filter(a => PICS[a.name].src), theirs = ACTS.filter(a => PICS[a.name].art);
  const credits = `<details><summary>Photo credits</summary><p>${mine.map(a => { const p = PICS[a.name]; return `${out(p.page, bare(a))}${p.by ? ' by ' + esc(p.by) : ''} (${out(p.licurl, p.lic)})`; }).join('; ')}. Resized, and cropped in places.</p><p>Covers from Apple Music: ${theirs.map(a => `${esc(a.name)}, ${out(PICS[a.name].page, PICS[a.name].album)}`).join('; ')}.</p></details>`;
  page.tabIndex = -1; page.innerHTML = `
  <section class="p-note"><div class="wrap"><div class="note"><h2>Merry Christmas, ${esc(GIFT.to)}</h2>${GIFT.note.map(p => `<p>${esc(p)}</p>`).join('')}<p class="sig">${esc(GIFT.from)}</p></div><div class="stack">${names.map((n, i) => ticket(n, i)).join('')}</div></div>${cut(['#ff9a4a', '#ffb545', '#ffc94a'], 4)}</section>
  <section class="p-what"><div class="wrap"><h2>What you've got</h2>
    <ul class="got"><li><b>2</b><span>three-day tickets, good Friday, Saturday and Sunday</span></li><li><b>1</b><span>three-day parking pass, right on site</span></li><li><b id="cd">0</b><span id="cdt">days until the gates open</span></li></ul>
    <dl><div><dt>When</dt><dd>Friday, July 23 to Sunday, July 25, 2027. Your tickets work from 9 a.m. Friday.</dd></div><div><dt>Where</dt><dd>FestivalPark, <a href="https://www.google.com/maps/search/?api=1&query=5826+Floyd+Hwy+N+Check+VA+24072" target="_blank" rel="noopener">5826 Floyd Hwy N, Check, Virginia</a>, up in the Blue Ridge.</dd></div><div><dt>What</dt><dd>FloydFest's 25th year. More than 20 bands announced so far, with more to come.</dd></div><div><dt>Bring</dt><dd>Low chairs, a blanket and rain jackets. Leave the cooler of beer at home, since outside alcohol isn't allowed.</dd></div></dl></div>${cut(['#1f5d70', '#173a5c', '#0f1b45'], 9)}</section>
  <section class="p-radio"><canvas id="wave" aria-hidden="true"></canvas><div class="wrap"><h2>The radio still works</h2><p class="lead">This is the lineup so far. Tap anyone to hear them.</p>
    <div id="lineup">${ACTS.map(face).join('')}</div>
    <div id="deck"><button id="play" class="knob" type="button" aria-label="Play"><i></i></button><img id="dp" alt="" crossorigin="anonymous"><div><strong id="ds"></strong><span id="da"></span><p id="db"></p></div><a id="dl" target="_blank" rel="noopener">Hear it all on Apple Music</a></div>
    <p class="fine">Songs are 30-second previews from Apple Music. The day-by-day schedule isn't out yet. <a href="https://floydfest.com/lineup/" target="_blank" rel="noopener">See the latest lineup</a></p>${credits}</div></section>
  <section class="p-end">${cut(['#8a3868', '#3b2a66', '#0f1b45'], 14)}<div class="wrap"><h2>See you in July</h2><button id="again" class="board on" type="button">Drive it again</button></div><svg class="foot" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${sun(1130, 250, 74, '#fff0b0', '#e8506a', 6)}${ridges(1600, 420, ['#c04a68', '#8a3868', '#4d2860', '#1a1438'], 30, .5, .86, '#ffd9a0', 4)}${wagon(300, 408, 1.5)}</svg></section>`;

  // lineup radio
  const btns = [...page.querySelectorAll('#lineup button')], ds = $('#ds'), da = $('#da'), db = $('#db'), dl = $('#dl'), pl = $('#play'), dp = $('#dp'); page.querySelectorAll('#lineup img, #dp').forEach(x => { x.onerror = () => x.classList.add('gone'); x.onload = () => x.classList.remove('gone'); }); 
  let on = 0;
  const show = i => { on = i; const a = ACTS[i]; btns.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); const p = PICS[a.name]; dp.src = url(p, 400); dp.style.objectPosition = p.pos; ds.textContent = a.song; da.textContent = a.name; db.textContent = a.blurb; dl.href = a.link; };
  const state = () => { const p = !!(radio.cur && radio.cur.want); B.classList.toggle('playing', p); pl.setAttribute('aria-label', p ? 'Stop' : 'Play'); if (radio.cur && radio.cur.ok === false) db.textContent = 'No signal. The radio needs the internet.'; };
  const old = radio.onstate; const st = () => { D.now && D.now(); if (radio.cur) { const i = ACTS.indexOf(radio.cur.act); if (i !== on || !btns[i].classList.contains('on')) show(i); } state(); }; radio.onstate = st;
  btns.forEach((b, i) => b.onclick = () => { radio.start(); radio.play(ACTS[i]); show(i); }); pl.onclick = () => { radio.start(); if (radio.cur && radio.cur.want) radio.stop(); else radio.play(ACTS[on]); state(); }; show(0);

  // countdown and the living ridgeline behind the lineup
  const cd = $('#cd'), cdt = $('#cdt'); const count = () => { const ms = new Date(GATES) - Date.now(); if (ms <= 0) { cd.textContent = '0'; cdt.textContent = "days left. It's time. Get in the car."; return; } const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60; cd.textContent = d; cdt.textContent = `days, ${h} hours and ${m} minutes until the gates open`; }; count(); setInterval(count, 15000);
  const wc = $('#wave'), g = wc.getContext('2d'); let lt = performance.now();
  (function wave(now) { requestAnimationFrame(wave); if (page.hidden || !D.hold) { lt = now; return; } const dt = Math.min(.05, (now - lt) / 1000); lt = now; radio.update(dt, 0, 0, .07, now / 1000);
    const r = wc.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const k = Math.min(2, devicePixelRatio), w = r.width * k | 0, h = r.height * k | 0; if (wc.width !== w || wc.height !== h) { wc.width = w; wc.height = h; } g.clearRect(0, 0, w, h); g.lineWidth = 2 * k; const cols = ['#23508a', '#2f7f98', '#e8506a', '#ff9a4a', '#ffc94a']; const N = 120;
    for (let L = 0; L < 17; L++) { const row = ((radio.row - L * 5) % 128 + 128) % 128, y = h * (.12 + L * .041); g.beginPath(); for (let i = 0; i <= N; i++) { const u = Math.abs(i / N - .5) * 2, b = Math.min(63, u * 58 | 0), v = radio.data[row * 64 + b] / 255; const Y = y - v * Math.min(h * .13, 62 * k) * (1 - u * u) * (.5 + .5 * Math.sin(i * 1.9 + L)) - Math.sin(i * .16 + L * .5 + now / 3400) * 7 * k; i ? g.lineTo(w * i / N, Y) : g.moveTo(0, Y); } g.strokeStyle = cols[(L / 3.5) | 0]; g.globalAlpha = .5; g.stroke(); } g.globalAlpha = 1; })(lt);

  $('#again').onclick = () => { B.classList.remove('paged', 'finale', 'big', 'playing'); clear(); say(null); act = null; next.classList.remove('on'); setTimeout(() => page.hidden = true, 900); inside.hidden = true; inside.className = ''; D.hold = false; D.night = 0; D.fin = 0; D.mode = 'drive'; D.chapter = -1; document.querySelectorAll('#stations .lit').forEach(x => x.classList.remove('lit')); radio.stop(); D.jump(40); setTimeout(() => D.s < 300 && radio.carol(), 900); };
  return { start, card, cab, visor, mirror, hideTitle: () => fallAt ? clamp((D.fin - fallAt) / 1.6) : 0 };
}
