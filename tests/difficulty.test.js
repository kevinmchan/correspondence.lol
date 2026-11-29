import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY, generatePuzzle } from '../postmarks/game.js';
import { findHint } from '../postmarks/hint.js';
import { POOL_EACH, poolFrom, poolWants, stock } from '../postmarks/difficulty.js';
import { LEVELS, TOP_LEVEL, climb, drawFor, exists, ladderFrom, ladderStart, levelOf, moveCost, poolAdd, poolHas, poolShort, puzzleOfLevel, rate } from '../postmarks/difficulty.js';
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

// --- Boards kept for later ----------------------------------------------------------------
const kept = (pool) => Object.values(pool).reduce((sum, boards) => sum + boards.length, 0);

test('what is drawn on the way to a board is kept, and dealt later without drawing', () => {
  const pool = poolFrom(null);
  const first = puzzleOfLevel(4, rng(7), 600, pool);
  assert.equal(first.level, 4);
  assert.ok(kept(pool) > 0, 'the boards of other levels went into the pool');
  for (const [level, boards] of Object.entries(pool)) {
    for (const size of [5, 6, 7, 8, 9]) assert.ok(boards.filter((board) => board.size === size).length <= POOL_EACH, `no more than ${POOL_EACH} of level ${level} at ${size}`);
    for (const board of boards) assert.equal(rate(generatePuzzle(board.size, board.seed)).level, Number(level), 'each is of the level it is kept under');
  }
  // one of a level that is there: dealt from the pool, nothing drawn
  const level = Number(Object.keys(pool).find((key) => pool[key].length));
  const expected = pool[level][0];
  const before = kept(pool);
  const never = () => { throw new Error('nothing should be drawn'); };
  assert.deepEqual(puzzleOfLevel(level, never, 600, pool), { ...expected, level });
  assert.equal(kept(pool), before - 1, 'and it has left the pool: no board is dealt twice');
});

test('out of tries, the pool gives its nearest level', () => {
  const pool = poolFrom({ 0: [{ size: 5, seed: 1 }], 3: [{ size: 7, seed: 80 }] });
  assert.deepEqual(puzzleOfLevel(5, rng(1), 0, pool), { size: 7, seed: 80, level: 3 });
  assert.deepEqual(pool[3], []);
});

test('a pool that was kept is made safe', () => {
  assert.equal(kept(poolFrom(null)), 0);
  assert.equal(kept(poolFrom({ 2: 'boards', 9: [{ size: 5, seed: 1 }] })), 0);
  const pool = poolFrom({ 1: [{ size: 5, seed: 11, more: true }, { size: 4, seed: 1 }, { size: 6, seed: -1 }, null], 5: Array.from({ length: 20 }, (_, seed) => ({ size: 9, seed })) });
  assert.deepEqual(pool[1], [{ size: 5, seed: 11 }]);
  assert.equal(pool[5].length, POOL_EACH);
});

test('stocking fills the levels a player may soon be dealt', () => {
  const pool = poolFrom(null);
  const random = rng(5);
  assert.ok(poolWants(pool, 1));
  let draws = 0;
  while (poolWants(pool, 1) && draws < 400) { stock(pool, random); draws++; }
  assert.ok(!poolWants(pool, 1), 'two each of levels 0, 1 and 2');
  assert.ok(draws < 60, `in few draws (${draws})`);
  assert.ok(!poolWants(poolFrom({ 0: [{ size: 5, seed: 1 }, { size: 5, seed: 2 }], 1: [{ size: 5, seed: 11 }, { size: 5, seed: 12 }] }), 0), 'nothing below level 0 to wait for');
});

test('a board of a size: from the pool if one of that size is there, drawn at that size otherwise, and settled for at that size', () => {
  const pool = poolFrom({ 2: [{ size: 7, seed: 1 }, { size: 6, seed: 2 }] });
  assert.deepEqual(puzzleOfLevel(2, () => { throw new Error('nothing should be drawn'); }, 150, pool, 6), { size: 6, seed: 2, level: 2 });
  assert.deepEqual(pool[2], [{ size: 7, seed: 1 }], 'the one of another size stays');
  const drawn = puzzleOfLevel(1, rng(5), 600, poolFrom(null), 8);
  assert.equal(drawn.size, 8);
  assert.equal(rate(generatePuzzle(8, drawn.seed)).level, 1);
  // no board of 5 × 5 is of level 3: nothing is drawn for one, and the nearest of that size is given
  assert.equal(exists(5, 3), false);
  const five = poolFrom({ 2: [{ size: 5, seed: 9 }], 3: [{ size: 7, seed: 80 }] });
  assert.deepEqual(puzzleOfLevel(3, () => { throw new Error('nothing should be drawn'); }, 150, five, 5), { size: 5, seed: 9, level: 2 });
  assert.equal(puzzleOfLevel(3, rng(2), 150, poolFrom(null), 5).size, 5, 'and with nothing kept, a board of that size all the same');
});

test('boards loaded from the server go into the pool by level; what is not a board is left out, and none is kept twice', () => {
  const pool = poolFrom(null);
  const added = poolAdd(pool, [{ size: 6, seed: 4, level: 2 }, { size: 6, seed: 4, level: 2 }, { size: 9, seed: 7, level: 5 }, { size: 4, seed: 1, level: 1 }, { size: 6, seed: 1, level: 9 }, null]);
  assert.equal(added, 2);
  assert.deepEqual(pool[2], [{ size: 6, seed: 4 }]);
  assert.equal(poolHas(pool, 5, 9), 1);
  assert.equal(poolHas(pool, 5, 8), 0);
  assert.deepEqual(poolShort(pool, 0), [0, 1], 'short of its level and the one above; there is none below');
  assert.equal(poolAdd(pool, 'nonsense'), 0);
});

test('the server\'s stock: boards are drawn at the sizes it is short of, and only those it wants are kept, each of the level it is said to be', () => {
  const made = drawFor([{ size: 6, level: 0, want: 2 }, { size: 7, level: 2, want: 1 }, { size: 5, level: 3, want: 4 }, { size: 6, level: 1, want: 0 }], rng(11));
  assert.deepEqual(made.map((board) => `${board.size}:${board.level}`).sort(), ['6:0', '6:0', '7:2'], 'what was wanted, and nothing of 5 × 5 at level 3, which does not exist');
  for (const board of made) assert.equal(rate(generatePuzzle(board.size, board.seed)).level, board.level);
  // told to stop, it stops with what it has
  let goes = 0;
  assert.ok(drawFor([{ size: 9, level: 5, want: 50 }], rng(3), () => ++goes > 3).length <= 3);
  assert.deepEqual(drawFor(null), []);
});
