// A picture for every act. Seven are freely licensed photographs kept in photos/ (credits below).
// The rest are the acts' own covers, streamed from Apple Music like the songs, never stored here.
import duane from '../photos/duane.jpg';
import jesse from '../photos/jesse.jpg';
import marcus from '../photos/marcus.jpg';
import mo from '../photos/mo.jpg';
import revivalists from '../photos/revivalists.jpg';
import shadowgrass from '../photos/shadowgrass.jpg';
import ziggy from '../photos/ziggy.jpg';

// ar = width / height, pos = what to keep in view when it's cropped
export const PICS = {
  "Ziggy Marley": { src: ziggy, ar: 1.35, pos: '52% 30%', by: "Jay West", lic: 'CC BY-SA 3.0', licurl: 'https://creativecommons.org/licenses/by-sa/3.0/', page: 'https://commons.wikimedia.org/wiki/File:Ziggy_Marley_Austin.jpg' },
  "Marcus King Band": { src: marcus, ar: 1.5, pos: '36% 40%', by: "Christophe Losberger", lic: 'CC BY-NC-SA 2.0', licurl: 'https://creativecommons.org/licenses/by-nc-sa/2.0/', page: 'https://www.flickr.com/photos/9416818@N05/44589360134' },
  "Jesse Welles": { src: jesse, ar: 0.8, pos: '50% 12%', by: "NorseLord", lic: 'CC BY-SA 4.0', licurl: 'https://creativecommons.org/licenses/by-sa/4.0', page: 'https://commons.wikimedia.org/wiki/File:Jesse_Welles_First_Avenue_March_2026.jpg' },
  "The Revivalists": { src: revivalists, ar: 1.5, pos: '76% 50%', by: "John Feinberg", lic: 'CC BY 2.0', licurl: 'https://creativecommons.org/licenses/by/2.0', page: 'https://commons.wikimedia.org/wiki/File:The_Revivalists_Group_Photo.jpg' },
  "Evan Honer": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ed/c9/39/edc93945-0901-0a5c-e5de-2d23421169e1/193436440493_ALBUMCOVERFINAL.jpg/', ar: 1, pos: '50% 40%', album: "Everything I Wanted", page: 'https://music.apple.com/us/album/everything-i-wanted/1835686541' },
  "Kashus Culpepper": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/48/0c/5a/480c5afe-2208-26c4-fd79-ed74ff184ff4/25UMGIM41693.rgb.jpg/', ar: 1, pos: '45% 40%', album: "Southern Man (feat. Marcus King)", page: 'https://music.apple.com/us/album/southern-man-feat-marcus-king-single/1800631619' },
  "Duane Betts & Palmetto Motel": { src: duane, ar: 1.5, pos: '48% 40%', by: "Zilon Jack", lic: 'CC BY-SA 4.0', licurl: 'https://creativecommons.org/licenses/by-sa/4.0', page: 'https://commons.wikimedia.org/wiki/File:Duane_Betts_portrait.jpg' },
  "Mo Lowda & the Humble": { src: mo, ar: 1.5, pos: '86% 50%', by: "tmh1130", lic: 'CC BY-NC-SA 2.0', licurl: 'https://creativecommons.org/licenses/by-nc-sa/2.0/', page: 'https://www.flickr.com/photos/69462775@N06/14046594367' },
  "Eddie 9V": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/60/47/c0/6047c05a-e8ed-dd6b-a363-b34184af62b9/cover.jpg/', ar: 1, pos: '90% 40%', album: "Little Black Flies", page: 'https://music.apple.com/us/album/little-black-flies-single/1749044161' },
  "The Band Loula": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/27/c3/e3/27c3e335-7a40-f6c5-e6d5-ee8441b79568/093624828082.jpg/', ar: 1, pos: '50% 80%', album: "Sweet Southern Summer", page: 'https://music.apple.com/us/album/sweet-southern-summer/1825474861?i=1825474871' },
  "Shadowgrass": { src: shadowgrass, ar: 1.54, pos: '50% 50%', by: "", lic: 'CC0', licurl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.en', page: 'https://commons.wikimedia.org/wiki/File:Shadowgrass_Band_Photo_2025.png' },
  "Eggy": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/9e/ac/b9/9eacb978-974a-f1af-c1a8-76da469909fa/195919018106.jpg/', ar: 1, pos: '22% 50%', album: "Egg Crate After Hours (2.20.21)", page: 'https://music.apple.com/us/album/egg-crate-after-hours-2-20-21/1746915495' },
  "Magoo": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/09/93/4c/09934c42-22b9-0fed-9b05-21a63b9c882a/artwork.jpg/', ar: 1, pos: '50% 50%', album: "Colorado Rocks", page: 'https://music.apple.com/us/album/colorado-rocks-single/1703512690' },
  "Hannah Dasher": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/41/f6/ee/41f6ee12-f4b8-bc69-be34-d2aae90e9b11/886449357710.jpg/', ar: 1, pos: '75% 40%', album: "The Half Record", page: 'https://music.apple.com/us/album/youre-gonna-love-me/1572339102?i=1572339118' },
  "Dirty Texans": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ae/6d/8f/ae6d8fc6-1662-aeb2-24ba-4ec58411d46f/1684742.jpg/', ar: 1, pos: '50% 50%', album: "I Mess With Texas", page: 'https://music.apple.com/us/album/i-mess-with-texas/6836131612' },
  "Palmyra": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/1b/8a/8b/1b8a8bef-ceaf-9ed9-cbcb-b0928c35d017/63514.jpg/', ar: 1, pos: '50% 90%', album: "Restless Demos: The Lake Louisa Sessions", page: 'https://music.apple.com/us/album/restless-demos-the-lake-louisa-sessions-ep/1882427189' },
  "DUG": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/06/93/17/0693178b-9986-1920-883c-a63398d04a98/25UMGIM76637.rgb.jpg/', ar: 1, pos: '50% 40%', album: "Have At It!", page: 'https://music.apple.com/us/album/cumberland-gap/1825361962?i=1825362480' },
  "The Lowest Pair": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/3b/94/50/3b9450f5-2352-eaf4-156b-0ed29cf03c3c/artwork.jpg/', ar: 1, pos: '50% 40%', album: "The Sacred Heart Sessions", page: 'https://music.apple.com/us/album/the-sacred-heart-sessions/1559843994' },
  "Johnny Mullenax": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/56/ba/26/56ba268e-a571-2fc7-611a-2560408d0f02/artwork.jpg/', ar: 1, pos: '50% 40%', album: "Johnny Mullenax Live AF Session (Live AF Version)", page: 'https://music.apple.com/us/album/johnny-mullenax-live-af-session-live-af-version-ep/1793960767' },
  "Organ Fairchild": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/73/67/51/736751cc-f0dd-80b3-a4e7-8548f8395586/artwork.jpg/', ar: 1, pos: '20% 90%', album: "Leisure Suit", page: 'https://music.apple.com/us/album/leisure-suit/1693798612' },
  "Erin & the Wildfire": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/6c/ec/72/6cec72df-56c8-f23f-18f0-ba1565ac6691/artwork.jpg/', ar: 1, pos: '75% 40%', album: "I2i", page: 'https://music.apple.com/us/album/i2i-single/1712070811' },
  "Jacoozy": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b4/8e/76/b48e763e-0ce9-d8ad-6f52-9ee6eaf5294e/artwork.jpg/', ar: 1, pos: '50% 50%', album: "Jacoozy", page: 'https://music.apple.com/us/album/jacoozy-ep/1610813150' },
  "Frute": { art: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b9/3d/be/b93dbef6-2fab-dfaa-77db-2c9ba69ce5cd/artwork.jpg/', ar: 1, pos: '50% 80%', album: "Live Volume 1", page: 'https://music.apple.com/us/album/live-volume-1/1802589602' }
};
export const url = (p, px) => p.src || `${p.art}${px}x${px}bb.jpg`;

// Pictures for the painted signs, loaded once. `on` runs now if it's ready, or later when it arrives.
const cache = {};
export function sheet(name) {
  if (cache[name]) return cache[name];
  const p = PICS[name], im = new Image(), o = { p, im, ok: false, wait: [], on(f) { o.ok ? f(im) : o.wait.push(f); } };
  im.crossOrigin = 'anonymous'; o.done = new Promise(r => { im.onload = () => { o.ok = true; o.wait.splice(0).forEach(f => f(im)); r(); }; im.onerror = r; }); im.src = url(p, 512);
  return cache[name] = o;
}
// Draw a picture to fill a box, keeping `pos` in view. `squash` corrects for a slanted surface.
export function cover(x, o, X, Y, W, H, squash = 1) {
  const { im, p } = o, iw = im.naturalWidth, ih = im.naturalHeight, want = W / (H / squash), [px, py] = p.pos.split(' ').map(v => parseFloat(v) / 100);
  const sw = Math.min(iw, ih * want), sh = Math.min(ih, iw / want); x.drawImage(im, (iw - sw) * px, (ih - sh) * py, sw, sh, X, Y, W, H);
}
