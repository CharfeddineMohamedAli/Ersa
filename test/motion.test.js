import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/index.js';
import { createEngine } from '../src/engine/engine.js';
import { EASES } from '../src/engine/ease.js';
import { unroll } from '../src/language/repeat.js';

const messages = script => check(script).problems.map(p => `${p.line}: ${p.message}`);
/* writes down where circles are drawn, by the point their outline starts from */
const stage = () => {
  const spots = [],
    stack = [[0, 0]];
  const g = new Proxy(
    { font: '10px x', canvas: { width: 1600, height: 900 } },
    {
      get: (o, k) =>
        ({
          measureText: t => ({ width: t.length * 5 }),
          save: () => stack.push([...stack.at(-1)]),
          restore: () => stack.length > 1 && stack.pop(),
          translate: (x, y) => ((stack.at(-1)[0] += x), (stack.at(-1)[1] += y)),
          fill: () => spots.push([...stack.at(-1)]),
        })[k] ?? (k in o ? o[k] : () => {}),
    },
  );
  return { canvas: { getContext: () => g }, spots };
};
const at = (script, time) => {
  const { canvas, spots } = stage(),
    engine = createEngine(canvas),
    film = engine.compile(script);
  engine.render(film, time, { width: 1600 });
  return { spots, film };
};

test('every feel starts at the start and ends at the end', () => {
  for (const [name, f] of Object.entries(EASES)) assert.ok(Math.abs(f(0)) < 1e-9 && Math.abs(f(1) - 1) < 1e-9, name);
});

test('things go exactly where they are told', () => {
  const { film } = at('circle c at 25% 60%, size 0.2\ndraw c\nmove c by 20% -10%', 0);
  const [one, two] = film.steps.map(s => s.b.get('c'));
  assert.deepEqual([one.x, one.y], [400, 540]);
  assert.ok(Math.abs(two.x - 720) < 1e-6 && Math.abs(two.y - 450) < 1e-6);
});

test('a linear move is halfway at half time', () => {
  const script = 'circle c at 20% 50%, size 0.2\nshow c\nmove c by 50% 0% for 2 linear';
  const { film } = at(script, 0);
  const { spots } = at(script, film.steps[1].t0 + 1);
  assert.ok(Math.abs(spots[0][0] - (320 + 400)) < 0.01);
});

test('things in one step keep their own clocks', () => {
  const script =
    'circle a at 20% 30%, size 0.2\ncircle b at 20% 70%, size 0.2\nshow a and b\nmove a by 50% 0% for 1 linear\nwith move b by 50% 0% for 1 linear after 2';
  const { film } = at(script, 0),
    step = film.steps[1];
  assert.equal(step.dur, 3);
  const middle = at(script, step.t0 + 1.5).spots.map(q => Math.round(q[0]));
  assert.deepEqual(middle, [1120, 320]);
});

test('follows a path from end to end', () => {
  const script =
    'plane p from -4 to 4\npath h "t, 0" on p from -2 to 2\ncircle c size 0.2\nshow p and h\nmove c along h\nmove c back along h';
  const { film } = at(script, 0),
    p = film.steps[0].b.get('p');
  assert.deepEqual(film.probs, []);
  assert.ok(Math.abs(film.steps[1].b.get('c').x - (p.x + p.w / 4)) < 1e-6);
  assert.ok(Math.abs(film.steps[2].b.get('c').x - (p.x - p.w / 4)) < 1e-6);
});

test('repeats lines and does sums', () => {
  const none = () => assert.fail();
  assert.deepEqual(
    unroll(['repeat 2 as i', 'repeat 2 as j', 'show c{i}{j * 10}', 'end', 'end'], none).map(q => q.line),
    ['show c110', 'show c120', 'show c210', 'show c220'],
  );
  assert.deepEqual(
    unroll(['repeat 1 as i', 'equation e "\\frac{a}{b} x^{i + 11}"', 'end'], none)[0].line,
    'equation e "\\frac{a}{b} x^{12}"',
  );
  assert.match(messages('repeat 3 as i\ncircle c{i}')[0], /1: This repeat has no "end"/);
  assert.match(messages('circle c\ndraw c\nend')[0], /3: There is nothing to close/);
  assert.ok(messages('repeat 200 as i\nrepeat 200 as j\nshow q\nend\nend').length < 10);
  assert.match(messages('repeat 2 as i\ncircle c{i}\ndrew c{i}\nend').join(), /3: Unknown word "drew"/);
});

