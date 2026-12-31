/* Objects that a script defines itself, made of flat parts or of 3D parts. */
import { assembled } from '../engine/models.js';
import { SOLIDS } from '../engine/solids.js';
import { blend, lerp, rgb, within } from '../engine/tools.js';
import { finishFrom, plainNumber, standFrom } from './reading.js';
import { outline } from './shapes.js';

const share = (w, die) => {
  const v = typeof w === 'string' && /^-?[\d.]+%?$/.test(w) ? parseFloat(w) / (w.endsWith('%') ? 100 : 1) : NaN;
  return Number.isNaN(v) ? die() : v;
};
/** Turns the lines inside "define ... end" into parts. Places and sizes are shares of the object's own box. */
export function partsFrom(lines, { colors, flat, solids, icons }) {
  const parts = [];
  for (const { line, at } of lines) {
    if (!line || line[0] === '#') continue;
    const T = [...line.matchAll(/"([^"]*)"|[^\s,"]+/g)].map(m => (m[1] !== undefined ? { q: m[1] } : m[0].toLowerCase()));
    const die = m => {
      throw Object.assign(new Error(m), { at });
    };
    const kinds = [...flat, 'text', 'icon', 'line', ...solids],
      type = T[0],
      solid = solids.includes(type);
    if (!kinds.includes(type)) die(`Inside define, use one of: ${kinds.join(', ')}.`);
    const q = { type, name: null, color: null, x: 0.5, y: 0.5, w: 0.5, h: 0.5, turn: 0, k: 1, fill: 0.22 };
    if (solid) Object.assign(q, { at: [0, 0, 0], size: [1, 1, 1] });
    let i = 1;
    if (type === 'polygon' && !Number.isNaN(plainNumber(T[1]))) q.sides = +T[i++];
    const words = ['at', 'size', 'color', 'from', 'rotate', 'filled', 'to', 'by'];
    if (typeof T[i] === 'string' && /^[a-z]\w*$/.test(T[i]) && !words.includes(T[i]) && !colors[T[i]]) q.name = T[i++];
    if (type === 'polygon' && !q.sides && !Number.isNaN(plainNumber(T[i]))) q.sides = +T[i++];
    if (parts.some(r => r.name && r.name === q.name)) die(`The name "${q.name}" is already used in this object.`);
    while (i < T.length) {
      const w = T[i++];
      if (typeof w === 'string' && colors[w]) q.color = w;
      else if (w === 'color') {
        if (!colors[T[i]]) die(`No color "${T[i]}".`);
        q.color = T[i++];
      } else if (w === 'filled') q.fill = 1;
      else if (w === 'at') {
        const n = [];
        while (typeof T[i] === 'string' && /^-?[\d.]+%?$/.test(T[i])) n.push(share(T[i++], die));
        if (n.length !== (solid ? 3 : 2))
          die(
            solid
              ? 'A 3D part needs three numbers, like: cube body at 0 0 1'
              : 'A part needs two places, like: circle at 50% 20%',
          );
        if (solid) q.at = n;
        else [q.x, q.y] = n;
      } else if (w === 'size') {
        const n = [];
        for (;;) {
          n.push(
            share(T[i++], () =>
              die(solid ? 'Write it like: size 1, or size 1 2 0.5' : 'Write it like: size 40%, or size 40% by 20%'),
            ),
          );
          if (T[i] === 'by') i++;
          else if (!(solid && typeof T[i] === 'string' && /^[\d.]+$/.test(T[i]))) break;
        }
        if (n.some(v => !(v > 0))) die('A size must be more than 0.');
        if (solid) q.size = n.length === 3 ? n : [n[0], n[0], n[0]];
        else [q.w, q.h] = [n[0], n[1] ?? n[0]];
      } else if (w === 'rotate') q.turn = (parseFloat(T[i++]) * Math.PI) / 180 || 0;
      else if (w === 'from' && type === 'line') {
        const n = [T[i], T[i + 1], T[i + 3], T[i + 4]].map(v =>
          share(v, () => die('Write it like: line from 10% 20% to 90% 20%')),
        );
        if (T[i + 2] !== 'to') die('Write it like: line from 10% 20% to 90% 20%');
        i += 5;
        Object.assign(q, { x: (n[0] + n[2]) / 2, y: (n[1] + n[3]) / 2, w: n[2] - n[0], h: n[3] - n[1] });
      } else if (w.q !== undefined && ['text', 'icon', 'polygon'].includes(type)) {
        if (type === 'icon' && !icons.includes(w.q.toLowerCase())) die(`There is no icon called "${w.q}".`);
        if (type === 'polygon') {
          const c = w.q.split(/[,;]/).map(v =>
            v
              .trim()
              .split(/\s+/)
              .map(n => share(n, () => die('Write corners like: "0% 100%, 50% 0%, 100% 100%"'))),
          );
          if (c.length < 3 || c.some(v => v.length !== 2)) die('Write corners like: "0% 100%, 50% 0%, 100% 100%"');
          const [lo, hi] = [0, 1].map(k => (k ? Math.max : Math.min)).map(f => [0, 1].map(k => f(...c.map(v => v[k]))));
          Object.assign(q, {
            x: (lo[0] + hi[0]) / 2,
            y: (lo[1] + hi[1]) / 2,
            w: hi[0] - lo[0] || 0.01,
            h: hi[1] - lo[1] || 0.01,
          });
          q.corners = c.map(v => [(v[0] - q.x) / q.w, (v[1] - q.y) / q.h]);
        } else q.text = type === 'icon' ? w.q.toLowerCase() : w.q;
      } else die(`"${w.q ?? w}" doesn't fit here. A part can have a place, a size, a color, "filled" and "rotate 45".`);
    }
    if ((type === 'text' || type === 'icon') && !q.text)
      die(`This ${type} needs its ${type === 'icon' ? 'name' : 'words'} in quotes.`);
    if (type === 'polygon' && !q.corners && !(Number.isInteger(q.sides) && q.sides >= 3 && q.sides <= 24))
      die('A polygon needs a number of sides from 3 to 24, or its corners in quotes.');
    parts.push(q);
  }
  if (!parts.length) throw new Error('This object has no parts.');
  if (parts.length > 200) throw new Error('An object can have up to 200 parts.');
  const deep = parts.filter(q => solids.includes(q.type)).length;
  if (deep && deep !== parts.length) throw new Error('Use flat parts or 3D parts in one object, not both.');
  return parts;
}

