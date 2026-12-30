import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { check } from '../src/index.js';

/* layout advice and unused things are fine here; every other message means that a line wasn't understood */
const advice = / at [\d.]+s\.|is made but never shown|is outside what the camera shows|is already on screen/;

for (const round of ['round-1', 'round-2', 'round-3', 'round-4'])
  test(`understands every script that an AI wrote in ${round}`, () => {
    const folder = new URL(`scripts/${round}/`, import.meta.url),
      files = readdirSync(folder);
    assert.equal(files.length, 20);
    for (const file of files) {
      const { problems, duration } = check(readFileSync(new URL(file, folder), 'utf8'));
      assert.ok(duration > 0, file);
      assert.deepEqual(
        problems.filter(p => !advice.test(p.message)),
        [],
        file,
      );
    }
  });
