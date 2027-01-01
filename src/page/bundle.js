/* Joins a file of Ersa and everything it needs into one piece of code. Works in Node and in a browser. */
/* import { a, b as c } from './file.js';   import './file.js';   export { a } from './file.js'; */
const IMPORT = /^import (?:\{([^}]*)\} from )?'(\.[^']+)';\n/gm,
  PASSED = /^export \{([^}]*)\} from '(\.[^']+)';\n/gm,
  OWN = /^export (?:const|let|class|(?:async )?function) ([\w$]+)/gm,
  LIST = /^export (?:const|let) [^;]*?;\n/gms;
const at = (from, path) => new URL(path, `file:///${from}`).pathname.slice(1),
  names = text =>
    text
      .split(',')
      .map(q => q.trim())
      .filter(Boolean);

/* the names that "export const a = 1, b = 2;" gives away: the first one, and those after a comma on lines of their own */
const shared = code => [
  ...[...code.matchAll(OWN)].map(m => m[1]),
  ...[...code.matchAll(LIST)].flatMap(([text]) => [...text.matchAll(/,\n  ([\w$]+) = /g)].map(m => m[1])),
];

/** Gives the code. "start" is the path of the first file, and read(path) gives the text of any file. */
export async function bundle(start, read) {
  const files = new Map();
  const load = async path => {
    if (files.has(path)) return;
    files.set(path, null);
    const code = await read(path);
    files.set(path, code);
    await Promise.all([...code.matchAll(IMPORT), ...code.matchAll(PASSED)].map(([, , needs]) => load(at(path, needs))));
  };
  await load(start);

  /* every file after the ones it needs */
  const order = [];
  const add = path => {
    if (order.includes(path)) return;
    const code = files.get(path);
    for (const [, , needs] of [...code.matchAll(IMPORT), ...code.matchAll(PASSED)]) add(at(path, needs));
    order.push(path);
  };
  add(start);
  const called = path => `file${order.indexOf(path)}`;

  /* each file keeps its names to itself and hands over what it exports, so that no two can clash */
  const pack = path => {
    const code = files.get(path),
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
      .replace(/^export (?=const|let|class|async|function)/gm, '');
    if (/^\s*(export|import) /m.test(body)) throw new Error(`An import or export was left in ${path}.`);
    for (const [, list, from] of code.matchAll(IMPORT))
      for (const q of names(list ?? '')) {
        const name = q.split(' as ')[0],
          there = files.get(at(path, from));
        if (
          ![...shared(there), ...[...there.matchAll(PASSED)].flatMap(m => names(m[1]).map(w => w.split(' as ').at(-1)))].includes(
            name,
          )
        )
          throw new Error(`${path} needs ${name} from ${from}, which doesn't have it.`);
      }
    if (path === start) return `/* ${path} */\n${body}`;
    return `/* ${path} */\nconst ${called(path)} = (() => {\n${body}\nreturn { ${give.join(', ')} };\n})();\n`;
  };
  return order.map(pack).join('\n');
}
