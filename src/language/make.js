/* Makes the things that a script asks for: "circle c", "graph g ...". They stay hidden until something shows them. */
import { ICON_COLORS } from '../data/icons.js';
import { COL } from '../data/looks.js';
import { formula } from '../engine/formula.js';
import { MARKS, isLine } from '../engine/layout.js';
import { assembled } from '../engine/models.js';
import { SOLIDS } from '../engine/solids.js';
import { FINISHES } from '../engine/space.js';
import { near, pretty, rgb } from '../engine/tools.js';
import { sample, setBars, setDots, setIcon, setMark, setNumber, setPath, setSurface, setTable } from '../things/contents.js';
import { cornersFrom, numbersFrom, setCode, setField } from '../things/extras.js';
import { WORLDS, simulate } from '../things/simulate.js';
import { RESERVED, SHAPES } from './words.js';

/* things without a color get the next one, so that a plain script isn't all white */
const COLORED = [...SHAPES, ...SOLIDS, 'icon', 'graph', 'bars', 'dots', 'curve', 'table', 'custom', ...WORLDS],
  PALETTE = ['blue', 'orange', 'green', 'pink', 'yellow', 'purple', 'red'];

export function makerOf(stage, { setModel, setMolecule, setPicture, equation, setSize }) {
  return function make(film, row) {
    const { st, groups, defs, say } = film;
    const { word, counts, v, extra, eq, die, L, known, built, T, checkPart, isData, useData, spotIn, position, line, checkSize } =
      row;

    const id = word('a name after ' + (counts ? 'number' : v));
    if (RESERVED.includes(id) && !(extra.plain && id === (eq ? 'equation' : v)))
      die(`"${id}" is a word of the language. Pick another name.`);
    if (st.has(id) || groups.has(id)) die(`The name "${id}" is already used.`);
    const o = {
      id,
      type: defs.has(v) ? 'custom' : v,
      line: L,
      size: 1,
      color:
        v === 'arrow' ? 'gray' : COLORED.includes(defs.has(v) ? 'custom' : v) ? PALETTE[film.made++ % PALETTE.length] : 'ink',
      alpha: 0,
      draw: 1,
      rel: null,
      n: 0,
      u: 0,
      math: eq,
    };
    let formulaText = null;
    if (v === 'radius') {
      if (word('"of"') !== 'of') die('Write it like: radius r of c');
      o.of = known(word('a circle name')).id;
      if (st.get(o.of).type !== 'circle') die('A radius needs a circle.');
    }
    if (defs.has(v)) {
      o.kind = v;
      o.parts = built(v);
    }
    const joins = v === 'line' && T[row.i] === 'from' && Number.isNaN(+String(T[row.i + 1]).replace('(', ''));
    if (joins) {
      /* a line between two things is an arrow without a head */
      o.type = 'arrow';
      o.plain = true;
      o.color = 'gray';
    }
    if (v === 'arrow' || joins) {
      if (word('"from"') !== 'from') die('Write it like: arrow a from c to s');
      o.from = known(word('a name')).id;
      if (word('"to"') !== 'to') die('Write it like: arrow a from c to s');
      o.to = known(word('a name')).id;
      for (const q of [o.from, o.to].map(w => st.get(w)))
        if (isLine(q) && !q.spot && !q.pts && !['point', ...MARKS].includes(q.type))
          die('An arrow must join shapes, text, points or graphs.');
    }
    if (v === 'space') Object.assign(o, { x0: -3, x1: 3, z0: null, z1: null });
    if (v === 'graph' || v === 'plane') {
      o.x0 = -5;
      o.x1 = 5;
    }
    if (v === 'plane') {
      o.m = [1, 0, 0, 1];
      if (!T.some(q => q === 'color' || COL[q])) o.color = 'blue';
    }
    if (counts) setNumber(o, T[row.i++]);
    /* the things that belong to a graph or a plane */
    const host = (kinds, ...links) => {
      if (!links.includes(word(`"${links[0]}"`))) die(`Write it like: ${kinds.like}`);
      const h = known(word('a name'));
      if (!kinds.of.includes(h.type)) die(`${say(h)} can't hold a ${v}. Write it like: ${kinds.like}`);
      o.of = h.id;
      return h.type === 'curve' ? st.get(h.of) : h;
    };
    /* a number that can be written like 2pi */
    const amount = () => {
      const w = word('a number');
      try {
        return formula(w, [])(0);
      } catch {
        return die(`Expected a number, not "${w}".`);
      }
    };
    const three = what => {
      const xyz = [T[row.i++], T[row.i++], T[row.i++]].map(w => (typeof w === 'string' ? +w.replace(/[()]/g, '') : NaN));
      if (xyz.some(Number.isNaN)) die(`In a space, a ${v} needs three numbers, like: ${what}`);
      return xyz;
    };
    const colored = T.some(q => q === 'color' || COL[q]);
    /* lines, corners and angles, by their numbers on a plane, a graph or a space */
    if (v === 'line' && !joins) {
      const like = 'line l from 0 0 to 3 4 on p';
      if (word('"from"') !== 'from') die(`Write it like: ${like}, or: line l from c to s`);
      const [from, j] = numbersFrom(T, row.i),
        [to, k] = numbersFrom(T, j + 1);
      if (T[j] !== 'to') die(`Write it like: ${like}`);
      row.i = k;
      const c = host({ of: ['plane', 'graph', 'space'], like }, 'on');
      const size = c.type === 'space' ? 3 : 2;
      if (from.length !== size || to.length !== size)
        die(`Both ends need ${size} numbers, like: line l from ${size === 3 ? '0 0 0 to 1 2 2 on w' : '0 0 to 3 4 on p'}`);
      o.pts = [from, to];
    }
    if (v === 'polygon') {
      if (T[row.i]?.q !== undefined) {
        const text = T[row.i++].q,
          c = host({ of: ['plane', 'graph', 'space'], like: 'polygon q "0 0, 3 0, 0 4" on p' }, 'on');
        o.pts = cornersFrom(text, c.type === 'space' ? 3 : 2);
      } else {
        o.sides = +T[row.i++];
        if (!(Number.isInteger(o.sides) && o.sides >= 3 && o.sides <= 24))
          die('Say how many sides, from 3 to 24, like: polygon q 6. Or give its corners: polygon q "0 0, 3 0, 0 4" on p');
      }
    }
    if (v === 'angle') {
      const like = 'angle a at 0 0 from 3 0 to 0 4 on p',
        pts = [];
      for (const w of ['at', 'from', 'to']) {
        if (word(`"${w}"`) !== w) die(`Write it like: ${like}`);
        const [n, k] = numbersFrom(T, row.i);
        if (n.length !== 2) die(`Write it like: ${like}`);
        pts.push(n);
        row.i = k;
      }
      host({ of: ['plane'], like }, 'on');
      o.pts = pts;
    }
    if (v === 'field' || v === 'flow') {
      const w = T[row.i++];
      if (!w?.q) die(`A ${v} needs its formulas in quotes, like: ${v} f "-y, x" on p`);
      const c = host({ of: v === 'field' ? ['plane', 'space'] : ['plane'], like: `${v} f "-y, x" on p` }, 'on');
      setField(o, w.q, c.type === 'space' ? 3 : 2, c.x1);
    }
    if (['line', 'angle', 'field', 'flow'].includes(v) && !joins && !colored) o.color = v === 'line' ? 'ink' : 'yellow';
    if (MARKS.includes(v)) {
      const like = v === 'box' ? 'box b around e "x^2"' : 'brace b under e "x^2"',
        side = word(`"${v === 'box' ? 'around' : 'under'}"`);
      if (v === 'box' ? side !== 'around' : !['under', 'over', 'below', 'above'].includes(side)) die(`Write it like: ${like}`);
      o.side = side === 'above' ? 'over' : side === 'below' ? 'under' : side;
      const c = known(word('a name'));
      if (MARKS.includes(c.type)) die(`Put it on what ${c.id} points at instead.`);
      o.of = c.id;
      if (T[row.i]?.q !== undefined) {
        o.part = T[row.i++].q;
        if (/^\d+$/.test(T[row.i])) o.nth = +T[row.i++];
        checkPart(o, c);
      }
      if (!colored) o.color = 'yellow';
    }
    if (WORLDS.includes(v)) {
      o.how = {};
      if (v === 'balls' || v === 'planets') {
        const most = v === 'balls' ? 40 : 8;
        if (/^\d+$/.test(T[row.i])) o.how.count = +T[row.i++];
        if (o.how.count !== undefined && !(o.how.count >= 1 && o.how.count <= most))
          die(`Use 1 to ${most} ${v}, like: ${v} ${o.id} 5`);
      }
      if (!colored) o.color = v === 'planets' ? 'yellow' : 'blue';
    }
    if (v === 'code') {
      const lang =
        typeof T[row.i] === 'string' && !COL[T[row.i]] && !['at', 'size', 'above', 'below', 'left', 'right'].includes(T[row.i])
          ? T[row.i++]
          : '';
      const text = extra.body ?? (T[row.i]?.q !== undefined ? T[row.i++].q.replace(/\\n/g, '\n') : null);
      if (text === null) die('Put the code on the lines below, and finish with a line that says end');
      setCode(o, text, lang);
    }
    if (v === 'surface') {
      const w = T[row.i++];
      if (!w?.q) die('A surface needs a formula in quotes, like: surface f "x^2 - y^2" on w');
      host({ of: ['space'], like: 'surface f "x^2 - y^2" on w' }, 'on');
      setSurface(o, w.q);
      if (!T.some(q => q === 'color' || COL[q])) o.color = 'blue';
    }
    if (v === 'path') {
      const w = T[row.i++];
      if (!w?.q) die('A path needs formulas in quotes, like: path h "2cos(t), 2sin(t)" on p');
      const c = host({ of: ['space', 'plane', 'graph'], like: 'path h "2cos(t), 2sin(t)" on p' }, 'on');
      setPath(o, w.q, c.type === 'space' ? 3 : 2);
      Object.assign(o, { from: 0, till: Math.PI * 2 });
      if (T[row.i] === 'from') {
        row.i++;
        o.from = amount();
        if (word('"to"') !== 'to') die('Write it like: from 0 to 2pi');
        o.till = amount();
        if (!(o.till > o.from)) die('A path must go from a smaller to a larger number.');
      }
      if (!T.some(q => q === 'color' || COL[q])) o.color = 'yellow';
    }
    const spot = c => {
      const x = +word('a number');
      if (!(x >= c.x0 && x <= c.x1)) die(`Use a number from ${c.x0} to ${c.x1}, because that is what the graph shows.`);
      return x;
    };
    if (v === 'curve') {
      const data = isData(row.i);
      if (data) {
        row.i++;
        useData(o);
      }
      const w = data ? null : T[row.i++];
      if (!data && !w?.q) die('A curve needs a formula in quotes, like: curve k "x + 1" on g');
      const c = host({ of: ['graph'], like: data ? 'curve k from d year cost on g' : 'curve k "x + 1" on g' }, 'on');
      Object.assign(o, { x0: c.x0, x1: c.x1, fixed: true });
      try {
        if (!data) sample(o, w.q);
      } catch {
        die(`Can't read the formula "${w.q}".`);
      }
    }
    if (v === 'point' || v === 'tangent') {
      const c = host(
        { of: v === 'point' ? ['graph', 'curve', 'plane', 'space', 'path'] : ['graph', 'curve'], like: `${v} p on g at 1` },
        'on',
        'to',
        'of',
      );
      if (word('"at"') !== 'at') die(`Write it like: ${v} p on g at 1`);
      if (c.type === 'plane') {
        const [n, k] = numbersFrom(T, row.i);
        if (n.length !== 2) die(`On a plane, a point needs two numbers, like: point ${o.id} on ${c.id} at 2 1`);
        row.i = k;
        o.pts = [n];
      } else if (c.type === 'space') o.xyz = three('point p on w at 1 2 0');
      else if (c.type === 'path') {
        o.at = amount();
        if (!(o.at >= c.from - 1e-9 && o.at <= c.till + 1e-9))
          die(`Use a number from ${+c.from.toFixed(2)} to ${+c.till.toFixed(2)}, because that is where the path goes.`);
      } else o.at = spot(c);
      if (!T.some(q => q === 'color' || COL[q])) o.color = c.type === 'path' ? 'red' : 'yellow';
    }
    if (v === 'area') {
      const c = host({ of: ['graph', 'curve'], like: 'area a under g from 0 to 2' }, 'under', 'of');
      if (word('"from"') !== 'from') die('Write it like: area a under g from 0 to 2');
      o.from = spot(c);
      if (word('"to"') !== 'to') die('Write it like: area a under g from 0 to 2');
      o.till = spot(c);
      if (!(o.till > o.from)) die('The area must go from a smaller to a larger number.');
      o.bars = 0;
      if (T[row.i] === 'in') {
        row.i++;
        o.bars = +word('a number');
        if (T[row.i] === 'bars') row.i++;
        if (!(Number.isInteger(o.bars) && o.bars >= 1 && o.bars <= 200))
          die('Use 1 to 200 bars, like: area a under g from 0 to 2 in 8 bars');
      }
      if (!T.some(q => q === 'color' || COL[q])) o.color = 'green';
    }
    if (v === 'vector') {
      const xy = [];
      while (typeof T[row.i] === 'string' && T[row.i] !== 'on' && xy.length < 3) xy.push(+T[row.i++].replace(/[()]/g, ''));
      if (xy.length < 2 || xy.some(Number.isNaN)) die('A vector needs its numbers first, like: vector v 2 1 on p');
      [o.vx, o.vy, o.vz] = xy;
      const c = host({ of: ['plane', 'space'], like: 'vector v 2 1 on p' }, 'on');
      if (xy.length !== (c.type === 'space' ? 3 : 2))
        die(
          c.type === 'space'
            ? 'In a space, a vector needs three numbers, like: vector v 1 2 2 on w'
            : 'On a plane, a vector needs two numbers, like: vector v 2 1 on p',
        );
      if (!T.some(q => q === 'color' || COL[q])) o.color = 'yellow';
    }
    if (v === 'numberline') {
      o.x0 = 0;
      o.x1 = 10;
    }
    if (v === 'dots') row.i = setDots(o, T, row.i);
    if (v === 'molecule') {
      const w = T[row.i++];
      if (!w?.q) die('A molecule needs a formula in quotes, like: molecule w "H2O"');
      setMolecule(o, w.q);
    }
    /* it starts with Africa and Europe in front */
    if (v === 'globe') Object.assign(o, { yaw: 0.25, tilt: 0.35 });
    if (v === 'model') {
      const w = T[row.i++];
      if (!w?.q?.trim()) die('A model needs a name in quotes, like: model m "car.glb"');
      setModel(o, w.q.trim());
    }
    if (v === 'icon' || v === 'image') {
      const w = T[row.i++];
      if (!w?.q?.trim())
        die(
          v === 'icon'
            ? 'An icon needs a name in quotes, like: icon i "sun"'
            : 'An image needs a file name in quotes, like: image p "photo.png"',
        );
      v === 'icon' ? setIcon(o, w.q) : setPicture(o, w.q.trim());
      if (v === 'icon' && ICON_COLORS[o.name]) o.color = ICON_COLORS[o.name];
    }
    let mark,
      fromFile = 0;
    while (row.i < T.length) {
      const w = T[row.i];
      if (typeof w === 'string' && COL[w]) {
        /* "square s red" means the same as "square s, color red" */
        row.i++;
        o.color = w;
        o.painted = true;
      } else if (o.how && ['double', 'slowing', 'falling'].includes(w)) {
        if (!{ pendulum: ['double', 'slowing'], spring: ['slowing'], balls: ['falling'] }[v]?.includes(w))
          die(`"${w}" doesn't fit ${v}.`);
        row.i++;
        o.how[w] = true;
      } else if (v === 'pendulum' && (w === 'length' || w === 'angle')) {
        row.i++;
        const n = +String(word('a number')).replace(/°|deg(rees)?$/, '');
        if (w === 'length' && !(n >= 0.2 && n <= 2.5)) die('The length must be from 0.2 to 2.5 metres.');
        if (w === 'angle' && !(Math.abs(n) >= 1 && Math.abs(n) <= 179)) die('The angle must be from 1 to 179 degrees.');
        if (/^(degrees?|deg|m|metres?|meters?)$/.test(T[row.i])) row.i++;
        o.how[w] = n;
      } else if (w === 'filled' && (SHAPES.includes(v) || o.pts)) {
        row.i++;
        o.fill = 1;
      } else if (Object.hasOwn(FINISHES, w) && (SOLIDS.includes(v) || v === 'model' || v === 'surface' || o.parts)) {
        row.i++;
        o.finish = w;
      } else if ((w === 'length' && v === 'line' && !joins) || (w === 'degrees' && v === 'angle')) {
        row.i++;
        o.measure = true;
      } else if (w === 'numbers' && ['graph', 'plane', 'space'].includes(v)) {
        row.i++;
        o.numbers = true;
      } else if (w === 'plain' && (v === 'plane' || v === 'space')) {
        row.i++;
        o.bare = true;
      } else if ((w === 'on' || w === 'in') && (SOLIDS.includes(v) || v === 'model' || SOLIDS.includes(o.parts?.[0].type))) {
        row.i++;
        const c = known(word('the name of a space'));
        if (c.type !== 'space') die(`${say(c)} is flat. 3D things go on a space, like: ${v} k on w at 1 2`);
        o.of = c.id;
        o.spot = T[row.i] === 'at' ? spotIn(c) : [0, 0];
      } else if (w === 'z' && v === 'space') {
        row.i++;
        if (T[row.i] === 'from') row.i++;
        o.z0 = +word('a number');
        if (word('"to"') !== 'to') die('Write it like: z -1 to 5');
        o.z1 = +word('a number');
        if (!(o.z1 > o.z0)) die('The z range must go from a smaller to a larger number.');
      } else if (w === 'y' && v === 'graph') {
        row.i++;
        if (T[row.i] === 'from') row.i++;
        const low = +word('a number');
        if (word('"to"') !== 'to') die('Write it like: y -2 to 6');
        const high = +word('a number');
        if (!(high > low)) die('The y range must go from a smaller to a larger number.');
        Object.assign(o, { y0: low, y1: high, fixed: true });
      } else if (w.q !== undefined && v === 'table') {
        row.i++;
        setTable(o, w.q);
      } else if (w.q !== undefined && counts) {
        row.i++;
        o.unit = w.q;
        o.text += w.q;
      } else if (w.q !== undefined && v === 'bars') {
        row.i++;
        setBars(o, w.q);
      } else if (w === 'mark' && v === 'numberline') {
        row.i++;
        mark = +word('a number');
      } else if (w.q !== undefined && (v === 'text' || v === 'graph')) {
        row.i++;
        if (v === 'text') o.text = eq ? w.q : pretty(w.q);
        else formulaText = w.q;
      } else if (isData(row.i) && ['table', 'bars', 'graph'].includes(v)) {
        row.i++;
        fromFile = row.i;
        useData(o);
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
      } else if (w === 'from' && (v === 'graph' || v === 'numberline' || v === 'plane' || v === 'space')) {
        row.i++;
        const a = amount();
        if (word('"to"') !== 'to') die('Write it like: from -3 to 3');
        const b = amount();
        if (!(b > a)) die('The range must go from a smaller to a larger number.');
        o.x0 = a;
        o.x1 = b;
      } else if (['at', 'above', 'below', 'left', 'right', 'inside'].includes(w)) {
        if (isLine(o)) die(`${/^[aeiou]/.test(v) ? 'An' : 'A'} ${v} has no place of its own. It goes with what it belongs to.`);
        o.rel = position();
      } else
        die(
          `"${w.q ?? w}" doesn't fit here.${typeof w === 'string' ? near(w, ['color', 'size', 'mark', 'from', 'above', 'below', 'left', 'right', 'inside', 'at']) : ''}`,
        );
    }
    if (v === 'text' && !o.text) die(eq ? 'An equation needs a formula in quotes.' : 'Text needs words in quotes.');
    if (eq) equation(o.text, 84);
    if (v === 'graph') {
      if (!formulaText && !fromFile) die('A graph needs a formula in quotes, like "x^2".');
      try {
        if (!fromFile) sample(o, formulaText);
      } catch {
        die(`Can't read the formula "${formulaText}".`);
      }
    }
    /* both go the same way in every direction, so "from -1 to 5" becomes -5 to 5 */
    if (v === 'space' || v === 'plane') {
      const far = Math.max(Math.abs(o.x0), Math.abs(o.x1));
      Object.assign(o, { x0: -far, x1: far });
    }
    if (v === 'space') {
      if (!(o.x0 < 0 && o.x1 === -o.x0 && o.x1 <= 50))
        die('A space can go up to 50, like: from -3 to 3. Set the height with: z -1 to 5');
      if (o.z0 === null) Object.assign(o, { z0: o.x0, z1: o.x1 });
    }
    if (v === 'plane' && !(o.x0 < 0 && o.x1 === -o.x0 && o.x1 <= 20)) die('A plane can go up to 20, like: from -4 to 4');
    if (v === 'table' && !o.rows) die('A table needs its contents in quotes, like: table t "Name, Age; Ana, 30"');
    if (v === 'bars' && !o.vals) die('Bars need names and numbers in quotes, like: bars b "Mon 3, Tue 5"');
    if (SOLIDS.includes(o.parts?.[0].type)) {
      /* an object with 3D parts becomes a model of its own */
      o.model = assembled(o.parts, c => rgb(stage.skin.colors[c ?? o.color]));
      Object.assign(o, { type: 'model', name: `${line} ${L}`, painted: false });
      delete o.parts;
    }
    if (o.how) Object.assign(o, { sim: simulate(v, o.how), clock: 0 });
    if (o.spot) Object.assign(o, { big: o.size, size: 1 });
    checkSize(o.big ?? o.size, o);
    if (mark !== undefined) setMark(o, mark);
    setSize(o);
    st.set(id, o);
    film.recent = id;
    return;
  };
}
