import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePuzzle } from '../postmarks/game.js';
import { LEVELS, levelOf, moveCost, rate } from '../postmarks/difficulty.js';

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
  assert.deepEqual(LEVELS.map((entry) => entry.level), [1, 2, 3, 4, 5]);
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
      assert.equal(rating.level, levelOf(rating.peak).level, at);
      assert.ok(rating.moves.every((cost) => Number.isInteger(cost) && cost >= 1), at);
      seen.add(rating.level);
    }
  }
  assert.deepEqual([...seen].sort(), [1, 2, 3, 4, 5], 'the game makes boards of every level');
});

test('a bigger board is more work in all, level for level', () => {
  const totals = (size) => {
    let sum = 0;
    for (let seed = 1; seed <= 40; seed++) sum += rate(generatePuzzle(size, seed * 7919 + size)).total;
    return sum;
  };
  assert.ok(totals(5) < totals(7) && totals(7) < totals(9));
});
