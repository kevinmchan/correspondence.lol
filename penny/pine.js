// Lord Pine of Richmond: a small potted tree with a face, and a gold star for a
// crown (the owner, 5 December 2026, from a photograph of him and three
// messages about him). His body, drawn for his reel (penny/dignitary.js), and
// small for his card in the feed (home.js). He is drawn about his own middle:
// x 0 is his trunk, y 0 the rim of his pot, and he grows upward from there.
//
// He never speaks. What is said of him is said by others.

const range = (n) => [...Array(n).keys()];

// Whether his reel has been watched to its end (penny/reel.js): until then it waits in the feed (home.js).
export const WATCHED_KEY = 'reel:pine:watched:v1';

export const NEEDLE = ['#5c7d63', '#6a8c70']; // his two greens, tier about
export const LID = '#638569'; // (his lids are his own needles)

// An eye, with a lid to blink with. `lid` is the colour of whatever the face is on.
export const eye = (x, y, r, lid) => `
  <g>
    <ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="#fff"/>
    <g class="pupil"><circle cx="${x}" cy="${y + 1}" r="${r * 0.6}" fill="#26313b"/>
    <circle cx="${x + r * 0.2}" cy="${y - r * 0.15}" r="${r * 0.2}" fill="#fff"/></g>
    <ellipse class="lid" cx="${x}" cy="${y}" rx="${r + 1.5}" ry="${r * 1.12 + 1.5}" fill="${lid}" transform-origin="${x} ${y - r * 1.12 - 1.5}" style="transform: scaleY(0)"/>
  </g>`;

// A mouth about (x, y), w wide: a soft line at rest (open 0), rounder the more it is open (up to 1).
export function mouthPath(open, { x, y, w }) {
  const h = 2 + open * 14;
  const t = 2.5 - open * 1.5;
  return `M${x - w / 2} ${y} Q${x} ${y + t} ${x + w / 2} ${y} Q${x} ${y + h + 5} ${x - w / 2} ${y}Z`;
}
export const MOUTH = { x: 0, y: -92, w: 22 };

// One tier of him: a soft triangle, with a few tufts along its hem.
const tier = (i) => {
  const y = -8 - i * 38;
  const w = 152 - i * 22;
  const fill = NEEDLE[i % 2];
  return `<path d="M0 ${y - 64} L${w / 2} ${y} L${-w / 2} ${y}Z" fill="${fill}" stroke="${fill}" stroke-width="12" stroke-linejoin="round"/>
    <path d="${range(5).map((k) => `M${-w / 2 + ((k + 0.5) * w) / 5} ${y + 4} l${(k - 2) * 2} 9`).join(' ')}" stroke="${fill}" stroke-width="5" stroke-linecap="round"/>`;
};

// An arm: a sprig from his side, pointing outward (`side` -1 his left as we see him, 1 his right). It turns about its shoulder.
const arm = (side) => `
  <g class="arm arm-${side < 0 ? 'l' : 'r'}" transform-origin="${side * 54} -64">
    <path d="M${side * 54} -64 q${side * 18} -7 ${side * 38} 1" stroke="#4f6c55" stroke-width="11" fill="none" stroke-linecap="round"/>
    <path d="M${side * 80} -70 l${side * 8} -10 M${side * 88} -65 l${side * 12} -4 M${side * 91} -60 l${side * 11} 7 M${side * 78} -60 l${side * 5} 11" stroke="#6a8c70" stroke-width="6" stroke-linecap="round"/>
  </g>`;

