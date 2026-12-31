import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/index.js';
import { createEngine } from '../src/engine/engine.js';
import { degreesOf } from '../src/things/extras.js';
import { assembled, extent, paintModel, solidModel } from '../src/engine/models.js';
import { LAMPS } from '../src/engine/space.js';

const messages = script => check(script).problems.map(p => `${p.line}: ${p.message}`);
const g = new Proxy(
  { font: '10px x' },
  { get: (o, k) => (k === 'measureText' ? t => ({ width: t.length * 10 }) : (o[k] ?? (() => {}))) },
);
const film = script => {
  const f = createEngine({ getContext: () => g }).compile(script);
  assert.deepEqual(f.probs, []);
  return f.steps;
};

test('a brace and a box sit on their part, and follow it', () => {
  const steps = film(
    'equation e "a + b = c"\nshow e\nbrace k under e "c"\nbox x around e "a"\ndraw k and x\nturn x into "b"\nturn e into "c = a + b"',
  );
  const [one, two, three] = steps.slice(1).map(s => ['e', 'k', 'x'].map(id => s.b.get(id)));
  assert.ok(one[1].x > one[0].x && one[1].y > one[0].y);
  assert.ok(two[2].x > one[2].x);
  assert.ok(three[1].x < three[0].x);
});

test('a brace leaves when its part does', () => {
  const last = film('equation e "a + b"\nbrace k under e "b"\ntext t "this" below k\nshow e\ndraw k\nshow t\nturn e into "a"').at(
    -1,
  ).b;
  assert.deepEqual([last.get('k').alpha, last.get('t').alpha], [0, 0]);
});

test('fields, figures and their changes', () => {
  const steps = film(
    'plane p from -4 to 4\nfield f "-y, x" on p\nflow w "1, 0" on p\nline l from 0 0 to 3 4 on p, length\npolygon q "0 0, 3 0, 0 4" on p\nangle a at 0 0 from 3 0 to 0 4 on p, degrees\ndraw p\ndraw f and w and l and q and a\nturn f into "x, y"\nturn l into 1 1 to 2 2\nturn q into "0 0, 1 0, 1 1, 0 1"\nturn a into 1 0 to 1 1',
  );
  const b = steps.at(-1).b;
  assert.deepEqual(b.get('l').pts, [
    [1, 1],
    [2, 2],
  ]);
  assert.equal(b.get('q').pts.length, 4);
  assert.ok(Math.abs(degreesOf(b.get('a').pts) - 45) < 1e-9);
  assert.ok(b.get('w').streams.length > 5);
});

test('polygons are shapes too', () => {
  const b = film('polygon h 6\ndraw h\nturn h into circle\nturn h into polygon 5\nspin h').at(-1).b;
  assert.deepEqual([b.get('h').type, b.get('h').sides], ['polygon', 5]);
});

test('code keeps its indents, highlights and changes', () => {
  const steps = film(
    'code c python\n  def f(x):\n    if x:\n      return "a"\nend\ndraw c\nhighlight c 2 to 3\nturn c into code\n  def f(x):\n    return 1\nend\nhighlight c all',
  );
  assert.deepEqual(steps[0].b.get('c').code, ['def f(x):', '  if x:', '    return "a"']);
  assert.deepEqual(steps[1].b.get('c').focus, [1, 2]);
  assert.deepEqual(steps.at(-1).b.get('c').code, ['def f(x):', '  return 1']);
  /* an "end" that is further in belongs to the code */
  assert.equal(film('code c lua\n  if x then\n    y()\n  end\nend\ndraw c')[0].b.get('c').code.length, 3);
});

test('objects that a script defines', () => {
  const flower = 'define flower n tone\nrepeat {n} as i\ncircle p{i} at {i * 10}% 50%, size 10%, {tone}\nend\nend\n';
  const steps = film(
    `${flower}flower f 5 red, size 0.5\ndraw f\nmove f to left\ncolor f.p2 blue\nmove f.p1 by 10% 0%\nrotate f.p3 90\nturn f into flower 3 green`,
  );
  const parts = steps.map(s => s.b.get('f').parts);
  assert.equal(parts[0].length, 5);
  assert.equal(parts[2][1].color, 'blue');
  assert.ok(Math.abs(parts[3][0].x - 0.2) < 1e-9);
  assert.equal(parts[5].length, 3);
});

