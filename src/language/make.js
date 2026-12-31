/* Makes the things that a script asks for: "circle c", "graph g ...". They stay hidden until something shows them.
   What only one kind of thing knows is in its own file, in ../things. */
import { COL } from '../data/looks.js';
import { isLine } from '../engine/places.js';
import { near } from '../engine/tools.js';
import { THINGS } from '../things/index.js';
import { RESERVED } from './words.js';

/* things without a color of their own get the next one, so that a plain script isn't all white */
const PALETTE = ['blue', 'orange', 'green', 'pink', 'yellow', 'purple', 'red'];

export function make(film, row) {
  const { st, groups, defs } = film;
  const { word, counts, v, extra, eq, die, L, T, position, checkSize } = row;
  const own = defs.has(v),
    thing = own ? THINGS.custom : THINGS[v],
    { ink = 'ink' } = thing;

  const id = word('a name after ' + (counts ? 'number' : v));
  if (RESERVED.includes(id) && !(extra.plain && id === (eq ? 'equation' : v)))
    die(`"${id}" is a word of the language. Pick another name.`);
  if (st.has(id) || groups.has(id)) die(`The name "${id}" is already used.`);
  const o = {
    id,
    type: own ? 'custom' : v,
    line: L,
    size: 1,
    color: ink === 'next' ? PALETTE[film.made++ % PALETTE.length] : ink,
    alpha: 0,
    draw: 1,
    rel: null,
    n: 0,
    u: 0,
    math: eq,
  };
  thing.make?.(o, row);
  while (row.i < T.length) {
    const w = T[row.i];
    if (typeof w === 'string' && COL[w]) {
      /* "square s red" means the same as "square s, color red" */
      row.i++;
      o.color = w;
      o.painted = true;
    } else if (w === 'filled' && o.pts) {
      row.i++;
      o.fill = 1;
    } else if (thing.word?.(o, w, row)) {
      /* it was a word of this thing */
    } else if (w === 'color') {
      row.i++;
      const c = word('a color');
      if (!COL[c]) die(`No color "${c}".${near(c, Object.keys(COL)) || ' Use ' + Object.keys(COL).join(', ') + '.'}`);
      o.color = c;
      o.painted = true;
    } else if (w === 'size') {
      row.i++;
      const s = +word('a number');
      o.size = s;
    } else if (['at', 'above', 'below', 'left', 'right', 'inside'].includes(w)) {
      if (isLine(o)) die(`${/^[aeiou]/.test(v) ? 'An' : 'A'} ${v} has no place of its own. It goes with what it belongs to.`);
      o.rel = position();
    } else
      die(
        `"${w.q ?? w}" doesn't fit here.${typeof w === 'string' ? near(w, ['color', 'size', 'mark', 'from', 'above', 'below', 'left', 'right', 'inside', 'at']) : ''}`,
      );
  }
  thing.finish?.(o, row);
  if (o.spot) Object.assign(o, { big: o.size, size: 1 });
  checkSize(o.big ?? o.size, o);
  row.resize(o);
  st.set(id, o);
  film.recent = id;
}
