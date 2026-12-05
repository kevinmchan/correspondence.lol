// A reel (/reels/pine/): Lord Pine of Richmond, a small potted tree, undressed
// for the season, and what is said about him. A documentary crew has got into
// the room. The owner, 5 December 2026: a second reel, "in the style of the
// office meets family guy meets big mouth meets correspondence", from a
// photograph of the tree and three messages about him; and, as a constraint,
// "You can only use dialogue from the reference material. You can write any
// animated non-verbal scenes though."
//
// So every word said is a word of those messages, split only into beats. What
// each style brings is in the pictures and the sound:
//   - a talking head, a camera held in a hand that zooms when it smells
//     something, and looks straight into it (the candle from his sideboard
//     gives the interview; the question comes from behind the camera);
//   - cutaways to something that is not happening in the room (a ribbon cut;
//     the portraits of his line);
//   - a body that has just been pointed out to its owner: he is "naked", so he
//     is pixelated, and covers himself, and the party paint has ideas;
//   - and the app's own: nobody speaks in words (penny/reel.js, "How he says
//     it"), the colours are soft, and the dark is only at the edge, in the
//     television, at the end.
//
// He never speaks. The player is penny/reel.js; his body is penny/pine.js.

import { MOUTH, WATCHED_KEY, body, eye, mouthPath } from './pine.js';

const range = (n) => [...Array(n).keys()];
const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

// --- What is said: the messages, word for word, split only into beats ---------------------------
// `who`: the one behind the camera (asker), or the candle. `pose(tau, end)`: what is in the picture `tau` seconds
// into the beat, whose words end at `end` (below, "The picture"). A beat with no words is a scene.
const BARE = { censor: true, coverL: 1, coverR: 1, blush: 0.45 }; // from the moment it is said, wherever he is seen
const HEAD = { shot: 'head', cam: [180, 318, 1.12] };
const LINES = [
  { text: 'Any update? 😜', who: 'asker', mood: { pitch: 1.05, rate: 1.05, contour: 'up', lastGlide: 1.25, lastHold: 1.6 },
    before: (s) => { s.notify(0); s.theme(0.25); }, after: (s, e) => s.raspberry(e + 0.12),
    pose: () => ({ shot: 'room', cam: [180, 320, 1], look: null }) },
  { text: 'I’m a little invested in that cute tree now', who: 'asker', mood: { pitch: 1, rate: 1.1, contour: 'hat', lastGlide: 1.05 }, after: (s, e) => s.sparkle(e),
    pose: (tau) => ({ shot: 'room', cam: tau < 0.55 ? [180, 330, 1.28] : [180, 338, 1.55], rate: 9, look: tau < 0.5 ? null : [0, 0], brows: tau < 0.5 ? 0 : 0.8, blush: tau < 0.9 ? 0 : 0.5 }) },
  { text: 'He’s currently naked', who: 'candle', mood: { pitch: 0.98, rate: 0.82, contour: 'fall', lastHold: 2, lastGlide: 0.86 },
    after: (s, e) => { s.record(e + 0.12); s.blip(e + 0.2); s.waggle(e + 1.7); },
    pose: (tau, end) => {
      const k = tau - end - 0.14;
      if (k < 0) return { ...HEAD, look: [0, 0], brows: 0.3 };
      return { ...BARE, shot: 'room', cam: [180, 350, 1.6], rate: 16, blush: 1, brows: 1, gape: k < 0.7 ? 1 : 0.15, look: k < 0.9 ? [0, 0.9] : [0, 0], imp: k > 1.5 ? 1 : 0 };
    } },
  { text: 'which is unbefitting of the dignitary that he is,', who: 'candle', mood: { pitch: 0.94, rate: 0.9, contour: 'hat', breath: 0.2, vib: 8 },
    before: (s) => s.bed('pomp', [196, 246.94, 293.66], { gain: 0.03, attack: 1.2, cutoff: 1100 }),
    pose: () => ({ ...HEAD, shut: 0.55, brows: 0.7 }) },
  { text: 'Lord Pine of Richmond', who: 'candle', big: true, mood: { pitch: 1.12, rate: 0.6, contour: 'hat', gain: 1.2, echo: true, lastHold: 2.2, vib: 12 },
    before: (s) => { s.stopBed('pomp', 0.4); s.fanfare(0); },
    pose: () => ({ ...BARE, shot: 'room', cam: [180, 268, 1.42], rate: 5, regal: 1, shut: 0.4, look: [0, -0.4], glint: 1 }) },
  { text: '', hold: 3.4, seen: 'Somewhere else: Lord Pine, bare but for his star, cuts a ribbon. Cameras flash.',
    before: (s) => { s.whoosh(0); s.snip(1.05); s.flashes(1.15); s.sparkle(1.2); },
    pose: () => ({ ...BARE, shot: 'cut1', cam: [180, 322, 1.04], coverR: 0, shut: 0.7, brows: 0.6, blush: 0.2 }) },
  { text: 'His closest allies just call him Pine though', who: 'candle', mood: { pitch: 1.04, rate: 1.05, contour: 'up', lastGlide: 1.1 },
    before: (s) => s.whoosh(0), after: (s, e) => s.hops(e * 0.5),
    pose: (tau, end) => (tau < end * 0.5 ? { ...HEAD, look: [0, 0], brows: 0.3 } : { ...BARE, shot: 'room', cam: [158, 548, 1.25], rate: 7, allies: 1, look: [0, 0.8] }) },
  { text: 'There’s major controversy about his lineage.', who: 'candle', mood: { pitch: 0.8, rate: 0.85, contour: 'dramatic', breath: 0.35, gain: 0.9, lastGlide: 0.9 },
    before: (s) => s.sneak(0),
    pose: (tau) => ({ shot: 'head', cam: [180, 318, 1.5], rate: 0.9, lean: 1, brows: -0.7, look: tau < 0.9 ? [Math.sin(tau * 7) * 0.9, 0] : [0, 0] }) },
  { text: 'The talk of the town is that he’s actually of Spruce', who: 'candle', mood: { pitch: 0.84, rate: 0.95, contour: 'hype', breath: 0.3, lastHold: 2.4, lastGlide: 0.8 },
    after: (s, e) => { s.timpani(e - 0.25); s.gasp(e + 0.1); },
    pose: (tau, end) => ({ ...BARE, shot: 'room', cam: [214, 338, 2.05], rate: 6, coverR: 0, tagHide: tau > end - 0.1 ? 1 : 0, sweat: tau > end - 0.1 ? 1 : 0, brows: 0.9, look: tau > end - 0.1 ? [-0.8, -0.5] : [0.9, 0.1] }) },
  { text: 'but no one would accept a Pine of Spruce', who: 'candle', mood: { pitch: 0.9, rate: 0.9, contour: 'fall', lastGlide: 0.85 },
    before: (s) => { s.whoosh(0); s.hmphs(1.2); },
    pose: () => ({ ...BARE, shot: 'cut2', cam: [180, 300, 1], look: [0, -0.9], brows: 1, shrink: 1 }) },
  { text: 'and so there was some trickery involved.', who: 'candle', mood: { pitch: 0.96, rate: 0.95, contour: 'hat', lastGlide: 1.08 },
    before: (s) => s.whoosh(0), after: (s, e) => s.boing(e * 0.4),
    pose: (tau, end) => ({ ...BARE, shot: 'room', cam: [180, 345, 1.62], rate: 6, blush: 0.2, disguise: tau > end * 0.4 ? 1 : 0, brows: tau > end * 0.4 ? Math.sin(tau * 12) * 0.5 + 0.5 : 0.2, look: tau > end + 0.5 ? [0, 0] : [0.8, -0.2] }) },
  { text: 'I don’t know -', who: 'candle', mood: { pitch: 1.12, rate: 1.1, contour: 'up', lastHold: 2, lastGlide: 1.2 }, after: (s, e) => s.squeak(e),
    pose: () => ({ ...HEAD, lidUp: 1, brows: 1, look: [0.3, -0.9] }) },
  { text: 'it’s a whole thing.', who: 'candle', mood: { pitch: 0.82, rate: 0.72, contour: 'fall', lastHold: 2, lastGlide: 0.82 }, after: (s, e) => s.tick(e + 0.5),
    pose: () => ({ shot: 'head', cam: [180, 318, 1.55], rate: 0.5, look: [0, 0] }) },
  { text: '', hold: 5, seen: 'Lord Pine, alone, still bare. In the dark television his reflection wears lights. For a blink the picture breaks up, and the reflection looks out.',
    before: (s) => { s.musicBox(0.6); s.corrupt(3.1); },
    pose: (tau) => ({ ...BARE, shot: 'room', cam: [158, 312, 1.16], rate: 0.5, blush: 0.2, dim: 1, lights: tau > 0.7 ? 1 : 0, gape: tau > 1.3 && tau < 1.8 ? 0.4 : 0, look: tau < 3.9 ? [-0.9, -0.2] : [0, 0], glitch: tau > 3.1 && tau < 3.36 ? 1 : 0 }) },
];