test('3D parts become one model', () => {
  const b = film(
    'define pin c\ncube at 0 0 0, size 1 1 2, {c}\nsphere at 0 0 1.5, size 1\nend\nspace w from -3 to 3\npin a red on w at 1 1\npin z blue\ndraw w and a and z\nspin a\nspin z',
  ).at(-1).b;
  assert.equal(b.get('a').type, 'model');
  const { tall, longest } = extent(b.get('a').model);
  assert.equal(tall, longest);
  const two = assembled([{ type: 'cube', at: [0, 0, 0], size: [1, 1, 1], turn: 0, color: 'x' }], () => [1, 2, 3]);
  assert.deepEqual([...two.colors.slice(0, 3)], [1, 2, 3]);
});

test('let gives a number a name', () => {
  const b = film('let r = 2\nlet r = {r} * 10 + 5\ncircle c at {r}% 50%, size 0.2\ndraw c')[0].b;
  assert.equal(b.get('c').x, 400);
});

test('light and shine change the picture', () => {
  const at = (x, options) => paintModel(solidModel('sphere'), 80, 0, 0, [200, 0, 0], options)[(30 * 80 + x) * 4 + 1];
  const red = (x, light) => paintModel(solidModel('sphere'), 80, 0, 0, [200, 0, 0], { light })[(40 * 80 + x) * 4];
  assert.ok(red(14, LAMPS.left) > red(66, LAMPS.left) + 40);
  assert.ok(red(66, LAMPS.right) > red(14, LAMPS.right) + 40);
  assert.equal(at(33, { finish: 0 }), 0);
  assert.ok(Math.max(...[24, 28, 32, 36].map(x => at(x, { finish: 1 }))) > 60);
  assert.equal(paintModel(solidModel('cube'), 80, 0.6, 0.4, [200, 0, 0], { finish: 2 })[(40 * 80 + 40) * 4], 200);
});

test('explains mistakes', () => {
  const e = 'equation e "a + b"\nshow e\n';
  assert.match(messages(`${e}brace k under e "z"`)[0], /"z" isn't in equation e/);
  assert.match(messages('circle c\ndraw c\nbox k around c "z"')[0], /Only text and equations have parts/);
  assert.match(messages('circle c\ndraw c\nbrace k beside c')[0], /brace b under e/);
  assert.match(messages('plane p\ndraw p\nfield f "-y" on p')[0], /needs 2 formulas/);
  assert.match(messages('polygon h 2')[0], /from 3 to 24/);
  assert.match(messages('plane p\ndraw p\nline l from 0 0 to 1 on p')[0], /Both ends need 2 numbers/);
  assert.match(messages('code c python\nx = 1')[0], /has no "end"/);
  assert.match(messages('code c\nx = 1\nend\ndraw c\nhighlight c 4')[0], /lines 1 to 1/);
  assert.match(messages('define house\nsquare a at 50% 50%')[0], /has no "end"/);
  assert.match(messages('define house\nblob a\nend\nhouse h')[0], /2: Inside define, use one of/);
  assert.match(messages('define house w\nsquare a, {w}\nend\nhouse h')[0], /house needs w/);
  assert.match(messages('define house\nsquare a\nend\nhouse h\ndraw h\ncolor h.b red')[0], /no part called "b"/);
  assert.match(messages('let 3 = r')[0], /let r = 3/);
  assert.match(messages('cube k\ndraw k\nlight k from moon')[0], /where the light comes from/);
});

test('points on a plane move, and follow a matrix', () => {
  const steps = film(
    'plane p from -4 to 4\npoint c on p at 2 0\ntext t "here" above c, size 0.4\ndraw p and c\nshow t\nmove c to 1 2\nturn c into 0 1\napply "0 -1; 1 0" to p',
  );
  assert.deepEqual(steps.at(-2).b.get('c').pts, [[0, 1]]);
  const [p, c] = ['p', 'c'].map(id => steps.at(-1).b.get(id));
  assert.ok(Math.abs(c.x - (p.x - p.w / 8)) < 1e-6 && Math.abs(c.y - p.y) < 1e-6);
  assert.match(messages('plane p\ndraw p\npoint c on p at 2')[0], /two numbers/);
});

test('a thing can be shown one line before it is made', () => {
  const b = film('show q\ntext q "Hi" at top\ndraw c\ncircle c black filled').at(-1).b;
  assert.deepEqual([b.get('q').alpha, b.get('c').color], [1, 'black']);
  assert.match(messages('show q\nwait 1\ntext q "Hi"')[0], /Nothing is named "q" yet/);
});
