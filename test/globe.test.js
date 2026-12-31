import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderFrame } from '../node/render.js';
import { COUNTRIES } from '../src/data/countries.js';
import { country } from '../src/things/globe.js';
import { check, createEngine } from '../src/index.js';

const skip = (await import('@napi-rs/canvas').catch(() => null))
  ? false
  : 'the optional package @napi-rs/canvas is not installed';
const state = { measureText: t => ({ width: t.length * 20 }) },
  g = new Proxy(state, { get: (o, k) => (k in o ? o[k] : () => {}) }),
  last = script =>
    createEngine({ getContext: () => g })
      .compile(script)
      .steps.at(-1)
      .b.get('g'),
  start = 'globe g\ndraw g\n';

test('every country has a name, a place and an outline', () => {
  assert.equal(COUNTRIES.length, 177);
  assert.equal(new Set(COUNTRIES.map(q => q[0])).size, 177);
  for (const [name, lon, lat, outline] of COUNTRIES) {
    assert.ok(Math.abs(lon) <= 180 && Math.abs(lat) <= 90, name);
    assert.match(outline, /^[!-~ ]{8,}$/, name);
  }
});

test('finds a country by its everyday names', () => {
  assert.equal(country('usa').name, 'United States');
  assert.equal(country('the Netherlands').name, 'Netherlands');
  assert.throws(() => country('Brasil'), /Did you mean "brazil"/);
});

test('turns to a country the short way around', () => {
  const near = last(`${start}turn g to "Japan"\nturn g to "United States"`);
  assert.ok(near.yaw > Math.PI, 'over the Pacific');
});

test('colors a country in everyday words too', () => {
  const lit = script => Object.keys(last(start + script).lit ?? {});
  assert.deepEqual(lit('color g "Brazil" green'), ['Brazil']);
  assert.deepEqual(lit('color brazil green'), ['Brazil']);
  assert.deepEqual(lit('color South Africa on g red'), ['South Africa']);
  assert.deepEqual(check(`${start}turn the globe to south africa\nspin g`).problems, []);
});

test('draws the countries', { skip }, async () => {
  const frame = more => renderFrame({ script: `${start}turn g to "Brazil"\n${more}` });
  assert.ok(!(await frame('color g "Brazil" red')).equals(await frame('wait 0.8')));
});