// --- The sounds of it, made from the player's few tools -----------------------------------------
// Little sounds are the app's sound effects; the theme, the fanfare, the sneaking and the music box are its music.
const score = ({ tone, hiss, bell, effects, music }) => ({
  theme(at) { const m = music(); if (m) [[0, 392], [0.16, 493.88], [0.32, 587.33], [0.56, 493.88], [0.72, 659.25]].forEach(([t, f]) => { tone(m, { at: at + t, freq: f, dur: 0.22, type: 'triangle', gain: 0.045 }); tone(m, { at: at + t, freq: f / 2, dur: 0.18, gain: 0.03 }); }); },
  raspberry(at) { const m = effects(); if (m) for (const k of range(7)) tone(m, { at: at + k * 0.035, freq: 110 - k * 4, dur: 0.028, type: 'sawtooth', gain: 0.04 }); }, // 😜
  record(at) { const m = effects(); if (m) { tone(m, { at, freq: 900, to: 140, dur: 0.32, type: 'sawtooth', gain: 0.04 }); hiss(m, { at, dur: 0.3, freq: 2600, to: 500, q: 2, gain: 0.07 }); } }, // everything stops
  blip(at) { const m = effects(); if (m) tone(m, { at, freq: 1000, dur: 0.16, type: 'square', gain: 0.018, hold: true }); }, // the censor's
  waggle(at) { const m = effects(); if (m) for (const k of range(4)) tone(m, { at: at + k * 0.13, freq: k % 2 ? 392 : 330, to: k % 2 ? 440 : 370, dur: 0.11, type: 'triangle', gain: 0.05 }); },
  fanfare(at) { // music: a herald's four notes, and a chord held under the name
    const m = music();
    if (!m) return;
    [[0, 392], [0.18, 392], [0.3, 523.25], [0.52, 659.25]].forEach(([t, f]) => { tone(m, { at: at + t, freq: f, dur: 0.2, type: 'square', gain: 0.02 }); tone(m, { at: at + t, freq: f / 2, dur: 0.2, type: 'triangle', gain: 0.05 }); });
    for (const f of [261.63, 392, 523.25, 659.25]) tone(m, { at: at + 0.74, freq: f, dur: 1.5, type: 'sawtooth', gain: 0.014, attack: 0.03 });
    bell(m, at + 0.74, 1568, 0.04, 1.6);
  },
  whoosh(at) { const m = effects(); if (m) hiss(m, { at, dur: 0.28, freq: 500, to: 3600, q: 1.2, gain: 0.07, attack: 0.1 }); }, // a cut to somewhere else
  snip(at) { const m = effects(); if (m) { hiss(m, { at, dur: 0.03, type: 'highpass', freq: 5000, gain: 0.12 }); hiss(m, { at: at + 0.07, dur: 0.025, type: 'highpass', freq: 4200, gain: 0.1 }); } },
  flashes(at) { const m = effects(); if (m) for (const t of [0, 0.22, 0.31, 0.6, 0.95, 1.2]) { hiss(m, { at: at + t, dur: 0.02, type: 'highpass', freq: 3500, gain: 0.06 }); tone(m, { at: at + t + 0.03, freq: 2400, to: 3600, dur: 0.12, gain: 0.008 }); } },
  hops(at) { const m = effects(); if (m) for (const k of range(5)) tone(m, { at: at + k * 0.17, freq: 330 + (k % 3) * 80, to: 520 + (k % 3) * 80, dur: 0.09, gain: 0.04 }); },
  sneak(at) { const m = music(); if (m) [[0, 196], [0.3, 233.08], [0.6, 196], [0.9, 185], [1.5, 196], [1.8, 233.08]].forEach(([t, f]) => tone(m, { at: at + t, freq: f, dur: 0.16, type: 'triangle', gain: 0.06 })); },
  gasp(at) { const m = effects(); if (m) hiss(m, { at, dur: 0.4, freq: 1400, to: 3000, q: 2.5, gain: 0.06, attack: 0.2 }); },
  hmphs(at) { const m = effects(); if (m) for (const k of range(3)) { tone(m, { at: at + k * 0.45, freq: 150 - k * 14, to: 105 - k * 10, dur: 0.16, type: 'triangle', gain: 0.1 }); hiss(m, { at: at + k * 0.45, dur: 0.07, freq: 900, q: 1, gain: 0.04 }); } },
  boing(at) { const m = effects(); if (m) { tone(m, { at, freq: 180, to: 420, dur: 0.12, type: 'triangle', gain: 0.07 }); tone(m, { at: at + 0.12, freq: 420, to: 250, dur: 0.3, type: 'triangle', gain: 0.05 }); } },
  tick(at) { const m = effects(); if (m) for (const k of range(3)) hiss(m, { at: at + k * 0.6, dur: 0.012, type: 'highpass', freq: k % 2 ? 3200 : 4200, gain: 0.04 }); }, // nobody says anything
  musicBox(at) { const m = music(); if (m) [[0, 1318.5], [0.5, 1046.5], [1, 1174.7], [1.5, 783.99], [2.6, 1046.5], [3.3, 880]].forEach(([t, f]) => bell(m, at + t, f, 0.035, 1.8)); },
  corrupt(at) { // something breaking through, for a blink (the introduction's glimpse, quieter)
    const m = effects();
    if (!m) return;
    for (const k of range(6)) tone(m, { at: at + k * 0.04, freq: [90, 1400, 220, 2600, 60, 700][k], dur: 0.035, type: 'square', gain: 0.022, hold: true });
    hiss(m, { at, dur: 0.24, type: 'highpass', freq: 5200, gain: 0.03 });
  },
});

