// Passing notes (/?pass): a note given is a note got. No words.
//
// A round table, seen from above, and six round it: you at the foot, and
// five others. Everyone holds a folded note sealed in the colour of whom it
// is for, and nobody holds their own (the rules are in penny/passing.js).
// Nobody's hands are free, so nothing moves until you pass yours on: tap
// someone, and your note goes to them as theirs comes to you. A note that
// reaches whom it is for is opened, and whoever opens it lights up and hums
// a note of their own.
//
// Partway round, your own note comes back to you, sealed with a heart, while
// some round the table still wait. The only way on is to give it away. It
// comes home at the end, once everyone else has theirs, and the table hums
// its notes back to you, one by one, before yours opens.
//
// Nothing is timed or counted. Penny watches from the edge, glad at every
// note opened, unsure when yours goes, and thrilled when it comes back.
// Whoever is caught waiting is shown a hand passing a note, by the fingertip
// of light (penny/tip.js).

import { audio, isMuted, noise, tone } from '/postmarks/sound.js';
import { claim as callPal } from './pal.js';
import { ASK, LET_GO, TRILL, YES, hasDot } from './penny.js';
import { D5, E5, G5, A5, C6 } from './notes.js';
import { YOU, SEATS, canPass, deal, isDone, next, pass } from './passing.js';
import { beckon } from './tip.js';
import { level, plead } from './plea.js';

// The five others: their colours, the names screen readers know them by, and the note each hums.
const OTHERS = [
  null,
  { name: 'Coral', colour: '#f08a76', pitch: D5 },
  { name: 'Marigold', colour: '#f8d95a', pitch: E5 },
  { name: 'Leaf', colour: '#7cc46a', pitch: G5 },
  { name: 'Sky', colour: '#9ad3f7', pitch: A5 },
  { name: 'Orchid', colour: '#f3b3e6', pitch: C6 },
];
const HEART = '#c8442e'; // the seal of your own note: Penny's red
// Where each sits round the table, in degrees from the right, going down: you at the foot.
const ANGLES = [90, 150, 210, 270, 330, 30];
const FLIGHT = 820; // ms a note takes across the table

const NOTE = `<svg class="pass-paper" viewBox="0 0 32 24" aria-hidden="true">
  <g class="folded"><rect x="1.5" y="2" width="29" height="20" rx="2.5"/><path d="M2.5 3.5 16 13.5 29.5 3.5"/><circle class="seal" cx="16" cy="13.5" r="3.6"/><path class="heart" d="M16 16.6c-2.6-1.7-3.9-3-3.9-4.4a1.9 1.9 0 0 1 3.9-.6 1.9 1.9 0 0 1 3.9.6c0 1.4-1.3 2.7-3.9 4.4z"/></g>
  <g class="unfolded"><rect x="3" y="-2" width="26" height="26" rx="2"/><path d="M8 5h16M8 10h13M8 15h15"/><path class="heart" d="M16 21.8c-2-1.3-3-2.3-3-3.4a1.5 1.5 0 0 1 3-.5 1.5 1.5 0 0 1 3 .5c0 1.1-1 2.1-3 3.4z"/></g>
</svg>`;
const FACE = `<svg class="pass-face" viewBox="0 0 40 40" aria-hidden="true">
  <circle class="halo" cx="20" cy="20" r="19.5"/><circle class="body" cx="20" cy="20" r="16"/>
  <g class="waiting"><circle cx="14.5" cy="19" r="1.7"/><circle cx="25.5" cy="19" r="1.7"/></g>
  <g class="glad"><path d="M12 19.5q2.5-3 5 0M23 19.5q2.5-3 5 0"/><circle class="cheek" cx="11.5" cy="24" r="2.2"/><circle class="cheek" cx="28.5" cy="24" r="2.2"/></g>
</svg>`;

