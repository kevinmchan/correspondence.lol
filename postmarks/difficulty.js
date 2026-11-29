// How hard a puzzle is: a rating for any board the game makes. Pure, like
// game.js, so it runs in the browser and in Node.
//
// It is measured by the work of each move. The puzzle is reasoned through from
// an empty board exactly as the hints would do it (hint.js), simplest
// reasoning first, and every step on the way is given a cost: how many things
// have to be looked at and held together to see it.
//
//   one square left in a row, column or district: its post        1
//   a district confined to one line, or a line to one district    2
//   a square whose post would crowd some row, column or district
//     out of every square it has left                             3
//   a group: N districts that fit only in N lines, or the reverse 2 × N
//   "suppose a post went here": 4 for the supposing, and twice the cost of
//     every step it is followed through, the dead end it comes to included
//     (twice, because none of it can be marked on the board: it is all held
//     in the head)
//
// A puzzle cannot be finished without its hardest move, so the level is read
// from that one: the peak. The mean and the total tell boards of one level
// apart (a bigger board has more moves, so a bigger total, at any level).
//
// Level 0 is the one level that also asks how a board begins. It is a plain
// board with an obvious starting post: one look at the empty board (a single
// confinement or squeeze) leaves a row, column or district with one square,
// so the first post is two moves away at most, 5 of work.

import { generatePuzzle, randomSize } from './game.js';
import { openingPosts, reasonThrough } from './hint.js';

const PLAIN = { single: 1, empty: 1, confined: 2, squeeze: 3 };
const SUPPOSING = 4;
const plainCost = (step) => (step.rule === 'group' ? 2 * step.count : PLAIN[step.rule]);

// The cost of one step of reasonThrough.
export function moveCost(step) {
  if (step.rule !== 'suppose') return plainCost(step);
  return SUPPOSING + 2 * step.followed.reduce((sum, followed) => sum + plainCost(followed), 0);
}

// The scale. A level is the hardest kind of move a board asks for; `upTo` is
// the highest peak that still belongs to it. Level 0 asks for an opening too.
export const LEVELS = [
  { level: 0, name: 'open', upTo: 3, opening: true, means: 'plain, and one look at the empty board gives away a first post' },
  { level: 1, name: 'plain', upTo: 3, means: 'every move is seen in one look at a row, column or district' },
  { level: 2, name: 'pairs', upTo: 4, means: 'somewhere, two districts have to be read together' },
  { level: 3, name: 'groups', upTo: 9, means: 'somewhere, three or more districts have to be read together' },
  { level: 4, name: 'supposing', upTo: 19, means: 'somewhere, a post has to be supposed and followed a few steps' },
  { level: 5, name: 'long supposing', upTo: Infinity, means: 'somewhere, a supposition has to be followed a long way' },
];

export const levelOf = (peak, opening = false) => LEVELS.find((entry) => peak <= entry.upTo && (opening || !entry.opening));

// puzzle: { size, regions }, as generatePuzzle returns it. Returns
//   { level, name, peak, mean, total, moves, rules, openings, explained }
// `moves` is the cost of every move in order, `rules` how many moves of each
// kind there were, `openings` the obvious starting posts (each { rule, post,
// cost }, the cost being the look and the post; a board of any level can have
// some, and only a plain one is level 0 for it), and `explained` is false only if the reasoning ran out
// before the board was finished (the rating is then of the part it reached).
export function rate(puzzle) {
  const { steps, finished } = reasonThrough(puzzle);
  const moves = steps.map(moveCost);
  const total = moves.reduce((sum, cost) => sum + cost, 0);
  const peak = Math.max(0, ...moves);
  const rules = {};
  for (const step of steps) rules[step.rule] = (rules[step.rule] ?? 0) + 1;
  const openings = openingPosts(puzzle).map((opening) => ({ ...opening, cost: PLAIN[opening.rule] + PLAIN.single }));
  const { level, name } = levelOf(peak, openings.length > 0);
  return {
    level, name, peak, total,
    mean: moves.length ? Math.round((total / moves.length) * 100) / 100 : 0,
    moves, rules, openings, explained: finished,
  };
}

