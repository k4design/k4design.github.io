// ─────────────────────────────────────────────────────────────
//  THE WORDS. Change anything here, then run:  npm run build
// ─────────────────────────────────────────────────────────────
export const GIFT = {
  to: 'Mom & Dad',
  ticketNames: ['Mom', 'Dad'],
  from: 'Kyle',
  plate: 'MOM+DAD',
  cover: "Your present wouldn't fit under the tree.",
  note: [
    "You've spent a lot of years driving me to the places I wanted to go.",
    "This one's for you. Three days, a mountain, and more good music than you can fit in a weekend. I've got the tickets and the parking. All you have to do is show up and stay out too late.",
    'Merry Christmas. I love you both.'
  ]
};
export const DAYS = 210;                       // Christmas Day 2026 to Friday, July 23, 2027
export const GATES = '2027-07-23T09:00:00-04:00';

// Chapters: s = where on the road each one starts. `act` is the name in acts.js.
export const CHAPTERS = [
  { s: 0, end: 360, lines: [[.12, .36, 'Merry Christmas.'], [.41, .66, "We're going for a drive. It's 210 days long."], [.71, .97, "No, I won't say where. But the radio might."]] },
  { s: 360, act: 'Duane Betts & Palmetto Motel', big: ['Duane Betts'], ink: ['#f4c95d', '#e4572e', '#7fb7d6'],
    lines: [[.44, .66, "You know his dad: Dickey Betts, of the Allman Brothers."], [.74, .95, 'Keep an eye on the signs.']] },
  { s: 840, act: 'Magoo', big: ['Magoo'], ink: ['#ff9a6b', '#f7d08a', '#5f8fd0'],
    lines: [[.42, .6, 'There goes January. There goes February.'], [.7, .86, 'Hold your breath in the tunnel.']] },
  { s: 1320, wait: .075, act: 'Eggy', big: ['Eggy'], ink: ['#ef5d8f', '#ffd35c', '#2f9c95'],
    lines: [[.0, .085, 'And breathe.'], [.48, .66, "It's spring. Still not telling."]] },
  { s: 1820, act: 'Jesse Welles', big: ['Jesse Welles'], ink: ['#f2a03d', '#d9432f', '#2a8fa8'],
    lines: [[.44, .68, "This one's called Horses. So, horses."]] },
  { s: 2320, act: 'Marcus King Band', big: ['Marcus King Band'], ink: ['#ffcf4a', '#e8453c', '#1f8a8a'],
    lines: [[.44, .62, "Now there's a clue."], [.7, .92, 'Noticing a pattern on the radio yet?']] },
  { s: 2820, act: 'The Band Loula', big: ['The Band Loula'], ink: ['#ff7a59', '#ffd75e', '#2b9a78'],
    lines: [[.42, .6, "It's June. Windows down."], [.7, .94, "Every one of these bands is headed to the same place."]] },
  { s: 3320, act: 'The Revivalists', big: ['The Revivalists'], ink: ['#ffd25a', '#ee4b3a', '#7a2f5d'],
    lines: [[.44, .66, 'So are you.']] },
  { s: 3820, act: 'Ziggy Marley', big: ['Ziggy Marley'], ink: ['#ffcf3f', '#e23d3d', '#2f9b57'],
    lines: [[.4, .6, "The middle of July. Look at that sky."], [.74, .97, "Over this hill. Ready?"]] },
  { s: 4300, end: 4300, lines: [] }
];
CHAPTERS.forEach((c, i) => { c.end = c.end || CHAPTERS[i + 1].s; c.a = !!c.act; });
