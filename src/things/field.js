/* Vector fields: arrows that show a direction everywhere, and lines that flow along them. */
import { formula, parts, why } from '../engine/formula.js';
import { clipTo } from '../engine/pens.js';
import { onStage } from '../engine/places.js';
import { lerp, within } from '../engine/tools.js';
import { hostFrom } from './reading.js';

/* how far from the middle it goes */
const far = c => (c.type === 'space' ? Math.max(...[c.x0, c.x1, c.y0, c.y1].map(Math.abs)) : c.x1);

function setField(o, text, size, range, own) {
  const letters = ['x', 'y', 'z'].slice(0, size),
    like = size === 3 ? '"-y, x, 1"' : '"-y, x"',
    list = parts(text);
  if (list.length !== size) throw new Error(`This field needs ${size} formulas, like: ${like}`);
  let f;
  try {
    f = list.map(q => formula(q, letters, own));
  } catch (e) {
    if (why(e)) throw new Error(`Can't read the field "${text}".${why(e)}`);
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

/* both have formulas, and belong to a plane or a space */
const both = of => ({
  ink: 'yellow',
  glow: false,
  make(o, row) {
    const { T, die, v } = row,
      w = T[row.i++],
      like = `${v} f "-y, x" on p`;
    if (!w?.q) die(`A ${v} needs its formulas in quotes, like: ${like}`);
    const c = hostFrom(o, row, { of, like }, 'on');
    setField(o, w.q, c.type === 'space' ? 3 : 2, far(c), row.film.own);
  },
  turn(o, w, row) {
    const c = row.b.get(o.of);
    if (!w?.q) row.die(`Write it like: turn ${o.id} into "x, -y"`);
    setField(o, w.q, c.type === 'space' ? 3 : 2, far(c), row.film.own);
    row.dur = 1.8;
    return true;
  },
});

export const field = {
  ...both(['plane', 'space']),
  pen({ g, stroke, shape }) {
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

    /* which way the field points, and how strongly */
    return (o, { p, part, al, host: hostNow }) => {
      const host = hostNow(o),
        at = v => onStage(host, v);
      clipTo(g, host);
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
            grow = within(part * 2 - Math.hypot(i, j) / (n * 1.42)),
            way = turn(v),
            l = Math.hypot(...way) || 1,
            long = cell * 0.88 * Math.max(0.28, Math.sqrt(strong)) * grow,
            c = at(q),
            half = way.map(k => (k / l) * long * 0.5);
          g.globalAlpha = al * (0.4 + 0.6 * strong) * Math.min(1, grow * 3);
          arrow([c[0] - half[0], c[1] - half[1]], [c[0] + half[0], c[1] + half[1]], Math.max(3, cell * 0.07));
        }
    };
  },
};

export const flow = {
  ...both(['plane']),
  pen:
    ({ g, stroke }) =>
    (o, { p, part, al, time, host: hostNow }) => {
      const host = hostNow(o),
        at = v => onStage(host, v);
      clipTo(g, host);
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
          g.globalAlpha = al * k * within(part * 2 - 1);
          if (run.length > 1) stroke(run, 1);
        });
      };
      if (o.a.streams === o.b.streams) one(o.b, 1);
      else {
        one(o.a, 1 - p);
        one(o.b, p);
      }
    },
};
