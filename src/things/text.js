/* Words, equations and numbers. All three are text: "math" marks an equation, and "num" a number. */
import { MARKS } from '../engine/places.js';
import { font } from '../engine/stage.js';
import { blend, lerp, num, places, pretty } from '../engine/tools.js';

function setNumber(o, text) {
  if (!/^-?\d+(\.\d+)?$/.test(text ?? '')) throw new Error('Expected a number, like: turn n into 100');
  o.num = +text;
  o.dec = places(text);
  o.text = num(o.num, o.dec) + (o.unit ?? '');
}

export const text = {
  glow: false,
  rotates: true,
  make(o, row) {
    if (row.counts) setNumber(o, row.T[row.i++]);
  },
  word(o, w, row) {
    if (w.q === undefined) return false;
    row.i++;
    if (row.counts) {
      o.unit = w.q;
      o.text += w.q;
    } else o.text = o.math ? w.q : pretty(w.q);
    return true;
  },
  finish(o, { die, equation }) {
    if (!o.text) die(o.math ? 'An equation needs a formula in quotes.' : 'Text needs words in quotes.');
    if (o.math) equation(o.text, 84);
  },
  turn(o, w, row) {
    const { die, b, equation, spot } = row;
    if (o.num !== undefined) {
      setNumber(o, w);
      row.dur = 1.6;
      return true;
    }
    if (w?.q === undefined) return false;
    if (!w.q.trim()) die('Put the new words in quotes.');
    if (o.math) equation(w.q, 84);
    o.text = o.math ? w.q : pretty(w.q);
    /* a brace or box around words that are gone now leaves, with its label */
    for (const q of b.values())
      if (q.alpha && MARKS.includes(q.type) && q.of === o.id && q.part) {
        if (o.math ? spot(o.text, 84, q.part, q.nth) : o.text.split(q.part).length > (q.nth ?? 1)) continue;
        q.alpha = 0;
        for (const t of b.values()) if (t.type === 'text' && t.rel?.ref === q.id) t.alpha = 0;
      }
    row.dur = 0.8;
    row.hold = 0.35 + w.q.length * 0.035;
    return true;
  },
  tint(o, part, color, { die, equation, has }) {
    if (!o.math) return false;
    equation(part, 84);
    if (!has(o.text, part)) die(`"${part}" isn't in equation ${o.id}.`);
    o.tints = [...(o.tints ?? []), { part, color }];
    return true;
  },
  pen:
    ({ g, equation, morph }) =>
    (o, { p, al, col }) => {
      const { a, b } = o;
      const lean = o.yaw;
      if (lean) {
        g.translate(o.x, o.y);
        g.rotate(lean);
        g.translate(-o.x, -o.y);
      }
      const same = a.text === b.text && a.alpha && b.alpha,
        put = (q, k) => {
          if (k <= 0) return;
          g.globalAlpha = al * k;
          const fs = same ? lerp(a.fs, b.fs, p) : q.fs;
          if (q.math) {
            const e = equation(q.text, fs);
            g.textAlign = 'left';
            g.textBaseline = 'alphabetic';
            e.d(o.x - e.w / 2, o.y + (e.up - e.dn) / 2);
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            return;
          }
          g.font = font(fs);
          q.lines.forEach((t, i) => g.fillText(t, o.x, o.y + fs * 0.04 + (i - (q.lines.length - 1) / 2) * fs * 1.15));
        };
      if (b.num !== undefined && a.alpha && a.num !== b.num) {
        const text = num(lerp(a.num, b.num, p), Math.max(a.dec, b.dec)) + (b.unit ?? '');
        put({ ...b, fs: lerp(a.fs, b.fs, p), lines: [p === 1 ? b.text : text] }, 1);
      } else if (a.math && b.math && ((a.text !== b.text && a.alpha && b.alpha) || a.tints || b.tints)) {
        const from = a.alpha ? a : b,
          to = b.alpha ? b : a;
        g.save();
        g.translate(o.x, o.y);
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        morph(from.text, from.fs, to.text, to.fs, p, al, { tints: [from.tints, to.tints], base: col, blend });
        g.restore();
      } else if (a.text !== b.text && a.alpha) {
        put(a, Math.max(0, 1 - p * 2));
        put(b, Math.max(0, p * 2 - 1));
      } else put(b, 1);
    },
};