test('groups act as one', () => {
  const { film } = at(
    'circle a at 20% 50%, size 0.2\nsquare b at 40% 50%, size 0.2\ngroup k a and b\ndraw k\nmove k by 10% 10%\nresize k to 0.4\nrotate k 90\ndim k to 30%\nfade k',
    0,
  );
  assert.deepEqual(film.probs, []);
  assert.equal(film.steps.length, 6);
  const [a, b] = ['a', 'b'].map(id => film.steps[1].b.get(id));
  assert.ok(Math.abs(b.x - a.x - 320) < 1e-6 && Math.abs(a.y - 540) < 1e-6);
  assert.equal(film.steps[4].b.get('a').alpha, 0.3);
  assert.match(messages('circle a\nsquare b\ngroup k a and b\ndraw k\nmove k to left')[0], /by a distance/);
});

test('colors part of an equation', () => {
  assert.deepEqual(messages('equation e "x^2 + 2x"\nshow e\ncolor e "x^2" red\nturn e into "y + x^2"'), []);
  assert.match(messages('equation e "x^2"\nshow e\ncolor e "z" red')[0], /isn't in equation e/);
});

test('explains mistakes in exact control', () => {
  assert.match(messages('circle k\ndraw k\ncircle c at 25%')[0], /two percentages/);
  assert.match(messages('circle c\ndraw c\nfade c after 2')[0], /needs "with"/);
  assert.match(messages('circle c\ndraw c\nmove c along c')[0], /along a path/);
  assert.match(messages('circle c\ndraw c\ndim c to 0')[0], /how visible/);
});

test('draws a thing first and moves it after, even in one step', () => {
  const script = 'circle c at 20% 50%, size 0.2\ndraw c for 1\nwith move c by 50% 0% for 1 linear after 1';
  const { film } = at(script, 0);
  assert.equal(film.steps.length, 1);
  const x = t => Math.round(at(script, t).spots[0][0]);
  assert.deepEqual([x(0.9), x(1.5), x(2)], [320, 720, 1120]);
});

test('two movements at once add up, each at its own speed', () => {
  const script = 'circle c at 20% 50%, size 0.2\nshow c\nmove c by 50% 0% for 2 linear\nwith move c by 0% 20% for 1 linear';
  const { film } = at(script, 0);
  const spot = at(script, film.steps[1].t0 + 1).spots[0].map(Math.round);
  assert.deepEqual(spot, [720, 630]);
});

test('a repeat plays after what is above it, unless it starts with "with"', () => {
  const body = 'repeat 3 as i\ncircle c{i} at {i * 20}% 50%, size 0.2\nwith draw c{i} after {i * 0.1}\nend\n';
  const move = 'repeat 3 as i\nwith move c{i} by 0% 10% after {i * 0.1}\nend';
  assert.equal(at(body + move, 0).film.steps.length, 2);
  assert.equal(at(body + 'with ' + move, 0).film.steps.length, 1);
  assert.deepEqual(at(body + move, 0).film.probs, []);
});

test('a long step has a short description', () => {
  const { film } = at('repeat 9 as i\ncircle c{i} at {i * 10}% 50%, size 0.2\nwith draw c{i}\nend', 0);
  assert.equal(film.steps[0].text, 'with draw c1, with draw c2, and 7 more');
});

test('moves a thing by a distance even if it was never shown', () => {
  const { film } = at('circle c at 20% 50%, size 0.2\nmove c by 10% 0%', 0);
  assert.equal(Math.round(film.steps[0].b.get('c').x), 480);
});
