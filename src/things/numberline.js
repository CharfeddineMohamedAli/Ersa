/* A line of numbers, with a mark that moves along it. */
import { lerp, num, places } from '../engine/tools.js';
import { rangeFrom } from './reading.js';

function setMark(o, v) {
  if (!(v >= o.x0 && v <= o.x1)) throw new Error(`The mark must be a number from ${o.x0} to ${o.x1}.`);
  o.mark = v;
  o.dec = places(v);
}

/** A dot on the line at x, with its number above it. */
export function drawMark({ g, fitText }, { y, h }, x, v, decimals, part = 1) {
  g.beginPath();
  g.arc(x, y + h * 0.08, 17 * Math.min(1, part * 2), 0, 7);
  g.fill();
  if (part > 0.5) fitText(num(v, decimals), x, y - h * 0.25, Math.max(36, h * 0.2) * 1.2, 200);
}

export const numberline = {
  words: ['mark'],
  size: () => [960, 170],
  make(o) {
    o.x0 = 0;
    o.x1 = 10;
  },
  word(o, w, row) {
    if (w !== 'mark') return rangeFrom(o, w, row);
    row.i++;
    row.mark = +row.word('a number');
    return true;
  },
  finish(o, { mark }) {
    if (mark !== undefined) setMark(o, mark);
  },
  turn(o, w) {
    if (w?.q !== undefined) return false;
    setMark(o, w === undefined ? NaN : +w);
    return true;
  },
  pen:
    ({ g, stroke, fitText, stage }) =>
    (o, { from: a, p, part, al, col }) => {
      const { b } = o;
      g.translate(o.x, o.y);
      const span = b.x1 - b.x0,
        mag = Math.pow(10, Math.floor(Math.log10(span / 10))),
        step = [1, 2, 5, 10].map(m => m * mag).find(m => span / m <= 12.01),
        fs = Math.max(36, o.h * 0.2),
        half = o.w / 2 - 30,
        X = v => -half + ((v - b.x0) / span) * half * 2,
        y = o.h * 0.08,
        d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)),
        end = lerp(-half, half, part);
      g.strokeStyle = g.fillStyle = stage.skin.soft;
      g.lineWidth = 5;
      stroke(
        [
          [-half, y],
          [end, y],
        ],
        1,
      );
      for (let k = Math.ceil(b.x0 / step - 1e-9); k * step <= b.x1 + 1e-9; k++) {
        const x = X(k * step);
        if (x > end + 1) break;
        stroke(
          [
            [x, y - 12],
            [x, y + 12],
          ],
          1,
        );
        fitText(num(k * step, d), x, y + o.h * 0.3, fs, ((half * 2 * step) / span) * 0.9);
      }
      if (b.mark !== undefined && part > 0.98) {
        const v = lerp(a.mark ?? b.mark, b.mark, p);
        g.fillStyle = col;
        drawMark({ g, fitText }, { y: 0, h: o.h }, X(v), v, Math.max(a.dec || 0, b.dec || 0));
      }
    },
};
