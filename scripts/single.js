/* Puts the editor and the library in one file, dist/editor.html, which opens with a double click. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { bundle } from '../src/page/bundle.js';
import { VIEWER } from '../src/page/page.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const START = 'editor/editor.js',
  script = await bundle(START, read),
  /* the editor can't read its own files when it is one file, so it carries the code for "Save as web page" as text */
  viewer = await bundle(VIEWER, read);
if (/<\/script|<!--/i.test(script + viewer)) throw new Error('The code has a tag in it that would end the script too early.');

/* styles and code go inside the page */
const page = read('index.html')
  .replace(/<link rel="stylesheet" href="([\w/]+\.css)" \/>/g, (_, path) => `<style>\n${read(path)}</style>`)
  .replace(
    `<script type="module" src="${START}"></script>`,
    () => `<script type="text/plain" id="viewer">\n${viewer}</script>\n    <script type="module">\n${script}</script>`,
  );
if (/(?:src|href)="editor\//.test(page)) throw new Error('index.html has changed, so scripts/single.js needs an update.');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/editor.html', import.meta.url), page);
console.log('Saved dist/editor.html');
