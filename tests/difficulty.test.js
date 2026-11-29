import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY, generatePuzzle } from '../postmarks/game.js';
import { findHint } from '../postmarks/hint.js';
import { LEVELS, TOP_LEVEL, climb, ladderFrom, ladderStart, levelOf, moveCost, puzzleOfLevel, rate } from '../postmarks/difficulty.js';
import { rng } from '../postmarks/game.js';

test('a move costs what has to be looked at to see it', () => {
  assert.equal(moveCost({ rule: 'single' }), 1);
  assert.equal(moveCost({ rule: 'confined' }), 2);
  assert.equal(moveCost({ rule: 'squeeze' }), 3);
  assert.equal(moveCost({ rule: 'group', count: 2 }), 4);
  assert.equal(moveCost({ rule: 'group', count: 3 }), 6);
});

test('a supposition costs twice what it is followed through, and the supposing', () => {
  // a forced post, a confinement, then a row left with nowhere for its post
  const followed = [{ rule: 'single' }, { rule: 'confined' }, { rule: 'empty' }];
  assert.equal(moveCost({ rule: 'suppose', followed }), 4 + 2 * (1 + 2 + 1));
  // followed into a group that cannot fit
  assert.equal(moveCost({ rule: 'suppose', followed: [{ rule: 'group', count: 2 }] }), 4 + 2 * 4);
  // any supposition is harder than any pair
  assert.ok(moveCost({ rule: 'suppose', followed: [{ rule: 'empty' }] }) > moveCost({ rule: 'group', count: 2 }));
});

test('the level is read from the hardest move', () => {
  assert.deepEqual([1, 3, 4, 5, 6, 8, 9, 10, 19, 20, 400].map((peak) => levelOf(peak).level), [1, 1, 2, 3, 3, 3, 3, 4, 4, 5, 5]);
  assert.deepEqual(LEVELS.map((entry) => entry.level), [0, 1, 2, 3, 4, 5]);
});

test('level 0 is a plain board with an obvious starting post', () => {
  assert.equal(levelOf(3, true).level, 0);
  assert.equal(levelOf(3, false).level, 1);
  // an opening does not make a harder board easy
  assert.equal(levelOf(4, true).level, 2);
  assert.equal(levelOf(14, true).level, 4);
});

// What level 0 promises: the look is really there on the empty board, the
// post it gives is really a post, and the hints get to one as quickly.
test('an opening is one look at the empty board, and then a post', () => {
  let rated = 0;
  for (let size = 5; size <= 9; size++) {
    for (let seed = 1; seed <= 60; seed++) {
      const puzzle = generatePuzzle(size, seed * 7919 + size);
      const rating = rate(puzzle);
      const at = `size ${size} seed ${seed * 7919 + size}`;
      assert.equal(rating.level === 0, rating.peak <= 3 && rating.openings.length > 0, at);
      for (const opening of rating.openings) {
        assert.equal(puzzle.solution[Math.floor(opening.post / size)], opening.post % size, `${at}: the opening is a post`);
        assert.ok(opening.cost === 3 || opening.cost === 4, at);
        // the same look, taken by hand: cross what it rules out and the hint is that post
        const first = findHint({ size, regions: puzzle.regions, cells: new Array(size * size).fill(EMPTY) });
        assert.ok(['confined', 'squeeze'].includes(first.rule), `${at}: the board opens with a plain look`);
      }
      if (rating.level === 0) rated++;
    }
  }
  assert.ok(rated > 60, 'a good share of boards are level 0');
});

test('a board always gets the same rating', () => {
  const puzzle = generatePuzzle(7, 20261129);
  assert.deepEqual(rate(puzzle), rate(generatePuzzle(7, 20261129)));
});

// Every puzzle the game can make has a rating, and it is of the whole puzzle.
test('every generated puzzle is rated, across many puzzles', () => {
  const seen = new Set();
  for (let size = 5; size <= 9; size++) {
    for (let seed = 1; seed <= 60; seed++) {
      const puzzle = generatePuzzle(size, seed * 7919 + size);
      const rating = rate(puzzle);
      const at = `size ${size} seed ${seed * 7919 + size}`;
      assert.ok(rating.explained, `${at}: reasoned to the end`);
      assert.equal(rating.rules.single, size, `${at}: a move for every post`);
      assert.equal(rating.peak, Math.max(...rating.moves), at);
      assert.equal(rating.total, rating.moves.reduce((sum, cost) => sum + cost, 0), at);
      assert.equal(rating.level, levelOf(rating.peak, rating.openings.length > 0).level, at);
      assert.ok(rating.moves.every((cost) => Number.isInteger(cost) && cost >= 1), at);
      seen.add(rating.level);
    }
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4, 5], 'the game makes boards of every level');
});

