// The lessons: music, learnt by making it.
//
// A lesson is something to hear and then to make on a row of the board: the
// steps that hold a note. Nobody teaches, and nothing is named beforehand:
// what was made is named once it has been made, with a line or two saying
// what it is, in words a ten-year-old reads easily. These are the rules; the
// screen is jam/learn.js.
//
// A step is half a beat (jam/engine.js), so the eight steps are one bar of
// four beats, and the beats fall on steps 0, 2, 4 and 6.

export const STEPS = 8;

export const LESSONS = [
  {
    id: 'pulse',
    name: 'Pulse',
    sound: 'Kick', // the drum the row plays (its name in the drums of jam/engine.js)
    steps: [0, 2, 4, 6],
    means: 'The pulse is the steady beat of a song. It is the part you tap your foot to.',
    counts: ['1', '2', '3', '4'], // what is written under its notes once it is made
  },
];

// What has been made of a lesson so far (`made`: the steps that hold a note):
//   'done'     it is the lesson's own;
//   'shifted'  the right shape, begun on the wrong step;
//   'many'     more notes than there are in it;
//   'on'       anything else: still being made.
export function judge(lesson, made) {
  const mine = [...new Set(made)].sort((a, b) => a - b);
  const same = (steps) => steps.length === mine.length && steps.every((step, i) => step === mine[i]);
  if (same(lesson.steps)) return 'done';
  for (let by = 1; by < STEPS; by++) {
    if (same(lesson.steps.map((step) => (step + by) % STEPS).sort((a, b) => a - b))) return 'shifted';
  }
  return mine.length > lesson.steps.length ? 'many' : 'on';
}

// What is said about it, gently, while it is not yet right (nothing, mostly).
export const NUDGES = {
  shifted: 'So close. Start on the first tile.',
  many: 'Too many. Listen again.',
};
