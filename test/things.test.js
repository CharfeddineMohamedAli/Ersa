import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TYPES } from '../src/language/words.js';
import { THINGS } from '../src/things/index.js';

const DOES = ['make', 'word', 'finish', 'turn', 'data', 'tint', 'cut', 'size', 'simulate', 'pen'],
  HABITS = ['ink', 'glow', 'fits', 'spins', 'rotates', 'words', 'loose'],
  list = readFileSync(new URL('../src/things/index.js', import.meta.url), 'utf8');

test('the files of the things only say what the list explains', () => {
  for (const [type, thing] of Object.entries(THINGS)) {
    for (const key of Object.keys(thing)) {
      assert.ok([...DOES, ...HABITS].includes(key), `${type} has "${key}", which src/things/index.js doesn't explain`);
      if (DOES.includes(key)) assert.equal(typeof thing[key], 'function', `${type}.${key}`);
    }
    /* a space draws its surfaces itself */
    assert.ok(thing.pen || type === 'surface', `${type} can't be drawn`);
  }
  for (const key of [...DOES, ...HABITS]) assert.match(list, new RegExp(`^ \\*   ${key}\\b`, 'm'));
});

test('every thing except your own objects is a word of the language', () => {
  assert.deepEqual([...TYPES, 'custom'].sort(), Object.keys(THINGS).sort());
});

test('the files that the readme lists are there', () => {
  const root = new URL('../', import.meta.url),
    files = [...readFileSync(new URL('README.md', root), 'utf8').matchAll(/^\| `([^`]+)`/gm)].map(m => m[1]);
  for (const name of files.filter(q => /[./]/.test(q) && !/\s/.test(q))) assert.ok(existsSync(new URL(name, root)), name);
});
