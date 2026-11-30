// Passing notes: the rules (the page is penny/pass.js).
//
// Six sit round a table: you, and five others. Everyone holds one folded
// note, and every note is for someone at the table, sealed in their colour.
// Nobody holds their own. Nobody's hands are free, so a note is only ever
// passed for a note: you pass yours to someone, and they pass you theirs. A
// note that reaches whom it is for is opened, and kept.
//
// The notes are dealt in two rounds that do not meet. Following one round
// from your hands brings your own note back to you while the other round is
// still waiting, and the only way on is to give your own note away. It comes
// back again at the end, when everyone else has theirs.

export const YOU = 0;
export const SEATS = 6; // you, and five others

// A fresh table. `random` is Math.random or a seeded one.
//   holds[seat]: whom the note in that seat's hands is for
//   open[seat]: whether that seat has opened its note
export function deal(random = Math.random) {
  const others = [1, 2, 3, 4, 5];
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const mine = 2 + Math.floor(random() * 2); // two or three others in your round, so the other round has three or two
  const rounds = [[YOU, ...others.slice(0, mine)], others.slice(mine)];
  const holds = new Array(SEATS);
  for (const round of rounds) round.forEach((seat, i) => { holds[seat] = round[(i + 1) % round.length]; });
  return { holds, open: new Array(SEATS).fill(false) };
}

// Whether a note can be passed to `seat`: someone else, whose note is not yet opened.
export const canPass = (table, seat) => seat !== YOU && seat > 0 && seat < SEATS && !table.open[seat];

// Pass your note to `seat`, and take theirs. Returns what happened, or null
// when nothing could: { to, gave, got, opened, done }. `gave` and `got` are
// whom the two notes are for; `opened` whether `seat` now has its own;
// `done` whether that was the last, and your own note is home.
export function pass(table, seat) {
  if (!canPass(table, seat)) return null;
  const gave = table.holds[YOU];
  const got = table.holds[seat];
  table.holds[YOU] = got;
  table.holds[seat] = gave;
  const opened = gave === seat;
  if (opened) table.open[seat] = true;
  const done = table.open.every((open, each) => open || each === YOU);
  if (done) table.open[YOU] = true;
  return { to: seat, gave, got, opened, done };
}

export const isDone = (table) => table.open[YOU];

// Who to show a hand passing to, for someone caught waiting: whom your note
// is for, or, holding your own, anyone still waiting.
export function next(table) {
  if (isDone(table)) return null;
  const mine = table.holds[YOU];
  if (mine !== YOU) return mine;
  return table.open.findIndex((open, seat) => seat !== YOU && !open);
}