// The star he wears: gold wire, on a little spring.
const STAR = range(10).map((k) => {
  const a = (Math.PI * k) / 5 - Math.PI / 2;
  const r = k % 2 ? 13 : 31;
  return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r - 300).toFixed(1)}`;
}).join(' L');

// His body. `face: false` leaves his face off (his reflection has none).
export function body({ face = true } = {}) {
  return `
    <g class="pine-body">
      <ellipse cx="0" cy="118" rx="52" ry="7" fill="#000" opacity=".1"/>
      <path d="M-52 2 L-43 116 Q0 124 43 116 L52 2Z" fill="#33373a"/>
      <path d="M-30 12 l5 98 M-10 13 l2 100 M12 13 l-2 100 M32 12 l-5 98" stroke="#3f4448" stroke-width="3" stroke-linecap="round"/>
      <rect x="-57" y="-7" width="114" height="15" rx="6" fill="#3d4246"/>
      <ellipse cx="0" cy="-5" rx="46" ry="5" fill="#6b5444"/>
      <rect class="pine-price" x="-14" y="78" width="20" height="10" rx="2" fill="#e8824f"/>
      <g class="pine-top">
        <path d="M0 -10 V-250" stroke="#6e5a48" stroke-width="7" stroke-linecap="round"/>
        ${range(6).map(tier).join('')}
        <path d="M0 -236 V-268" stroke="${NEEDLE[1]}" stroke-width="8" stroke-linecap="round"/>
        <g class="pine-tag" transform-origin="60 -150">
          <path d="M60 -150 q6 10 4 20" stroke="#b9ae9c" stroke-width="1.5" fill="none"/>
          <rect x="54" y="-131" width="19" height="30" rx="2.5" fill="#f6f1e4" stroke="#d8cfbd" stroke-width="1"/>
          <path d="M63.5 -127 l6 9 h-3.5 l4.5 7 h-14 l4.5 -7 h-3.5z" fill="#6f9a8c"/>
          <path d="M58 -107 h11 M58 -104 h8" stroke="#b9ae9c" stroke-width="1.4" stroke-linecap="round"/>
        </g>
        ${arm(-1)}${arm(1)}
        <g class="pine-star" transform-origin="0 -268">
          <path d="M0 -246 q7 -3 0 -6 q-7 -3 0 -6 q7 -3 0 -6 q-6 -3 0 -6" stroke="#c9a44a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <path d="M${STAR}Z" fill="#ecd07e" stroke="#c9a44a" stroke-width="3" stroke-linejoin="round"/>
          <path d="M0 -322 V-284 M-22 -306 L20 -292 M22 -306 L-20 -292" stroke="#c9a44a" stroke-width="1.2" opacity=".7"/>
          <g class="pine-glint" opacity="0"><path d="M0 -348 V-252 M-48 -300 H48 M-30 -330 L30 -270 M30 -330 L-30 -270" stroke="#fff6cf" stroke-width="2.5" stroke-linecap="round"/></g>
        </g>
        ${face ? `
        <g class="pine-face">
          <g stroke="#2f3d36" stroke-width="4" stroke-linecap="round" fill="none">
            <path class="brow brow-l" d="M-30 -134 Q-20 -140 -10 -136"/>
            <path class="brow brow-r" d="M10 -136 Q20 -140 30 -134"/>
          </g>
          ${eye(-19, -118, 9, LID)}${eye(19, -118, 9, LID)}
          <ellipse class="cheek" cx="-33" cy="-100" rx="9" ry="5" fill="#e58f86" opacity=".3"/><ellipse class="cheek" cx="33" cy="-100" rx="9" ry="5" fill="#e58f86" opacity=".3"/>
          <path class="mouth" d="${mouthPath(0, MOUTH)}" fill="#2f3d36"/>
          <path class="pine-sweat" d="M40 -140 q5 8 0 12 q-5 -4 0 -12z" fill="#bfe0ee" opacity="0"/>
          <g class="pine-disguise" opacity="0">
            <circle cx="-19" cy="-118" r="13" fill="none" stroke="#2a2d31" stroke-width="3.5"/><circle cx="19" cy="-118" r="13" fill="none" stroke="#2a2d31" stroke-width="3.5"/>
            <path d="M-6 -118 H6" stroke="#2a2d31" stroke-width="3.5"/>
            <ellipse cx="0" cy="-106" rx="7" ry="8" fill="#eab79f"/>
            <path d="M0 -98 q-10 -5 -20 3 q11 5 20 0 q9 5 20 0 q-10 -8 -20 -3z" fill="#3a2f2a"/>
          </g>
        </g>` : ''}
        <g class="pine-censor" style="display: none">${range(18).map((k) => `<rect x="${-39 + (k % 6) * 13}" y="${-58 + Math.floor(k / 6) * 13}" width="13.4" height="13.4"/>`).join('')}</g>
      </g>
    </g>`;
}

// His face, small, on his wall: for his card in the feed.
export function poster() {
  return `<svg viewBox="-70 -214 140 244" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x="-200" y="-400" width="400" height="640" fill="#ece7dd"/>${body()}</svg>`;
}
