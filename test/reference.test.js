import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMMANDS } from '../reference/commands.js';
import { FUNCTIONS } from '../src/engine/formula.js';
import { check, FORMATS } from '../src/index.js';
import { TYPES, VERBS } from '../src/language/words.js';

test('every command has its own name', () => {
  assert.equal(new Set(COMMANDS.map(c => c.id)).size, COMMANDS.length);
});

test('the page explains every word of the language', () => {
  const explained = new Set(COMMANDS.flatMap(c => c.for ?? []));
  assert.deepEqual(
    [...TYPES, ...VERBS].filter(word => !explained.has(word)),
    [],
  );
});

test('the page names every function of a formula', () => {
  const text = COMMANDS.flatMap(c => c.add ?? [])
    .flat()
    .join(' ');
  assert.deepEqual(
    FUNCTIONS.filter(name => !new RegExp(`\\b${name}\\b`).test(text)),
    [],
  );
});

for (const { id, script } of COMMANDS)
  if (script)
    test(`the example for "${id}" is clean`, () => {
      for (const format of Object.keys(FORMATS)) {
        const { problems, duration } = check(script, { format });
        assert.ok(duration > 0);
        assert.deepEqual(problems, [], format);
      }
    });
