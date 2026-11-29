// Before chapter one, where the app is not installed (/?launch).
//
// The owner's script (the cutting room, "Pre-Launch (uninstalled)", 29
// November 2026). Behind everything, the chapter and its name: "Chapter 1",
// "Vee". A large Vee is on the screen, in the way of the play button that
// begins the first chapter, and the button cannot be pressed yet.
//
//   Vee picks the play button up, looks it over, and puts it back down; and
//   then stands in front of it, so that you cannot get at it. From when it is
//   put down, it can be pressed.
//
//   Stamp, small, is in the bottom right corner, and asks for the app to be
//   installed: to please Vee, and for the whole of the screen. Stamp speaks
//   English, so this is said in words, a few at a time, as in Stamp's chapter;
//   pressing Stamp is the yes (app.js, requestInstall). Where the app cannot
//   be installed from this browser, Stamp is not there.
//
//   Vee can be dragged, or flicked, out of the way. It minds: it is upset
//   while it is being moved, and keeps its eyes on the button; and when it is
//   let go it waits a moment and hurries back, a step at a time (it never
//   slides: vee/hello.js, HOW VEE MOVES), to stand in front of the button
//   again. While it is out of the way the button is there to be pressed, and
//   leads to the introduction (/?hello).
//
// Vee stands in front of the button for a finger only. From the keyboard, and
// to a screen reader, the button is simply there once it has been put down.
//
// Stamp's words are a draft, in the fewest words, until the owner writes them.
//
// The state after the button is put down can be gone to directly
// (/?launch&at=guard).

import { audio, isMuted, tone } from '/postmarks/sound.js';
import { go } from '/shared/nav.js';
import { ASK, BEGINNING, NO_NO, OOPS, TRILL, WONDER, createVoice } from './vee.js';

export const LINES = ['Install the app?', 'Vee would love that.', 'And you get the whole screen.'];
const WAITS = 1200; // how long Vee stays where it was put before it sets off back
const STEP_MS = 250; // one step of its way back
const BELLS = [783.99, 659.25, 523.25, 587.33]; // a bell for each word, falling (vee/stamp.js)

