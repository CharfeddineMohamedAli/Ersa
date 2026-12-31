/* Puts the editor and the library in one file, dist/editor.html, which opens with a double click. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const START = 'editor/editor.js';
/* import { a, b as c } from './file.js';   import './file.js';   export { a } from './file.js'; */
const IMPORT = /^import (?:\{([^}]*)\} from )?'(\.[^']+)';\n/gm,
  PASSED = /^export \{([^}]*)\} from '(\.[^']+)';\n/gm,
  OWN = /^export (?:const|let|(?:async )?function) ([\w$]+)/gm,
  LIST = /^export (?:const|let) [^;]*?;\n/gms;
const at = (from, path) => posix.normalize(posix.join(posix.dirname(from), path)),
  names = text =>
    text
      .split(',')
      .map(q => q.trim())
      .filter(Boolean);

/* every file after the ones it needs */
const order = [];
const add = path => {
  if (order.includes(path)) return;
  const code = read(path);
  for (const [, , needs] of [...code.matchAll(IMPORT), ...code.matchAll(PASSED)]) add(at(path, needs));
  order.push(path);
};
add(START);
const called = path => `file${order.indexOf(path)}`;

/* the names that "export const a = 1, b = 2;" gives away: the first one, and those after a comma on lines of their own */
const shared = code => [
  ...[...code.matchAll(OWN)].map(m => m[1]),
  ...[...code.matchAll(LIST)].flatMap(([text]) => [...text.matchAll(/,\n  ([\w$]+) = /g)].map(m => m[1])),
];
/* each file keeps its names to itself and hands over what it exports, so that no two can clash */
const pack = path => {
  const code = read(path),
    give = [
      ...shared(code),
      ...[...code.matchAll(PASSED)].flatMap(([, list, from]) =>
        names(list).map(q => {
          const [name, as = name] = q.split(' as ');
          return `${as}: ${called(at(path, from))}.${name}`;
        }),
      ),
    ];
  const body = code
    .replace(IMPORT, (_, list, from) =>
      list ? `const { ${names(list.replace(/ as /g, ': ')).join(', ')} } = ${called(at(path, from))};\n` : '',
    )
    .replace(PASSED, '')
    .replace(/^export (?=const|let|async|function)/gm, '');
  if (/^\s*(export|import) /m.test(body)) throw new Error(`An import or export was left in ${path}.`);
  for (const [, list, from] of code.matchAll(IMPORT))
    for (const q of names(list ?? '')) {
      const name = q.split(' as ')[0],
        there = read(at(path, from));
      if (
        ![...shared(there), ...[...there.matchAll(PASSED)].flatMap(m => names(m[1]).map(w => w.split(' as ').at(-1)))].includes(
          name,
        )
      )
        throw new Error(`${path} needs ${name} from ${from}, which doesn't have it.`);
    }
  if (path === START) return `/* ${path} */\n${body}`;
  return `/* ${path} */\nconst ${called(path)} = (() => {\n${body}\nreturn { ${give.join(', ')} };\n})();\n`;
};
const script = order.map(pack).join('\n');

/* styles and code go inside the page */
const page = read('index.html')
  .replace(/<link rel="stylesheet" href="([\w/]+\.css)" \/>/g, (_, path) => `<style>\n${read(path)}</style>`)
  .replace(`<script type="module" src="${START}"></script>`, () => `<script type="module">\n${script}</script>`);
if (/(?:src|href)="editor\//.test(page)) throw new Error('index.html has changed, so scripts/single.js needs an update.');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/editor.html', import.meta.url), page);
console.log('Saved dist/editor.html');
