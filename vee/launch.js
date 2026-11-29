// Before chapter one, where the app is not installed (/?launch).
//
// The owner's script (the cutting room, "Pre-Launch (uninstalled)", as
// rewritten 29 November 2026). Behind everything, the chapter and its name:
// "Chapter 1", "Vee".
//
//   "A large Vee enters the screen and pauses off center. She then spits out
//   the play button and proceeds to block it out of protest." She comes in
//   from the side a hop at a time, opens her flap, and the button comes out
//   in an arc and lands in the middle, showing beside her; she looks at it,
//   and at you, and her mouth turns down; and she plants herself in front of
//   it. The script does not say when the button can be pressed: it can from
//   when it lands.
//
//   Stamp, small, is in the bottom right corner, from the start, and asks for
//   the app to be installed: to please Vee, and for the whole of the screen.
//   Stamp speaks English, so this is said in words, in a dialogue box of
//   Stamp's own: its name on a tab, the words typed out, and a mark when it
//   waits for a press. Pressing the box, or Stamp, is the yes: the browser's
//   own prompt where it has one, and otherwise Stamp says the steps, one to a
//   press (the app's own words for them: app.js, installSteps).
//
//   "You can swipe, drag or press to flick Vee out of the way to press the
//   button." A press on Vee and she bounces away to one side; a drag takes
//   her where the finger goes; a swipe sends her on. She minds: she is upset
//   while it is being moved, keeps its eyes on the button and strains towards
//   it; and when it is let go it hurries back, a step at a time (it never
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
import { ASK, BEGINNING, NO_NO, OOPS, createVoice } from './vee.js';

export const LINES = ['Install the app?', 'Vee would love that.', 'And you get the whole screen.'];
const LANDS = 340; // how long a swipe carries it, before it can set off back
const STEP_MS = 230; // one step of its way back
const BELLS = [783.99, 659.25, 523.25, 587.33]; // a bell for each word, falling (vee/stamp.js)

