/* A weight on a spring, or a chain of them, hanging or on a floor. */
import { recorded, step, switches, world } from './physics.js';

/* the numbers of the picture: how long a spring is at rest, how large a weight is, and how far the last one is pulled */
const PULL = 95,
  REST = [200, 165, 140, 120, 110],
  WEIGHT = [84, 70, 60, 52, 46];

/* the state holds how far each weight is from its rest, and then how fast each one goes */
function simulate({ count = 1, double, slowing, sideways, horizontal }) {
  const n = double ? Math.max(2, count) : count,
    k = 16,
    drag = slowing ? 0.7 : 0,
    change = s => {
      const x = i => (i < 0 ? 0 : s[i]);
      return s.map((v, i) => {
        if (i < n) return s[i + n];
        const j = i - n;
        /* the spring before it pulls it back, and the one after it pulls it along */
        return -k * (x(j) - x(j - 1)) + (j < n - 1 ? k * (x(j + 1) - x(j)) : 0) - drag * v;
      });
    },
    first = Array.from({ length: 2 * n }, (_, i) => (i < n ? (i + 1) / n : 0)),
    flat = !!(sideways || horizontal),
    [rest, weight] = [REST[n - 1], WEIGHT[n - 1]],
    long = n === 1 ? 430 : 8 + n * (rest + weight) + PULL + 30;
  return { at: recorded(first, (s, h) => step(s, change, h)), n, rest, weight, flat, size: flat ? [long, 150] : [170, long] };
}

export const spring = world({
  most: 5,
  words: ['slowing', 'double', 'sideways', 'horizontal'],
  simulate,
  word: switches('slowing', 'double', 'sideways', 'horizontal'),
  draw:
    ({ g, stroke, stage }, { hang }) =>
    (o, { sim, s, state, part, col }) => {
      const { n, rest, weight, flat } = sim,
        half = (weight / 2) * s * part,
        /* along the spring, and across it */
        start = (flat ? -o.w : -o.h) / 2 + 8 * s,
        at = (along, across) => (flat ? [along, across] : [across, along]);
      if (flat) {
        g.strokeStyle = stage.skin.colors.gray;
        g.lineWidth = 4 * s;
        stroke([at(start, half + 3 * s), at(start + (o.w - 16 * s) * part, half + 3 * s)], 1);
      }
      g.fillStyle = col;
      let from = start;
      for (let i = 0; i < n; i++) {
        const to = start + ((i + 1) * rest + i * weight + state[i] * PULL) * s * part,
          turns = n === 1 ? 9 : 7,
          wide = (n === 1 ? 30 : 24) * s,
          coil = [at(from, 0)];
        for (let k = 0; k <= turns * 2; k++)
          coil.push(at(from + ((to - from) * (k + 1)) / (turns * 2 + 2), k % 2 ? wide : -wide));
        coil.push(at(to, 0));
        if (!i) hang(...at(start, 0), s, flat);
        g.lineWidth = 5 * s;
        stroke(coil, 1);
        const [x, y] = at(to + half, 0);
        g.fillRect(x - half, y - half, half * 2, half * 2);
        from = to + half * 2;
      }
    },
});
