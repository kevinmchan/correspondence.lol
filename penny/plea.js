// Marcus Pell asks you to let the app leave you alone (the owner, 30 November
// 2026: push people towards notifications "to incentivize either no usage or
// usage with the intended experience"; "Make the friction cute"; "dark comedy
// technology anthropology energy"; a no is kept; "the size of the plea /
// attempts by the character to get in the way of the user should increase
// with subsequent attempts. It should be a kind of Easter egg for folks who
// come back without actually doing as instructed.").
//
// The joke is his, and he means it: a ping is how you stop checking. Before
// the app is installed he asks for that first (on an iPhone nothing can ping
// until it is); once it is, he asks for the bell.
//
// One plea a visit, never in the middle of a game, and a no is kept for the
// rest of the visit. What grows is how far he comes in, counted in visits
// that went by without it being done (kept on the device):
//
//   1  He peeks in from the edge, small, once the game is over.
//   2  He leans in further, with his ring light, once the game is over.
//   3  He is at the table before the game, in the way, and has to be waved off.
//   4+ The whole ladder, extended across the screen, before the game: an
//      intervention. Waved off, he retracts, and signs off.
//
// Done (installed, then the bell allowed), or once the browser has said no to
// the bell for good, he asks nothing more.

import { body } from './marcus.js';
import { enablePush, pushState } from '/shared/push.js';

const KEY = 'plea:marcus:v1'; // { visits: how many visits he has asked in, without it being done }
const SEEN = 'plea:marcus:visit'; // (in the session: this visit has been counted, and whether it is over)

const load = (store, key) => { try { return JSON.parse(store.getItem(key)); } catch { return null; } };
const save = (store, key, value) => { try { store.setItem(key, JSON.stringify(value)); } catch { /* it asks again */ } };

// What he would ask for here, if anything: 'install', 'bell' or null.
export function wants() {
  const install = typeof window.installState === 'function' ? window.installState() : 'none';
  if (install === 'ready' || install === 'guide') return 'install';
  return pushState() === 'default' ? 'bell' : null;
}

// How far in he comes this visit (1 to 4), or 0 when he has nothing to ask or this visit's plea is over.
export function level() {
  if (!wants()) return 0;
  const visit = load(sessionStorage, SEEN);
  if (visit?.over) return 0;
  const kept = load(localStorage, KEY) ?? { visits: 0 };
  if (!visit) {
    kept.visits += 1;
    save(localStorage, KEY, kept);
    save(sessionStorage, SEEN, { over: false });
  }
  return Math.max(1, Math.min(4, kept.visits));
}

// What he says, at each level, for each ask. A few words at a time, as in his reel.
const LINES = {
  install: [
    ['psst.', 'keep this?'],
    ['put me on your home screen.', 'then i can ping you.', 'then you can stop checking.'],
    ['you came back.', 'by hand.', 'how artisanal.'],
    ['this is an intervention.', 'install me', 'and never open me again.', '(open me again)'],
  ],
  bell: [
    ['psst.', 'want a ping?'],
    ['one ping when it’s yours.', 'and you can stop checking.'],
    ['you came back.', 'unprompted.', 'so analog.'],
    ['this is an intervention.', 'let me ping you', 'so you never have to come back.', '(come back though)'],
  ],
};
const YES = { install: 'Keep it', bell: 'Ping me' };
const NO = ['Nah', 'Not now', 'Let me play', 'I’m fine'];
const BYE = { yes: 'love that for you.', no: 'sending only love fam' };

// Put him on `main` at `at` (1 to 4). `pal` is Penny's handle, who has feelings about him.
// Resolves when he has gone: { said: 'yes' | 'no' }.
export function plead(life, { main, at, pal }) {
  const ask = wants();
  if (!ask || !at) return Promise.resolve(null);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rest = (ms) => new Promise((done) => life.setTimeout(done, still ? Math.min(ms, 60) : ms));
  const lines = LINES[ask][at - 1];

  const plea = document.createElement('section');
  plea.className = `plea plea-${at} plea-${ask}`;
  plea.setAttribute('role', 'dialog');
  plea.setAttribute('aria-label', 'Marcus Pell asks');
  plea.innerHTML = `
    <div class="plea-marcus" aria-hidden="true">
      <i class="plea-light"></i>
      <svg viewBox="100 170 160 470" preserveAspectRatio="xMidYMin meet"><g transform="translate(0 -64)">${body({ named: false })}</g></svg>
    </div>
    <div class="plea-said">${lines.map((line, i) => `<p style="--i: ${i}">${line}</p>`).join('')}</div>
    <div class="plea-row">
      <button type="button" class="plea-no">${NO[at - 1]}</button>
      <button type="button" class="plea-yes">${ask === 'install'
        ? '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/></svg>'}<span>${YES[ask]}</span></button>
    </div>`;
  main.append(plea);
  life.onEnd(() => plea.remove());
  void plea.getBoundingClientRect();
  plea.classList.add('in');
  pal?.mood(at >= 3 ? 'unsure' : 'curious').look(plea);
  life.setTimeout(() => pal?.settle('peek'), still ? 0 : 950); // once he is in: out of the way of what he offers
  // From the third visit he is in the way: the table waits behind him until he is waved off.
  const behind = at >= 3 ? [...main.children].filter((one) => one !== plea && !one.matches('.penny-back')) : [];
  behind.forEach((one) => { one.inert = true; });

  return new Promise((done) => {
    let over = false;
    async function leave(said) {
      if (over) return;
      over = true;
      if (said === 'yes') localStorage.removeItem(KEY);
      save(sessionStorage, SEEN, { over: true }); // one plea a visit, whatever came of it
      plea.querySelector('.plea-said').innerHTML = `<p class="bye">${BYE[said]}</p>`;
      plea.querySelector('.plea-row').remove();
      plea.classList.add('leaving');
      behind.forEach((one) => { one.inert = false; });
      pal?.mood(said === 'yes' ? 'glad' : 'calm').look(null);
      await rest(1500);
      plea.classList.remove('in');
      await rest(700);
      plea.remove();
      done({ said });
    }
    plea.querySelector('.plea-no').addEventListener('click', () => leave('no'));
    plea.querySelector('.plea-yes').addEventListener('click', async () => {
      if (ask === 'install') {
        window.requestInstall?.();
        leave('yes');
        return;
      }
      try { await enablePush(); } catch { /* the server could not be told: it is, when a room is next opened (room/room.js) */ }
      leave(pushState() === 'granted' ? 'yes' : 'no');
    });
    life.on(window, 'keydown', (event) => { if (event.key === 'Escape') leave('no'); });
    plea.querySelector(at >= 3 ? '.plea-no' : '.plea-yes').focus({ preventScroll: true });
  });
}
