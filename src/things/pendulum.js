/* A pendulum, or two that hang from each other. */
import { recorded, step, switches, world } from './physics.js';

const G = 9.8;
const rad = d => (d * Math.PI) / 180;

/* length is in metres, so a short one really swings faster */
function simulate({ length = 1, angle, double, slowing }) {
  const a = rad(angle ?? (double ? 120 : 35)),
    drag = slowing ? 0.25 : 0;
  if (!double) {
    const change = ([th, v]) => [v, (-G / length) * Math.sin(th) - drag * v];
    const high = Math.abs(a) > Math.PI / 2;
    const R = length * 300;
    return {
      at: recorded([a, 0], (s, h) => step(s, change, h)),
      reach: R,
      size: [2 * R * (high ? 1 : Math.sin(Math.abs(a))) + 90, high ? 2 * R + 90 : R + 70],
      top: high ? 0.5 : 14 / (R + 70),
    };
  }
  /* two equal weights on two equal rods */
  const L = length / 2;
  const change = ([p, q, u, v]) => {
    const d = p - q,
      m = 3 - Math.cos(2 * d);
    return [
      u,
      v,
      (-3 * G * Math.sin(p) - G * Math.sin(p - 2 * q) - 2 * Math.sin(d) * (v * v * L + u * u * L * Math.cos(d))) / (L * m) -
        drag * u,
      (2 * Math.sin(d) * (2 * u * u * L + 2 * G * Math.cos(p) + v * v * L * Math.cos(d))) / (L * m) - drag * v,
    ];
  };
  const R = length * 240;
  return {
    double,
    at: recorded([a, a + 0.4, 0, 0], (s, h) => step(s, change, h), 16),
    reach: R,
    size: [2 * R + 70, 2 * R + 70],
    top: 0.5,
  };
}

const switched = switches('double', 'slowing');

export const pendulum = world({
  words: ['double', 'slowing', 'length', 'angle'],
  simulate,
  word(o, w, row) {
    const { T, word, die } = row;
    if (w !== 'length' && w !== 'angle') return switched(o, w, row);
    row.i++;
    const n = +String(word('a number')).replace(/°|deg(rees)?$/, '');
    if (w === 'length' && !(n >= 0.2 && n <= 2.5)) die('The length must be from 0.2 to 2.5 metres.');
    if (w === 'angle' && !(Math.abs(n) >= 1 && Math.abs(n) <= 179)) die('The angle must be from 1 to 179 degrees.');
    if (/^(degrees?|deg|m|metres?|meters?)$/.test(T[row.i])) row.i++;
    o.how[w] = n;
    return true;
  },
  draw:
    ({ g, stroke, stage }, { ball, hang }) =>
    (o, { sim, s, t, state: now, part, al, col }) => {
      const y0 = (sim.top - 0.5) * o.h,
        R = sim.reach * s * part;
      const arms = state => {
        if (!sim.double) return [[Math.sin(state[0]) * R, y0 + Math.cos(state[0]) * R]];
        const one = [(Math.sin(state[0]) * R) / 2, y0 + (Math.cos(state[0]) * R) / 2];
        return [one, [one[0] + (Math.sin(state[1]) * R) / 2, one[1] + (Math.cos(state[1]) * R) / 2]];
      };
      /* where the weight has just been */
      const trail = [];
      for (let k = 0; k <= 90; k++) {
        const then = t - (k / 90) * (sim.double ? 1.6 : 0.5);
        if (then < 0) break;
        trail.push(arms(sim.at(then)).at(-1));
      }
      g.strokeStyle = col;
      g.lineWidth = 5 * s;
      for (let k = 1; k < trail.length; k++) {
        g.globalAlpha = al * 0.5 * (1 - k / trail.length);
        stroke([trail[k - 1], trail[k]], 1);
      }
      g.globalAlpha = al;
      const P = [[0, y0], ...arms(now)];
      hang(0, y0, s);
      g.strokeStyle = stage.skin.colors.gray;
      g.lineWidth = 5 * s;
      stroke(P, 1);
      g.fillStyle = col;
      for (const q of P.slice(1)) ball(...q, 24 * s * part);
    },
});
