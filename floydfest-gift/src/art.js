import { noise } from './road.js';
// Printed artwork: echoing ridgelines and a ringed sun, used on the tickets, the tag and the page.
export function ridges(w, h, cols, seed, y0 = .45, y1 = .92, line = '#fff4d8', lines = 4) {
  let o = ''; const n = cols.length;
  for (let i = 0; i < n; i++) { const pts = []; for (let k = 0; k <= 48; k++) { const x = k / 48; pts.push([x * w, h * (y0 + (y1 - y0) * i / Math.max(1, n - 1)) - h * .13 * (noise(x * 3.1 + seed + i * 9, i) + noise(x * 8 + seed, i + 4) * .4)]); } const d = dy => pts.map((p, k) => (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + (p[1] + dy).toFixed(1)).join(''); o += `<path d="${d(0)}V${h}H0Z" fill="${cols[i]}"/>`; for (let j = 1; j <= lines; j++) o += `<path d="${d(j * h * .024)}" fill="none" stroke="${line}" stroke-width="${h * .006}" opacity="${(.6 - j * .11).toFixed(2)}"/>`; }
  return o;
}
export const sun = (x, y, r, c, bg, n = 5) => { let o = ''; for (let i = n; i > 0; i--) o += `<circle cx="${x}" cy="${y}" r="${r + i * r * .42}" fill="${i % 2 ? c : bg}" opacity="${i % 2 ? .34 : .55}"/>`; return o + `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`; };
export const wagon = (x, y, s, body = '#e4452f', wood = '#a5673a', cream = '#fff4d8', ink = '#1a1230') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M22-46 34-68H96L104-46Z" fill="${ink}"/><path d="M30-71H98v6H33Z" fill="${cream}"/><path d="M40-65v19M62-65v19M83-65v19" stroke="${body}" stroke-width="4"/><path d="M0-40 24-46H108v26q0 6-6 6H4q-5 0-5-6Z" fill="${body}"/><rect x="10" y="-37" width="94" height="13" rx="2" fill="${wood}" stroke="${cream}" stroke-width="1.6"/><rect x="38" y="-82" width="22" height="11" rx="2" fill="#2f8f95"/><rect x="62" y="-80" width="26" height="9" rx="4" fill="#ffc94a"/><circle cx="24" cy="-13" r="12" fill="${ink}"/><circle cx="24" cy="-13" r="6" fill="${cream}"/><circle cx="86" cy="-13" r="12" fill="${ink}"/><circle cx="86" cy="-13" r="6" fill="${cream}"/></g>`;
const INK = [
  { sky: '#ff8a5c', sun: '#fff0b0', r: ['#ee6a5a', '#b8405f', '#6d2a58', '#34194a'], t: '#fff4d8', stub: '#ffc94a' },
  { sky: '#2f9fae', sun: '#ffe08a', r: ['#227f92', '#1c5f80', '#1c3f6c', '#1a2450'], t: '#fff4d8', stub: '#ff8a5c' }
];
export function ticket(name, k, from) {
  const c = INK[k % 2];
  return `<article class="tix t${k}" style="--stub:${c.stub};--dark:${c.r[3]}"><div class="tin">
  <svg viewBox="0 0 540 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="540" height="340" fill="${c.sky}"/>${sun(k ? 438 : 446, 96, 42, c.sun, c.sky)}${ridges(540, 340, c.r, 3 + k * 11, .5, .93)}${wagon(404, 322, .98)}</svg>
  <div class="tl"><h3>FloydFest 27<br>Echoes</h3><p class="for">For ${name}</p><p class="what"><b>3-day general admission</b>Friday to Sunday, July 23 to 25, 2027<br>FestivalPark, Check, Virginia</p></div>
  <div class="ts"><span>Admit one</span><b>${name}</b><small>Any seat you like, as long as it's a lawn chair</small></div><i class="foil"></i></div></article>`;
}
export const tag = () => `<article class="tag"><svg viewBox="0 0 300 470" aria-hidden="true"><defs><clipPath id="tg"><path clip-rule="evenodd" d="M26 0H274a26 26 0 0 1 26 26V444a26 26 0 0 1-26 26H26a26 26 0 0 1-26-26V26A26 26 0 0 1 26 0ZM150 16a40 40 0 1 0 .1 0Z"/></clipPath></defs><g clip-path="url(#tg)"><rect width="300" height="470" fill="#ffc94a"/>${sun(150, 330, 40, '#fff4d8', '#ffc94a', 6)}<g transform="translate(0 255)">${ridges(300, 215, ['#ee6a3f', '#c93a4c', '#7a2857', '#2c1846'], 21, .42, .95)}</g>${wagon(92, 452, 1.05)}</g></svg><div><h3>Parking</h3><p><b>3 days, right on site</b>July 23 to 25, 2027</p></div></article>`;
