/* What every action does. "film" is the whole script so far and "row" is the line that is being read:
   row.b holds the things as they will be after it, and row.dur is how many seconds it takes. */
import { COL } from '../data/looks.js';
import { formula } from '../engine/formula.js';
import { MARKS, hostOf, is3D, isLine } from '../engine/layout.js';
import { SOLIDS } from '../engine/solids.js';
import { CORNER, LAMPS, VIEWS } from '../engine/space.js';
import { near, pretty } from '../engine/tools.js';
import { sample, setBars, setDots, setIcon, setMark, setNumber, setPath, setSurface, setTable } from '../things/contents.js';
import { cornersFrom, numbersFrom, setCode, setField } from '../things/extras.js';
import { country } from '../things/globe.js';
import { react } from '../things/molecules.js';
import { times } from '../things/plots.js';
import { WORLDS } from '../things/simulate.js';
import { SHAPES } from './words.js';

export function actionsOf(stage, { layout, setSize, equation, spot, setModel, setMolecule, setPicture, has, view }) {
  const actions = {
    wait(film, row) {
      const { T, die } = row;

      row.dur = T[row.i] === undefined ? 1 : +T[row.i++];
      if (!(row.dur > 0 && row.dur <= 60)) die('Wait needs seconds, like: wait 2');
      row.hold = 0;
    },
    appear(film, row) {
      const { say, add } = film;
      const { v, T, b, die, known, position, L, pen } = row;

      /* "draw c below t" gives a place while drawing */
      const at =
          v === 'fade'
            ? -1
            : T.findIndex(
                (w, k) => k > row.i && !b.has(w) && ['at', 'above', 'below', 'left', 'right', 'inside', 'to'].includes(w),
              ),
        ids = T.slice(row.i, at < 0 ? T.length : at).filter(w => w !== 'and');
      row.i = T.length;
      if (!ids.length) die(`Say what to ${v}.`);
      if (at > 0) {
        const o = known(ids.at(-1), b);
        row.i = at;
        if (isLine(o)) die(`${say(o)} has no place of its own. It goes with what it belongs to.`);
        o.rel = position();
        if (o.rel.ref === o.id) die('That would place it next to itself.');
      }
      let chars = 0;
      for (const w of ids) {
        if (w.q !== undefined) die('Use the name of the text, not its words.');
        if (v === 'fade') {
          const o = known(w, b);
          o.alpha = 0;
          /* what belongs to a graph or a plane leaves with it */
          for (let k = 0; k < 3; k++)
            for (const q of b.values())
              if (
                (q.of && !b.get(q.of).alpha && q.type !== 'radius') ||
                (q.type === 'text' &&
                  q.alpha &&
                  b.get(q.rel?.ref)?.of &&
                  !b.get(q.rel.ref).alpha &&
                  b.get(q.rel.ref).type !== 'radius')
              )
                q.alpha = 0;
        } else {
          const o = known(w, b);
          if (o.alpha === 1) add(L, `${say(o)} is already on screen.`);
          for (const d of o.type === 'arrow' ? [o.from, o.to] : [o.of])
            if (d && !b.get(d).alpha && !ids.includes(d)) add(L, `${say(o)} needs ${say(b.get(d))} on screen first.`);
          o.alpha = 1;
          if (v === 'draw' && o.type !== 'text') o.pen = pen;
          chars += o.type === 'text' ? o.text.length : 0;
        }
      }
      row.dur = v === 'draw' ? 1.2 : 0.7;
      row.hold = v === 'fade' ? 0.1 : 0.35 + chars * 0.035;
    },
    part(film, row) {
      const { say } = film;
      const { T, seenObj, die, word, v } = row;

      /* one part of an object that the script defined */
      const [name, piece] = T[row.i++].split('.'),
        o = seenObj(name),
        k = o.parts.findIndex(q => q.name === piece),
        names = o.parts.map(q => q.name).filter(Boolean);
      if (k < 0)
        die(
          `${say(o)} has no part called "${piece}".${near(piece, names) || (names.length ? ` It has ${names.join(', ')}.` : '')}`,
        );
      const q = { ...o.parts[k] },
        portion = () => {
          const w = word('a share, like 30%');
          return /^-?[\d.]+%?$/.test(w)
            ? parseFloat(w) / (w.endsWith('%') ? 100 : 1)
            : die('Use a share of the object, like 30%');
        };
      if (T[row.i] === 'to' && v !== 'move') row.i++;
      if (v === 'color') {
        q.color = word('a color');
        if (!COL[q.color]) die(`No color "${q.color}".${near(q.color, Object.keys(COL))}`);
      } else if (v === 'rotate') {
        const turn = parseFloat(word('a number of degrees'));
        if (!(Math.abs(turn) <= 7200)) die(`Say how many degrees, like: rotate ${name}.${piece} 90`);
        q.turn += (turn * Math.PI) / 180;
        if (/^(degrees?|deg|°)$/.test(T[row.i])) row.i++;
      } else if (v === 'move') {
        const by = word('"to" or "by"');
        if (by !== 'to' && by !== 'by') die(`Write it like: move ${name}.${piece} to 50% 20%`);
        const [x, y] = [portion(), portion()];
        Object.assign(q, by === 'to' ? { x, y } : { x: q.x + x, y: q.y + y });
      } else if (v === 'resize') {
        const w = portion(),
          h = T[row.i] === 'by' ? (row.i++, portion()) : (q.h / q.w) * w;
        Object.assign(q, { w, h });
      } else if (v === 'dim') q.k = portion();
      else if (v === 'fade') q.k = 0;
      else if (v === 'show' || v === 'draw') q.k = 1;
      else die(`"${v}" works on the whole object, not on one part. Use ${name}.`);
      o.parts = o.parts.map((r, n) => (n === k ? q : r));
    },
    run(film, row) {
      const { say } = film;
      const { T, seenObj, die } = row;

      const ids = [];
      while (typeof T[row.i] === 'string') ids.push(T[row.i++]);
      const list = ids.filter(w => w !== 'and').map(w => seenObj(w));
      if (!list.length) die('Say what to run, like: run s for 6');
      const still = list.find(o => !o.sim);
      if (still) die(`${say(still)} doesn't move by itself. Only ${WORLDS.join(', ')} can run.`);
      row.dur = 5;
      if (row.feel === 'smooth') row.feel = 'linear';
      row.ran = list;
    },
    highlight(film, row) {
      const { seenObj, word, die, T } = row;

      const o = seenObj(word('a name'));
      if (o.type !== 'code') die('Only code has lines to highlight, like: highlight c 2 to 3');
      if (T[row.i] === 'line' || T[row.i] === 'lines') row.i++;
      if (T[row.i] === 'all') {
        row.i++;
        o.focus = null;
      } else {
        const from = +word('a line number'),
          to = T[row.i] === 'to' ? (row.i++, +word('a line number')) : from;
        if (!(from >= 1 && to >= from && to <= o.code.length)) die(`This code has lines 1 to ${o.code.length}.`);
        o.focus = [from - 1, to - 1];
      }
      row.dur = 0.6;
      row.hold = 0.6;
    },
    light(film, row) {
      const { T, die, solidsIn } = row;

      const at = T.indexOf('from', row.i),
        ids = T.slice(row.i, at < 0 ? T.length : at).filter(w => w !== 'and'),
        side = T[at + 1];
      row.i = T.length;
      if (at < 0 || !Object.hasOwn(LAMPS, side ?? ''))
        die(`Say where the light comes from, like: light k from left. Use ${Object.keys(LAMPS).join(', ')}.`);
      for (const o of solidsIn(ids)) o.lamp = LAMPS[side];
      row.dur = 1.2;
    },
    move(film, row) {
      const { steps, t, st } = film;
      const { seenObj, word, T, die, b, known, spotIn, position } = row;

      const o = seenObj(word('a name'));
      const free = o.spot || o.xyz || (o.type === 'point' && o.pts);
      if (o.type === 'point' && o.pts) {
        const [n, k] = numbersFrom(T, T[row.i] === 'to' ? row.i + 1 : row.i);
        if (n.length !== 2) die(`Write it like: move ${o.id} to 3 1`);
        row.i = k;
        o.pts = [n];
        row.dur = 1.4;
      } else if (o.spot || o.xyz) {
        const c = b.get(o.of);
        if (T[row.i] === 'along' || (T[row.i] === 'back' && T[row.i + 1] === 'along')) {
          const back = T[row.i++] === 'back';
          if (back) row.i++;
          const h = known(word('the name of a path'), b);
          if (h.type !== 'path' || h.of !== o.of) die(`It can only follow a path in the same space, like: move ${o.id} along h`);
          if (!o.spot) die(`To move a point along a path, put it on the path: point p on ${h.id} at 0`);
          const [start, end] = back ? [h.till, h.from] : [h.from, h.till];
          Object.assign(o, { track: { pos: h.pos, start, end, line: steps.length + t }, spot: h.pos(end) });
          row.dur = 2.4;
        } else {
          if (T[row.i] === 'by') die(`In a space, say where it goes, like: move ${o.id} to 1 2 0`);
          const spot = spotIn(c);
          if (o.xyz && spot.length < 3) die(`A point needs three numbers, like: move ${o.id} to 1 2 0`);
          Object.assign(o, o.xyz ? { xyz: spot } : { spot });
          row.dur = 1.4;
        }
      } else if (isLine(o))
        die(
          o.of ? 'It moves with what it belongs to. To slide it along, use: turn p into 3' : 'Move the shapes it joins instead.',
        );
      if (free);
      else if (T[row.i] === 'by') {
        /* a distance from where it is now */
        row.i++;
        const by = [T[row.i++], T[row.i++]].map(q => (/^-?[\d.]+%$/.test(q) ? parseFloat(q) / 100 : NaN));
        if (by.some(Number.isNaN)) die('A distance needs two percentages, right and down, like: move c by 20% -10%');
        if (!st.get(o.id).alpha) layout(b);
        o.rel = { xy: [o.x / stage.W + by[0], o.y / stage.H + by[1]] };
      } else if (T[row.i] === 'along' || (T[row.i] === 'back' && T[row.i + 1] === 'along')) {
        const back = T[row.i++] === 'back';
        if (back) row.i++;
        const h = known(word('the name of a path'), b);
        if (h.type !== 'path') die('Things move along a path, like: move c along h');
        o.rel = { along: h.id, back };
      } else o.rel = position();
      for (let r = o.rel?.ref, k = 0; r && k < 50; k++) {
        if (r === o.id) die('That would place it next to itself.');
        const q = b.get(r);
        r = q.rel?.ref || q.of || (q.from === o.id || q.to === o.id ? o.id : null);
      }
      if (!free) row.dur = 1.2;
    },
    turn(film, row) {
      const { defs, say, sheets } = film;
      const { seenObj, word, die, T, b, checkPart, extra, built, useData } = row;

      const o = seenObj(word('a name'));
      if (word('"into"') !== 'into') die('Write it like: turn c into square');
      const w = T[row.i++];
      row.dur = 1.4;
      const range = () => {
        const c = hostOf(b, o);
        return x =>
          x >= c.x0 && x <= c.x1 ? x : die(`Use a number from ${c.x0} to ${c.x1}, because that is what the graph shows.`);
      };
      if (MARKS.includes(o.type)) {
        if (w?.q === undefined) die(`Say which part it goes to, like: turn ${o.id} into "2x"`);
        o.part = w.q;
        o.nth = /^\d+$/.test(T[row.i]) ? +T[row.i++] : undefined;
        checkPart(o, b.get(o.of));
        row.dur = 1;
      } else if (o.type === 'field' || o.type === 'flow') {
        const c = b.get(o.of);
        if (!w?.q) die(`Write it like: turn ${o.id} into "x, -y"`);
        setField(o, w.q, c.type === 'space' ? 3 : 2, c.x1);
        row.dur = 1.8;
      } else if (o.type === 'point' && o.pts) {
        const [n, k] = numbersFrom(T, row.i - 1);
        if (n.length !== 2) die(`Write it like: turn ${o.id} into 3 1`);
        row.i = k;
        o.pts = [n];
      } else if (o.type === 'polygon' && o.pts) {
        if (!w?.q) die(`Give the new corners, like: turn ${o.id} into "0 0, 2 0, 2 2"`);
        o.pts = cornersFrom(w.q, o.pts[0].length);
      } else if (o.pts) {
        const size = o.pts[0].length,
          [from, j] = numbersFrom(T, row.i - 1),
          [to, k] = numbersFrom(T, j + 1);
        if (from.length !== size || to.length !== size || T[j] !== 'to')
          die(`Write it like: turn ${o.id} into ${size === 3 ? '0 0 0 to 1 1 2' : '0 0 to 4 1'}`);
        row.i = k;
        o.pts = o.type === 'angle' ? [o.pts[0], from, to] : [from, to];
      } else if (o.type === 'code') {
        const text = extra.body ?? w?.q?.replace(/\\n/g, '\n');
        if (text === undefined) die(`Put the new code on the lines below, like: turn ${o.id} into code`);
        const lang = extra.body !== undefined && typeof T[row.i] === 'string' ? T[row.i++] : o.lang;
        setCode(o, text, lang);
        setSize(o);
        row.hold = 0.6;
      } else if (o.parts) {
        if (!defs.has(w)) die(`${say(o)} can turn into another object that you defined, like: turn ${o.id} into ${o.kind}`);
        o.parts = built(w);
        o.kind = w;
        if (SOLIDS.includes(o.parts[0].type)) die('A flat object can only turn into another flat one.');
      } else if (o.type === 'globe') {
        if (!w?.q) die(`Say which country to turn to, like: turn ${o.id} to "Brazil"`);
        const { lon, lat } = country(w.q),
          to = (lon * Math.PI) / 180;
        /* the short way around */
        o.yaw = to + Math.round((o.yaw - to) / (2 * Math.PI)) * 2 * Math.PI;
        o.tilt = (lat * Math.PI) / 180;
        row.dur = 1.8;
      } else if (o.num !== undefined) {
        setNumber(o, w);
        row.dur = 1.6;
      } else if (o.type === 'point' && o.xyz) {
        o.xyz = [w, T[row.i++], T[row.i++]].map(q => (typeof q === 'string' ? +q.replace(/[()]/g, '') : NaN));
        if (o.xyz.some(Number.isNaN)) die('Write it like: turn p into 1 2 0');
        row.dur = 1.6;
      } else if (o.type === 'point' && b.get(o.of).type === 'path') {
        const c = b.get(o.of);
        try {
          o.at = formula(String(w), [])(0);
        } catch {
          die('Write it like: turn p into 3');
        }
        if (!(o.at >= c.from - 1e-9 && o.at <= c.till + 1e-9))
          die(`Use a number from ${+c.from.toFixed(2)} to ${+c.till.toFixed(2)}, because that is where the path goes.`);
        row.dur = 2.4;
      } else if (o.type === 'point' || o.type === 'tangent') {
        o.at = range()(+w);
        row.dur = 2;
      } else if (o.type === 'area') {
        const ok = range(),
          from = ok(+w);
        if (T[row.i++] !== 'to') die('Write it like: turn a into 0 to 3');
        const till = ok(+T[row.i++]);
        if (!(till > from)) die('The area must go from a smaller to a larger number.');
        Object.assign(o, { from, till });
      } else if (o.type === 'vector') {
        const xy = [w, T[row.i++], ...(o.vz === undefined ? [] : [T[row.i++]])].map(q =>
          typeof q === 'string' ? +q.replace(/[()]/g, '') : NaN,
        );
        if (xy.some(Number.isNaN)) die(`Write it like: turn v into ${o.vz === undefined ? '3 1' : '3 1 2'}`);
        [o.vx, o.vy, o.vz] = xy;
      } else if (
        ['bars', 'table', 'graph', 'curve'].includes(o.type) &&
        (sheets.has(w) || (w === 'from' && sheets.has(T[row.i])))
      ) {
        if (w !== 'from') row.i--;
        const { x0, x1 } = o;
        useData(o);
        if (o.type === 'graph') Object.assign(o, { x0: Math.min(x0, o.x0), x1: Math.max(x1, o.x1) });
        if (o.type === 'table') setSize(o);
      } else if (w?.q !== undefined) {
        if (o.type === 'graph' || o.type === 'curve') Object.assign(o, { spots: null, labels: null });
        if (o.type === 'text') {
          if (!w.q.trim()) die('Put the new words in quotes.');
          if (o.math) equation(w.q, 84);
          o.text = o.math ? w.q : pretty(w.q);
          for (const q of b.values())
            if (q.alpha && MARKS.includes(q.type) && q.of === o.id && q.part) {
              if (o.math ? spot(o.text, 84, q.part, q.nth) : o.text.split(q.part).length > (q.nth ?? 1)) continue;
              q.alpha = 0;
              for (const t of b.values()) if (t.type === 'text' && t.rel?.ref === q.id) t.alpha = 0;
            }
          row.dur = 0.8;
          row.hold = 0.35 + w.q.length * 0.035;
        } else if (o.type === 'molecule') {
          const from = o.mix;
          setMolecule(o, w.q);
          o.mix = react(from, o.mix);
          setSize(o);
          row.dur = 3.2;
          row.hold = 0.6;
        } else if (o.type === 'icon') setIcon(o, w.q);
        else if (o.type === 'model') setModel(o, w.q.trim());
        else if (o.type === 'image') {
          setPicture(o, w.q.trim());
          setSize(o);
        } else if (o.type === 'bars') setBars(o, w.q);
        else if (o.type === 'table') {
          setTable(o, w.q);
          setSize(o);
        } else if (o.type === 'surface') setSurface(o, w.q);
        else if (o.type === 'path') setPath(o, w.q, hostOf(b, o).type === 'space' ? 3 : 2);
        else if (o.type === 'graph' || o.type === 'curve') {
          try {
            sample(o, w.q);
          } catch {
            die(`Can't read the formula "${w.q}".`);
          }
        } else die('Only text, equations, graphs, bars, icons, images, molecules and models can turn into something in quotes.');
      } else if (o.type === 'numberline') setMark(o, w === undefined ? NaN : +w);
      else if (o.type === 'dots') {
        row.i = setDots(o, T, row.i - 1);
        setSize(o);
      } else {
        const forms = [...SHAPES, ...SOLIDS];
        if (o.spot) {
          if (!SOLIDS.includes(o.type)) die('Only shapes can turn into shapes.');
          if (!SOLIDS.includes(w)) die(`In a space, turn it into ${SOLIDS.join(', ')}.${near(String(w), SOLIDS)}`);
        }
        if (!forms.includes(o.type)) die('Only shapes can turn into shapes.');
        const to = forms.includes(w) ? w : null;
        if (!to) die(`Turn it into ${forms.join(', ')}.${near(w || '', forms)}`);
        if ([...b.values()].some(q => q.of === o.id && q.type === 'radius' && q.alpha) && to !== 'circle')
          die('Fade its radius first.');
        const s = 360 * Math.min(o.size * stage.K, (stage.W - 100) / (to === 'rectangle' ? 576 : 360));
        if (o.u && to === 'rectangle') {
          o.w = Math.PI * o.R;
          o.h = o.R;
        } else {
          o.w = to === 'rectangle' ? s * 1.6 : s;
          o.h = s;
        }
        if (to === 'polygon') {
          o.sides = +T[row.i++];
          if (!(Number.isInteger(o.sides) && o.sides >= 3 && o.sides <= 24))
            die(`Say how many sides, like: turn ${o.id} into polygon 6`);
        }
        o.type = to;
        o.n = 0;
        o.u = 0;
      }
    },
    cut(film, row) {
      const { seenObj, word, T, die } = row;

      const o = seenObj(word('a name'));
      if (T[row.i] === 'into') row.i++;
      if (o.type === 'area') {
        o.bars = +word('a number');
        if (T[row.i] === 'bars') row.i++;
        if (!(Number.isInteger(o.bars) && o.bars >= 1 && o.bars <= 200)) die('Use 1 to 200 bars, like: cut a into 30 bars');
      } else {
        if (o.type !== 'circle') die('Only a circle can be cut into slices, and only an area into bars.');
        const n = +word('a number');
        if (T[row.i] === 'slices') row.i++;
        if (!(n >= 6 && n <= 60 && n % 2 === 0)) die('Use an even number of slices from 6 to 60.');
        o.n = n;
        o.R = o.w / 2;
      }
      row.dur = 0.9;
    },
    /* a molecule comes apart into its atoms, and goes back together */
    split(film, row) {
      const { say } = film;
      const { seenObj, word, die, v } = row;

      const o = seenObj(word('a name'));
      if (o.type !== 'molecule')
        die(`Only a molecule can be ${v === 'split' ? 'split into atoms' : 'joined again'}, not ${say(o)}.`);
      if (o.mix.atoms.length < 2) die('This is one atom, so there is nothing to split.');
      if (o.apart === (v === 'split')) die(`${say(o)} is ${o.apart ? 'already split' : 'not split'}.`);
      o.apart = v === 'split';
      row.dur = 1.8;
    },
    rearrange(film, row) {
      const { say } = film;
      const { seenObj, word, die, b } = row;

      const o = seenObj(word('a name'));
      if (!o.n) die(`Cut ${say(o)} into slices first.`);
      if ([...b.values()].some(q => q.of === o.id && q.alpha)) die('Fade its radius first.');
      o.u = 1;
      o.w = (o.n + 1) * o.R * Math.sin(Math.PI / o.n);
      o.h = o.R;
      row.dur = 2.4;
    },
    color(film, row) {
      const { T, die, known, b } = row;

      const all = T.slice(row.i).filter(w => w !== 'and' && w !== 'to'),
        ids = all.filter(w => w.q === undefined),
        part = all.find(w => w.q !== undefined)?.q;
      row.i = T.length;
      const c = ids.pop();
      if (!COL[c]) die(`End with a color, like: color c red.${typeof c === 'string' ? near(c, Object.keys(COL)) : ''}`);
      if (!ids.length) die('Say what to color.');
      for (const w of ids) {
        const o = known(w, b);
        if (part === undefined) Object.assign(o, { color: c, painted: true });
        else {
          if (o.type === 'globe') {
            o.lit = { ...o.lit, [country(part).name]: stage.skin.colors[c] };
            continue;
          }
          if (!o.math) die('Only an equation or a globe can have a part colored, like: color e "x^2" red');
          equation(part, 84);
          if (!has(o.text, part)) die(`"${part}" isn't in equation ${o.id}.`);
          o.tints = [...(o.tints ?? []), { part, color: stage.skin.colors[c] }];
        }
      }
      row.dur = 0.8;
    },
    resize(film, row) {
      const { seenObj, word, T, checkSize, die } = row;

      const o = seenObj(word('a name'));
      if (T[row.i] === 'to') row.i++;
      const z = +word('a number');
      checkSize(z, o);
      if (isLine(o) && !o.spot) die('Resize what it belongs to instead.');
      if (o.n) die('Resize the circle before cutting it.');
      if (o.spot) o.big = z;
      else o.size = z;
      if (o.type !== 'text') setSize(o);
    },
    rotate(film, row) {
      const { seenObj, word, T, die } = row;

      const o = seenObj(word('a name')),
        turn = parseFloat(word('a number of degrees'));
      if (/^(degrees?|deg|°)$/.test(T[row.i])) row.i++;
      if (!(Math.abs(turn) <= 3600)) die('Say how many degrees, like: rotate c 45. Use -45 to go the other way.');
      if (![...SHAPES, ...SOLIDS, 'icon', 'image', 'model', 'space', 'text', 'custom'].includes(o.type))
        die('Only shapes, icons, images, models and text can rotate.');
      if (o.n) die('Rotate the circle before cutting it.');
      let axis = 'z';
      if (T[row.i] === 'around') {
        row.i++;
        axis = word('x, y or z');
        if (!o.spot) die('Only things in a space can rotate around x, y or z.');
        if (!['x', 'y', 'z'].includes(axis)) die(`Say x, y or z, like: rotate ${o.id} 90 around x`);
      }
      if (o.spot) o.turns = [...(o.turns ?? []), [axis, (turn * Math.PI) / 180]];
      else o.yaw = (o.yaw || 0) + (turn * Math.PI) / 180;
    },
    dim(film, row) {
      const { T, die, seenObj } = row;

      const w = T.at(-1),
        k = /^[\d.]+%$/.test(w) ? parseFloat(w) / 100 : +w,
        ids = T.slice(row.i, -1).filter(q => q !== 'and' && q !== 'to');
      row.i = T.length;
      if (!(k > 0 && k <= 1) || !ids.length) die('Say how visible it should be, like: dim c to 30%');
      for (const id of ids) seenObj(id).alpha = k;
      row.dur = 0.7;
    },
    apply(film, row) {
      const { T, die, seenObj, word } = row;

      const w = T[row.i++],
        rows = w?.q?.split(';').map(q => q.trim().split(/[\s,]+/));
      if (rows?.length !== 2 || rows.some(q => q.length !== 2)) die('A matrix has two rows, like: apply "1 1; 0 1" to p');
      let m;
      try {
        m = rows.flat().map(q => formula(q)(0));
      } catch {
        die('A matrix holds four numbers, like: apply "1 1; 0 1" to p');
      }
      if (m.some(q => !Number.isFinite(q))) die('A matrix holds four numbers, like: apply "1 1; 0 1" to p');
      if (T[row.i] === 'to') row.i++;
      const o = seenObj(word('a name'));
      if (o.type !== 'plane') die('A matrix is applied to a plane, like: apply "1 1; 0 1" to p');
      o.m = times(m, o.m);
      row.dur = 2.4;
    },
    zoom(film, row) {
      const { word, die, T, b, seenObj } = row;

      const way = word('"in" or "out"');
      if (way === 'out') film.cam = null;
      else if (way !== 'in') die('Write it like: zoom in on c, or: zoom out');
      else {
        if (T[row.i] === 'on' || T[row.i] === 'to') row.i++;
        const ids = T.slice(row.i).filter(w => w !== 'and' && w !== 'to');
        row.i = T.length;
        let z = null;
        if (ids.length > 1 && !Number.isNaN(+ids.at(-1)) && !b.has(ids.at(-1))) z = +ids.pop();
        if (!ids.length) die('Say what to zoom in on, like: zoom in on c');
        if (z !== null && !(z >= 1.1 && z <= 20)) die('Zoom from 1.1 to 20 times, like: zoom in on c 3');
        for (const w of ids) seenObj(w);
        film.cam = { ids, z };
      }
      row.dur = 1.6;
    },
    pan(film, row) {
      const { T, die, seenObj, camA, b } = row;

      if (T[row.i] === 'to') row.i++;
      const ids = T.slice(row.i).filter(w => w !== 'and');
      row.i = T.length;
      if (!ids.length) die('Say what to move the camera to, like: pan to s');
      if (!film.cam) die('Zoom in first. Then pan moves the camera to something else.');
      for (const w of ids) seenObj(w);
      /* stays as close as it was, but backs off if the new target wouldn't fit */
      film.cam = { ids, z: Math.min(camA.z, view(b, { ids }).z) };
      row.dur = 1.4;
    },
    view(film, row) {
      const { T, die, solidsIn } = row;

      const ids = T.slice(row.i).filter(w => w !== 'and' && w !== 'from');
      row.i = T.length;
      const name = ids.pop();
      if (!Object.hasOwn(VIEWS, name ?? '')) die(`End with a view, like: view k from top. Use ${Object.keys(VIEWS).join(', ')}.`);
      for (const o of solidsIn(ids)) {
        const to = VIEWS[name].yaw - CORNER.yaw,
          now = o.yaw || 0,
          whole = Math.PI * 2;
        o.yaw = to + Math.round((now - to) / whole) * whole;
        o.tilt = VIEWS[name].tilt;
      }
      row.dur = 1.4;
    },
    orbit(film, row) {
      const { T, b, die, solidsIn } = row;

      const ids = T.slice(row.i).filter(w => w !== 'and');
      row.i = T.length;
      const n = ids.length && !Number.isNaN(+ids.at(-1)) && !b.has(ids.at(-1)) ? +ids.pop() : 1;
      if (!(n > 0 && n <= 10)) die('Say how many times around, from 0.25 to 10, like: orbit k 2');
      const all = solidsIn(ids);
      for (const o of all) o.yaw = (o.yaw || 0) - n * Math.PI * 2;
      row.orbit = new Set(all.map(o => o.id));
      row.dur = Math.max(1.5, 4 * n);
    },
    spin(film, row) {
      const { seenObj, word, die, T } = row;

      const o = seenObj(word('a name'));
      if (![...SHAPES, ...SOLIDS, 'icon', 'image', 'model', 'space', 'custom', 'globe'].includes(o.type))
        die('Only shapes, icons, images, models and a globe can spin.');
      if (o.n) die('Spin the circle before cutting it.');
      const n = T[row.i] === undefined ? 1 : +T[row.i++];
      if (T[row.i] === 'times' || T[row.i] === 'time') row.i++;
      if (!(n > 0 && n <= 10)) die('Say how many turns, from 0.25 to 10, like: spin c 2');
      if (!is3D(o) && o.type !== 'globe' && n % 0.5) die('Flat things need whole or half turns, like: spin c 2');
      if (o.spot) o.turns = [...(o.turns ?? []), ['z', n * Math.PI * 2]];
      /* the Earth turns toward the east */
      else o.yaw = (o.yaw || 0) + (o.type === 'globe' ? -n : n) * Math.PI * 2;
      row.dur = Math.max(0.8, 2.4 * n);
    },
    flash(film, row) {
      const { T, die, seenObj } = row;

      const ids = T.slice(row.i).filter(w => w !== 'and');
      row.i = T.length;
      if (!ids.length) die('Say what to flash.');
      for (const w of ids) seenObj(w);
      row.flash = new Set(ids);
      row.dur = 1;
    },
  };
  return { ...actions, join: actions.split, draw: actions.appear, show: actions.appear, fade: actions.appear };
}
