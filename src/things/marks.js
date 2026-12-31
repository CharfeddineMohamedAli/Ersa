/* Braces and boxes that point at a thing, or at one part of its words. */
import { rounded } from '../engine/corners.js';
import { MARKS } from '../engine/places.js';

const mark = {
  ink: 'yellow',
  make(o, row) {
    const { T, word, known, die, v, checkPart } = row,
      box = v === 'box',
      like = box ? 'box b around e "x^2"' : 'brace b under e "x^2"',
      side = word(`"${box ? 'around' : 'under'}"`);
    if (box ? side !== 'around' : !['under', 'over', 'below', 'above'].includes(side)) die(`Write it like: ${like}`);
    o.side = side === 'above' ? 'over' : side === 'below' ? 'under' : side;
    const c = known(word('a name'));
    if (MARKS.includes(c.type)) die(`Put it on what ${c.id} points at instead.`);
    o.of = c.id;
    if (T[row.i]?.q === undefined) return;
    o.part = T[row.i++].q;
    if (/^\d+$/.test(T[row.i])) o.nth = +T[row.i++];
    checkPart(o, c);
  },
  turn(o, w, row) {
    const { T, die, b, checkPart } = row;
    if (w?.q === undefined) die(`Say which part it goes to, like: turn ${o.id} into "2x"`);
    o.part = w.q;
    o.nth = /^\d+$/.test(T[row.i]) ? +T[row.i++] : undefined;
    checkPart(o, b.get(o.of));
    row.dur = 1;
    return true;
  },
  /* a curly brace is drawn from its middle outwards */
  pen:
    ({ g, stroke }) =>
    (o, { part, al }) => {
      g.translate(o.x, o.y);
      const { w, h } = o;
      g.globalAlpha = al;
      g.lineWidth = 5;
      if (o.b.type === 'box') return stroke(rounded(w, h, 14), part);
      const s = o.b.side === 'over' ? -1 : 1,
        bend = Math.min(h, w / 4),
        curve = (from, by, to) =>
          Array.from({ length: 9 }, (_, i) => {
            const t = i / 8;
            return [0, 1].map(k => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * by[k] + t * t * to[k]);
          });
      for (const d of [1, -1]) {
        const half = [
          ...curve([0, (s * h) / 2], [0, 0], [d * bend, 0]),
          ...curve([d * (w / 2 - bend), 0], [(d * w) / 2, 0], [(d * w) / 2, (-s * h) / 2]),
        ];
        stroke(half, part);
      }
    },
};
export const brace = mark;
export const box = mark;
