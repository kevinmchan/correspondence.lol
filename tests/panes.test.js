import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SIDE, allGreen, greens, start, tap, turnedBy, wayToGreen } from '../penny/panes.js';

// The panes Dot is caught behind (penny/dot.js): easy, and never spoilt.

test('a tap turns its pane and the panes beside it, and only those', () => {
  assert.deepEqual(turnedBy(4).sort(), [1, 3, 4, 5, 7]);
  assert.deepEqual(turnedBy(0).sort(), [0, 1, 3]);
  assert.deepEqual(turnedBy(8).sort(), [5, 7, 8]);
  const panes = new Array(SIDE * SIDE).fill(true);
  assert.deepEqual(tap(tap(panes, 2), 2), panes, 'a tap twice is no tap');
  assert.equal(panes.every(Boolean), true, 'a tap leaves the panes it was given as they were');
});

test('it begins wrong, and two taps from green: the two corners', () => {
  const first = start();
  assert.equal(allGreen(first), false);
  assert.equal(greens(first), 3, 'six panes to put right, in two small shapes');
  assert.deepEqual(wayToGreen(first).sort(), [0, 8]);
  assert.equal(allGreen([0, 8].reduce(tap, first)), true);
});

test('no tap ever spoils it: from wherever the panes are, there is a way to green', () => {
  for (let set = 0; set < 1 << (SIDE * SIDE); set++) {
    const panes = [...Array(SIDE * SIDE).keys()].map((cell) => Boolean(set & (1 << cell)));
    const way = wayToGreen(panes);
    assert.ok(way, `no way from ${set.toString(2)}`);
    assert.equal(allGreen(way.reduce(tap, panes)), true);
  }
});
