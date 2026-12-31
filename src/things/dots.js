/* Rows of dots, for counting and multiplying. */
import { lerp } from '../engine/tools.js';

function setDots(o, T, i) {
  const a = +T[i++];
  let rows, cols;
  if (T[i] === 'by') {
    rows = a;
    cols = +T[i + 1];
    i += 2;
  } else {
    cols = Math.min(a, Math.ceil(Math.sqrt(a * 1.6)));
    rows = Math.ceil(a / cols);
  }
  const n = T[i - 2] === 'by' ? rows * cols : a;
  if (!(
    Number.isInteger(rows) &&
    Number.isInteger(cols) &&
    Number.isInteger(n) &&
    n >= 1 &&
    n <= 100 &&
    rows <= 20 &&
    cols <= 20
  ))
    throw new Error('Use 1 to 100 dots, like: 12 or 3 by 4');
  o.rows = rows;
  o.cols = cols;
  o.count = n;
  return i;
}

export const dots = {
  ink: 'next',
  size: o => [o.cols * 64, o.rows * 64],
  make(o, row) {
    row.i = setDots(o, row.T, row.i);
  },
  turn(o, w, row) {
    if (w?.q !== undefined) return false;
    row.i = setDots(o, row.T, row.i - 1);
    row.resize(o);
    return true;
  },
  pen:
    ({ g }) =>
    (o, { from: a, p, part, al, col }) => {
      const { b } = o;
      g.translate(o.x, o.y);
      const at = (q, i) => {
        const c = q.w / q.cols;
        return [((i % q.cols) - (q.cols - 1) / 2) * c, (Math.floor(i / q.cols) - (q.rows - 1) / 2) * c, c * 0.34];
      };
      g.fillStyle = col;
      for (let i = 0, n = Math.max(a.count, b.count); i < n; i++) {
        const A = at(i < a.count ? a : b, i),
          B = at(i < b.count ? b : a, i),
          k = i >= a.count ? p : i >= b.count ? 1 - p : 1;
        const pop = part < 1 ? Math.max(0, Math.min(1, (part * (n + 4)) / 4 - i / 4)) : 1;
        g.globalAlpha = al * k;
        g.beginPath();
        g.arc(lerp(A[0], B[0], p), lerp(A[1], B[1], p), lerp(A[2], B[2], p) * pop, 0, 7);
        g.fill();
      }
    },
};
