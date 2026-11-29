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
//   Stamp, small, is in the bottom right corner, from the start, and asks for
//   the app to be installed: to please Vee, and for the whole of the screen.
//   Stamp speaks English, so this is said in words, in a dialogue box of
//   Stamp's own: its name on a tab, the words typed out, and a mark when it
//   waits for a press. Pressing the box, or Stamp, is the yes: the browser's
//   own prompt where it has one, and otherwise Stamp says the steps, one to a
//   press (the app's own words for them: app.js, installSteps).
//
//   A tap on Vee makes her bounce away, to one side (the owner, in
//   conversation, 29 November 2026). Vee can also be dragged, or swiped, out of the way. It minds: it is upset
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
  const box = $('launch-box');
  const said = $('launch-said');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flap = $('launch-flap');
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
    flap.style.setProperty('--dx', `${pos.x.toFixed(1)}px`);
    art.style.setProperty('--dx', `${pos.x.toFixed(1)}px`);
    art.style.setProperty('--dy', `${pos.y.toFixed(1)}px`);
    art.classList.toggle('aloft', Math.abs(pos.y) > 24); // (its shadow is on the ground, and nowhere else)
  }
  const tilt = (deg) => art.style.setProperty('--tilt', `${deg.toFixed(1)}deg`);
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
  // How Vee picks the button up. Vee has no hands, so this is a creative
  // question, and the owner asked for candidates (a note on the first cut, 29
  // November 2026: "build candidates for what Vee might look like actually
  // picking up the play button"). One is chosen in the address
  // (/?launch&pick=flap); until the owner chooses, it is `flap`.
  //   flap     Vee opens its flap and stands the button in itself, like a
  //            letter half out of its envelope; then lets it drop out.
  //   corners  two corners of its paper fold up and forward, and it lifts
  //            the button pinched between them.
  //   head     it gets under the button and balances it on its top edge.
  //   spit     (the owner's) Vee comes in with the button inside it, and
  //            spits it out into the middle: spit(), below.
  //   seal     wax is sticky: it leans on the button, and comes up with it
  //            stuck to its seal, over its eyes; and shakes it off.
  const ears = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  ears.setAttribute('class', 'ears');
  ears.innerHTML = '<rect class="ear l" x="58" y="12" width="9" height="24" rx="4"/><rect class="ear r" x="113" y="12" width="9" height="24" rx="4"/>';
  vee.querySelector('.bob > g').append(ears);
  // Where the button goes, by a place in Vee's own drawing (its paper is 60 to 120 across, 32 to 74 down).
  const carry = (y, { x = 0, turn = 0, ms = 600 } = {}) => {
    const k = art.getBoundingClientRect().width / 64;
    const home = play.offsetHeight / 2 + 0.55 * 16 - 0.36 * 52 * k; // (as --rest in launch.css, turned about: from where it rests to Vee's middle)
    play.style.setProperty('--b-ms', `${still ? 0 : ms}ms`);
    play.style.setProperty('--bx', `${(x * 0.9 * k).toFixed(1)}px`);
    play.style.setProperty('--by', `${(y === null ? 0 : ((y - 76) * 0.9 + 21) * k + home).toFixed(1)}px`);
    play.style.setProperty('--br', `${turn}deg`);
  };
  const again = (element, name) => {
    element.classList.remove(name);
    void element.getBoundingClientRect();
    element.classList.add(name);
  };
  const radius = () => play.offsetHeight / 2 / (art.getBoundingClientRect().width / 64) / 0.9; // the button's, in Vee's units
  const PICKS = {
    async flap() {
      vee.classList.add('open');
      flap.classList.add('open'); // its flap, up
      await rest(420);
      carry(32 - radius() * 0.25, { ms: 520 }); // the button, up inside it, half out of the top
      look(0, -2.6);
      await rest(700);
      feel('glad');
      act('hop');
      await rest(1500);
      feel('calm');
      carry(null, { ms: 380 }); // let go of: down through it, and out
      await rest(330);
      flap.classList.remove('open');
      vee.classList.remove('open');
    },
    async corners() {
      ears.classList.add('up', 'wide'); // two corners, up
      await rest(360);
      carry(32 - radius() + 2, { ms: 560 }); // the button comes up between them
      look(0, -2.6);
      await rest(480);
      ears.classList.remove('wide'); // and they close on it
      await rest(300);
      carry(18 - radius() * 0.2, { ms: 520 }); // lifted
      feel('glad');
      await rest(1500);
      feel('calm');
      carry(32 - radius() + 2, { ms: 420 });
      await rest(380);
      ears.classList.add('wide'); // let go
      await rest(160);
      carry(null, { ms: 380 });
      await rest(300);
      ears.classList.remove('up', 'wide');
    },
    async head() {
      again(body, 'plant'); // down, to get under it
      await rest(300);
      carry(32 - radius() + 1.5, { ms: 560 });
      look(0, -2.6);
      await rest(620);
      again(art, 'balance'); // and it has to be kept there
      again(play, 'balance');
      await rest(still ? 600 : 1560);
      art.classList.remove('balance');
      play.classList.remove('balance');
      carry(null, { ms: 420 }); // tipped off, behind
      await rest(360);
    },
    async seal() {
      again(body, 'plant'); // it leans on the button
      await rest(300);
      play.classList.add('front');
      carry(54.5 + radius() * 0.1, { ms: 0 }); // and comes up with it on its seal, over its eyes
      await rest(520);
      again(art, 'blind'); // it cannot see
      again(play, 'blind');
      voice.sing(OOPS);
      await rest(still ? 500 : 1150);
      art.classList.remove('blind');
      play.classList.remove('blind');
      carry(null, { ms: 420 }); // shaken off: down, in front of it
      await rest(520);
      act('hop'); // and it gets back in front
      await rest(260);
      play.classList.remove('front');
      await rest(240);
    },
  };
  // The owner's own (in conversation, 29 November 2026): "What if Vee enters not quite center, spits out the play
  // button to the center so it's still slightly visible from the side and then gets in front of it". Nothing is
  // picked up: Vee comes in with the button inside it.
  const asked = new URLSearchParams(location.search).get('pick');
  async function spit() {
    const k = art.getBoundingClientRect().width / 64;
    const width = main.getBoundingClientRect().width;
    const enters = -(27 * k - play.offsetWidth * 0.12); // not quite the middle: far enough to the left of it that most of the button, spat into the middle, shows beside it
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
    if (sounding()) tone({ freq: 180, to: 120, dur: 0.12, type: 'sine', gain: 0.14 });
    flap.classList.remove('open');
    vee.classList.remove('open');
    feel('glad');
    look(2, 1.2);
    await rest(1100);
    // and it gets in front of it
    feel('calm');
    art.classList.add('stepping');
    const second = pos.x;
    for (let i = 1; i <= (still ? 1 : 2); i += 1) {
      act('dash');
      place(second + (home.x - second) * (i / (still ? 1 : 2)), 0);
      await rest(STEP_MS + 40);
    }
    art.classList.remove('stepping');
    guard();
    act('wiggle');
    voice.sing(NO_NO);
    tell('Vee gets in front of it.');
    await rest(900);
  }
  const pick = PICKS[asked] ?? PICKS.flap;
  async function pickUp() {
    if (asked === 'spit') { await spit(); return; }
    tell('Vee is standing in front of the play button.');
    await rest(1300);
    look(0, 1.6);
    voice.sing(ASK);
    await rest(800);
    main.dataset.beat = 'held';
    tell('Vee picks the play button up.');
    await pick();
    look(0, 1.6);
    again(play, 'landed'); // back down, with a little squash
    await rest(380);
    guard();
    act('wiggle');
    voice.sing(NO_NO);
    tell('Vee puts it back down, and stands in front of it.');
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
    const stride = Math.max(60, art.getBoundingClientRect().width * 0.34);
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
  vee.addEventListener('pointerup', letGo);
  vee.addEventListener('pointercancel', letGo);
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
    if (at === 'guard') { play.classList.add('landed'); guard(); } else await pickUp();
    await stampAsks();
  })().catch(gone);
}
