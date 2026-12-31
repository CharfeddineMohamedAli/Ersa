/* Reads one line word by word: names, places, data and sizes. Everything here stops the line with a message when something is wrong. */
import { ICONS } from '../data/icons.js';
import { COL } from '../data/looks.js';
import { SOLIDS } from '../engine/solids.js';
import { near } from '../engine/tools.js';
import { fillBars, setPoints } from '../things/contents.js';
import { partsFrom } from '../things/extras.js';
import { unroll } from './repeat.js';
import { SHAPES } from './words.js';

export function lineReader(stage, { equation, spot }) {
  return function readLine(film, row) {
    const { st, sheets, say, defs, add } = film;
    const { line } = row;

    const die = m => {
      throw new Error(m);
    };

    const T = [...line.matchAll(/"([^"]*)"|[^\s,"]+/g)].map(m => (m[1] !== undefined ? { q: m[1] } : m[0].toLowerCase()));

    row.i = 0;

    const word = what => {
      const w = T[row.i++];
      if (typeof w !== 'string') die(`Expected ${what}.`);
      return w;
    };

    const known = (w, s = st) =>
      (w?.q !== undefined && die(`Use the name of the thing here, not "${w.q}" in quotes.`)) ||
      s.get(w) ||
      die(`Nothing is named "${w}" yet.${near(w, s.keys()) || ' Make it on an earlier line.'}`);

    const position = () => {
      let w = T[row.i];
      if (w === 'to' || w === 'at') {
        row.i++;
        w = T[row.i];
      }
      if (['above', 'below', 'inside'].includes(w)) {
        row.i++;
        return { k: w, ref: known(word('a name')).id };
      }
      if ((w === 'left' || w === 'right') && T[row.i + 1] === 'of') {
        row.i += 2;
        return { k: w, ref: known(word('a name')).id };
      }
      if ((w === 'top' || w === 'bottom') && (T[row.i + 1] === 'left' || T[row.i + 1] === 'right')) {
        row.i += 2;
        return { at: w + ' ' + T[row.i - 1] };
      }
      if (['top', 'bottom', 'left', 'right', 'center'].includes(w)) {
        row.i++;
        return { at: w };
      }
      /* an exact place, measured from the top left corner of the picture */
      if (typeof w === 'string' && /^-?[\d.]+%$/.test(w)) {
        const xy = [w, T[row.i + 1]].map(q => (/^-?[\d.]+%$/.test(q) ? parseFloat(q) / 100 : NaN));
        if (xy.some(Number.isNaN)) die('An exact place needs two percentages, like: at 25% 60%');
        row.i += 2;
        return { xy };
      }
      if (st.has(w)) die(`Say which side of ${w}, like: right of ${w}, above ${w} or inside ${w}`);
      die('Position not understood. Try "at top", "above c" or "at 25% 60%".');
    };

    /* "d month sales rows 1 to 8": which columns and rows of some data. T[i] is the name of the data */
    const fromData = (kind, need) => {
      const name = T[row.i++],
        sheet = sheets.get(name),
        cols = [],
        has = `It has ${sheet.columns.join(', ')}.`;
      while (typeof T[row.i] === 'string' && sheet.columns.includes(T[row.i]) && cols.length < (need ?? 6))
        cols.push(sheet.columns.indexOf(T[row.i++]));
      if (need && cols.length < need) {
        const w = typeof T[row.i] === 'string' && !['rows', 'top'].includes(T[row.i]) ? T[row.i] : null;
        die(
          w
            ? `The data ${name} has no column "${w}".${near(w, sheet.columns) || ` ${has}`}`
            : `Say which ${need} columns to use, like: ${kind} x from ${name} ${sheet.columns.slice(0, 2).join(' ')}. ${has}`,
        );
      }
      if (!cols.length) cols.push(...sheet.columns.slice(0, 6).keys());
      let rows = sheet.rows;
      if (T[row.i] === 'rows' || T[row.i] === 'row') {
        const [a, b] = [+T[row.i + 1], T[row.i + 2] === 'to' ? +T[row.i + 3] : +T[row.i + 1]];
        row.i += T[row.i + 2] === 'to' ? 4 : 2;
        if (!(a >= 1 && b >= a && b <= rows.length)) die(`${name} has rows 1 to ${rows.length}.`);
        rows = rows.slice(a - 1, b);
      }
      if (T[row.i] === 'top') {
        const n = +T[row.i + 1],
          by = cols.at(-1);
        row.i += 2;
        if (!(n >= 1)) die('Say how many, like: top 5');
        rows = rows
          .filter(q => typeof q[by] === 'number')
          .sort((a, b) => b[by] - a[by])
          .slice(0, n);
      }
      return { name, sheet, cols, rows };
    };

    const show = v => (typeof v === 'number' ? String(+v.toFixed(2)) : v);

    const useData = o => {
      const kind = o.type;
      if (kind === 'table') {
        const { name, sheet, cols, rows } = fromData(kind);
        if (rows.length > 8)
          die(
            `A table has room for 8 rows, and this has ${rows.length}. Write it like: table ${o.id} from ${name} rows 1 to 8, or: top 5`,
          );
        o.rows = [cols.map(k => sheet.heads[k]), ...rows.map(q => cols.map(k => show(q[k])))];
      } else if (kind === 'bars') {
        const { name, sheet, cols, rows } = fromData(kind, 2);
        if (rows.length > 8)
          die(
            `Bars have room for 8 rows, and this has ${rows.length}. Write it like: bars ${o.id} from ${name} ${cols.map(k => sheet.columns[k]).join(' ')} top 8`,
          );
        if (rows.some(q => typeof q[cols[1]] !== 'number'))
          die(`The column "${sheet.columns[cols[1]]}" needs a number in every row.`);
        const was = o.vals;
        fillBars(
          o,
          rows.map(q => [null, show(q[cols[0]]), show(q[cols[1]]), '']),
        );
        return was;
      } else {
        const { sheet, cols, rows } = fromData(kind, 2),
          [x, y] = cols,
          /* names such as months go side by side */
          named = rows.some(q => typeof q[x] !== 'number'),
          points = rows.map((q, k) => [named ? k + 1 : q[x], q[y]]).filter(q => typeof q[1] === 'number');
        if (!points.length) die(`The column "${sheet.columns[y]}" has no numbers.`);
        const dotted = T[row.i] === 'points' || T[row.i] === 'dots';
        if (dotted) row.i++;
        setPoints(o, points, named ? rows.map(q => show(q[x])) : null, dotted);
      }
    };

    const isData = k => T[k] === 'from' && sheets.has(T[k + 1]);

    const checkPart = (o, c) => {
      if (c.type !== 'text')
        die(`Only text and equations have parts. For the whole thing, write: ${o.type} ${o.id} ${o.side} ${c.id}`);
      if (c.math) equation(o.part, 84);
      if (c.math ? !spot(c.text, 84, o.part, o.nth) : c.text.split(o.part).length <= (o.nth ?? 1))
        die(`"${o.part}" isn't in ${say(c)}${o.nth > 1 ? ` ${o.nth} times` : ''}.`);
    };

    const checkSize = (z, o) => {
      const [low, high] = o.spot ? [0.05, st.get(o.of).x1 * 2] : [0.1, 5];
      if (!(z >= low && z <= high)) die(`Size must be from ${low} to ${high}.`);
    };

    /* a place in a space: two numbers stand on the floor, three are exact */
    const spotIn = c => {
      if (T[row.i] === 'at' || T[row.i] === 'to') row.i++;
      const spot = [];
      while (typeof T[row.i] === 'string' && spot.length < 3 && /^\(?-?[\d.]+\)?$/.test(T[row.i]))
        spot.push(+T[row.i++].replace(/[()]/g, ''));
      if (spot.length < 2) die(`Say where it goes in the space, like: at 1 2 to stand on the floor, or at 1 2 3`);
      spot.forEach((n, k) => {
        const [low, high] = k < 2 ? [c.x0, c.x1] : [c.z0, c.z1];
        if (!(n >= low && n <= high)) die(`${'xyz'[k]} goes from ${low} to ${high} in this space.`);
      });
      return spot;
    };

    /* the parts of an object that the script defined, with its inputs filled in */
    const built = name => {
      const { inputs, body, known, line: from } = defs.get(name),
        given = inputs.map(q => {
          const w = T[row.i++];
          if (w === undefined) die(`${name} needs ${inputs.join(' and ')}, like: ${name} a ${inputs.map(() => '...').join(' ')}`);
          return w.q ?? w;
        }),
        numbers = inputs.map((q, k) => [q, Number(given[k])]).filter(([, n]) => !Number.isNaN(n)),
        text = body.map(q => inputs.reduce((t, w, k) => t.replaceAll(new RegExp(`\\{${w}\\}`, 'gi'), () => given[k]), q));
      const lines = unroll(text, (at, m) => add(from + at, m), {
        ...known,
        names: [...known.names, ...numbers.map(q => q[0])],
        values: [...known.values, ...numbers.map(q => q[1])],
      });
      try {
        return partsFrom(lines, { colors: COL, flat: SHAPES, solids: SOLIDS, icons: Object.keys(ICONS) });
      } catch (e) {
        if (!e.at) throw e;
        add(from + e.at, e.message);
        throw new Error(`${name} can't be made until line ${from + e.at} is fixed.`);
      }
    };
    return Object.assign(row, {
      die,
      T,
      word,
      known,
      position,
      fromData,
      show,
      useData,
      isData,
      checkPart,
      checkSize,
      spotIn,
      built,
    });
  };
}
