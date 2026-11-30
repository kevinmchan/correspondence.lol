import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEATS, YOU, canPass, deal, isDone, next, pass } from '../penny/passing.js';

const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('every note is for someone at the table, one each, and nobody holds their own', () => {
  for (let seed = 1; seed < 200; seed++) {
    const table = deal(seeded(seed));
    assert.deepEqual([...table.holds].sort(), [0, 1, 2, 3, 4, 5]);
    table.holds.forEach((to, seat) => assert.notEqual(to, seat, `seat ${seat} was dealt its own note`));
    assert.ok(table.open.every((open) => !open));
  }
});

test('your own note comes back to you before the end: to go on, it has to be given away', () => {
  for (let seed = 1; seed < 200; seed++) {
    const table = deal(seeded(seed));
    // pass each note to whom it is for, as far as that goes
    while (table.holds[YOU] !== YOU) pass(table, table.holds[YOU]);
    assert.equal(isDone(table), false, 'everyone had theirs before yours came back');
    const waiting = table.open.filter((open, seat) => seat !== YOU && !open).length;
    assert.ok(waiting >= 2, 'the other round has two or three in it');
  }
});

test('a note is only passed for a note: given to someone, theirs comes back', () => {
  const table = { holds: [2, 0, 1, 4, 5, 3], open: new Array(SEATS).fill(false) };
  assert.deepEqual(pass(table, 1), { to: 1, gave: 2, got: 0, opened: false, done: false });
  assert.deepEqual(table.holds, [0, 2, 1, 4, 5, 3]);
  assert.deepEqual(pass(table, 2), { to: 2, gave: 0, got: 1, opened: false, done: false });
  assert.deepEqual(pass(table, 1), { to: 1, gave: 1, got: 2, opened: true, done: false });
  assert.equal(canPass(table, 1), false, 'an opened note is kept');
  assert.equal(pass(table, 1), null);
  assert.equal(pass(table, YOU), null, 'not to yourself');
});

test('followed to the end, every note is opened, yours last', () => {
  for (let seed = 1; seed < 100; seed++) {
    const table = deal(seeded(seed));
    let steps = 0;
    let last = null;
    while (!isDone(table)) {
      last = pass(table, next(table));
      assert.ok(last, 'next() names someone a note can be passed to');
      assert.ok(++steps <= 7, 'six notes take at most seven passes this way');
    }
    assert.equal(last.done, true);
    assert.equal(table.holds[YOU], YOU);
    assert.ok(table.open.every(Boolean));
    assert.equal(next(table), null);
  }
});
