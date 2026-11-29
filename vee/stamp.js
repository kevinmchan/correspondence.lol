// Where Stamp is found (/?stamp): the first adventure after the first places.
//
// The owner's scene (28 November 2026; the story doc, "The first adventure
// after the tutorial"), beat by beat:
//
//   The place. Vee comes into somewhere eerie, under signs she cannot read.
//     A sound comes out of a corrupted portal under the biggest of them.
//   The jar. A jar of wind rattles on a post, and the portal pulls at
//     everything. You open the jar, and its wind rushes to the portal, through
//     Vee, and takes her in.
//   Inside. A small game of the game itself, Postmarks (the owner: "The easy
//     game is the Queens puzzle game"), with Stamp caught in its green, heard
//     asking for help, muffled. The green post found, Stamp is free; the whole
//     map solved, the way out opens (the owner: "Release Dot on green but the
//     whole puzzle needs to be solved to release the portal back out"),
//     coming apart more the nearer it is, and the two of them jump in
//     (vee/caught.js).
//   Out. They are spat back out. Vee tells Stamp everything, in hums no one
//     else can follow; Stamp answers, in words, as subtitles. Stamp reads the
//     sign and says what happened, and as Stamp reads, the words come out of
//     the scrawl, lit from Stamp: with Stamp beside her, Vee can read.
//   The fight. Vee remembers the gust, and who opened the jar, and comes at
//     the glass at you: it is the fright she felt, let out (the owner). You
//     tap to push her off. Stamp, to you: "Not cool..." and "...but thank you."
//   The address. Vee asks Stamp to read her address. It is on her back, the
//     front of the envelope, where she cannot see it (the owner: "She can't
//     see her back"). Stamp glimpses behind Vee. The scene ends there.
//
// Then, in the dark, a portal on to a game of your own, with the two of them.
//
// Vee is "her" here (the owner, same day: "feels more natural to say her
// than it"). Vee never speaks: she hums, and nobody watching can follow it.
// Stamp's words, and the signs', are drafts, in the fewest words, for the owner
// to rewrite.
//
// A beat can be gone to directly (`&at=inside`, `out`, `fight`, `address`).

import { audio, isMuted, noise, play as sfx, tone } from '/postmarks/sound.js';
import { go } from '/shared/nav.js';
import { MAP, certain, crossedBy, inGreen, isPost } from './caught.js';
import { ALARM, ASK, HELLO, LET_GO, NO_NO, OOPS, PLEASE, SAG, TRILL, WONDER, createVoice, reach, setStamp } from './vee.js';

const SVG = 'http://www.w3.org/2000/svg';
const ENVELOPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#envelope"/></svg>';

// Vee, as she is drawn everywhere else (vee/pal.js), with two small brows
// for when she is cross. (Her address is on her back: it is not drawn.) Her feet are at 0 0.
const VEE = `
  <ellipse class="shade" cx="90" cy="78.4" rx="27" ry="3"/>
  <g class="act"><g class="idle">
    <path class="foot" d="M76 76.6 q4 -4 8 0z"/><path class="foot" d="M96 76.6 q4 -4 8 0z"/>
    <rect class="paper" x="60" y="32" width="60" height="42" rx="5"/>
    <path class="flap" d="M61.5 34 L90 55 L118.5 34"/>
    <circle class="warmth" cx="90" cy="54.5" r="9.5"/><circle class="seal" cx="90" cy="54.5" r="4.6"/>
    <circle class="cheek" cx="71" cy="62.6" r="3.4"/><circle class="cheek" cx="109" cy="62.6" r="3.4"/>
    <g class="brows"><path d="M74 52.6 l7.4 2.4"/><path d="M106 52.6 l-7.4 2.4"/></g>
    <g class="eyes">
      <g class="eye"><ellipse class="ball" cx="78" cy="58.6" rx="2.4" ry="3"/><circle class="shine" cx="78.9" cy="57.3" r="0.8"/><path class="arc" d="M75.3 59.8 q2.7 -3.6 5.4 0"/></g>
      <g class="eye"><ellipse class="ball" cx="102" cy="58.6" rx="2.4" ry="3"/><circle class="shine" cx="102.9" cy="57.3" r="0.8"/><path class="arc" d="M99.3 59.8 q2.7 -3.6 5.4 0"/></g>
    </g>
    <path class="mouth m-smile" d="M86.5 65.6 q3.5 3 7 0"/>
    <path class="mouth m-grin" d="M85.6 64.9 q4.4 5.4 8.8 0 z"/>
    <path class="mouth m-flat" d="M87.2 66.5 h5.6"/>
    <path class="mouth m-frown" d="M87 67.5 q3 -2.4 6 0"/>
    <path class="mouth m-wavy" d="M86.2 66.7 q1.9 -1.9 3.8 0 t3.8 0"/>
    <circle class="mouth m-o" cx="90" cy="66.5" r="1.7"/>
  </g></g>`;
const VEE_FEET = 'translate(-90 -78.4)';

// Stamp, a stamp, as drawn beside Vee everywhere (vee/pal.js), with a light
// behind for when Stamp reads. Its feet are at 0 0.
const STAMP = `
  <circle class="halo" cx="33" cy="60" r="26"/>
  <ellipse class="shade" cx="33" cy="78.6" rx="15" ry="2.6"/>
  <g class="act"><g class="idle">
    <rect class="stamp" x="17" y="43" width="32" height="34" rx="3"/>
    <rect class="perf" x="17" y="43" width="32" height="34" rx="3"/>
    <rect class="frame" x="22.5" y="48.5" width="21" height="23" rx="1.5"/>
    <g class="eyes"><circle cx="28" cy="58" r="1.9"/><circle cx="38" cy="58" r="1.9"/></g>
    <path class="mouth m-smile" d="M30 63.5 q3 2.6 6 0"/>
    <path class="mouth m-wavy" d="M29.6 64.4 q1.6 -1.6 3.2 0 t3.2 0"/>
    <circle class="mouth m-o" cx="33" cy="64.4" r="1.5"/>
  </g></g>`;
