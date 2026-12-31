/* Braces and boxes that point at things, vector fields, geometry on a plane, code blocks
   and objects that a script defines itself. */
import { formula } from '../engine/formula.js';

const clamp = v => Math.max(0, Math.min(1, v));
const NUMBER = /^\(?-?[\d.]+\)?$/;
const plainNumber = w => (typeof w === 'string' && NUMBER.test(w) ? +w.replace(/[()]/g, '') : NaN);

/** Reads as many numbers as there are, starting at T[i]. Gives [numbers, next i]. */
export function numbersFrom(T, i) {
  const out = [];
  while (!Number.isNaN(plainNumber(T[i]))) out.push(plainNumber(T[i++]));
  return [out, i];
}
/** Reads corners such as "0 0, 3 0, 0 4". */
export function cornersFrom(text, size) {
  const corners = text
    .split(/[,;]/)
    .filter(q => q.trim())
    .map(q => q.trim().split(/\s+/).map(plainNumber));
  if (corners.length < 3 || corners.length > 60 || corners.some(q => q.length !== size || q.some(Number.isNaN)))
    throw new Error(
      `Write at least three corners, each with ${size} numbers, like: "${size === 3 ? '0 0 0, 2 0 0, 0 2 1' : '0 0, 3 0, 0 4'}"`,
    );
  return corners;
}
/** The point a label goes by: the middle of a line or polygon, or just inside an angle. */
export function middleOf({ type, pts }) {
  if (type === 'angle') {
    const [v, a, b] = pts,
      way = [a, b].map(q => {
        const d = [q[0] - v[0], q[1] - v[1]],
          l = Math.hypot(...d) || 1;
        return d.map(k => k / l);
      });
    return v.map((q, k) => q + (way[0][k] + way[1][k]) * 0.45);
  }
  return pts[0].map((_, k) => {
    const all = pts.map(q => q[k]);
    return (Math.min(...all) + Math.max(...all)) / 2;
  });
}
/** Two lists of corners with the same length, so that one can change into the other. */
export function evenly(a, b) {
  const n = Math.max(a.length, b.length),
    fill = q => Array.from({ length: n }, (_, i) => q[Math.min(i, q.length - 1)]);
  return [fill(a), fill(b)];
}
/** Degrees between the two arms of an angle, from 0 to 180. */
export const degreesOf = ([v, a, b]) => {
  const [p, q] = [a, b].map(w => [w[0] - v[0], w[1] - v[1]]);
  return (Math.abs(Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1])) * 180) / Math.PI;
};

/* ---- vector fields ---- */
export function setField(o, text, size, range) {
  const letters = ['x', 'y', 'z'].slice(0, size),
    like = size === 3 ? '"-y, x, 1"' : '"-y, x"',
    parts = text.split(',');
  if (parts.length !== size) throw new Error(`This field needs ${size} formulas, like: ${like}`);
  let f;
  try {
    f = parts.map(q => formula(q, letters));
  } catch {
    throw new Error(`Can't read the field "${text}". Use ${letters.join(', ')}, like: ${like}`);
  }
  o.src = text;
  o.fn = (...at) => f.map(q => q(...at));
  let peak = 0;
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 10; j++) {
      const l = Math.hypot(...o.fn(...[i, j].map(k => ((k - 5) / 5) * range), 0));
      if (Number.isFinite(l)) peak = Math.max(peak, l);
    }
  o.peak = peak || 1;
  if (o.type === 'flow') o.streams = streams(o.fn, range);
}
/* the lines that a drop of water would follow */
function streams(fn, range) {
  const out = [],
    n = 7,
    step = range * 0.02;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const start = [i + (j % 2) * 0.5, j].map(k => ((k + 0.25) / n) * 2 * range - range);
      const walk = way => {
        const line = [];
        let at = start;
        for (let k = 0; k < 90; k++) {
          const go = (p, h) => {
            const v = fn(...p),
              l = Math.hypot(...v);
            return l > 1e-6 && Number.isFinite(l) ? p.map((q, c) => q + (v[c] / l) * h * way) : null;
          };
          const half = go(at, step / 2),
            v = half && fn(...half),
            l = v && Math.hypot(...v);
          if (!l || !Number.isFinite(l)) break;
          at = at.map((q, c) => q + (v[c] / l) * step * way);
          if (at.some(q => Math.abs(q) > range * 1.05)) break;
          line.push(at);
        }
        return line;
      };
      const line = [...walk(-1).reverse(), start, ...walk(1)];
      if (line.length > 8) out.push(line);
    }
  return out;
}