export function mount(root, life) {
  document.title = 'Passing notes · correspondence.lol';
  const main = root.querySelector('.pass');
  const ring = root.querySelector('.pass-ring');
  const said = root.querySelector('#pass-said');
  const againButton = root.querySelector('#pass-again');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rest = (ms) => new Promise((done) => life.setTimeout(done, ms));
  const params = new URLSearchParams(location.search);

  // Penny, at the edge beside your place, looking up at the table with you.
  const pal = callPal(life, { x: 0.8, height: 'peek', mood: 'hopeful', dot: hasDot() });
  life.setTimeout(() => pal.settle('peek'), 400);

  const sound = () => (audio() && !isMuted() ? audio() : null);
  const rustle = () => { if (sound()) noise({ dur: 0.3, from: 1500, to: 3400, q: 0.9, gain: 0.05 }); };
  const hum = (pitch, at = 0, dur = 0.9) => { if (sound()) tone({ at, freq: pitch * 0.995, to: pitch, dur, type: 'triangle', gain: 0.07, attack: 0.08 }); };

  // --- The table ---------------------------------------------------------------
  let table = null;
  let busy = false;
  const seats = [];
  for (let seat = 0; seat < SEATS; seat++) {
    const element = document.createElement(seat === YOU ? 'div' : 'button');
    element.className = `pass-seat${seat === YOU ? ' you' : ''}`;
    element.style.setProperty('--a', `${ANGLES[seat]}deg`);
    element.dataset.seat = seat;
    if (seat === YOU) element.setAttribute('role', 'img');
    else {
      element.type = 'button';
      element.style.setProperty('--colour', OTHERS[seat].colour);
      element.innerHTML = FACE;
      element.addEventListener('click', () => give(seat));
    }
    const note = document.createElement('span');
    note.className = 'pass-note';
    note.innerHTML = NOTE;
    element.append(note);
    ring.append(element);
    seats.push({ element, note });
  }
  const sealOf = (to) => (to === YOU ? HEART : OTHERS[to].colour);

  function draw() {
    for (let seat = 0; seat < SEATS; seat++) {
      const { element, note } = seats[seat];
      const to = table.holds[seat];
      const open = table.open[seat];
      note.style.setProperty('--seal', sealOf(to));
      note.dataset.to = to; // (whom it is for: for the checks)
      note.classList.toggle('mine', to === YOU);
      element.classList.toggle('open', open);
      if (seat === YOU) {
        element.setAttribute('aria-label', open ? 'Your note, opened' : to === YOU ? 'Your own note, back with you' : `Your note, for ${OTHERS[to].name}`);
      } else {
        element.setAttribute('aria-label', open ? `${OTHERS[seat].name}, reading theirs` : `${OTHERS[seat].name}, holding a note for ${to === YOU ? 'you' : OTHERS[to].name}`);
      }
    }
    main.classList.toggle('done', isDone(table));
    againButton.hidden = !isDone(table);
  }

  // A note across the table, from where `from` was to where it is now drawn.
  function fly(note, from, lift) {
    if (still) return Promise.resolve();
    const to = note.getBoundingClientRect();
    const dx = from.left - to.left;
    const dy = from.top - to.top;
    const flight = note.animate([
      { transform: `translate(${dx}px, ${dy}px)`, zIndex: 3 },
      { transform: `translate(${dx / 2}px, ${dy / 2 - lift}px) scale(1.25) rotate(${lift > 0 ? 8 : -8}deg)`, zIndex: 3, offset: 0.5 },
      { transform: 'none', zIndex: 3 },
    ], { duration: FLIGHT, easing: 'cubic-bezier(0.45, 0, 0.35, 1)' });
    return flight.finished.catch(() => {});
  }

  async function give(seat) {
    if (busy || !table) return;
    const them = seats[seat];
    if (!canPass(table, seat)) {
      // theirs is opened, and kept: they only hum it again
      hum(OTHERS[seat].pitch, 0, 0.5);
      again(them.element, 'nod');
      return;
    }
    busy = true;
    main.classList.add('passing');
    const mine = seats[YOU];
    const fromMine = mine.note.getBoundingClientRect();
    const fromTheirs = them.note.getBoundingClientRect();
    const result = pass(table, seat);
    const own = result.gave === YOU; // your own note, given away
    rustle();
    pal.look(them.element);
    if (own) pal.mood('unsure').sing(LET_GO, 0.7);
    draw();
    them.element.classList.remove('open'); // (opened once it has landed)
    mine.element.classList.remove('open');
    await Promise.all([fly(them.note, fromMine, 34), fly(mine.note, fromTheirs, -34)]);
    if (life.over) return;
    draw();
    const name = OTHERS[seat].name;
    const got = result.got === YOU ? 'your own back' : `one for ${OTHERS[result.got].name}`;
    said.textContent = `You passed your note to ${name}, and got ${got}.${result.opened ? ` ${name} opened theirs.` : ''}`;

    if (result.opened) {
      hum(OTHERS[seat].pitch);
      again(them.element, 'lit');
      pal.mood('glad').sing(YES, 0.8);
      if (!own) pal.hearts(1);
    } else if (result.got === YOU) {
      // yours, back: while others still wait
      pal.mood('curious').look(mine.element).sing(ASK, 0.7);
    } else {
      pal.mood('hopeful');
    }
    if (result.done) await home();
    busy = false;
    main.classList.remove('passing');
  }

  // Everyone has theirs: the table hums its notes back to you, one by one, and then yours opens.
  async function home() {
    pal.mood('holding').look(seats[YOU].element);
    seats[YOU].element.classList.remove('open');
    await rest(still ? 200 : 700);
    for (let seat = 1; seat < SEATS && !life.over; seat++) {
      hum(OTHERS[seat].pitch, 0, 0.7);
      again(seats[seat].element, 'lit');
      await rest(still ? 120 : 420);
    }
    if (life.over) return;
    seats[YOU].element.classList.add('open');
    pal.mood('thrilled').sing(TRILL, 0.9);
    pal.hearts(3);
    said.textContent = 'Every note is opened. Yours too.';
    // Marcus Pell, on a first or second visit it went undone, asks once the game is over (penny/plea.js)
    if (pleading > 0 && pleading < 3) {
      const at = pleading;
      pleading = 0;
      life.setTimeout(() => plead(life, { main, at, pal }), still ? 200 : 1800);
    }
  }

  const again = (element, name) => {
    element.classList.remove(name);
    void element.getBoundingClientRect();
    element.classList.add(name);
  };

  function start() {
    // (?seed=n deals the same table every time: for the checks)
    let seed = Number(params.get('seed')) || 0;
    const random = seed ? () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; } : Math.random;
    table = deal(random);
    busy = false;
    said.textContent = '';
    draw();
    pal.mood('hopeful').look(ring);
  }
  againButton.addEventListener('click', () => { start(); seats[next(table)]?.element.focus(); });
  start();

  // ...and on a third visit or later, he is in the way before it begins.
  let pleading = level();
  if (pleading >= 3) {
    busy = true;
    life.setTimeout(async () => {
      await plead(life, { main, at: pleading, pal });
      pleading = 0;
      busy = false;
    }, still ? 100 : 900);
  }

  // Whoever is caught waiting is shown a note passed: a tap on whom yours is for.
  beckon(life, {
    after: 4000,
    every: 9000,
    times: 3,
    when: () => !busy && !isDone(table),
    act: (tip) => {
      const seat = next(table);
      if (seat == null || seat < 0) return false;
      pal.look(seats[seat].element);
      return tip.tap(seats[seat].element);
    },
  });
}
