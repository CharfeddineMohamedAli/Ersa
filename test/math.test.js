import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/index.js';
import { createEngine } from '../src/engine.js';
import { typesetter } from '../src/equation.js';
import { ticks, times } from '../src/plots.js';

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
  assert.ok(steps[0].b.get('s').alpha && steps[0].flash.has('c'));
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
