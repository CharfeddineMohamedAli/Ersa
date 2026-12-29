import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LESSONS } from '../learn/lessons.js';
import { check, FORMATS } from '../src/index.js';

test('every lesson has its own name', () => {
  assert.equal(new Set(LESSONS.map(l => l.id)).size, LESSONS.length);
});

for (const lesson of LESSONS)
  test(`lesson "${lesson.title}" ${lesson.broken ? 'has a mistake to fix' : 'is clean'}`, () => {
    for (const format of Object.keys(FORMATS)) {
      const { problems, duration } = check(lesson.script, { format });
      assert.ok(duration > 0);
      if (lesson.broken) assert.ok(problems.length);
      else assert.deepEqual(problems, []);
    }
  });
