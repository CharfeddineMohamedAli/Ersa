/* Arrows between things, and the radius of a circle. */
import { MARKS, ends, isLine } from '../engine/places.js';
import { lerp } from '../engine/tools.js';

/** Reads "from c to s". */
export function join(o, row) {
  const { word, known, die, film } = row,
    like = 'Write it like: arrow a from c to s';
  if (word('"from"') !== 'from') die(like);
  o.from = known(word('a name')).id;
  if (word('"to"') !== 'to') die(like);
  o.to = known(word('a name')).id;
  for (const q of [o.from, o.to].map(w => film.st.get(w)))
    if (isLine(q) && !q.spot && !q.pts && !['point', ...MARKS].includes(q.type))
      die('An arrow must join shapes, text, points or graphs.');
}

export const arrow = {
  ink: 'gray',
  make: join,
  pen:
    ({ stroke }) =>
    (o, { from, p, part, things }) => {
      const { a, b } = o,
        first = from.pad ?? [0, 0],
        last = (b.alpha ? b : a).pad ?? [0, 0],
        e = ends(things.get(b.from), things.get(b.to), [lerp(first[0], last[0], p), lerp(first[1], last[1], p)]),
        x = lerp(e[0], e[2], part),
        y = lerp(e[1], e[3], part);
      if (part <= 0.01) return;
      const shaft = [
        [e[0], e[1]],
        [x, y],
      ];
      stroke(shaft, 1);
      if (b.plain) return;
      const t = Math.atan2(e[3] - e[1], e[2] - e[0]),
        k = 26 * Math.min(1, part * 1.5),
        side = turn => [x - k * Math.cos(t + turn), y - k * Math.sin(t + turn)];
      stroke([side(-0.5), [x, y], side(0.5)], 1);
    },
};

export const radius = {
  make(o, { word, known, die, film }) {
    if (word('"of"') !== 'of') die('Write it like: radius r of c');
    o.of = known(word('a circle name')).id;
    if (film.st.get(o.of).type !== 'circle') die('A radius needs a circle.');
  },
  pen:
    ({ g, stroke }) =>
    (o, { part, things }) => {
      const c = things.get(o.b.of);
      if (part <= 0.01) return;
      const tip = [
        [c.x, c.y],
        [lerp(c.x, c.x + c.w / 2, part), c.y],
      ];
      stroke(tip, 1);
      g.beginPath();
      g.arc(c.x, c.y, 9, 0, 7);
      g.fill();
    },
};
