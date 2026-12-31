/* A flat plane with a grid that a matrix can bend, and the vectors on it. */
import { lerp, num, ticks } from '../engine/tools.js';
import { clipTo } from './path.js';
import { bothWays, hostFrom, plainNumbers, rangeFrom, switchOn } from './reading.js';

export const times = (a, b) => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
];

export const plane = {
  ink: 'blue',
  glow: false,
  words: ['numbers', 'plain'],
  size: () => [560, 560],
  make: o => void Object.assign(o, { x0: -5, x1: 5, m: [1, 0, 0, 1] }),
  word: (o, w, row) =>
    w === 'numbers' ? switchOn(o, row, 'numbers') : w === 'plain' ? switchOn(o, row, 'bare') : rangeFrom(o, w, row),
  finish(o, { die }) {
    bothWays(o);
    if (!(o.x0 < 0 && o.x1 === -o.x0 && o.x1 <= 20)) die('A plane can go up to 20, like: from -4 to 4');
  },
  pen:
    ({ g, stroke, fitText, stage }) =>
    (o, { p, part, al, col }) => {
      const { a, b } = o,
        m = a.m.map((v, i) => lerp(v, b.m[i], p)),
        unit = o.w / (b.x1 - b.x0),
        n = Math.ceil(Math.max(-b.x0, b.x1)),
        far = n * 4,
        at = (x, y) => [o.x + (m[0] * x + m[1] * y) * unit, o.y - (m[2] * x + m[3] * y) * unit];
      if (b.bare) return;
      g.save();
      clipTo(g, o, 2);
      {
        g.lineWidth = 2;
        g.strokeStyle = stage.skin.line;
        g.globalAlpha = al * 0.28 * part;
        for (let k = -n; k <= n; k++) {
          stroke(
            [
              [o.x + k * unit, o.y - o.h / 2],
              [o.x + k * unit, o.y + o.h / 2],
            ],
            1,
          );
          stroke(
            [
              [o.x - o.w / 2, o.y + k * unit],
              [o.x + o.w / 2, o.y + k * unit],
            ],
            1,
          );
        }
        for (let k = -far; k <= far; k++) {
          const main = k === 0;
          g.strokeStyle = main ? stage.skin.colors.ink : col;
          g.lineWidth = main ? 4 : 2.5;
          g.globalAlpha = al * (main ? 0.9 : 0.55);
          stroke([at(k, -far * part), at(k, far * part)], 1);
          stroke([at(-far * part, k), at(far * part, k)], 1);
        }
      }
      g.restore();
      if (!b.numbers) return;
      /* each number sits in the corner of its two lines, so what is drawn along them doesn't cover it */
      const marks = ticks(b.x0, b.x1, b.x1 > 6 ? 5 : b.x1 * 2),
        size = Math.min(26, Math.max(20, unit * 0.36));
      g.fillStyle = stage.skin.colors.ink;
      g.globalAlpha = al * Math.max(0, part * 2 - 1);
      for (const v of marks.at) {
        if (Math.abs(v) < 1e-9) continue;
        const text = num(v, marks.digits),
          half = (text.length * size) / 3.6 + 8;
        for (const [x, y] of [at(v, 0), at(0, v)])
          if (Math.abs(x - o.x) <= o.w / 2 + 1 && Math.abs(y - o.y) <= o.h / 2 + 1)
            fitText(text, x - half, y + size * 0.75, size, unit * 2);
      }
    },
};

export const vector = {
  ink: 'yellow',
  make(o, row) {
    const { T, die } = row,
      xy = [];
    while (typeof T[row.i] === 'string' && T[row.i] !== 'on' && xy.length < 3) xy.push(...plainNumbers([T[row.i++]]));
    if (xy.length < 2 || xy.some(Number.isNaN)) die('A vector needs its numbers first, like: vector v 2 1 on p');
    [o.vx, o.vy, o.vz] = xy;
    const deep = hostFrom(o, row, { of: ['plane', 'space'], like: 'vector v 2 1 on p' }, 'on').type === 'space';
    if (xy.length !== (deep ? 3 : 2))
      die(
        deep
          ? 'In a space, a vector needs three numbers, like: vector v 1 2 2 on w'
          : 'On a plane, a vector needs two numbers, like: vector v 2 1 on p',
      );
  },
  turn(o, w, row) {
    const { T, die } = row,
      flat = o.vz === undefined,
      xy = plainNumbers([w, T[row.i++], ...(flat ? [] : [T[row.i++]])]);
    if (xy.some(Number.isNaN)) die(`Write it like: turn v into ${flat ? '3 1' : '3 1 2'}`);
    [o.vx, o.vy, o.vz] = xy;
    return true;
  },
  pen:
    ({ g, stroke }) =>
    (o, { p, part, al, things }) => {
      const host = things.get(o.b.of);
      const { a, b } = o,
        m = host.a.m.map((v, i) => lerp(v, host.b.m[i], host.p ?? p)),
        unit = host.w / (host.b.x1 - host.b.x0),
        x = lerp(a.vx, b.vx, p),
        y = lerp(a.vy, b.vy, p),
        tip = [host.x + (m[0] * x + m[1] * y) * unit * part, host.y - (m[2] * x + m[3] * y) * unit * part],
        length = Math.hypot(tip[0] - host.x, tip[1] - host.y);
      if (length < 1) return;
      const t = Math.atan2(tip[1] - host.y, tip[0] - host.x),
        k = Math.min(30, length * 0.45);
      g.globalAlpha = al;
      g.lineWidth = 8;
      stroke(
        [
          [host.x, host.y],
          [tip[0] - k * 0.7 * Math.cos(t), tip[1] - k * 0.7 * Math.sin(t)],
        ],
        1,
      );
      g.beginPath();
      g.moveTo(...tip);
      for (const s of [-0.42, 0.42]) g.lineTo(tip[0] - k * 1.15 * Math.cos(t + s), tip[1] - k * 1.15 * Math.sin(t + s));
      g.fill();
    },
};
