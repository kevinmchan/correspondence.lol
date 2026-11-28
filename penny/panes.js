// The panes Dot is caught behind (penny/dot.js): the rules, and nothing else.
//
// Nine panes, three by three. A pane is corrupted or green. A tap on a pane
// turns it, and the panes beside it (above, below, left and right), the other
// way. When every pane is green, Dot is free (the owner, 28 November 2026:
// "You complete the puzzle to release Dot on green").
//
// It is meant to be easy: it begins two taps from green, the two far corners,
// so whoever plays it sees two small shapes and taps the middle of each. And
// on three by three every set of panes can be brought to green, so no tap
// ever spoils it for good.

export const SIDE = 3;
const CELLS = SIDE * SIDE;

// The panes a tap on `cell` turns: itself, and those beside it.
export function turnedBy(cell) {
  const [row, col] = [Math.floor(cell / SIDE), cell % SIDE];
  const near = [[row, col], [row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]];
  return near.filter(([r, c]) => r >= 0 && r < SIDE && c >= 0 && c < SIDE).map(([r, c]) => r * SIDE + c);
}

// A tap: a new set of panes (true is green), the old one left as it was.
export function tap(panes, cell) {
  const next = [...panes];
  for (const each of turnedBy(cell)) next[each] = !next[each];
  return next;
}

export const allGreen = (panes) => panes.every(Boolean);
export const greens = (panes) => panes.filter(Boolean).length;

// How it begins: all green, then the two far corners tapped.
export const START = [0, CELLS - 1];
export const start = () => START.reduce(tap, new Array(CELLS).fill(true));

// The fewest taps that bring these panes to green, as the cells to tap. A tap
// twice is no tap, so a way to green is a set of cells, and there are only
// 512 sets: they are all tried, smallest first.
export function wayToGreen(panes) {
  let best = null;
  for (let set = 0; set < 1 << CELLS; set++) {
    const cells = [...Array(CELLS).keys()].filter((cell) => set & (1 << cell));
    if (best && cells.length >= best.length) continue;
    if (allGreen(cells.reduce(tap, panes))) best = cells;
  }
  return best;
}