// --- The ladder: which level the next board is drawn at --------------------------------
// Playing alone begins at level 0 and moves with how the boards go (the
// owner's rules, 29 November 2026):
//   - up a level after three boards at it solved clean: no hint asked for, no
//     heart lost;
//   - down a level after any board failed (out of hearts);
//   - down a level after two boards in a row solved with help: a hint asked
//     for, or a heart lost.
// The three clean boards need not be in a row; the two helped ones must be.
// A move to another level begins both counts again. There is nothing below
// level 0 and nothing above the top.
export const TOP_LEVEL = LEVELS[LEVELS.length - 1].level;
export const CLEAN_TO_RISE = 3;
export const HELPED_TO_FALL = 2;

export const ladderStart = () => ({ level: 0, clean: 0, helped: 0 });

// What was kept, made safe: anything that is not a ladder is the start of one.
export function ladderFrom(kept) {
  const whole = (n) => Number.isInteger(n) && n >= 0;
  if (!kept || !whole(kept.level) || kept.level > TOP_LEVEL || !whole(kept.clean) || !whole(kept.helped)) return ladderStart();
  return { level: kept.level, clean: kept.clean, helped: kept.helped };
}

// The ladder after one more board: { won, helped }.
export function climb(ladder, { won, helped }) {
  const at = (level) => ({ level: Math.min(TOP_LEVEL, Math.max(0, level)), clean: 0, helped: 0 });
  if (!won) return at(ladder.level - 1);
  if (helped) return ladder.helped + 1 >= HELPED_TO_FALL ? at(ladder.level - 1) : { ...ladder, helped: ladder.helped + 1 };
  return ladder.clean + 1 >= CLEAN_TO_RISE ? at(ladder.level + 1) : { ...ladder, clean: ladder.clean + 1, helped: 0 };
}

// --- Boards kept for later ----------------------------------------------------------------
// Finding a board of a level means drawing boards and rating each, and most
// of what is drawn is of some other level. That work is the server's: it
// keeps a stock of boards, drawn and rated ahead (`drawFor`, below, run by
// supabase/functions/boards), and a page loads a batch of the level it wants
// into a pool, { [level]: [{ size, seed }, ...] }. The next board of a level
// is taken from the pool, which costs nothing. A board taken leaves the pool,
// so none is dealt twice. Only a size and a seed are kept: the board is made
// again from them.
//
// A page that cannot reach the server draws for itself, as it did before
// there was a stock, and what it draws on the way to a board of a level goes
// into the pool too. The pool holds what the rating said when a board went
// in, so whoever keeps one must drop it if the scale changes.
export const POOL_EACH = 3; // the most kept of any one level at any one size
export const POOL_READY = 2; // what stocking tries to have of a level

const SIZES = [5, 6, 7, 8, 9];
const levelsDown = () => LEVELS.map((entry) => entry.level);
const aBoard = (board) => SIZES.includes(board?.size) && Number.isInteger(board?.seed) && board.seed >= 0 && board.seed < 4294967296;

// No board of 5 × 5 is of level 3 or level 5 (none in 40,000 drawn), so
// nobody stocks those or waits for them.
export const exists = (size, level) => !(size === 5 && (level === 3 || level === 5));

// What was kept, made safe.
export function poolFrom(kept) {
  const pool = {};
  for (const level of levelsDown()) {
    const boards = Array.isArray(kept?.[level]) ? kept[level] : [];
    pool[level] = [];
    for (const board of boards.filter(aBoard)) keep(pool, { ...board, level });
  }
  return pool;
}

// Draw one board and rate it: { size, seed, level }. Of the size given, or of any.
function draw(random, size = null) {
  size ??= randomSize(random);
  const seed = Math.floor(random() * 4294967296);
  return { size, seed, level: rate(generatePuzzle(size, seed)).level };
}
const keep = (pool, { size, seed, level }) => {
  const same = pool[level].filter((board) => board.size === size);
  if (same.length < POOL_EACH && !same.some((board) => board.seed === seed)) pool[level].push({ size, seed });
};
function take(pool, level, size = null) {
  const at = pool[level].findIndex((board) => size === null || board.size === size);
  return at < 0 ? null : { ...pool[level].splice(at, 1)[0], level };
}

