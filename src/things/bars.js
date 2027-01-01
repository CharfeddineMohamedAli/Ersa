/* Bars that compare amounts. */
import { lerp, num, places } from '../engine/tools.js';
import { dataFrom, sheetFrom } from './reading.js';

function setBars(o, text) {
  const L = text.split(',').map(q => q.trim().match(/^(.*?\S)(?:\s*[:=]\s*|\s+)(-?\d+(?:\.\d+)?)(%?)$/));
  if (L.some(m => !m)) throw new Error('Write each bar as a name and a number, like: "Mon 3, Tue 5" or "Class 1: 3, Class 2: 5"');
  fillBars(o, L);
}
/* each bar is [anything, name, number, unit] */
function fillBars(o, L) {
  if (L.length < 2 || L.length > 8) throw new Error('Use 2 to 8 bars.');
  if (L.some(m => +m[2] < 0)) throw new Error("Bars can't show numbers below zero.");
  if (o.vals && o.vals.length !== L.length) throw new Error(`Keep the same number of bars (${o.vals.length}).`);
  o.names = L.map(m => m[1]);
  o.vals = L.map(m => +m[2]);
  o.unit = L.map(m => m[3]);
  o.dec = Math.max(...L.map(m => places(m[2])));
}

export const bars = {
  ink: 'next',
  size: () => [680, 440],
  word(o, w, row) {
    if (w.q === undefined) return dataFrom(o, row);
    row.i++;
    setBars(o, w.q);
    return true;
  },
  finish(o, { die }) {
    if (!o.vals) die('Bars need names and numbers in quotes, like: bars b "Mon 3, Tue 5"');
  },
  data(o, { fromData, show, die }) {
    const { name, sheet, cols, rows } = fromData('bars', 2);
    if (rows.length > 8)
      die(
        `Bars have room for 8 rows, and this has ${rows.length}. Write it like: bars ${o.id} from ${name} ${cols.map(k => sheet.columns[k]).join(' ')} top 8`,
      );
    if (rows.some(q => typeof q[cols[1]] !== 'number'))
      die(`The column "${sheet.columns[cols[1]]}" needs a number in every row.`);
    fillBars(
      o,
      rows.map(q => [null, show(q[cols[0]]), show(q[cols[1]]), '']),
    );
  },
  turn(o, w, row) {
    if (sheetFrom(o, w, row)) return true;
    if (w?.q === undefined) return false;
    setBars(o, w.q);
    return true;
  },
  pen:
    ({ g, stroke, fitText, stage }) =>
    (o, { from: a, p, part, al, col }) => {
      const { b } = o;
      g.translate(o.x, o.y);
      const v = b.vals.map((x, i) => lerp(a.vals[i], x, p)),
        max = lerp(Math.max(...a.vals), Math.max(...b.vals), p) || 1,
        n = v.length,
        slot = o.w / n,
        fs = Math.max(30, o.h * 0.085),
        foot = fs * 1.5,
        room = o.h - foot - fs * 1.4,
        y0 = o.h / 2 - foot;
      g.strokeStyle = stage.skin.line;
      g.lineWidth = 3;
      stroke(
        [
          [-o.w / 2, y0],
          [o.w / 2, y0],
        ],
        1,
      );
      v.forEach((x, i) => {
        const grow = Math.max(0, Math.min(1, part * (1 + n * 0.15) - i * 0.15)),
          h = (x / max) * room * grow,
          cx = -o.w / 2 + slot * (i + 0.5);
        g.fillStyle = col;
        g.fillRect(cx - slot * 0.34, y0 - h, slot * 0.68, h);
        g.fillStyle = stage.skin.colors.ink;
        fitText(num(x * grow, Math.max(a.dec, b.dec)) + b.unit[i], cx, y0 - h - fs * 0.65, fs, slot * 0.95);
        if (a.names[i] !== b.names[i]) {
          g.globalAlpha = al * Math.max(0, 1 - p * 2);
          fitText(a.names[i], cx, y0 + fs * 0.85, fs, slot * 0.92);
          g.globalAlpha = al * Math.max(0, p * 2 - 1);
        }
        fitText(b.names[i], cx, y0 + fs * 0.85, fs, slot * 0.92);
        g.globalAlpha = al;
      });
    },
};