export function mount(root, life) {
  document.title = 'correspondence.lol';
  const main = root.querySelector('.launch');
  const $ = (id) => root.querySelector(`#${id}`);
  const play = $('launch-play');
  const art = $('launch-vee');
  const stamp = $('launch-stamp');
  const sub = $('launch-sub');
  const box = $('launch-box');
  const said = $('launch-said');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flap = $('launch-flap');
  // What a finger takes hold of: a plain box over Vee's paper, that goes where Vee goes. (Vee's own drawing was
  // what took the finger at first, and the browser lost track of where it was once it had moved: a press went
  // through it to the button behind.)
  const hold = $('launch-hold');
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
  // Where it stands when it is in the way: in front of the button.
  const home = { x: 0 };
  function place(x, y, { anywhere = false } = {}) {
    const box = main.getBoundingClientRect();
    const size = art.getBoundingClientRect();
    const mid = { x: box.width / 2, y: box.height * 0.6 };
    const over = anywhere ? size.width * 2 : size.width * 0.2; // (it may come in from off the screen; it cannot be taken off it)
    pos.x = Math.max(-mid.x - over, Math.min(box.width - mid.x + over, x));
    pos.y = Math.max(-mid.y, Math.min(box.height - mid.y + over, y));
    main.style.setProperty('--dx', `${pos.x.toFixed(1)}px`);
    main.style.setProperty('--dy', `${pos.y.toFixed(1)}px`);
    art.classList.toggle('aloft', Math.abs(pos.y) > 24); // (its shadow is on the ground, and nowhere else)
  }
  const tilt = (deg) => main.style.setProperty('--tilt', `${deg.toFixed(1)}deg`);
  // Its eyes go to the button, wherever it has been taken.
  function eyeTheButton() {
    const far = Math.hypot(pos.x, pos.y) || 1;
    look((-pos.x / far) * 2.2, (-pos.y / far) * 1.8);
  }

  // --- The button, picked up and put down -------------------------------------------------
  function guard() {
    play.disabled = false;
    main.dataset.beat = 'guard';
    look(0, 0);
    clear();
  }
  const again = (element, name) => {
    element.classList.remove(name);
    void element.getBoundingClientRect();
    element.classList.add(name);
  };
  // How the button comes to be there (the owner, in conversation, 29 November 2026, and chosen of five candidates
  // the same day: "What if Vee enters not quite center, spits out the play button to the center so it's still
  // slightly visible from the side and then gets in front of it"). Nothing is picked up: Vee comes in with the
  // button inside it.
  async function spit() {
    const k = art.getBoundingClientRect().width / 64;
    const width = main.getBoundingClientRect().width;
    const enters = -(27 * k - play.offsetWidth * 0.12); // not quite the middle: far enough to the left of it that about a third of the button, spat into the middle, shows beside it
    play.style.opacity = '0'; // (it is inside Vee)
    place(-(width / 2 + 40 * k), 0, { anywhere: true });
    tell('Vee comes in from the side.');
    await rest(500);
    art.classList.add('stepping');
    const from = pos.x;
    const hops = still ? 1 : 4;
    for (let i = 1; i <= hops; i += 1) {
      act('dash');
      place(from + (enters - from) * (i / hops), 0, { anywhere: true });
      await rest(STEP_MS + 40);
    }
    art.classList.remove('stepping');
    await rest(500);
    look(2, 1.2); // at the middle of the ground
    await rest(500);
    again(body, 'plant'); // a breath in
    await rest(260);
    vee.classList.add('open');
    flap.classList.add('open'); // its flap, open
    await rest(240);
    // and out it comes: up out of the flap, over, and down in the middle
    main.dataset.beat = 'held';
    const restY = 18.72 * k - play.offsetHeight / 2 - 0.55 * 16;
    const sx = enters;
    const sy = ((30 - 76) * 0.9 + 21) * k - restY;
    play.style.opacity = '';
    if (sounding()) tone({ freq: 240, to: 720, dur: 0.16, type: 'triangle', gain: 0.12 });
    act('hop');
    tell('Vee spits the play button out, into the middle.');
    if (!still) {
      await play.animate([
        { transform: `translate(${sx}px, ${sy}px) scale(0.35)`, opacity: 0, easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' },
        { transform: `translate(${sx * 0.5}px, ${sy - 26 * k}px) scale(1) rotate(200deg)`, opacity: 1, offset: 0.5, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' },
        { transform: 'translate(0, 0) scale(1) rotate(360deg)', opacity: 1 },
      ], { duration: 680 }).finished.catch(gone);
    }
    again(play, 'landed');
    play.disabled = false; // (it is a play button, on the ground: whoever is quick may press what shows of it)
    if (sounding()) tone({ freq: 180, to: 120, dur: 0.12, type: 'sine', gain: 0.14 });
    flap.classList.remove('open');
    vee.classList.remove('open');
    look(2, 1.2); // it looks at what it has done
    await rest(650);
    look(0, 0); // and at you
    feel('upset'); // and it is not having it
    await rest(550);
    // and it proceeds to block it, out of protest
    art.classList.add('stepping');
    const second = pos.x;
    for (let i = 1; i <= (still ? 1 : 2); i += 1) {
      act('dash');
      place(second + (home.x - second) * (i / (still ? 1 : 2)), 0);
      await rest(STEP_MS + 40);
    }
    art.classList.remove('stepping');
    guard();
    again(body, 'plant'); // it plants itself there
    voice.sing(NO_NO);
    tell('Vee gets in front of it, and stays there, in protest.');
    await rest(900);
  }
  // --- Stamp, and its dialogue box ---------------------------------------------------------
  const sounding = () => Boolean(audio()) && !isMuted();
  let talk = 0; // (a new line ends the one being typed)
  let typing = null; // the line being typed out, if one is
  let steps = null; // the steps of installing, while Stamp is saying them
  let step = 0;
  const once = (name) => {
    stamp.classList.remove('nod', 'shake');
    void stamp.getBoundingClientRect();
    stamp.classList.add(name);
  };
  // Stamp says a line: typed out a letter at a time, a bell to a word; then the box waits.
  async function says(line) {
    const mine = ++talk;
    const me = { skip: false };
    typing = me;
    box.hidden = false;
    box.classList.remove('waiting');
    sub.innerHTML = `<span class="sr-only">Stamp: </span>${[...line].map((letter) => `<span class="ch">${letter === ' ' ? ' ' : letter.replace(/[&<>]/g, '')}</span>`).join('')}`;
    const letters = [...sub.querySelectorAll('.ch')];
    once('nod');
    let word = 0;
    for (const [i, letter] of letters.entries()) {
      if (mine !== talk) return false;
      if (me.skip) break;
      letter.classList.add('on');
      if ((i === 0 || line[i - 1] === ' ') && sounding()) tone({ freq: BELLS[word++ % BELLS.length], dur: 0.2, type: 'sine', gain: 0.08 });
      if (letter.textContent !== ' ') await rest(38);
    }
    if (mine !== talk) return false;
    letters.forEach((letter) => letter.classList.add('on'));
    typing = null;
    return true;
  }
  // The asking: the question, the two reasons, and the question again, which stays.
  async function stampAsks() {
    const lines = [...LINES, LINES[0]];
    for (const [i, line] of lines.entries()) {
      if (steps) return;
      if (!await says(line)) return;
      if (i < lines.length - 1) await rest(1700);
      if (steps || typing) return; // (pressed meanwhile: Stamp is saying something else)
    }
    box.classList.add('waiting'); // the question stays, and a press is the yes
  }
  // A press on the box, or on Stamp.
  function press() {
    if (typing) { typing.skip = true; return; } // (the rest of the line at once)
    if (!box.classList.contains('waiting')) return; // (Stamp has not asked yet, or is between lines: there is nothing to say yes to)
    if (steps) {
      step += 1;
      const waits = () => box.classList.add('waiting');
      if (step < steps.length) says(steps[step]).then((said) => said && waits()).catch(gone);
      else { steps = null; says(LINES[0]).then((said) => said && waits()).catch(gone); }
      return;
    }
    const state = window.installState?.();
    if (state === 'ready') { window.requestInstall?.(); return; }
    const list = state === 'guide' ? window.installSteps?.() ?? [] : [];
    if (!list.length) { once('shake'); return; } // (nothing to install it with, from this browser)
    steps = list;
    step = 0;
    says(steps[0]).then((said) => said && box.classList.add('waiting')).catch(gone);
  }
  stamp.addEventListener('click', press);
  box.addEventListener('click', press);

  // --- Vee, dragged out of the way, and hurrying back ---------------------------------------
  let grab = null;
  let turn = 0; // (a new hold on Vee ends the way back it was on)
  async function hurryBack() {
    const mine = ++turn;
    if (art.classList.contains('thrown')) await wait(still ? 0 : LANDS); // (still in the air from a swipe)
    if (mine !== turn) return;
    const from = { ...pos };
    // (She hurries, and an envelope's hurry is a lot of small hops: about a second from where a press sends her,
    // which is what one hand needs to get to the button. She sets off at once all the same.)
    const stride = Math.max(40, art.getBoundingClientRect().width * 0.19);
    const steps = still ? 1 : Math.max(1, Math.ceil(Math.hypot(from.x - home.x, from.y) / stride));
    art.classList.remove('thrown');
    art.classList.add('stepping');
    for (let i = 1; i <= steps; i += 1) {
      if (mine !== turn) return;
      act('dash');
      place(home.x + (from.x - home.x) * (1 - i / steps), from.y * (1 - i / steps));
      eyeTheButton();
      await wait(still ? 0 : STEP_MS);
      clear();
    }
    if (mine !== turn) return;
    art.classList.remove('stepping');
    feel('upset'); // (still protesting)
    look(0, 0);
    again(body, 'plant');
    voice.sing(NO_NO);
    clear();
    tell('Vee hurries back, in front of the play button.');
  }
  hold.addEventListener('pointerdown', (event) => {
    if (main.dataset.beat !== 'guard' || grab) return;
    event.preventDefault();
    grab = { id: event.pointerId, x: event.clientX, y: event.clientY, px: pos.x, py: pos.y, vx: 0, vy: 0, at: event.timeStamp, lx: event.clientX, ly: event.clientY, moved: false };
    try { hold.setPointerCapture(event.pointerId); } catch { /* a finger that has already gone */ }
    turn += 1;
    art.classList.remove('thrown', 'stepping');
    art.classList.add('held');
    feel('upset');
    act('wiggle');
    voice.sing(OOPS);
  });
  hold.addEventListener('pointermove', (event) => {
    if (!grab || event.pointerId !== grab.id) return;
    const took = Math.max(1, event.timeStamp - grab.at);
    grab.vx += ((event.clientX - grab.lx) / took - grab.vx) * 0.4;
    grab.vy += ((event.clientY - grab.ly) / took - grab.vy) * 0.4;
    Object.assign(grab, { at: event.timeStamp, lx: event.clientX, ly: event.clientY });
    if (Math.hypot(event.clientX - grab.x, event.clientY - grab.y) > 6) grab.moved = true;
    place(grab.px + event.clientX - grab.x, grab.py + event.clientY - grab.y);
    tilt(Math.max(-14, Math.min(14, grab.vx * 16)));
    eyeTheButton();
    // held away from the button, it strains back towards it
    const far = Math.hypot(pos.x, pos.y) || 1;
    art.style.setProperty('--pull-x', `${((-pos.x / far) * 5).toFixed(1)}%`);
    art.style.setProperty('--pull-y', `${((-pos.y / far) * 4).toFixed(1)}%`);
    art.classList.toggle('strain', far > 40);
    if (clear()) tell('Vee is out of the way of the play button, and does not like it.');
  });
  const letGo = (event) => {
    if (!grab || event.pointerId !== grab.id) return;
    const held = grab;
    grab = null;
    art.classList.remove('held', 'strain');
    tilt(0);
    if (!held.moved) {
      // A tap on Vee: she bounces away from the finger, to the other side of it, clear of the button (the owner, 29
      // November 2026: "make it so that tapping Vee causes her to bounce away"). And then hurries back, as ever.
      const on = paper.getBoundingClientRect();
      const away = held.x < on.left + on.width / 2 ? 1 : -1;
      if (!still) art.classList.add('thrown');
      act('hop');
      place(pos.x + away * art.getBoundingClientRect().width * 0.8, 0);
      tell('Vee bounces away from the tap, clear of the play button.');
    }
    const speed = Math.hypot(held.vx, held.vy);
    if (held.moved && speed > 0.25 && event.timeStamp - held.at < 90) {
      // a swipe: it carries on the way it was sent, and far enough to be out of the way
      const size = art.getBoundingClientRect().width;
      const sent = { x: pos.x + held.vx * 220, y: pos.y + held.vy * 220 };
      const reach = Math.hypot(sent.x, sent.y) || 1;
      const least = size * 0.74;
      const more = reach < least ? least / reach : 1;
      if (!still) art.classList.add('thrown');
      place(sent.x * more, sent.y * more);
    }
    eyeTheButton();
    clear();
    hurryBack().catch(gone);
  };
  hold.addEventListener('pointerup', letGo);
  hold.addEventListener('pointercancel', letGo);
  life.on(window, 'resize', () => { place(pos.x, pos.y); clear(); });

  // A finger that is on Vee's paper does not press the button, wherever Vee is on its way to (a key is not a finger).
  play.addEventListener('click', (event) => {
    if (play.disabled) return;
    const on = paper.getBoundingClientRect();
    if (event.detail !== 0 && event.clientX >= on.left && event.clientX <= on.right && event.clientY >= on.top && event.clientY <= on.bottom) {
      act('wiggle');
      voice.sing(NO_NO);
      return;
    }
    go(BEGINNING);
  });

  // The script is for where the app is not installed. Installed, this is not the way in: on to the chapter.
  if (window.installState?.() === 'installed') { go(BEGINNING, { replace: true, quiet: true }); return; }

  clear();
  (async () => {
    if (at === 'guard') { play.classList.add('landed'); feel('upset'); guard(); } else await spit();
    await stampAsks();
  })().catch(gone);
}