// --- The picture: four places, 360 by 640, and the camera that looks at them ------------------
const WALL = '<rect x="-500" y="-400" width="1360" height="1500"';
const ally = (x, y, lid, r = 5) => `${eye(x - 9, y, r, lid)}${eye(x + 9, y, r, lid)}`;

// His room: a white wall, a dark television on it, a white sideboard, and those who live on it.
const ROOM = `
  <g class="shot shot-room">
    ${WALL} fill="url(#pine-wall)"/>
    <rect x="-34" y="112" width="270" height="208" rx="7" fill="#22252a"/>
    <rect x="-28" y="118" width="258" height="192" rx="3" fill="url(#pine-tv)"/>
    <g clip-path="url(#pine-screen)">
      <g class="refl" transform="translate(84 352) scale(.62)">
        <path d="M0 -262 L52 -150 L34 -150 L70 -70 L48 -70 L84 0 L-84 0 L-48 -70 L-70 -70 L-34 -150 L-52 -150Z" fill="#2c3a34"/>
        <path d="M0 -330 l8 20 22 2 -17 13 6 21 -19 -12 -19 12 6 -21 -17 -13 22 -2z" fill="#5d5640"/>
        ${[[-14, -210, '#f0c96a'], [16, -176, '#e98b7b'], [-30, -140, '#9fd0c4'], [22, -112, '#f0c96a'], [-46, -72, '#e98b7b'], [4, -60, '#b5a6e8'], [48, -36, '#9fd0c4'], [-24, -22, '#f0c96a']].map(([x, y, c]) => `<circle class="refl-light" cx="${x}" cy="${y}" r="5.5" fill="${c}" opacity="0"/>`).join('')}
        <g class="refl-eyes" opacity="0"><ellipse cx="-16" cy="-118" rx="6" ry="7" fill="#e9efe9"/><ellipse cx="16" cy="-118" rx="6" ry="7" fill="#e9efe9"/></g>
      </g>
      <path d="M150 118 L230 118 L150 310 L96 310Z" fill="#fff" opacity=".035"/>
    </g>
    <rect x="-500" y="492" width="1360" height="600" fill="#f8f5ef"/>
    <path d="M-500 492 H860" stroke="#fff" stroke-width="3"/>
    <rect x="-500" y="640" width="1360" height="460" fill="#e7e1d7"/>
    <path d="M256 596 l64 -10 6 44 -62 12z" fill="#fbfaf5" stroke="#e6e0d2" stroke-width="1"/>
    <g class="ally" transform="translate(262 524)">
      <rect x="-34" y="-22" width="68" height="44" rx="12" fill="#eae2d3"/>
      ${range(14).map((k) => `<circle cx="${-26 + (k % 7) * 9}" cy="${k < 7 ? 8 : 16}" r="2.4" fill="#ddd3c1"/>`).join('')}
      ${ally(0, -6, '#eae2d3')}
    </g>
    <g class="pine" transform="translate(180 452) scale(.92)">${body()}</g>
    <g class="ally" transform="translate(206 590)">
      <rect x="-20" y="-7" width="40" height="14" rx="3" fill="#2c2f33"/><circle cx="13" cy="0" r="2.2" fill="#555b61"/>
      ${ally(-4, 0, '#2c2f33', 3.4)}
    </g>
    <g class="imp">
      <g class="ally" transform="translate(88 566) rotate(-9)">
        <rect x="-46" y="-19" width="92" height="38" rx="4" fill="#2b2a33"/>
        <path d="M-40 6 q12 -16 24 0 t24 0 t24 0" stroke="#e9695c" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M-40 12 q12 -16 24 0 t24 0 t24 0" stroke="#f0b04a" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M-40 -1 q12 -16 24 0 t24 0 t24 0" stroke="#6dbfae" stroke-width="4" fill="none" stroke-linecap="round"/>
        <g class="imp-brows" stroke="#f3efe6" stroke-width="2.6" stroke-linecap="round"><path d="M-17 -17 l10 -3"/><path d="M7 -20 l10 3"/></g>
        ${ally(0, -8, '#2b2a33')}
      </g>
    </g>
    <rect class="room-dim" x="-500" y="-400" width="1360" height="1500" fill="#171c2b" opacity="0" style="mix-blend-mode: multiply"/>
  </g>`;

