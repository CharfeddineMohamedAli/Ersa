import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('the one-file editor is valid code with nothing left to import', () => {
  execFileSync('node', [fileURLToPath(new URL('../scripts/single.js', import.meta.url))]);
  const page = readFileSync(new URL('../dist/editor.html', import.meta.url), 'utf8');
  const code = page.slice(page.indexOf('<script type="module">') + 22, page.lastIndexOf('</script>'));
  assert.doesNotMatch(code, /^\s*(import|export) /m);
  const folder = mkdtempSync(join(tmpdir(), 'ersa-'));
  try {
    writeFileSync(join(folder, 'page.mjs'), code);
    execFileSync('node', ['--check', join(folder, 'page.mjs')]);
  } finally {
    rmSync(folder, { recursive: true });
  }
});
