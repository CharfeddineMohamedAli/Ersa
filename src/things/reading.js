/* What several things need while their line is read. "row" is that line, and row.T holds its words. */
import { formula } from '../engine/formula.js';
import { FINISHES } from '../engine/view3d.js';

const NUMBER = /^\(?-?[\d.]+\)?$/;
export const plainNumber = w => (typeof w === 'string' && NUMBER.test(w) ? +w.replace(/[()]/g, '') : NaN);

/** Reads as many numbers as there are, starting at T[i]. Gives [numbers, next i]. */
export function numbersFrom(T, i) {
  const out = [];
  while (!Number.isNaN(plainNumber(T[i]))) out.push(plainNumber(T[i++]));
  return [out, i];
}
/** Reads corners such as "0 0, 3 0, 0 4". */
export function cornersFrom(text, size) {
  const corners = text
    .split(/[,;]/)
    .filter(q => q.trim())
    .map(q => q.trim().split(/\s+/).map(plainNumber));
  if (corners.length < 3 || corners.length > 60 || corners.some(q => q.length !== size || q.some(Number.isNaN)))
    throw new Error(
      `Write at least three corners, each with ${size} numbers, like: "${size === 3 ? '0 0 0, 2 0 0, 0 2 1' : '0 0, 3 0, 0 4'}"`,
    );
  return corners;
}

/** Reads "on g": what a thing belongs to. Gives the graph, plane or space, also when the thing is on a curve in it. */
export function hostFrom(o, row, kinds, ...links) {
  const { word, known, die, film, v } = row;
  if (!links.includes(word(`"${links[0]}"`))) die(`Write it like: ${kinds.like}`);
  const h = known(word('a name'));
  if (!kinds.of.includes(h.type)) die(`${film.say(h)} can't hold a ${v}. Write it like: ${kinds.like}`);
  o.of = h.id;
  return h.type === 'curve' ? film.st.get(h.of) : h;
}

/** A number that can be written like 2pi. */
export function amountFrom({ word, die }) {
  const w = word('a number');
  try {
    return formula(w, [])(0);
  } catch {
    return die(`Expected a number, not "${w}".`);
  }
}

/** Numbers that may have brackets around them, one for each word. */
export const plainNumbers = words => words.map(w => (typeof w === 'string' ? +w.replace(/[()]/g, '') : NaN));

/** Checks that a number is one that the graph shows. */
export const shownOn =
  (c, { die }) =>
  x =>
    x >= c.x0 && x <= c.x1 ? x : die(`Use a number from ${c.x0} to ${c.x1}, because that is what the graph shows.`);

/** Reads "from -3 to 3". */
export function rangeFrom(o, w, row) {
  if (w !== 'from') return false;
  const { word, die } = row;
  row.i++;
  const a = amountFrom(row);
  if (word('"to"') !== 'to') die('Write it like: from -3 to 3');
  const b = amountFrom(row);
  if (!(b > a)) die('The range must go from a smaller to a larger number.');
  o.x0 = a;
  o.x1 = b;
  return true;
}

/** Reads "y -2 to 6" or "z from 0 to 4": [low, high]. */
export function heightFrom(letter, like, row) {
  const { T, word, die } = row;
  row.i++;
  if (T[row.i] === 'from') row.i++;
  const low = amountFrom(row);
  if (word('"to"') !== 'to') die(`Write it like: ${letter} ${like}`);
  const high = amountFrom(row);
  if (!(high > low)) die(`The ${letter} range must go from a smaller to a larger number.`);
  return [low, high];
}

/** Reads one word that only switches something on, such as "numbers". */
export function switchOn(o, row, key, value = true) {
  row.i++;
  o[key] = value;
  return true;
}

/** Reads how a surface takes the light, such as "shiny". */
export const finishFrom = (o, w, row) => Object.hasOwn(FINISHES, w) && switchOn(o, row, 'finish', w);

/** Reads "on w at 1 2", for 3D things that stand in a space. */
export function standFrom(o, w, row) {
  if (w !== 'on' && w !== 'in') return false;
  const { T, known, word, die, film, v, spotIn } = row;
  row.i++;
  const c = known(word('the name of a space'));
  if (c.type !== 'space') die(`${film.say(c)} is flat. 3D things go on a space, like: ${v} k on w at 1 2`);
  o.of = c.id;
  o.spot = T[row.i] === 'at' ? spotIn(c) : [0, 0];
  return true;
}

/** Reads "from d year cost" after "turn g into", when d is data. */
export function sheetFrom(o, w, row) {
  const { sheets } = row.film;
  if (!sheets.has(w) && !(w === 'from' && sheets.has(row.T[row.i]))) return false;
  if (w !== 'from') row.i--;
  row.useData(o);
  return true;
}
/** Reads "from d year cost" while a thing is made. */
export function dataFrom(o, row) {
  if (!row.isData(row.i)) return false;
  row.i++;
  row.useData(o);
  return true;
}

/** Reads "without names", or "without name". */
export function unnamed(o, w, row) {
  if (w !== 'without' || !/^names?$/.test(row.T[row.i + 1])) return false;
  row.i++;
  return switchOn(o, row, 'unnamed');
}

/** Makes a range the same in every direction, so "from -1 to 5" becomes -5 to 5. */
export function bothWays(o) {
  const far = Math.max(Math.abs(o.x0), Math.abs(o.x1));
  Object.assign(o, { x0: -far, x1: far });
}