const deep = o => SOLIDS.includes(o.parts?.[0].type);

export const custom = {
  ink: 'next',
  spins: 1,
  rotates: true,
  make(o, { v, built }) {
    o.kind = v;
    o.parts = built(v);
  },
  word: (o, w, row) => finishFrom(o, w, row) || (deep(o) && standFrom(o, w, row)),
  finish(o, { stage, line, L }) {
    if (!deep(o)) return;
    /* an object with 3D parts becomes a model of its own */
    o.model = assembled(o.parts, c => rgb(stage.skin.colors[c ?? o.color]));
    Object.assign(o, { type: 'model', name: `${line} ${L}`, painted: false });
    delete o.parts;
  },
  turn(o, w, { film, die, built }) {
    if (!film.defs.has(w)) die(`${film.say(o)} can turn into another object that you defined, like: turn ${o.id} into ${o.kind}`);
    o.parts = built(w);
    o.kind = w;
    if (deep(o)) die('A flat object can only turn into another flat one.');
    return true;
  },
  pen({ g, stroke, fitText, drawIcon, shape, change, stage }) {
    const colorOf = c => stage.skin.colors[c];
    function draw(o, part, al, p) {
      const { a, b } = o,
        old = a.parts.length === b.parts.length ? a.parts : b.parts,
        n = b.parts.length,
        base = g.lineWidth;
      b.parts.forEach((B, i) => {
        const A = old[i],
          at = k => lerp(A[k], B[k], p),
          w = at('w') * o.w,
          h = at('h') * o.h,
          mine = within((part * (n + 2) - i) / 3),
          k = al * at('k'),
          color = blend(colorOf(A.color ?? a.color), colorOf(B.color ?? b.color), p);
        if (mine <= 0 || k <= 0) return;
        g.save();
        g.translate((at('x') - 0.5) * o.w, (at('y') - 0.5) * o.h);
        g.rotate(at('turn'));
        g.fillStyle = g.strokeStyle = color;
        g.lineWidth = Math.max(2, base * Math.min(1, o.w / 300));
        g.globalAlpha = k;
        if (B.type === 'line')
          stroke(
            [
              [-w / 2, -h / 2],
              [w / 2, h / 2],
            ],
            mine,
          );
        else if (B.type === 'icon') drawIcon(B.text, Math.min(w, h), k, color, mine);
        else if (B.type === 'text') {
          g.globalAlpha = k * mine;
          fitText(B.text, 0, 0, h, w);
        } else {
          const P = B.corners ? [...B.corners, B.corners[0]].map(v => [v[0] * w, v[1] * h]) : outline(B, w, h);
          g.globalAlpha = k * at('fill') * within(mine * 2 - 1);
          shape(P);
          g.fill();
          g.globalAlpha = k;
          stroke(P, mine);
        }
        g.restore();
      });
    }
    return (o, { p, part, al }) => {
      const { a, b } = o,
        same = a.kind === b.kind && a.parts.length === b.parts.length;
      g.translate(o.x, o.y);
      change(o, p, (q, k) => {
        g.rotate(o.yaw);
        draw(same ? o : { ...o, a: q, b: q }, part, al * k, p);
      });
    };
  },
};