// The interview: the candle, in front of a window with the blinds down.
const TALKING = `
  <g class="shot shot-head" style="display: none">
    ${WALL} fill="#dfe4e0"/>
    <rect x="12" y="70" width="170" height="260" rx="4" fill="#f1f5f3"/>
    <path d="${range(18).map((k) => `M12 ${78 + k * 14} H182`).join(' ')}" stroke="#cbd5d1" stroke-width="6"/>
    <rect x="8" y="64" width="178" height="272" rx="6" fill="none" stroke="#f7f8f6" stroke-width="7"/>
    <g opacity=".75"><rect x="262" y="372" width="56" height="64" rx="8" fill="#c9b9a6"/>
      <path d="M290 374 q-34 -40 -30 -92 q30 28 30 92 M290 374 q4 -56 34 -84 q6 46 -34 84 M290 374 q-6 -60 6 -108 q18 50 -6 108" fill="#8fae95"/></g>
    <rect x="-500" y="436" width="1360" height="700" fill="#d3c9ba"/>
    <path d="M-500 436 H860" stroke="#e4dccf" stroke-width="3"/>
    <g class="candle" transform="translate(180 440)" transform-origin="0 0">
      <ellipse cx="0" cy="2" rx="74" ry="9" fill="#000" opacity=".1"/>
      <rect x="-64" y="-172" width="128" height="174" rx="18" fill="#f3ecdc" stroke="#e0d8c6" stroke-width="3"/>
      <path d="M-50 -150 V-30" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>
      <rect x="-36" y="-70" width="72" height="50" rx="5" fill="#fbf8f0" stroke="#e4ddcc" stroke-width="1.5"/>
      <path d="M-14 -30 q-2 -16 -8 -24 M0 -30 v-28 M14 -30 q2 -14 8 -22" stroke="#9db59f" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle cx="-23" cy="-56" r="3.6" fill="#e9b7a9"/><circle cx="0" cy="-60" r="4" fill="#ecd07e"/><circle cx="23" cy="-54" r="3.6" fill="#b9add9"/>
      <g class="candle-lid" transform-origin="0 -172"><rect x="-69" y="-198" width="138" height="32" rx="9" fill="#d8b888"/><rect x="-69" y="-198" width="138" height="10" rx="5" fill="#e6cda3"/></g>
      <g stroke="#4a4038" stroke-width="4" stroke-linecap="round" fill="none">
        <path class="brow brow-l" d="M-34 -138 Q-23 -145 -12 -141"/><path class="brow brow-r" d="M12 -141 Q23 -145 34 -138"/>
      </g>
      ${eye(-22, -120, 10, '#f3ecdc')}${eye(22, -120, 10, '#f3ecdc')}
      <ellipse cx="-38" cy="-100" rx="10" ry="5.5" fill="#e58f86" opacity=".32"/><ellipse cx="38" cy="-100" rx="10" ry="5.5" fill="#e58f86" opacity=".32"/>
      <path class="mouth" d="${mouthPath(0, { x: 0, y: -94, w: 26 })}" fill="#4a4038"/>
    </g>
  </g>`;

