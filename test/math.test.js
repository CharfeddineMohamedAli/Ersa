import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/index.js';
import { createEngine } from '../src/engine.js';
import { formula, ownFunction } from '../src/engine/formula.js';
import { paintModel } from '../src/engine/models.js';
import { builder, toUnit } from '../src/engine/world.js';
import { typesetter } from '../src/engine/equation.js';
import { ticks } from '../src/engine/tools.js';
import { times } from '../src/things/plane.js';

const messages = script => check(script).problems.map(p => `${p.line}: ${p.message}`);
/* a canvas that only writes down what is drawn on it */
const recorder = () => {
  const drawn = [];
  const g = new Proxy(
    { font: '10px x', globalAlpha: 1 },
    {
      get: (o, k) =>
        k === 'measureText'
          ? t => ({ width: t.length * 0.5 * Number(/([\d.]+)px/.exec(o.font)[1]) })
          : k === 'fillText'
            ? (t, x, y) => drawn.push({ t, x, y, a: o.globalAlpha })
            : k in o
              ? o[k]
              : () => {},
    },
  );
  return { g, drawn };
};
const film = script => createEngine({ getContext: () => recorder().g }).compile(script);

test('sets LaTeX', () => {
  const { equation } = typesetter(recorder().g);
  for (const src of [
    '\\frac{d}{dx} e^{x^2} = 2x e^{x^2}',
    '\\int_0^\\infty e^{-x^2} \\, dx = \\frac{\\sqrt{\\pi}}{2}',
    '\\sum_{n=1}^{\\infty} \\frac{1}{n^2}',
    '\\left[ \\frac{a}{b} \\right]^2',
    "f''(x) = \\lim_{h \\to 0} g",
    '\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}',
    '\\begin{cases} x & \\text{if } x > 0 \\\\ -x \\end{cases}',
    '\\sqrt[3]{x} \\cdot \\vec{v} \\in \\mathbb{R}',
    '\\binom{n}{k}',
  ])
    assert.ok(equation(src, 80).w > 0, src);
});

