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
