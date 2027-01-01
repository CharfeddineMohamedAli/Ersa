import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, EXAMPLES, FORMATS, formula, GUIDE, highlight, ICONS, TOPICS } from '../src/index.js';

const messages = (script, options) => check(script, options).problems.map(p => `${p.line}: ${p.message}`);

for (const format of Object.keys(FORMATS)) {
  for (const [name, script] of Object.entries(EXAMPLES)) {
    if (name === 'With mistakes') continue;
    test(`example "${name}" is clean in ${format}`, () => assert.deepEqual(messages(script, { format }), []));
  }
}

test('suggests a word for a typo, with the line number', () => {
  assert.match(messages('circle c\ndrew c\ndraw c')[0], /^2: Unknown word "drew"\. Did you mean "draw"\?/);
});

test('reports overlap that layout cannot solve', () => {
  assert.ok(messages('circle a at 40% 50%\ntext q "Too close" at 52% 50%\ndraw a\nshow q').some(m => m.includes('overlaps')));
  assert.deepEqual(messages('plane p from -4 to 4, plain, size 3.5\nline l from 0 0 to 1 0 on p\nshow p\ndraw l'), []);
  assert.ok(messages('circle a at center\nsquare b at center\ndraw a and b').some(m => m.includes('overlaps')));
});

test('forgives changing a thing before it was shown', () => {
  assert.deepEqual(
    messages(
      'circle c\nturn c into square\ngraph g "x^2" from 0 to 2\narea a under g from 0 to 2 in 8 bars\nfade c\ncut a into 30 bars\nfade a\ntext q "hi"\nfade q\nshow q',
    ),
    [],
  );
});

test('takes a place while drawing', () => {
  assert.deepEqual(
    messages(
      'circle c\ntext t "hi" at top\nequation e "x"\nshow t\ndraw c\ndraw e below c\nicon s "sun" size 0.2\nshow s at bottom left',
    ),
    [],
  );
  assert.match(messages('circle c\ndraw c\ncircle d\ndraw d\nfade d\ndraw d below d')[0], /next to itself/);
});

test('rejects broken equations, bars, dots and marks', () => {
  assert.equal(messages('equation e "frac(1, 2"').length, 1);
  assert.equal(messages('bars b "a, b"').length, 1);
  assert.equal(messages('dots d 3 by 90').length, 1);
  assert.equal(messages('numberline n from 0 to 5 mark 9').length, 1);
});

test('keeps the rest of a script when one line is wrong', () => {
  assert.ok(check('circle c\nnonsense\ndraw c').duration > 1);
});

test('narration makes the animation long enough to read', () => {
  assert.ok(check('circle c\nsay "This sentence takes a few seconds to read out loud."\ndraw c').duration > 3);
});

test('reads formulas without eval', () => {
  assert.equal(formula('x^2 - 1')(3), 8);
  assert.equal(formula('2x + 1')(4), 9);
  assert.equal(formula('-x^2')(3), -9);
  assert.throws(() => formula('alert(1)'));
});

test('every word in the language is in the guide', async () => {
  const { TYPES, VERBS } = await import('../src/language/words.js');
  const { COL } = await import('../src/data/looks.js');
  for (const word of [...TYPES, ...VERBS, ...Object.keys(COL)]) assert.match(GUIDE, new RegExp(`\\b${word}\\b`), word);
});

test('checks icons, images and spinning', () => {
  assert.match(messages('icon i "sunn"')[0], /Did you mean "sun"/);
  assert.match(check('image p "a.png"\nshow p', { images: {} }).problems[0].message, /no image called "a\.png"/);
  assert.deepEqual(messages('image p "a.png"\nshow p'), []);
  assert.deepEqual(messages('image p "A.png"\nshow p', { images: { 'a.PNG': { width: 10, height: 5 } } }), []);
  assert.deepEqual(messages('cube k\ndraw k\nspin k 0.25\nturn k into sphere\nturn k into circle'), []);
  assert.match(messages('icon i "sun"\ndraw i\nspin i 0.25')[0], /whole or half/);
});

test('every icon is in the guide', () => {
  for (const name of Object.keys(ICONS)) assert.match(GUIDE, new RegExp(`\\b${name}\\b`), name);
});

test('forgives a color without the word "color", and coloring before showing', () => {
  assert.deepEqual(
    messages(
      'square r red size 0.5\ncircle c\narrow a from r to c green\ngraph g "x" blue\ncolor c yellow\ndraw r and c and g\ndraw a',
    ),
    [],
  );
});

for (const { title, script, example } of TOPICS.flatMap(q => q.topics))
  test(`topic "${title}" is clean`, () => {
    for (const format of Object.keys(FORMATS)) {
      const { problems, duration } = check(script ?? EXAMPLES[example], { format });
      assert.ok(duration > 0);
      assert.deepEqual(problems, []);
    }
  });

test('coloring a script never changes it', () => {
  for (const script of Object.values(EXAMPLES))
    assert.equal(
      highlight(script)
        .map(line => line.map(w => w.text).join(''))
        .join('\n'),
      script,
    );
  const kinds = highlight('circle c blue, size 0.5\nwith move c to left # no\ntext t "draw c"').map(l =>
    l
      .filter(w => w.kind !== 'plain')
      .map(w => `${w.text}:${w.kind}`)
      .join(' '),
  );
  assert.deepEqual(kinds, [
    'circle:thing c:name blue:color 0.5:number',
    'with:action move:action c:name',
    'text:thing t:name "draw c":words',
  ]);
});
