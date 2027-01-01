import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, drawStoryboard, LOOKS } from '../src/index.js';
import { moments } from '../src/engine/storyboard.js';
import { COL } from '../src/data/looks.js';

const messages = script => check(script).problems.map(p => `${p.line}: ${p.message}`);
const light = hex => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('every look has every color, and words are easy to read on it', () => {
  for (const [name, look] of Object.entries(LOOKS)) {
    assert.deepEqual(Object.keys(look.colors).sort(), [...Object.keys(COL), 'ink'].sort(), name);
    for (const back of look.back) {
      assert.ok(contrast(look.colors.ink, back) > 7, `${name}: words`);
      assert.ok(contrast(look.soft, back) > 4.5, `${name}: names of axes`);
      for (const c of ['blue', 'red', 'green', 'orange', 'purple', 'pink'])
        assert.ok(contrast(look.colors[c], back) > 2.9, `${name}: ${c} ${contrast(look.colors[c], back)}`);
    }
  }
});

test('look changes the film, and explains mistakes', () => {
  assert.deepEqual(messages('look paper\ncircle c\ndraw c'), []);
  assert.match(messages('look papr\ncircle c\ndraw c')[0], /Did you mean "paper"/);
  assert.match(messages('look paper\nlook night\ncircle c\ndraw c')[0], /one look/);
  assert.match(messages('look light\ntext q "Hi" white\nshow q')[0], /can't be seen, because it is white on a light background/);
  assert.match(messages('text q "Hi" black\nshow q')[0], /black on a dark background/);
  /* on top of a bright shape it is easy to read */
  assert.deepEqual(messages('circle c orange filled\ntext q "Hi" inside c, black\ndraw c\nshow q'), []);
  assert.match(
    messages('circle c orange filled\ntext q "Hi" inside c, black\ndraw c\nshow q\nfade c')[0],
    /black on a dark background/,
  );
  assert.deepEqual(messages('look light\ncircle c white filled\ndraw c'), []);
});

test('a storyboard shows the end of each step, and not too many', () => {
  const steps = Array.from({ length: 30 }, (_, i) => ({ t0: i, v: i % 3 ? 'draw' : 'wait' })),
    film = { steps, total: 30 };
  assert.equal(moments({ steps: steps.slice(0, 5), total: 5 }).length, 3);
  const times = moments(film, 6);
  assert.equal(times.length, 6);
  assert.deepEqual(
    times,
    [...times].sort((a, b) => a - b),
  );
  const drawn = [];
  const pen = new Proxy({}, { get: () => () => {}, set: () => true });
  const page = drawStoryboard({
    film,
    count: 6,
    canvas: { width: 1280, height: 720 },
    draw: t => drawn.push(t),
    make: (width, height) => ({ width, height, getContext: () => pen }),
  });
  assert.deepEqual(drawn.slice(1), times);
  assert.ok(page.width > 1500 && page.height > 600 && page.height < 800);
});
