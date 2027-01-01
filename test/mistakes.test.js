import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/index.js';

const messages = script => check(script).problems.map(p => `${p.line} ${p.message}`);

test('one mistake gives one message', () => {
  for (const script of [
    'circle c colr red\ndraw c\nmove c to left\nturn c into square\nflash c',
    'circel c\ndraw c\nmove c to left',
    'graph g "foo(x)"\npoint p on g at 1\ntext q "Hi" above p\ndraw g\ndraw p\nshow q\nturn g into "x"',
    'data d "no.csv"\nbars b from d a b\ndraw b',
    'define house\n  square b wrong\nend\nhouse h\ndraw h\nmove h to left',
    'circle a\nsquare b sise 2\ngroup k a and b\ndraw a\nfade k\narrow r from a to b\ndraw r',
  ])
    assert.equal(messages(script).length, 1, script);
});

test('other mistakes are still found', () => {
  assert.equal(messages('circle c colr red\ndraw c\nmove z to left').length, 2);
  /* a second line that is right makes it exist after all */
  assert.match(messages('circle c colr red\ncircle c red\ndraw c\nresize c to 99')[1], /^4 Size/);
});

test('points go on a number line', () => {
  assert.deepEqual(
    messages(
      'numberline n from 0 to 10\npoint p on n at 2\npoint q on n at 7.5\ntext t "here" above p\ndraw n\ndraw p and q\nshow t\nturn p into 9',
    ),
    [],
  );
  assert.match(messages('numberline n\npoint p on n at 99\ndraw n')[0], /from 0 to 10/);
});

test('a country can have a color without its name', () => {
  assert.deepEqual(messages('globe g\ndraw g\ncolor g "Brazil" green without name\ncolor france red without its name'), []);
  assert.deepEqual(messages('globe g without names\ndraw g\ncolor g "Peru" blue'), []);
  assert.match(messages('circle c\ndraw c\ncolor c red without name')[0], /country on a globe/);
});

test('names of bars can have numbers in them', () => {
  assert.deepEqual(messages('bars b "Class 1: 5, Class 2: 8, 2024 = 3, Room 7 12"\ndraw b'), []);
});