const STAMP_FEET = 'translate(-33 -78.6)';

// Where things stand, in the scene's units (from 20 to 180 across, every bit of which
// is on every phone; 300 down, the ground at 236).
const GROUND = 236;
const HOME = { vee: { x: 60, y: GROUND, s: 0.62 }, stamp: { x: 91, y: GROUND, s: 0.82 } };
const PORTAL = { x: 120, y: 190 };

// What the signs say. (Drafts: the owner's to write.)
const SIGNS = {
  big: { words: 'THE CROSSING', x: 63, y: 107, w: 108, size: 9 },
  small: { words: 'KEEP CLEAR', x: 125, y: 134.6, w: 34, size: 5 },
};
// What Stamp says (drafts, in the fewest words), and what the screen reader is told of what is shown.
const LINES = {
  slowly: 'Slow down.',
  blown: 'Blown in? By them?',
  out: 'Well. They got me out.',
  reads: 'It says: The Crossing.',
  was: 'Letters cross here. To everywhere.',
  then: 'Then something got into it.',
  me: 'It swallowed me.',
  notCool: 'Not cool…',
  thanks: '…but thank you.',
  address: 'Your address? Hold still.',
};

// A letter nobody can read: a scrawl the size of a letter, the same for the same letter.
const SCRAWLS = [
  (w, h) => `M0 ${h} L${w * 0.5} 0 L${w} ${h * 0.6}`,
  (w, h) => `M${w * 0.1} ${h * 0.2} Q${w} 0 ${w * 0.5} ${h * 0.5} T${w * 0.3} ${h}`,
  (w, h) => `M0 ${h * 0.5} H${w} M${w * 0.5} 0 V${h}`,
  (w, h) => `M${w} 0 L0 ${h * 0.4} L${w} ${h * 0.8} L${w * 0.2} ${h}`,
  (w, h) => `M${w * 0.5} ${h} V${h * 0.3} M${w * 0.15} ${h * 0.15} Q${w * 0.5} ${h * 0.5} ${w * 0.85} ${h * 0.15}`,
  (w, h) => `M0 0 Q${w * 0.5} ${h * 1.3} ${w} 0 M${w * 0.2} ${h} H${w * 0.8}`,
  (w, h) => `M${w * 0.8} ${h * 0.1} A${w * 0.4} ${h * 0.4} 0 1 0 ${w * 0.8} ${h * 0.8} L${w} ${h}`,
  (w, h) => `M0 ${h} L${w * 0.3} ${h * 0.2} L${w * 0.6} ${h * 0.8} L${w} 0`,
];
const scrawl = (letter, w, h) => SCRAWLS[(letter.charCodeAt(0) * 7) % SCRAWLS.length](w, h);

