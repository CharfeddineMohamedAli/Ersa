import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { check, readTable, writeScript } from '../src/index.js';
import { createEngine } from '../src/engine/engine.js';
import { holds } from '../src/language/data.js';

const messages = (script, options) => check(script, options).problems.map(p => `${p.line}: ${p.message}`);
const g = new Proxy(
  { font: '10px x' },
  { get: (o, k) => (k === 'measureText' ? t => ({ width: t.length * 10 }) : (o[k] ?? (() => {}))) },
);
const last = (script, data) => {
  const film = createEngine({ getContext: () => g }, { data }).compile(script);
  assert.deepEqual(film.probs, []);
  return film.steps.at(-1).b;
};
const SHOP = 'data d\nmonth, sales, Total cost\nJan, 30, 12\nFeb, 45, 20\nMar, 40, 25\nend\n';

test('reads the kinds of files that spreadsheets save', () => {
  assert.deepEqual(readTable('\uFEFFName,Age\r\n"Silva, Ana",30\r\nRui,25\r\n').rows, [
    ['Silva, Ana', 30],
    ['Rui', 25],
  ]);
  assert.deepEqual(readTable('a;b\n1,5;x\n"2";"say ""hi"""').rows, [
    [1.5, 'x'],
    [2, 'say "hi"'],
  ]);
  assert.deepEqual(readTable('a\tb\n$1,250.50\t12%').rows, [[1250.5, 12]]);
  assert.deepEqual(readTable('Total Sales (€),Total sales,Preço\n1,2,3').columns, ['total_sales', 'total_sales_2', 'preço']);
  assert.throws(() => readTable('a, b'), /at least one more row/);
});

test('makes bars, graphs, curves and tables from data', () => {
  const b = last(
    `${SHOP}bars b from d month sales top 2\ngraph g from d month sales, y 0 to 60\ncurve k from d month total_cost on g\ntable t from d rows 2 to 3\ngraph s from d sales total_cost points\ndraw b\nfade b\ndraw g\ndraw k\nfade g\ndraw t\nfade t\ndraw s`,
  );
  assert.deepEqual(
    [b.get('b').names, b.get('b').vals],
    [
      ['Feb', 'Mar'],
      [45, 40],
    ],
  );
  assert.deepEqual([b.get('g').labels, b.get('g').x0, b.get('g').x1, b.get('g').y1], [['Jan', 'Feb', 'Mar'], 1, 3, 60]);
  assert.equal(b.get('g').fn(1.5), 37.5);
  assert.equal(b.get('k').fn(3), 25);
  assert.deepEqual(b.get('t').rows, [
    ['month', 'sales', 'Total cost'],
    ['Feb', '45', '20'],
    ['Mar', '40', '25'],
  ]);
  assert.equal(b.get('s').spots.length, 3);
});

test('data can change what is on screen', () => {
  const b = last(`${SHOP}bars b from d month sales\ndraw b\nturn b into d month total_cost`);
  assert.deepEqual(b.get('b').vals, [12, 20, 25]);
  const c = last(`${SHOP}graph g from d month sales\ndraw g\nturn g into d month total_cost`);
  assert.equal(c.get('g').fn(2), 20);
});

test('fills in values, and repeats once for each row', () => {
  const b = last(
    `${SHOP}text q "Best: {d.sales.max}, all: {d.sales.sum}, mean: {round(d.sales.average)}, rows: {d.count}"\nshow q\nfade q\nrepeat d as i\ntext t{i} "{d.month} {d.sales * 2}" at {i * 20}% 50%, size 0.3\nshow t{i}\nend`,
  );
  assert.equal(b.get('q').text, 'Best: 45, all: 115, mean: 38, rows: 3');
  assert.deepEqual(
    [1, 2, 3].map(i => b.get(`t${i}`).text),
    ['Jan 60', 'Feb 90', 'Mar 80'],
  );
  assert.equal(
    last(`${SHOP}repeat d rows 2 to 3 as i\ntext t{i} "{d.month}" at {i * 20}% 50%\nshow t{i}\nend`).get('t1').text,
    'Feb',
  );
});

test('words from a file stay words', () => {
  const data = { 'Cities.csv': 'city,note\nPorto (north),"a ""big"" one"\nend,draw c' };
  const b = last(
    'data d "cities.csv"\nrepeat d as i\ntext t{i} "{d.city}: {d.note}" at {i * 30}% 50%, size 0.3\nshow t{i}\nend',
    data,
  );
  assert.equal(b.get('t1').text, "Porto (north): a 'big' one");
  assert.equal(b.get('t2').text, 'end: draw c');
});