// Boards loaded from the server, [{ size, seed, level }, ...], into the pool.
// Anything that is not a board is left out. Returns how many went in.
export function poolAdd(pool, boards) {
  let added = 0;
  for (const board of Array.isArray(boards) ? boards : []) {
    if (!aBoard(board) || !pool[board.level]) continue;
    const before = pool[board.level].length;
    keep(pool, board);
    added += pool[board.level].length - before;
  }
  return added;
}

// How many boards of a level (and of a size, if one is given) the pool has.
export const poolHas = (pool, level, size = null) => (pool[level] ?? []).filter((board) => size === null || board.size === size).length;

// Is the pool short of boards a player on `level` may soon be dealt: of that
// level, the one above and the one below?
export const poolWants = (pool, level) => [level - 1, level, level + 1].some((near) => pool[near] && pool[near].length < POOL_READY);
// ...and which of those levels it is short of.
export const poolShort = (pool, level) => [level, level + 1, level - 1].filter((near) => pool[near] && pool[near].length < POOL_READY);

// Draw one board into the pool, for a quiet moment (what a page does while a
// board is being played, when the server has none to give).
export function stock(pool, random = Math.random) {
  keep(pool, draw(random));
}

// A board of a level: { size, seed, level }, to be made again from its size and
// seed like any other. One from the pool if there is one; otherwise boards are
// drawn (any size, any seed) and rated until one is of the level asked for,
// the others going into the pool. The rarer levels take some drawing (one
// board in seventy is level 5), so after `tries` it settles for the nearest
// level the pool has, the easier of two equally near; `level` in what is
// returned is the level the board really is. Given a `size`, the board is of
// that size, whatever it takes: from the pool, drawn, or settled for.
export function puzzleOfLevel(level, random = Math.random, tries = 150, pool = poolFrom(null), size = null) {
  const ready = take(pool, level, size);
  if (ready) return ready;
  for (let attempt = 0; attempt < tries && (size === null || exists(size, level)); attempt++) {
    const drawn = draw(random, size);
    if (drawn.level === level) return drawn;
    keep(pool, drawn);
  }
  const nearest = levelsDown()
    .filter((other) => poolHas(pool, other, size))
    .sort((a, b) => Math.abs(a - level) - Math.abs(b - level) || a - b)[0];
  return nearest === undefined ? draw(random, size) : take(pool, nearest, size);
}

// How many tries a page may spend on a board of one size before settling: a
// board of 9 × 9 takes twenty times as long to draw and rate as one of 6 × 6.
export const triesFor = (size) => (size === 9 ? 20 : size === 8 ? 60 : 150);

// --- The server's stock -------------------------------------------------------------------
// What the server is short of is a list, [{ size, level, want }, ...]: how many
// more boards of that size and level its stock has room for. Boards are drawn
// at the sizes on the list and rated, and those the list wants are kept, until
// nothing is wanted or `enough()` says to stop (the server gives a second or
// so to each go). Returns what was kept: [{ size, seed, level }, ...].
export function drawFor(short, random = Math.random, enough = () => false) {
  const want = new Map();
  for (const { size, level, want: more } of Array.isArray(short) ? short : []) {
    if (SIZES.includes(size) && LEVELS[level] && exists(size, level) && more > 0) want.set(`${size}:${level}`, Math.min(more, 50));
  }
  const made = [];
  while (want.size && !enough()) {
    const sizes = [...new Set([...want.keys()].map((key) => Number(key[0])))];
    const board = draw(random, sizes[Math.floor(random() * sizes.length)]);
    const key = `${board.size}:${board.level}`;
    if (!want.has(key) || made.some((other) => other.size === board.size && other.seed === board.seed)) continue;
    made.push(board);
    if (want.get(key) > 1) want.set(key, want.get(key) - 1);
    else want.delete(key);
  }
  return made;
}