export function mount(root, life) {
  document.title = 'correspondence.lol';
  reach('stamp'); // (where play goes on from: vee/vee.js)
  const $ = (id) => root.querySelector(`#${id}`);
  const main = root.querySelector('.stamp');
  const stage = root.querySelector('.stamp-stage');
  const portal = stage.querySelector('.d-portal');
  const tear = root.querySelector('#stamp-tear .tear-shift');
  const lampButton = $('stamp-lamp');
  const lamp = stage.querySelector('.d-lamp');
  const inside = root.querySelector('.stamp-inside');
  const board = $('stamp-board');
  const exit = root.querySelector('.stamp-exit');
  const caught = root.querySelector('.stamp-caught');
  const revealer = root.querySelector('.stamp-reveal');
  const small = root.querySelector('.stamp-small');
  const fend = $('stamp-fend');
  const onward = $('stamp-portal');
  const sub = $('stamp-sub');
  const said = $('stamp-said');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const query = new URLSearchParams(location.search);
  const from = ['inside', 'out', 'fight', 'address'].includes(query.get('at')) ? query.get('at') : 'place';

  // --- The two of them, drawn ------------------------------------------------------
  const figure = (art, feet, kind) => {
    const g = document.createElementNS(SVG, 'g');
    g.setAttribute('class', `d-${kind}`);
    g.innerHTML = `<g transform="${feet}">${art}</g>`;
    return g;
  };
  const vee = figure(VEE, VEE_FEET, 'vee');
  const stamp = figure(STAMP, STAMP_FEET, 'stamp');
  stage.querySelector('.d-figures').append(stamp, vee);
  // (and small, inside the portal: Vee beside the map, Stamp caught in it)
  small.innerHTML = `<g class="d-vee" transform="translate(36 82)"><g transform="${VEE_FEET}">${VEE}</g></g>`;
  caught.innerHTML = STAMP;
  root.querySelector('.stamp-reveal .posed').innerHTML = STAMP; // (the reveal: Stamp in a pose)

  const seal = vee.querySelector('.seal');
  const voice = createVoice(life, {
    alone: true,
    onNote(pitch, dur) {
      for (const one of [seal, small.querySelector('.seal')]) {
        one.style.setProperty('--d', `${Math.max(260, dur * 1000)}ms`);
        one.classList.remove('sound');
        void one.getBoundingClientRect();
        one.classList.add('sound');
      }
    },
  });
  const hum = (phrase, level = 0.8) => voice.sing(phrase, level);

  // Where one of them stands, and how big: nearer is bigger and lower, and only by moving.
  const at = { vee: { ...HOME.vee }, stamp: { ...HOME.stamp } };
  const who = (name) => (name === 'stamp' ? stamp : vee);
  function place(name, to, ms = 0) {
    Object.assign(at[name], to);
    const { x, y, s } = at[name];
    const el = who(name);
    el.style.transition = ms && !still ? `transform ${ms}ms cubic-bezier(0.4, 0, 0.3, 1)` : 'none';
    el.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  }
  // A face: eyes (open, happy, closed, big), a mouth, and whether she is cross.
  function face(name, { eyes = 'open', mouth = 'smile', cross = false } = {}) {
    for (const el of name === 'vee' ? [vee, small.querySelector('.d-vee')] : [stamp, caught]) {
      el.dataset.eyes = eyes;
      el.dataset.mouth = mouth;
      el.classList.toggle('cross', cross);
    }
  }
  const look = (name, dx = 0, dy = 0) => {
    for (const el of name === 'vee' ? [vee, small] : [stamp, caught]) {
      const eyes = el.querySelector('.eyes');
      if (eyes) eyes.style.translate = `${dx}px ${dy}px`;
    }
  };
  // One movement, of Vee's or Stamp's.
  function act(name, move, el = who(name)) {
    const body = el.querySelector('.act');
    body.classList.remove('hop', 'shake', 'nod', 'start', 'spin', 'bonk', 'flinch', 'jump');
    void body.getBoundingClientRect();
    body.classList.add(move);
  }

  // --- Words: what the screen reader is told, and Stamp's, as subtitles ----------------
  const tell = (words) => { if (said.textContent !== words) said.textContent = words; };
  class Left extends Error {}
  const rest = (ms) => new Promise((done, stop) => {
    if (life.over) { stop(new Left()); return; }
    life.setTimeout(done, still ? Math.min(ms, 80) : ms);
    life.onEnd(() => stop(new Left()));
  });
  const sounding = () => Boolean(audio()) && !isMuted();
  const BELLS = [783.99, 659.25, 523.25, 587.33]; // a bell for each word, falling: a thing said comes down
  // Stamp says a line, a word at a time; it stays up until the next.
  async function says(line, { muffled = false } = {}) {
    sub.classList.toggle('muffled', muffled);
    const words = line.split(' ');
    sub.innerHTML = `<span class="sr-only">${muffled ? 'A muffled voice' : 'Stamp'}: </span>${words.map((word) => `<span>${word}</span>`).join(' ')}`;
    const spans = [...sub.querySelectorAll('span:not(.sr-only)')];
    if (!muffled && beat !== 'inside') act('stamp', 'nod');
    for (const [i, span] of spans.entries()) {
      span.classList.add('said');
      if (!muffled && sounding()) tone({ freq: BELLS[i % BELLS.length], dur: 0.2, type: 'sine', gain: 0.08 });
      await rest(200 + words[i].length * 30);
    }
    await rest(muffled ? 1400 : 900);
  }
  const hush = () => { sub.innerHTML = ''; };

  // --- Sounds of the place --------------------------------------------------------------
  // A low wind under everything, that never quite settles.
  function drone() {
    const live = audio();
    if (!live || isMuted()) return;
    const { ctx, mix } = live;
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.gain.setTargetAtTime(0.06, ctx.currentTime, 1.6);
    bus.connect(mix);
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 360;
    soft.connect(bus);
    const parts = [[55, 'sine', 1, 0], [82.4, 'sine', 0.55, 6], [110.6, 'triangle', 0.16, -9]].map(([freq, type, level, cents]) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = cents;
      const amp = ctx.createGain();
      amp.gain.value = level;
      osc.connect(amp).connect(soft);
      osc.start();
      return osc;
    });
    const sway = ctx.createOscillator();
    sway.frequency.value = 0.08;
    const depth = ctx.createGain();
    depth.gain.value = 150;
    sway.connect(depth).connect(soft.frequency);
    sway.start();
    life.onEnd(() => {
      bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
      for (const osc of [...parts, sway]) osc.stop(ctx.currentTime + 1.5);
    });
  }
  // Something heard through a wall: everything over its low notes is gone.
  function through(cutoff = 560) {
    const { ctx, mix } = audio();
    const wall = ctx.createBiquadFilter();
    wall.type = 'lowpass';
    wall.frequency.value = cutoff;
    wall.connect(mix);
    return wall;
  }
  // The sound out of the portal: a warble, and a crackle round it.
  function fromPortal() {
    if (!sounding()) return;
    const wall = through(700);
    tone({ freq: 330, to: 290, dur: 0.55, type: 'triangle', gain: 0.14, into: wall });
    tone({ at: 0.6, freq: 250, to: 300, dur: 0.7, type: 'triangle', gain: 0.12, into: wall });
    life.setTimeout(() => breaking(0.35), 300);
  }
  // Stamp, caught in the map: "help", muffled.
  function help() {
    if (!sounding()) return;
    const wall = through(520);
    tone({ freq: 640, to: 590, dur: 0.2, type: 'triangle', gain: 0.16, into: wall });
    tone({ at: 0.26, freq: 540, to: 440, dur: 0.42, type: 'triangle', gain: 0.16, into: wall });
    noise({ dur: 0.7, from: 320, to: 220, q: 0.8, gain: 0.05, into: wall });
  }
  const gust = () => { if (sounding()) { noise({ dur: 1.7, from: 240, to: 2000, q: 0.6, gain: 0.14 }); noise({ at: 0.3, dur: 1.2, from: 600, to: 3200, q: 0.9, gain: 0.07 }); } };
  const thud = () => { if (sounding()) { noise({ dur: 0.26, from: 220, to: 90, q: 1, gain: 0.26 }); tone({ freq: 120, to: 70, dur: 0.2, gain: 0.18 }); } };
  const bonk = () => { if (sounding()) { noise({ dur: 0.16, from: 300, to: 140, q: 1.2, gain: 0.18 }); tone({ freq: 150, to: 95, dur: 0.14, gain: 0.16 }); } };
  // As the opening's glimpse sounds: a scrap of Vee's hello, crushed and stuttering, falling away, over something low.
  function breaking(force = 1) {
    if (!sounding()) return;
    const { ctx, mix } = audio();
    const t0 = ctx.currentTime + 0.01;
    const crush = ctx.createWaveShaper(); // (a few steps only, where a voice has hundreds)
    const curve = new Float32Array(512);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.round(((i / (curve.length - 1)) * 2 - 1) * 3) / 3;
    crush.curve = curve;
    const level = ctx.createGain();
    level.gain.value = 0.045 * Math.min(1.4, force);
    crush.connect(level).connect(mix);
    const blip = (at, freq, dur, type = 'square') => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0 + at);
      amp.gain.setValueAtTime(0.0001, t0 + at);
      amp.gain.exponentialRampToValueAtTime(0.9, t0 + at + 0.004);
      amp.gain.setValueAtTime(0.9, t0 + at + dur - 0.006);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      osc.connect(amp).connect(crush);
      osc.start(t0 + at);
      osc.stop(t0 + at + dur + 0.02);
    };
    const long = 0.22 + 0.12 * force;
    for (let k = 0, t = 0; t < long; k++, t += 0.045) blip(t, (k % 3 === 2 ? 587.33 : 783.99) / 2 ** (k * 0.35 * force), 0.032);
    blip(0, 55 + Math.random() * 20, long, 'sawtooth');
    noise({ dur: long, from: 3200, to: 900, q: 0.5, gain: 0.035 * force });
  }
  const crackle = (level = 1) => breaking(0.4 * level);

  // --- The portal, and how unstable it is ------------------------------------------
  // The portal is the glimpse of the opening (vee/hello.js), made to stay:
  // the same tearing into bands that slip sideways, the same colours coming
  // apart, the same blocks gone dark or wrong, never bright (the owner, 28
  // November 2026: "more muted and aesthetically similar to the early opening
  // distortion in chapter 1. Maybe one grows into the other"). How the one
  // grows into the other is not decided. Unstable is 0 (as it is) to 1
  // (coming apart); solving the map makes it worse.
  const tearNoise = root.querySelector('#stamp-tear .tear-noise');
  const tearSplit = root.querySelector('#stamp-tear .tear-split');
  const bandsIn = stage.querySelector('.d-portal .static');
  const staticLayer = root.querySelector('.stamp-static');
  let unstable = 0.25;
  const setUnstable = (to) => {
    unstable = to;
    main.style.setProperty('--unstable', to);
  };
  setUnstable(0.25);
  const r2 = (x) => Math.round(x * 100) / 100;
  // One frame of the tear: where it tears, how far it slips, how far its colours come apart.
  function tearFrame(force) {
    const n = Math.random;
    tearNoise.setAttribute('seed', String(Math.floor(n() * 1000)));
    tearNoise.setAttribute('baseFrequency', `0 ${r2(0.02 + n() * 0.06)}`);
    tear.setAttribute('scale', String(Math.round((4 + n() * 30) * force)));
    tearSplit.setAttribute('dx', String(r2((n() < 0.5 ? -1 : 1) * (0.6 + n() * 2.2) * force)));
  }
  // The bands inside the portal: dark, or a colour gone wrong; mostly thin.
  function portalBands() {
    const n = Math.random;
    const count = 2 + Math.floor(n() * (2 + unstable * 5));
    bandsIn.innerHTML = Array.from({ length: count }, () => {
      const kind = ['dark', 'wrong', 'dark', 'smear'][Math.floor(n() * 4)];
      const tall = n() < 0.75 ? 0.5 + n() * 2.5 : 3 + n() * 6;
      const x = 98 + n() * 26;
      return `<rect class="${kind}" x="${r2(x)}" y="${r2(162 + n() * 54)}" width="${r2(8 + n() * 36)}" height="${r2(tall)}"/>`;
    }).join('');
  }
  if (!still) {
    life.setInterval(() => {
      const jolt = Math.random() < 0.15 + unstable * 0.5 ? 1 : 0.3;
      tearFrame(jolt * (0.3 + unstable));
      portalBands();
    }, 160);
  } else {
    portalBands();
  }
  // The whole screen, torn for a moment, as the opening's glimpse tears it: a way in or out of the portal.
  function screenBands(force) {
    const n = Math.random;
    const bands = [];
    const count = 2 + Math.floor(n() * 4 * force);
    for (let i = 0; i < count; i++) {
      const band = document.createElement('div');
      band.className = `band ${['dark', 'wrong', 'smear', 'wrong'][Math.floor(n() * 4)]}`;
      const tall = n() < 0.7 ? 0.4 + n() * 2.5 : 3 + n() * 9;
      Object.assign(band.style, { top: `${r2(n() * 100)}%`, height: `${r2(tall)}%` });
      if (n() < 0.45) Object.assign(band.style, { left: `${r2(n() * 60)}%`, right: `${r2(n() * 30)}%` });
      bands.push(band);
    }
    staticLayer.replaceChildren(...bands);
  }
  async function torn() {
    breaking(1);
    main.classList.add('tearing');
    for (const [frames, force] of [[3, 0.6], [4, 1]]) {
      for (let f = 0; f < (still ? 1 : frames); f++) {
        tearFrame(force);
        screenBands(force);
        await rest(70);
      }
      staticLayer.replaceChildren();
      await rest(still ? 0 : 160);
    }
    main.classList.remove('tearing');
  }

  // --- The signs -------------------------------------------------------------------
  // Each letter twice: as it is, and as a scrawl over it. Until Stamp reads them,
  // only the scrawl shows; then, a letter at a time, the words come through.
  for (const [name, sign] of Object.entries(SIGNS)) {
    const g = stage.querySelector(`.d-sign-${name} .words`);
    const letters = [...sign.words];
    const pitch = sign.w / letters.length;
    letters.forEach((letter, i) => {
      if (letter === ' ') return;
      const x = sign.x + pitch * (i + 0.5);
      const text = document.createElementNS(SVG, 'text');
      text.setAttribute('class', 'letter');
      text.setAttribute('x', x);
      text.setAttribute('y', sign.y);
      text.style.setProperty('--i', i);
      text.textContent = letter;
      const mark = document.createElementNS(SVG, 'path');
      mark.setAttribute('class', 'scrawl');
      const [w, h] = [sign.size * 0.6, sign.size * 0.75];
      mark.setAttribute('d', scrawl(letter, w, h));
      mark.setAttribute('transform', `translate(${x - w / 2} ${sign.y - h})`);
      mark.style.setProperty('--i', i);
      g.append(mark, text);
    });
  }

  // --- The jar of wind, and the button over it ---------------------------------------
  // What is pressed has to say why it does what it does (the owner: "It's not
  // clear what the user presses and why that triggers Vee being blown into the
  // portal"). So before anything is pressed: the portal is seen to pull (wisps
  // of the fog stream into it, all the time), and the jar is seen to hold a
  // wind that wants out (it swirls, and rattles its cork). Vee stands on the
  // line between the two. Open the jar, and its wind goes where everything
  // here goes: into the portal, through Vee.
  const clink = () => { if (sounding()) for (const [i, freq] of [2093, 2349, 1976].entries()) tone({ at: i * 0.09, freq, dur: 0.07, type: 'sine', gain: 0.05 }); };
  function rattle() {
    lamp.classList.remove('rattle');
    void lamp.getBoundingClientRect();
    lamp.classList.add('rattle');
    clink();
  }
  function fit() {
    const globe = stage.querySelector('.d-jar-glass').getBoundingClientRect();
    const frame = main.getBoundingClientRect();
    const side = Math.max(48, globe.width * 1.6);
    lampButton.style.width = `${side}px`;
    lampButton.style.height = `${side}px`;
    lampButton.style.left = `${globe.left - frame.left + globe.width / 2 - side / 2}px`;
    lampButton.style.top = `${globe.top - frame.top + globe.height / 2 - side / 2}px`;
  }
  life.on(window, 'resize', fit);

  // --- The beats -------------------------------------------------------------------
  let beat = from;
  const setBeat = (name) => { beat = name; main.dataset.beat = name; };

  // The place: eerie, signs she cannot read, and a sound out of the portal.
  async function arriving() {
    setBeat('place');
    place('vee', { x: -10, y: GROUND, s: 0.62 });
    face('vee', { mouth: 'o' });
    await rest(400);
    tell('Vee comes into a strange, quiet place. The signs are in letters she cannot read');
    place('vee', { x: 48 }, 1100);
    act('vee', 'hop');
    await rest(1200);
    // the big sign: she looks up at it, and cannot read it
    look('vee', 1, -2.4);
    face('vee', { mouth: 'wavy' });
    await rest(900);
    hum(ASK, 0.55);
    act('vee', 'shake');
    await rest(1400);
    look('vee', -1.2, -1);
    face('vee', { eyes: 'big', mouth: 'wavy' });
    await rest(1100);
    // and out of the portal, a sound
    fromPortal();
    portal.classList.add('calling');
    tell('A sound comes out of the portal under the sign');
    act('vee', 'start');
    face('vee', { eyes: 'big', mouth: 'o' });
    look('vee', 2, 0);
    await rest(1500);
    portal.classList.remove('calling');
    place('vee', { x: 62 }, 1300);
    face('vee', { mouth: 'wavy' });
    await rest(1500);
    fromPortal();
    portal.classList.add('calling');
    act('vee', 'start');
    await rest(1200);
    portal.classList.remove('calling');
    hum(ASK, 0.45);
    // the jar behind her rattles: a wind in it, wanting out
    rattle();
    act('vee', 'start');
    look('vee', -2.4, -1.4);
    face('vee', { eyes: 'big', mouth: 'o' });
    tell('Behind Vee, a jar on a post rattles: there is a wind inside it. Everything here drifts into the portal');
    await rest(1200);
    look('vee', 2, 0);
    face('vee', { mouth: 'wavy' });
    await rest(700);
    // it can be opened now
    lamp.classList.add('ready');
    lampButton.hidden = false;
    fit();
    setBeat('lamp');
  }
  // Left waiting at the jar: it rattles, Vee glances at it and at you, and the portal calls.
  let alone = 0;
  life.on(window, 'pointerdown', () => { alone = 0; });
  life.setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    alone += 1;
    if (beat === 'lamp' && alone % 8 === 5) {
      look('vee', -2.4, -1.4);
      rattle();
      life.setTimeout(() => look('vee', 0, 1.2), 1200);
      life.setTimeout(() => { if (beat === 'lamp') { fromPortal(); look('vee', 2, 0); } }, 3000);
    }
  }, 1000);

  // The gust: out of the jar, along the portal's pull, and Vee with it.
  async function blown() {
    setBeat('gust');
    lampButton.hidden = true;
    lamp.classList.add('broken');
    stage.classList.add('windy');
    gust();
    tell('The cork pops. The wind in the jar rushes to the portal, and takes Vee with it');
    face('vee', { eyes: 'big', mouth: 'o' });
    act('vee', 'start');
    hum(ALARM, 0.9);
    await rest(500);
    place('vee', { x: 82, y: GROUND - 6 }, 700);
    await rest(700);
    act('vee', 'spin');
    place('vee', { x: PORTAL.x, y: PORTAL.y + 12, s: 0.08 }, 800);
    await rest(820);
    vee.classList.add('gone');
    stage.classList.remove('windy');
    await rest(500);
    await torn(600);
  }

  // Inside: a small game of the game, and Stamp caught in its green.
  // A double tap opens a square, a tap crosses one out (and takes the cross
  // off again), as in the game; from a keyboard, a press opens it.
  const n = MAP.n;
  const cells = MAP.regions.map(() => 'empty'); // 'empty' | 'cross' | 'letter' | 'miss'
  const found = [];
  const misses = [];
  const byHand = new Set();
  let freedYet = false;
  let solved = null;
  const solvedNow = new Promise((done) => { solved = done; });
  board.style.setProperty('--n', n);
  const tiles = MAP.regions.map((region, cell) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `cell d${region}`;
    button.dataset.cell = cell;
    board.append(button);
    return button;
  });
  function paint(cell, fx, delay = 0) {
    const button = tiles[cell];
    const state = cells[cell];
    button.dataset.state = state;
    button.innerHTML = state === 'letter' ? ENVELOPE : ['cross', 'miss'].includes(state) ? '×' : '';
    button.setAttribute('aria-label', `row ${Math.floor(cell / n) + 1}, column ${(cell % n) + 1}, ${state === 'letter' ? 'post found' : state === 'empty' ? 'empty' : 'crossed out'}`);
    button.classList.remove('fx-post', 'fx-cross', 'fx-clear', 'fx-miss', 'hint');
    if (!fx) return;
    void button.getBoundingClientRect();
    button.style.setProperty('--d', `${delay}ms`);
    button.classList.add(fx);
  }
  let stuck = 0; // seconds since a post was last found, while the map is up
  const smallVee = () => small.querySelector('.d-vee');
  function cross(cell) {
    if (cells[cell] === 'empty') {
      cells[cell] = 'cross';
      byHand.add(cell);
      sfx('cross');
      paint(cell, 'fx-cross');
    } else if (cells[cell] === 'cross' && byHand.has(cell)) {
      cells[cell] = 'empty';
      byHand.delete(cell);
      sfx('clear');
      paint(cell, 'fx-clear');
    }
  }
  function open(cell) {
    if (beat !== 'inside' || revealing || found.length === n || ['letter', 'miss'].includes(cells[cell])) return;
    if (cells[cell] === 'cross' && !byHand.has(cell)) { // (the rules have taken it out already)
      paint(cell, 'fx-miss');
      return;
    }
    byHand.delete(cell);
    for (const each of tiles) each.classList.remove('hint');
    if (!isPost(cell)) {
      // Nothing there: a cross that stays, and costs nothing.
      cells[cell] = 'miss';
      misses.push(cell);
      sfx('miss');
      paint(cell, 'fx-miss');
      act('vee', 'flinch', smallVee());
      face('vee', { eyes: 'big', mouth: 'wavy' });
      return;
    }
    cells[cell] = 'letter';
    found.push(cell);
    stuck = 0;
    sfx('post');
    paint(cell, 'fx-post');
    const delays = [];
    crossedBy(cell).forEach((other, i) => {
      if (cells[other] === 'letter' || cells[other] === 'miss') return;
      byHand.delete(other);
      cells[other] = 'cross';
      delays.push(120 + i * 35);
      paint(other, 'fx-cross', 120 + i * 35);
    });
    if (delays.length) sfx('cascade', { delays });
    act('vee', 'hop', smallVee());
    face('vee', { eyes: 'happy', mouth: 'grin' });
    // the nearer it is to solved, the more the way out comes apart
    setUnstable(0.3 + 0.7 * (found.length / n));
    crackle(0.5 + unstable);
    if (inGreen(cell)) free().catch((error) => { if (!(error instanceof Left)) console.error(error); });
    else if (freedYet) { act('stamp', 'hop', caught); sfx('squeak'); }
    if (found.length === n) life.setTimeout(() => (revealing ? freedNow : Promise.resolve()).then(solved), 0);
  }
  // Two taps on a square, close together, open it; one crosses it out.
  let lastTap = { cell: -1, at: 0 };
  tiles.forEach((tile, cell) => tile.addEventListener('click', (event) => {
    if (beat !== 'inside' || revealing) return;
    if (event.detail === 0) { open(cell); return; } // (a key: it opens)
    const now = performance.now();
    if (lastTap.cell === cell && now - lastTap.at < 380) {
      lastTap = { cell: -1, at: 0 };
      if (byHand.has(cell)) { cells[cell] = 'empty'; byHand.delete(cell); paint(cell); } // (the first tap's cross)
      open(cell);
      return;
    }
    lastTap = { cell, at: now };
    cross(cell);
  }));
  // Stamp, out of the green: unseen until now (the owner: "Stamp shouldn't be
  // visible in the game until Stamp is uncovered"), and then a reveal, as an
  // anime gives a character its entrance (the owner: "an anime-styled
  // character reveal beat when Stamp is uncovered"): a cut-in on the eyes,
  // focus lines, the pose, the name.
  let revealing = false;
  let unrevealed = null;
  const freedNow = new Promise((done) => { unrevealed = done; });
  const holdReveal = query.get('reveal') === 'hold';
  function fanfare() {
    if (!sounding()) return;
    noise({ dur: 0.5, from: 300, to: 4200, q: 0.7, gain: 0.08 });
    for (const [i, freq] of [523.25, 659.25, 783.99, 1046.5].entries()) {
      tone({ at: 0.55 + i * 0.07, freq, dur: 1.1, type: 'triangle', gain: 0.05 });
      tone({ at: 0.55 + i * 0.07, freq: freq * 2, dur: 0.5, type: 'sine', gain: 0.025 });
    }
  }
  async function reveal() {
    revealing = true;
    for (const each of tiles) each.classList.remove('hint');
    revealer.hidden = false;
    revealer.className = 'stamp-reveal cut';
    fanfare();
    await rest(950);
    revealer.className = 'stamp-reveal pose';
    tell('Stamp!');
    if (holdReveal) await new Promise((done, stop) => life.onEnd(() => stop(new Left())));
    await rest(2100);
    revealer.className = 'stamp-reveal pose going';
    await rest(450);
    revealer.hidden = true;
    revealing = false;
    unrevealed();
  }
  async function free() {
    freedYet = true;
    setStamp();
    hush();
    await reveal();
    tell('The green post is found, and Stamp is free. The way out is still shut');
    caught.classList.add('out');
    face('stamp', { eyes: 'happy', mouth: 'smile' });
    act('stamp', 'jump', caught);
    sfx('squeak');
    hum(TRILL, 0.9);
  }
  // Left a while, or after a guess that found nothing: the square the rules make certain glows.
  // Until Stamp is out, Stamp is heard now and then, through the map.
  life.setInterval(() => {
    if (beat !== 'inside' || found.length === n || document.visibilityState !== 'visible') return;
    stuck += 1;
    if (stuck % 12 === 11 || (misses.length && stuck % 6 === 5)) {
      const next = certain(found, misses)[0];
      if (next !== undefined && cells[next] !== 'letter') tiles[next].classList.add('hint');
    }
    if (!freedYet && stuck % 8 === 4) {
      help();
      says('…help…', { muffled: true }).then(() => { if (!freedYet && sub.classList.contains('muffled')) hush(); }).catch(() => {});
    }
  }, 1000);

  async function within() {
    setBeat('inside');
    inside.hidden = false;
    tiles.forEach((_, cell) => paint(cell));
    face('vee', { eyes: 'big', mouth: 'o' });
    face('stamp', { mouth: 'wavy' });
    tell('Inside the portal: a small map of colours. From somewhere in its green, a muffled voice. A double tap opens a square; a tap crosses one out');
    await rest(900);
    help();
    if (!freedYet) await says('…help…', { muffled: true });
    if (!freedYet) hush();
    await solvedNow;
    // all of it solved: the way out opens, coming apart
    await rest(900);
    sfx('win');
    exit.classList.add('open');
    setUnstable(1);
    tell('The whole map is solved. The way out opens, coming apart. They jump in');
    crackle(1.6);
    await rest(1500);
    inside.classList.add('away');
    await rest(900);
    await torn(700);
    inside.hidden = true;
  }

  // Out: spat back out of the portal.
  async function spatOut() {
    setBeat('out');
    setUnstable(0.55);
    stage.classList.add('found');
    vee.classList.remove('gone');
    for (const name of ['vee', 'stamp']) place(name, { x: PORTAL.x, y: PORTAL.y, s: 0.1 });
    portal.classList.add('spits');
    crackle(1.4);
    await rest(80);
    act('vee', 'spin');
    place('vee', { ...HOME.vee }, 650);
    face('vee', { eyes: 'closed', mouth: 'wavy' });
    await rest(420);
    act('stamp', 'spin');
    place('stamp', { ...HOME.stamp }, 650);
    face('stamp', { eyes: 'closed', mouth: 'wavy' });
    await rest(300);
    thud();
    act('vee', 'flinch');
    await rest(350);
    thud();
    sfx('squeak');
    act('stamp', 'flinch');
    portal.classList.remove('spits');
    tell('The portal spits them both out, onto the ground');
    await rest(1100);
    face('stamp', { mouth: 'smile' });
    face('vee', { eyes: 'open', mouth: 'o' });
    look('vee', 2, 0);
    look('stamp', -1.6, 0);
    await rest(700);

    // Vee tells Stamp everything, all at once, in hums
    tell('Vee tells Stamp everything at once, in hums: the jar, the wind, the portal, and you');
    face('vee', { eyes: 'big', mouth: 'o' });
    act('vee', 'hop');
    await hum(HELLO, 0.9);
    look('vee', -2.6, -1);
    await hum(ALARM, 0.8);
    act('vee', 'spin');
    await hum(OOPS, 0.8);
    look('vee', 0, 1.4);
    act('vee', 'shake');
    await hum(ASK, 0.8);
    look('vee', 2, 0);
    face('stamp', { eyes: 'happy', mouth: 'smile' });
    await says(LINES.slowly);
    face('vee', { mouth: 'wavy' });
    await hum(SAG, 0.6);
    look('vee', 0, 1.4); // at you
    act('vee', 'nod');
    await rest(500);
    look('stamp', 0, 1.2);
    face('stamp', { mouth: 'o' });
    await says(LINES.blown);
    face('stamp', { mouth: 'smile' });
    await says(LINES.out);
    look('stamp', -1.6, 0);
    await rest(400);

    // Stamp reads the sign, and the words come out of the scrawl, lit from Stamp
    face('vee', { eyes: 'open', mouth: 'o' });
    look('stamp', 1, -2.6);
    look('vee', 1.4, -2.6);
    await rest(700);
    stamp.classList.add('reading');
    stage.classList.add('lit');
    tell('Stamp reads the sign. With Stamp beside her, the letters come clear for Vee too: The Crossing. Keep clear');
    if (sounding()) for (const [i, freq] of [523.25, 659.25, 783.99, 1046.5].entries()) tone({ at: i * 0.14, freq, dur: 0.5, type: 'sine', gain: 0.07 });
    await rest(900);
    stage.querySelectorAll('.d-sign').forEach((sign) => sign.classList.add('read'));
    await rest(1300);
    face('vee', { eyes: 'big', mouth: 'grin' });
    act('vee', 'jump');
    hum(WONDER, 0.8);
    await says(LINES.reads);
    look('stamp', -1.6, 0);
    await says(LINES.was);
    face('stamp', { mouth: 'wavy' });
    look('stamp', 2, -0.4);
    await says(LINES.then);
    face('vee', { eyes: 'big', mouth: 'o' });
    await says(LINES.me);
    hush();
    stamp.classList.remove('reading');
    await rest(600);
  }

  // The fight: Vee remembers who opened the jar.
  // Every tap counts, at the glass or while she is on her way back to it; each is played out in turn.
  let pushes = 0;
  let shoves = 0;
  let nudge = null;
  const shoved = () => new Promise((done) => { if (shoves > pushes) done(); else nudge = done; });
  async function fight() {
    setBeat('fight');
    face('stamp', { mouth: 'smile' });
    // the gust comes back to her, and the fright of it
    look('vee', -2.6, -1); // the jar
    face('vee', { eyes: 'big', mouth: 'wavy' });
    tell('Vee looks at the empty jar. The fright of the gust comes back to her');
    act('vee', 'shake');
    await rest(1100);
    act('vee', 'shake');
    await rest(700);
    // and it comes out, at you
    look('vee', 0, 1.4);
    face('vee', { mouth: 'frown', cross: true });
    tell('Then she looks at you, who opened it');
    hum(NO_NO, 0.9);
    act('vee', 'start');
    await rest(1000);
    // and she comes at the glass
    for (const [s, y, x] of [[1.1, 252, 74], [1.9, 276, 90], [3, 304, 100]]) {
      act('vee', 'hop');
      place('vee', { x, y, s }, 520);
      await rest(620);
    }
    fend.hidden = false;
    tell('Vee comes at the glass. Push her back');
    while (pushes < 3) {
      // she bonks the glass, again and again, until pushed
      let bonking = true;
      (async () => {
        while (bonking && !life.over) {
          act('vee', 'bonk');
          main.classList.remove('thud');
          void main.offsetWidth;
          main.classList.add('thud');
          bonk();
          await rest(1700);
        }
      })().catch(() => {});
      await shoved();
      bonking = false;
      pushes += 1;
      act('vee', 'flinch');
      face('vee', { eyes: 'closed', mouth: 'frown', cross: true });
      hum(OOPS, 0.7);
      const back = [[2.1, 282, 94], [1.3, 258, 78], [HOME.vee.s, GROUND, HOME.vee.x]][pushes - 1];
      place('vee', { s: back[0], y: back[1], x: back[2] }, 420);
      await rest(520);
      face('vee', { mouth: 'frown', cross: true });
      if (pushes < 3) {
        await rest(600);
        act('vee', 'hop');
        place('vee', { s: 3, y: 304, x: 100 }, 480);
        await rest(520);
      }
    }
    fend.hidden = true;
    tell('Vee gives up, and sits back down. The fright is out of her');
    face('vee', { eyes: 'closed', mouth: 'flat' });
    hum(SAG, 0.5);
    await rest(1200);
    face('vee', { eyes: 'closed', mouth: 'wavy' });
    act('vee', 'nod');
    await rest(700);
    look('stamp', 0, 1.2);
    face('stamp', { mouth: 'wavy' });
    await says(LINES.notCool);
    face('stamp', { eyes: 'happy', mouth: 'smile' });
    act('stamp', 'hop');
    await says(LINES.thanks);
    hush();
    face('vee', { eyes: 'open', mouth: 'smile' });
    hum(LET_GO, 0.5);
    await rest(700);
  }
  fend.addEventListener('click', () => {
    if (beat !== 'fight' || fend.hidden) return;
    shoves = Math.min(shoves + 1, 3);
    nudge?.();
    nudge = null;
  });

  // The address: Vee asks Stamp to read it; Stamp glances behind her.
  async function address() {
    setBeat('address');
    look('vee', 1.8, 0);
    look('stamp', -1.6, 0);
    face('vee', { eyes: 'big', mouth: 'wavy' });
    tell('Vee asks Stamp to read her address. It is on her back, where she cannot see it');
    await hum(PLEASE, 0.7);
    // she tries to see it herself, and cannot
    look('vee', -2.4, 0);
    act('vee', 'spin');
    await rest(800);
    look('vee', 1.8, 0);
    face('vee', { eyes: 'open', mouth: 'wavy' });
    await hum(ASK, 0.6);
    face('stamp', { mouth: 'smile' });
    await says(LINES.address);
    hush();
    // round behind her, to look
    look('stamp', -2, 0);
    act('stamp', 'hop');
    place('stamp', { x: 40 }, 1400);
    await rest(1500);
    look('stamp', 2.4, 0);
    face('stamp', { mouth: 'o' });
    tell('Stamp glimpses behind Vee, at her back');
    await rest(900);
    face('stamp', { eyes: 'big', mouth: 'o' });
    act('stamp', 'start');
    await rest(1400);
    main.classList.add('ending');
    await rest(2400);
    setBeat('end');
    onward.hidden = false;
    tell('A portal, on to a game of your own, with Vee and Stamp');
  }
  onward.addEventListener('click', () => { if (beat === 'end') go('/postmarks/'); });

  // --- From the beginning, or from a beat ----------------------------------------------
  const lit = new Promise((done) => { lampButton.addEventListener('click', () => { if (beat === 'lamp') done(); }); });
  drone();
  if (from !== 'place') vee.classList.toggle('gone', from === 'inside');
  if (['out', 'fight', 'address'].includes(from)) {
    stage.classList.add('found');
    lamp.classList.add('broken');
    for (const name of ['vee', 'stamp']) place(name, { ...HOME[name] });
    face('vee', { mouth: 'smile' });
    face('stamp', { mouth: 'smile' });
  }
  if (['fight', 'address'].includes(from)) {
    stage.querySelectorAll('.d-sign').forEach((sign) => sign.classList.add('read'));
  }
  if (from === 'inside') lamp.classList.add('broken');
  main.dataset.beat = from;
  (async () => {
    if (from === 'place') {
      await arriving();
      await lit;
      await blown();
    }
    if (['place', 'inside'].includes(from)) await within();
    if (['place', 'inside', 'out'].includes(from)) await spatOut();
    if (from !== 'address') await fight();
    await address();
  })().catch((error) => { if (!(error instanceof Left)) console.error(error); });
}
