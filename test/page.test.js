import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderPage } from '../node/render.js';
import { bundle } from '../src/page/bundle.js';
import { fileNameOf, titleOf, webPage } from '../src/page/page.js';

const folder = mkdtempSync(join(tmpdir(), 'ersa-'));
after(() => rmSync(folder, { recursive: true }));
const film = page => JSON.parse(/<script type="application\/json" id="film">(.*?)<\/script>/s.exec(page)[1]);

test('the page has working code inside and loads nothing from outside', async () => {
  const page = await renderPage({ script: 'circle c\ndraw c', format: 'tall' }),
    code = page.slice(page.indexOf('<script type="module">') + 22, page.lastIndexOf('</script>'));
  assert.doesNotMatch(code, /^\s*(import|export) /m);
  writeFileSync(join(folder, 'viewer.mjs'), code);
  execFileSync('node', ['--check', join(folder, 'viewer.mjs')]);
  assert.match(page, /default-src 'none'/);
  assert.doesNotMatch(page, /<(?:script|img|link|iframe)[^>]+(?:src|href)=/);
  assert.equal(film(page).format, 'tall');
  assert.equal(page.match(/<\/script>/g).length, 2);
});

test('a script from a stranger can not add anything to the page', () => {
  const script = 'title "</script><script>alert(1)</script>"\ntext t "<!-- <b> & \u2028"\nshow t',
    page = webPage({ code: '', script, language: '"><img src=x onerror=alert(1)>' });
  assert.equal(film(page).script, script);
  assert.equal(page.match(/<script/g).length, 2);
  assert.doesNotMatch(page, /<img|<b>|<!--/);
});

test('the page carries the files that its script uses', async () => {
  const picture = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  writeFileSync(join(folder, 'dot.png'), picture);
  writeFileSync(join(folder, 'other.png'), picture);
  mkdirSync(join(folder, 'in'));
  writeFileSync(join(folder, 'out.png'), picture);
  writeFileSync(join(folder, 'd.csv'), 'month,sales\nJan,3');
  writeFileSync(join(folder, 'hum.mp3'), 'sound');
  const made = film(
    await renderPage({ script: 'image p "dot.png"\ndata d "d.csv"\ndraw p', folder, audio: join(folder, 'hum.mp3') }),
  );
  assert.deepEqual(made.images, { 'dot.png': `data:image/png;base64,${picture.toString('base64')}` });
  assert.equal(made.data['d.csv'], 'month,sales\nJan,3\n');
  assert.equal(made.audio, `data:audio/mpeg;base64,${btoa('sound')}`);
  await assert.rejects(
    renderPage({ script: 'image p "../secret.png"\ndraw p', folder: join(folder), audio: 'none.mp3' }),
    /audio file/,
  );
});

test('large files fit inside', () => {
  const data = new Uint8Array(300000).map((_, i) => i % 251),
    page = webPage({ code: '', script: '', images: { 'a.png': data } });
  assert.deepEqual(new Uint8Array(Buffer.from(film(page).images['a.png'].split(',')[1], 'base64')), data);
});

test('the title of the page and its file name come from the script', () => {
  assert.equal(titleOf('circle c\ntitle "Why is the sky blue?"\ntext t "no"'), 'Why is the sky blue?');
  assert.equal(titleOf('text q “Olá” at top'), 'Olá');
  assert.equal(titleOf('circle c\ndraw c'), 'Animation');
  assert.equal(fileNameOf('Ação: 2 > 1?'), 'Ação 2 1.html');
  assert.equal(fileNameOf('../../???'), 'Animation.html');
});

test('the bundler notices a name that is not there', async () => {
  const files = { 'a/one.js': "import { two as b } from '../b/two.js';\nb();\n", 'b/two.js': 'export const three = 3;\n' };
  await assert.rejects(
    bundle('a/one.js', path => files[path]),
    /a\/one.js needs two from ..\/b\/two.js/,
  );
  files['b/two.js'] = 'export const two = () => (globalThis.ran = 1);\n';
  new Function(await bundle('a/one.js', path => files[path]))();
  assert.equal(globalThis.ran, 1);
});

test('the command makes a page', () => {
  const script = join(folder, 'my.scene'),
    out = join(folder, 'my.html');
  writeFileSync(script, 'title "Hi"\ncircle c\ndraw c');
  const said = execFileSync('node', [fileURLToPath(new URL('../bin/ersa.js', import.meta.url)), 'page', script, '-o', out], {
    encoding: 'utf8',
  });
  assert.match(said, /Saved/);
  assert.match(readFileSync(out, 'utf8'), /<title>Hi<\/title>/);
});