/* ---- code ---- */
const WORDS = new Set(
  `and as assert async await break case catch class const continue def default del do echo elif else end enum except export extends
  false final finally fn for foreach from func function global if impl implements import in include interface is lambda let local loop
  match mod mut new nil none not null or package pass private protected pub public raise repeat return select self static struct super
  switch then this throw trait true try type typeof undefined until use using var void where while with yield
  int float double char bool boolean string long unsigned auto namespace template begin insert update delete into values create table
  order by group having limit join on`.split(/\s+/),
);
const INK = { word: '#c792ff', text: '#8ddb8c', number: '#ffb067', note: '#8a8a8a', call: '#7db4ff', plain: '#ececec' };
/* splits a line into pieces with a color each */
function inked(line, lang) {
  const hash = !/^(js|javascript|ts|typescript|java|c|cpp|c\+\+|rust|go|css|sql|lua|kotlin|swift)$/.test(lang),
    dashes = /^(sql|lua|haskell)$/.test(lang);
  const parts =
    line.match(
      /\/\/.*|\/\*.*?(?:\*\/|$)|#.*|--.*|"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|`[^`]*`?|\d[\w.]*|[A-Za-z_$][\w$]*|\s+|./g,
    ) ?? [];
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const q = parts[i],
      note = q.startsWith('//')
        ? lang !== 'python'
        : q.startsWith('/*') || (q[0] === '#' && hash) || (q.startsWith('--') && q.length > 1 && dashes);
    if (note) {
      out.push([q, INK.note]);
      continue;
    }
    if ((q[0] === '#' || q.startsWith('--') || q.startsWith('//')) && q.length > 1) {
      /* not a comment in this language, so the rest of the line is read again */
      const sign = q[0] === '#' ? 1 : 2;
      out.push([q.slice(0, sign), INK.plain], ...inked(q.slice(sign), lang));
      continue;
    }
    const kind = /^["'`]/.test(q)
      ? 'text'
      : /^\d/.test(q)
        ? 'number'
        : /^[A-Za-z_$]/.test(q)
          ? WORDS.has(lang === 'sql' ? q.toLowerCase() : q) || /^(True|False|None)$/.test(q)
            ? 'word'
            : parts[i + 1] === '('
              ? 'call'
              : 'plain'
          : 'plain';
    out.push([q, INK[kind]]);
  }
  return out;
}
const SIZE = 38,
  CELL = SIZE * 0.602,
  LEAD = SIZE * 1.45;
export function setCode(o, text, lang = o.lang ?? '') {
  const lines = text.replace(/\t/g, '  ').replace(/\s+$/, '').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  if (!lines.length) throw new Error('A code block needs at least one line of code.');
  if (lines.length > 24) throw new Error('A code block can have up to 24 lines. Show the part that matters.');
  const edge = Math.min(...lines.filter(q => q.trim()).map(q => q.search(/\S/)));
  o.code = lines.map(q => q.slice(edge).trimEnd());
  if (o.code.some(q => q.length > 90)) throw new Error('A line of code can have up to 90 characters.');
  o.lang = lang;
  o.ink = o.code.map(q => inked(q, lang));
  o.focus = null;
}
export const codeSize = o => [Math.max(12, ...o.code.map(q => q.length)) * CELL + 72, o.code.length * LEAD + 48];

