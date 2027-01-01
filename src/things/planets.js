/* Planets around a sun, on circles or ellipses, as Kepler found. */
import { lerp } from '../engine/tools.js';
import { switches, world } from './physics.js';

const TURN = Math.PI * 2,
  /* how many equal times one round is cut into, to show equal areas */
  SLICES = 12;
/* how far a planet is on its ellipse at a moment: solves M = E - e sin E */
function around(M, e) {
  let E = e > 0.6 ? M + e * Math.sign(Math.sin(M)) : M;
  for (let k = 0; k < 12; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}
/** Where a planet is, seen from the sun, when "turn" times t has passed. */
export function spotOf({ r, turn, from, e }, t) {
  const E = around(from + turn * t, e);
  return [r * (Math.cos(E) - e), r * Math.sqrt(1 - e * e) * Math.sin(E)];
}

/* the time for one round grows with the distance to the power of 1.5, also on an ellipse */
function simulate({ count = 4, ellipse = 0, areas }) {
  const e = ellipse,
    orbits = Array.from({ length: count }, (_, i) => {
      const r = count === 1 ? (e ? 0.45 : 0.38) : 0.17 + (0.29 * i) / (count - 1);
      /* one planet alone has nothing to compare with, so it takes its round in 8 seconds */
      return { r, e, turn: e && count === 1 ? TURN / 8 : TURN / (4 * (r / 0.17) ** 1.5), from: e ? 0 : i * 2.4 };
    }),
    far = orbits.at(-1).r;
  return {
    orbits,
    areas,
    /* the sun is beside the middle, so that the largest ellipse is in the middle */
    sun: far * e,
    at: t => orbits.map(q => spotOf(q, t)),
    size: [560, e ? 2 * far * 560 * Math.sqrt(1 - e * e) + 60 : 560],
  };
}

const switched = switches('areas');

export const planets = world({
  most: 8,
  ink: 'yellow',
  words: ['ellipse', 'areas'],
  simulate,
  word(o, w, row) {
    if (w !== 'ellipse') return switched(o, w, row);
    row.i++;
    o.how.ellipse = 0.5;
    if (!Number.isNaN(+row.T[row.i])) o.how.ellipse = +row.T[row.i++];
    if (!(o.how.ellipse >= 0.05 && o.how.ellipse <= 0.85))
      row.die('An ellipse goes from 0.05, almost a circle, to 0.85, very long. Write it like: planets k 1 ellipse 0.6');
    return true;
  },
  finish(o, { die }) {
    if (!o.how.areas) return;
    o.how.count ??= 1;
    if (o.how.count > 1) die(`Areas are for one planet, like: planets ${o.id} 1 ellipse 0.6 areas`);
  },
  draw:
    ({ g, stroke, stage }, { ball }) =>
    (o, { sim, s, t, state: now, part, al, col }) => {
      const names = ['blue', 'orange', 'green', 'pink', 'purple', 'red', 'gray', 'yellow'],
        sun = sim.sun * o.w,
        at = ([x, y]) => [sun + x * o.w, -y * o.w];
      /* what the line from the sun to the planet has passed over, in a new shade after each equal time */
      if (sim.areas) {
        const orbit = sim.orbits[0],
          long = TURN / orbit.turn / SLICES;
        /* the glow of the sun would color the shades */
        const glow = g.shadowColor;
        g.shadowColor = 'transparent';
        g.fillStyle = stage.skin.colors[names[0]];
        for (let k = Math.max(0, Math.floor(t / long + 1e-9) - SLICES + 1); k * long < t; k++) {
          const until = Math.min(t, (k + 1) * long);
          g.globalAlpha = al * (k % 2 ? 0.28 : 0.6);
          g.beginPath();
          g.moveTo(sun, 0);
          for (let i = 0; i <= 24; i++) g.lineTo(...at(spotOf(orbit, lerp(k * long, until, i / 24))));
          g.fill();
        }
        g.shadowColor = glow;
      }
      sim.orbits.forEach(({ r, e }) => {
        const ring = Array.from({ length: 97 }, (_, k) => {
          const E = (k / 48) * Math.PI;
          return at([r * (Math.cos(E) - e), -r * Math.sqrt(1 - e * e) * Math.sin(E)]);
        });
        g.strokeStyle = stage.skin.colors.gray;
        g.lineWidth = 2.5 * s;
        g.globalAlpha = al * (sim.orbits[0].e ? 0.7 : 0.45);
        stroke(ring, part);
      });
      g.globalAlpha = al;
      g.fillStyle = col;
      ball(sun, 0, (sim.orbits[0].e ? 30 : 40) * s * part);
      now.forEach((place, i) => {
        g.fillStyle = g.shadowColor = stage.skin.colors[names[i]];
        ball(...at(place), (11 + ((i * 5) % 8)) * s * part);
      });
    },
});
