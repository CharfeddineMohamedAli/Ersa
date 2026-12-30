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

test('"then" in the middle of a line makes two lines', () => {
  const start = 'pendulum p\n';
  assert.deepEqual(film(`${start}draw p, then run p for 6`), film(`${start}draw p\nrun p for 6`));
  assert.deepEqual(check('text t "first a, then b"\nshow t').problems, []);
});

test('what a script makes and never shows is shown for it', () => {
  const on = script =>
    film(script).steps.map(s =>
      s[2]
        .map(o => JSON.parse(o))
        .filter(o => o.alpha)
        .map(o => o.id)
        .join(' '),
    );
  /* where it is made, or together with what it stands next to */
  assert.deepEqual(on('circle c'), ['c']);
  assert.deepEqual(on('text t "Title" at top\ncircle c\ntext a "one" below c\ndraw c\nturn c into square'), [
    't',
    't c a',
    't c a',
  ]);
  assert.deepEqual(on('circle c\nsquare s right of c\ndraw c\ndraw s'), ['c', 'c s']);
  /* a path that only leads the way stays hidden */
  assert.deepEqual(
    on('plane p from -4 to 4\npath h "3cos(t), 3sin(t)" on p from 0 to 3\ncircle c, size 0.3\ndraw p\ndraw c\nmove c along h').at(
      -1,
    ),
    'p c',
  );
});

test('a plane or a space takes any range, and more names of colors work', () => {
  assert.deepEqual(film('plane p from -1 to 5\ndraw p'), film('plane p from -5 to 5\ndraw p'));
  assert.deepEqual(film('circle c teal\ndraw c'), film('circle c cyan\ndraw c'));
});

test('two things can change places', () => {
  const swap =
    'circle a at 30% 50%, size 0.5\ncircle b at 70% 50%, size 0.5\ntext s "1" at left\ntext t "2" at right\nfade s and t\n';
  assert.deepEqual(
    check('text s "1" at left\ntext t "2" at right\nshow s and t\nmove s to right\nwith move t to left').problems,
    [],
  );
  assert.match(check('text s "1" at left\ntext t "2" at right\nshow s and t\nmove s to right').problems[0].message, /overlaps/);
  assert.deepEqual(check(swap).problems, []);
});

test('a mistake after "with" leaves the line above alone', () => {
  const { problems, duration } = check('circle c\ndraw c\nwith move zebra to left');
  assert.equal(problems.length, 1);
  assert.ok(duration > 1);
});

test('molecules can be made and taken apart in many words', () => {
  const start = 'molecule w "H2O"\ndraw w\n';
  for (const [theirs, ours] of [
    ['take w apart', 'split w'],
    ['break w apart', 'split w'],
    ['split w into its atoms', 'split w'],
    ['separate the water molecule', 'split w'],
    ['split w\nput it back together', 'split w\njoin w'],
    ['split w\nassemble w', 'split w\njoin w'],
  ])
    assert.deepEqual(film(start + theirs), film(start + ours), theirs);
  assert.deepEqual(film('molecule w H2O\ndraw w'), film('molecule w "H2O"\ndraw w'));
  assert.deepEqual(check('draw a water molecule on the left\ndraw a molecule of methane on the right').problems, []);
  assert.deepEqual(check('draw a circle on the left\ndraw a circle on the right').problems, []);
  /* these words still work for other things */
  assert.deepEqual(check(`${START}join c and s\nsplit c into 8 slices`).problems, []);
  assert.match(check('molecule m "H2 + O2"\ndraw m\nturn m into "H2O"').problems[0].message, /can't appear or vanish/);
});
