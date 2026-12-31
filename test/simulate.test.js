import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/index.js';
import { createEngine } from '../src/engine/engine.js';
import { simulate } from '../src/things/simulate.js';

const messages = script => check(script).problems.map(p => `${p.line}: ${p.message}`);
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} should be near ${b}`);
/* the time between two moments when a value crosses zero in the same direction */
const period = (at, from = 0) => {
  const found = [];
  for (let t = from + 0.001, old = at(from)[0]; found.length < 2 && t < 30; t += 0.001) {
    const v = at(t)[0];
    if (old < 0 && v >= 0) found.push(t);
    old = v;
  }
  return found[1] - found[0];
};

test('a small swing takes 2 pi times the root of length over g', () => {
  for (const length of [0.4, 1, 1.6])
    near(period(simulate('pendulum', { length, angle: 3 }).at), 2 * Math.PI * Math.sqrt(length / 9.8), 0.005);
  /* a wide swing takes longer: 1.18 times as long at 90 degrees */
  near(period(simulate('pendulum', { angle: 90 }).at) / period(simulate('pendulum', { angle: 3 }).at), 1.18, 0.005);
});

test('pendulums keep their energy, also the chaotic one', () => {
  const one = simulate('pendulum', { angle: 70 }),
    energy = ([a, v]) => (v * v) / 2 - 9.8 * Math.cos(a);
  near(energy(one.at(30)), energy(one.at(0)), 0.02);
  const two = simulate('pendulum', { double: true, angle: 120 }),
    L = 0.5,
    all = ([p, q, u, v]) => L * L * (u * u + (v * v) / 2 + u * v * Math.cos(p - q)) - 9.8 * L * (2 * Math.cos(p) + Math.cos(q));
  for (const t of [3, 8, 15]) near(all(two.at(t)), all(two.at(0)), 0.05, `at ${t} s:`);
});

test('friction makes swings smaller', () => {
  const widest = (kind, options, from) => {
    const { at } = simulate(kind, options);
    return Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(at(from + i / 50)[0])));
  };
  assert.ok(widest('pendulum', { slowing: true }, 8) < 0.5 * widest('pendulum', { slowing: true }, 0));
  assert.ok(widest('spring', { slowing: true }, 6) < 0.25);
  near(widest('spring', {}, 20), 1, 0.01);
});

test('balls stay in their box, apart, and keep their energy', () => {
  for (const count of [2, 8, 40]) {
    const { at, radius: r } = simulate('balls', { count }),
      energy = s => s.reduce((sum, v, i) => sum + (i % 4 > 1 ? v * v : 0), 0);
    near(energy(at(10)) / energy(at(0)), 1, 1e-6, `${count} balls`);
    for (const t of [1, 5, 10]) {
      const s = at(t);
      for (let i = 0; i < s.length; i += 4) {
        assert.ok(s[i] > r - 6 && s[i] < 560 - r + 6 && s[i + 1] > r - 6 && s[i + 1] < 380 - r + 6);
        for (let j = i + 4; j < s.length; j += 4) assert.ok(Math.hypot(s[i] - s[j], s[i + 1] - s[j + 1]) > 2 * r - 8);
      }
    }
  }
  const fallen = simulate('balls', { count: 5, falling: true }).at(20);
  for (let i = 1; i < fallen.length; i += 4) assert.ok(fallen[i] > 250);
});

test('planets follow the third law of Kepler', () => {
  const { orbits } = simulate('planets', { count: 6 }),
    law = orbits.map(q => ((2 * Math.PI) / q.turn) ** 2 / q.r ** 3);
  for (const v of law) near(v / law[0], 1, 1e-9);
});

test('time passes only while they run', () => {
  const g = new Proxy({}, { get: () => () => ({ width: 10 }), set: () => true }),
    film = createEngine({ getContext: () => g }).compile(
      'pendulum p\ncircle c\ndraw p\ndraw c\nrun p for 4\nwait 1\nrun p for 2',
    );
  assert.deepEqual(film.probs, []);
  assert.deepEqual(
    film.steps.map(s => s.b.get('p').clock),
    [0, 0, 4, 4, 6],
  );
  assert.equal(film.steps[2].dur, 4);
});

test('the same script gives the same movement', () => {
  assert.deepEqual(simulate('balls', { count: 9 }).at(7.3), simulate('balls', { count: 9 }).at(7.3));
});

test('explains mistakes', () => {
  assert.match(messages('circle c\ndraw c\nrun c')[0], /doesn't move by itself/);
  assert.match(messages('balls b 90\ndraw b')[0], /1 to 40 balls/);
  assert.match(messages('pendulum p length 9\ndraw p')[0], /0.2 to 2.5/);
  assert.match(messages('planets p falling\ndraw p')[0], /doesn't fit planets/);
});