test('a bigger board is more work in all, level for level', () => {
  const totals = (size) => {
    let sum = 0;
    for (let seed = 1; seed <= 40; seed++) sum += rate(generatePuzzle(size, seed * 7919 + size)).total;
    return sum;
  };
  assert.ok(totals(5) < totals(7) && totals(7) < totals(9));
});

// --- The ladder ---------------------------------------------------------------------------
const CLEAN = { won: true, helped: false };
const HELPED = { won: true, helped: true };
const FAILED = { won: false, helped: true };
const after = (ladder, ...boards) => boards.reduce(climb, ladder);

test('the ladder begins at level 0', () => {
  assert.deepEqual(ladderStart(), { level: 0, clean: 0, helped: 0 });
  assert.deepEqual(ladderFrom(null), ladderStart());
  assert.deepEqual(ladderFrom({ level: 9, clean: 0, helped: 0 }), ladderStart());
  assert.deepEqual(ladderFrom({ level: 2, clean: 1, helped: 1, more: true }), { level: 2, clean: 1, helped: 1 });
});

test('three clean boards go up a level, and the count begins again', () => {
  assert.equal(after(ladderStart(), CLEAN, CLEAN).level, 0);
  assert.deepEqual(after(ladderStart(), CLEAN, CLEAN, CLEAN), { level: 1, clean: 0, helped: 0 });
  assert.equal(after(ladderStart(), CLEAN, CLEAN, CLEAN, CLEAN, CLEAN).level, 1);
  assert.equal(after(ladderStart(), CLEAN, CLEAN, CLEAN, CLEAN, CLEAN, CLEAN).level, 2);
});

test('the three need not be in a row: one helped board between them takes nothing away', () => {
  assert.deepEqual(after(ladderStart(), CLEAN, HELPED, CLEAN), { level: 0, clean: 2, helped: 0 });
  assert.equal(after(ladderStart(), CLEAN, HELPED, CLEAN, CLEAN).level, 1);
});

test('a failed board goes down a level at once', () => {
  assert.deepEqual(climb({ level: 3, clean: 2, helped: 0 }, FAILED), { level: 2, clean: 0, helped: 0 });
  // lost without a heart to spare is lost, whatever else is said of it
  assert.equal(climb({ level: 3, clean: 2, helped: 0 }, { won: false, helped: false }).level, 2);
});

test('two helped boards in a row go down a level; a clean one between them does not', () => {
  assert.deepEqual(climb({ level: 2, clean: 1, helped: 0 }, HELPED), { level: 2, clean: 1, helped: 1 });
  assert.deepEqual(after({ level: 2, clean: 1, helped: 0 }, HELPED, HELPED), { level: 1, clean: 0, helped: 0 });
  assert.equal(after({ level: 2, clean: 0, helped: 0 }, HELPED, CLEAN, HELPED).level, 2);
});

test('there is nothing below level 0 and nothing above the top', () => {
  assert.deepEqual(after(ladderStart(), FAILED), ladderStart());
  assert.deepEqual(after(ladderStart(), HELPED, HELPED), ladderStart());
  assert.deepEqual(after({ level: TOP_LEVEL, clean: 2, helped: 0 }, CLEAN), { level: TOP_LEVEL, clean: 0, helped: 0 });
});

test('a board is drawn at the level asked for, and comes back from its size and seed', () => {
  for (let level = 0; level <= TOP_LEVEL; level++) {
    const board = puzzleOfLevel(level, rng(level + 1), 600);
    assert.equal(board.level, level, `level ${level}`);
    assert.equal(rate(generatePuzzle(board.size, board.seed)).level, level, `level ${level}, made again`);
  }
});

test('out of tries, the nearest level seen is settled for, the easier of two as near', () => {
  const board = puzzleOfLevel(5, rng(3), 4);
  assert.ok(board && board.level <= 5);
  assert.equal(rate(generatePuzzle(board.size, board.seed)).level, board.level);
});