test('explains LaTeX mistakes', () => {
  assert.match(messages('equation e "\\frac{1}{2"')[0], /missing "}"/);
  assert.match(messages('equation e "\\foo{1}"')[0], /isn't a LaTeX command/);
  assert.match(messages('equation e "\\left( x"')[0], /needs a \\right/);
  assert.match(messages('equation e "\\begin{pmatrix} 1 & 2"')[0], /missing \\end/);
});

test('shared parts of an equation travel, and the rest fade', () => {
  const { g, drawn } = recorder();
  const { morph } = typesetter(g);
  morph('2x + 6 = 10', 80, '2x = 10 - 6', 80, 0.5, 1);
  const solid = drawn.filter(q => q.a === 1).map(q => q.t);
  for (const piece of ['2', 'x', '=', '10', '6']) assert.equal(solid.filter(t => t === piece).length, 1, piece);
  assert.ok(!solid.includes('+') && !solid.includes('−'));
});

test('puts round numbers on axes', () => {
  assert.deepEqual(
    ticks(-3, 3, 7).at,
    [-3, -2, -1, 0, 1, 2, 3].map(v => v + 0),
  );
  assert.deepEqual(
    ticks(0, 0.5, 5).at.map(v => +v.toFixed(3)),
    [0, 0.1, 0.2, 0.3, 0.4, 0.5],
  );
});

test('points stay on their curve', () => {
  const { steps } = film('graph g "x^2" from 0 to 4\npoint p on g at 1\ndraw g and p\nturn p into 4');
  const [one, two] = steps.map(s => [s.b.get('p'), s.b.get('g')]);
  const height = ([p, g]) => (g.y + g.h / 2 - p.y) / g.h;
  assert.ok(Math.abs(height(one) - 1 / 16) < 1e-6);
  assert.ok(Math.abs(height(two) - 1) < 1e-6);
});

test('matrices add up, and vectors follow', () => {
  assert.deepEqual(
    times([0, -1, 1, 0], [0, -1, 1, 0]).map(v => v + 0),
    [-1, 0, 0, -1],
  );
  const { steps } = film('plane p from -4 to 4\nvector v 1 0 on p\ndraw p and v\napply "0 -1; 1 0" to p');
  const v = steps[1].b.get('v'),
    p = steps[1].b.get('p');
  assert.ok(Math.abs(v.x - p.x) < 1e-6 && v.y < p.y);
});

test('plays lines together and for a set time', () => {
  const { steps, total } = film('circle c\nsquare s\ndraw c for 2\nwith draw s\nwith flash c for 3\nfade c');
  assert.equal(steps.length, 2);
  assert.equal(steps[0].dur, 3);
  assert.ok(steps[0].b.get('s').alpha && steps[0].parts[2].flash.has('c'));
  assert.equal(steps[0].b.get('s').pen, steps[0].line);
  assert.ok(total > 3);
});

test('what belongs to a graph leaves with it', () => {
  assert.deepEqual(messages('graph g "x"\ncurve k "x^2" on g\npoint p on k at 1\ndraw g and k and p\nfade g\nshow g'), []);
  const { steps } = film('graph g "x"\ncurve k "x^2" on g\npoint p on k at 1\ndraw g and k and p\nfade g');
  assert.ok(['g', 'k', 'p'].every(id => !steps[1].b.get(id).alpha));
});

test('explains mistakes in the new lines', () => {
  const start = 'graph g "x^2" from 0 to 4\ndraw g\n';
  assert.match(messages(`${start}point p on g at 9`)[0], /from 0 to 4/);
  assert.match(messages(`${start}area a under g from 3 to 1`)[0], /smaller to a larger/);
  assert.match(messages('circle c\ndraw c\npoint p on c at 1')[0], /can't hold a point/);
  assert.match(messages('plane p\ndraw p\napply "1 2 3" to p')[0], /two rows/);
  assert.match(messages('table t "a, b; c"')[0], /same number of columns/);
  assert.match(messages('circle c\ndraw c\nwith circle d')[0], /goes before an action/);
  assert.match(messages('circle c\ndraw c\nflash c for 900')[0], /0\.1 to 60/);
  assert.deepEqual(messages('number n 0 "%"\nshow n\nturn n into 87.5 for 2'), []);
});

test('an area can start anywhere', () => {
  assert.deepEqual(
    messages('graph g "x^2" from 0 to 4\narea a under g from 1 to 3 in 4 bars\ndraw g\ndraw a\nturn a into 2 to 4'),
    [],
  );
});

test('reads formulas with more than one letter', () => {
  assert.equal(formula('x^2 - y^2', ['x', 'y'])(3, 2), 5);
  assert.equal(formula('2xy', ['x', 'y'])(3, 2), 12);
  assert.equal(formula('t/2', ['t'])(4), 2);
  assert.equal(formula('2pi', [])(0), 2 * Math.PI);
  assert.throws(() => formula('y'));
  assert.throws(() => formula('constructor(x)'));
});

test('builds a 3D world', () => {
  const ok =
    'space w from -2 to 2, z -1 to 4\nsurface f "x^2 + y^2" on w\npath h "cos(t), sin(t), t / 4" on w from 0 to 4pi\npoint p on h at 0\npoint q on w at 1 1 2\nvector v 1 2 2 on w\ntext l "here" above q\ndraw w\ndraw f and h\ndraw p and q and v\nshow l\n';
  assert.deepEqual(
    messages(
      `${ok}orbit w\nturn p into 2pi\nturn q into 0 0 1\nturn v into 0 0 1\nturn f into "x*y"\nview w from top\nzoom in on q\nfade w\ncircle c\ndraw c`,
    ),
    [],
  );
  assert.match(messages(`${ok}turn p into 99`)[0], /from 0 to 12\.57/);
  assert.match(messages('space w\ndraw w\nvector v 1 2 on w')[0], /three numbers/);
  assert.match(messages('space w\ndraw w\npath h "cos(t), sin(t)" on w')[0], /3 formulas/);
  assert.deepEqual(messages('space w from 0 to 3'), []);
  assert.match(messages('space w from 0 to 99')[0], /up to 50/);
});

test('near things hide far ones in a space', () => {
  const space = { x0: -1, x1: 1, y0: -1, y1: 1, z0: -1, z1: 1 },
    build = builder();
  build.ball([0, 0, 0.3], 0.2, [255, 0, 0]);
  build.ball([0, 0, -0.3], 0.3, [0, 0, 255]);
  const from = yaw => paintModel(build.finish(), 64, yaw, 0, null).slice((32 * 64 + 32) * 4, (32 * 64 + 32) * 4 + 3);
  assert.ok(from(0)[0] > 60 && from(0)[2] === 0);
  assert.ok(from(Math.PI)[2] > 60 && from(Math.PI)[0] === 0);
  assert.deepEqual(
    toUnit(space, [0, 0, 0]).map(v => v + 0),
    [0, 0, 0],
  );
});

test('paths work on flat graphs and planes too', () => {
  const { steps } = film(
    'plane p from -4 to 4\npath h "2cos(t), 2sin(t)" on p\npoint d on h at 0\ndraw p and h and d\nturn d into 3.14159265',
  );
  const [a, b] = steps.map(s => s.b.get('d')),
    p = steps[0].b.get('p');
  assert.ok(Math.abs(a.x - p.x - p.w / 4) < 1e-3 && Math.abs(b.x - p.x + p.w / 4) < 1e-3);
});

test('formulas know the common functions', () => {
  assert.ok(Math.abs(formula('sec(x)')(1) - 1 / Math.cos(1)) < 1e-12);
  assert.ok(Math.abs(formula('cot x + csc x')(1) - 1 / Math.tan(1) - 1 / Math.sin(1)) < 1e-12);
  assert.equal(formula('max(x, 2) + min(1, x, -3)')(5), 2);
  assert.equal(formula('mod(x, 3)')(-1), 2);
  for (const wrong of ['max(x)', 'mod(1, 2, 3)', 'max x', 'max(x, 1', 'x, 1']) assert.throws(() => formula(wrong), wrong);
});

test('a script can make its own functions', () => {
  const own = new Map();
  ownFunction('f', ['x'], 'x^2 + a', own, ['a'], [1]);
  ownFunction('g', ['a', 'b'], 'f(a) * b', own);
  assert.equal(formula('2f(x - 1) + g(2, 3)', ['x'], own)(3), 25);
  assert.deepEqual(messages('let a = 2\nlet f(x) = a * x\ngraph g "f(x)"\ntext q "{f(4)}"\ndraw g\nshow q'), []);
  assert.deepEqual(
    messages(
      'let f(x, y) = x * y\nspace w\nsurface s "f(x, 2y)" on w\npath h "cos(t), f(t, 2), max(t, 1)" on w\ndraw w\ndraw s\ndraw h',
    ),
    [],
  );
  assert.match(messages('graph g "foo(x)"\ndraw g')[0], /no function called "foo".*let foo\(x\)/);
  assert.match(messages('let f(x) = f(x)')[0], /no function called "f"/);
  assert.match(messages('let sin(x) = x')[0], /already means something/);
  assert.match(messages('let f = 2\nlet f(x) = x')[0], /already used/);
  assert.match(messages('let f(x = 2')[0], /let f\(x\) = x\^2/);
});

test('each direction of a space can have its own numbers', () => {
  const film = createEngine({ getContext: () => recorder().g }).compile(
    'space w x 0 to 2pi, y -1 to 1, z 0 to 5\ncube k on w at 6 1\ndraw w\ndraw k',
  );
  const w = film.steps.at(-1).b.get('w');
  assert.deepEqual([w.x0, w.y0, w.y1, w.z0, w.z1], [0, -1, 1, 0, 5]);
  assert.ok(Math.abs(w.x1 - 2 * Math.PI) < 1e-9);
  assert.match(messages('space w x 0 to 4, y 0 to 1\ndraw w\ncube k on w at 1 3\ndraw k')[0], /y goes from 0 to 1/);
  assert.match(messages('space w y 3 to 1')[0], /smaller to a larger/);
});

test('nothing joins the two sides of a jump', () => {
  const pieces = text => {
    let count = 0;
    const g = new Proxy(
      { font: '10px x', globalAlpha: 1, lineWidth: 1 },
      {
        get: (o, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'moveTo' ? () => count++ : k in o ? o[k] : () => {}),
      },
    );
    const engine = createEngine({ width: 1600, height: 900, clientWidth: 1600, getContext: () => g }),
      film = engine.compile(`graph g "${text}" from -4 to 4, y -6 to 6\ndraw g`);
    engine.render(film, film.total, { width: 1600 });
    return count;
  };
  const whole = pieces('x');
  assert.equal(pieces('x^9') - whole, 0);
  assert.equal(pieces('tan(x)') - whole, 2);
  assert.equal(pieces('floor(x + 0.001)') - whole, 8);
});