test('answers questions', () => {
  const sheets = new Map([['d', readTable('city, n\nNew York, 5')]]);
  const ask = q => holds(q, ['i', 'speed'], [7, 2], { sheets, rows: { d: 0 } });
  for (const q of [
    'i > 3',
    'i >= 7',
    'i is odd',
    'i is prime',
    'i is not even',
    'i = 7',
    'i != 8',
    'i - 1 is a multiple of 3',
    'speed * 2 = 4',
    'd.n < i',
    'd.n is 5',
    'd.city is "New York"',
    'd.city is new york',
    'd.city is not Porto',
    'i > 9 or i is 7',
    'i > 3 and d.n > 4',
    'red is red',
  ])
    assert.equal(ask(q), true, q);
  for (const q of ['i < 3', 'i is even', 'i is not 7', 'i > 3 and i < 5', 'd.city is Porto', 'i is a multiple of 3'])
    assert.equal(ask(q), false, q);
  assert.throws(() => ask('i'), /if i > 3/);
  assert.throws(() => ask('d.city > 3'), /isn't a number/);
});

test('if, else if and else choose one way, also inside repeats and objects', () => {
  const b = last(
    'repeat 3 as i\ncircle c{i} at {i * 20}% 50%, size 0.2\ndraw c{i}\nif i = 1\ncolor c{i} red\nelse if i is 2\nif 1 > 0\ncolor c{i} green\nend\nelse\ncolor c{i} white\nend\nend',
  );
  assert.deepEqual(
    [1, 2, 3].map(i => b.get(`c${i}`).color),
    ['red', 'green', 'white'],
  );
  const flag = last(
    'define flag kind\nif {kind} is big\ncircle a at 50% 50%, size 90%\nelse\ncircle a at 50% 50%, size 20%\nend\nend\nflag x big\nflag y small\ndraw x and y',
  );
  assert.deepEqual([flag.get('x').parts[0].w, flag.get('y').parts[0].w], [0.9, 0.2]);
});

test('code inside a repeat may have its own if and end', () => {
  const b = last('repeat 1 as i\ncode c lua\n  if x then\n    y()\n  end\nend\ndraw c\nend');
  assert.equal(b.get('c').code.length, 3);
});

test('explains mistakes with data', () => {
  assert.match(messages('data d "x.csv"')[0], /no data file called "x.csv"/);
  assert.match(messages(`${SHOP}bars b from d month sale\ndraw b`)[0], /no column "sale". Did you mean "sales"/);
  assert.match(messages(`${SHOP}bars b from d\ndraw b`)[0], /Say which 2 columns/);
  assert.match(messages(`${SHOP}bars b from d sales month\ndraw b`)[0], /needs a number in every row/);
  assert.match(messages(`${SHOP}text q "{d.sales}"\nshow q`)[0], /needs a row/);
  assert.match(messages(`${SHOP}text q "{d.price.max}"\nshow q`)[0], /has no column "price"/);
  const long = `data d\na, b\n${Array.from({ length: 300 }, (_, i) => `n${i}, ${i}`).join('\n')}\nend\n`;
  assert.match(messages(`${long}table t from d\ndraw t`)[0], /room for 8 rows, and this has 300/);
  assert.match(messages(`${long}repeat d as i\nwait 1\nend`)[0], /up to 200 times/);
  assert.match(messages('if 1 > 0\nwait 1')[0], /if has no "end"/);
  assert.match(messages('else')[0], /no "if" above/);
});

test('an AI gets the names of the columns, and never the rows', async () => {
  let seen = '';
  await writeScript({
    ask: async prompt => ((seen = prompt), 'circle c\ndraw c'),
    test: check,
    topic: 'sales',
    data: { 'shop.csv': 'month,sales\nSecretmonth,98765' },
  });
  assert.match(seen, /"shop.csv": 1 rows?, with the columns month, sales/);
  assert.ok(!seen.includes('Secretmonth') && !seen.includes('98765'));
});

test('the example programs write clean scripts', () => {
  const folder = fileURLToPath(new URL('../docs/examples/', import.meta.url));
  const made = [execFileSync(process.execPath, [`${folder}primes.mjs`], { encoding: 'utf8' })];
  try {
    made.push(execFileSync('python3', [`${folder}balls.py`], { encoding: 'utf8' }));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  for (const script of made) assert.deepEqual(messages(script), []);
});
