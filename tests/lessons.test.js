import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, NUDGES, STEPS, judge, lessonFor, nudgeFor } from '../jam/lessons.js';
import { STEPS as BOARD } from '../jam/beat.js';

const pulse = LESSONS.find((lesson) => lesson.id === 'pulse');

test('a lesson is a row of the board', () => {
  assert.equal(STEPS, BOARD);
  for (const lesson of LESSONS) {
    assert.ok(lesson.steps.length > 0 && lesson.steps.every((step) => Number.isInteger(step) && step >= 0 && step < STEPS), lesson.id);
    assert.equal(lesson.counts.length, lesson.steps.length, lesson.id);
    assert.equal(judge(lesson, lesson.steps), 'done', lesson.id);
    for (const row of lesson.given ?? []) assert.notEqual(row.sound, lesson.sound, `${lesson.id}: what is given is on a row of its own`);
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
  for (const line of [...LESSONS.map((lesson) => lesson.means), ...LESSONS.flatMap((lesson) => Object.values(lesson.nudges ?? {})), ...Object.values(NUDGES)]) {
    assert.ok(line.length <= 90, line);
    const sentences = line.split(/[.?!]\s*/).filter(Boolean);
    for (const sentence of sentences) assert.ok(sentence.split(/\s+/).length <= 12, `a long sentence: ${sentence}`);
  }
});

test('the backbeat is a snare on beats two and four, over the pulse', () => {
  const backbeat = LESSONS.find((lesson) => lesson.id === 'backbeat');
  assert.deepEqual(backbeat.steps, [2, 6]);
  assert.deepEqual(backbeat.given, [{ sound: pulse.sound, steps: pulse.steps }], 'the lesson before is there already');
  assert.equal(judge(backbeat, [2, 6]), 'done');
  assert.equal(judge(backbeat, [0, 4]), 'shifted', 'on one and three');
  assert.equal(judge(backbeat, [2]), 'on');
  assert.equal(judge(backbeat, [2, 5]), 'on');
  assert.equal(judge(backbeat, [2, 4, 6]), 'many');
  assert.equal(nudgeFor(backbeat, 'shifted'), NUDGES.shifted);
  assert.match(nudgeFor(pulse, 'shifted'), /first tile/, 'the pulse says its own');
  assert.equal(nudgeFor(pulse, 'on'), '');
});

test('the lesson that opens: the one asked for by number, or else the first not yet made', () => {
  const [first, second] = LESSONS;
  assert.equal(lessonFor(null, []), first);
  assert.equal(lessonFor(null, [first.id]), second);
  assert.equal(lessonFor('1', [first.id]), first, 'one made already can be asked for again');
  assert.equal(lessonFor('2', []), second);
  assert.equal(lessonFor('99', [first.id]), second, 'a number there is no lesson for');
  assert.equal(lessonFor(null, [first.id, second.id]), LESSONS[2]);
  assert.equal(lessonFor('', LESSONS.map((lesson) => lesson.id)), first, 'all made: from the first again');
});

test('the offbeat is a hat between the beats, over the pulse and the backbeat', () => {
  const offbeat = LESSONS.find((lesson) => lesson.id === 'offbeat');
  assert.deepEqual(offbeat.steps, [1, 3, 5, 7]);
  assert.deepEqual(offbeat.given, LESSONS.slice(0, 2).reverse().map((lesson) => ({ sound: lesson.sound, steps: lesson.steps })), 'the lessons before are there already');
  assert.equal(judge(offbeat, [1, 3, 5, 7]), 'done');
  assert.equal(judge(offbeat, [0, 2, 4, 6]), 'shifted', 'on the beats');
  assert.match(nudgeFor(offbeat, 'shifted'), /between the kicks/);
  assert.equal(judge(offbeat, [1, 3, 5]), 'on');
  assert.equal(judge(offbeat, [0, 1, 2, 3, 4, 5, 6, 7]), 'many');
});
