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
// A later lesson is made over the ones before it: what they made is there
// already, on a row of its own that cannot be changed, and plays under yours.
// The rows lie as the music maker's board has them (the snare over the kick).
//
// Which lesson: the one the address asks for by number (/jam/?learn=2), or
// else the first not yet made. Which have been made is kept on the device,
// and once one is made the way on to the next is offered under it.
//
// The sound is the music maker's own (jam/engine.js), without the chord it
// holds under a bar: there are only drums here, and nothing else to hear.

import { DECK, LAYERS, TEMPOS, createLoop, keyOf } from './engine.js';
import { LESSONS, STEPS, judge, lessonFor, nudgeFor } from './lessons.js';
import { load, save } from '/shared/identity.js';
import { go } from '/shared/nav.js';

const TEMPO = 1; // which of the music maker's tempos: 100 beats a minute
const TWICE = 2; // how many times round Listen plays it
const MADE_KEY = 'jam:learned:v1'; // the lessons made, by their ids

export function mount(root, life) {
  const $ = (id) => root.querySelector(`#${id}`);
  const el = { rows: $('learn-rows'), counts: $('learn-counts'), listen: $('learn-listen'), play: $('learn-play'), ask: $('learn-ask'), name: $('learn-name'), means: $('learn-means'), nudge: $('learn-nudge'), step: $('learn-step'), next: $('learn-next') };
  const learned = () => (Array.isArray(load(MADE_KEY)) ? load(MADE_KEY) : []);
  const lesson = lessonFor(new URLSearchParams(location.search).get('learn'), learned());
  const number = LESSONS.indexOf(lesson) + 1;
  document.title = `Lesson ${number} · correspondence.lol`;
  el.step.textContent = `Lesson ${number}`;

  const DRUMS = LAYERS.findIndex((kind) => kind.name === 'Drums');
  const rowOf = (sound) => LAYERS[DRUMS].notes.indexOf(sound);
  const drum = rowOf(lesson.sound);
  const given = (lesson.given ?? []).map((row) => ({ ...row, drum: rowOf(row.sound) }));
  const under = given.flatMap((row) => row.steps.map((step) => keyOf(step, row.drum))); // what plays under it, whatever is made
  // Steps of the row as the loop wants them: a part for every place on the deck, all but the drums' empty.
  const part = (steps) => DECK.map((_, index) => new Set(index === DRUMS ? [...under, ...steps.map((step) => keyOf(step, drum))] : []));
  const theirs = part(lesson.steps);
  const mine = part([]);
  const made = () => Array.from({ length: STEPS }, (_, step) => step).filter((step) => mine[DRUMS].has(keyOf(step, drum)));
  let playing = null; // 'theirs' while Listen plays, 'mine' while the rows do, or null in silence
  let done = false;

  // --- The rows: the one to make, of tiles to press; and those there already, which are only shown -------------
  root.querySelector('.learn').style.setProperty('--c', LAYERS[DRUMS].colour);
  const tiles = []; // every tile there is, to be lit as the light goes along: { step, tile }
  let pads = [];
  for (const row of [{ sound: lesson.sound, drum, mine: true }, ...given].sort((a, b) => a.drum - b.drum)) {
    const name = document.createElement('p');
    name.className = 'learn-sound';
    name.textContent = row.sound;
    const line = document.createElement('div');
    line.className = row.mine ? 'learn-row' : 'learn-given';
    line.setAttribute('role', row.mine ? 'group' : 'img');
    line.setAttribute('aria-label', row.mine ? `${row.sound}: eight steps, to make` : `${row.sound}, there already: on steps ${row.steps.map((step) => step + 1).join(', ')}`);
    for (let step = 0; step < STEPS; step++) {
      const tile = document.createElement(row.mine ? 'button' : 'span');
      tile.className = 'pad';
      if (row.mine) {
        tile.type = 'button';
        tile.dataset.step = step;
      } else {
        tile.classList.toggle('on', row.steps.includes(step));
      }
      line.append(tile);
      tiles.push({ step, tile });
    }
    if (row.mine) {
      el.row = line;
      pads = [...line.children];
    }
    el.rows.append(name, line);
  }
  for (let step = 0; step < STEPS; step++) el.counts.append(document.createElement('span'));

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

  // --- Sight: a light along the rows, on the step being heard ---------------------------
  let shown = -1;
  let frame = 0;
  function draw() {
    const { step, bar } = loop.heard();
    if (playing === 'theirs' && step >= 0 && bar >= TWICE) setPlaying(null);
    else if (step !== shown) {
      for (const { step: at, tile } of tiles) {
        const here = at === step;
        tile.classList.toggle('now', here);
        // (a note jumps as it is heard: yours while yours play, and what is there already whoever plays)
        if (here && tile.classList.contains('on') && (playing === 'mine' || !pads.includes(tile))) {
          tile.classList.remove('hit');
          void tile.offsetWidth;
          tile.classList.add('hit');
        }
      }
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
    const starting = adding && playing !== 'mine'; // a note put down sets the rows going
    if (adding && !(starting && step === 0)) loop.tap(DRUMS, drum); // heard as it goes down (the loop itself plays the first step as it starts)
    const verdict = judge(lesson, made());
    el.nudge.textContent = nudgeFor(lesson, verdict);
    if (verdict === 'done') {
      // It is made: it is named, said in a line or two, and counted. The rows are left as they are, playing.
      done = true;
      if (!learned().includes(lesson.id)) save(MADE_KEY, [...learned(), lesson.id]);
      root.querySelector('.learn').classList.add('done');
      el.ask.hidden = true;
      el.name.textContent = lesson.name;
      el.means.textContent = lesson.means;
      el.name.hidden = false;
      el.means.hidden = false;
      lesson.steps.forEach((at, index) => { el.counts.children[at].textContent = lesson.counts[index]; });
      el.row.setAttribute('aria-label', `${lesson.name}: ${lesson.sound} on ${lesson.counts.join(', ')}`);
      el.nudge.hidden = true;
      el.next.hidden = number >= LESSONS.length; // (the way on, where there is one)
    }
    if (starting || made().length === 0) setPlaying(made().length ? 'mine' : null);
    else render();
  });

  el.listen.addEventListener('click', () => setPlaying(playing === 'theirs' ? null : 'theirs'));
  el.play.addEventListener('click', () => setPlaying(playing === 'mine' ? null : 'mine'));
  el.next.addEventListener('click', () => go(`/jam/?learn=${number + 1}`));

  life.onEnd(() => { playing = null; });
  render();
}
