/* Lines and angles, whose corners are numbers on a plane, a graph or a space. */
import { degreesOf, evenly } from '../engine/corners.js';
import { onStage } from '../engine/places.js';
import { lerp, within } from '../engine/tools.js';
import { join } from './arrow.js';
import { hostFrom, numbersFrom, switchOn } from './reading.js';

/** Draws a point, line, polygon or angle that has corners. */
export function cornersPen({ g, stroke, fitText, shape }) {
  function figure(o, at, part, al, p, m) {
    const [A, B] = evenly(o.a.pts, o.b.pts),
      P = A.map((v, i) => v.map((k, c) => lerp(k, B[i][c], p))),
      S = P.map(at),
      /* a matrix bends the plane, so lengths and angles are measured after it */
      real = m ? P.map(([x, y]) => [m[0] * x + m[1] * y, m[2] * x + m[3] * y]) : P;
    if (S.flat().some(v => !Number.isFinite(v))) return;
    const size = 34,
      write = (text, x, y) => {
        g.globalAlpha = al * within(part * 2 - 1);
        fitText(text, x, y, size, 200);
      };
    if (o.b.type === 'point') {
      g.globalAlpha = al;
      g.beginPath();
      g.arc(...S[0], 15 * Math.min(1, part * 2), 0, 7);
      g.fill();
    } else if (o.b.type === 'line') {
      g.globalAlpha = al;
      stroke(S, part);
      if (o.b.measure) {
        const [[x0, y0], [x1, y1]] = S,
          l = Math.hypot(x1 - x0, y1 - y0) || 1,
          s = x1 < x0 || (x1 === x0 && y1 < y0) ? -1 : 1,
          long = Math.hypot(...real[1].map((v, k) => v - real[0][k]));
        write(String(+long.toFixed(2)), (x0 + x1) / 2 + ((y1 - y0) / l) * 52 * s, (y0 + y1) / 2 - ((x1 - x0) / l) * 52 * s);
      }
    } else if (o.b.type === 'polygon') {
      g.globalAlpha = al * lerp(o.a.fill ?? 0.22, o.b.fill ?? 0.22, p) * within(part * 2 - 1);
      shape(S);
      g.fill();
      g.globalAlpha = al;
      stroke([...S, S[0]], part);
    } else {
      const [v, a, b] = S,
        arms = [a, b].map(q => Math.hypot(q[0] - v[0], q[1] - v[1])),
        r = Math.min(64, Math.min(...arms) * 0.45),
        t0 = Math.atan2(a[1] - v[1], a[0] - v[0]);
      let sweep = Math.atan2(b[1] - v[1], b[0] - v[0]) - t0;
      sweep = Math.atan2(Math.sin(sweep), Math.cos(sweep));
      const on = (t, k = 1) => [v[0] + Math.cos(t) * r * k, v[1] + Math.sin(t) * r * k],
        square = Math.abs(degreesOf(real) - 90) < 0.05;
      g.lineWidth = 5;
      const arc = square
        ? [on(t0, 0.7), on(t0 + sweep / 2, 0.7 * Math.SQRT2), on(t0 + sweep, 0.7)]
        : Array.from({ length: 33 }, (_, i) => on(t0 + (sweep * i) / 32));
      g.globalAlpha = al * 0.22 * within(part * 2 - 1);
      shape([v, ...arc]);
      g.fill();
      g.globalAlpha = al;
      stroke(arc, part);
      if (o.b.measure) write(`${+degreesOf(real).toFixed(1)}°`, ...on(t0 + sweep / 2, 1 + 44 / r));
    }
  }
  return (o, { p, part, al, host }) => {
    const h = host(o);
    figure(o, v => onStage(h, v), part, al, p, h.m);
  };
}

export const line = {
  ink: 'ink',
  make(o, row) {
    const { T, word, die } = row,
      next = String(T[row.i + 1]).replace('(', '');
    /* a line between two things is an arrow without a head */
    if (T[row.i] === 'from' && Number.isNaN(+next)) {
      Object.assign(o, { type: 'arrow', plain: true, color: 'gray' });
      return join(o, row);
    }
    const like = 'line l from 0 0 to 3 4 on p';
    if (word('"from"') !== 'from') die(`Write it like: ${like}, or: line l from c to s`);
    const [from, j] = numbersFrom(T, row.i),
      [to, k] = numbersFrom(T, j + 1);
    if (T[j] !== 'to') die(`Write it like: ${like}`);
    row.i = k;
    const c = hostFrom(o, row, { of: ['plane', 'graph', 'space'], like }, 'on'),
      size = c.type === 'space' ? 3 : 2;
    if (from.length !== size || to.length !== size)
      die(`Both ends need ${size} numbers, like: line l from ${size === 3 ? '0 0 0 to 1 2 2 on w' : '0 0 to 3 4 on p'}`);
    o.pts = [from, to];
  },
  word: (o, w, row) => w === 'length' && !!o.pts && switchOn(o, row, 'measure'),
  turn(o, w, row) {
    const { T, die } = row,
      size = o.pts[0].length,
      [from, j] = numbersFrom(T, row.i - 1),
      [to, k] = numbersFrom(T, j + 1);
    if (from.length !== size || to.length !== size || T[j] !== 'to')
      die(`Write it like: turn ${o.id} into ${size === 3 ? '0 0 0 to 1 1 2' : '0 0 to 4 1'}`);
    row.i = k;
    o.pts = o.type === 'angle' ? [o.pts[0], from, to] : [from, to];
    return true;
  },
  pen: cornersPen,
};

export const angle = {
  ink: 'yellow',
  make(o, row) {
    const { word, die, T } = row,
      like = 'angle a at 0 0 from 3 0 to 0 4 on p',
      pts = [];
    for (const w of ['at', 'from', 'to']) {
      if (word(`"${w}"`) !== w) die(`Write it like: ${like}`);
      const [n, k] = numbersFrom(T, row.i);
      if (n.length !== 2) die(`Write it like: ${like}`);
      pts.push(n);
      row.i = k;
    }
    hostFrom(o, row, { of: ['plane'], like }, 'on');
    o.pts = pts;
  },
  word: (o, w, row) => w === 'degrees' && switchOn(o, row, 'measure'),
  turn: line.turn,
  pen: cornersPen,
};