// Somewhere else, the first time: a ribbon, to be cut.
const CONFETTI = range(22).map((k) => ({ x: 40 + ((k * 53) % 280), d: (k % 5) * 0.12, c: ['#e9695c', '#f0b04a', '#6dbfae', '#b5a6e8'][k % 4], r: (k * 47) % 90 }));
const CUT1 = `
  <g class="shot shot-cut1" style="display: none">
    ${WALL} fill="url(#pine-sky)"/>
    <rect x="-500" y="486" width="1360" height="700" fill="#dccfb7"/>
    <path d="M-40 96 Q180 176 400 96" stroke="#b9a98f" stroke-width="2" fill="none"/>
    ${range(9).map((k) => { const x = -16 + k * 49; const y = 96 + 80 * (1 - ((x - 180) / 220) ** 2) * 0.5 + 1; return `<path d="M${x - 13} ${y} h26 l-13 26z" fill="${['#e9695c', '#f0b04a', '#6dbfae', '#b5a6e8'][k % 4]}"/>`; }).join('')}
    <g class="pine" transform="translate(172 476) scale(.84)">${body()}</g>
    ${[54, 306].map((x) => `<rect x="${x - 5}" y="392" width="10" height="100" rx="4" fill="#cdb26a"/><circle cx="${x}" cy="388" r="9" fill="#e3c97c"/>`).join('')}
    <path class="rib rib-l" d="M54 412 H254" stroke="#d9685c" stroke-width="9" stroke-linecap="round" transform-origin="54 412"/>
    <path class="rib rib-r" d="M254 412 H306" stroke="#d9685c" stroke-width="9" stroke-linecap="round" transform-origin="306 412"/>
    <g class="snips" transform="translate(254 412)">
      <path class="blade blade-a" d="M0 0 L-6 -30" stroke="#aeb7bd" stroke-width="5" stroke-linecap="round"/>
      <path class="blade blade-b" d="M0 0 L6 -30" stroke="#c5cdd2" stroke-width="5" stroke-linecap="round"/>
      <circle cx="-7" cy="12" r="7" fill="none" stroke="#e08a3c" stroke-width="4"/><circle cx="7" cy="12" r="7" fill="none" stroke="#e08a3c" stroke-width="4"/>
    </g>
    ${CONFETTI.map((one) => `<rect class="confetto" x="${one.x}" y="150" width="7" height="11" rx="2" fill="${one.c}" opacity="0"/>`).join('')}
    ${[[36, 300], [330, 250], [70, 190], [300, 340], [20, 420]].map(([x, y]) => `<g class="flash" opacity="0"><circle cx="${x}" cy="${y}" r="26" fill="#fff" opacity=".7"/><path d="M${x - 40} ${y} h80 M${x} ${y - 40} v80" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`).join('')}
  </g>`;

