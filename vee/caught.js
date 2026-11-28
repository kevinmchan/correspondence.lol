// The map Stamp is caught in (vee/stamp.js): a small game of Postmarks, the
// game the app is (the owner, 28 November 2026: "The easy game is the Queens
// puzzle game"). No page here, only data and arithmetic, so the tests can run it.
//
// It is played by all the rules of the game: one post in each colour, each
// row and each column, and no two posts touching. Stamp is caught in its green,
// and is freed when the green post is found; the way back out of the portal
// opens only when the whole map is solved (the owner: "Release Dot on green
// but the whole puzzle needs to be solved to release the portal back out").
//
// It is made to be easy, as the first places are: one square is the only one
// of its colour, so there is no wondering where to begin, and from there every
// post is certain in turn, the green one second.

import { read, ruledOut } from './places.js';

// The colours, a letter a square, and which of the game's colours each is (2 is green).
const ROWS = ['BBAAA', 'BBAAD', 'BCCDD', 'BCCDD', 'BECDD'];
const TILES = { A: 0, B: 4, C: 2, D: 1, E: 6 };
export const GREEN = 2;
export const MAP = {
  n: ROWS.length,
  regions: ROWS.join('').split('').map((letter) => TILES[letter]),
  posts: [3, 5, 12, 19, 21], // (only opening a square ever looks at these)
  rules: ['colour', 'line', 'touch'],
};

export const isPost = (cell) => MAP.posts.includes(cell);
export const inGreen = (cell) => MAP.regions[cell] === GREEN;
// The squares a post found takes out, by every rule, nearest first.
export const crossedBy = (post) => [...new Set(MAP.rules.flatMap((rule) => ruledOut(rule, post, MAP.n, MAP.regions)))];
// The squares the rules now leave certain, given the posts found and the squares found empty.
export const certain = (found, empty = []) => read(MAP, found, empty).map((square, cell) => (square.is === 'sure' ? cell : -1)).filter((cell) => cell >= 0);