export function mount(root, life) {
  document.title = 'correspondence.lol';
  const main = root.querySelector('.launch');
  const $ = (id) => root.querySelector(`#${id}`);
  const play = $('launch-play');
  const art = $('launch-vee');
  const stamp = $('launch-stamp');
  const sub = $('launch-sub');
  const said = $('launch-said');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const at = new URLSearchParams(location.search).get('at');

  class Left extends Error {}
  // (a wait in the telling is cut short for somebody who asked for less motion; `wait` is never: it is time given to you)
  const wait = (ms) => new Promise((done, stop) => {
    if (life.over) { stop(new Left()); return; }
    life.setTimeout(done, ms);
    life.onEnd(() => stop(new Left()));
  });
  const rest = (ms) => wait(still ? Math.min(ms, 80) : ms);
  const gone = () => {}; // (the screen left in the middle of something)
  const tell = (words) => { if (said.textContent !== words) said.textContent = words; };

  // --- Vee, as it is drawn in the film --------------------------------------------------
  const vee = document.getElementById('screen-office').content.querySelector('.p-vee').cloneNode(true);
  art.append(vee);
  const body = vee.querySelector('.act');
  const seal = vee.querySelector('.seal');
  const eyes = vee.querySelector('.eyes');
  const look = (dx, dy) => { eyes.style.translate = `${dx}px ${dy}px`; };
  const act = (name) => {
    body.classList.remove('hop', 'wiggle', 'dash');
    void body.getBoundingClientRect();
    body.classList.add(name);
  };
  const feel = (how) => {
    vee.classList.toggle('low', how === 'upset');
    vee.classList.toggle('glad', how === 'glad');
  };
  const voice = createVoice(life, {
    alone: true,
    onNote(pitch, dur) {
      seal.classList.remove('sound');
      void seal.getBoundingClientRect();
      seal.style.setProperty('--d', `${Math.max(260, dur * 1000)}ms`);
      seal.classList.add('sound');
    },
  });

  // --- Where Vee is: how far from in front of the button ---------------------------------
  const pos = { x: 0, y: 0 };
  const paper = vee.querySelector('rect');
  // Whether the button is clear of Vee's paper: kept on the page, for the checks and for what is told.
  function clear() {
    const a = paper.getBoundingClientRect();
    const b = play.getBoundingClientRect();
    const free = a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
    main.dataset.clear = free ? 'yes' : 'no';
    return free;
  }
  // It can be taken most of the way off the screen, never all of it: there has to be something of it to see.
  function place(x, y) {
    const box = main.getBoundingClientRect();
    const size = art.getBoundingClientRect();
    const home = { x: box.width / 2, y: box.height * 0.6 };
    const over = size.width * 0.2;
    pos.x = Math.max(-home.x - over, Math.min(box.width - home.x + over, x));
    pos.y = Math.max(-home.y, Math.min(box.height - home.y + over, y));
    art.style.setProperty('--dx', `${pos.x.toFixed(1)}px`);
    art.style.setProperty('--dy', `${pos.y.toFixed(1)}px`);
  }
  const tilt = (deg) => art.style.setProperty('--tilt', `${deg.toFixed(1)}deg`);
  // Its eyes go to the button, wherever it has been taken.
  function eyeTheButton() {
    const far = Math.hypot(pos.x, pos.y) || 1;
    look((-pos.x / far) * 2.2, (-pos.y / far) * 1.8);
  }

  // --- The button, picked up and put down -------------------------------------------------
  function guard() {
    play.classList.remove('held', 'turned');
    play.disabled = false;
    main.dataset.beat = 'guard';
    look(0, 0);
    clear();
  }
  async function pickUp() {
    tell('Vee is standing in front of the play button.');
    await rest(1000);
    look(0, 1.6);
    voice.sing(ASK);
    await rest(800);
    act('hop');
    main.dataset.beat = 'held';
    play.classList.add('held');
    tell('Vee picks the play button up, and looks it over.');
    await rest(500);
    look(0, -2.4);
    await rest(900);
    play.classList.add('turned');
    voice.sing(WONDER);
    await rest(1100);
    play.classList.remove('turned');
    await rest(550);
    play.classList.remove('held'); // back down, behind Vee
    await rest(700);
    guard();
    act('wiggle');
    voice.sing(NO_NO);
    tell('Vee puts it back down, and stands in front of it.');
    await rest(900);
  }

  // --- Stamp ---------------------------------------------------------------------------
  const sounding = () => Boolean(audio()) && !isMuted();
  let speaking = 0;
  async function says(line, { quiet = false } = {}) {
    const mine = ++speaking;
    const words = line.split(' ');
    sub.innerHTML = `<span class="sr-only">Stamp: </span>${words.map((word) => `<span>${word}</span>`).join(' ')}`;
    const spans = [...sub.querySelectorAll('span:not(.sr-only)')];
    if (quiet) { spans.forEach((span) => span.classList.add('said')); return; }
    stamp.classList.remove('nod');
    void stamp.getBoundingClientRect();
    stamp.classList.add('nod');
    for (const [i, span] of spans.entries()) {
      if (mine !== speaking) return;
      span.classList.add('said');
      if (sounding()) tone({ freq: BELLS[i % BELLS.length], dur: 0.2, type: 'sine', gain: 0.08 });
      await rest(200 + words[i].length * 30);
    }
    await rest(1300);
  }
  const canInstall = () => ['ready', 'guide'].includes(window.installState?.());
  let asked = false;
  async function stampAsks() {
    if (asked || !canInstall()) return;
    asked = true;
    stamp.hidden = false;
    await rest(600);
    for (const line of LINES) await says(line);
    if (asked) await says(LINES[0], { quiet: true }); // and the question stays, beside Stamp
  }
  stamp.addEventListener('click', () => window.requestInstall?.());
  life.on(window, 'install', (event) => {
    const what = event.detail?.what;
    if (what === 'ready' && main.dataset.beat === 'guard') stampAsks().catch(gone);
    if (what === 'installed') {
      asked = false;
      speaking += 1;
      sub.innerHTML = '';
      stamp.classList.remove('nod');
      stamp.classList.add('glad');
      feel('glad');
      act('hop');
      voice.sing(TRILL);
      tell('The app is installed. Vee is delighted.');
    }
  });

  // --- Vee, dragged out of the way, and hurrying back ---------------------------------------
  let grab = null;
  let turn = 0; // (a new hold on Vee ends the way back it was on)
  async function hurryBack() {
    const mine = ++turn;
    await wait(WAITS);
    if (mine !== turn) return;
    const from = { ...pos };
    const stride = Math.max(60, art.getBoundingClientRect().width * 0.34);
    const steps = still ? 1 : Math.max(1, Math.ceil(Math.hypot(from.x, from.y) / stride));
    art.classList.remove('thrown');
    art.classList.add('stepping');
    for (let i = 1; i <= steps; i += 1) {
      if (mine !== turn) return;
      act('dash');
      place(from.x * (1 - i / steps), from.y * (1 - i / steps));
      eyeTheButton();
      await wait(still ? 0 : STEP_MS);
      clear();
    }
    if (mine !== turn) return;
    art.classList.remove('stepping');
    feel('calm');
    look(0, 0);
    act('wiggle');
    voice.sing(NO_NO);
    clear();
    tell('Vee hurries back, in front of the play button.');
  }
  vee.addEventListener('pointerdown', (event) => {
    if (main.dataset.beat !== 'guard' || grab) return;
    event.preventDefault();
    grab = { id: event.pointerId, x: event.clientX, y: event.clientY, px: pos.x, py: pos.y, vx: 0, vy: 0, at: event.timeStamp, lx: event.clientX, ly: event.clientY, moved: false };
    try { vee.setPointerCapture(event.pointerId); } catch { /* a finger that has already gone */ }
    turn += 1;
    art.classList.remove('thrown', 'stepping');
    art.classList.add('held');
    feel('upset');
    act('wiggle');
    voice.sing(OOPS);
  });
  vee.addEventListener('pointermove', (event) => {
    if (!grab || event.pointerId !== grab.id) return;
    const took = Math.max(1, event.timeStamp - grab.at);
    grab.vx += ((event.clientX - grab.lx) / took - grab.vx) * 0.4;
    grab.vy += ((event.clientY - grab.ly) / took - grab.vy) * 0.4;
    Object.assign(grab, { at: event.timeStamp, lx: event.clientX, ly: event.clientY });
    if (Math.hypot(event.clientX - grab.x, event.clientY - grab.y) > 6) grab.moved = true;
    place(grab.px + event.clientX - grab.x, grab.py + event.clientY - grab.y);
    tilt(Math.max(-14, Math.min(14, grab.vx * 16)));
    eyeTheButton();
    if (clear()) tell('Vee is out of the way of the play button, and does not like it.');
  });
  const letGo = (event) => {
    if (!grab || event.pointerId !== grab.id) return;
    const held = grab;
    grab = null;
    art.classList.remove('held');
    tilt(0);
    if (held.moved && !still && event.timeStamp - held.at < 80) {
      // a flick: it carries on the way it was going
      art.classList.add('thrown');
      place(pos.x + held.vx * 170, pos.y + held.vy * 170);
    }
    eyeTheButton();
    clear();
    hurryBack().catch(gone);
  };
  vee.addEventListener('pointerup', letGo);
  vee.addEventListener('pointercancel', letGo);
  life.on(window, 'resize', () => { place(pos.x, pos.y); clear(); });

  play.addEventListener('click', () => {
    if (play.disabled) return;
    go(BEGINNING);
  });

  clear();
  (async () => {
    if (at === 'guard') guard();
    else await pickUp();
    await stampAsks();
  })().catch(gone);
}
