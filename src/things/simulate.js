/* Small worlds that follow the laws of physics: pendulums, springs, balls and planets.
   Each one gives the same movement every time, so a video looks the same whenever it is made. */
import { lerp } from '../engine/tools.js';
import { switchOn } from './reading.js';

const G = 9.8,
  RATE = 60;
const rad = d => (d * Math.PI) / 180;

/* one step of a system of equations, by the Runge-Kutta method */
function step(state, change, h) {
  const add = (a, b, k) => a.map((v, i) => v + b[i] * k),
    a = change(state),
    b = change(add(state, a, h / 2)),
    c = change(add(state, b, h / 2)),
    d = change(add(state, c, h));
  return state.map((v, i) => v + ((a[i] + 2 * b[i] + 2 * c[i] + d[i]) * h) / 6);
}
/* remembers what it has worked out, and blends between two moments */
function recorded(first, next, fine = 4) {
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
function dice(seed) {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

const MAKERS = {
  /* length is in metres, so a short one really swings faster */
  pendulum({ length = 1, angle, double, slowing }) {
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
      at: recorded([a, a + 0.4, 0, 0], (s, h) => step(s, change, h), 16),
      reach: R,
      size: [2 * R + 70, 2 * R + 70],
      top: 0.5,
    };
  },
  spring({ slowing }) {
    const k = 16,
      drag = slowing ? 0.7 : 0;
    return { at: recorded([1, 0], (s, h) => step(s, ([x, v]) => [v, -k * x - drag * v], h)), size: [170, 430] };
  },
  balls({ count = 8, falling }) {
    const [w, h] = [560, 380],
      r = Math.min(30, 118 / Math.sqrt(count)),
      next = dice(count * 7919 + 17),
      across = Math.ceil(Math.sqrt((count * w) / h)),
      down = Math.ceil(count / across);
    /* place and speed of each ball: x, y, vx, vy */
    const first = [];
    for (let i = 0; i < count; i++) {
      const way = next() * Math.PI * 2,
        fast = 150 + next() * 130,
        gap = [w / across, h / down];
      first.push(
        ((i % across) + 0.5) * gap[0] + (next() - 0.5) * Math.max(0, gap[0] - 2 * r) * 0.8,
        (Math.floor(i / across) + 0.5) * gap[1] + (next() - 0.5) * Math.max(0, gap[1] - 2 * r) * 0.8,
        Math.cos(way) * fast * (falling ? 0.6 : 1),
        Math.sin(way) * fast * (falling ? 0.2 : 1),
      );
    }
    const keeps = falling ? 0.82 : 1;
    const go = (old, t) => {
      const s = [...old];
      for (let i = 0; i < s.length; i += 4) {
        if (falling) s[i + 3] += 900 * t;
        for (const [k, side] of [
          [0, w],
          [1, h],
        ]) {
          s[i + k] += s[i + k + 2] * t;
          if (s[i + k] < r) [s[i + k], s[i + k + 2]] = [r, Math.abs(s[i + k + 2]) * keeps];
          if (s[i + k] > side - r) [s[i + k], s[i + k + 2]] = [side - r, -Math.abs(s[i + k + 2]) * keeps];
        }
      }
      for (let i = 0; i < s.length; i += 4)
        for (let j = i + 4; j < s.length; j += 4) {
          const [dx, dy] = [s[j] - s[i], s[j + 1] - s[i + 1]],
            d = Math.hypot(dx, dy);
          if (d >= 2 * r || !d) continue;
          const [nx, ny] = [dx / d, dy / d],
            into = (s[i + 2] - s[j + 2]) * nx + (s[i + 3] - s[j + 3]) * ny,
            apart = (2 * r - d) / 2;
          s[i] -= nx * apart;
          s[i + 1] -= ny * apart;
          s[j] += nx * apart;
          s[j + 1] += ny * apart;
          /* equal balls swap the speed they have towards each other */
          if (into <= 0) continue;
          const push = (into * (1 + keeps)) / 2;
          s[i + 2] -= push * nx;
          s[i + 3] -= push * ny;
          s[j + 2] += push * nx;
          s[j + 3] += push * ny;
        }
      return s;
    };
    return { at: recorded(first, go), size: [w, h], radius: r };
  },
  /* the time for one round grows with the distance to the power of 1.5, as Kepler found */
  planets({ count = 4 }) {
    const orbits = Array.from({ length: count }, (_, i) => {
      const r = count === 1 ? 0.38 : 0.17 + (0.29 * i) / (count - 1);
      return { r, turn: (Math.PI * 2) / (4 * (r / 0.17) ** 1.5), from: i * 2.4 };
    });
    return { orbits, at: t => orbits.map(q => q.from + q.turn * t), size: [560, 560] };
  },
};
export const WORLDS = Object.keys(MAKERS);
/** Makes a simulation. "at(t)" gives its state after t seconds. */
export const simulate = (kind, options = {}) => ({ kind, ...options, ...MAKERS[kind](options) });

function pen({ g, stroke, stage }) {
  const ball = (x, y, r, solid = 1) => {
    const al = g.globalAlpha;
    g.beginPath();
    g.arc(x, y, Math.max(0, r), 0, 7);
    g.globalAlpha = al * solid;
    g.fill();
    g.globalAlpha = al;
  };
  const hang = (x, y, s) => {
    g.strokeStyle = stage.skin.colors.gray;
    g.lineWidth = 6 * s;
    stroke(
      [
        [x - 34 * s, y],
        [x + 34 * s, y],
      ],
      1,
    );
  };
  return (o, { p, part, al, col }) => {
    const { a, b } = o,
      { sim } = b,
      s = o.w / sim.size[0],
      t = lerp(a.clock, b.clock, p),
      now = sim.at(t);
    g.translate(o.x, o.y);
    g.globalAlpha = al;
    g.lineCap = g.lineJoin = 'round';
    if (sim.kind === 'pendulum') {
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
    } else if (sim.kind === 'spring') {
      const top = -o.h / 2 + 8 * s,
        y = top + (200 + now[0] * 95) * s * part,
        turns = 9,
        coil = [[0, top]];
      for (let k = 0; k <= turns * 2; k++) coil.push([k % 2 ? 30 * s : -30 * s, top + ((y - top) * (k + 1)) / (turns * 2 + 2)]);
      coil.push([0, y]);
      hang(0, top, s);
      g.lineWidth = 5 * s;
      stroke(coil, 1);
      g.fillStyle = col;
      const half = 42 * s * part;
      g.beginPath();
      g.rect(-half, y, half * 2, half * 2);
      g.fill();
    } else if (sim.kind === 'balls') {
      const [w, h] = [o.w / 2, o.h / 2];
      g.strokeStyle = stage.skin.colors.gray;
      g.lineWidth = 5 * s;
      stroke(
        [
          [-w, -h],
          [w, -h],
          [w, h],
          [-w, h],
          [-w, -h],
        ],
        part,
      );
      g.fillStyle = col;
      for (let i = 0; i < now.length; i += 4) ball(now[i] * s - w, now[i + 1] * s - h, sim.radius * s * part);
    } else {
      const names = ['blue', 'orange', 'green', 'pink', 'purple', 'red', 'gray', 'yellow'];
      sim.orbits.forEach(({ r }) => {
        const ring = Array.from({ length: 97 }, (_, k) => [
          Math.cos((k / 48) * Math.PI) * r * o.w,
          Math.sin((k / 48) * Math.PI) * r * o.w,
        ]);
        g.strokeStyle = stage.skin.colors.gray;
        g.lineWidth = 2.5 * s;
        g.globalAlpha = al * 0.45;
        stroke(ring, part);
      });
      g.globalAlpha = al;
      g.fillStyle = col;
      ball(0, 0, 40 * s * part);
      sim.orbits.forEach(({ r }, i) => {
        g.fillStyle = g.shadowColor = stage.skin.colors[names[i]];
        ball(Math.cos(now[i]) * r * o.w, -Math.sin(now[i]) * r * o.w, (11 + ((i * 5) % 8)) * s * part);
      });
    }
  };
}

/* which words each kind knows */
const KNOWS = { pendulum: ['double', 'slowing', 'length', 'angle'], spring: ['slowing'], balls: ['falling'], planets: [] },
  MOST = { balls: 40, planets: 8 };
const world = type => ({
  ink: 'next',
  fits: true,
  words: KNOWS[type],
  size: o => o.sim.size,
  make(o, row) {
    const { T, die } = row,
      most = MOST[type];
    o.how = {};
    o.color = type === 'planets' ? 'yellow' : 'blue';
    if (!most || !/^\d+$/.test(T[row.i])) return;
    o.how.count = +T[row.i++];
    if (!(o.how.count >= 1 && o.how.count <= most)) die(`Use 1 to ${most} ${type}, like: ${type} ${o.id} 5`);
  },
  word(o, w, row) {
    const { T, word, die } = row,
      measured = w === 'length' || w === 'angle';
    if (!KNOWS[type].includes(w)) return ['double', 'slowing', 'falling'].includes(w) && die(`"${w}" doesn't fit ${type}.`);
    if (!measured) return switchOn(o.how, row, w);
    row.i++;
    const n = +String(word('a number')).replace(/°|deg(rees)?$/, '');
    if (w === 'length' && !(n >= 0.2 && n <= 2.5)) die('The length must be from 0.2 to 2.5 metres.');
    if (w === 'angle' && !(Math.abs(n) >= 1 && Math.abs(n) <= 179)) die('The angle must be from 1 to 179 degrees.');
    if (/^(degrees?|deg|m|metres?|meters?)$/.test(T[row.i])) row.i++;
    o.how[w] = n;
    return true;
  },
  finish: o => void Object.assign(o, { sim: simulate(type, o.how), clock: 0 }),
  pen,
});
export const worlds = Object.fromEntries(WORLDS.map(type => [type, world(type)]));