// Somewhere else, the second time: his line, in gilt frames, and what they think of it.
const elder = (x, k) => `
  <g class="elder" transform="translate(${x} 150) scale(.84)">
    <rect x="-6" y="-78" width="12" height="8" rx="3" fill="#b89a55"/>
    <ellipse cx="0" cy="0" rx="46" ry="58" fill="#2e3a35" stroke="#c9a85a" stroke-width="8"/>
    <ellipse cx="0" cy="0" rx="51" ry="63" fill="none" stroke="#e0c684" stroke-width="2"/>
    <g class="elder-head">
      ${[[0, -16, 26], [-20, 6, 20], [20, 6, 20], [0, 24, 26], [-12, -30, 14], [14, -30, 14]].map(([cx, cy, r], i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${i % 2 ? '#4d6b55' : '#42604c'}"/>`).join('')}
      ${k === 2 ? '<path d="M-30 -22 q-6 -26 14 -30 q6 -12 20 -2 q22 -2 22 22 q8 10 0 20 q-10 -20 -28 -22 q-18 0 -28 12z" fill="#efeadf"/>' : ''}
      <g stroke="#1f2a25" stroke-width="3.4" stroke-linecap="round"><path d="M-21 -13 l13 5"/><path d="M21 -13 l-13 5"/></g>
      ${eye(-13, 0, 6.5, '#42604c')}${eye(13, 0, 6.5, '#42604c')}
      ${k === 0 ? '<circle cx="13" cy="0" r="10.5" fill="none" stroke="#d9c07a" stroke-width="2.4"/><path d="M22 6 q6 16 2 30" stroke="#d9c07a" stroke-width="1.4" fill="none"/>' : ''}
      ${k === 1 ? '<path d="M0 14 q-12 -7 -24 4 q13 6 24 0 q11 6 24 0 q-12 -11 -24 -4z" fill="#e9e3d6"/>' : ''}
      <path d="M-8 ${k === 1 ? 27 : 22} q8 -5 16 0" stroke="#1f2a25" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>
  </g>`;
const CUT2 = `
  <g class="shot shot-cut2" style="display: none">
    ${WALL} fill="url(#pine-hall)"/>
    <rect x="-500" y="452" width="1360" height="700" fill="#42383d"/>
    <path d="M-500 452 H860" stroke="#6d5c5f" stroke-width="5"/>
    ${[92, 180, 268].map(elder).join('')}
    <g class="pine" transform="translate(180 404) scale(.5)">${body()}</g>
  </g>`;

const DEFS = `
  <defs>
    <linearGradient id="pine-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3efe8"/><stop offset="1" stop-color="#e8e2d8"/></linearGradient>
    <linearGradient id="pine-tv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d3138"/><stop offset="1" stop-color="#1b1e23"/></linearGradient>
    <linearGradient id="pine-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dcc8"/><stop offset="1" stop-color="#f4ead8"/></linearGradient>
    <linearGradient id="pine-hall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e4f55"/><stop offset="1" stop-color="#4c4046"/></linearGradient>
    <clipPath id="pine-screen"><rect x="-28" y="118" width="258" height="192" rx="3"/></clipPath>
  </defs>`;
// What breaks through at the end, over everything and not moved by the camera: a few bands of the wrong colour.
const GLITCH = `<g class="reel-glitch" style="display: none; mix-blend-mode: difference">
  <rect x="-60" y="212" width="480" height="13" fill="#7fd3c8"/><rect x="-60" y="246" width="480" height="5" fill="#e98b7b"/><rect x="-60" y="330" width="480" height="22" fill="#3a2f4a"/><rect x="-60" y="402" width="480" height="4" fill="#fff"/></g>`;

// What is in the picture when nothing says otherwise.
const REST = { shot: 'room', cam: [180, 320, 1], rate: 6, look: null, brows: 0, blush: 0, gape: 0, shut: 0, coverL: 0, coverR: 0, censor: false, imp: 0, regal: 0, glint: 0, allies: 0, lean: 0, lidUp: 0, tagHide: 0, sweat: 0, disguise: 0, shrink: 0, dim: 0, lights: 0, glitch: 0 };
const EASED = ['brows', 'blush', 'gape', 'shut', 'coverL', 'coverR', 'imp', 'regal', 'glint', 'allies', 'lean', 'lidUp', 'tagHide', 'sweat', 'disguise', 'shrink', 'dim', 'lights'];
const CENSOR = ['#5c7d63', '#6a8c70', '#4f6c55', '#7d9c84', '#48624d', '#8aa78f'];

function stage(scene, { still, life, speech, VOWEL }) {
  scene.insertAdjacentHTML('beforeend', `${DEFS}<g class="reel-cam" style="transform-origin: 0 0">${ROOM}${TALKING}${CUT1}${CUT2}</g>${GLITCH}`);
  const cam = scene.querySelector('.reel-cam');
  const glitch = scene.querySelector('.reel-glitch');
  const all = (root, what) => [...root.querySelectorAll(what)];
  const shots = Object.fromEntries(['room', 'head', 'cut1', 'cut2'].map((name) => [name, scene.querySelector(`.shot-${name}`)]));
  // Each place he is in has its own drawing of him; the same hands move whichever is in the picture.
  const pines = Object.fromEntries(['room', 'cut1', 'cut2'].map((name) => {
    const root = shots[name].querySelector('.pine');
    const one = (what) => root.querySelector(what);
    for (const brow of all(root, '.brow')) brow.style.transformBox = 'fill-box';
    one('.brow-l').style.transformOrigin = 'right center';
    one('.brow-r').style.transformOrigin = 'left center';
    return [name, { root, top: one('.pine-top'), pupils: all(root, '.pupil'), lids: all(root, '.lid'), browL: one('.brow-l'), browR: one('.brow-r'), cheeks: all(root, '.cheek'), mouth: one('.mouth'),
      armL: one('.arm-l'), armR: one('.arm-r'), censor: one('.pine-censor'), tiles: all(root, '.pine-censor rect'), star: one('.pine-star'), glint: one('.pine-glint'), tag: one('.pine-tag'), sweat: one('.pine-sweat'), disguise: one('.pine-disguise') }];
  }));
  for (const pine of Object.values(pines)) pine.top.style.transformOrigin = '0px 0px';
  const candle = shots.head.querySelector('.candle');
  const wax = { pupils: all(candle, '.pupil'), lids: all(candle, '.lid'), browL: candle.querySelector('.brow-l'), browR: candle.querySelector('.brow-r'), mouth: candle.querySelector('.mouth'), lid: candle.querySelector('.candle-lid') };
  for (const brow of [wax.browL, wax.browR]) brow.style.transformBox = 'fill-box';
  wax.browL.style.transformOrigin = 'right center';
  wax.browR.style.transformOrigin = 'left center';
  const room = { allies: all(shots.room, '.ally'), allyPupils: all(shots.room, '.ally .pupil'), imp: shots.room.querySelector('.imp'), impBrows: shots.room.querySelector('.imp-brows'), dim: shots.room.querySelector('.room-dim'),
    lights: all(shots.room, '.refl-light'), reflEyes: shots.room.querySelector('.refl-eyes'), refl: shots.room.querySelector('.refl') };
  const cut1 = { ribL: shots.cut1.querySelector('.rib-l'), ribR: shots.cut1.querySelector('.rib-r'), a: shots.cut1.querySelector('.blade-a'), b: shots.cut1.querySelector('.blade-b'), confetti: all(shots.cut1, '.confetto'), flashes: all(shots.cut1, '.flash') };
  const elders = all(shots.cut2, '.elder').map((root) => ({ root, head: root.querySelector('.elder-head'), pupils: all(root, '.pupil') }));
  for (const tile of pines.room.tiles) tile.setAttribute('fill', CENSOR[0]);

  const now = { ...REST }; // what is drawn, on its way to what is asked for
  const view = [...REST.cam];
  let shot = '';
  let last = 0;
  let blinkAt = -9;
  let nextBlink = 2;
  let shuffled = -1;

  function draw(time) {
    const t = time / 1000;
    const dt = last ? Math.min(0.1, t - last) : 0.016;
    last = t;
    const said = speech();
    const tau = said ? t - said.start : 0;
    const want = { ...REST, ...(said?.line.pose?.(Math.max(0, tau), said.planned.end) ?? {}) };
    const cut = want.shot !== shot;
    if (cut) {
      shot = want.shot;
      for (const [name, group] of Object.entries(shots)) group.style.display = name === shot ? '' : 'none';
    }
    // Eased, each toward what is asked; at a cut, and with less motion asked for, there at once.
    const towards = (rate) => (still ? 1 : 1 - Math.exp(-rate * dt));
    for (const key of EASED) now[key] += (want[key] - now[key]) * towards(key === 'coverL' || key === 'coverR' || key === 'tagHide' ? 12 : 8);
    for (const i of [0, 1, 2]) view[i] = cut || still ? want.cam[i] : view[i] + (want.cam[i] - view[i]) * towards(want.rate);
    // The camera, held in a hand; when the picture breaks up, it jumps.
    const sway = still ? [0, 0, 0] : [Math.sin(t * 0.41) * 2.6, Math.sin(t * 0.57 + 1) * 2.2, Math.sin(t * 0.31) * 0.35];
    const jolt = want.glitch && !still ? (Math.random() - 0.5) * 14 : 0;
    cam.style.transform = `translate(${180 - view[0] * view[2] + sway[0] + jolt}px, ${300 - view[1] * view[2] + sway[1]}px) rotate(${sway[2]}deg) scale(${view[2]})`;
    glitch.style.display = want.glitch && !still ? '' : 'none';

    if (t > nextBlink) {
      blinkAt = t;
      nextBlink = t + 2.4 + Math.random() * 3;
    }
    const b = t - blinkAt;
    const blink = still ? 0 : b < 0.07 ? b / 0.07 : b < 0.18 ? 1 - (b - 0.07) / 0.11 : 0;
    const look = want.look ?? (still ? [0, 0] : [Math.sin(t * 0.5) * 0.7, Math.sin(t * 0.33) * 0.3]); // (minding his own business)
    const brow = (part, side, amount) => { part.style.transform = `translateY(${-amount * 4}px) rotate(${side * (4 + amount * 7)}deg)`; };

    const pine = pines[shot];
    if (pine) {
      for (const pupil of pine.pupils) pupil.style.transform = `translate(${look[0] * 4}px, ${look[1] * 4}px)`;
      for (const lid of pine.lids) lid.style.transform = `scaleY(${Math.max(blink, now.shut)})`;
      brow(pine.browL, -1, now.brows);
      brow(pine.browR, 1, now.brows);
      for (const cheek of pine.cheeks) cheek.setAttribute('opacity', 0.3 + now.blush * 0.6);
      pine.mouth.setAttribute('d', mouthPath(now.gape, MOUTH));
      pine.armL.style.transform = `rotate(${-135 * now.coverL}deg)`;
      pine.armR.style.transform = `rotate(${135 * now.coverR - 80 * now.tagHide}deg)`;
      pine.censor.style.display = want.censor ? '' : 'none';
      if (want.censor && !still && Math.floor(t * 7) !== shuffled) { // (the squares of it never sit still)
        shuffled = Math.floor(t * 7);
        for (const tile of pine.tiles) tile.setAttribute('fill', CENSOR[Math.floor(Math.random() * CENSOR.length)]);
      }
      const breath = still ? 0 : Math.sin(t * 1.5) * 0.006;
      const size = 1 - 0.14 * now.shrink;
      pine.top.style.transform = `scale(${size}, ${size * (1 + breath + now.regal * 0.035)})`;
      pine.star.style.transform = `rotate(${(still ? 0 : Math.sin(t * 0.8) * 2) + now.shrink * 14}deg)`;
      pine.glint.setAttribute('opacity', now.glint * (still ? 0.7 : 0.55 + 0.45 * Math.sin(t * 5)));
      pine.glint.style.transform = still ? '' : `rotate(${t * 40}deg)`;
      pine.tag.style.transform = `rotate(${still ? 0 : Math.sin(t * 2.2) * 7}deg)`;
      pine.sweat.setAttribute('opacity', now.sweat);
      pine.disguise.setAttribute('opacity', now.disguise > 0.02 ? 1 : 0);
      pine.disguise.style.transform = `translateY(${-(1 - now.disguise) * 150}px) rotate(${(1 - now.disguise) * -20}deg)`;
    }
    if (shot === 'room') {
      room.allies.forEach((one, i) => { one.style.translate = `0 ${still ? 0 : -Math.abs(Math.sin(t * 6.5 + i * 1.3)) * 11 * now.allies}px`; });
      for (const pupil of room.allyPupils) pupil.style.transform = `translate(${now.allies * 1.2}px, ${-now.allies * 2 - now.imp * 2}px)`;
      room.imp.style.transform = `translate(${30 * now.imp}px, ${-176 * now.imp}px)`;
      room.impBrows.style.transform = `translateY(${now.imp && !still ? Math.sin(t * 14) * 2.4 : 0}px)`;
      room.dim.setAttribute('opacity', now.dim * 0.55);
      room.lights.forEach((light, i) => light.setAttribute('opacity', now.lights * (still ? 0.9 : 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.9))));
      room.reflEyes.setAttribute('opacity', want.glitch && !still ? 1 : 0);
      room.refl.style.translate = `${want.glitch && !still ? 6 : 0}px 0`;
    }
    if (shot === 'head') {
      const speaking = said?.line.who === 'candle';
      const one = speaking ? said.planned.syl.find((s) => tau >= s.at && tau < s.at + s.dur) : null;
      const open = one ? (still ? 0.6 : (VOWEL[one.v] || VOWEL.e)[2] * Math.sin(Math.PI * Math.min(1, ((tau - one.at) / one.dur) * 1.3)) ** 0.6) : 0;
      wax.mouth.setAttribute('d', mouthPath(open, { x: 0, y: -94, w: 26 }));
      for (const pupil of wax.pupils) pupil.style.transform = `translate(${look[0] * 4.5}px, ${look[1] * 4.5}px)`;
      for (const lid of wax.lids) lid.style.transform = `scaleY(${Math.max(blink, now.shut)})`;
      brow(wax.browL, -1, now.brows);
      brow(wax.browR, 1, now.brows);
      wax.lid.style.transform = `translateY(${-now.lidUp * 16}px) rotate(${now.lidUp * -7}deg)`;
      candle.style.scale = `${1 + now.lean * 0.06}`;
      candle.style.translate = `0 ${still ? 0 : -open * 2 - Math.sin(t * 1.3) * 1}px`;
    }
    if (shot === 'cut1') {
      const k = ease((tau - 1.05) / 0.3); // the snip
      cut1.ribL.style.transform = `rotate(${k * 26}deg)`;
      cut1.ribR.style.transform = `rotate(${k * -62}deg)`;
      const bite = tau > 0.85 && tau < 1.15 ? 0 : 1;
      cut1.a.style.transform = `rotate(${-14 * bite}deg)`;
      cut1.b.style.transform = `rotate(${14 * bite}deg)`;
      cut1.confetti.forEach((one, i) => {
        const fall = tau - 1.1 - CONFETTI[i].d;
        one.setAttribute('opacity', fall > 0 ? 0.9 : 0);
        one.style.transform = still ? `translateY(${200 + CONFETTI[i].r}px)` : `translate(${Math.sin(fall * 3 + i) * 10}px, ${Math.max(0, fall) * 150}px) rotate(${CONFETTI[i].r + fall * 200}deg)`;
        one.style.transformBox = 'fill-box';
      });
      cut1.flashes.forEach((one, i) => { // (with less motion asked for, no flashes)
        const f = tau - 1.15 - [0, 0.22, 0.31, 0.6, 0.95][i];
        one.setAttribute('opacity', !still && f > 0 && f < 0.16 ? 1 - f / 0.16 : 0);
      });
    }
    if (shot === 'cut2') {
      elders.forEach((one, i) => {
        const h = still ? 1 : ease((tau - 1.2 - i * 0.45) / 0.22); // hmph
        one.head.style.transform = `translateY(${-5 * h}px) rotate(${(i === 1 ? 1 : i - 1) * 9 * h}deg)`;
        for (const pupil of one.pupils) pupil.style.transform = `translate(${(1 - h) * (1 - i) * 2 + h * (i === 0 ? -3 : 3)}px, ${(1 - h) * 3 - h * 3}px)`;
        for (const lid of one.lids ??= all(one.root, '.lid')) lid.style.transform = `scaleY(${0.25 + 0.4 * h})`;
      });
    }
  }
  // Drawn every frame; with less motion asked for, a few times a second, each beat as it comes to rest.
  const frame = (time) => {
    if (life.over) return;
    draw(time);
    requestAnimationFrame(frame);
  };
  draw(performance.now());
  if (!still) requestAnimationFrame(frame);
  else life.setInterval(() => draw(performance.now()), 120);
}

// The page is written as Marcus's (index.html): this makes it Pine's.
function dress(root) {
  const main = root.querySelector('.reel');
  main.setAttribute('aria-label', 'A reel from lord.pine. Swipe up, or press the down arrow, for each line.');
  main.style.background = '#e8e2d8';
  root.querySelector('.reel-scene').setAttribute('aria-label', 'A small potted tree with a shy face and a gold star on top stands on a white sideboard, in front of a dark television. A candle in a jar is interviewed about him.');
  const counts = ['12.4K', '203', '88'];
  root.querySelectorAll('.reel-rail > span, .reel-rail button > span').forEach((one, i) => { one.lastChild.textContent = counts[i]; });
  root.querySelector('.reel-avatar').textContent = 'LP';
  root.querySelector('.reel-who strong').textContent = 'lord.pine';
  root.querySelector('#reel-cap p').textContent = 'it’s a whole thing.';
  root.querySelector('#reel-more').hidden = true;
  root.querySelector('.reel-audio').lastChild.textContent = 'lord.pine · Original audio';
}

export const PINE = {
  id: 'pine', path: '/reels/pine/', handle: 'lord.pine', line: 'There’s major controversy about his lineage.',
  lines: LINES, comment: null, voice: 'candle', watched: WATCHED_KEY, follow: null, stage, dress, score,
  throats: { candle: { wave: 'triangle', pitch: 1.18, formant: 1.06, q: 5 }, asker: { wave: 'sawtooth', pitch: 1.5, formant: 1.15, q: 5 } },
};
