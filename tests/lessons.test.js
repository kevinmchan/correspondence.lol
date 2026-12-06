import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, NUDGES, STEPS, judge } from '../jam/lessons.js';
import { STEPS as BOARD } from '../jam/beat.js';

const pulse = LESSONS.find((lesson) => lesson.id === 'pulse');

test('a lesson is a row of the board', () => {
  assert.equal(STEPS, BOARD);
  for (const lesson of LESSONS) {
    assert.ok(lesson.steps.length > 0 && lesson.steps.every((step) => Number.isInteger(step) && step >= 0 && step < STEPS), lesson.id);
    assert.equal(lesson.counts.length, lesson.steps.length, lesson.id);
    assert.equal(judge(lesson, lesson.steps), 'done', lesson.id);
  }
});

test('the pulse is a note on each of the four beats, and nothing else', () => {
  assert.deepEqual(pulse.steps, [0, 2, 4, 6]);
  assert.equal(judge(pulse, [6, 0, 4, 2]), 'done', 'in any order');
  assert.equal(judge(pulse, []), 'on');
  assert.equal(judge(pulse, [0, 2, 4]), 'on');
  assert.equal(judge(pulse, [0, 2, 4, 5]), 'on', 'four notes, not the four');
  assert.equal(judge(pulse, [1, 3, 5, 7]), 'shifted', 'every other step, begun between the beats');
  assert.equal(judge(pulse, [0, 2, 4, 6, 7]), 'many');
  assert.equal(judge(pulse, [0, 1, 2, 3, 4, 5, 6, 7]), 'many');
});

test('what is said about a lesson is short, and easy to read', () => {
  for (const line of [...LESSONS.map((lesson) => lesson.means), ...Object.values(NUDGES)]) {
    assert.ok(line.length <= 90, line);
    const sentences = line.split(/[.?!]\s*/).filter(Boolean);
    for (const sentence of sentences) assert.ok(sentence.split(/\s+/).length <= 12, `a long sentence: ${sentence}`);
  }
});
