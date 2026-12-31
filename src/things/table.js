/* Tables. */
import { pretty } from '../engine/tools.js';
import { dataFrom, sheetFrom } from './reading.js';

function setTable(o, text) {
  const rows = text.split(';').map(q => q.split(',').map(w => pretty(w.trim())));
  if (rows.at(-1).length === 1 && !rows.at(-1)[0]) rows.pop();
  if (!rows.length || rows.length > 9 || rows[0].length > 6) throw new Error('A table can have up to 9 rows and 6 columns.');
  if (rows.some(q => q.length !== rows[0].length)) throw new Error('Give every row of the table the same number of columns.');
  o.rows = rows;
}

export const table = {
  ink: 'next',
  glow: false,
  size: o => [o.rows[0].length * 230, o.rows.length * 78],
  word(o, w, row) {
    if (w.q === undefined) return dataFrom(o, row);
    row.i++;
    setTable(o, w.q);
    return true;
  },
  finish(o, { die }) {
    if (!o.rows) die('A table needs its contents in quotes, like: table t "Name, Age; Ana, 30"');
  },
  data(o, { fromData, show, die }) {
    const { name, sheet, cols, rows } = fromData('table');
    if (rows.length > 8)
      die(
        `A table has room for 8 rows, and this has ${rows.length}. Write it like: table ${o.id} from ${name} rows 1 to 8, or: top 5`,
      );
    o.rows = [cols.map(k => sheet.heads[k]), ...rows.map(q => cols.map(k => show(q[k])))];
  },
  turn(o, w, row) {
    if (!sheetFrom(o, w, row)) {
      if (w?.q === undefined) return false;
      setTable(o, w.q);
    }
    row.resize(o);
    return true;
  },
  pen({ g, stroke, fitText, stage }) {
    function draw(o, part, al, col) {
      const { rows } = o.b,
        tall = o.h / rows.length,
        wide = o.w / rows[0].length,
        [left, top] = [o.x - o.w / 2, o.y - o.h / 2];
      rows.forEach((r, j) => {
        const k = Math.max(0, Math.min(1, part * (rows.length + 1) - j));
        g.globalAlpha = al * k * (j ? 0 : 0.25);
        g.fillStyle = col;
        g.fillRect(left, top, o.w, j ? 0 : tall);
        g.globalAlpha = al * k;
        g.fillStyle = j ? stage.skin.colors.ink : col;
        r.forEach((text, c) => fitText(text, left + wide * (c + 0.5), top + tall * (j + 0.52), tall * 0.5, wide * 0.9));
        g.globalAlpha = al * k * 0.5;
        g.lineWidth = j ? 2 : 4;
        g.strokeStyle = j ? stage.skin.line : col;
        if (j < rows.length - 1)
          stroke(
            [
              [left, top + tall * (j + 1)],
              [left + o.w, top + tall * (j + 1)],
            ],
            1,
          );
      });
    }
    /* the old rows fade out before the new ones come in */
    return (o, { p, part, al, col }) => {
      const { a, b } = o,
        old = a.alpha && b.alpha && a.rows !== b.rows;
      if (old && p < 0.5) draw({ ...o, b: a }, 1, al * (1 - p * 2), col);
      else draw(o, part, old ? al * (p * 2 - 1) : al, col);
    };
  },
};
