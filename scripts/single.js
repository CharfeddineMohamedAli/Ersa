/* Puts the editor and the library in one file, dist/editor.html, which opens with a double click. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const order = [
  'equation',
  'formula',
  'icons',
  'plots',
  'space',
  'world',
  'solids',
  'models',
  'simulate',
  'words',
  'data',
  'motion',
  'natural',
  'guide',
  'examples',
  'write',
  'extras',
  'storyboard',
  'engine',
];
for (const name of order)
  for (const [, needs] of read(`src/${name}.js`).matchAll(/^import [^;]*from '\.\/(\w+)\.js';/gm))
    if (!order.slice(0, order.indexOf(name)).includes(needs))
      throw new Error(`src/${name}.js needs src/${needs}.js, so put "${needs}" before it in scripts/single.js.`);
const library = order
  .map(name =>
    read(`src/${name}.js`)
      .replace(/^import [^;]*;\n/gm, '')
      .replace(/^export (const|(?:async )?function) (\w+)/gm, '$1 $2'),
  )
  .map((code, i) => {
    const own = [...read(`src/${order[i]}.js`).matchAll(/^export (?:const|(?:async )?function) (\w+)/gm)].map(m => m[1]);
    const extra = order[i] === 'words' ? ['TYPES', 'VERBS', 'RESERVED'] : [];
    const all = [...own, ...extra].join(', ');
    return `/* src/${order[i]}.js */\nconst { ${all} } = (() => {\n${code}\nreturn { ${all} };\n})();\n`;
  })
  .join('\n');
const page = read('index.html').replace(/import \{[^}]*\} from '\.\/src\/index\.js';/, () => `${library}\nconst EX = EXAMPLES;`);
if (page.includes("from './src/")) throw new Error('The import in index.html has changed, so scripts/single.js needs an update.');
if (/^\s*(export|import) /m.test(page.slice(page.indexOf('<script type="module">'))))
  throw new Error('An import or export was left in the page.');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/editor.html', import.meta.url), page);
console.log('Saved dist/editor.html');
