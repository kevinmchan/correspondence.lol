// A lesson: something heard, and then made (/jam/?learn).
//
// One row of the music maker's board, eight steps across, played by one drum.
// Listen plays what there is to make, twice round, with a light going along
// the row in time; then the tiles are yours, and what you put down plays round
// and round as you go. Nobody teaches and nothing is named beforehand: when
// what is on the row is the lesson's own, its name is written, with a line or
// two saying what it is, and the beats are counted under its notes. What is
// to be made, and when it has been, is in jam/lessons.js.
//
// The sound is the music maker's own (jam/engine.js), without the chord it
// holds under a bar: there is one drum here, and nothing else to hear.

import { DECK, LAYERS, TEMPOS, createLoop, keyOf } from './engine.js';
import { LESSONS, NUDGES, STEPS, judge } from './lessons.js';

const TEMPO = 1; // which of the music maker's tempos: 100 beats a minute
const TWICE = 2; // how many times round Listen plays it

export function mount(root, life) {
  const $ = (id) => root.querySelector(`#${id}`);
  const el = { row: $('learn-row'), counts: $('learn-counts'), listen: $('learn-listen'), play: $('learn-play'), ask: $('learn-ask'), name: $('learn-name'), means: $('learn-means'), nudge: $('learn-nudge'), sound: $('learn-sound') };
  const lesson = LESSONS[0];
  document.title = 'A lesson · correspondence.lol';

  const DRUMS = LAYERS.findIndex((kind) => kind.name === 'Drums');
  const drum = LAYERS[DRUMS].notes.indexOf(lesson.sound);
  // A row of steps as the loop wants it: a part for every place on the deck, all but the drums' empty.
  const part = (steps) => DECK.map((_, index) => new Set(index === DRUMS ? steps.map((step) => keyOf(step, drum)) : []));
  const theirs = part(lesson.steps);
  const mine = part([]);
  const made = () => Array.from({ length: STEPS }, (_, step) => step).filter((step) => mine[DRUMS].has(keyOf(step, drum)));
  let playing = null; // 'theirs' while Listen plays, 'mine' while the row does, or null in silence
  let done = false;

  el.sound.textContent = lesson.sound;
  root.querySelector('.learn').style.setProperty('--c', LAYERS[DRUMS].colour);
  const pads = Array.from({ length: STEPS }, (_, step) => {
    const pad = document.createElement('button');
    pad.type = 'button';
    pad.className = 'pad';
    pad.dataset.step = step;
    el.row.append(pad);
    el.counts.append(document.createElement('span'));
    return pad;
  });

  const loop = createLoop(life, () => (playing ? { tempo: TEMPO, sets: playing === 'theirs' ? theirs : mine, bare: true } : null));

  function render() {
    pads.forEach((pad, step) => {
      const on = mine[DRUMS].has(keyOf(step, drum));
      pad.classList.toggle('on', on);
      pad.setAttribute('aria-pressed', String(on));
      pad.setAttribute('aria-label', `${lesson.sound}, step ${step + 1}${on ? ', on' : ''}`);
      pad.setAttribute('aria-disabled', String(done));
    });
    el.listen.setAttribute('aria-pressed', String(playing === 'theirs'));
    el.play.setAttribute('aria-pressed', String(playing === 'mine'));
    el.play.setAttribute('aria-label', playing === 'mine' ? 'Pause' : 'Play yours');
    el.play.classList.toggle('playing', playing === 'mine');
    el.play.disabled = mine[DRUMS].size === 0;
  }

  let ending = 0;
  function setPlaying(what) {
    clearTimeout(ending);
    playing = what;
    if (what) loop.rewind();
    // (Listen ends when it has been round twice: by the bars heard, below; and by the clock, where there is no sound to count)
    if (what === 'theirs') ending = life.setTimeout(() => { if (playing === 'theirs') setPlaying(null); }, (TWICE * STEPS * 30000) / TEMPOS[TEMPO] + 1500);
    render();
  }

  // --- Sight: a light along the row, on the step being heard ---------------------------
  let shown = -1;
  let frame = 0;
  function draw() {
    const { step, bar } = loop.heard();
    if (playing === 'theirs' && step >= 0 && bar >= TWICE) setPlaying(null);
    else if (step !== shown) {
      pads.forEach((pad, index) => {
        const here = index === step;
        pad.classList.toggle('now', here);
        if (here && playing === 'mine' && pad.classList.contains('on')) {
          pad.classList.remove('hit');
          void pad.offsetWidth;
          pad.classList.add('hit');
        }
      });
      shown = step;
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  life.onEnd(() => cancelAnimationFrame(frame));

  // --- Touch: a tile is tapped on, and tapped off ---------------------------------------
  el.row.addEventListener('click', (event) => {
    const pad = event.target.closest('.pad');
    if (!pad || done) return;
    const step = Number(pad.dataset.step);
    const key = keyOf(step, drum);
    const adding = !mine[DRUMS].has(key);
    if (adding) mine[DRUMS].add(key);
    else mine[DRUMS].delete(key);
    const starting = adding && playing !== 'mine'; // a note put down sets the row going
    if (adding && !(starting && step === 0)) loop.tap(DRUMS, drum); // heard as it goes down (the loop itself plays the first step as it starts)
    const verdict = judge(lesson, made());
    el.nudge.textContent = NUDGES[verdict] ?? '';
    if (verdict === 'done') {
      // It is made: it is named, said in a line or two, and counted. The row is left as it is, playing.
      done = true;
      root.querySelector('.learn').classList.add('done');
      el.ask.hidden = true;
      el.name.textContent = lesson.name;
      el.means.textContent = lesson.means;
      el.name.hidden = false;
      el.means.hidden = false;
      lesson.steps.forEach((at, index) => { el.counts.children[at].textContent = lesson.counts[index]; });
      el.row.setAttribute('aria-label', `${lesson.name}: ${lesson.sound} on ${lesson.counts.join(', ')}`);
    }
    if (starting || mine[DRUMS].size === 0) setPlaying(mine[DRUMS].size ? 'mine' : null);
    else render();
  });

  el.listen.addEventListener('click', () => setPlaying(playing === 'theirs' ? null : 'theirs'));
  el.play.addEventListener('click', () => setPlaying(playing === 'mine' ? null : 'mine'));

  life.onEnd(() => { playing = null; });
  render();
}