/* ---- objects that a script defines ---- */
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

/* ---- drawing ---- */
export function extras({ g, stroke, fitText, lerp, drawIcon, blend, colorOf }) {
  const rounded = (w, h, r) => {
    const k = Math.min(r, w / 2, h / 2),
      out = [];
    for (const [cx, cy, a] of [
      [w / 2 - k, -h / 2 + k, -Math.PI / 2],
      [w / 2 - k, h / 2 - k, 0],
      [-w / 2 + k, h / 2 - k, Math.PI / 2],
      [-w / 2 + k, -h / 2 + k, Math.PI],
    ])
      for (let i = 0; i <= 6; i++) {
        const t = a + ((i / 6) * Math.PI) / 2;
        out.push([cx + k * Math.cos(t), cy + k * Math.sin(t)]);
      }
    return [...out, out[0]];
  };
  const shape = points => {
    g.beginPath();
    points.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
  };
  const arrow = (from, to, wide) => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]],
      l = Math.hypot(dx, dy);
    if (!(l > 2)) return;
    const [ux, uy] = [dx / l, dy / l],
      head = Math.min(l * 0.45, wide * 3.6),
      neck = [to[0] - ux * head * 0.8, to[1] - uy * head * 0.8];
    g.lineWidth = wide;
    stroke([from, neck], 1);
    shape([to, ...[1, -1].map(s => [to[0] - ux * head - uy * s * head * 0.5, to[1] - uy * head + ux * s * head * 0.5])]);
    g.fill();
  };
  return {
    /* a curly brace under or over something, drawn from its middle outwards, or a box around it */
    mark(o, part, al) {
      const { w, h } = o;
      g.globalAlpha = al;
      g.lineWidth = 5;
      if (o.b.type === 'box') return stroke(rounded(w, h, 14), part);
      const s = o.b.side === 'over' ? -1 : 1,
        bend = Math.min(h, w / 4),
        curve = (from, by, to) =>
          Array.from({ length: 9 }, (_, i) => {
            const t = i / 8;
            return [0, 1].map(k => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * by[k] + t * t * to[k]);
          });
      for (const d of [1, -1]) {
        const half = [
          ...curve([0, (s * h) / 2], [0, 0], [d * bend, 0]),
          ...curve([d * (w / 2 - bend), 0], [(d * w) / 2, 0], [(d * w) / 2, (-s * h) / 2]),
        ];
        stroke(half, part);
      }
    },
    /* arrows that show which way a field points, and how strongly */
    field(o, host, at, part, al, p) {
      const { a, b } = o,
        r = host.x1,
        step = Math.max(1, Math.ceil(r / 6)) * (r <= 2 ? 0.5 : 1),
        n = Math.floor(r / step + 1e-9),
        cell = (host.w / (2 * r)) * step,
        peak = lerp(a.peak, b.peak, p),
        [zero, one, two] = [at([0, 0]), at([1, 0]), at([0, 1])],
        turn = v => [0, 1].map(k => (one[k] - zero[k]) * v[0] + (two[k] - zero[k]) * v[1]);
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const q = [i * step, j * step],
            [A, B] = [a.fn(...q), b.fn(...q)],
            v = A.map((k, c) => lerp(k, B[c], p)),
            size = Math.hypot(...v);
          if (!Number.isFinite(size) || size < 1e-9) continue;
          const strong = Math.min(1, size / peak),
            grow = clamp(part * 2 - Math.hypot(i, j) / (n * 1.42)),
            way = turn(v),
            l = Math.hypot(...way) || 1,
            long = cell * 0.88 * Math.max(0.28, Math.sqrt(strong)) * grow,
            c = at(q),
            half = way.map(k => (k / l) * long * 0.5);
          g.globalAlpha = al * (0.4 + 0.6 * strong) * Math.min(1, grow * 3);
          arrow([c[0] - half[0], c[1] - half[1]], [c[0] + half[0], c[1] + half[1]], Math.max(3, cell * 0.07));
        }
    },
    flow(o, at, time, part, al, p) {
      const one = (q, k) => {
        if (k <= 0) return;
        q.streams.forEach((line, n) => {
          const L = line.map(at);
          g.lineWidth = 3;
          g.globalAlpha = al * k * 0.25;
          stroke(L, part);
          /* a bright stretch runs along each line */
          const long = L.length,
            from = ((time * 0.45 + ((n * 0.618) % 1)) % 1) * (long + 26) - 26,
            run = L.slice(Math.max(0, Math.floor(from)), Math.max(0, Math.floor(from + 26)));
          g.lineWidth = 5;
          g.globalAlpha = al * k * clamp(part * 2 - 1);
          if (run.length > 1) stroke(run, 1);
        });
      };
      if (o.a.streams === o.b.streams) one(o.b, 1);
      else {
        one(o.a, 1 - p);
        one(o.b, p);
      }
    },
    /* lines, polygons and angles, whose corners are numbers on a plane or graph */
    figure(o, at, part, al, p, m) {
      const [A, B] = evenly(o.a.pts, o.b.pts),
        P = A.map((v, i) => v.map((k, c) => lerp(k, B[i][c], p))),
        S = P.map(at),
        /* a matrix bends the plane, so lengths and angles are measured after it */
        real = m ? P.map(([x, y]) => [m[0] * x + m[1] * y, m[2] * x + m[3] * y]) : P;
      if (S.flat().some(v => !Number.isFinite(v))) return;
      const size = 34,
        write = (text, x, y) => {
          g.globalAlpha = al * clamp(part * 2 - 1);
          fitText(text, x, y, size, 200);
        };
      if (o.b.type === 'point') {
        g.globalAlpha = al;
        g.beginPath();
        g.arc(...S[0], 15 * Math.min(1, part * 2), 0, 7);
        g.fill();
      } else if (o.b.type === 'line') {
        g.globalAlpha = al;
        stroke(S, part);
        if (o.b.measure) {
          const [[x0, y0], [x1, y1]] = S,
            l = Math.hypot(x1 - x0, y1 - y0) || 1,
            s = x1 < x0 || (x1 === x0 && y1 < y0) ? -1 : 1,
            long = Math.hypot(...real[1].map((v, k) => v - real[0][k]));
          write(String(+long.toFixed(2)), (x0 + x1) / 2 + ((y1 - y0) / l) * 52 * s, (y0 + y1) / 2 - ((x1 - x0) / l) * 52 * s);
        }
      } else if (o.b.type === 'polygon') {
        g.globalAlpha = al * lerp(o.a.fill ?? 0.22, o.b.fill ?? 0.22, p) * clamp(part * 2 - 1);
        shape(S);
        g.fill();
        g.globalAlpha = al;
        stroke([...S, S[0]], part);
      } else {
        const [v, a, b] = S,
          arms = [a, b].map(q => Math.hypot(q[0] - v[0], q[1] - v[1])),
          r = Math.min(64, Math.min(...arms) * 0.45),
          t0 = Math.atan2(a[1] - v[1], a[0] - v[0]);
        let sweep = Math.atan2(b[1] - v[1], b[0] - v[0]) - t0;
        sweep = Math.atan2(Math.sin(sweep), Math.cos(sweep));
        const on = (t, k = 1) => [v[0] + Math.cos(t) * r * k, v[1] + Math.sin(t) * r * k],
          square = Math.abs(degreesOf(real) - 90) < 0.05;
        g.lineWidth = 5;
        const arc = square
          ? [on(t0, 0.7), on(t0 + sweep / 2, 0.7 * Math.SQRT2), on(t0 + sweep, 0.7)]
          : Array.from({ length: 33 }, (_, i) => on(t0 + (sweep * i) / 32));
        g.globalAlpha = al * 0.22 * clamp(part * 2 - 1);
        shape([v, ...arc]);
        g.fill();
        g.globalAlpha = al;
        stroke(arc, part);
        if (o.b.measure) write(`${+degreesOf(real).toFixed(1)}°`, ...on(t0 + sweep / 2, 1 + 44 / r));
      }
    },
    code(o, part, al, p) {
      const { a, b } = o,
        k = lerp(a.w / codeSize(a)[0], b.w / codeSize(b)[0], p),
        lead = LEAD * k;
      g.fillStyle = '#1c1c1c';
      g.globalAlpha = al * Math.min(1, part * 3);
      shape(rounded(o.w, o.h, 16));
      g.fill();
      g.font = `500 ${SIZE * k}px "JetBrains Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace`;
      g.textAlign = 'left';
      const cell = CELL * k,
        left = -o.w / 2 + 36 * k,
        top = q => (-(q.code.length - 1) / 2) * lead,
        lit = (q, i) => (q.focus && (i < q.focus[0] || i > q.focus[1]) ? 0.28 : 1);
      const write = (ink, y, alpha, most = Infinity) => {
        if (alpha <= 0) return;
        g.globalAlpha = alpha;
        let c = 0;
        for (const [text, color] of ink) {
          if (c >= most) break;
          g.fillStyle = color;
          /* one letter at a time, so that every font lines up the same way */
          [...text.slice(0, most - c)].forEach((letter, n) => letter !== ' ' && g.fillText(letter, left + (c + n) * cell, y));
          c += text.length;
        }
      };
      const total = b.code.reduce((s, q) => s + q.length + 4, 0);
      if (a.code === b.code || !a.alpha) {
        let gone = total * part;
        b.ink.forEach((ink, i) => {
          write(
            ink,
            top(b) + i * lead,
            al * lerp(a.alpha ? lit(a, i) : lit(b, i), lit(b, i), p),
            part < 1 ? Math.max(0, Math.floor(gone)) : Infinity,
          );
          gone -= b.code[i].length + 4;
        });
      } else {
        /* lines that stay travel to their new place, and the others fade */
        const pair = sameLines(a.code, b.code),
          used = new Set(pair.values());
        a.ink.forEach((ink, i) => {
          const j = pair.get(i);
          if (j === undefined) write(ink, top(a) + i * lead, al * lit(a, i) * Math.max(0, 1 - p * 2.2));
          else write(ink, lerp(top(a) + i * lead, top(b) + j * lead, p), al * lerp(lit(a, i), lit(b, j), p));
        });
        b.ink.forEach((ink, j) => used.has(j) || write(ink, top(b) + j * lead, al * lit(b, j) * Math.max(0, p * 2.2 - 1.2)));
      }
      g.textAlign = 'center';
    },
    /* an object made of parts, in its own box around 0, 0 */
    custom(o, outline, part, al, p) {
      const { a, b } = o,
        old = a.parts.length === b.parts.length ? a.parts : b.parts,
        n = b.parts.length,
        base = g.lineWidth;
      b.parts.forEach((B, i) => {
        const A = old[i],
          at = k => lerp(A[k], B[k], p),
          w = at('w') * o.w,
          h = at('h') * o.h,
          mine = clamp((part * (n + 2) - i) / 3),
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
          g.globalAlpha = k * at('fill') * clamp(mine * 2 - 1);
          shape(P);
          g.fill();
          g.globalAlpha = k;
          stroke(P, mine);
        }
        g.restore();
      });
    },
  };
}
function sameLines(a, b) {
  const best = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      best[i][j] = a[i].trim() === b[j].trim() ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const to = new Map();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i].trim() === b[j].trim()) to.set(i++, j++);
    else best[i + 1][j] >= best[i][j + 1] ? i++ : j++;
  }
  return to;
}
