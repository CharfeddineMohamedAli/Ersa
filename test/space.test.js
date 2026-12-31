import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/index.js';
import { createEngine } from '../src/engine/engine.js';
import { extent, paintModel, solidModel } from '../src/engine/models.js';
import { SOLIDS } from '../src/engine/solids.js';
import { builder, turning } from '../src/engine/world.js';

const messages = script => check(script).problems.map(p => `${p.line}: ${p.message}`);
const g = new Proxy({}, { get: () => () => ({ width: 100 }), set: () => true });
const film = script => createEngine({ getContext: () => g }).compile(script);
const space = 'space w from -3 to 3\n';

test('every solid is closed and faces out', () => {
  for (const type of SOLIDS) {
    const { points } = solidModel(type);
    let volume = 0;
    for (let i = 0; i < points.length; i += 9) {
      const [a, b, c, d, e, f, x, y, z] = points.subarray(i, i + 9);
      volume += (a * (e * z - f * y) + b * (f * x - d * z) + c * (d * y - e * x)) / 6;
    }
    assert.ok(volume > 0.3, `${type} ${volume}`);
  }
});

test('things stand, float, move and turn in a space', () => {
  const { steps, probs } = film(
    `${space}cube k on w at 1 2, size 2\nsphere s on w at 0 0 2\nmodel m "rocket" on w\ndraw w\ndraw k and s and m\nmove k to 1 1 1\nmove s to -1 -1\nrotate k 90 around x\nspin m 2\nresize k to 3\nturn k into cone\ndim k to 40%\nflash s`,
  );
  assert.deepEqual(probs, []);
  assert.deepEqual(steps[1].b.get('k').spot, [1, 2]);
  assert.deepEqual(steps[2].b.get('k').spot, [1, 1, 1]);
  assert.equal(steps.at(-1).b.get('k').big, 3);
  assert.equal(steps.at(-1).b.get('k').type, 'cone');
  assert.equal(steps.at(-1).b.get('m').turns.length, 1);
});

test('follows a path in the same space', () => {
  const path = `${space}path h "2cos(t), 2sin(t), 1" on w from 0 to pi\nsphere s on w\ndraw w\ndraw h and s\n`;
  const { steps, probs } = film(path + 'move s along h\nmove s back along h');
  assert.deepEqual(probs, []);
  const ends = steps.slice(-2).map(q => q.b.get('s').spot.map(v => +v.toFixed(3) + 0));
  assert.deepEqual(ends, [
    [-2, 0, 1],
    [2, 0, 1],
  ]);
});

test('a point can move in a space', () => {
  const { steps } = film(`${space}point p on w at 0 0 0\ndraw w\ndraw p\nmove p to 1 2 1`);
  assert.deepEqual(steps.at(-1).b.get('p').xyz, [1, 2, 1]);
});

test('turns around the axes of the space', () => {
  const near = (m, v, to) => m.forEach((r, i) => assert.ok(Math.abs(r[0] * v[0] + r[1] * v[1] + r[2] * v[2] - to[i]) < 1e-9));
  /* a quarter turn around z takes x to y. In the painter's numbers z is up and y goes away */
  near(turning([['z', Math.PI / 2]]), [1, 0, 0], [0, 0, -1]);
  near(turning([['x', Math.PI / 2]]), [0, 0, -1], [0, 1, 0]);
});

test('see-through things show what is behind them', () => {
  const paint = k => {
    const build = builder();
    build.ball([0, 0, -0.5], 0.3, [255, 0, 0]);
    build.cover(k);
    build.ball([0, 0, 0.5], 0.3, [0, 0, 255]);
    const at = (50 * 100 + 50) * 4;
    return paintModel(build.finish(), 100, 0, 0, null).slice(at, at + 4);
  };
  const [solid, half, none] = [paint(1), paint(0.5), paint(0)];
  assert.ok(solid[0] === 0 && solid[2] > 100);
  assert.ok(half[0] > 30 && half[2] > 30 && half[3] === 255);
  assert.ok(none[0] > 100 && none[2] === 0);
});

test('measures models', () => {
  const { longest, tall } = extent(solidModel('cube'));
  assert.ok(Math.abs(longest - tall) < 1e-6);
});

test('explains mistakes in a space', () => {
  const on = 'cube k on w at 1 1\ndraw w\ndraw k\n';
  assert.match(messages(`${space}cube k on w at 9 1\ndraw w\ndraw k`)[0], /x goes from -3 to 3/);
  assert.match(messages(`${space}cube k on w at 1\ndraw w\ndraw k`)[0], /where it goes in the space/);
  assert.match(messages('circle c\ndraw c\ncube k on c at 1 1')[0], /is flat/);
  assert.match(messages(`${space}${on}orbit k`)[0], /turns the whole space/);
  assert.match(messages(`${space}${on}move k by 10% 0%`)[0], /say where it goes/);
  assert.match(messages(`${space}${on}move k above w`)[0], /where it goes in the space/);
  assert.match(messages(`${space}${on}turn k into circle`)[0], /In a space, turn it into cube/);
  assert.match(messages(`${space}${on}resize k to 40`)[0], /Size must be/);
  assert.match(messages(`${space}${on}rotate k 90 around q`)[0], /Say x, y or z/);
  assert.match(messages('circle c\ndraw c\nrotate c 90 around x')[0], /Only things in a space/);
});
