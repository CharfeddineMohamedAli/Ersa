/* A path that a formula describes, on a plane, a graph or in a space. */
import { formula } from '../engine/formula.js';
import { hostOf, inner, onStage } from '../engine/places.js';
import { lerp } from '../engine/tools.js';
import { amountFrom, hostFrom } from './reading.js';

/* a path is written as two or three formulas of t, one for each direction */
function setPath(o, text, size) {
  const parts = text.split(',');
  if (parts.length !== size)
    throw new Error(
      `This path needs ${size} formulas of t, like: "${size === 3 ? 'cos(t), sin(t), t / 4' : '2cos(t), 2sin(t)'}"`,
    );
  let f;
  try {
    f = parts.map(q => formula(q, ['t']));
  } catch {
    throw new Error(`Can't read the path "${text}". Use t, like: "${size === 3 ? 'cos(t), sin(t), t / 4' : '2cos(t), 2sin(t)'}"`);
  }
  o.src = text;
  o.pos = t => f.map(q => q(t));
}

/** Keeps what is drawn next inside the graph or plane, with some room around it. */
export function clipTo(g, host, room = 0) {
  const d = host.type === 'graph' ? inner(host, host.numbers) : host;
  g.beginPath();
  g.rect(d.x - d.w / 2 - room, d.y - d.h / 2 - room, d.w + room * 2, d.h + room * 2);
  g.clip();
}

export const path = {
  ink: 'yellow',
  make(o, row) {
    const { T, word, die } = row,
      w = T[row.i++],
      like = 'path h "2cos(t), 2sin(t)" on p';
    if (!w?.q) die(`A path needs formulas in quotes, like: ${like}`);
    const c = hostFrom(o, row, { of: ['space', 'plane', 'graph'], like }, 'on');
    setPath(o, w.q, c.type === 'space' ? 3 : 2);
    Object.assign(o, { from: 0, till: Math.PI * 2 });
    if (T[row.i] !== 'from') return;
    row.i++;
    o.from = amountFrom(row);
    if (word('"to"') !== 'to') die('Write it like: from 0 to 2pi');
    o.till = amountFrom(row);
    if (!(o.till > o.from)) die('A path must go from a smaller to a larger number.');
  },
  turn(o, w, row) {
    if (w?.q === undefined) return false;
    setPath(o, w.q, hostOf(row.b, o).type === 'space' ? 3 : 2);
    return true;
  },
  pen:
    ({ g, stroke }) =>
    (o, { p, part, al, host }) => {
      const { a, b } = o,
        h = host(o),
        till = lerp(b.from, b.till, part);
      clipTo(g, h, 20);
      g.globalAlpha = al;
      const line = Array.from({ length: 241 }, (_, i) => {
        const t = lerp(b.from, till, i / 240),
          [A, B] = [a.pos(t), b.pos(t)];
        return onStage(
          h,
          A.map((v, k) => lerp(v, B[k], p)),
        );
      }).filter(q => q.every(Number.isFinite));
      if (line.length > 1) stroke(line, 1);
    },
};
