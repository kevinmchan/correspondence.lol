// A fingertip of light, that shows the hand what to do next.
//
// Nothing is said in words where Penny is. What a hand can do is shown, the
// way scene two already shows a slow line (penny/slow.js): a fingertip of
// light comes to the thing and does it. It does it the way a finger would:
// one press for a tap, two quick presses for a double tap, a slide across
// what a slide is for. Each press leaves a ring as it lifts, one ring a press,
// so a double tap is two rings close together, plainly not one.
//
// It is only shown to someone caught waiting (user testing, 29 November 2026:
// at the end of every beat that waited on a hand, people did not know what to
// do), never to someone already doing something: any touch or key sends it
// away at once, and it only comes back after a while left alone again. It
// presses nothing itself and cannot be pressed (`pointer-events: none`).
//
// beckon(life, { after, every, times, when, act }) waits until `when()` has
// been true for `after` ms with nothing touched, then calls `act(tip)`, and
// again every `every` ms left alone, `times` times at most. (`act` returns
// false when it found nothing to show after all.) `poke(ms)` has it come sooner, as when a tap has just missed what a
// double tap was wanted for.

const PRESS = 110; // ms a press is held
const BETWEEN = 120; // ms between the two presses of a double tap

export function fingertip(life) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tip = document.createElement('i');
  tip.className = 'penny-tip';
  tip.setAttribute('aria-hidden', 'true');
  document.body.append(tip);
  life.onEnd(() => tip.remove());
  let run = 0;
  const rest = (ms) => new Promise((done) => life.setTimeout(done, ms));
  const centre = (target) => {
    const box = target.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  };
  const place = (x, y, ms) => {
    tip.style.transitionDuration = `${still ? 0 : ms}ms`;
    tip.style.translate = `${x}px ${y}px`;
  };
  function ring(x, y, kind = '') {
    const wave = document.createElement('i');
    wave.className = `penny-tip-ring ${kind}`;
    wave.setAttribute('aria-hidden', 'true');
    wave.style.translate = `${x}px ${y}px`;
    document.body.append(wave);
    life.setTimeout(() => wave.remove(), 900);
  }
  // In from a little below and to the side, where a hand would come from.
  async function arrive(target, mine) {
    const [x, y] = centre(target);
    if (!tip.classList.contains('on')) {
      place(x + 26, y + 58, 0);
      void tip.getBoundingClientRect();
      tip.classList.add('on');
    }
    place(x, y, 650);
    await rest(still ? 250 : 700);
    return mine === run;
  }
  async function press(x, y, kind, mine) {
    tip.classList.add('down');
    await rest(PRESS);
    tip.classList.remove('down');
    if (mine !== run) return false;
    ring(x, y, kind);
    return true;
  }

  return {
    // Taps `target` `times` times (2: a double tap). `onPress(i)` is told of each.
    async tap(target, times = 1, onPress = () => {}) {
      const mine = ++run;
      if (!(await arrive(target, mine))) return false;
      const [x, y] = centre(target);
      for (let i = 0; i < times; i++) {
        if (i) await rest(BETWEEN);
        if (mine !== run) return false;
        onPress(i);
        if (!(await press(x, y, times > 1 ? 'twice' : '', mine))) return false;
      }
      await rest(700);
      if (mine === run) tip.classList.remove('on');
      return mine === run;
    },
    // Down on the first of `targets`, along the rest, and up. `onOver(target)` is told of each it crosses.
    async slide(targets, onOver = () => {}) {
      const mine = ++run;
      if (!targets.length || !(await arrive(targets[0], mine))) return false;
      tip.classList.add('down');
      onOver(targets[0]);
      for (const target of targets.slice(1)) {
        place(...centre(target), 420);
        await rest(still ? 300 : 440);
        if (mine !== run) return false;
        onOver(target);
      }
      await rest(160);
      tip.classList.remove('down');
      await rest(700);
      if (mine === run) tip.classList.remove('on');
      return mine === run;
    },
    hide() {
      run += 1;
      tip.classList.remove('on', 'down');
    },
    get showing() {
      return tip.classList.contains('on');
    },
  };
}

export function beckon(life, { after = 4000, every = 9000, times = 4, when = () => true, act }) {
  const tip = fingertip(life);
  let quiet = 0; // ms since anything was touched
  let due = after;
  let shown = 0;
  let acting = false;
  const woken = () => {
    quiet = 0;
    due = shown ? every : after;
    if (tip.showing || acting) tip.hide();
  };
  for (const type of ['pointerdown', 'pointerup', 'keydown']) life.on(window, type, woken, true);
  const TICK = 250;
  life.setInterval(async () => {
    if (acting || document.visibilityState !== 'visible') return;
    if (!when()) {
      quiet = 0; // (counted from when there is something to show, not from before)
      return;
    }
    quiet += TICK;
    if (quiet < due || shown >= times) return;
    acting = true;
    try {
      const did = await act(tip);
      if (did !== false) shown += 1;
    } catch (error) {
      console.error(error);
    }
    acting = false;
    quiet = 0;
    due = every;
  }, TICK);
  return {
    // come sooner than it would have: in `ms`, whatever was waited already
    poke(ms = 1200) {
      if (shown >= times) return;
      quiet = Math.max(0, due - ms);
    },
    // forget how many times it has been shown (a new place, a new thing to show)
    again(ms = after) {
      shown = 0;
      quiet = 0;
      due = ms;
      tip.hide();
    },
    hide: () => tip.hide(),
  };
}
