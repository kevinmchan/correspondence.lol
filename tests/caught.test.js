import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countSolutions } from '../postmarks/game.js';
import { GREEN, MAP, certain, crossedBy, inGreen, isPost } from '../vee/caught.js';

// The map Stamp is caught in (vee/stamp.js): a fair game of Postmarks, and an easy one.

const districts = MAP.regions.map((region) => [...new Set(MAP.regions)].indexOf(region));

test('it is a fair game: one post in each colour, row and column, none touching, and only one way to place them', () => {
  assert.equal(countSolutions(MAP.n, districts, 2), 1);
  const rowOf = (cell) => Math.floor(cell / MAP.n);
  const colOf = (cell) => cell % MAP.n;
  assert.equal(new Set(MAP.posts.map(rowOf)).size, MAP.n);
  assert.equal(new Set(MAP.posts.map(colOf)).size, MAP.n);
  assert.equal(new Set(MAP.posts.map((cell) => MAP.regions[cell])).size, MAP.n);
  for (const a of MAP.posts) for (const b of MAP.posts) if (a !== b) assert.ok(Math.max(Math.abs(rowOf(a) - rowOf(b)), Math.abs(colOf(a) - colOf(b))) > 1);
  assert.ok(MAP.posts.every(isPost) && !isPost(0));
});

test('it is easy: one square is certain from the start, and every post after it in turn, the green one second', () => {
  const found = [];
  const order = [];
  while (found.length < MAP.n) {
    const sure = certain(found);
    assert.ok(sure.length > 0, `nothing certain after ${JSON.stringify(found)}`);
    assert.ok(sure.every(isPost), 'what is certain is always a post');
    found.push(sure[0]);
    order.push(sure[0]);
  }
  assert.equal(certain([]).length, 1, 'one place to begin');
  assert.equal(order.findIndex(inGreen), 1, 'Stamp is freed part of the way through');
  assert.equal(MAP.regions.filter((region) => region === GREEN).length, 5);
});

test('a post takes out its colour, its row and column, and what touches it', () => {
  const out = crossedBy(21);
  assert.ok(out.includes(20) && out.includes(1) && out.includes(15) && out.includes(17));
  assert.ok(!out.includes(21) && !out.includes(12));
});
