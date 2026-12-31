import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build, mixture, MOLECULES, react } from '../src/things/molecules.js';

const HOLDS = { H: [1], F: [1], Cl: [1], Br: [1], I: [1], O: [2], C: [4], N: [3], S: [2, 4, 6] };
/* with charges or an odd electron, the simple rule doesn't hold */
const SPECIAL = ['CO', 'NO', 'NO2', 'O3', 'HNO3'];

for (const name of MOLECULES)
  test(`${name} is built right`, () => {
    const { atoms, bonds } = build(name),
      count = {};
    for (const [, el, n] of name.matchAll(/([A-Z][a-z]?)(\d*)/g)) count[el] = (count[el] ?? 0) + (+n || 1);
    for (const { el } of atoms) count[el]--;
    assert.ok(
      Object.values(count).every(n => n === 0),
      'it has the atoms of its formula',
    );
    if (!SPECIAL.includes(name))
      atoms.forEach(({ el }, i) => {
        const mine = bonds.filter(q => q.slice(0, 2).includes(i));
        if (mine.some(q => q[2] === '~')) return;
        assert.ok(
          HOLDS[el].includes(mine.reduce((n, q) => n + { '-': 1, '=': 2, '#': 3 }[q[2]], 0)),
          `${el} ${i} has the right bonds`,
        );
      });
    for (let i = 0; i < atoms.length; i++)
      for (let j = 0; j < i; j++) {
        const far = Math.hypot(atoms[i].x - atoms[j].x, atoms[i].y - atoms[j].y);
        assert.ok(far > 0.62, `atoms ${j} and ${i} don't cover each other: ${far.toFixed(2)}`);
      }
  });

test('a reaction keeps every atom', () => {
  for (const [from, to] of [
    ['2H2 + O2', '2H2O'],
    ['CH4 + 2O2', 'CO2 + 2H2O'],
    ['6CO2 + 6H2O', 'C6H12O6 + 6O2'],
    ['N2 + 3H2', '2NH3'],
    ['2Na + Cl2', '2NaCl'],
    ['HCl + NaOH', 'NaCl + H2O'],
  ]) {
    const a = mixture(from),
      b = react(a, mixture(to));
    assert.deepEqual(
      a.atoms.map(q => q.el),
      b.atoms.map(q => q.el),
    );
    for (const [i, j] of b.bonds) assert.ok(b.atoms[i] && b.atoms[j]);
  }
  assert.throws(() => react(mixture('H2 + O2'), mixture('H2O')), /2 O before and 1 O after/);
});

test('formulas can be written in many ways', () => {
  for (const text of ['H2O', 'h2o', 'H₂O', 'H_2O', 'water', 'Water']) assert.equal(mixture(text).atoms.length, 3);
  assert.throws(() => mixture('H2Oo'), /Did you mean/);
  assert.throws(() => mixture('XyZ9'), /doesn't know/);
});
