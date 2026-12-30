/* Puts the editor and the library in one file, dist/editor.html, which opens with a double click. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
/* every file after the ones it needs, starting from what the editor uses */
const order = [];
const add = name => {
  if (order.includes(name)) return;
  for (const [, needs] of read(`src/${name}.js`).matchAll(/^import [^;]*from '\.\/(\w+)\.js';/gm)) add(needs);
  order.push(name);
};
for (const name of ['words', 'guide', 'examples', 'topics', 'highlight', 'write', 'storyboard', 'models', 'engine']) add(name);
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
const code = read('editor/editor.js'),
  imported = /import \{([^}]*)\} from '\.\.\/src\/index\.js';/;
for (const [, name] of imported.exec(code)[1].matchAll(/(\w+)(?: as \w+)?,/g))
  if (!new RegExp(`const \\{[^}]*\\b${name}\\b[^}]*\\} = \\(\\(\\) =>`).test(library))
    throw new Error(`The page needs ${name}, so add its file to the list in scripts/single.js.`);
/* the library keeps its names to itself, so the page can use the same ones */
const wanted = imported.exec(code)[1].replace(/(\w+) as (\w+)/g, '$1: $2'),
  given = [...wanted.matchAll(/(?:^|,)\s*(\w+)/g)].map(m => m[1]);
const script = code.replace(imported, () => `const {${wanted}} = (() => {\n${library}\nreturn { ${given.join(', ')} };\n})();`);
if (/^\s*(export|import) /m.test(script)) throw new Error('An import or export was left in the page.');
/* styles and code go inside the page */
const page = read('index.html')
  .replace(/<link rel="stylesheet" href="([\w/]+\.css)" \/>/g, (_, path) => `<style>\n${read(path)}</style>`)
  .replace('<script type="module" src="editor/editor.js"></script>', () => `<script type="module">\n${script}</script>`);
if (/(?:src|href)="editor\//.test(page)) throw new Error('index.html has changed, so scripts/single.js needs an update.');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/editor.html', import.meta.url), page);
console.log('Saved dist/editor.html');
