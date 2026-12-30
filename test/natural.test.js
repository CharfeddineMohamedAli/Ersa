import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, createEngine } from '../src/index.js';

const state = { measureText: t => ({ width: t.length * 20 }) },
  g = new Proxy(state, { get: (o, k) => (k in o ? o[k] : () => {}) }),
  stand = () => ({ getContext: () => g });

/* the state of everything at the end of each step, without the line numbers */
const film = script => {
  const { steps, total } = createEngine(stand()).compile(script);
  return {
    total: +total.toFixed(3),
    steps: steps.map(s => [
      s.t0.toFixed(3),
      s.dur,
      [...s.b.values()].map(({ line, pen, sudden, name, ...o }) => JSON.stringify(o)),
    ]),
  };
};
const START = 'circle c left, size 0.5\nsquare s right, size 0.5\ndraw c and s\n';
const GRAPH = 'graph g "x^2" from -3 to 3\ntangent t on g at -2\ndraw g and t\n';

/* what people write, and the same thing in the words of the language */
for (const [start, theirs, ours] of [
  [START, 'turn c to square', 'turn c into square'],
  [START, 'change c into a square', 'turn c into square'],
  [START, 'hide c', 'fade c'],
  [START, 'fade out c', 'fade c'],
  [START, 'fade everything', 'fade c and s'],
  [START, 'make c red', 'color c red'],
  [START, 'turn c red', 'color c red'],
  [START, 'change the color of c to red', 'color c red'],
  [START, 'make c bigger', 'resize c to 0.75'],
  [START, 'move the circle to the top', 'move c to top'],
  [START, 'move c to the right of s', 'move c right of s'],
  [START, 'move c up by 10%', 'move c by 0% -10%'],
  [START, 'move c to top in 2 seconds', 'move c to top for 2'],
  [START, 'wait 2 seconds', 'wait 2'],
  [START, 'pause for 2s', 'wait 2'],
  [START, 'rotate c and s by 45 degrees', 'rotate c 45\nwith rotate s 45'],
  [START, 'spin c twice', 'spin c 2'],
  [START, 'highlight c', 'flash c'],
  [START, 'zoom to c', 'zoom in on c'],
  [START, 'colour c red\nat the same time move s to top', 'color c red\nwith move s to top'],
  [START, 'text a "Hi" under the circle\nshow a', 'text a "Hi" below c\nshow a'],
  [START, 'arrow a c to s\ndraw a', 'arrow a from c to s\ndraw a'],
  [GRAPH, 'move t to 2', 'turn t into 2'],
  [GRAPH, 'slide the tangent from -2 to 2 in 3 seconds', 'turn t into 2 for 3'],
  [
    '',
    'graph g x² from -pi to pi with numbers\ndraw g',
    'graph g "x^2" from -3.141592653589793 to 3.141592653589793, numbers\ndraw g',
  ],
  ['', 'plot g "f(x) = x^2" from -3 to 3\ndraw g', 'graph g "x^2" from -3 to 3\ndraw g'],
  ['', '1. red circle c on the left\n2. draw c.', 'circle c red at left\ndraw c'],
  ['', 'hexagon h\ndraw h', 'polygon h 6\ndraw h'],
])
  test(`"${theirs.replaceAll('\n', ' / ')}" is understood`, () => assert.deepEqual(film(start + theirs), film(start + ours)));

test('things work without a name', () => {
  const script = `draw a red circle on the left
draw a small blue circle on the right
connect the red circle and the blue circle
move the blue circle to the top
turn it into a green square
make it bigger
hide the red circle`;
  for (const format of ['wide', 'tall', 'square']) assert.deepEqual(check(script, { format }).problems, []);
});

test('a name that looks like something else stays a name', () => {
  for (const script of [
    'cube big, size 0.8\ntext t "?" below big\ndraw big\nshow t\nspin big',
    'circle a left\ncircle b right\ndraw a and b\nmove a to top\nfade a',
    'text top "Hello" at top\nshow top\nfade top',
    'text label "Hello"\nshow label',
  ])
    assert.deepEqual(check(script).problems, []);
});

test('it says so when a word could mean two things, or nothing', () => {
  const first = script => check(script).problems[0]?.message ?? '';
  assert.match(
    first('draw a red circle on the left\ndraw a blue circle on the right\nfade the circle'),
    /2 things .* red circle/,
  );
  assert.match(first('draw a dog'), /can't draw a "dog"/);
  assert.match(first('move the circle to top'), /no circle yet/);
  assert.match(first('make it red'), /nothing for "it"/);
});

test('any half-written line gives a message, not a crash', () => {
  const words = 'draw move turn make color grow the a red circle it to into and with for of on left 2 "x" everything'.split(' ');
  let seed = 7;
  const pick = () => words[(seed = (seed * 16807) % 2147483647) % words.length];
  for (let n = 0; n < 3000; n++) {
    const line = Array.from({ length: 1 + (n % 6) }, pick).join(' ');
    for (const { message } of check(`${START}${line}`).problems)
      assert.doesNotMatch(message, /undefined|is not a|Cannot read|NaN|\[object/, `${line}: ${message}`);
  }
});
