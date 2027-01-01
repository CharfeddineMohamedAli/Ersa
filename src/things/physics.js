/* What the small worlds share: pendulums, springs, balls and planets that follow the laws of physics.
   Each one gives the same movement every time, so a video looks the same whenever it is made. */
import { lerp } from '../engine/tools.js';
import { switchOn } from './reading.js';

const RATE = 60;
/* one step of a system of equations, by the Runge-Kutta method */
export function step(state, change, h) {
  const add = (a, b, k) => a.map((v, i) => v + b[i] * k),
    a = change(state),
    b = change(add(state, a, h / 2)),
    c = change(add(state, b, h / 2)),
    d = change(add(state, c, h));
  return state.map((v, i) => v + ((a[i] + 2 * b[i] + 2 * c[i] + d[i]) * h) / 6);
}
/* remembers what it has worked out, and blends between two moments */
export function recorded(first, next, fine = 4) {
  const frames = [first];
  return t => {
    const at = Math.max(0, t) * RATE,
      k = Math.floor(at);
    while (frames.length < k + 2) {
      let s = frames.at(-1);
      for (let i = 0; i < fine; i++) s = next(s, 1 / RATE / fine);
      frames.push(s);
    }
    return frames[k].map((v, i) => v + (frames[k + 1][i] - v) * (at - k));
  };
}
/* numbers that look random but are always the same */
export function dice(seed) {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

/** The pens that the worlds draw with. */
export const worldPens = ({ g, stroke, stage }) => ({
  ball(x, y, r) {
    g.beginPath();
    g.arc(x, y, Math.max(0, r), 0, 7);
    g.fill();
  },
  /* what things hang from: a short line, or one that stands up */
  hang(x, y, s, upright = false) {
    g.strokeStyle = stage.skin.colors.gray;
    g.lineWidth = 6 * s;
    const [dx, dy] = upright ? [0, 34 * s] : [34 * s, 0];
    stroke(
      [
        [x - dx, y - dy],
        [x + dx, y + dy],
      ],
      1,
    );
  },
});

/** All words that only some worlds know, to say when one doesn't fit. */
const WORDS = ['double', 'slowing', 'falling', 'ellipse', 'areas', 'sideways', 'horizontal'];
/** Reads a word that only switches something on, such as "slowing". */
export const switches =
  (...known) =>
  (o, w, row) =>
    known.includes(w) ? switchOn(o.how, row, w) : WORDS.includes(w) && row.die(`"${w}" doesn't fit ${o.type}.`);

/** Describes one world. "simulate" makes it from what the line says, and "draw" draws it around 0, 0. */
export const world = ({ most, ink = 'blue', simulate, draw, ...thing }) => ({
  ink: 'next',
  fits: true,
  size: o => o.sim.size,
  ...thing,
  make(o, row) {
    const { T, die } = row;
    o.how = {};
    o.color = ink;
    if (!most || !/^\d+$/.test(T[row.i])) return;
    o.how.count = +T[row.i++];
    if (!(o.how.count >= 1 && o.how.count <= most))
      die(`Use 1 to ${most} ${o.type}, like: ${o.type} ${o.id} ${Math.min(5, most)}`);
  },
  finish(o, row) {
    thing.finish?.(o, row);
    Object.assign(o, { sim: simulate(o.how), clock: 0 });
  },
  simulate,
  pen(tools) {
    const { g } = tools,
      paint = draw(tools, worldPens(tools));
    return (o, now) => {
      const { sim } = o.b,
        /* s is how large it is drawn, and t the time in it */
        s = o.w / sim.size[0],
        t = lerp(o.a.clock, o.b.clock, now.p);
      g.translate(o.x, o.y);
      g.globalAlpha = now.al;
      g.lineCap = g.lineJoin = 'round';
      paint(o, { ...now, sim, s, t, state: sim.at(t) });
    };
  },
});
