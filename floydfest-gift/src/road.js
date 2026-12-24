// The road is a function of distance `s`. Travel is toward -z; right is +x.
export const END = 4300, PARK = 4322, FEST = 4322;
export const TUNNEL = [1206, 1316];

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v) * 2 - 1;
}

const rx = s => 26 * Math.sin(s / 210) + 14 * Math.sin(s / 97 + 1.3) + 40 * Math.sin(s / 520);
const ry = s => 5.5 * Math.sin(s / 160) + 3 * Math.sin(s / 71 + .6) + s * .02;
const X1 = rx(4300), Y1 = ry(4300) + 5;
export const cx = s => lerp(rx(s), X1, smooth(4120, 4310, s));
export const cy = s => lerp(ry(s), Y1, smooth(4080, 4300, s));
export const heading = s => Math.atan2(cx(s + 1) - cx(s - 1), 2);      // + = turning right
export const pitch = s => Math.atan2(cy(s + 1.5) - cy(s - 1.5), 3);

// 0 = woods both sides, 1 = wide open view on the right
export const open = s => clamp(.62 + .5 * Math.sin(s / 130 + .4) + smooth(1840, 1900, s) * (1 - smooth(2240, 2320, s)) + smooth(3700, 3850, s));
const pasture = s => smooth(1850, 1920, s) * (1 - smooth(2230, 2310, s));

export function ground(s, u) {
  const a = Math.abs(u), n = noise(s * .021, u * .024), n2 = noise(s * .07 + 9, u * .07);
  let h = -.12;
  if (a > 5) {
    const k = smooth(5, 22, a);
    if (u < 0) h += smooth(9, 62, a) * (9 + n * 8) + k * n2 * 1.1;
    else {
      const start = lerp(10, 46, pasture(s));
      h += -smooth(start, start + 95, a) * lerp(12, 34, open(s)) + k * (n * 2.2 + n2 * .9) * (1 - pasture(s) * .6);
    }
    h -= smooth(120, 200, a) * 46;
    const [t0, t1] = TUNNEL, t = smooth(t0 - 14, t0 + 5, s) * (1 - smooth(t1 - 5, t1 + 14, s));
    h += t * (smooth(7.6, 14, a) * 13 + smooth(14, 60, a) * 10);
  }
  if (s > FEST + 8) {                                                    // the festival bowl
    const d = s - FEST;
    const bowl = -smooth(6, 60, d) * 15;
    const rim = smooth(85, 190, a) * 20 + smooth(185, 260, d) * 12;
    h = lerp(h, bowl + rim + n2 * .5, smooth(8, 26, d));
  }
  return h;
}
export const snowAt = (s, u) => clamp(1 - smooth(1000, 1290, s + noise(s * .05, u * .08) * 90));
export const leafAt = s => s < 1310 ? 0 : .38 + .62 * smooth(1310, 1960, s);

// Christmas morning is day 0. The gates open on day 210.
const DK = [[0, 0], [360, 7], [840, 45], [1320, 95], [1820, 124], [2320, 151], [2820, 172], [3320, 189], [3820, 201], [4300, 210]];
export function dayAt(s) {
  for (let i = 1; i < DK.length; i++) if (s <= DK[i][0]) return lerp(DK[i - 1][1], DK[i][1], (s - DK[i - 1][0]) / (DK[i][0] - DK[i - 1][0]));
  return 210;
}

// Camera, in the car's own frame. r right, u up, b behind; look: lr right, lu up, la ahead.
const K = [
  [0, -4.6, 2.0, 9.8, 4.2, 3.0, 14, 46], [66, -4.6, 2.0, 9.8, 4.2, 3.0, 14, 46], [215, .8, 3.2, 14, 1, 4.4, 22, 48],
  [372, 0, 4.6, 18, 2, 6.9, 30, 54], [545, 0, 4.6, 18, 2, 6.9, 30, 54], [612, -9.5, 2.2, 3, 9, 1.5, 3, 46], [700, -10, 2.0, -3, 9, 1.6, 1, 46], [780, .4, 3.2, 14, 1, 4.2, 22, 48],
  [852, 0, 4.6, 18, 3, 6.9, 30, 54], [1010, 0, 4.6, 18, 3, 6.9, 30, 54], [1080, 5, 1.5, -9.5, -1, .8, 0, 42], [1140, 3, 1.7, -10, 0, .9, 0, 42], [1186, .3, 3.3, 12, 0, 3.4, 16, 52], [1322, .3, 3.3, 11, 0, 3.8, 18, 60],
  [1395, 0, 4.6, 18, 3, 6.9, 30, 54], [1545, 0, 4.6, 18, 3, 6.9, 30, 54], [1612, 12, 15, 21, 1, .6, 9, 46], [1700, -9, 12, 20, 2, .6, 9, 46], [1772, .4, 3.2, 14, 1, 4.2, 22, 48],
  [1836, 0, 4.6, 18, 5, 6.9, 30, 54], [1995, 0, 4.6, 18, 5, 6.9, 30, 54], [2062, -9.5, 2.6, 1, 14, 1.0, 4, 44], [2185, -9.5, 2.6, -2, 14, 1.0, 4, 44], [2262, .4, 3.2, 14, 1, 4.2, 22, 48],
  [2336, 0, 4.6, 18, 3, 6.9, 30, 54], [2492, 0, 4.6, 18, 3, 6.9, 30, 54], [2546, .4, 3.2, 14, 1, 4.2, 22, 48], [2626, .4, 3.2, 14, 1, 4.2, 22, 48], [2694, 6, 1.3, -8.4, -2, .9, 1, 40], [2776, .4, 3.2, 14, 1, 4.2, 22, 48],
  [2836, 0, 4.6, 18, 3, 6.9, 30, 54], [2994, 0, 4.6, 18, 3, 6.9, 30, 54], [3062, -9.6, 1.8, 2, 10, 1.5, 2, 46], [3155, -9.6, 1.9, -2, 10, 1.5, 1, 46], [3262, .4, 3.2, 14, 1, 4.2, 22, 48],
  [3336, 0, 4.6, 18, 3, 6.9, 30, 54], [3494, 0, 4.6, 18, 3, 6.9, 30, 54], [3562, 9, 17, 24, 2, 1, 12, 46], [3680, -11, 14, 22, 5, 1, 10, 46], [3762, .4, 3.2, 14, 1, 4.2, 22, 48],
  [3836, 0, 4.6, 18, 4, 6.9, 30, 54], [3998, 0, 4.6, 18, 4, 6.9, 30, 54], [4062, -9, 2.1, 0, 12, 2, 6, 46], [4142, -8.4, 2.3, 2, 11, 2, 8, 46], [4222, .4, 3, 12, 0, 4.4, 20, 48], [4300, .2, 3.2, 13, 0, 5, 22, 50],
  [4322, -7.4, 5.6, 17, 1.5, 8.4, 60, 52]
];
export function camAt(s) {
  let i = 1; while (i < K.length - 1 && K[i][0] < s) i++;
  const a = K[i - 1], b = K[i], t = smooth(a[0], b[0], s);
  return a.map((v, j) => lerp(v, b[j], t));
}
export function frame(s, r, u, ahead, out) {                             // car-local to world
  const h = heading(s), c = Math.cos(h), n = Math.sin(h);
  out.set(cx(s) + r * c + ahead * n, cy(s) + u, -s + r * n - ahead * c);
  return out;
}
